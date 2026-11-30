import { createHash, randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import type { CompassStore } from "../compass/store.ts";
import { ownerPublicResearchDigest } from "./compass-goal-controller.ts";
import { compassGoalToLoopGoal } from "./compass-state-store.ts";
import { CompassWorkRunStore, readStoredWorkRun } from "./compass-work-run-store.ts";
import { assertResourceWait, PUBLIC_RESEARCH_RETRY_REASON, resourceWaitExhausted } from "./development-resource-wait.ts";
import { canonicalRequirementBlockers } from "./owner-requirement-canonical.ts";
import { acquireResidentExecutionWriter } from "./resident-development-admission.ts";
import { isPublicResearchWaitPaused, type PublicResearchWaitRequest, type PublicResearchWaitView, type WorkRunState } from "./work-run-state.ts";
import { goalWorkStateId } from "./work-state-integration.ts";

function currentResearchWait(compass: CompassStore, goalId: string): { run: WorkRunState; view: PublicResearchWaitView } | null {
  const record = compass.getGoal(), state = compass.getState();
  if (!record || goalWorkStateId(compassGoalToLoopGoal(record)) !== goalId ||
      (state.status !== null && !["READY", "ACTIVE", "IN_PROGRESS", "RUNNING", "VERIFYING", "continue"].includes(state.status)) ||
      state.blockers.length || canonicalRequirementBlockers(state.active, goalId).length) return null;
  const contract = ownerPublicResearchDigest(state.active, goalId);
  const run = readStoredWorkRun(state.active, goalId);
  if (!contract || !run || run.phase !== "RUNNING" || run.blockers.length || run.continuationWait ||
      run.resourceWait?.reason !== PUBLIC_RESEARCH_RETRY_REASON) return null;
  const wait = run.resourceWait;
  assertResourceWait(wait);
  const marker = run.publicResearchWaitControl;
  if (marker !== undefined && (typeof marker?.paused !== "boolean" ||
      typeof marker.operationId !== "string" || !/^[a-f0-9-]{36}$/.test(marker.operationId))) {
    throw Error("PUBLIC_RESEARCH_WAIT_CONTROL_INVALID");
  }
  const paused = isPublicResearchWaitPaused(run);
  if (!paused && resourceWaitExhausted(wait, new Date())) return null;
  const revision = createHash("sha256").update(JSON.stringify([
    goalId, run.runId, run.createdAt, record.createdAt, record.updatedAt, contract, wait, marker ?? null,
  ])).digest("hex");
  return { run, view: { runId: run.runId, revision, paused, retryAt: wait.retryAt, deadline: wait.deadline } };
}

export function publicResearchWaitView(compass: CompassStore, goalId: string): PublicResearchWaitView | null {
  return currentResearchWait(compass, goalId)?.view ?? null;
}

/** The same lease fences owner control against direct and child-process acquisition. */
export async function setPublicResearchWaitPaused(compass: CompassStore, compassPath: string, goalId: string,
  request: PublicResearchWaitRequest, stillLocal: () => boolean): Promise<PublicResearchWaitView | null> {
  const paused = request.action === "pause-research-wait";
  const matching = () => {
    if (!stillLocal()) return null;
    const current = currentResearchWait(compass, goalId);
    return current && current.view.runId === request.runId && current.view.revision === request.revision &&
      current.view.paused !== paused ? current : null;
  };
  if (!matching()) return null;
  const writer = await acquireResidentExecutionWriter(compassPath + ".cognitive-run.lock", goalId);
  try {
    const current = matching();
    if (!current) return null;
    const stale = Error("PUBLIC_RESEARCH_WAIT_CONTROL_STALE");
    try {
      await new CompassWorkRunStore(compass).put({
        ...current.run, publicResearchWaitControl: { paused, operationId: randomUUID() }, updatedAt: new Date().toISOString(),
      }, () => { writer.assertHeld(); if (!isDeepStrictEqual(matching()?.run, current.run)) throw stale; });
    } catch (error) {
      if (error === stale) return null;
      throw error;
    }
    // A released wait can already be exhausted. Return its preserved checkpoint
    // so the caller can re-arm the normal executor for expiry bookkeeping.
    return publicResearchWaitView(compass, goalId) ?? { ...current.view, paused };
  } finally {
    await writer.release();
  }
}
