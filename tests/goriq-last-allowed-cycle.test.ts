import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test, { type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { CompassStore } from "../src/compass/store.ts";
import { CompassGoalDecisionStoreAdapter, CompassGoalRegistryAdapter } from "../src/orchestrator/compass-goal-controller.ts";
import { CompassWorkStateStoreAdapter } from "../src/orchestrator/compass-work-state-store.ts";
import { GoalControllerRuntime } from "../src/orchestrator/goal-controller-runtime.ts";

const launch = promisify(execFile);
const cli = fileURLToPath(new URL("../scripts/goriq-cognitive-run.ts", import.meta.url));
const repository = dirname(dirname(cli));

async function fixture(t: TestContext, names: string[]) {
  const root = await mkdtemp(join(tmpdir(), "goriq-last-allowed-cycle-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const database = join(root, "compass.db");
  const data = join(root, "data");
  const manifest = join(root, "manifest.json");
  await mkdir(data);
  const db = new CompassStore(database);
  let goalId: string;
  const criteria = names.map(name => `Verify and preserve ${name}`);
  try {
    const intake = await new GoalControllerRuntime({
      registry: new CompassGoalRegistryAdapter(db),
      decisionStore: new CompassGoalDecisionStoreAdapter(db),
    }).handle({ source: "codex", text: "Deliver the approved local evidence", goalContract: { successCriteria: criteria } });
    assert.equal(intake.resolution.kind, "NEW_GOAL");
    assert.ok(intake.goalId);
    goalId = intake.goalId;
  } finally {
    db.close();
  }
  const content = "Verified local evidence\n";
  const expectedSha256 = createHash("sha256").update(content).digest("hex");
  await writeFile(manifest, JSON.stringify({
    version: 1, goalId,
    steps: names.map((path, index) => ({
      id: `save-${index + 1}`, operation: "create", path, text: content, expectedSha256, criteria: [`criterion-${index + 1}`],
    })),
  }));
  const run = async (...args: string[]) => JSON.parse((await launch(process.execPath, [cli, ...args], {
    cwd: repository, timeout: 20_000, maxBuffer: 1_048_576,
    env: {
      NODE_ENV: "test", NODE_OPTIONS: process.env.NODE_OPTIONS,
      PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, TEMP: process.env.TEMP, TMPDIR: process.env.TMPDIR,
      JARVIS_COMPASS_DB_PATH: database, GORIQ_LOCAL_WORK_MANIFEST: manifest, GORIQ_LOCAL_DATA_ROOT: data,
    },
  })).stdout);
  const readState = async () => {
    const state = new CompassStore(database);
    try {
      return { compass: state.getState(), work: await new CompassWorkStateStoreAdapter(state).get(goalId) };
    } finally {
      state.close();
    }
  };
  return { database, data, run, readState, content };
}

test("last allowed CLI cycle returns terminal completion once the saved evidence satisfies the Goal", async t => {
  const f = await fixture(t, ["result.txt"]);
  const initial = await f.run("continue", "--max-cycles=1");
  const result = join(f.data, "result.txt");
  assert.equal(initial.cycles, 1);
  assert.equal(initial.goalEvaluation.achieved, true);
  assert.equal((await f.readState()).work?.status, "COMPLETED");
  assert.equal(await readFile(result, "utf8"), f.content);
  const before = await stat(result, { bigint: true });
  assert.equal(initial.stopReason, "goal_complete", "LAST_ALLOWED_VERIFIED_CYCLE_MUST_COMPLETE");
  assert.equal((await f.run("status")).goalComplete, true);
  assert.equal((await f.run("continue", "--max-cycles=1")).stopReason, "goal_complete");
  assert.equal((await f.run("status")).attempts, 1);
  assert.equal((await stat(result, { bigint: true })).mtimeNs, before.mtimeNs);
});

test("one allowed cycle still stops at the budget when verified outputs remain", async t => {
  const f = await fixture(t, ["first.txt", "second.txt"]);
  const initial = await f.run("continue", "--max-cycles=1");
  assert.equal(initial.cycles, 1);
  assert.equal(initial.goalEvaluation.achieved, false);
  assert.equal(initial.stopReason, "cycle_budget_exhausted");
  assert.equal((await f.run("status")).attempts, 1);
  await assert.rejects(stat(join(f.data, "second.txt")), { code: "ENOENT" });
});

test("paused Goal still prevents work before the last allowed cycle", async t => {
  const f = await fixture(t, ["result.txt"]);
  const db = new CompassStore(f.database);
  try {
    db.updateState({ status: "PAUSED" });
  } finally {
    db.close();
  }
  const paused = await f.run("continue", "--max-cycles=1");
  assert.equal(paused.stopReason, "paused");
  assert.equal(paused.cycles, 0);
  await assert.rejects(stat(join(f.data, "result.txt")), { code: "ENOENT" });
});
