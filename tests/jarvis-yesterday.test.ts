import test from "node:test";
import assert from "node:assert/strict";
import { isYesterdayContinuation, japanDay, previousJapanDay } from "../src/jarvis/yesterday.ts";
import { resolveYesterdayWork } from "../src/orchestrator/yesterday-work.ts";
import { createQueuedWorkRun, type WorkRunState } from "../src/orchestrator/work-run-state.ts";
import { goalWorkStateId } from "../src/orchestrator/work-state-integration.ts";
import { compassGoalToLoopGoal } from "../src/orchestrator/compass-state-store.ts";
import { assertIntakeReplayMatches, normalizeIntake } from "../src/orchestrator/goal-controller-runtime.ts";

const now = new Date("2026-12-16T15:02:12Z");
const yesterday = "2026-12-15T15:00:00.000Z";
const record = { id: 1, title: "案件A", description: "準備", constraints: [], successCriteria: ["検査"],
  createdAt: yesterday, updatedAt: now.toISOString() };
const id = goalWorkStateId(compassGoalToLoopGoal(record));
const first = { ...createQueuedWorkRun(id, yesterday), nextAction: "検査", updatedAt: now.toISOString() };
const other = { ...createQueuedWorkRun("goal-1111111111111111", yesterday), phase: "HUMAN_GATE" as const };
function read(runs: WorkRunState[] = [first], hint?: string, status: string | null = null, revision?: string) {
  return resolveYesterdayWork({ record, status, active: [{ kind: "jarvis-work-runs", version: 1, runs }],
    now, hint, revision, hold: false, controlBlockers: [] });
}
function opened(result: ReturnType<typeof read>) {
  assert.equal(result.action, "RESUME_WORK");
  return result.resume;
}
test("JST midnight, year change and leap day do not depend on the browser locale", () => {
  assert.equal(previousJapanDay(now), "2026-12-16");
  assert.equal(japanDay("2026-12-15T14:59:59.999Z"), "2026-12-15");
  assert.equal(japanDay(yesterday), "2026-12-16");
  assert.equal(japanDay("2026-12-16T00:00:00"), null);
  assert.equal(japanDay("2026-02-30T00:00:00Z"), null);
  assert.equal(previousJapanDay(new Date("2025-12-31T15:00:00Z")), "2025-12-31");
  assert.equal(previousJapanDay(new Date("2024-03-01T00:00:00+09:00")), "2024-02-29");
  for (const text of ["昨日の続き", "きのうのつづきから再開して。", "昨日の続き お願いします！"]) {
    assert.equal(isYesterdayContinuation(text), true);
  }
  for (const text of ["昨日の続きはやめて", "昨日の続きで購入", "前の仕様を訂正", "昨日の続きについて質問"]) {
    assert.equal(isYesterdayContinuation(text), false);
  }
});
test("only yesterday's work can be reopened, an explicit choice cannot retarget or unpause it", () => {
  const match = read();
  assert.equal(match.action, "RESUME_WORK");
  assert.equal(match.goalId, id);
  assert.equal(match.resume.nextAction, "検査");
  assert.equal(match.resume.blocked, false);
  assert.equal(match.executionScheduled, false);
  assert.equal(opened(read([first], id, "PAUSED")).blocked, true);
  assert.equal(opened(read([{ ...first, phase: "COMPLETED" }])).blocked, true);
  const choices = read([first, other]);
  assert.equal(choices.action, "CHOOSE_WORK");
  assert.equal(choices.choices.length, 2);
  const old = opened(read([first, other], other.goalId));
  assert.equal(old.current, false);
  assert.equal(old.blocked, true);
  assert.equal(read([first], other.goalId).action, "NO_WORK");
  assert.equal(read([{ ...first, createdAt: now.toISOString() }]).action, "NO_WORK");
  assert.equal(read([{ ...first, nextAction: "再確認" }], id, null, match.resume.revision).action, "NO_WORK");
  assert.equal(opened(read([first], id, null, match.resume.revision)).revision, match.resume.revision);
  assert.throws(() => read([first, first]));
});
test("yesterday's event still counts after later progress, delivery and other project fields do not", () => {
  const older = { ...first, createdAt: "2026-12-14T20:00:00Z" };
  const snapshot = (deliveredOnly: boolean, withOther: boolean) => resolveYesterdayWork({
    now, record, status: null, hold: false, controlBlockers: [], active: [
      { kind: "jarvis-work-runs", version: 1, runs: withOther ? [older, other] : [older] },
      { kind: "goriq-goal-bridge-events", version: 1, events: [{ goalId: id, createdAt: deliveredOnly ? older.createdAt : yesterday,
        deliveredAt: yesterday, type: "IMPORTANT_UPDATE" }] },
      { kind: "gai-work-state", version: 1, goalId: id, events: [],
        state: { goalId: id, status: "IN_PROGRESS", updatedAt: now.toISOString(), blockers: ["pending"] } },
    ],
  });
  assert.equal(snapshot(true, false).action, "NO_WORK");
  assert.equal(snapshot(false, true).action, "CHOOSE_WORK");
  assert.equal(opened(snapshot(false, false)).blocked, true);
  for (const status of ["paused", "approval_required", "STOPPED_NEW_WARNING", "BLOCKED"]) {
    assert.equal(opened(read([first], id, status)).blocked, true);
  }
});
test("dropping the revision cannot replay an already accepted instruction through ordinary intake", () => {
  const request = { source: "jarvis" as const, text: "次へ進めて", goalHint: id, idempotencyKey: "same" };
  const pinned = normalizeIntake({ ...request, sourceContext: { resumeRevision: "a".repeat(64) } });
  const accepted = { action: "CONTINUE_GOAL" as const, goalId: id, resolution: {
    kind: "EXISTING_GOAL" as const, intent: "COMMAND" as const, intake: pinned, reason: "explicit_goal_hint" } };
  assertIntakeReplayMatches(accepted, pinned);
  assert.throws(() => assertIntakeReplayMatches(accepted, normalizeIntake(request)), /IDEMPOTENCY_CONFLICT/);
});
