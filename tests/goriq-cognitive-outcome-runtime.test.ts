import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, readFile, stat, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CompassStore } from "../src/compass/store.ts";
import { compassGoalToLoopGoal } from "../src/orchestrator/compass-state-store.ts";
import { CompassWorkRunStore } from "../src/orchestrator/compass-work-run-store.ts";
import { createQueuedWorkRun } from "../src/orchestrator/work-run-state.ts";
import { goalWorkStateId } from "../src/orchestrator/work-state-integration.ts";
import { CompassGoalExecutionAdapter, type CognitiveRuntimeOptions } from "../src/orchestrator/compass-goal-execution-adapter.ts";
import { CognitiveService } from "../src/gai/cognitive-service.ts";
import { decodeXlsx } from "../src/orchestrator/local-spreadsheet-capability.ts";
import { decodeDocx } from "../src/orchestrator/local-document-capability.ts";
import { CognitiveLearningEngine } from "../src/gai/cognitive-learning.ts";
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "goriq-outcome-runtime-"));
  const dbPath = join(root, "compass.db"), dataRoot = join(root, "data"), manifestPath = join(root, "outcomes.json");
  await mkdir(dataRoot);
  const db = new CompassStore(dbPath);
  const record = db.setGoal({ title: "Prepare local Excel and Word deliverables", successCriteria: ["Spreadsheet matches supplied cells", "Document matches supplied sections"], constraints: ["No external AI", "Do not overwrite existing files"] });
  db.close();
  const goalId = goalWorkStateId(compassGoalToLoopGoal(record));
  const workbook = { cells: [{ sheet: "Result", cell: "A1", value: "Total" }, { sheet: "Result", cell: "B1", value: 42 }] };
  const document = { title: "Report", sections: { Result: "The supplied result is 42." } };
  const materials = [
    { id: "numbers", path: "numbers.json", format: "workbook-json", sha256: digest(JSON.stringify(workbook)) },
    { id: "report", path: "report.json", format: "document-json", sha256: digest(JSON.stringify(document)) },
  ];
  const manifest = { version: 1, goalId, materials, outcomes: [
    { id: "excel", materialId: "numbers", path: "result.xlsx", domain: "spreadsheet", criteria: ["criterion-1"] },
    { id: "word", materialId: "report", path: "result.docx", domain: "document", criteria: ["criterion-2"] },
  ] };
  await writeFile(join(dataRoot, "numbers.json"), JSON.stringify(workbook));
  await writeFile(join(dataRoot, "report.json"), JSON.stringify(document));
  await writeFile(manifestPath, JSON.stringify(manifest));
  const options = { useCore: true, localOutcomes: { manifestPath, dataRoot } } as CognitiveRuntimeOptions;
  return { root, dbPath, dataRoot, manifestPath, goalId, workbook, document, options };
}

test("host allocation records actual spreadsheet and document oracle measurements as heldout", async () => {
  const f = await fixture(); try {
    const stateRoot = join(f.root, "state"), partition = { tenantId: "local", principalId: "owner" };
    const learning = new CognitiveLearningEngine(join(stateRoot, "learning"));
    const service = new CognitiveService(f.dbPath, { ...f.options, stateRoot, partition, learning, evaluation: { id: "office-trial" } });
    await service.continue(f.goalId);
    assert.equal((await service.continue(f.goalId)).goalEvaluation?.achieved, true);
    assert.deepEqual(decodeXlsx(await readFile(join(f.dataRoot, "result.xlsx"))), f.workbook);
    assert.deepEqual(decodeDocx(await readFile(join(f.dataRoot, "result.docx"))), f.document);
    const data = JSON.parse(await readFile(learning.partitionPath(partition, "experience.json"), "utf8"));
    assert.equal(data.experiences.length, 4); assert.equal(data.evaluations[0].actions.length, 4);
    assert.deepEqual(data.experiences.map((e: { split: string }) => e.split), Array(4).fill("heldout"));
    const outputs = data.experiences.filter((e: { evaluation: { artifacts: unknown[] } }) => e.evaluation.artifacts.length === 2);
    assert.deepEqual(outputs.map((e: { evaluation: { artifacts: Array<{domain:string}> } }) => e.evaluation.artifacts[1].domain), ["spreadsheet", "document"]);
  } finally { await rm(f.root, { recursive: true, force: true }); }
});

