import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath, URL } from "node:url";
import { prepareDesignSubmission } from "../src/app/jarvis/new-development/design-submission.ts";
import { CompassStore } from "../src/compass/store.ts";
import { CompassGoalDecisionStoreAdapter, CompassGoalRegistryAdapter } from "../src/orchestrator/compass-goal-controller.ts";
import { compassGoalToLoopGoal } from "../src/orchestrator/compass-state-store.ts";
import { CompassWorkRunStore } from "../src/orchestrator/compass-work-run-store.ts";
import { GoalControllerRuntime } from "../src/orchestrator/goal-controller-runtime.ts";
import { residentDevelopmentGoalDigest } from "../src/orchestrator/resident-development-sequence.ts";
import { goalWorkStateId } from "../src/orchestrator/work-state-integration.ts";

const { fetch, AbortSignal } = globalThis;

function clockBoard() {
  return prepareDesignSubmission({
    version: 1, projectName: "時計",
    items: [
      ["goal", "Goal", "clockアプリを開発する"],
      ["spec", "仕様", "メモを削除できる。例文に「完成させて」と表示する。"],
      ["design", "設計", "時刻とメモを表示する。"],
      ["technology", "技術", "ブラウザで実行する。"],
      ["done", "完了条件", "時刻とメモが読める"],
    ].map(([key, label, text]) => ({ key, label, text, status: "confirmed" })),
  });
}

test("a design commits one queued run and retains its approval boundary across a context-free restart", async () => {
  const root = await mkdtemp(join(tmpdir(), "goriq-design-recovery-"));
  const path = join(root, "compass.sqlite");
  let store = new CompassStore(path);
  try {
    const request = await clockBoard();
    const intake = { source: "jarvis", text: request.text, goalContract: request.goalContract,
      idempotencyKey: request.idempotencyKey, sourceContext: { confirmedDevelopmentDesign: true } };
    const gate = new GoalControllerRuntime({ registry: new CompassGoalRegistryAdapter(store), decisionStore: new CompassGoalDecisionStoreAdapter(store) });
    const first = await gate.handle(intake);
    const runs = new CompassWorkRunStore(store);
    const queued = await runs.getByGoal(first.goalId);
    assert.equal(queued?.phase, "QUEUED");
    const progressed = { ...queued, phase: "VERIFYING" };
    await runs.put(progressed);
    assert.equal((await gate.handle(intake)).goalId, first.goalId);
    assert.deepEqual(await runs.getByGoal(first.goalId), progressed);

    // Ordinary receipts roll over after 200 entries. Keep this Goal's origin while it is active.
    for (let index = 0; index < 201; index++) {
      await gate.handle({ source: "event", text: "現在の状態は何ですか？", idempotencyKey: "status-" + index });
    }
    store.close();
    store = new CompassStore(path);
    const decisions = new CompassGoalDecisionStoreAdapter(store);
    assert.equal((await decisions.get(request.idempotencyKey))?.goalId, first.goalId);
    const record = store.getGoal();
    const owner = { source: "owner-work-intake", text: request.text, intakeId: first.resolution.intake.id };
    assert.equal(decisions.taskCompletionAuthorizationForGoal(record, [owner], "clock"), undefined);
    assert.equal(decisions.taskCompletionAuthorizationForGoal(record, [], "clock"), undefined);
  } finally {
    store.close();
    await rm(root, { recursive: true, force: true });
  }
  const legacy = new CompassStore(":memory:");
  try {
    const record = legacy.setGoal({ title: "既存の作業", description: "この作業を完成させて" });
    const grant = new CompassGoalDecisionStoreAdapter(legacy).taskCompletionAuthorizationForGoal(record, [], "legacy");
    assert.equal(grant?.scopeId, "legacy");
    assert.equal(grant?.issuedAt, record.createdAt);
  } finally { legacy.close(); }
});

test("a Goal renamed between resolution and commit gets no receipt or queued run for the former Goal", async t => {
  const store = new CompassStore(":memory:");
  t.after(() => store.close());
  const request = await clockBoard();
  const current = store.setGoal({ title: request.text.slice(0, 120), description: request.text, ...request.goalContract });
  const originalId = goalWorkStateId(compassGoalToLoopGoal(current));
  const decisions = new CompassGoalDecisionStoreAdapter(store);
  const controller = new GoalControllerRuntime({
    registry: new CompassGoalRegistryAdapter(store),
    decisionStore: {
      get: key => decisions.get(key),
      async put(key, decision) {
        assert.equal(decision.goalId, originalId);
        store.setGoal({ ...current, title: "別案件" });
        await decisions.put(key, decision);
      },
    },
  });
  await assert.rejects(controller.handle({ source: "jarvis", text: request.text, goalContract: request.goalContract,
    idempotencyKey: request.idempotencyKey, sourceContext: { confirmedDevelopmentDesign: true } }));
  assert.equal(store.getGoal().title, "別案件");
  assert.equal(await decisions.get(request.idempotencyKey), null);
  assert.equal(await new CompassWorkRunStore(store).getByGoal(originalId), null);
});

