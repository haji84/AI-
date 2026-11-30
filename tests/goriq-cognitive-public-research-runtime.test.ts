import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { CompassStore } from "../src/compass/store.ts";
import { compassGoalToLoopGoal } from "../src/orchestrator/compass-state-store.ts";
import { CompassWorkStateStoreAdapter } from "../src/orchestrator/compass-work-state-store.ts";
import { goalWorkStateId } from "../src/orchestrator/work-state-integration.ts";
import { CognitiveService } from "../src/gai/cognitive-service.ts";
import { CognitivePublicResearchOutcomeCatalog } from "../src/gai/cognitive-public-research-outcomes.ts";
import { cognitiveDigest, CognitiveStateStore } from "../src/gai/cognitive-state.ts";
import type { PrimaryBrainAdapter } from "../src/gai/primary-brain.ts";
import type { CognitiveRuntimeOptions } from "../src/orchestrator/compass-goal-execution-adapter.ts";

test("the native owner can hold and release only the same registered research wait", async t => {
 const f = await fixture();
 const { createServer } = await import("node:net");
 const { spawn } = await import("node:child_process");
 const { setTimeout: delay } = await import("node:timers/promises");
 const { CompassGoalDecisionStoreAdapter, CompassGoalRegistryAdapter } = await import("../src/orchestrator/compass-goal-controller.ts");
 const { CompassWorkRunStore } = await import("../src/orchestrator/compass-work-run-store.ts");
 const { GoalControllerRuntime } = await import("../src/orchestrator/goal-controller-runtime.ts");
 const { acquireResidentExecutionWriter } = await import("../src/orchestrator/resident-development-admission.ts");
 const { prepareCognitivePublicResearchIntake } = await import("../src/gai/cognitive-public-research-outcomes.ts");
 const research = f.options.publicResearch!;
 const request = "公式の最新版を調べて、出典付きCSVにまとめてください。";
 await writeFile(f.manifestPath, JSON.stringify({ version: 2, request, successCriteria: ["最初のCSVとメモを照合", "次のCSVとメモを照合"],
  constraints: ["承認済みの公開元を読む"], sources: f.manifest.sources,
  outcomes: [{ ...f.manifest.outcomes[0], criteria: ["criterion-1"] },
   { ...f.manifest.outcomes[0], id: "second", csvPath: "second.csv", memoPath: "second.md", criteria: ["criterion-2"] }] }));
 const intake = await prepareCognitivePublicResearchIntake(research, request);
 assert.ok(intake);
 const dbPath = join(f.root, "owner-control.db"), db = new CompassStore(dbPath);
 const runs = new CompassWorkRunStore(db);
 await new GoalControllerRuntime({ registry: new CompassGoalRegistryAdapter(db), decisionStore: new CompassGoalDecisionStoreAdapter(db) })
  .handle({ source: "jarvis", text: request, goalContract: intake.goal, sourceContext: { ownerPublicResearchContractDigest: intake.contractDigest } });
 const queued = await runs.getByGoal(intake.goalId);
 assert.ok(queued);
 let acquisitions = 0;
 const partial = await new CognitiveService(dbPath, { publicResearch: { ...research, transport: {
  ...research.transport, async fetchImpl() {
   if (++acquisitions === 1) return new Response(JSON.stringify({ tag_name: "v1.2.3", published_at: "2026-01-01T00:00:00Z" }),
    { headers: { "content-type": "application/json" } });
   return new Response(null, { status: 429, headers: { "Retry-After": "60" } });
  },
 } } }).continue(intake.goalId);
 assert.ok(partial.goalEvaluation?.remainingGaps.includes("resource_wait:public_research_rate_limited"));
 assert.equal(acquisitions, 2);
 assert.equal(db.getState().status, "continue");
 assert.equal((await new CompassWorkStateStoreAdapter(db).get(intake.goalId))?.verificationResults.filter(row => row.passed).length, 1);
 const wait = (await runs.getByGoal(intake.goalId))?.resourceWait;
 assert.ok(wait);
 const address = createServer();
 address.listen(0, "127.0.0.1");
 await once(address, "listening");
 const port = (address.address() as {port: number}).port;
 await new Promise<void>(resolve => address.close(() => resolve()));
 const owner = "owner-research-wait-fixture";
 const base = "http://127.0.0.1:" + port + "/api/jarvis/admin";
 const headers = { Authorization: "Bearer " + owner, "content-type": "application/json" };
 const broker = spawn(process.execPath, ["scripts/jarvis-broker.ts"], {
  env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, WINDIR: process.env.WINDIR, TMPDIR: f.root,
   NODE_ENV: "test", JARVIS_BROKER_HOST: "127.0.0.1", JARVIS_BROKER_PORT: String(port), JARVIS_OWNER_TOKEN: owner,
   JARVIS_DB_PATH: join(f.root, "broker.db"), JARVIS_COMPASS_DB_PATH: dbPath,
   GORIQ_PUBLIC_RESEARCH_MANIFEST: f.manifestPath, GORIQ_LOCAL_DATA_ROOT: f.dataRoot, JARVIS_RESEARCH_SOURCE_POLICY_JSON: research.sourcePolicyJson },
  stdio: ["ignore", "ignore", "pipe"],
 });
 const exit = once(broker, "exit");
 let diagnostic = "";
 broker.stderr?.on("data", chunk => { diagnostic = (diagnostic + chunk).slice(-1600); });
 t.after(async () => {
  try {
   if (broker.exitCode === null && broker.signalCode === null) broker.kill("SIGTERM");
   const force = setTimeout(() => { if (broker.exitCode === null && broker.signalCode === null) broker.kill("SIGKILL"); }, 3000);
   try { await exit; } finally { clearTimeout(force); }
  } finally { db.close(); await rm(f.root, { recursive: true, force: true }); }
 });
 type Control = { runId: string; revision: string; paused: boolean; retryAt: string };
 const read = () => fetch(base + "/cognitive?view=progress", { headers, signal: AbortSignal.timeout(800) });
 let view: { publicResearchWait?: Control; workInProgress?: boolean } | undefined;
 for (const until = Date.now() + 8000; Date.now() < until && broker.exitCode === null;) {
  const response = await read().catch(() => null);
  if (response?.ok) { view = await response.json(); break; }
  await delay(80);
 }
 assert.ok(view, diagnostic);
 const initial = view.publicResearchWait;
 assert.ok(initial, "the Projects readback must expose the current authorized research wait");
 assert.equal(view.workInProgress, true);
 assert.equal(initial.runId, queued.runId);
 assert.equal(initial.retryAt, wait.retryAt);
 assert.equal(initial.paused, false);
 const command = (action: string, control: Control, authorization = headers, goalId = intake.goalId) =>
  fetch(base + "/work/" + goalId, { method: "POST", headers: authorization,
   body: JSON.stringify({ action, runId: control.runId, revision: control.revision }), signal: AbortSignal.timeout(2500) });
 assert.equal((await command("pause-research-wait", initial, {Authorization: "", "content-type": "application/json"})).status, 401);
 assert.equal((await command("pause-research-wait", initial, headers, "goal-0000000000000001")).status, 409);
 const writer = await acquireResidentExecutionWriter(dbPath + ".cognitive-run.lock", intake.goalId);
 try { assert.equal((await command("pause-research-wait", initial)).status, 409); }
 finally { await writer.release(); }
 const pausedResponse = await command("pause-research-wait", initial);
 assert.equal(pausedResponse.status, 200);
 const paused = (await pausedResponse.json()).publicResearchWait as Control;
 assert.equal(paused.paused, true);
 assert.equal((await (await read()).json()).workInProgress, false);
 assert.notEqual(paused.revision, initial.revision);
 assert.deepEqual((await runs.getByGoal(intake.goalId))?.resourceWait, wait);
 assert.equal((await new CognitiveService(dbPath, f.options).continue(intake.goalId)).stopReason, "paused");
 assert.deepEqual(f.counts(), { fetches: 0, modelCalls: 0 });
 assert.equal((await command("resume-research-wait", initial)).status, 409);
 db.updateState({ status: "PAUSED" });
 assert.equal((await command("resume-research-wait", paused)).status, 409);
 assert.equal(db.getState().status, "PAUSED");
 db.updateState({ status: "IN_PROGRESS" });
 const resumed = await command("resume-research-wait", paused);
 assert.equal(resumed.status, 200);
 assert.equal((await resumed.json()).publicResearchWait.paused, false);
 assert.deepEqual((await runs.getByGoal(intake.goalId))?.resourceWait, wait);
 assert.equal((await command("pause-research-wait", initial)).status, 409);
 assert.equal((await command("resume-research-wait", paused)).status, 409);
});

