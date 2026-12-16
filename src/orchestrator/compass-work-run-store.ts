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

/** A read-only snapshot. Never pick the first of two conflicting histories. */
export function storedWorkRuns(active: unknown[]): WorkRunState[] {
  const records = active.filter(item => (item as {kind?: unknown} | null)?.kind === KIND);
  if (!records.length) return [];
  const [envelope] = records;
  if (records.length !== 1 || !isEnvelope(envelope) || envelope.runs.length > 100 ||
      new Set(envelope.runs.map(run => run.goalId)).size !== envelope.runs.length) {
    throw Error("ambiguous work history");
  }
  return structuredClone(envelope.runs);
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
