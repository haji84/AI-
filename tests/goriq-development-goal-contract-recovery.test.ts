import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath, URL } from "node:url";
import { CompassStore } from "../src/compass/store.ts";
import { CompassGoalDecisionStoreAdapter, CompassGoalRegistryAdapter } from "../src/orchestrator/compass-goal-controller.ts";
import { CompassGoalExecutionContextStore } from "../src/orchestrator/compass-goal-execution-context-store.ts";
import { GoalControllerRuntime } from "../src/orchestrator/goal-controller-runtime.ts";
import { compassGoalToLoopGoal } from "../src/orchestrator/compass-state-store.ts";
import { goalWorkStateId } from "../src/orchestrator/work-state-integration.ts";
import { isTaskCompletionAuthorizationActive, isTaskProductionDeployAuthorizationActive } from "../src/orchestrator/task-authorization.ts";
const r=(p:string)=>readFile(new URL(`../${p}`,import.meta.url),"utf8");

test("owner completion Goal without explicit contract uses the original command as acceptance criterion", async t => {
  const store = new CompassStore(":memory:");
  t.after(() => store.close());
  const controller = new GoalControllerRuntime({
    registry: new CompassGoalRegistryAdapter(store),
    decisionStore: new CompassGoalDecisionStoreAdapter(store),
  });
  const text = "GORIQの修正を最後まで完成させて";
  const decision = await controller.handle({ source: "codex", text });
  assert.equal(decision.resolution.kind, "NEW_GOAL");
  assert.deepEqual(decision.resolution.goal?.goal.successCriteria, [text]);
  assert.deepEqual(store.getGoal()?.successCriteria, [text]);
});

test("persisted legacy development Goal with empty criteria recovers from the owner objective",async()=>{
  const s=await r("src/orchestrator/resident-development-goal-host.ts");
  assert.equal(s.includes("input.goal.successCriteria.length ? input.goal.successCriteria : [input.goal.description?.trim() || input.goal.title]"),true);
});

test("restored development approval keeps its original deadline after rebuilding the executor context", async t => {
  const firstAt = Date.parse("2026-01-02T03:04:05.000Z");
  t.mock.timers.enable({ apis: ["Date"], now: firstAt });
  const store = new CompassStore(":memory:");
  t.after(() => store.close());
  const command = "検証用の作業を最後まで完成させて";
  const scopeId = "fixture-scope";
  const record = store.setGoal({ title: command, description: command, successCriteria: ["検証結果を保存する"] });
  const first = new CompassGoalDecisionStoreAdapter(store).taskCompletionAuthorizationForGoal(record, [], scopeId);
  assert.ok(isTaskCompletionAuthorizationActive(first, scopeId));
  t.mock.timers.setTime(firstAt + 8 * 24 * 60 * 60 * 1000);
  const restored = new CompassGoalDecisionStoreAdapter(store).taskCompletionAuthorizationForGoal(store.getGoal()!, [], scopeId);
  assert.deepEqual(restored, first);
  assert.equal(isTaskCompletionAuthorizationActive(restored, scopeId), false);
  assert.equal(isTaskProductionDeployAuthorizationActive(restored, scopeId), false);
});

test("a new accepted owner intake has its own fixed deadline and must match the saved Goal", async t => {
  const createdAt = Date.parse("2026-01-02T03:04:05.000Z");
  t.mock.timers.enable({ apis: ["Date"], now: createdAt });
  const root = mkdtempSync(join(tmpdir(), "goriq-recorded-approval-"));
  const dbPath = join(root, "compass.sqlite");
  let store = new CompassStore(dbPath);
  t.after(() => { store.close(); rmSync(root, { recursive: true, force: true }); });
  const prior = store.setGoal({ title: "開発の検証", description: "試験用の開発を完了させて", successCriteria: ["元の条件"] });
  const goalId = goalWorkStateId(compassGoalToLoopGoal(prior));
  const scopeId = "fixture-scope";
  const decisions = new CompassGoalDecisionStoreAdapter(store);
  const gate = new GoalControllerRuntime({ registry: new CompassGoalRegistryAdapter(store), decisionStore: decisions });
  const receivedAt = createdAt + 8 * 24 * 60 * 60 * 1000;
  t.mock.timers.setTime(receivedAt);
  assert.equal(isTaskCompletionAuthorizationActive(decisions.taskCompletionAuthorizationForGoal(prior, [], scopeId), scopeId), false);
  const request = { source:"jarvis" as const, text:"この作業を最後まで進めて", goalHint:goalId, idempotencyKey:"fixture-new-approval" };
  const accepted = await gate.handle(request);
  assert.equal(accepted.action, "CONTINUE_GOAL");
  const owner = { source:"owner-work-intake", text:request.text, intakeId:accepted.resolution.intake.id };
  const contexts = new CompassGoalExecutionContextStore(store);
  contexts.put(goalId, [owner]);
  const granted = decisions.taskCompletionAuthorizationForGoal(store.getGoal()!, [owner], scopeId);
  assert.equal(granted?.issuedAt, new Date(receivedAt).toISOString());
  assert.equal(granted?.expiresAt, new Date(receivedAt + 7 * 24 * 60 * 60 * 1000).toISOString());
  assert.equal(isTaskCompletionAuthorizationActive(granted, scopeId), true);
  assert.equal(isTaskCompletionAuthorizationActive(granted, "another-scope"), false);
  assert.equal(decisions.taskCompletionAuthorizationForGoal(prior, [{ ...owner, source:"trusted-device-development-intake" }], scopeId), undefined);
  assert.equal(decisions.taskCompletionAuthorizationForGoal(prior, [{ ...owner, text:"別件を最後まで進めて" }], scopeId), undefined);
  assert.equal(decisions.taskCompletionAuthorizationForGoal(prior, [{ ...owner, intakeId:"unrecorded" }], scopeId), undefined);
  const unlinked = { source:owner.source, text:owner.text };
  const legacy = decisions.taskCompletionAuthorizationForGoal(prior, [unlinked], scopeId);
  assert.equal(legacy, undefined);

  t.mock.timers.setTime(receivedAt + 8 * 24 * 60 * 60 * 1000);
  for (let index = 0; index < 205; index++) {
    await gate.handle({ source:"event", text:"現在の状態を教えてください", idempotencyKey:`fixture-report-${index}` });
  }
  const replay = await gate.handle(request);
  assert.equal(replay.resolution.intake.id, owner.intakeId);
  contexts.put(goalId, [owner]);
  store.close();
  store = new CompassStore(dbPath);
  const restartedDecisions = new CompassGoalDecisionStoreAdapter(store);
  const savedContext = new CompassGoalExecutionContextStore(store).get(goalId);
  const restored = restartedDecisions.taskCompletionAuthorizationForGoal(store.getGoal()!, savedContext, scopeId);
  assert.deepEqual(restored, granted);
  assert.equal(isTaskCompletionAuthorizationActive(restored, scopeId), false);
  assert.equal(isTaskProductionDeployAuthorizationActive(restored, scopeId), false);

  const amended = store.setGoal({ title:prior.title, description:prior.description, successCriteria:["変更後の条件"] });
  assert.equal(goalWorkStateId(compassGoalToLoopGoal(amended)), goalId);
  assert.equal(restartedDecisions.taskCompletionAuthorizationForGoal(amended, [owner], scopeId), undefined);
  assert.equal(restartedDecisions.taskCompletionAuthorizationForGoal(amended, [unlinked], scopeId), undefined);
});