// Deterministic transport/model fixtures test integration; these are not live AI/data evidence.
async function fixture() {
 const root = await mkdtemp(join(tmpdir(), "goriq-public-research-runtime-"));
 const dbPath = join(root, "compass.db"), dataRoot = join(root, "data"), manifestPath = join(root, "research.json");
 await mkdir(dataRoot);
 const db = new CompassStore(dbPath);
 const record = db.setGoal({ title: "公開最新版を調べ、出典付きCSVと確認メモを保存してください。", successCriteria: ["版と公開日時が出典付きCSVに保存される", "同じ取得結果の確認メモを取得できる"], constraints: ["Read only the admitted public source", "Never overwrite existing artifacts"] });
 db.close();
 const goal = compassGoalToLoopGoal(record), goalId = goalWorkStateId(goal);
 const manifest = { version: 1, goalId, goalDigest: cognitiveDigest(goal), sources: [{ id: "release", url: "https://example.com/latest" }], outcomes: [{ id: "release-report", sourceId: "release", fields: [{ jsonField: "tag_name", label: "Version" }, { jsonField: "published_at", label: "Published UTC" }], csvPath: "release.csv", memoPath: "release.md", criteria: ["criterion-1", "criterion-2"], publishedAtField: "published_at" }] };
 await writeFile(manifestPath, JSON.stringify(manifest));
 let fetches = 0, modelCalls = 0, version = "v1.2.3", unapprovedValue = "NOT_FOR_ARTIFACT_OR_MEMORY";
 const choose: PrimaryBrainAdapter["plan"] = async context => {
  modelCalls++;
  assert.equal(fetches, 0, "selection precedes acquisition");
  const id = context.candidates[0].id;
  return { candidateId: id, plan: [{ candidateId: id, objective: "Read the admitted source and verify both artifacts", expectedOutcome: "Source-derived CSV and memo" }], assessment: "Use the host-admitted research capability", hypotheses: [], expectedOutcome: "Verified artifacts", confidence: 0.8, requiredEvidence: ["source-readback"], recoveryOptions: [], escalation: "none" };
 };
 const brain: PrimaryBrainAdapter = { id: "fixture-brain", plan: choose, infer: choose, classify: choose, summarize: choose, hypothesize: choose, critique: choose, async estimateConfidence() { return 0.8; } };
 const options: CognitiveRuntimeOptions = { brain, publicResearch: { manifestPath, dataRoot,
  sourcePolicyJson: JSON.stringify({ version: 1, sources: [{ url: "https://example.com/latest", sourceClass: "official", fields: ["tag_name", "published_at"] }] }),
  transport: { resolve: async () => [{ address: "93.184.216.34", family: 4 }], fetchImpl: async () => { fetches++; return new Response(JSON.stringify({ tag_name: version, published_at: "2026-01-01T00:00:00Z", private_unused: unapprovedValue }), { headers: { "content-type": "application/json" } }); } },
 } };
 return { root, dbPath, dataRoot, manifestPath, goalId, manifest, options, changeUnapproved() { unapprovedValue = "DIFFERENT_UNUSED_COUNTER"; }, changeVersion() { version = "v1.2.4"; }, counts: () => ({ fetches, modelCalls }) };
}

test("normal CognitiveService acquires its own facts and verifies both artifacts without caller-supplied answers", async () => {
 const f = await fixture(); try {
  const service = new CognitiveService(f.dbPath, f.options);
  assert.equal((await service.status()).localActionsConfigured, true);
  const result = await service.continue(f.goalId);
  assert.equal(result.stopReason, "goal_complete");
  assert.equal(result.goalEvaluation?.achieved, true);
  assert.equal(f.counts().modelCalls, 1);
  const csv = await readFile(join(f.dataRoot, "release.csv"), "utf8"), memo = await readFile(join(f.dataRoot, "release.md"), "utf8");
  for (const text of [csv, memo.replaceAll("\\.", ".")]) { assert.match(text, /v1\.2\.3/); assert.match(text, /https:\/\/example\.com\/latest/); assert.doesNotMatch(text, /NOT_FOR_ARTIFACT_OR_MEMORY/); }
  const resumed = new CognitiveService(f.dbPath, f.options);
  f.changeUnapproved();
  assert.equal((await resumed.status()).goalComplete, true);
  assert.equal((await resumed.continue(f.goalId)).stopReason, "goal_complete");
  assert.equal((await resumed.status()).attempts, 1, "verified writes are not repeated on resume");
 } finally { await rm(f.root, { recursive: true, force: true }); }
});

test("shared criterion receipts retain both outcomes across partial resume and reject tampering of the first", async () => {
 const f = await fixture(); try {
  f.manifest.outcomes.push({ ...f.manifest.outcomes[0], id: "second", csvPath: "second.csv", memoPath: "second.md" });
  await writeFile(f.manifestPath, JSON.stringify(f.manifest));
  const options = { ...f.options, brain: undefined };
  const first = await new CognitiveService(f.dbPath, options).continue(f.goalId, { maxCycles: 1 });
  assert.notEqual(first.goalEvaluation?.achieved, true);
  f.changeUnapproved();
  const resumed = new CognitiveService(f.dbPath, options);
  assert.equal((await resumed.continue(f.goalId)).stopReason, "goal_complete");
  assert.equal((await new CognitiveService(f.dbPath, options).status()).goalComplete, true);
  await writeFile(join(f.dataRoot, "release.csv"), "tampered first artifact");
  const tampered = new CognitiveService(f.dbPath, options);
  assert.equal((await tampered.status()).goalComplete, false);
  await assert.rejects(tampered.continue(f.goalId), /revalidat|artifact|research/i);
  assert.match(await readFile(join(f.dataRoot, "second.csv"), "utf8"), /v1\.2\.3/);
 } finally { await rm(f.root, { recursive: true, force: true }); }
});

test("completed research is revalidated and a changed artifact cannot inherit stale PASS", async () => {
 const f = await fixture(); try {
  await new CognitiveService(f.dbPath, f.options).continue(f.goalId);
  await writeFile(join(f.dataRoot, "release.csv"), "tampered owner content");
  const resumed = new CognitiveService(f.dbPath, f.options);
  assert.equal((await resumed.status()).goalComplete, false);
  await assert.rejects(resumed.continue(f.goalId), /revalidat|artifact|research/i);
  assert.equal(await readFile(join(f.dataRoot, "release.csv"), "utf8"), "tampered owner content");
 } finally { await rm(f.root, { recursive: true, force: true }); }
});