test("desired artifacts generate steps, verify material lineage and resume through the real Core without a prewritten plan", async () => {
  const f = await fixture();
  try {
    const service = new CognitiveService(f.dbPath, f.options);
    assert.equal((await service.status()).localActionsConfigured, true);
    const first = await service.continue(f.goalId);
    assert.equal(first.goalEvaluation?.achieved, false, "four real actions cannot complete in the first three-cycle budget");
    const restored = new CognitiveService(f.dbPath, f.options);
    const second = await restored.continue(f.goalId);
    assert.equal(second.stopReason, "goal_complete");
    assert.equal(second.goalEvaluation?.achieved, true);
    assert.deepEqual(decodeXlsx(await readFile(join(f.dataRoot, "result.xlsx"))), f.workbook);
    assert.deepEqual(decodeDocx(await readFile(join(f.dataRoot, "result.docx"))), f.document);
    const status = await restored.status();
    assert.equal(status.attempts, 4);
    assert.equal(status.metrics.completedGoals, 1);
    assert.equal(status.metrics.externalAiCallsPerGoal, 0);
    assert.equal((await restored.continue(f.goalId)).stopReason, "goal_complete");
    assert.equal((await restored.status()).attempts, 4, "resume must not replay verified writes");
  } finally { await rm(f.root, { recursive: true, force: true }); }
});

for (const pauseAt of ["final action write", "terminal write"] as const) {
  test(`last-cycle completion preserves an owner pause before the ${pauseAt}`, async t => {
    const f = await fixture();
    t.after(() => rm(f.root, { recursive: true, force: true }));
    const writeBack = CompassStore.prototype.writeBack;
    let actions = 0;
    t.mock.method(CompassStore.prototype, "writeBack", function (this: CompassStore, ...args: Parameters<typeof writeBack>) {
      if (args[0].status === "continue") actions += 1;
      const finalAction = pauseAt === "final action write" && args[0].status === "continue" && actions === 4;
      const terminal = pauseAt === "terminal write" && args[0].status === "goal_complete";
      if (finalAction || terminal) this.updateState({ status: "PAUSED", blockers: ["owner_pause"] });
      return writeBack.call(this, ...args);
    });

    const service = new CognitiveService(f.dbPath, f.options);
    const result = await service.continue(f.goalId, { maxCycles: 4 });
    assert.equal(result.cycles, 4);
    assert.equal(result.stopReason, "paused");
    assert.equal(result.goalEvaluation?.achieved, false);
    assert.equal((await service.status()).metrics.completedGoals, 0);
    assert.deepEqual(decodeDocx(await readFile(join(f.dataRoot, "result.docx"))), f.document);
    const control = new CompassStore(f.dbPath);
    try {
      assert.equal(control.getState().status, "PAUSED");
      assert.deepEqual(control.getState().blockers, ["owner_pause"]);
    } finally {
      control.close();
    }
  });
}

const heldPhases = [
  { phase: "HUMAN_GATE", pause: false, expected: "approval_required" },
  { phase: "HUMAN_GATE", pause: true, expected: "paused" },
  { phase: "BLOCKED", pause: false, expected: "blocked" },
  { phase: "FAILED", pause: false, expected: "blocked" },
] as const;
for (const { phase, pause, expected, maxCycles } of heldPhases.flatMap(hold => [4, 5].map(maxCycles => ({ ...hold, maxCycles })))) {
  test(`completion preserves the saved ${phase} phase${pause ? " with owner pause" : ""} with budget ${maxCycles}`, async t => {
    const f = await fixture();
    t.after(() => rm(f.root, { recursive: true, force: true }));
    const read = CompassWorkRunStore.prototype.getByGoal;
    t.mock.method(CompassWorkRunStore.prototype, "getByGoal", async function (this: CompassWorkRunStore, goalId: string) {
      if (goalId === f.goalId) {
        await this.put({ ...createQueuedWorkRun(f.goalId), phase });
        if (pause) {
          const control = new CompassStore(f.dbPath);
          try { control.updateState({ status: "PAUSED" }); } finally { control.close(); }
        }
      }
      return read.call(this, goalId);
    });

    const service = new CognitiveService(f.dbPath, f.options);
    const result = await service.continue(f.goalId, { maxCycles });
    assert.equal(result.cycles, maxCycles);
    assert.equal(result.stopReason, expected);
    assert.equal(result.goalEvaluation?.achieved, false);
    const status = await service.status();
    assert.equal(status.goalComplete, false);
    assert.equal(status.metrics.completedGoals, 0);
    const control = new CompassStore(f.dbPath);
    try {
      assert.equal((await read.call(new CompassWorkRunStore(control), f.goalId))?.phase, phase);
    } finally {
      control.close();
    }
  });
}