test("the Broker saves an accepted approval while its Goal stays paused", { timeout:10000 }, async t => {
  const root = mkdtempSync(join(tmpdir(),"goriq-paused-approval-"));
  const dbPath = join(root,"compass.sqlite");
  const store = new CompassStore(dbPath);
  const goal = store.setGoal({ title:"開発の検証", description:"保存した開発作業", successCriteria:["検証結果を保存する"] });
  const goalId = goalWorkStateId(compassGoalToLoopGoal(goal));
  store.updateState({ status:"PAUSED" });
  store.close();
  const listener = createServer();
  listener.listen(0,"127.0.0.1"); await once(listener,"listening");
  const port = (listener.address() as {port:number}).port;
  await new Promise<void>(resolve => listener.close(() => resolve()));
  const token = "paused-approval-fixture-owner";
  const child = spawn(process.execPath,[fileURLToPath(new URL("../scripts/jarvis-broker.ts",import.meta.url))],{
    cwd:fileURLToPath(new URL("../",import.meta.url)), stdio:["ignore","ignore","pipe"], windowsHide:true,
    env:{ PATH:process.env.PATH??"", SystemRoot:process.env.SystemRoot??"", NODE_ENV:"test",
      JARVIS_OWNER_TOKEN:token, JARVIS_BROKER_HOST:"127.0.0.1", JARVIS_BROKER_PORT:String(port),
      JARVIS_COMPASS_DB_PATH:dbPath, JARVIS_DB_PATH:join(root,"broker.sqlite") },
  });
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) { const exited = once(child,"exit"); child.kill(); await exited; }
    rmSync(root,{recursive:true,force:true});
  });
  let stderr = "";
  child.stderr.on("data", chunk => { stderr = (stderr + chunk).slice(-2000); });
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let check = 0; check < 60 && !ready; check++) {
    assert.equal(child.exitCode,null,stderr);
    try { ready = (await fetch(base + "/health",{signal:AbortSignal.timeout(300)})).ok; }
    catch { await new Promise(resolve => setTimeout(resolve,50)); }
  }
  assert.equal(ready,true);
  const send = (text: string, idempotencyKey: string) => fetch(base + "/api/jarvis/admin/work", {
    method:"POST", headers:{ Authorization:`Bearer ${token}`, "Content-Type":"application/json" },
    body:JSON.stringify({ text, goalHint:goalId, idempotencyKey }),
  });
  const first = "この作業を最後まで進めて";
  const response = await send(first, "paused-fixture-first");
  const receipt = await response.json();
  assert.equal(response.status,202,JSON.stringify(receipt));
  assert.equal(receipt.executionScheduled,false);
  const latest = "この開発を最後まで進めて";
  assert.equal((await send(latest, "paused-fixture-latest")).status,202);
  assert.equal((await send(first, "paused-fixture-first")).status,202);
  const reopened = new CompassStore(dbPath);
  try {
    const context = new CompassGoalExecutionContextStore(reopened).get(goalId);
    assert.equal(reopened.getState().status,"PAUSED");
    assert.equal((context[0] as {text?:string}|undefined)?.text, latest);
    assert.ok(isTaskCompletionAuthorizationActive(
      new CompassGoalDecisionStoreAdapter(reopened).taskCompletionAuthorizationForGoal(reopened.getGoal()!, context, "fixture-scope"),
      "fixture-scope"));
  } finally { reopened.close(); }
});
