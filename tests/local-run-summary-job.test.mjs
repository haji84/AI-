import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { executeSummaryJob } from "../scripts/goriq-local-run-summary-job.mjs";

const sharedRoot = process.env.CLASSIFICATION_SHARED_ROOT;
test("real pinned CLI completes a persisted GORIQ job; replay dispatches nothing", { skip: !sharedRoot }, async () => {
  const directory = await mkdtemp(join(tmpdir(), "classification-job-test-"));
  const options = { directory, sharedRoot, jobId: "classification-test", baseRevision: "a".repeat(40) };
  const first = await executeSummaryJob(options);
  assert.equal(first.job.phase, "COMPLETED");
  assert.deepEqual(first.job.history.map(x => x.to), ["QUEUED", "PLANNING", "IMPLEMENTING", "VERIFYING", "COMPLETED"]);
  assert.equal(first.dispatches, 3);
  const snapshot = await readFile(join(directory, "jobs.json"), "utf8");
  const replay = await executeSummaryJob(options);
  assert.equal(replay.status, "already_completed");
  assert.equal(replay.dispatches, 0);
  assert.equal(await readFile(join(directory, "jobs.json"), "utf8"), snapshot);
  await assert.rejects(executeSummaryJob({ ...options, baseRevision: "b".repeat(40) }), /JOB_BINDING_MISMATCH/);
  await writeFile(join(directory, "report.json"), "{}\n");
  await assert.rejects(executeSummaryJob(options), /ARTIFACT_CHANGED/);
});

test("wrong CLI source is rejected before a job can be completed", async () => {
  const directory = await mkdtemp(join(tmpdir(), "classification-job-pin-"));
  await mkdir(join(directory, "bundle"));
  await writeFile(join(directory, "bundle", "local_run_summary.py"), "print('altered')\n");
  await assert.rejects(executeSummaryJob({ directory, sharedRoot: directory,
    jobId: "invalid-pin", baseRevision: "a".repeat(40) }), /CLI_PIN_MISMATCH/);
});
