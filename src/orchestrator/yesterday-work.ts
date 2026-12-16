import { createHash } from "node:crypto";
import type { GoalRecord } from "../compass/store.ts";
import { japanDay, previousJapanDay } from "../jarvis/yesterday.ts";
import { ownerWorkDates } from "./compass-goal-controller.ts";
import { storedBridgeActivity } from "./compass-goal-bridge-event-store.ts";
import { storedWorkHistory } from "./compass-work-state-store.ts";
import { residentRunnablePhases } from "./resident-execution-authority.ts";
import { compassGoalToLoopGoal } from "./compass-state-store.ts";
import { readStoredWorkRun, storedWorkRuns } from "./compass-work-run-store.ts";
import { canonicalRequirementBlockers } from "./owner-requirement-canonical.ts";
import { ownerRequirementRecords } from "./owner-requirement-intake.ts";
import { residentDevelopmentGoalDigest } from "./resident-development-sequence.ts";
import { goalWorkStateId } from "./work-state-integration.ts";
import { isPublicResearchWaitPaused } from "./work-run-state.ts";

interface Snapshot {
  record: GoalRecord | null;
  active: unknown[];
  status: string | null;
  now: Date;
  hold: boolean;
  controlBlockers: unknown[];
  hint?: string;
  revision?: string;
}

/** This is a read on the controller's existing work. Restoring a view never grants execution. */
export function resolveYesterdayWork({ record, active, status, now, hint, revision, hold, controlBlockers }: Snapshot) {
  const day = previousJapanDay(now);
  const goal = record && compassGoalToLoopGoal(record);
  const currentId = goal && goalWorkStateId(goal);
  const receipts = ownerRequirementRecords(active);
  const decisions = ownerWorkDates(active);
  const bridge = storedBridgeActivity(active);
  const base = { accepted: false, executionScheduled: false, day } as const;
  const missing = (message: string) => ({ ...base, action: "NO_WORK" as const, message, nextAction: message });
  const matches = storedWorkRuns(active).flatMap(run => {
    const { goalId, createdAt, updatedAt } = run;
    if (!japanDay(createdAt) || !japanDay(updatedAt) || !/^goal-[a-f0-9]{16}$/.test(goalId)
        || run.runId !== "run-" + goalId || Date.parse(updatedAt) < Date.parse(createdAt)) {
      throw Error("invalid work history");
    }
    const current = goalId === currentId;
    const owner = decisions.filter(d => d.goalId === goalId);
    const changes = receipts.filter(r => r.goalId === goalId);
    const history = storedWorkHistory(active, goalId);
    const events = [createdAt, updatedAt, ...owner.map(d => d.updatedAt), ...changes.map(r => r.source.recordedAt),
      ...bridge.filter(e => e.goalId === goalId).map(e => e.createdAt), ...(history?.dates ?? [])];
    if (history) events.push(history.state.updatedAt);
    if (events.some(t => !japanDay(t))) throw Error("invalid activity date");
    const matchedAt = events.filter(t => japanDay(t) === day).sort((a,b) => Date.parse(b) - Date.parse(a))[0];
    if (!matchedAt) return [];
    const title = (current && goal ? goal.title : owner.at(-1)?.title) || goalId;
    return [{ goalId, title, current, matchedAt, phase: run.phase }];
  });
  if (!matches.length) return missing("昨日の仕事が見つかりません。案件名と日付を確認してください。");
  if (!hint && matches.length > 1) {
    const message = "昨日のどの仕事を開きますか？";
    return { ...base, action: "CHOOSE_WORK" as const, choices: matches, message, nextAction: message };
  }
  const selected = hint === undefined ? matches[0] : matches.find(m => m.goalId === hint);
  const stale = () => missing("履歴が変わりました。「昨日の続き」で再取得してください。");
  if (!selected) return stale();
  const { goalId, current } = selected;
  const run = readStoredWorkRun(active, goalId);
  if (!run) return stale();
  const scope = receipts.filter(r => r.goalId === goalId);
  const requirements = scope.filter(r => r.state === "ACCEPTED_REQUIREMENT" || r.state === "SPEC_SYNCED")
    .map(r => ({ id: r.id, statement: r.statement, recordedAt: r.source.recordedAt }))
    .sort((a,b) => Date.parse(b.recordedAt) - Date.parse(a.recordedAt));
  const work = storedWorkHistory(active, goalId)?.state;
  const blockers = [...new Set([...run.blockers, ...(work?.blockers ?? []), ...canonicalRequirementBlockers(active, goalId)])];
  // Global stops apply but their descriptions may refer to a different project.
  if (current && controlBlockers.length) blockers.push("全体の停止条件を確認してください。");
  const paused = /PAUS|STOP|BLOCK|HOLD|APPROV|HUMAN_GATE|FAIL|CANCEL|WAIT|COMPLETE/i.test(status ?? "") || isPublicResearchWaitPaused(run);
  const blocked = !current || paused || hold || blockers.length > 0 || !!run.resourceWait || !!run.continuationWait ||
    !residentRunnablePhases.includes(run.phase) || (work && !["NOT_STARTED","IN_PROGRESS","VERIFYING"].includes(work.status)) === true;
  const goalDigest = current && goal ? residentDevelopmentGoalDigest(goal) : null;
  const activity = decisions.filter(d => d.goalId === goalId);
  const hash = createHash("sha256").update(JSON.stringify({ day, goalDigest, run, work, activity, scope,
    status, hold, blockers, controlBlockers })).digest("hex");
  if (revision !== undefined && revision !== hash) return stale();
  const nextAction = run.phase === "COMPLETED" ? null : run.nextAction ?? run.currentWork ?? blockers[0] ?? null;
  return { ...base, action: "RESUME_WORK" as const, goalId, nextAction,
    resume: { ...selected, day, phase: run.phase, runId: run.runId, updatedAt: run.updatedAt, revision: hash,
      requirements, nextAction, currentWork: run.currentWork, blocked, paused, hold, blockers,
      completedJobs: run.completedJobs, totalJobs: run.totalJobs, recoveryCount: run.recoveryCount } };
}

export type YesterdayWork = ReturnType<typeof resolveYesterdayWork>;
