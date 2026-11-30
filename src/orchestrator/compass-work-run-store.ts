import { canonicalRequirementBlockers } from "./owner-requirement-canonical.ts";
import type { CompassStore } from "../compass/store.ts";
import { createQueuedWorkRun, type WorkRunState, type WorkRunStore } from "./work-run-state.ts";

const KIND = "jarvis-work-runs";
const VERSION = 1;
interface Envelope { kind: typeof KIND; version: typeof VERSION; runs: WorkRunState[] }

function isEnvelope(value: unknown): value is Envelope {
  return Boolean(value && typeof value === "object" && !Array.isArray(value)
    && (value as Envelope).kind === KIND && (value as Envelope).version === VERSION
    && Array.isArray((value as Envelope).runs));
}

function replaceWorkRun(active: unknown[], state: WorkRunState, existing?: Envelope): unknown[] {
  const runs = [...(existing?.runs ?? []).filter(run => run.goalId !== state.goalId), structuredClone(state)].slice(-100);
  return [...active.filter(value => !isEnvelope(value)), { kind: KIND, version: VERSION, runs }];
}

export function queueAcceptedWorkRun(active: unknown[], goalId: string): unknown[] {
  const existing = active.find(isEnvelope);
  if (existing?.runs.some(run => run.goalId === goalId)) return active;
  return replaceWorkRun(active, createQueuedWorkRun(goalId), existing);
}

export function readStoredWorkRun(active: unknown[], goalId: string): WorkRunState | null {
  const run = structuredClone(active.find(isEnvelope)?.runs.find(item => item.goalId === goalId) ?? null);
  if (run?.phase === "COMPLETED") {
    const pending = canonicalRequirementBlockers(active, goalId);
    if (pending.length) {
      run.phase = "BLOCKED";
      run.blockers = [...new Set([...run.blockers, ...pending])];
      run.nextAction = pending.join("; ");
    }
  }
  return run;
}

export class CompassWorkRunStore implements WorkRunStore {
  private readonly compass: CompassStore;

  constructor(compass: CompassStore) { this.compass = compass; }

  async getByGoal(goalId: string) {
    return readStoredWorkRun(this.compass.getState().active, goalId);
  }

  async put(state: WorkRunState, guard?: (active: unknown[]) => void) {
    this.compass.updateActive(active => {
      guard?.(active);
      return replaceWorkRun(active, state, active.find(isEnvelope));
    });
  }
}