test("automatic progress reads verify the saved edition without re-contacting its source", async () => {
 const f = await fixture();
 try {
  const service = new CognitiveService(f.dbPath, f.options);
  assert.equal((await service.continue(f.goalId)).stopReason, "goal_complete");
  const reads = f.counts().fetches;
  f.changeVersion();
  for (let count = 0; count < 4; count++) {
   const progress = await service.status("progress");
   assert.equal(progress.goalComplete, true);
   assert.equal(progress.publicResearchSnapshotOnly, true);
   assert.equal(progress.publicResearchOutputs?.length, 2);
  }
  assert.equal(f.counts().fetches, reads, "automatic observations do not spend the source's request quota");
  const current = await service.status();
  assert.equal(current.goalComplete, false, "an explicit check still detects changed source values");
  assert.equal(current.publicResearchSnapshotOnly, undefined);
  assert.equal(f.counts().fetches, reads + 1);
  await writeFile(join(f.dataRoot, "release.csv"), "changed after completion");
  const damaged = await service.status("progress");
  assert.equal(damaged.goalComplete, false);
  assert.equal(damaged.publicResearchOutputs, undefined);
  assert.equal(f.counts().fetches, reads + 1);
 } finally { await rm(f.root, { recursive: true, force: true }); }
});

test("progress follows active Work Runs and respects the owner's pause and terminal states", async () => {
 const f = await fixture();
 const { CompassWorkRunStore } = await import("../src/orchestrator/compass-work-run-store.ts");
 const { createQueuedWorkRun } = await import("../src/orchestrator/work-run-state.ts");
 const db = new CompassStore(f.dbPath);
 try {
  const service = new CognitiveService(f.dbPath, f.options);
  const runs = new CompassWorkRunStore(db);
  const queued = createQueuedWorkRun(f.goalId);
  assert.equal((await service.status("progress")).workInProgress, false);
  await runs.put(queued);
  db.updateState({ status: "IN_PROGRESS" });
  assert.equal((await service.status("progress")).workInProgress, true);
  db.updateState({ status: "PAUSED" });
  assert.equal((await service.status("progress")).workInProgress, false);
  db.updateState({ status: "IN_PROGRESS" });
  for (const phase of ["COMPLETED", "HUMAN_GATE", "BLOCKED", "FAILED"] as const) {
   await runs.put({ ...queued, phase });
   assert.equal((await service.status("progress")).workInProgress, false);
  }
  await runs.put(queued);
  const { OwnerRequirementIntake } = await import("../src/orchestrator/owner-requirement-intake.ts");
  const intake = new OwnerRequirementIntake(db);
  intake.capture(intake.prepare("承認", "pending-requirement", { decision: "accept", statement: "確定した要件を仕様に反映する" }), f.goalId, []);
  const waiting = await service.status("progress");
  assert.equal(waiting.workInProgress, false);
  assert.match(waiting.blockers.join(" "), /spec_sync_pending|要件.*仕様/);
  assert.equal(f.counts().fetches, 0);
 } finally { db.close(); await rm(f.root, { recursive: true, force: true }); }
});

test("only the current completed research Goal can download its verified CSV and memo offline", async () => {
 const f = await fixture(); try {
  const service = new CognitiveService(f.dbPath, f.options);
  await assert.rejects(service.output(f.goalId, "research-1-csv"));
  assert.deepEqual(f.counts(), { fetches: 0, modelCalls: 0 });
  assert.equal((await service.continue(f.goalId)).stopReason, "goal_complete");
  const resumed = new CognitiveService(f.dbPath, f.options);
  const expected = [
   { id: "research-1-csv", format: "csv", filename: "release.csv", contentType: "text/csv; charset=utf-8" },
   { id: "research-1-md", format: "md", filename: "release.md", contentType: "text/markdown; charset=utf-8" },
  ];
  const expectedOutputs = expected.map(({ id, format, filename }) => ({ id, format, filename }));
  assert.deepEqual((await resumed.status()).publicResearchOutputs, expectedOutputs);
  f.changeVersion();
  const refreshed = await resumed.status();
  assert.equal(refreshed.goalComplete, false, "fresh source verification reports the change");
  assert.deepEqual(refreshed.publicResearchOutputs, expectedOutputs, "verified saved bytes remain available after source change");
  const counts = f.counts();
  for (const { id, filename, contentType } of expected) {
   assert.deepEqual(await resumed.output(f.goalId, id), { bytes: await readFile(join(f.dataRoot, filename)), filename, contentType });
  }
  await assert.rejects(resumed.output(f.goalId, "research-8-csv"));
  const db = new CompassStore(f.dbPath);
  try {
   const states = new CompassWorkStateStoreAdapter(db), work = (await states.get(f.goalId))!;
   await states.put({ ...work, status: "IN_PROGRESS" });
   await assert.rejects(resumed.output(f.goalId, "research-1-csv"));
   await states.put(work);
   await writeFile(join(f.dataRoot, "release.csv"), "tampered owner content");
   await assert.rejects(resumed.output(f.goalId, "research-1-csv"));
   db.setGoal({ title: "New unrelated Goal", successCriteria: ["New evidence"] });
   await assert.rejects(resumed.output(f.goalId, "research-1-md"));
  } finally { db.close(); }
  assert.deepEqual(f.counts(), counts, "downloads never acquire public data or invoke the model");
 } finally { await rm(f.root, { recursive: true, force: true }); }
});

test("a completed research WorkState cannot expose artifacts before canonical Goal finalization", async () => {
 const f = await fixture(); try {
  const service = new CognitiveService(f.dbPath, f.options);
  assert.equal((await service.continue(f.goalId)).stopReason, "goal_complete");
  const db = new CompassStore(f.dbPath);
  try {
   const work = await new CompassWorkStateStoreAdapter(db).get(f.goalId);
   assert.equal(work?.status, "COMPLETED");
   for (const status of ["continue", "PAUSED"]) {
    db.updateState({ status });
    assert.equal((await service.status()).publicResearchOutputs, undefined);
    await assert.rejects(service.output(f.goalId, "research-1-csv"));
   }
   db.updateState({ status: "goal_complete" });
   const stateStore = new CognitiveStateStore(join(f.root, "cognitive"), { tenantId: "local", principalId: "owner" });
   const state = (await stateStore.get(f.goalId))!;
   await stateStore.save({ ...state, pending_action: {
    actionId: state.attempts[0].actionId, fingerprint: "a".repeat(64), startedAt: new Date().toISOString(),
   } }, state.revision);
   assert.equal((await service.status()).publicResearchOutputs, undefined);
   await assert.rejects(service.output(f.goalId, "research-1-csv"));
  } finally { db.close(); }
 } finally { await rm(f.root, { recursive: true, force: true }); }
});

test("a Goal paused during verified file read cannot return the saved bytes", async t => {
 const f = await fixture(); try {
  const service = new CognitiveService(f.dbPath, f.options);
  assert.equal((await service.continue(f.goalId)).stopReason, "goal_complete");
  const download = CognitivePublicResearchOutcomeCatalog.prototype.downloadVerifiedOutput;
  const mock = t.mock.method(CognitivePublicResearchOutcomeCatalog.prototype, "downloadVerifiedOutput",
   async function (this: CognitivePublicResearchOutcomeCatalog, ...args: Parameters<typeof download>) {
    const result = await download.call(this, ...args);
    const db = new CompassStore(f.dbPath);
    try { db.updateState({ status: "PAUSED" }); } finally { db.close(); }
    return result;
   });
  await assert.rejects(service.output(f.goalId, "research-1-md"), /Goal changed before download/);
  assert.equal(mock.mock.callCount(), 1, "pause occurs after the actual saved-file read");
 } finally { await rm(f.root, { recursive: true, force: true }); }
});

