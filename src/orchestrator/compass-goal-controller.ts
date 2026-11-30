import { createHash } from "node:crypto";
import type { CompassStore } from "../compass/store.ts";
import { compassGoalToLoopGoal } from "./compass-state-store.ts";
import { assertIntakeReplayMatches, decisionFromResolution, OwnerMaterialGoalConflict, OWNER_MATERIAL_GOAL_REASON, OWNER_PUBLIC_RESEARCH_GOAL_REASON, publicResearchIntakeDigest } from "./goal-controller-runtime.ts";
import type {
  ActiveGoal,
  GoalControllerDecision,
  GoalDecisionStore,
  GoalRegistry,
  NormalizedIntake,
} from "./goal-controller-runtime.ts";
import type { SharedContextRecord, SharedContextStatus, SharedContextStore } from "./shared-context.ts";
import { queueAcceptedWorkRun } from "./compass-work-run-store.ts";
import { goalWorkStateId } from "./work-state-integration.ts";
import type { WorkStateStore } from "./work-state.ts";

const DECISION_KIND = "gai-goal-controller-decisions";
const CONTEXT_KIND = "gai-shared-context";
const VERSION = 1;
const MAX_DECISIONS = 200;
const MAX_CONTEXT = 300;

interface DecisionRecord {
  keyDigest: string;
  decision: GoalControllerDecision;
  updatedAt: string;
}

interface DecisionEnvelope {
  kind: typeof DECISION_KIND;
  version: typeof VERSION;
  records: DecisionRecord[];
}

