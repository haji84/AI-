import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createDevelopmentChangeSet } from "../src/orchestrator/development-change-set.ts";
import { JsonFileDevelopmentChangeSetStore } from "../src/orchestrator/development-change-set-store.ts";
import { createDevelopmentJob } from "../src/orchestrator/development-job.ts";
import { readDevelopmentReview } from "../src/orchestrator/development-review-summary.ts";

const job = createDevelopmentJob({
  jobId: "job:1", goalId: "goal:1", baseRevision: "b".repeat(40),
  requirementIds: ["search"], acceptanceCriteria: ["Search Japanese titles"],
  definitionOfDone: [{ id: "search", description: "Search Japanese titles", required: true }],
  approvalScope: { taskScopeId: "scope:1", maxRisk: "low" },
  workItems: [{ id: "work:1", objective: "Implement search", dependsOn: [], requiredCapabilities: ["code.builder"] }],
});
const candidate = createDevelopmentChangeSet({
  changeSetId: "change:1", jobId: job.jobId, workItemId: "work:1", baseRevision: job.baseRevision,
  deviceId: "not-for-display", changedPaths: ["src/検索.ts"], affectedSymbols: ["privateSymbol"],
  patchDigest: "a".repeat(64), evidenceDigest: "e".repeat(64), rollback: { kind: "git-base", reference: "private-rollback" },
});
const evidence = { id: "private-receipt", criterionId: "search", kind: "signed-independent:v1", issuer: "private-issuer",
  verified: true, sourceRevision: candidate.candidateRevision, artifactDigest: candidate.artifactDigest };

test("review reads a persisted candidate and only its Job, work item, base and criterion-bound evidence", async t => {
  const directory = await mkdtemp(join(tmpdir(), "goriq-candidate-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const store = new JsonFileDevelopmentChangeSetStore(join(directory, "change-sets.json"));
  assert.deepEqual(await readDevelopmentReview(directory, [job]), { candidates: [] });
  await store.put(candidate);
  await store.put({ ...candidate, changeSetId: "other-job", jobId: "job:2" });
  await store.put({ ...candidate, changeSetId: "other-base", baseRevision: "1".repeat(40) });
  await store.put({ ...candidate, changeSetId: "other-work", workItemId: "work:2" });
  const review = await readDevelopmentReview(directory, [{ ...job, evidence: [
    { ...evidence, sourceRevision: "2".repeat(64) }, { ...evidence, artifactDigest: "3".repeat(64) },
    { ...evidence, criterionId: "missing" }, evidence,
  ] }]);
  assert.deepEqual(review, { candidates: [{
    jobId: job.jobId, changeSetId: candidate.changeSetId, baseRevision: job.baseRevision,
    candidateRevision: candidate.candidateRevision, artifactDigest: candidate.artifactDigest, patchDigest: candidate.patchDigest,
    changedPaths: ["src/検索.ts"], verification: [{ criterionId: "search", verified: true }],
  }] });
  assert.deepEqual((await readDevelopmentReview(directory, [job])).candidates[0].verification, []);
  const unverified = await readDevelopmentReview(directory, [{ ...job, evidence: [{ ...evidence, verified: false }] }]);
  assert.deepEqual(unverified.candidates[0].verification, [{ criterionId: "search", verified: false }]);
  await assert.rejects(readDevelopmentReview(directory, [job, { ...job, jobId: "job:2", goalId: "other-goal" }]));
});

test("unsafe display paths and oversized candidate metadata fail closed without exposing stored values", async t => {
  const directory = await mkdtemp(join(tmpdir(), "goriq-candidate-bound-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const store = new JsonFileDevelopmentChangeSetStore(join(directory, "change-sets.json"));
  await store.put({ ...candidate, changedPaths: ["C:/private/location.txt"] });
  await assert.rejects(readDevelopmentReview(directory, [job]), { message: "Development review metadata exceeds display bounds" });
  await store.put({ ...candidate, changedPaths: Array.from({ length: 65 }, (_, index) => "src/file-" + index) });
  await assert.rejects(readDevelopmentReview(directory, [job]), { message: "Development review metadata exceeds display bounds" });
});