test("missing source authority and conflicting contracts fail before model or network", async () => {
 const f = await fixture(); try {
  await assert.rejects(new CognitiveService(f.dbPath, { ...f.options, publicResearch: { ...f.options.publicResearch!, sourcePolicyJson: "" } }).continue(f.goalId));
  await assert.rejects(new CognitiveService(f.dbPath, { ...f.options, localOutcomes: { manifestPath: f.manifestPath, dataRoot: f.dataRoot } }).continue(f.goalId), /one local work contract/i);
  assert.deepEqual(f.counts(), { fetches: 0, modelCalls: 0 });
 } finally { await rm(f.root, { recursive: true, force: true }); }
});

test("paused research performs no acquisition or model selection", async () => {
 const f = await fixture(); try {
  const db = new CompassStore(f.dbPath); db.updateState({ status: "PAUSED" }); db.close();
  assert.equal((await new CognitiveService(f.dbPath, f.options).continue(f.goalId)).stopReason, "paused");
  assert.deepEqual(f.counts(), { fetches: 0, modelCalls: 0 });
 } finally { await rm(f.root, { recursive: true, force: true }); }
});

test("a host-admitted one-sentence request selects exactly one verified research contract before intake", async () => {
 const f = await fixture();
 try {
  const { prepareCognitivePublicResearchIntake, loadCognitivePublicResearchOutcomes } = await import("../src/gai/cognitive-public-research-outcomes.ts");
  const research = f.options.publicResearch!;
  const request = "公式の最新版を調べて、版と公開日時をCSVにまとめてください。";
  const preset = { version: 2, request, successCriteria: ["出典付きCSVと確認メモの版と公開日時を照合できる"],
   constraints: ["承認済みの公式情報源だけから取得する"], sources: f.manifest.sources,
   outcomes: [{ ...f.manifest.outcomes[0], criteria: ["criterion-1"] }] };
  assert.equal(await prepareCognitivePublicResearchIntake(research, request), null, "existing fixed Goal manifests keep their explicit entry");
  await writeFile(f.manifestPath, JSON.stringify(preset));
  assert.equal(await prepareCognitivePublicResearchIntake(research, request + " 続けて別サイトにも送ってください。"), null);
  const selection = await prepareCognitivePublicResearchIntake(research, "  " + request.slice(0, -1) + "  ");
  assert.ok(selection);
  assert.equal(selection.goal.description, request);
  assert.equal(selection.goalId, goalWorkStateId(selection.goal));
  const restored = await loadCognitivePublicResearchOutcomes(f.manifestPath, f.dataRoot, selection.goalId, selection.goal, research);
  assert.equal(restored.contractDigest, selection.contractDigest);
  assert.deepEqual(f.counts(), { fetches: 0, modelCalls: 0 });
  await assert.rejects(loadCognitivePublicResearchOutcomes(f.manifestPath, f.dataRoot, selection.goalId,
   { ...selection.goal, successCriteria: ["別の受入条件"] }, research), /Goal|scope/);
  await writeFile(f.manifestPath, JSON.stringify({ ...preset, successCriteria: [...preset.successCriteria, "照合手順のない条件"] }));
  await assert.rejects(prepareCognitivePublicResearchIntake(research, request), /criterion/i);
  assert.deepEqual(f.counts(), { fetches: 0, modelCalls: 0 });
 } finally { await rm(f.root, { recursive: true, force: true }); }
});

test("the canonical owner research intake atomically queues its bound Work Run and protects a hold", async () => {
 const f = await fixture();
 const { CompassGoalDecisionStoreAdapter, CompassGoalRegistryAdapter } = await import("../src/orchestrator/compass-goal-controller.ts");
 const { CompassWorkRunStore } = await import("../src/orchestrator/compass-work-run-store.ts");
 const { GoalControllerRuntime } = await import("../src/orchestrator/goal-controller-runtime.ts");
 const db = new CompassStore(join(f.root, "research-intake.db"));
 try {
  const decisions = new CompassGoalDecisionStoreAdapter(db);
  const controller = new GoalControllerRuntime({ registry: new CompassGoalRegistryAdapter(db), decisionStore: decisions });
  const request = {
   source: "jarvis" as const,
   text: "公式の最新版を調べて、版をCSVにまとめてください。",
   sourceContext: { ownerPublicResearchContractDigest: "a".repeat(64) },
   goalContract: { successCriteria: ["公式値と保存版が一致"], constraints: ["承認済み公開元から取得"] },
   idempotencyKey: "owner-research-a",
  };
  db.updateState({ status: "PAUSED" });
  await assert.rejects(controller.handle(request), /paused/i);
  assert.equal(db.getGoal(), null);
  db.updateState({ status: "continue" });
  const accepted = await controller.handle(request);
  assert.ok(accepted.goalId);
  assert.equal(decisions.getOwnerPublicResearchDigest(accepted.goalId), "a".repeat(64));
  assert.equal((await new CompassWorkRunStore(db).getByGoal(accepted.goalId))?.phase, "QUEUED");
  const work = await new CompassWorkRunStore(db).getByGoal(accepted.goalId);
  assert.equal((await controller.handle(request)).goalId, accepted.goalId);
  assert.deepEqual(await new CompassWorkRunStore(db).getByGoal(accepted.goalId), work);
  await assert.rejects(controller.handle({ ...request, sourceContext: { ownerPublicResearchContractDigest: "b".repeat(64) } }), /IDEMPOTENCY_CONFLICT/);
 } finally { db.close(); await rm(f.root, { recursive: true, force: true }); }
});

for (const pauseAt of ["planning", "acquisition"] as const) test("owner pause stops public research before publication during " + pauseAt, async () => {
 const f = await fixture();
 const pause = () => {
  const db = new CompassStore(f.dbPath);
  try { db.updateState({ status: "PAUSED" }); } finally { db.close(); }
 };
 try {
  const options = f.options;
  if (pauseAt === "planning") {
   const brain = options.brain!;
   options.brain = { ...brain, async plan(input) {
    const decision = await brain.plan(input);
    pause();
    return decision;
   } };
  } else {
   const transport = options.publicResearch!.transport!;
   const fetch = transport.fetchImpl!;
   transport.fetchImpl = async (...input) => {
    const response = await fetch(...input);
    pause();
    return response;
   };
  }
  const answer = await new CognitiveService(f.dbPath, options).continue(f.goalId);
  assert.equal(answer.stopReason, "paused");
  assert.equal(f.counts().fetches, pauseAt === "planning" ? 0 : 1);
  await assert.rejects(readFile(join(f.dataRoot, "release.csv")), { code: "ENOENT" });
  await assert.rejects(readFile(join(f.dataRoot, "release.md")), { code: "ENOENT" });
 } finally { await rm(f.root, { recursive: true, force: true }); }
});