test("resuming after completion ledger failure records learning once without repeating the output", async t => {
  const f = await fixture();
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const complete = CognitiveLearningEngine.prototype.complete;
  let fail = true;
  t.mock.method(CognitiveLearningEngine.prototype, "complete", async function (this: CognitiveLearningEngine, ...args: Parameters<typeof complete>) {
    if (fail) {
      fail = false;
      throw Error("completion ledger unavailable");
    }
    return complete.call(this, ...args);
  });
  const options = f.options;
  await assert.rejects(new CognitiveService(f.dbPath, options).continue(f.goalId, { maxCycles: 4 }), /completion ledger unavailable/);
  const output = join(f.dataRoot, "result.docx");
  const saved = await stat(output, { bigint: true });
  const restored = new CognitiveService(f.dbPath, options);
  assert.equal((await restored.status()).goalComplete, true);
  assert.equal((await restored.status()).metrics.completedGoals, 0);
  assert.equal((await restored.continue(f.goalId, { maxCycles: 1 })).stopReason, "goal_complete");
  assert.equal((await restored.continue(f.goalId, { maxCycles: 1 })).stopReason, "goal_complete");
  const status = await restored.status();
  assert.equal(status.metrics.completedGoals, 1);
  assert.equal(status.attempts, 4);
  assert.equal((await stat(output, { bigint: true })).mtimeNs, saved.mtimeNs);
});

test("material changed after observation cannot earn output criteria or silently replace the expected source", async () => {
  const f = await fixture();
  try {
    await new CompassGoalExecutionAdapter(f.dbPath, {}, f.options).run(f.goalId, { maxCycles: 1 });
    await writeFile(join(f.dataRoot, "numbers.json"), JSON.stringify({ cells: [{ sheet: "Result", cell: "A1", value: "changed" }] }));
    let complete = false;
    try { complete = (await new CognitiveService(f.dbPath, f.options).continue(f.goalId)).goalEvaluation?.achieved === true; } catch { /* bounded material rejection before mutation also passes */ }
    assert.equal(complete, false);
    await assert.rejects(readFile(join(f.dataRoot, "result.xlsx")), /ENOENT/);
    assert.equal((await new CognitiveService(f.dbPath).status()).goalComplete, false);
  } finally { await rm(f.root, { recursive: true, force: true }); }
});

test("an occupied output is preserved and the actual Goal remains incomplete", async () => {
  const f = await fixture();
  try {
    await writeFile(join(f.dataRoot, "result.xlsx"), "existing owner content");
    const service = new CognitiveService(f.dbPath, f.options);
    for (let i = 0; i < 2; i++) assert.notEqual((await service.continue(f.goalId)).goalEvaluation?.achieved, true);
    assert.equal(await readFile(join(f.dataRoot, "result.xlsx"), "utf8"), "existing owner content");
    assert.equal((await service.status()).goalComplete, false);
  } finally { await rm(f.root, { recursive: true, force: true }); }
});

test("legacy steps and outcome contracts cannot simultaneously select different authority", async () => {
  const f = await fixture();
  try {
    const options = { ...f.options, localWork: { manifestPath: f.manifestPath, dataRoot: f.dataRoot } };
    await assert.rejects(new CompassGoalExecutionAdapter(f.dbPath, {}, options).run(f.goalId), /one local work contract/i);
  } finally { await rm(f.root, { recursive: true, force: true }); }
});