interface ContextEnvelope {
  kind: typeof CONTEXT_KIND;
  version: typeof VERSION;
  records: SharedContextRecord[];
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function digest(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function decisionForPersistence(decision: GoalControllerDecision, keyDigest: string): GoalControllerDecision {
  const persisted = clone(decision);
  persisted.resolution.intake.idempotencyKey = `sha256:${keyDigest}`;
  return persisted;
}

function isDecisionEnvelope(value: unknown): value is DecisionEnvelope {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return record.kind === DECISION_KIND
    && record.version === VERSION
    && Array.isArray(record.records);
}

function findMaterialOrigin(records: DecisionRecord[], goalId: string) {
  return records.find(({ decision }) => decision.goalId === goalId
    && decision.resolution.reason === OWNER_MATERIAL_GOAL_REASON
    && decision.resolution.kind === "NEW_GOAL" && decision.resolution.intake.source === "jarvis");
}

export function hasOwnerMaterialGoal(active: unknown[], goalId: string): boolean {
  return Boolean(findMaterialOrigin(active.find(isDecisionEnvelope)?.records ?? [], goalId));
}

function findResearchOrigin(records: DecisionRecord[], goalId: string) {
  return records.find(({ decision }) => decision.goalId === goalId
    && decision.resolution.reason === OWNER_PUBLIC_RESEARCH_GOAL_REASON && decision.resolution.kind === "NEW_GOAL"
    && publicResearchIntakeDigest(decision.resolution.intake));
}

export function ownerPublicResearchDigest(active: unknown[], goalId: string): string | null {
  const original = findResearchOrigin(active.find(isDecisionEnvelope)?.records ?? [], goalId);
  return original ? publicResearchIntakeDigest(original.decision.resolution.intake) : null;
}

function recordDecision(active: unknown[], decision: GoalControllerDecision, activeGoalId?: string): {
  active: unknown[]; decision: GoalControllerDecision;
} {
  const keyDigest = digest(decision.resolution.intake.idempotencyKey);
  const envelope = active.find(isDecisionEnvelope)
    ?? { kind: DECISION_KIND, version: VERSION, records: [] };
  const existing = envelope.records.find(entry => entry.keyDigest === keyDigest);
  if (existing) {
    assertIntakeReplayMatches(existing.decision, decision.resolution.intake);
    if (existing.decision.goalId !== decision.goalId) throw new Error("INTAKE_IDEMPOTENCY_CONFLICT");
    return { active, decision: clone(existing.decision) };
  }
  const next: DecisionRecord = {
    keyDigest, decision: decisionForPersistence(decision, keyDigest), updatedAt: new Date().toISOString(),
  };
  const records = [...envelope.records, next].slice(-MAX_DECISIONS);
  // Keep the active Goal's authorized intake route when ordinary receipts roll over.
  const origin = activeGoalId
    ? findMaterialOrigin(envelope.records, activeGoalId) ?? findResearchOrigin(envelope.records, activeGoalId)
    : undefined;
  if (origin && !records.includes(origin)) records.splice(0, 1, origin);
  return { active: [...active.filter(entry => !isDecisionEnvelope(entry)), { ...envelope, records }], decision };
}

/** Called inside the existing owner-approved Compass promotion transaction. */
export function recordApprovedMaterialSuccessor(active: unknown[], intake: NormalizedIntake, goal: ActiveGoal): unknown[] {
  if (intake.source !== "jarvis" || !intake.goalContract) throw new Error("MATERIAL_SUCCESSOR_OWNER_CONTRACT_REQUIRED");
  const decision = decisionFromResolution({
    kind: "NEW_GOAL", intent: "GOAL", goal, reason: OWNER_MATERIAL_GOAL_REASON,
    intake: { ...intake, sourceContext: { ...intake.sourceContext, ownerMaterialIntake: true } },
  });
  const next = recordDecision(active, decision, goal.goalId);
  if (next.decision.resolution.reason !== OWNER_MATERIAL_GOAL_REASON) throw new Error("MATERIAL_SUCCESSOR_INTAKE_CONFLICT");
  return next.active;
}

/** Called inside the existing owner-approved Compass promotion transaction. */
export function recordApprovedPublicResearchSuccessor(active: unknown[], intake: NormalizedIntake, goal: ActiveGoal): unknown[] {
  const expected = publicResearchIntakeDigest(intake);
  if (!expected) throw Error("PUBLIC_RESEARCH_SUCCESSOR_OWNER_CONTRACT_REQUIRED");
  const decision = decisionFromResolution({ kind: "NEW_GOAL", intent: "GOAL", goal, reason: OWNER_PUBLIC_RESEARCH_GOAL_REASON, intake });
  const next = recordDecision(active, decision, goal.goalId);
  if (next.decision.resolution.reason !== OWNER_PUBLIC_RESEARCH_GOAL_REASON ||
    publicResearchIntakeDigest(next.decision.resolution.intake) !== expected) throw Error("PUBLIC_RESEARCH_SUCCESSOR_INTAKE_CONFLICT");
  return queueAcceptedWorkRun(next.active, goal.goalId);
}

function isContextEnvelope(value: unknown): value is ContextEnvelope {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return record.kind === CONTEXT_KIND
    && record.version === VERSION
    && Array.isArray(record.records);
}

/**
 * Uses Compass' existing single active Goal as the Goal Controller authority.
 * It never creates a second Goal table or silently overwrites a concurrently
 * established Goal. WorkState remains authoritative in its own adapter.
 */
export class CompassGoalRegistryAdapter implements GoalRegistry {
  private readonly compass: CompassStore;
  private readonly workStateStore?: WorkStateStore;

  constructor(compass: CompassStore, workStateStore?: WorkStateStore) {
    this.compass = compass;
    this.workStateStore = workStateStore;
  }

  usesCompass(compass: CompassStore): boolean { return this.compass === compass; }

  async listActive(): Promise<ActiveGoal[]> {
    const record = this.compass.getGoal();
    if (!record) return [];
    const goal = compassGoalToLoopGoal(record);
    const goalId = goalWorkStateId(goal);
    const workState = this.workStateStore ? await this.workStateStore.get(goalId) : null;
    return [{ goal, goalId, workState }];
  }

  async create(input: {
    title: string;
    description: string;
    successCriteria: string[];
    constraints: string[];
  }): Promise<ActiveGoal> {
    const record = this.compass.createGoalIfAbsent({
      title: input.title,
      description: input.description,
      successCriteria: input.successCriteria,
      constraints: input.constraints,
    });
    const goal = compassGoalToLoopGoal(record);
    return { goal, goalId: goalWorkStateId(goal), workState: null };
  }
}

/**
 * Persists material-intake deduplication inside Compass state.active. Raw
 * idempotency keys are not stored. This avoids a second schema/source of truth.
 */
export class CompassGoalDecisionStoreAdapter implements GoalDecisionStore {
  private readonly compass: CompassStore;

  constructor(compass: CompassStore) {
    this.compass = compass;
  }

  async get(idempotencyKey: string): Promise<GoalControllerDecision | null> {
    const keyDigest = digest(idempotencyKey);
    const record = this.read().records.find((entry) => entry.keyDigest === keyDigest);
    return record ? clone(record.decision) : null;
  }

  async put(idempotencyKey: string, decision: GoalControllerDecision): Promise<void> {
    this.compass.updateActive(active => {
      const record = this.compass.getGoal();
      return recordDecision(active, {
        ...decision, resolution: { ...decision.resolution,
          intake: { ...decision.resolution.intake, idempotencyKey } },
      }, record ? goalWorkStateId(compassGoalToLoopGoal(record)) : undefined).active;
    });
  }

  isOwnerMaterialGoal(goalId: string): boolean {
    return hasOwnerMaterialGoal(this.compass.getState().active, goalId);
  }

  getOwnerPublicResearchDigest(goalId: string): string | null {
    return ownerPublicResearchDigest(this.compass.getState().active, goalId);
  }

  async createGoalAndPut(
    registry: GoalRegistry,
    input: Parameters<GoalRegistry["create"]>[0],
    decisionForGoal: (goal: ActiveGoal) => GoalControllerDecision,
  ): Promise<GoalControllerDecision> {
    if (!(registry instanceof CompassGoalRegistryAdapter) || !registry.usesCompass(this.compass)) {
      throw new Error("atomic intake requires the same Compass Goal authority");
    }
    let committed: GoalControllerDecision | undefined;
    this.compass.createGoalIfAbsent(input, (record, active, created) => {
      const goal = compassGoalToLoopGoal(record);
      const goalId = goalWorkStateId(goal);
      const decision = decisionForGoal({ goal, goalId, workState: null });
      if (decision.resolution.reason === OWNER_MATERIAL_GOAL_REASON && !created
          && !findMaterialOrigin(active.find(isDecisionEnvelope)?.records ?? [], goalId)) {
        throw new OwnerMaterialGoalConflict(goalId);
      }
      const researchDigest = decision.resolution.reason === OWNER_PUBLIC_RESEARCH_GOAL_REASON
        ? publicResearchIntakeDigest(decision.resolution.intake) : null;
      if (researchDigest) {
        if (this.compass.getState().status === "PAUSED") throw Error("Public research intake is paused");
        if (!created && ownerPublicResearchDigest(active, goalId) !== researchDigest) throw new OwnerMaterialGoalConflict(goalId);
      }
      const next = recordDecision(active, decision, goalId);
      committed = next.decision;
      return researchDigest ? queueAcceptedWorkRun(next.active, goalId) : next.active;
    });
    if (!committed) throw new Error("Goal intake decision was not committed");
    return committed;
  }

  private read(): DecisionEnvelope {
    return this.compass.getState().active.find(isDecisionEnvelope)
      ?? { kind: DECISION_KIND, version: VERSION, records: [] };
  }

}

/**
 * Shared Context is context-only metadata in Compass state.active. EVIDENCE
 * records here are references for resolution and never replace Compass
 * verification records, Goal state, or WorkState.
 */
export class CompassSharedContextStoreAdapter implements SharedContextStore {
  private readonly compass: CompassStore;

  constructor(compass: CompassStore) {
    this.compass = compass;
  }

  async put(record: SharedContextRecord): Promise<void> {
    this.compass.updateActive(active => {
      const envelope = active.find(isContextEnvelope)
        ?? { kind: CONTEXT_KIND, version: VERSION, records: [] };
      const records = envelope.records.map((entry) => (
        record.supersedes && entry.id === record.supersedes
          ? { ...entry, status: "SUPERSEDED" as const }
          : entry
      ));
      const retained = records.filter((entry) => entry.id !== record.id);
      return [...active.filter((entry) => !isContextEnvelope(entry)),
        { ...envelope, records: [...retained, clone(record)].slice(-MAX_CONTEXT) }];
    });
  }

  async list(input: { goalId?: string; status?: SharedContextStatus; limit?: number } = {}): Promise<SharedContextRecord[]> {
    const limit = Math.min(200, Math.max(1, input.limit ?? 50));
    return this.read().records
      .filter((record) => !input.goalId || record.goalId === input.goalId)
      .filter((record) => !input.status || record.status === input.status)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .slice(0, limit)
      .map(clone);
  }

  private read(): ContextEnvelope {
    return this.compass.getState().active.find(isContextEnvelope)
      ?? { kind: CONTEXT_KIND, version: VERSION, records: [] };
  }

}