test("missing research host configuration holds the original queued Work Run without using another executor", async () => {
 const f = await fixture();
 const { spawnSync } = await import("node:child_process");
 const { CompassGoalDecisionStoreAdapter, CompassGoalRegistryAdapter } = await import("../src/orchestrator/compass-goal-controller.ts");
 const { CompassWorkRunStore } = await import("../src/orchestrator/compass-work-run-store.ts");
 const { GoalControllerRuntime } = await import("../src/orchestrator/goal-controller-runtime.ts");
 const dbPath = join(f.root, "held-intake.db");
 const db = new CompassStore(dbPath);
 try {
  const decisions = new CompassGoalDecisionStoreAdapter(db);
  const controller = new GoalControllerRuntime({ registry: new CompassGoalRegistryAdapter(db), decisionStore: decisions });
  const accepted = await controller.handle({
   source: "jarvis", text: "公式の最新版をCSVにまとめてください。",
   sourceContext: { ownerPublicResearchContractDigest: "a".repeat(64) },
   goalContract: { successCriteria: ["公式値と保存版が一致"], constraints: [] },
  });
  assert.ok(accepted.goalId);
  const child = spawnSync(process.execPath, ["scripts/jarvis-goal-executor.ts"], {
   env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT, JARVIS_GOAL_EXECUTION_COMPASS_PATH: dbPath,
    JARVIS_GOAL_EXECUTION_GOAL_ID: accepted.goalId, NODE_ENV: "test" }, encoding: "utf8", timeout: 7000,
  });
  const held = await new CompassWorkRunStore(db).getByGoal(accepted.goalId);
  assert.equal(held?.phase, "QUEUED", child.stderr);
  assert.equal(held?.nextAction, "PUBLIC_RESEARCH_EXECUTION_CONTRACT_UNAVAILABLE");
  assert.equal(child.status, 0, child.stderr);
  assert.equal(decisions.getOwnerPublicResearchDigest(accepted.goalId), "a".repeat(64));
  assert.equal(await new CompassWorkStateStoreAdapter(db).get(accepted.goalId), null);
 } finally { db.close(); await rm(f.root, { recursive: true, force: true }); }
});

for (const caseName of ["unchanged", "changed saved CSV", "changed official fields", "owner pause at verification commit", "owner blocker at verification commit"] as const) test("public research resumes after both files were saved, " + caseName, async t => {
 const f = await fixture();
 const { LocalFileCapability } = await import("../src/orchestrator/local-file-capability.ts");
 const publish = LocalFileCapability.prototype.createBytes;
 let published = 0;
 const intercepted = t.mock.method(LocalFileCapability.prototype, "createBytes",
  async function(this: InstanceType<typeof LocalFileCapability>, ...args: Parameters<typeof publish>) {
   const result = await publish.call(this, ...args);
   if (result.status === "created" && ++published === 2) {
    const db = new CompassStore(f.dbPath);
    try { db.updateState({ status: "PAUSED" }); } finally { db.close(); }
   }
   return result;
  });
 try {
  assert.equal((await new CognitiveService(f.dbPath, f.options).continue(f.goalId)).stopReason, "paused");
  assert.equal(published, 2);
  intercepted.mock.restore();
  const csvPath = join(f.dataRoot, "release.csv");
  if (caseName === "changed saved CSV") await writeFile(csvPath, "foreign replacement");
  if (caseName === "changed official fields") f.changeVersion();
  const saved = await Promise.all([csvPath, join(f.dataRoot, "release.md")].map(file => readFile(file)));
  const db = new CompassStore(f.dbPath);
  try { db.updateState({ status: "continue" }); } finally { db.close(); }
  const resumed = new CognitiveService(f.dbPath, f.options);
  const held = caseName !== "unchanged";
  if (caseName === "owner pause at verification commit" || caseName === "owner blocker at verification commit") {
   const pause = caseName === "owner pause at verification commit";
   const { CognitiveCore } = await import("../src/gai/cognitive-core.ts");
   const reconcile = CognitiveCore.prototype.reconcileVerifiedAction;
   t.mock.method(CognitiveCore.prototype, "reconcileVerifiedAction", async function(this: InstanceType<typeof CognitiveCore>, ...args: Parameters<typeof reconcile>) {
    const stopped = new CompassStore(f.dbPath);
    try { stopped.updateState(pause ? { status: "PAUSED" } : { blockers: ["owner_review_pending"] }); } finally { stopped.close(); }
    return reconcile.call(this, ...args);
   });
   assert.equal((await resumed.continue(f.goalId)).stopReason, pause ? "paused" : "blocked");
   const stopped = new CompassStore(f.dbPath);
   try {
    const work = await new CompassWorkStateStoreAdapter(stopped).get(f.goalId);
    assert.ok(!work?.verificationResults.some(result => result.passed));
    if (!pause) assert.deepEqual(stopped.getState().blockers, ["owner_review_pending"]);
   } finally { stopped.close(); }
  } else if (held) await assert.rejects(resumed.continue(f.goalId), /PUBLIC_RESEARCH_PENDING_RECONCILIATION_REQUIRED/);
  else assert.equal((await resumed.continue(f.goalId)).stopReason, "goal_complete");
  assert.equal(f.counts().modelCalls, 1);
  assert.deepEqual(await Promise.all([csvPath, join(f.dataRoot, "release.md")].map(file => readFile(file))), saved);
  const checkpoint = await new CognitiveStateStore(join(f.root, "cognitive"), { tenantId: "local", principalId: "owner" }).get(f.goalId);
  assert.equal(Boolean(checkpoint?.pending_action), held);
  if (!held) assert.deepEqual(await resumed.output(f.goalId, "research-1-csv").then(value => value.bytes), saved[0]);
 } finally { await rm(f.root, { recursive: true, force: true }); }
});

test("a failed public acquisition retains its canonical WorkState outcome without publishing files", async () => {
 const f = await fixture();
 try {
  f.options.publicResearch!.transport!.fetchImpl = async () => new Response(null, { status: 503 });
  await new CognitiveService(f.dbPath, f.options).continue(f.goalId);
  const db = new CompassStore(f.dbPath);
  try {
   const work = await new CompassWorkStateStoreAdapter(db).get(f.goalId);
   assert.ok(work);
   assert.ok(work.blockers.includes("public_research_unavailable"));
   assert.ok(work.childWorkItems.some(item => item.status === "BLOCKED"));
  } finally { db.close(); }
  await assert.rejects(readFile(join(f.dataRoot, "release.csv")), { code: "ENOENT" });
 } finally { await rm(f.root, { recursive: true, force: true }); }
});

const sourceRetryCases = ["pause and resume", "interrupted scheduler write", "elapsed retry limit", "a newly committed human gate",
 "native claim with a concurrent human gate", "a second throttled outcome", "receipt reconciliation before a second throttle"];
