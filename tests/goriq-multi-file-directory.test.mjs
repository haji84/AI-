import assert from "node:assert/strict";
import test from "node:test";
import { normalizeDevelopmentBuilderResult } from "../src/orchestrator/development-builder.ts";
import { createDevelopmentChangeSet } from "../src/orchestrator/development-change-set.ts";

const patchDigest = "a".repeat(64);
const baseRevision = "b".repeat(40);
const request = { goalId: "multi", attemptId: "one", strategyId: "pair", baseRevision, objective: "edit two files" };
const build = changedPaths => normalizeDevelopmentBuilderResult(request,
  { ok: true, summary: "two files", changedPaths, patchDigest }, { builderId: "test", kind: "local" });
const save = changedPaths => createDevelopmentChangeSet({
  changeSetId: "edit", jobId: "job", workItemId: "work", deviceId: "test", baseRevision, patchDigest,
  changedPaths, affectedSymbols: [], evidenceDigest: patchDigest, rollback: { kind: "git-base", reference: baseRevision },
});

for (const [name, convert] of [["Builder", build], ["Change Set", save]]) {
  test(name + " refuses a directory among file edits", () => {
    for (const path of ["src/tools/", "src\\tools\\", "src/child/../", "./", "src/tools/.", "src/tools/sub/..", "src\\tools\\."]) {
      assert.throws(() => convert(["src/run.ts", path]), /outside declared scope|unsafe path/, "DIRECTORY_IS_NOT_A_FILE");
    }
  });
}

test("multi-file edits still normalize, deduplicate and preserve nested files", () => {
  const edit = build(["src\\z.ts", "src/lib/a.ts", "src/z.ts"]).changeSet;
  assert.deepEqual(save(edit.changedPaths).changedPaths, ["src/lib/a.ts", "src/z.ts"]);
  assert.equal(edit.releaseAuthority, false);
});