test("a completed Goal cannot lend its PASS to a changed output contract or data root", async () => {
  const f = await fixture();
  try {
    const service = new CognitiveService(f.dbPath, f.options);
    await service.continue(f.goalId); await service.continue(f.goalId);
    const original = await readFile(f.manifestPath, "utf8"), changed = JSON.parse(original);
    changed.outcomes[0].path = "different.xlsx";
    await writeFile(f.manifestPath, JSON.stringify(changed));
    assert.equal((await service.status()).goalComplete, false, "visible status must not show stale completion for a changed contract");
    await assert.rejects(service.continue(f.goalId), /execution contract changed/);
    await assert.rejects(readFile(join(f.dataRoot, "different.xlsx")), /ENOENT/);
    await writeFile(f.manifestPath, original);
    const otherRoot = join(f.root, "other-data"); await mkdir(otherRoot);
    await assert.rejects(new CognitiveService(f.dbPath, { localOutcomes: { manifestPath: f.manifestPath, dataRoot: otherRoot } }).continue(f.goalId), /execution contract changed/);
    await assert.rejects(new CognitiveService(f.dbPath).continue(f.goalId), /execution contract changed/);
    assert.equal((await service.continue(f.goalId)).stopReason, "goal_complete");
  } finally { await rm(f.root, { recursive: true, force: true }); }
});

test("first contract binding cannot inherit WorkState evidence from a different execution path", async () => {
  const f = await fixture();
  try {
    await new CognitiveService(f.dbPath).continue(f.goalId);
    const { CompassWorkStateStoreAdapter } = await import("../src/orchestrator/compass-work-state-store.ts");
    const db = new CompassStore(f.dbPath), workStore = new CompassWorkStateStoreAdapter(db);
    const work = await workStore.get(f.goalId); assert.ok(work);
    work.verificationResults = [{ itemId: "criterion-1", passed: true, evidence: { refs: ["different-authority"] } }];
    await workStore.put(work); const before = db.getState(); db.close();
    await assert.rejects(new CognitiveService(f.dbPath, { ...f.options, stateRoot: join(f.root, "new-state") }).continue(f.goalId), /unbound execution history/);
    const reopened = new CompassStore(f.dbPath); try { assert.deepEqual(reopened.getState(), before); } finally { reopened.close(); }
    await assert.rejects(readFile(join(f.dataRoot, "result.xlsx")), /ENOENT/);
  } finally { await rm(f.root, { recursive: true, force: true }); }
});


test("one criterion shared by two deliverables still requires both independently verified outputs", async () => {
  const f = await fixture();
  try {
    const db = new CompassStore(f.dbPath); db.setGoal({ title: "Prepare local Excel and Word deliverables", successCriteria: ["Both required copies exist"], constraints: ["No external AI"] }); db.close();
    await writeFile(join(f.dataRoot, "source.txt"), "42");
    await writeFile(f.manifestPath, JSON.stringify({ version: 1, goalId: f.goalId, materials: [{ id: "source", path: "source.txt", format: "text", sha256: digest("42") }], outcomes: ["one.txt", "two.txt"].map((path, index) => ({ id: "copy" + index, materialId: "source", domain: "file", path, criteria: ["criterion-1"] })) }));
    const first = await new CompassGoalExecutionAdapter(f.dbPath, {}, f.options).run(f.goalId, { maxCycles: 2 });
    assert.equal(await readFile(join(f.dataRoot, "one.txt"), "utf8"), "42");
    assert.equal(first.goalEvaluation?.achieved, false, "first artifact PASS is not completion of the whole contract");
    const service = new CognitiveService(f.dbPath, f.options);
    assert.equal((await service.status()).metrics.completedGoals, 0);
    const result = await service.continue(f.goalId);
    assert.equal(result.stopReason, "goal_complete");
    assert.equal(await readFile(join(f.dataRoot, "two.txt"), "utf8"), "42");
    assert.equal((await service.status()).attempts, 3);
  } finally { await rm(f.root, { recursive: true, force: true }); }
});