for (const scenario of sourceRetryCases) test("a bounded source retry preserves the same work through " + scenario, async t => {
 const observedAt = Date.now();
 t.mock.timers.enable({ apis: ["Date"], now: observedAt });
 const f = await fixture();
 const { CompassGoalDecisionStoreAdapter, CompassGoalRegistryAdapter } = await import("../src/orchestrator/compass-goal-controller.ts");
 const { CompassWorkRunStore } = await import("../src/orchestrator/compass-work-run-store.ts");
 const { GoalControllerRuntime } = await import("../src/orchestrator/goal-controller-runtime.ts");
 const { prepareCognitivePublicResearchIntake } = await import("../src/gai/cognitive-public-research-outcomes.ts");
 const dbPath = join(f.root, "limited.db"), db = new CompassStore(dbPath);
 try {
  const research = f.options.publicResearch!;
  const request = "公式の最新版を調べて、出典付きCSVにまとめてください。";
  const reconcile = scenario === "receipt reconciliation before a second throttle";
  const twoOutcomes = reconcile || scenario === "a second throttled outcome";
  if (twoOutcomes) {
   f.manifest.outcomes.push({ ...f.manifest.outcomes[0], id: "second", csvPath: "second.csv", memoPath: "second.md" });
  }
  await writeFile(f.manifestPath, JSON.stringify({ version: 2, request, successCriteria: ["版と日時を照合できる", "確認メモを保存できる"],
   constraints: ["承認済みの公開元を読む"], sources: f.manifest.sources, outcomes: f.manifest.outcomes }));
  const intake = await prepareCognitivePublicResearchIntake(research, request);
  assert.ok(intake);
  const runs = new CompassWorkRunStore(db);
  const controller = new GoalControllerRuntime({ registry: new CompassGoalRegistryAdapter(db), decisionStore: new CompassGoalDecisionStoreAdapter(db) });
  await controller.handle({ source: "jarvis", text: request, goalContract: intake.goal,
   sourceContext: { ownerPublicResearchContractDigest: intake.contractDigest } });
  const originalRunId = (await runs.getByGoal(intake.goalId))?.runId;
  if (scenario === "native claim with a concurrent human gate") {
   const { spawnSync } = await import("node:child_process");
   const storeUrl = new URL("../src/orchestrator/compass-work-run-store.ts", import.meta.url);
   const dbUrl = new URL("../src/compass/store.ts", import.meta.url);
   const catalogUrl = new URL("../src/gai/cognitive-public-research-outcomes.ts", import.meta.url);
   const preload = `
    import { CompassStore } from ${JSON.stringify(dbUrl.href)};
    import { CompassWorkRunStore } from ${JSON.stringify(storeUrl.href)};
    import { CognitivePublicResearchOutcomeCatalog } from ${JSON.stringify(catalogUrl.href)};
    CognitivePublicResearchOutcomeCatalog.prototype.register = () => { throw Error("Owner gate should precede research registration"); };
    const put = CompassWorkRunStore.prototype.put;
    CompassWorkRunStore.prototype.put = async function(state, guard) {
     if (state.nextAction === "Execute accepted Goal") {
      const db = new CompassStore(process.env.JARVIS_GOAL_EXECUTION_COMPASS_PATH);
      const store = new CompassWorkRunStore(db);
      try { await put.call(store, {...await store.getByGoal(state.goalId), phase: "HUMAN_GATE"}); }
      finally { db.close(); }
     }
     return put.call(this, state, guard);
    };
   `;
   const child = spawnSync(process.execPath, ["--import", "data:text/javascript," + encodeURIComponent(preload), "scripts/jarvis-goal-executor.ts"], {
    env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT, JARVIS_GOAL_EXECUTION_COMPASS_PATH: dbPath,
     JARVIS_GOAL_EXECUTION_GOAL_ID: intake.goalId, GORIQ_PUBLIC_RESEARCH_MANIFEST: f.manifestPath, GORIQ_LOCAL_DATA_ROOT: f.dataRoot,
     JARVIS_RESEARCH_SOURCE_POLICY_JSON: research.sourcePolicyJson, NODE_ENV: "test" },
    encoding: "utf8", timeout: 7000,
   });
   assert.equal(child.status, 0, child.stderr);
   assert.equal((await runs.getByGoal(intake.goalId))?.phase, "HUMAN_GATE");
   assert.equal(await new CompassWorkStateStoreAdapter(db).get(intake.goalId), null);
   return;
  }
  const fetch = research.transport!.fetchImpl!;
  const requestsAtFirstWait = reconcile ? 2 : 1;
  let requests = 0;
  research.transport!.fetchImpl = async (...args) => {
   requests++;
   if (requests === 2) {
    const state = new CognitiveStateStore(join(f.root, "cognitive"), { tenantId: "local", principalId: "owner" });
    assert.equal((await state.get(intake.goalId))?.pending_action?.researchRetry, undefined, "the retry permit is consumed before requesting");
   }
   if (requests === requestsAtFirstWait || (twoOutcomes && requests === requestsAtFirstWait + 2)) {
    return new Response(null, { status: 429, headers: { "Retry-After": "480" } });
   }
   return fetch(...args);
  };
  if (scenario === "a newly committed human gate") {
   const originalPut = CompassWorkRunStore.prototype.put;
   const mock = t.mock.method(CompassWorkRunStore.prototype, "put", async function(
    this: InstanceType<typeof CompassWorkRunStore>, ...[next, guard]: Parameters<typeof originalPut>
   ) {
    mock.mock.restore();
    const existing = await runs.getByGoal(intake.goalId);
    assert.ok(existing);
    await originalPut.call(runs, { ...existing, phase: "HUMAN_GATE" });
    await originalPut.call(this, next, guard);
   });
   assert.equal((await new CognitiveService(dbPath, f.options).continue(intake.goalId)).stopReason, "approval_required");
   assert.equal((await runs.getByGoal(intake.goalId))?.phase, "HUMAN_GATE");
   assert.equal(requests, 1);
   return;
  }
  if (reconcile) {
   const { LocalFileCapability } = await import("../src/orchestrator/local-file-capability.ts");
   const publish = LocalFileCapability.prototype.createBytes;
   let files = 0;
   const interrupted = t.mock.method(LocalFileCapability.prototype, "createBytes",
    async function(this: InstanceType<typeof LocalFileCapability>, ...args: Parameters<typeof publish>) {
     const result = await publish.call(this, ...args);
     if (result.status === "created" && ++files === 2) db.updateState({ status: "PAUSED" });
     return result;
    });
   assert.equal((await new CognitiveService(dbPath, f.options).continue(intake.goalId)).stopReason, "paused");
   interrupted.mock.restore();
   assert.equal(files, 2);
   db.updateState({ status: "RUNNING" });
  }
  const first = await new CognitiveService(dbPath, f.options).continue(intake.goalId);
  assert.ok(first.goalEvaluation?.remainingGaps.includes("resource_wait:public_research_rate_limited"));
  const stored = await runs.getByGoal(intake.goalId);
  assert.equal(stored?.runId, originalRunId);
  assert.equal(stored?.resourceWait?.retryAt, new Date(observedAt + 480_000).toISOString());
  assert.equal(stored?.resourceWait?.checks, 1);
  assert.equal((await new CognitiveService(dbPath, f.options).status()).attempts, 0);
  if (!reconcile) await assert.rejects(readFile(join(f.dataRoot, "release.csv")), { code: "ENOENT" });
  if (scenario === "interrupted scheduler write") {
   assert.ok(stored);
   // Emulate the process stopping after its private action checkpoint, before the WorkRun projection landed.
   await runs.put({ ...stored, resourceWait: undefined });
  }
  t.mock.timers.setTime(observedAt + 479_999);
  await new CognitiveService(dbPath, f.options).continue(intake.goalId);
  assert.equal(requests, requestsAtFirstWait);
  assert.deepEqual((await runs.getByGoal(intake.goalId))?.resourceWait, stored?.resourceWait);
  if (scenario === "elapsed retry limit") {
   t.mock.timers.setTime(observedAt + 30 * 60_000);
   const result = await new CognitiveService(dbPath, f.options).continue(intake.goalId);
   assert.equal(result.stopReason, "blocked");
   assert.equal((await runs.getByGoal(intake.goalId))?.phase, "BLOCKED");
   assert.equal(requests, 1);
   assert.equal(f.counts().modelCalls, 1);
   return;
  }
  t.mock.timers.setTime(observedAt + 480_000);
  db.updateState({ status: "PAUSED" });
  assert.equal((await new CognitiveService(dbPath, f.options).continue(intake.goalId)).stopReason, "paused");
  assert.equal(requests, requestsAtFirstWait);
  db.updateState({ status: "RUNNING" });
  const resumed = new CognitiveService(dbPath, f.options);
  if (twoOutcomes) {
   const firstResume = await resumed.continue(intake.goalId);
   assert.ok(firstResume.goalEvaluation?.remainingGaps.includes("resource_wait:public_research_rate_limited"));
   assert.equal(requests, requestsAtFirstWait + 2);
   const waiting = await runs.getByGoal(intake.goalId);
   assert.equal(waiting?.resourceWait?.firstObservedAt, new Date(observedAt + 480_000).toISOString());
   const firstCSV = await readFile(join(f.dataRoot, "release.csv"));
   const workA = (await new CompassWorkStateStoreAdapter(db).get(intake.goalId))?.verificationResults;
   assert.ok(workA?.filter(result => result.passed).length);
   t.mock.timers.setTime(observedAt + 960_000);
   assert.equal((await new CognitiveService(dbPath, f.options).continue(intake.goalId)).stopReason, "goal_complete");
   assert.equal(f.counts().modelCalls, 2);
   assert.deepEqual(await readFile(join(f.dataRoot, "release.csv")), firstCSV);
   assert.match(await readFile(join(f.dataRoot, "second.csv"), "utf8"), /v1\.2\.3/);
   return;
  }
  assert.equal((await resumed.continue(intake.goalId)).stopReason, "goal_complete");
  assert.equal(requests, 2);
  assert.equal(f.counts().modelCalls, 1);
  assert.equal((await runs.getByGoal(intake.goalId))?.runId, originalRunId);
  assert.equal((await runs.getByGoal(intake.goalId))?.resourceWait, undefined);
  assert.match((await resumed.output(intake.goalId, "research-1-csv")).bytes.toString("utf8"), /v1\.2\.3/);
 } finally { db.close(); await rm(f.root, { recursive: true, force: true }); }
});


