import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sharedFixture } from "./fixtures/resident-shared-authority.ts";
import { createGitHubResidentExecutionAuthority } from "../scripts/goriq-github-resident-authority.ts";
import { executeGoal } from "../src/orchestrator/resident-goal-executor.ts";

test("rechecking a receipt keeps the saved wait until the verifier reports an outcome", async t => {
  const dir = mkdtempSync(join(tmpdir(), "verification-resume-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const fixture = sharedFixture();
  const authority = await createGitHubResidentExecutionAuthority({ stores: fixture.stores(), authorityPath: join(dir, "state") });
  const initial = await authority.read(fixture.goalId);
  await authority.commit(initial, { ...initial, run: { ...initial.run, phase: "RUNNING", nextAction: "verification_wait" } });
  let observed;
  const runtime = {
    matches: () => true,
    async run() {
      observed = (await authority.read(fixture.goalId)).run.nextAction;
      return { cycles: [], stopReason: "paused" };
    },
  };
  await executeGoal({ goalId: fixture.goalId, context: [], authority, runtime });
  assert.equal(observed, "verification_wait", "WAIT_LOST_ON_RECHECK");
});