test("a paused Broker accepts a clock design, protects ordinary device actions and isolates a revised Goal on replay", { timeout: 30000 }, async t => {
  const root = await mkdtemp(join(tmpdir(), "goriq-design-replay-"));
  const path = join(root, "compass.sqlite");
  const store = new CompassStore(path);
  store.updateState({ status: "PAUSED" });
  const socket = createServer();
  socket.listen(0, "127.0.0.1");
  await once(socket, "listening");
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  const token = "test-owner-design-recovery";
  const child = spawn(process.execPath, [fileURLToPath(new URL("../scripts/jarvis-broker.ts", import.meta.url))], {
    cwd: root, windowsHide: true, stdio: ["ignore", "ignore", "pipe"],
    env: {
      PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, HOME: root, LOCALAPPDATA: root, TEMP: root, TMP: root,
      NODE_ENV: "test", JARVIS_BROKER_HOST: "127.0.0.1", JARVIS_BROKER_PORT: String(port),
      JARVIS_OWNER_TOKEN: token, JARVIS_COMPASS_DB_PATH: path, JARVIS_DB_PATH: join(root, "broker.sqlite"),
    },
  });
  const stopped = once(child, "close");
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) child.kill();
    await stopped;
    store.close();
    await rm(root, { recursive: true, force: true });
  });
  let diagnostics = "";
  child.stderr.on("data", bytes => { diagnostics = (diagnostics + bytes).slice(-2000); });
  const base = "http://127.0.0.1:" + port;
  let ready = false;
  for (let index = 0; index < 150 && child.exitCode === null && !ready; index++) {
    ready = await fetch(base + "/health", { signal: AbortSignal.timeout(500) }).then(r => r.ok, () => false);
    if (!ready) await delay(50);
  }
  assert.ok(ready, diagnostics || "Broker failed to start");
  const post = async (route, body) => {
    const response = await fetch(base + "/api/jarvis/admin/" + route, {
      method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return { status: response.status, result: await response.json() };
  };
  const protectedAction = await post("work", { text: "端末を再起動して" });
  assert.equal(protectedAction.status, 409);
  assert.equal(protectedAction.result.action, "DEVICE_ACTION_PROTECTED");
  assert.equal(store.getGoal(), null);
  const request = await clockBoard();
  const submit = () => post("confirmed-development-work", request);
  const accepted = await submit();
  assert.equal(accepted.status, 202, JSON.stringify(accepted.result));
  assert.equal(accepted.result.accepted, true);
  assert.equal(accepted.result.executionScheduled, false);
  const original = store.getGoal();
  const goalId = accepted.result.goalId;
  const digest = residentDevelopmentGoalDigest(compassGoalToLoopGoal(original));
  assert.equal(accepted.result.goalDigest, digest);
  for (const change of [{ successCriteria: ["更新後の条件"] }, { constraints: ["更新後の制約"] }]) {
    const revised = store.setGoal({ ...original, ...change });
    const current = compassGoalToLoopGoal(revised);
    assert.equal(goalWorkStateId(current), goalId);
    assert.notEqual(residentDevelopmentGoalDigest(current), digest);
    const state = store.getState();
    const replay = await submit();
    assert.equal(replay.status, 409);
    assert.equal(replay.result.accepted, false);
    assert.ok(!replay.result.goalId);
    assert.deepEqual(store.getState(), state);
    assert.deepEqual(store.getGoal(), revised);
  }
  const renamed = store.setGoal({ ...original, title: "別のGoal" });
  assert.notEqual(goalWorkStateId(compassGoalToLoopGoal(renamed)), goalId);
  const before = store.getState();
  const historical = await submit();
  assert.equal(historical.status, 409);
  assert.equal(historical.result.accepted, false);
  assert.ok(!historical.result.goalId);
  assert.deepEqual(store.getState(), before);
  assert.deepEqual(store.getGoal(), renamed);
});