test("two admitted research presets support an approved successor and immutable readback of the first Goal", async () => {
 const f = await fixture();
 const { CompassGoalDecisionStoreAdapter, CompassGoalRegistryAdapter } = await import("../src/orchestrator/compass-goal-controller.ts");
 const { CompassWorkRunStore } = await import("../src/orchestrator/compass-work-run-store.ts");
 const { CompassApprovedNextWork } = await import("../src/orchestrator/approved-next-work.ts");
 const { GoalControllerRuntime } = await import("../src/orchestrator/goal-controller-runtime.ts");
 const { prepareCognitivePublicResearchIntake } = await import("../src/gai/cognitive-public-research-outcomes.ts");
 const dbPath = join(f.root, "successor.db"), db = new CompassStore(dbPath);
 try {
  const research = f.options.publicResearch!;
  const first = {
   request: "公式の一件目を調べて、版をCSVにまとめてください。",
   successCriteria: ["公式の版と公開日時を照合できる"], constraints: ["承認済みの公開元を読む"],
   sources: f.manifest.sources, outcomes: [{ ...f.manifest.outcomes[0], criteria: ["criterion-1"] }],
  };
  const second = { ...first, request: "公式の二件目を調べて、版をCSVにまとめてください。",
   outcomes: [{ ...first.outcomes[0], csvPath: "second.csv", memoPath: "second.md" }] };
  await writeFile(f.manifestPath, JSON.stringify({ version: 2, ...first }));
  const original = await prepareCognitivePublicResearchIntake(research, first.request);
  assert.ok(original);
  await writeFile(f.manifestPath, JSON.stringify({ version: 3, presets: [first, { ...second, outcomes: first.outcomes }] }));
  await assert.rejects(prepareCognitivePublicResearchIntake(research, first.request), /paths overlap/);
  await writeFile(f.manifestPath, JSON.stringify({ version: 3, presets: [first, { ...second,
   outcomes: [{ ...second.outcomes[0], csvPath: "release.csv/second.csv" }] }] }));
  await assert.rejects(prepareCognitivePublicResearchIntake(research, second.request), /paths overlap/);
  await writeFile(f.manifestPath, JSON.stringify({ version: 3, presets: [first, { ...second, request: first.request.slice(0, -1) }] }));
  await assert.rejects(prepareCognitivePublicResearchIntake(research, first.request), /Duplicate public research request/);
  await writeFile(f.manifestPath, JSON.stringify({ version: 3, presets: [first, second] }));
  const initial = await prepareCognitivePublicResearchIntake(research, first.request);
  const following = await prepareCognitivePublicResearchIntake(research, second.request);
  assert.equal(initial?.contractDigest, original.contractDigest);
  assert.ok(initial && following);
  const decisions = new CompassGoalDecisionStoreAdapter(db), runs = new CompassWorkRunStore(db);
  const controller = new GoalControllerRuntime({ registry: new CompassGoalRegistryAdapter(db), decisionStore: decisions });
  const accepted = await controller.handle({ source: "jarvis", text: first.request, goalContract: initial.goal,
   sourceContext: { ownerPublicResearchContractDigest: initial.contractDigest } });
  assert.equal(accepted.goalId, initial.goalId);
  const service = new CognitiveService(dbPath, { ...f.options, brain: undefined });
  const successors = new CompassApprovedNextWork(db);
  const request = { afterGoalId: initial.goalId, taskScopeId: "issue:1944", text: second.request,
   workKind: "owner-public-research", idempotencyKey: "fixture-second-research", expiresAt: new Date(Date.now()+60_000).toISOString() };
  assert.throws(() => successors.accept({ ...request, text: first.request }, following), /NOT_ADMITTED/);
  assert.throws(() => successors.accept({ ...request, goalContract: initial.goal }, following), /NOT_ADMITTED/);
  const reservation = successors.accept(request, following);
  assert.equal(reservation.status, "QUEUED");
  assert.equal(successors.accept(request, following).id, reservation.id);
  assert.throws(() => successors.accept({ ...request, idempotencyKey: "duplicate-research" }, following), /ALREADY_RESERVED/);
  assert.equal(await service.withVerifiedPublicResearchCompletion(initial.goalId, evidence => successors.promote(reservation.id,
   { publicResearchCompletion: evidence, publicResearchTarget: following })), null, "an unfinished predecessor cannot be retired");
  assert.equal((await service.continue(initial.goalId)).stopReason, "goal_complete");
  const run = await runs.getByGoal(initial.goalId);
  assert.ok(run);
  await runs.put({ ...run, phase: "COMPLETED" });
  const saved = (await service.output(initial.goalId, "research-1-csv")).bytes;
  db.updateState({ status: "PAUSED" });
  assert.equal(await service.withVerifiedPublicResearchCompletion(initial.goalId, evidence => successors.promote(reservation.id,
   { publicResearchCompletion: evidence, publicResearchTarget: following })), null, "an owner pause prevents promotion");
  db.updateState({ status: "goal_complete" });
  assert.equal(await service.withVerifiedPublicResearchCompletion(initial.goalId, evidence => successors.promote(reservation.id,
   { publicResearchCompletion: evidence, publicResearchTarget: { ...following, contractDigest: "a".repeat(64) } })), null, "changed target scope must remain held");
  const promotion = await service.withVerifiedPublicResearchCompletion(initial.goalId, evidence => successors.promote(reservation.id,
   { publicResearchCompletion: evidence, publicResearchTarget: following }));
  assert.equal(promotion?.targetGoalId, following.goalId);
  assert.equal((await runs.getByGoal(following.goalId))?.phase, "QUEUED");
  assert.equal(decisions.getOwnerPublicResearchDigest(following.goalId), following.contractDigest);
  const beforeDownload = f.counts().fetches;
  assert.deepEqual((await service.output(initial.goalId, "research-1-csv")).bytes, saved);
  assert.equal(f.counts().fetches, beforeDownload, "archive download has no network dependency");
  assert.equal((await service.status()).publicResearchArchives?.[0]?.goalId, initial.goalId);
  assert.equal((await service.continue(following.goalId)).stopReason, "goal_complete");
  assert.equal((await service.output(following.goalId, "research-1-csv")).filename, "second.csv");
  assert.deepEqual((await service.output(initial.goalId, "research-1-csv")).bytes, saved);
  await writeFile(join(f.dataRoot, "release.md"), "modified after retirement");
  await assert.rejects(service.output(initial.goalId, "research-1-csv"), /changed/);
  assert.equal((await service.output(following.goalId, "research-1-csv")).filename, "second.csv");
 } finally { db.close(); await rm(f.root, { recursive: true, force: true }); }
});

test("an explicit refresh of the same approved research gets fresh facts and preserves verified editions", async () => {
 const f = await fixture();
 const { CompassGoalDecisionStoreAdapter, CompassGoalRegistryAdapter } = await import("../src/orchestrator/compass-goal-controller.ts");
 const { CompassWorkRunStore } = await import("../src/orchestrator/compass-work-run-store.ts");
 const { CompassApprovedNextWork } = await import("../src/orchestrator/approved-next-work.ts");
 const { GoalControllerRuntime } = await import("../src/orchestrator/goal-controller-runtime.ts");
 const { prepareCognitivePublicResearchIntake } = await import("../src/gai/cognitive-public-research-outcomes.ts");
 const dbPath = join(f.root, "refresh.db"), db = new CompassStore(dbPath);
 try {
  const research = f.options.publicResearch!;
  const request = "公式の最新版を調べて、版をCSVにまとめてください。";
  const preset = { request, successCriteria: ["公式の版と公開日時を照合できる"],
   constraints: ["承認済みの公開元を読む"], sources: f.manifest.sources,
   outcomes: [{ ...f.manifest.outcomes[0], criteria: ["criterion-1"] }] };
  await writeFile(f.manifestPath, JSON.stringify({ version: 2, ...preset }));
  const initial = await prepareCognitivePublicResearchIntake(research, request);
  assert.ok(initial);
  const refreshed = await prepareCognitivePublicResearchIntake(research, request, initial.goalId);
  assert.ok(refreshed);
  assert.notEqual(refreshed.goalId, initial.goalId);
  assert.notEqual(refreshed.contractDigest, initial.contractDigest);
  assert.equal(refreshed.goal.description, request);
  assert.deepEqual(refreshed.goal.successCriteria, initial.goal.successCriteria);
  assert.deepEqual(refreshed.goal.constraints, initial.goal.constraints);
  assert.deepEqual(await prepareCognitivePublicResearchIntake(research, request), initial, "ordinary replay still resolves to the original Goal");
  const decisions = new CompassGoalDecisionStoreAdapter(db), runs = new CompassWorkRunStore(db);
  const controller = new GoalControllerRuntime({ registry: new CompassGoalRegistryAdapter(db), decisionStore: decisions });
  await controller.handle({ source: "jarvis", text: request, goalContract: initial.goal,
   sourceContext: { ownerPublicResearchContractDigest: initial.contractDigest } });
  const runtime = { ...f.options, brain: undefined };
  const service = new CognitiveService(dbPath, runtime), successors = new CompassApprovedNextWork(db);
  const input = { afterGoalId: initial.goalId, taskScopeId: "issue:1944", text: request, refreshResearch: true,
   workKind: "owner-public-research", idempotencyKey: "fixture-refresh", expiresAt: new Date(Date.now() + 60_000).toISOString() };
  assert.throws(() => successors.accept({ ...input, refreshResearch: "true" }, refreshed), /NEXT_WORK_INVALID/);
  assert.throws(() => successors.accept({ ...input, refreshResearch: undefined }, refreshed), /NOT_ADMITTED/);
  assert.throws(() => successors.accept(input, initial), /NOT_ADMITTED/);
  const reservation = successors.accept(input, refreshed);
  assert.equal(reservation.targetGoalId, refreshed.goalId);
  assert.equal(await service.withVerifiedPublicResearchCompletion(initial.goalId, evidence => successors.promote(reservation.id,
   { publicResearchCompletion: evidence, publicResearchTarget: refreshed })), null);
  assert.equal((await service.continue(initial.goalId)).stopReason, "goal_complete");
  const oldRun = await runs.getByGoal(initial.goalId);
  assert.ok(oldRun);
  await runs.put({ ...oldRun, phase: "COMPLETED" });
  const original = (await service.output(initial.goalId, "research-1-csv")).bytes;
  assert.match(original.toString(), /v1\.2\.3/);
  f.changeVersion();
  const stale = await service.status();
  assert.equal(stale.goalComplete, false, "live revalidation detects changed source values");
  assert.equal(stale.publicResearchRefreshRequest, request, "the verified local edition still qualifies for a fresh research run");

  const resumed = new CognitiveService(dbPath, runtime);
  const promoted = await resumed.withVerifiedPublicResearchCompletion(initial.goalId, evidence => successors.promote(reservation.id,
   { publicResearchCompletion: evidence, publicResearchTarget: refreshed }));
  assert.equal(promoted?.targetGoalId, refreshed.goalId);
  assert.equal(successors.accept(input, refreshed).id, reservation.id);
  assert.equal((await runs.getByGoal(refreshed.goalId))?.phase, "QUEUED");
  assert.equal((await resumed.continue(refreshed.goalId)).stopReason, "goal_complete");
  const newOutput = await resumed.output(refreshed.goalId, "research-1-csv");
  assert.match(newOutput.bytes.toString(), /v1\.2\.4/);
  const reads = f.counts().fetches;
  assert.deepEqual((await resumed.output(initial.goalId, "research-1-csv")).bytes, original);
  assert.deepEqual(await readFile(join(f.dataRoot, "release.csv")), original);
  assert.equal(f.counts().fetches, reads, "reading a previous edition does not contact the source");
  const refreshedStatus = await resumed.status();
  assert.equal(refreshedStatus.publicResearchRefreshRequest, request);
  assert.equal(refreshedStatus.publicResearchArchives?.[0]?.goalId, initial.goalId);
  const beforeCatalogChange = f.counts().fetches;
  const other = { ...preset, request: "別の公式情報を調べて、結果をCSVにまとめてください。",
   outcomes: [{ ...preset.outcomes[0], csvPath: "goriq-public-research-refresh/unrelated.csv", memoPath: "goriq-public-research-refresh/unrelated.md" }] };
  await writeFile(f.manifestPath, JSON.stringify({ version: 3, presets: [preset, other] }));
  await assert.rejects(prepareCognitivePublicResearchIntake(research, request, refreshed.goalId), /refresh output paths overlap/);
  assert.deepEqual((await resumed.output(refreshed.goalId, "research-1-csv")).bytes, newOutput.bytes,
   "an unrelated preset must not invalidate a previously admitted edition");
  assert.deepEqual((await resumed.output(initial.goalId, "research-1-csv")).bytes, original);
  assert.equal(f.counts().fetches, beforeCatalogChange);
 } finally { db.close(); await rm(f.root, { recursive: true, force: true }); }
});
