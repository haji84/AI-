import { createCompassResidentExecutionAuthority } from "../src/orchestrator/compass-resident-execution-authority.ts";
import { createBrokerResidentGoalScheduling, type SharedResidentGoalBinding } from "../src/orchestrator/resident-goal-scheduling.ts";
import { RECEIPT_WAKE_DEFERRED_EXIT_CODE } from "../src/orchestrator/goal-verifier-receipt-wake.ts";
import { PcDurableWork, PcWorkConflict, assertPcExecutor } from "../src/jarvis/pc-durable-work.ts";
import { PcTaskObservations, projectPcObservation, assertPcObserver, PC_OBSERVATION_EXPORT, PC_OBSERVATION_RECEIVE, PC_OBSERVATION_MAX_BYTES } from "../src/jarvis/pc-task-observation.ts";
import { DurableTaskRuntime, JsonFileDurableTaskStore } from "../src/gai/durable-task-runtime.ts";
import { MATERIAL_REQUEST_BYTES } from "../src/gai/cognitive-material-intake.ts";
import { cognitiveHostOptions } from "../src/gai/cognitive-host-config.ts";
import { cognitiveStatusView } from "../src/orchestrator/cognitive-proxy.ts";
import type { CognitiveService } from "../src/gai/cognitive-service.ts";
import {requirementWorkflow,prepareOwnerPreview} from "./jarvis-requirement-workflow.mjs";
import { createSpecificationPublisher } from "./jarvis-spec-publisher.mjs";
import { fileURLToPath } from "node:url";
import { loadCanonicalBundle, prepareSpecificationProposal } from "./jarvis-owner-spec-sync.mjs";
import { OwnerRequirementIntake, matchRequirementCandidates } from "../src/orchestrator/owner-requirement-intake.ts";
import { isArtifactWorkRequest, isPublicResearchWorkRequest } from "../src/orchestrator/owner-conversation.ts";
import { execFileSync, spawn } from "node:child_process";
import { createHash, createPublicKey, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync, lstatSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createResidentReceiptWatch, residentReceiptPollIntervalMs } from "../src/orchestrator/resident-receipt-wakes.ts";
import { OwnerInvitationStore, INVITATION_PREFIX } from "../src/jarvis/owner-invitation.ts";
import { generateOwnerRecoveryCode, OwnerRecoveryRejectedError, TrustedDeviceRegistry } from "../src/jarvis/trusted-device-registry.ts";
import { GoogleOwnerStateRegistry } from "../src/jarvis/google-owner-state-registry.ts";
import { invitationUrl } from "../src/jarvis/invitation-link.ts";
import { FixedEnrollmentRateLimiter } from "../src/jarvis/fixed-enrollment.ts";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import {
  JarvisControlPlane,
  JarvisNonceRegistry,
  JarvisSqliteStateStore,
  sanitizeJarvisAndroidNodeContract,
  sanitizeJarvisNodeTelemetry,
  verifyWorkerRequest,
  type JarvisCapability,
  type JarvisNode,
  type JarvisTask,
  type JarvisSignedWorkerRequest,
  type JarvisWorkerIdentity,
} from "../src/jarvis/index.ts";
import { JarvisEnrollmentPairingWindow } from "../src/jarvis/enrollment-pairing-window.ts";
import { ANDROID_STATUS_WINDOW_MS, jarvisDispatchDeadline } from "../src/jarvis/types.ts";
import { JarvisDeviceReplacementTransport } from "../src/jarvis/device-replacement-transport.ts";
import { WorkerRemoteMailbox } from "../src/jarvis/worker-remote-mailbox.ts";
import { remoteDeviceInventory } from "../src/jarvis/remote-device-inventory.ts";
import { PendingEnrollment } from "../src/jarvis/pending-enrollment.ts";
import { CompassStore } from "../src/compass/store.ts";
import { compassGoalToLoopGoal } from "../src/orchestrator/compass-state-store.ts";
import { goalWorkStateId } from "../src/orchestrator/work-state-integration.ts";
import { CompassWorkStateStoreAdapter } from "../src/orchestrator/compass-work-state-store.ts";
import { GoalControllerRuntime, OwnerMaterialGoalConflict, publicResearchIntakeDigest, type GoalControllerDecision } from "../src/orchestrator/goal-controller-runtime.ts";
import { CompassGoalRegistryAdapter, CompassGoalDecisionStoreAdapter } from "../src/orchestrator/compass-goal-controller.ts";
import { CompassWorkRunStore, readStoredWorkRun } from "../src/orchestrator/compass-work-run-store.ts";
import { isYesterdayContinuation } from "../src/jarvis/yesterday.ts";
import { resolveYesterdayWork } from "../src/orchestrator/yesterday-work.ts";
import { JsonFileDevelopmentJobStore } from "../src/orchestrator/development-job-store.ts";
import type { DevelopmentJob } from "../src/orchestrator/development-job.ts";
import { residentDevelopmentGoalDigest } from "../src/orchestrator/resident-development-sequence.ts";
import { CompassApprovedNextWork, approvedNextRuntimeReady, type VerifiedPublicResearchCompletion } from "../src/orchestrator/approved-next-work.ts";
import { CompassGoalBridgeEventStore } from "../src/orchestrator/compass-goal-bridge-event-store.ts";
import { CompassGoalExecutionContextStore } from "../src/orchestrator/compass-goal-execution-context-store.ts";
import { createQueuedWorkRun, isPublicResearchWaitPaused, parsePublicResearchWaitRequest, workRunProgress } from "../src/orchestrator/work-run-state.ts";
import { publicResearchWaitView, setPublicResearchWaitPaused } from "../src/orchestrator/public-research-wait-control.ts";
import { ResidentExecutionBusyError } from "../src/orchestrator/resident-development-admission.ts";
import { ResourceWaitScheduler } from "../src/orchestrator/development-resource-scheduler.ts";
import { validateWindowsVerificationDispatch } from "../src/orchestrator/windows-verification-dispatch.ts";
import { DeviceDevelopmentIntake, JsonFileDeviceDevelopmentInbox } from "../src/orchestrator/device-development-intake.ts";
import { parseDailyDriverDeviceCommand } from "../src/jarvis/daily-driver-device-command.ts";
import { PcEnrollmentService, validatePcEnrollmentApproval } from "../src/jarvis/pc-enrollment.ts";
import { discoverLocalTts, synthesizeLocalTts } from "../src/jarvis/local-tts.ts";
import { LocalStateBackups, LocalStateBackupError, parseLocalStateBackupCommand } from "../src/jarvis/local-state-backups.ts";


const host = process.env.JARVIS_BROKER_HOST?.trim() || "127.0.0.1";
const port = Number(process.env.JARVIS_BROKER_PORT || 8787);
const ownerToken = process.env.JARVIS_OWNER_TOKEN?.trim() || "";
const publicBrokerUrl = process.env.JARVIS_PUBLIC_BROKER_URL?.trim().replace(/\/$/, "") || "";
const workerInstallUrl = process.env.JARVIS_WORKER_INSTALL_URL?.trim() || "";
if (workerInstallUrl) {
  const parsed = new URL(workerInstallUrl);
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) throw new Error("Worker installation URL must be HTTPS without credentials");
}
const fixedEnrollmentUrl = workerInstallUrl || (publicBrokerUrl ? `${publicBrokerUrl}/enroll` : undefined);
const workerApkPath = process.env.JARVIS_WORKER_APK_PATH?.trim() || "";
const qrencodePath = process.env.JARVIS_QRENCODE_PATH?.trim() || "qrencode";

if (!ownerToken) throw new Error("JARVIS_OWNER_TOKEN is required");
if (host !== "127.0.0.1" && host !== "::1" && process.env.JARVIS_ALLOW_NON_LOOPBACK !== "1") {
  throw new Error("Refusing non-loopback broker bind unless JARVIS_ALLOW_NON_LOOPBACK=1. Put TLS/authenticated ingress in front of JARVIS Broker.");
}

const plane = new JarvisControlPlane();
const store = new JarvisSqliteStateStore(process.env.JARVIS_DB_PATH?.trim() || undefined);
const pcWork = new PcDurableWork(new DurableTaskRuntime(new JsonFileDurableTaskStore((process.env.JARVIS_DB_PATH?.trim() || resolve(".jarvis", "jarvis.db")) + ".pc-tasks.json")), () => plane.snapshot().fleet);
const pcObservations = new PcTaskObservations((process.env.JARVIS_DB_PATH?.trim() || resolve(".jarvis", "jarvis.db")) + ".pc-observations.json", process.env.GORIQ_RUNTIME_REVISION || "");
const pcApprovalPath = (process.env.JARVIS_DB_PATH?.trim() || resolve(".jarvis", "jarvis.db")) + ".pc-enrollment-approval.json";
let pcEnrollment: PcEnrollmentService | undefined;
let pcApprovalDigest = "";
function approvedPcEnrollment(): PcEnrollmentService {
  const stat = lstatSync(pcApprovalPath);
  if (!stat.isFile() || stat.size > 8192 || (process.platform !== "win32" &&
    ((stat.mode & 0o077) !== 0 || stat.uid !== process.getuid?.()))) throw new Error("PC approval storage rejected");
  const raw = readFileSync(pcApprovalPath, "utf8");
  const approval = validatePcEnrollmentApproval(JSON.parse(raw));
  const digest = createHash("sha256").update(raw).digest("hex");
  if (!pcEnrollment || digest !== pcApprovalDigest) { pcEnrollment = new PcEnrollmentService(approval); pcApprovalDigest = digest; }
  return pcEnrollment;
}
const compassPath = process.env.JARVIS_COMPASS_DB_PATH?.trim() || (process.env.JARVIS_DB_PATH?.trim() ? `${process.env.JARVIS_DB_PATH.trim()}.compass.sqlite` : resolve(".jarvis/compass.db"));
const compass = new CompassStore(compassPath);
const localStateBackups = new LocalStateBackups({ brokerPath: process.env.JARVIS_DB_PATH?.trim() || resolve(".jarvis", "jarvis.db"), compassPath });
const workRuns = new CompassWorkRunStore(compass);
const developmentJobs = new JsonFileDevelopmentJobStore(join(dirname(compassPath), "self-development", "jobs.json"));
const completionWorkState = new CompassWorkStateStoreAdapter(compass);
const goalBridgeEvents = new CompassGoalBridgeEventStore(compass);
const goalExecutionContexts = new CompassGoalExecutionContextStore(compass);
const cognitiveOptions = cognitiveHostOptions(process.env);
let cognitiveInstance: Promise<CognitiveService> | undefined;
function getCognitive(): Promise<CognitiveService> {
  return cognitiveInstance ??= import("../src/gai/cognitive-service.ts")
    .then(({ CognitiveService }) => new CognitiveService(compassPath, cognitiveOptions))
    .catch(() => { throw Error("Cognitive cycle unavailable"); });
}
async function admittedPublicResearch(text: string, refreshFromGoalId?: string) {
  const options = cognitiveOptions.publicResearch;
  if (!options) return null;
  const { prepareCognitivePublicResearchIntake } = await import("../src/gai/cognitive-public-research-outcomes.ts");
  return prepareCognitivePublicResearchIntake(options, text, refreshFromGoalId);
}
const ownerRequirements = new OwnerRequirementIntake(compass);
const specificationPublisher = createSpecificationPublisher({root:fileURLToPath(new URL("../",import.meta.url)),intake:ownerRequirements,token:process.env.GITHUB_TOKEN});
const goalWorkStates = new CompassWorkStateStoreAdapter(compass);
function yesterdaySnapshot(hint?: string, revision?: string) {
  const record = compass.getGoal();
  const { active, status, blockers } = compass.getState();
  if (JSON.stringify(record) !== JSON.stringify(compass.getGoal())) throw Error("goal changed");
  const hold = record && expiredTrackedRepairHold(residentDevelopmentGoalDigest(compassGoalToLoopGoal(record)));
  return resolveYesterdayWork({ record, active, status, now: new Date(), hold: !!hold, hint, revision, controlBlockers: blockers });
}
const goalDecisions = new CompassGoalDecisionStoreAdapter(compass, decision => {
  const { sourceContext, goalHint } = decision.resolution.intake;
  if (typeof sourceContext.resumeRevision !== "string") return;
  // Under Compass BEGIN IMMEDIATE: a competing correction, gate or receipt invalidates this view.
  const fresh = yesterdaySnapshot(goalHint, sourceContext.resumeRevision);
  if (!goalHint || fresh.action !== "RESUME_WORK" || fresh.resume.blocked || !canScheduleGoalExecution(goalHint)
    || decision.action !== "CONTINUE_GOAL" || decision.resolution.kind !== "EXISTING_GOAL" || decision.goalId !== goalHint) {
    throw Error("案件または進捗が変わりました。昨日の履歴を再取得してください。");
  }
});
const goalController = new GoalControllerRuntime({
  registry: new CompassGoalRegistryAdapter(compass, goalWorkStates),
  workStateStore: goalWorkStates,
  decisionStore: goalDecisions,
});
const deviceDevelopmentIntake = new DeviceDevelopmentIntake({
  inbox: new JsonFileDeviceDevelopmentInbox(join(dirname(compassPath), "self-development", "device-intake.json")),
  async submit(request) {
    const decision = await goalController.handle(request);
    if (decision.goalId && goalDecisions.isOwnerMaterialGoal(decision.goalId)) throw new OwnerMaterialGoalConflict(decision.goalId);
    const existingRun = decision.goalId ? await workRuns.getByGoal(decision.goalId) : null;
    if (decision.goalId && !existingRun) await workRuns.put(createQueuedWorkRun(decision.goalId));
    const terminal = existingRun && ["COMPLETED", "BLOCKED", "FAILED", "HUMAN_GATE"].includes(existingRun.phase);
    if (!terminal) scheduleGoalExecution(decision, [{ ...request.sourceContext, source: "trusted-device-development-intake",
      text: request.text, intent: decision.resolution.intent, intakeId: decision.resolution.intake.id }]);
    return { goalId: decision.goalId, action: decision.action };
  },
});
const activeGoalExecutions = new Map<string, ReturnType<typeof spawn>>();
const receiptWakeReason = "independent_verifier_receipt_arrived";
const localExecutorRetryLimit = 5;
const localExecutorRetryAttempts = new Map<string, number>();
const localExecutorRetryTimers = new Map<string, ReturnType<typeof setTimeout>>();
const approvedNextWork = new CompassApprovedNextWork(compass);
const nextInspectionFlag = process.env.GORIQ_APPROVED_NEXT_WORK_INSPECTION_ONLY?.trim();
if (nextInspectionFlag && nextInspectionFlag !== "1") throw Error("Invalid host next-work inspection restriction");
let nextWorkDraining = false;
let nextWorkTimer: ReturnType<typeof setTimeout> | undefined;
let shuttingDown = false;
function requestApprovedNextWorkDrain(): void {
  if (shuttingDown || nextWorkDraining) return;
  if (nextWorkTimer) clearTimeout(nextWorkTimer);
  nextWorkTimer = undefined;
  void drainApprovedNextWork().catch(error => console.error("[goriq-goal] next_work_held", error instanceof Error ? error.name : "unknown"));
}
async function drainApprovedNextWork(): Promise<void> {
  if (shuttingDown || nextWorkDraining) return;
  nextWorkDraining = true;
  try {
    if (!approvedNextRuntimeReady(process.env)) return; // never clear/rebind predecessor pins
    const address = server.address();
    if (!address || typeof address === "string" || !["127.0.0.1", "0.0.0.0", "::1", "::"].includes(address.address)) return;
    // Recovery may observe accepted work after a response/parent-process loss.
    for (const record of approvedNextWork.list().filter(r => r.status === "PROMOTED" || r.status === "HELD")) {
      if (await workRuns.getByGoal(record.targetGoalId)) {
        try { approvedNextWork.started(record.id, record.targetGoalId); } catch { /* changed owner contract stays held */ }
      }
    }
    if (activeGoalExecutions.size || shuttingDown) return;
    for (const pending of approvedNextWork.pending()) {
      const materialIntakeEnabled = Boolean(cognitiveOptions.materialIntake);
      const materialPredecessor = pending.status === "QUEUED" && goalDecisions.isOwnerMaterialGoal(pending.afterGoalId);
      const researchPredecessor = pending.status === "QUEUED" && Boolean(goalDecisions.getOwnerPublicResearchDigest(pending.afterGoalId));
      const researchTarget = publicResearchIntakeDigest(pending.request);
      if ((materialPredecessor || researchPredecessor) && compass.getState().status !== "goal_complete") continue;
      if (materialPredecessor && !materialIntakeEnabled) continue;
      if ((researchTarget || researchPredecessor) && (!cognitiveOptions.publicResearch || residentGoalScheduling.kind !== "compass")) continue;
      async function promoteResearch(evidence?: VerifiedPublicResearchCompletion) {
        const refreshFrom = typeof pending.request.sourceContext.ownerPublicResearchRefreshTitle === "string" ? pending.afterGoalId : undefined;
        const target = researchTarget ? await admittedPublicResearch(pending.request.text, refreshFrom) : undefined;
        if (shuttingDown || (researchTarget && !target)) return null;
        return approvedNextWork.promote(pending.id, { materialIntakeEnabled, publicResearchCompletion: evidence,
          publicResearchTarget: target ?? undefined });
      }
      const promoted = researchPredecessor
        ? await (await getCognitive()).withVerifiedPublicResearchCompletion(pending.afterGoalId, promoteResearch)
        : materialPredecessor
          ? await (await getCognitive()).withVerifiedMaterialCompletion(pending.afterGoalId, evidence =>
              shuttingDown ? null : approvedNextWork.promote(pending.id, { materialIntakeEnabled, materialCompletion: evidence }))
          : await promoteResearch();
      if (!promoted || shuttingDown) continue;
      if (promoted.status === "STARTED") break;
      if (researchTarget) {
        // Promotion already stored the accepted Goal, intake receipt and queued Work Run atomically.
        const active = (await new CompassGoalRegistryAdapter(compass).listActive()).find(item => item.goalId === promoted.targetGoalId);
        if (active && goalDecisions.getOwnerPublicResearchDigest(active.goalId) === researchTarget
          && scheduleGoalExecution({ action: "CONTINUE_GOAL", goalId: active.goalId,
            resolution: { kind: "EXISTING_GOAL", intent: "GOAL", goal: active, reason: "approved_public_research_successor", intake: promoted.request } },
           [{ source: "approved-owner-public-research-successor", taskScopeId: promoted.taskScopeId, text: promoted.request.text }])) {
          approvedNextWork.started(promoted.id, active.goalId);
        }
        break;
      }
      const localHost = address.family === "IPv6" ? "[::1]" : "127.0.0.1";
      try {
        // Re-enter the existing authenticated Owner intake. Requirement capture,
        // normal Goal/State/Gate checks and scheduling are never bypassed.
        const response = await fetch(`http://${localHost}:${address.port}/api/jarvis/admin/work`, {
          method: "POST", headers: { Authorization: `Bearer ${ownerToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({ text: promoted.request.text, goalHint: promoted.targetGoalId,
            goalContract: promoted.request.goalContract, idempotencyKey: promoted.request.idempotencyKey }),
          signal: AbortSignal.timeout(5000),
        });
        const accepted = await response.json() as { accepted?: boolean; goalId?: string };
        if (response.status === 202 && accepted.accepted === true && accepted.goalId === promoted.targetGoalId && await workRuns.getByGoal(promoted.targetGoalId)) {
          approvedNextWork.started(promoted.id, promoted.targetGoalId);
        } else approvedNextWork.held(promoted.id, promoted.targetGoalId, "OWNER_INTAKE_REQUIRES_CLARIFICATION");
      } catch {
        if (await workRuns.getByGoal(promoted.targetGoalId)) approvedNextWork.started(promoted.id, promoted.targetGoalId);
        else approvedNextWork.held(promoted.id, promoted.targetGoalId, "INTAKE_RECONCILIATION_REQUIRED");
      }
      break; // one authoritative next Goal; remaining bindings await their predecessor
    }
  } finally {
    nextWorkDraining = false;
    if (!shuttingDown && approvedNextRuntimeReady(process.env) && approvedNextWork.pending().length) {
      nextWorkTimer = setTimeout(requestApprovedNextWorkDrain, 5000);
      nextWorkTimer.unref();
    }
  }
}
const resourceWaitScheduler = new ResourceWaitScheduler({
  async read(goalId) {
    const active = await new CompassGoalRegistryAdapter(compass).listActive();
    return { active: compass.getState().status !== "PAUSED" && active.some(goal => goal.goalId === goalId), run: await workRuns.getByGoal(goalId) };
  },
  async resume(goalId) {
    const active = (await new CompassGoalRegistryAdapter(compass).listActive()).find(goal => goal.goalId === goalId);
    if (!active || compass.getState().status === "PAUSED") return;
    scheduleGoalExecution({
      action: "CONTINUE_GOAL", goalId, resolution: {
        kind: "EXISTING_GOAL", intent: "COMMAND", goal: active, reason: "resume_persisted_resource_wait",
        intake: { id: "resource-" + goalId, source: "event", text: "Recheck accepted resource wait", sourceContext: {}, idempotencyKey: "resource-" + goalId, goalHint: goalId },
      },
    }, goalExecutionContexts.get(goalId));
  },
  onError: error => console.error("[goriq-goal] resource_resume_failed", error),
});

function encodeGoalExecutionContext(context: unknown[]): string {
  const encoded = Buffer.from(JSON.stringify(context), "utf8").toString("base64");
  if (encoded.length > 64_000) throw new Error("Goal execution context is too large");
  return encoded;
}

/** Bounded retry after local writer contention or a failed process launch. */
function scheduleLocalExecutorRetry(
  goalId: string, reason: "execution_writer_busy" | "executor_spawn_failed", receiptWake: boolean,
): void {
  if (shuttingDown || localExecutorRetryTimers.has(goalId)) return;
  const attempt = Math.min((localExecutorRetryAttempts.get(goalId) ?? 0) + 1, localExecutorRetryLimit + 1);
  localExecutorRetryAttempts.set(goalId, attempt);
  if (attempt > localExecutorRetryLimit) {
    console.error("[goriq-goal]", goalId, reason + "_retry_budget_exhausted");
    return;
  }
  const delay = Math.min(500 * 2 ** (attempt - 1), 4000);
  const timer = setTimeout(() => {
    localExecutorRetryTimers.delete(goalId);
    if (receiptWake) {
      inspectVerifierReceipts(goalId);
      return;
    }
    void (async () => {
      if (shuttingDown || activeGoalExecutions.has(goalId) || compass.getState().status === "PAUSED") return;
      const active = (await new CompassGoalRegistryAdapter(compass).listActive()).find(item => item.goalId === goalId);
      const run = await workRuns.getByGoal(goalId);
      if (!active || !run || !["QUEUED", "PLANNING", "RUNNING", "VERIFYING", "RECOVERING"].includes(run.phase)
        || run.resourceWait || run.continuationWait) {
        localExecutorRetryAttempts.delete(goalId);
        return;
      }
      scheduleGoalExecution({
        action: "CONTINUE_GOAL", goalId, resolution: {
          kind: "EXISTING_GOAL", intent: "COMMAND", goal: active,
          reason: "retry_after_local_executor_unavailable",
          intake: { id: "executor-retry-" + goalId, source: "event", text: "Retry accepted Goal after temporary executor failure",
            sourceContext: {}, idempotencyKey: "executor-retry-" + goalId, goalHint: goalId },
        },
      }, goalExecutionContexts.get(goalId));
    })().catch(error => console.error("[goriq-goal]", goalId, "executor_retry_readback_failed",
      error instanceof Error ? error.name : "unknown"));
  }, delay);
  timer.unref();
  localExecutorRetryTimers.set(goalId, timer);
}

function dispatchLocalGoalExecution(decision: GoalControllerDecision): boolean {
  if (shuttingDown || compass.getState().status === "PAUSED") return false;
  if (decision.action !== "CONTINUE_GOAL" || !decision.goalId || expiredTrackedRepairHoldForGoalId(decision.goalId)) return false;
  const pendingRetry = localExecutorRetryTimers.get(decision.goalId);
  if (pendingRetry) { clearTimeout(pendingRetry); localExecutorRetryTimers.delete(decision.goalId); }
  if (activeGoalExecutions.has(decision.goalId)) return true;
  const goalId = decision.goalId;
  const context = goalExecutionContexts.get(goalId);
  const receiptWake = decision.resolution.reason === receiptWakeReason;
  // Run autonomous continuation outside the Broker process. Goal execution can
  // perform many bounded cycles and synchronous local checks; keeping it in a
  // child process prevents owner/API traffic from being starved by that work.
  const child = spawn(process.execPath, [fileURLToPath(new URL("./jarvis-goal-executor.ts", import.meta.url))], {
    cwd: process.cwd(),
    windowsHide: true,
    stdio: ["ignore", "ignore", "pipe"],
    env: {
      ...process.env,
      ...(nextInspectionFlag === "1" && approvedNextWork.list().some(row => row.targetGoalId === goalId && row.status !== "QUEUED")
        ? { JARVIS_GOAL_EXECUTION_INSPECTION_ONLY: "1" } : {}),
      JARVIS_GOAL_EXECUTION_GOAL_ID: goalId,
      JARVIS_GOAL_EXECUTION_RECEIPT_WAKE: receiptWake ? "1" : "",
      JARVIS_GOAL_EXECUTION_CONTEXT_B64: encodeGoalExecutionContext(context),
      JARVIS_GOAL_EXECUTION_COMPASS_PATH: compassPath,
    },
  });
  let stderr = "";
  child.stderr?.on("data", (chunk) => {
    stderr = (stderr + String(chunk)).slice(-8_000);
  });
  child.once("error", (error) => {
    console.error("[goriq-goal]", goalId, error instanceof Error ? error.message : "executor_spawn_failed");
    if (child.pid === undefined) {
      activeGoalExecutions.delete(goalId);
      scheduleLocalExecutorRetry(goalId, "executor_spawn_failed", receiptWake);
    }
  });
  child.once("exit", (code, signal) => {
    activeGoalExecutions.delete(goalId);
    if (code === 75 && signal === null) {
      // Temporary same-filesystem writer contention is not Goal failure.
      scheduleLocalExecutorRetry(goalId, "execution_writer_busy", receiptWake);
      return;
    }
    localExecutorRetryAttempts.delete(goalId);
    if (code === RECEIPT_WAKE_DEFERRED_EXIT_CODE) return;
    if (code !== 0) {
      console.error("[goriq-goal]", goalId, `executor_exit=${code ?? "null"} signal=${signal ?? "none"} ${stderr.trim()}`.trim());
    }
    if (code === 0) {
      void resourceWaitScheduler.arm(goalId).catch(error => console.error("[goriq-goal] resource_resume_failed", error));
      requestApprovedNextWorkDrain();
    }
  });
  activeGoalExecutions.set(goalId, child);
  return true;
}
const residentGoalScheduling = createBrokerResidentGoalScheduling({
  authority: createCompassResidentExecutionAuthority({ compassPath }),
  async dispatchLocal(decision) {
    if (!dispatchLocalGoalExecution(decision)) return false;
    const child = activeGoalExecutions.get(decision.goalId!);
    if (!child) return false;
    return await new Promise<boolean>(resolve => {
      const done = (accepted: boolean) => { child.off("exit", exited); child.off("error", failed); resolve(accepted); };
      const exited = (code: number | null) => done(code !== RECEIPT_WAKE_DEFERRED_EXIT_CODE && code !== 75);
      const failed = () => { if (child.pid === undefined) done(false); };
      child.once("exit", exited); child.on("error", failed);
    });
  },
});
/** Trusted embedding only. No HTTP/environment/model input activates shared execution. */
export function bindBrokerResidentAuthority(binding: SharedResidentGoalBinding): void {
  if (activeGoalExecutions.size) throw Error("RESIDENT_BINDING_ALREADY_ACTIVE");
  residentGoalScheduling.bindShared(binding);
  resourceWaitScheduler.close();
  for (const timer of localExecutorRetryTimers.values()) clearTimeout(timer);
  localExecutorRetryTimers.clear(); localExecutorRetryAttempts.clear();
}
function canScheduleGoalExecution(goalId: string): boolean {
  if (shuttingDown || goalDecisions.isOwnerMaterialGoal(goalId)) return false;
  if (residentGoalScheduling.kind !== "compass") return true;
  const state = compass.getState();
  return state.status !== "PAUSED" && !isPublicResearchWaitPaused(readStoredWorkRun(state.active, goalId))
    && !expiredTrackedRepairHoldForGoalId(goalId);
}
function scheduleGoalExecution(decision: GoalControllerDecision, context: unknown[] = []): boolean {
  if (shuttingDown || decision.action !== "CONTINUE_GOAL" || !decision.goalId) return false;
  if (residentGoalScheduling.kind === "compass" && context.length) {
    const saved = goalExecutionContexts.getRecord(decision.goalId), goal = compass.getGoal();
    if (!saved || (goal && goalDecisions.canReplaceExecutionContext(goal, saved, context))) goalExecutionContexts.put(decision.goalId, context);
  }
  if (!canScheduleGoalExecution(decision.goalId)) return false;
  if (residentGoalScheduling.isPending(decision.goalId) || activeGoalExecutions.has(decision.goalId)) return true;
  void residentGoalScheduling.schedule(decision, context).catch(error => console.error("[goriq-goal] scheduling_failed", error instanceof Error ? error.message : "unknown"));
  return true;
}
function localResearchWaitControlAvailable(): boolean {
  const mode = process.env.GORIQ_EXECUTION_HOST_MODE?.trim();
  return !shuttingDown && residentGoalScheduling.kind === "compass" && Boolean(cognitiveOptions.publicResearch)
    && (!mode || mode === "owner") && !process.env.GORIQ_HOSTED_ROUTING_FILE && !process.env.GORIQ_HOSTED_ROUTING_SHA256;
}
const persisted = store.load();
if (persisted) plane.restore(persisted);
const nonces = new JarvisNonceRegistry();
const remoteMailbox = new WorkerRemoteMailbox();
const pendingEnrollment = new PendingEnrollment();
const pairingWindow = new JarvisEnrollmentPairingWindow();
const invitations = new OwnerInvitationStore((process.env.JARVIS_DB_PATH?.trim() || resolve(".jarvis/jarvis.db")) + ".invitation.json");
const trustedDevices = new TrustedDeviceRegistry((process.env.JARVIS_DB_PATH?.trim() || resolve(".jarvis/jarvis.db")) + ".trusted-devices.json", ownerToken);
const googleOwnerState = new GoogleOwnerStateRegistry((process.env.JARVIS_DB_PATH?.trim() || resolve(".jarvis/jarvis.db")) + ".google-owner.json");
const invitationLimiter = new FixedEnrollmentRateLimiter(60_000, 100, 200);
const replacementTransport = new JarvisDeviceReplacementTransport({ identityForNode: (nodeId) => store.getWorkerIdentity(nodeId) });
let lastHeartbeatPersist = 0;

type WorkerApkInfo = { path: string; url: string; bytes: Buffer; sha256Base64Url: string };
type EnrollmentGrant = { token: string; expiresAt: string };
const enrollmentGrants = new Map<string, EnrollmentGrant>();

function json(response: ServerResponse, status: number, body: unknown): void {
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("Cache-Control", "no-store");
  response.end(JSON.stringify(body));
}
function html(response: ServerResponse, status: number, body: string): void {
  response.statusCode = status;
  response.setHeader("Content-Type", "text/html; charset=utf-8");
  response.setHeader("Cache-Control", "no-store, max-age=0");
  response.setHeader("Pragma", "no-cache");
  response.setHeader("Referrer-Policy", "no-referrer");
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'none'; base-uri 'none'; form-action 'none'");
  response.end(body);
}
function workerApkInfo(): WorkerApkInfo | undefined {
  if (!workerApkPath || !publicBrokerUrl || !existsSync(workerApkPath)) return undefined;
  const bytes = readFileSync(workerApkPath);
  if (!bytes.length) return undefined;
  return { path: workerApkPath, url: `${publicBrokerUrl}/downloads/jarvis-worker.apk`, bytes, sha256Base64Url: createHash("sha256").update(bytes).digest("base64url") };
}
function issueEnrollmentGrant(token: string, expiresAt: string): string {
  const grant = randomBytes(24).toString("base64url");
  enrollmentGrants.set(grant, { token, expiresAt });
  return grant;
}
function resolveEnrollmentGrant(grant: string, now = Date.now()): EnrollmentGrant | undefined {
  const record = enrollmentGrants.get(grant);
  if (!record) return undefined;
  if (new Date(record.expiresAt).getTime() <= now) { enrollmentGrants.delete(grant); return undefined; }
  return record;
}
function oneTapEnrollmentPage(grant: string): string {
  const apk = workerApkInfo();
  const deepLink = `jarvis://enroll?broker=${encodeURIComponent(publicBrokerUrl)}&grant=${encodeURIComponent(grant)}&token=${encodeURIComponent(grant)}`;
  const apkHref = apk ? `${apk.url}?v=${apk.sha256Base64Url.slice(0, 12)}` : "";
  const installButton = apk
    ? `<a class="button" href="${apkHref}">最新版JARVIS Workerを更新・インストール</a>`
    : "<p class=\"note bad\">最新版Worker APKを準備できていません。管理者に確認してください。</p>";
  return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>JARVISに登録</title>
<style>body{font-family:system-ui,sans-serif;background:#f6f7f8;color:#111;margin:0;padding:28px}.card{max-width:560px;margin:10vh auto;background:white;border-radius:20px;padding:28px;box-shadow:0 10px 40px #00000012}h1{font-size:26px;margin:0 0 12px}p{line-height:1.65}.button,.secondary{display:block;text-align:center;text-decoration:none;border-radius:12px;padding:16px;margin-top:16px;font-weight:700}.button{background:#111;color:white}.secondary{background:#e9ecef;color:#111}.note{font-size:14px;color:#666}.bad{color:#a40000}.step{font-weight:700;margin-top:20px}</style></head>
<body><main class="card"><h1>JARVIS端末登録</h1><p>古いWorkerを先に起動しないよう、必ず最新版へ更新してから登録します。</p><p class="step">1. 最新版Workerへ更新</p>${installButton}<p class="note">既にWorkerが入っている場合は、アンインストールせず「更新」を選んでください。APKは内容ごとに異なるURLになるため、古いダウンロードの再利用を防ぎます。</p><p class="step">2. 更新完了後に登録</p><a id="open" class="secondary" href="${deepLink}">更新後にJARVISで登録する</a><p class="note">Mac/PCではJARVISアプリを自動起動しません。このページをAndroid端末で開いて操作してください。</p></main></body></html>`;
}
function expiredEnrollmentPage(): string {
  return "<!doctype html><html lang=\"ja\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>リンク期限切れ</title></head><body style=\"font-family:system-ui,sans-serif;padding:32px\"><h1>リンク期限切れ</h1><p>このJARVIS登録リンクは無効または期限切れです。管理者から新しい登録リンクを受け取ってください。</p></body></html>";
}
function pairingWindowUnavailablePage(reason: string): string {
  const detail = reason === "expired" ? "登録受付時間が終了しました。" : reason === "exhausted" ? "この登録受付枠は上限に達しました。" : "現在、端末登録の受付は停止しています。";
  return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>登録受付停止中</title></head><body style="font-family:system-ui,sans-serif;padding:32px"><h1>登録受付停止中</h1><p>${detail}</p><p>JARVISのオーナー画面から登録ウィンドウを開いてください。</p></body></html>`;
}
function fullProvisioningPayload(brokerUrl: string, token: string, apk: WorkerApkInfo): Record<string, unknown> {
  return {
    "android.app.extra.PROVISIONING_DEVICE_ADMIN_COMPONENT_NAME": "ai.jarvis.worker/.JarvisDeviceAdminReceiver",
    "android.app.extra.PROVISIONING_DEVICE_ADMIN_PACKAGE_DOWNLOAD_LOCATION": apk.url,
    "android.app.extra.PROVISIONING_DEVICE_ADMIN_PACKAGE_CHECKSUM": apk.sha256Base64Url,
    "android.app.extra.PROVISIONING_ADMIN_EXTRAS_BUNDLE": { jarvis_broker: brokerUrl, jarvis_token: token },
  };
}
function provisioningQrPngBase64(payload: Record<string, unknown>): string | undefined {
  try {
    const png = execFileSync(qrencodePath, ["-o", "-", "-t", "PNG", "-m", "2", JSON.stringify(payload)], { encoding: "buffer", timeout: 10_000, maxBuffer: 4 * 1024 * 1024 });
    return Buffer.isBuffer(png) && png.length ? png.toString("base64") : undefined;
  } catch { return undefined; }
}
async function readBody(request: IncomingMessage, limit = 1_000_000): Promise<Buffer> {
  const chunks: Buffer[] = []; let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk); size += buffer.length;
    if (size > limit) throw new Error("request body too large"); chunks.push(buffer);
  }
  return Buffer.concat(chunks);
}
function parseJson(body: Buffer): Record<string, unknown> {
  if (body.length === 0) return {};
  const value = JSON.parse(body.toString("utf8")) as unknown;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("JSON object required");
  return value as Record<string, unknown>;
}
function safeEqualText(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8"); const right = Buffer.from(b, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}
function requireOwner(request: IncomingMessage): boolean {
  const auth = request.headers.authorization || "";
  return auth.startsWith("Bearer ") && safeEqualText(auth.slice(7), ownerToken);
}
function bodySha256(body: Buffer): string { return createHash("sha256").update(body).digest("hex"); }
function signedWorkerRequest(request: IncomingMessage, path: string, body: Buffer): JarvisSignedWorkerRequest | undefined {
  const nodeId = request.headers["x-jarvis-node-id"];
  const timestamp = request.headers["x-jarvis-timestamp"];
  const nonce = request.headers["x-jarvis-nonce"];
  const declaredBodySha = request.headers["x-jarvis-body-sha256"];
  const signatureBase64 = request.headers["x-jarvis-signature"];
  if (![nodeId, timestamp, nonce, declaredBodySha, signatureBase64].every((value) => typeof value === "string")) return undefined;
  if (!safeEqualText(declaredBodySha as string, bodySha256(body))) return undefined;
  return { nodeId: nodeId as string, timestamp: timestamp as string, nonce: nonce as string, method: request.method || "POST", path, bodySha256: declaredBodySha as string, signatureBase64: signatureBase64 as string };
}
function authenticateWorker(request: IncomingMessage, path: string, body: Buffer): JarvisWorkerIdentity | undefined {
  const signed = signedWorkerRequest(request, path, body); if (!signed) return undefined;
  const identity = store.getWorkerIdentity(signed.nodeId); if (!identity) return undefined;
  const checked = verifyWorkerRequest({ identity, request: signed, seenNonce: (nodeId, nonce) => nonces.has(nodeId, nonce) });
  if (!checked.ok) return undefined; nonces.record(signed.nodeId, signed.nonce); return identity;
}
function persist(immediate = true): void {
  const now = Date.now(); if (!immediate && now - lastHeartbeatPersist < 5_000) return;
  store.save(plane.snapshot()); lastHeartbeatPersist = now;
}
function asNumber(value: unknown, fallback: number): number { return typeof value === "number" && Number.isFinite(value) ? value : fallback; }
function validatedNode(value: unknown): JarvisNode {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("node object required");
  const node = value as JarvisNode;
  if (node.pcAuthority !== undefined) throw new Error("Android cannot self-assign PC authority");
  if (!node.id || node.kind !== "android" || !Array.isArray(node.capabilities)) throw new Error("invalid Android node descriptor");
  if (node.policy?.allowPaidServices !== false) throw new Error("worker must disable paid services");
  const rawContract = (value as Record<string, unknown>).nodeContract;
  const nodeContract = rawContract === undefined ? undefined : sanitizeJarvisAndroidNodeContract(rawContract, new Date());
  if (rawContract !== undefined && !nodeContract) throw new Error("invalid Android distributed node contract");
  return { ...node, nodeContract };
}
function assignFleetNumber(node: JarvisNode): JarvisNode {
  const existing = plane.fleet.get(node.id);
  const used = new Set(plane.fleet.list().map((item) => item.fleetNumber).filter((value): value is number => typeof value === "number"));
  const fleetNumber = existing?.fleetNumber ?? Array.from({ length: 100 }, (_, index) => index + 1).find((value) => !used.has(value));
  if (!fleetNumber) throw new Error("JARVIS fleet has no free device number");
  const plainLabel = node.label.replace(/^Android\s+\d{3}\s+·\s+/, "");
  return { ...node, fleetNumber, label: `Android ${String(fleetNumber).padStart(3, "0")} · ${plainLabel}` };
}

const androidTaskCapabilities: Record<string, JarvisCapability> = {
  "open-url": "open-url", "open-app": "open-app", "launch-settings": "launch-settings", "wake-device": "wake-device",
  "device-status": "device-status", "show-notification": "show-notification", "lock-device": "lock-device", reboot: "reboot", "ui-sequence": "ui-automation",
};

function savedDeviceStatusMessage(task: JarvisTask, now: Date): string | undefined {
  if (task.status === "completed") return "このAndroid端末の状態確認は完了しています。";
  const deadline = jarvisDispatchDeadline(task);
  if (deadline !== undefined && ["queued", "leased", "waiting-connectivity", "cancelled"].includes(task.status)
      && !(deadline > now.getTime())) {
    return "前回の端末確認は応答待ちの期限を過ぎました。必要ならもう一度お試しください。";
  }
  if (task.status === "failed" || task.status === "cancelled") return "前回の端末確認は完了しませんでした。端末の接続を確認してください。";
  if (task.status === "waiting-human") return "端末確認は利用者の確認待ちです。";
  if (task.status === "waiting-connectivity") return "端末確認は接続待ちです。";
}
function validatedAndroidTask(type: string, payload: Record<string, unknown>): Record<string, unknown> {
  if (!(type in androidTaskCapabilities)) throw new Error(`unsupported Android task type: ${type}`);
  if (type === "open-url") {
    if (typeof payload.url !== "string" || !payload.url.startsWith("https://")) throw new Error("open-url requires HTTPS");
    return { url: payload.url, allowJavaScript: payload.allowJavaScript === true };
  }
  if (type === "open-app") {
    if (typeof payload.packageName !== "string" || !payload.packageName.trim()) throw new Error("open-app requires packageName");
    return { packageName: payload.packageName.trim() };
  }
  if (type === "launch-settings") {
    const screen = typeof payload.screen === "string" ? payload.screen : "settings";
    if (!["settings", "accessibility", "wifi", "bluetooth", "app"].includes(screen)) throw new Error("unsupported settings screen");
    return { screen };
  }
  if (type === "show-notification") return { title: typeof payload.title === "string" ? payload.title.slice(0, 100) : "JARVIS", message: typeof payload.message === "string" ? payload.message.slice(0, 500) : "JARVISからの通知", id: asNumber(payload.id, 4100) };
  if (type === "ui-sequence") {
    if (!Array.isArray(payload.steps) || payload.steps.length < 1 || payload.steps.length > 50) throw new Error("ui-sequence requires 1..50 steps");
    return { steps: payload.steps };
  }
  return {};
}

async function handler(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const url = new URL(request.url || "/", "http://localhost");
  const path = url.pathname; const method = request.method || "GET";
  // This bounded route owns its input/error boundary before the generic body reader.
  if (path === "/api/jarvis/admin/state-backups") {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Referrer-Policy", "no-referrer");
    if (!requireOwner(request)) return json(response, 401, { code: "owner_required" });
    if (url.search) return json(response, 400, { code: "invalid_request" });
    if (method === "GET") return json(response, 200, await localStateBackups.list());
    if (method !== "POST") return json(response, 405, { code: "invalid_request" });
    // Bearer authentication above remains mandatory, including for direct Broker clients.
    if (request.headers.origin || request.headers["sec-fetch-site"] === "cross-site") return json(response, 403, { code: "same_origin_required" });
    const mode = request.headers["x-jarvis-operation-mode"];
    if (mode && mode !== "standard") return json(response, 403, { code: "read_only" });
    if (!request.headers["content-type"]?.startsWith("application/json")) return json(response, 400, { code: "invalid_request" });
    try {
      let command;
      try { command = parseLocalStateBackupCommand(parseJson(await readBody(request, 1024))); }
      catch { return json(response, 400, { code: "invalid_request" }); }
      const generation = command.operation === "create" ? await localStateBackups.create() : await localStateBackups.verify(command.generationId);
      return json(response, command.operation === "create" ? 201 : 200, { generation });
    } catch (error) {
      const code = error instanceof LocalStateBackupError ? error.code : "operation_failed";
      const status = code === "generation_not_found" ? 404 : ["private_storage_unsupported", "source_unavailable", "operation_failed"].includes(code) ? 503 : 409;
      return json(response, status, { code });
    }
  }
  const body = method === "GET" || method === "HEAD" ? Buffer.alloc(0) : await readBody(request,
    [PC_OBSERVATION_EXPORT, PC_OBSERVATION_RECEIVE].includes(path) ? PC_OBSERVATION_MAX_BYTES : 1_000_000);

  if (method === "GET" && path === "/health") return json(response, 200, { ok: true, service: "jarvis-broker", stats: plane.snapshot().stats, workerApkReady: Boolean(workerApkInfo()), pairingWindow: pairingWindow.status(), runtimeRevision: process.env.GORIQ_RUNTIME_REVISION?.trim() || null, directGoalBridge: { version: 1, executorReady: existsSync(fileURLToPath(new URL("./jarvis-goal-executor.ts", import.meta.url))), selfDevelopmentRuntime: process.env.GORIQ_SELF_DEVELOPMENT_RUNTIME === "1" } });
  if (method === "POST" && path === "/api/jarvis/enrollment-grant") {
    // Same owner-opened, bounded window as /enroll; never opens itself on worker demand.
    let origin: URL;
    try { origin = new URL(publicBrokerUrl); }
    catch { return json(response, 503, { message: "enrollment host not configured" }); }
    if (origin.protocol !== "https:" || origin.username || origin.password || origin.search || origin.hash || origin.pathname !== "/") {
      return json(response, 503, { message: "HTTPS enrollment origin required" });
    }
    const reservation = pairingWindow.reserveIssue();
    if (!reservation) return json(response, 503, { message: "enrollment window unavailable" });
    const token = plane.createEnrollment({ mode: "quick", ttlMs: reservation.grantTtlMs, maxDevices: 1, group: reservation.group });
    const grant = issueEnrollmentGrant(token.token, token.expiresAt);
    response.setHeader("Referrer-Policy", "no-referrer");
    return json(response, 201, { grant, expiresAt: token.expiresAt });
  }
  if (method === "GET" && path === "/enroll") {
    const current = pairingWindow.status();
    if (!publicBrokerUrl || !current.open) return html(response, 503, pairingWindowUnavailablePage(publicBrokerUrl ? current.reason : "closed"));
    const reservation = pairingWindow.reserveIssue();
    if (!reservation) return html(response, 503, pairingWindowUnavailablePage(pairingWindow.status().reason));
    const token = plane.createEnrollment({ mode: "quick", ttlMs: reservation.grantTtlMs, maxDevices: 1, group: reservation.group });
    const grant = issueEnrollmentGrant(token.token, token.expiresAt);
    return html(response, 200, oneTapEnrollmentPage(grant));
  }
  if (method === "GET" && path.startsWith("/enroll/")) {
    const grant = decodeURIComponent(path.slice("/enroll/".length));
    if (!publicBrokerUrl || !grant || !resolveEnrollmentGrant(grant)) return html(response, 410, expiredEnrollmentPage());
    return html(response, 200, oneTapEnrollmentPage(grant));
  }
  if (method === "GET" && path === "/downloads/jarvis-worker.apk") {
    const apk = workerApkInfo(); if (!apk) return json(response, 404, { message: "JARVIS Worker APK is not ready" });
    response.statusCode = 200; response.setHeader("Content-Type", "application/vnd.android.package-archive");
    response.setHeader("Content-Disposition", "attachment; filename=jarvis-worker.apk"); response.setHeader("Content-Length", String(apk.bytes.length));
    response.setHeader("Cache-Control", "no-store"); response.end(apk.bytes); return;
  }

  if (path.startsWith("/api/jarvis/admin/")) {
    if (!requireOwner(request)) return json(response, 401, { message: "owner authorization required" });

    if (path === "/api/jarvis/admin/owner-recovery") {
      response.setHeader("Referrer-Policy", "no-referrer");
      if (method !== "POST" || body.length > 4096) return json(response, 400, { message: "invalid owner recovery request" });
      let recoveryPayload: Record<string, unknown>;
      try { recoveryPayload = parseJson(body); }
      catch { return json(response, 400, { message: "invalid owner recovery request" }); }
      try {
        if (recoveryPayload.action === "issue" && typeof recoveryPayload.issuerDeviceId === "string") {
          const code = generateOwnerRecoveryCode();
          const issued = trustedDevices.issueRecovery({ issuerDeviceId: recoveryPayload.issuerDeviceId, code });
          return json(response, 201, { code, expiresAt: issued.expiresAt });
        }
        if (recoveryPayload.action === "cancel" && typeof recoveryPayload.issuerDeviceId === "string") {
          return json(response, 200, trustedDevices.cancelRecovery(recoveryPayload.issuerDeviceId));
        }
        if (recoveryPayload.action === "redeem" && typeof recoveryPayload.code === "string" && typeof recoveryPayload.deviceId === "string" &&
          typeof recoveryPayload.label === "string" && typeof recoveryPayload.publicKeyThumbprint === "string" && typeof recoveryPayload.sourceBucket === "string") {
          const device = trustedDevices.redeemRecovery({
            code: recoveryPayload.code, deviceId: recoveryPayload.deviceId, label: recoveryPayload.label,
            publicKeyThumbprint: recoveryPayload.publicKeyThumbprint, sourceBucket: recoveryPayload.sourceBucket,
          });
          return json(response, 200, { device });
        }
        return json(response, 400, { message: "invalid owner recovery request" });
      } catch (error) {
        return json(response, error instanceof OwnerRecoveryRejectedError ? 409 : 503, { message: "owner recovery rejected" });
      }
    }

    const payload = parseJson(body);
    if (path === "/api/jarvis/admin/pc-enrollment/challenge" || path === "/api/jarvis/admin/pc-enrollment/prove") {
      if (method !== "POST" || body.length > 4096) return json(response, 400, { message: "bounded PC enrollment request required" });
      try {
        const service = approvedPcEnrollment();
        if (path.endsWith("/challenge")) {
          if (typeof payload.nodeId === "string" && (plane.fleet.get(payload.nodeId) || store.getWorkerIdentity(payload.nodeId))) {
            return json(response, 409, { message: "Existing identity must reconnect, not re-enroll" });
          }
          return json(response, 201, service.offer(payload));
        }
        if (Object.keys(payload).some(k => !["challengeId", "signatureBase64"].includes(k)) ||
          typeof payload.challengeId !== "string" || typeof payload.signatureBase64 !== "string") throw new Error("Invalid proof");
        const candidate = service.prove(payload.challengeId, payload.signatureBase64);
        if (plane.fleet.get(candidate.node.id) || store.getWorkerIdentity(candidate.node.id)) throw new Error("Existing identity");
        const before = plane.snapshot(), expected = store.load();
        try {
          const token = plane.createEnrollment({ mode: "full", ttlMs: 30_000, maxDevices: 1 });
          const node = plane.enroll(token.token, candidate.node);
          store.saveNewEnrollment(expected, plane.snapshot(), candidate.identity);
          return json(response, 201, { node });
        } catch (error) { plane.restore(before); throw error; }
      } catch { return json(response, 409, { message: "PC enrollment approval, identity or proof rejected" }); }
    }
    if (path === "/api/jarvis/admin/google-owner") {
      try {
        if (method !== "POST" || body.length > 4096) return json(response, 400, { message: "invalid google owner state request" });
        if (payload.action === "issueContext") return json(response, 200, googleOwnerState.issueContext({
          deviceId: String(payload.deviceId ?? ""), publicKeyThumbprint: String(payload.publicKeyThumbprint ?? ""),
          state: String(payload.state ?? ""), nonce: String(payload.nonce ?? ""), pkceChallenge: String(payload.pkceChallenge ?? ""),
        }));
        if (payload.action === "consumeContext") return json(response, 200, googleOwnerState.consumeContext({
          contextId: String(payload.contextId ?? ""), deviceId: String(payload.deviceId ?? ""), publicKeyThumbprint: String(payload.publicKeyThumbprint ?? ""),
          state: String(payload.state ?? ""), nonce: String(payload.nonce ?? ""),
        }));
        if (payload.action === "bindIdentity") return json(response, 200, googleOwnerState.bindIdentity({
          sub: String(payload.sub ?? ""), email: typeof payload.email === "string" ? payload.email : undefined,
          emailVerified: payload.emailVerified === true, bootstrapEmail: String(payload.bootstrapEmail ?? ""),
        }));
        if (payload.action === "identity") {
          const identity = googleOwnerState.identity();
          return json(response, 200, identity ? { bound: true, sub: identity.sub, boundAt: identity.boundAt } : { bound: false });
        }
        return json(response, 400, { message: "invalid google owner state request" });
      } catch { return json(response, 409, { message: "google owner state rejected" }); }
    }
    if (path === "/api/jarvis/admin/trusted-devices") {
      try {
        if (method === "GET" && url.searchParams.has("deviceId")) return json(response, 200, { revoked: trustedDevices.isRevoked(url.searchParams.get("deviceId") || "") });
        if (method === "GET") return json(response, 200, { devices: trustedDevices.list() });
        if (method === "POST" && body.length <= 1024 && payload.action === "register" && typeof payload.deviceId === "string" && typeof payload.label === "string") return json(response, 200, { device: trustedDevices.register(payload.deviceId, payload.label) });
        if (method === "POST" && body.length <= 1024 && payload.action === "revoke" && typeof payload.deviceId === "string") return json(response, 200, { device: trustedDevices.revoke(payload.deviceId) });
        return json(response, 400, { message: "invalid trusted device request" });
      } catch { return json(response, 503, { message: "trusted device registry unavailable" }); }
    }
    if (path === "/api/jarvis/admin/voice") {
      if (method === "GET") {
        try { return json(response, 200, await discoverLocalTts()); }
        catch (error) { return json(response, 503, { available: false, message: error instanceof Error ? error.message : "local TTS unavailable" }); }
      }
      if (method === "POST") {
        if (body.length > 8192) return json(response, 413, { message: "local TTS request too large" });
        try {
          const result = await synthesizeLocalTts({
            text: typeof payload.text === "string" ? payload.text : "",
            voiceId: typeof payload.voiceId === "string" ? payload.voiceId : undefined,
            rate: typeof payload.rate === "number" ? payload.rate : undefined,
            pitch: typeof payload.pitch === "number" ? payload.pitch : undefined,
            volume: typeof payload.volume === "number" ? payload.volume : undefined,
          });
          return json(response, 200, result);
        } catch (error) {
          return json(response, 503, { message: error instanceof Error ? error.message : "local TTS unavailable" });
        }
      }
      return json(response, 405, { message: "Method not allowed" });
    }
    if (method === "GET" && path === "/api/jarvis/admin/state") return json(response, 200, plane.snapshot());
    if (method === "GET" && path === "/api/jarvis/admin/requirements") return json(response, 200, requirementWorkflow(ownerRequirements.list(),loadCanonicalBundle(fileURLToPath(new URL("../",import.meta.url))),fileURLToPath(new URL("../",import.meta.url)),!!process.env.GITHUB_TOKEN));
    if (method === "POST" && path === "/api/jarvis/admin/requirements/publish") {
      if (body.byteLength > 32768 || typeof payload.decisionId !== "string" || Object.keys(payload).some(k => !["decisionId","review"].includes(k))) return json(response,400,{message:"invalid specification publication input"});
      try { return json(response,200,await specificationPublisher.publish(payload.decisionId,payload.review)); }
      catch(error) { const message=error instanceof Error?error.message:"specification_publication_failed"; return json(response,message==="github_write_unavailable"?503:409,{message}); }
    }
    if(method==="POST"&&path==="/api/jarvis/admin/requirements/preview"){
      if(body.byteLength>32768||Object.keys(payload).some(k=>!["decisionId","choice"].includes(k)))return json(response,400,{message:"invalid preview input"});
      try{
       const record=ownerRequirements.list().find(r=>r.id===payload.decisionId);
       if(!record)return json(response,404,{message:"owner requirement not found"});
       const root=fileURLToPath(new URL("../",import.meta.url));
       const {bundle:_bundle,files,...preview}=prepareOwnerPreview(record,loadCanonicalBundle(root),payload.choice,root,ownerRequirements.list());
       void _bundle;return json(response,200,{...preview,files:files.map(f=>({path:f.path,baseSha256:f.baseSha256,bytes:Buffer.byteLength(f.content)}))});
      }catch(e){return json(response,409,{message:e instanceof Error?e.message:"preview_failed"});}
    }
    if (method === "POST" && path === "/api/jarvis/admin/requirements/proposal") {
      try {
        const record = ownerRequirements.list().find(r => r.id === payload.decisionId);
        if (!record) return json(response, 404, { message: "owner requirement not found" });
        const root = fileURLToPath(new URL("../", import.meta.url));
        const proposal = prepareSpecificationProposal(record, loadCanonicalBundle(root), payload.review, root, ownerRequirements.list());
        const { bundle: _bundle, ...artifact } = proposal;
        void _bundle;
        return json(response, 200, artifact);
      } catch (error) { return json(response, 409, { message: error instanceof Error ? error.message : "specification proposal failed" }); }
    }
    if (path === "/api/jarvis/admin/cognitive/goal/proposal" && method === "POST") {
      if (body.length > 1024) return json(response, 413, { message: "Goal proposal input too large" });
      try { return json(response, 200, await (await getCognitive()).proposeGoalCriteria(payload)); }
      catch { return json(response, 409, { message: "候補を作れませんでした。Goal・既存作業・ローカルAIを確認してください。完了条件は手入力できます。" }); }
    }
    if (path === "/api/jarvis/admin/cognitive/goal" && method === "POST") {
      if (body.length > 32_000) return json(response, 413, { message: "Goal refinement input too large" });
      try { return json(response, 200, await (await getCognitive()).refineGoal(payload)); }
      catch { return json(response, 409, { message: "このGoalは既に変更または実行されています。条件と履歴を保持して再確認してください。" }); }
    }
    if (path === "/api/jarvis/admin/cognitive/materials") {
      try {
        if (method === "POST") {
          if (body.length > MATERIAL_REQUEST_BYTES) return json(response, 413, { message: "Material input too large" });
          return json(response, 200, await (await getCognitive()).prepareMaterials(payload));
        }
        if (method === "GET") {
          const params = new URL(request.url!, "http://localhost").searchParams;
          if ([...params.keys()].some(k => !["goalId", "outputId"].includes(k)) || params.getAll("goalId").length !== 1 || params.getAll("outputId").length !== 1) return json(response, 400, { message: "Invalid output request" });
          const output = await (await getCognitive()).output(params.get("goalId")!, params.get("outputId")!);
          return json(response, 200, { contentBase64: output.bytes.toString("base64"), filename: output.filename, contentType: output.contentType });
        }
        return json(response, 405, { message: "Method not allowed" });
      } catch { return json(response, 409, { message: "材料・Goal条件・検証済み成果物を確認してください。既存作業は変更していません。" }); }
    }
    if (path === "/api/jarvis/admin/cognitive/learning" && method === "POST") {
      if (body.length > 2048 || Object.keys(payload).some(k => !["operation", "goalId", "originalId", "replacementId"].includes(k))) return json(response, 400, { message: "Invalid learning request" });
      try {
        if (payload.operation === "import-history" && Object.keys(payload).length === 1) return json(response, 200, await (await getCognitive()).importHistory());
        if (payload.operation === "training-candidate" && Object.keys(payload).length === 1) {
          const candidate = await (await getCognitive()).trainingCandidate();
          return json(response, 200, { digest: candidate.digest, train: candidate.train.length, validation: candidate.validation.length, heldout: candidate.heldout.length, rejected: candidate.rejected.length, training: candidate.training });
        }
        if (payload.operation === "correct" && Object.keys(payload).length === 4 && [payload.goalId,payload.originalId,payload.replacementId].every(v => typeof v === "string")) return json(response, 200, await (await getCognitive()).correct(payload.goalId as string, payload.originalId as string, payload.replacementId as string));
        return json(response, 400, { message: "Invalid learning operation" });
      } catch { return json(response, 409, { message: "学習対象と検証結果を確認してください。未検証の内容は昇格しません。" }); }
    }
    if (path === "/api/jarvis/admin/cognitive") {
      try {
        if (method === "GET") {
          const view = cognitiveStatusView(request.url);
          if (!view) return json(response, 400, { message: "状態の取得条件が不正です" });
          const status = await (await getCognitive()).status(view);
          const wait = status.goalId && localResearchWaitControlAvailable() ? publicResearchWaitView(compass, status.goalId) : null;
          const executionHold = status.goalId ? expiredTrackedRepairHoldForGoalId(status.goalId) : null;
          return json(response, 200, {
            ...status,
            ...(wait ? { publicResearchWait: wait, workInProgress: !wait.paused && !status.blockers.length } : {}),
            ...(executionHold ? { executionHold } : {}),
          });
        }
        if (method === "POST") {
          if (body.length > 512 || Object.keys(payload).some(k => k !== "goalId") || typeof payload.goalId !== "string") return json(response, 400, { message: "Invalid bounded cognitive request" });
          const hold = expiredTrackedRepairHoldForGoalId(payload.goalId);
          if (hold) return json(response, 409, { code: hold.reason, expiresAt: hold.expiresAt, message: "実行承認の期限が切れています。" });
          const outcome = await (await getCognitive()).continue(payload.goalId);
          if (outcome.stopReason === "goal_complete") setImmediate(requestApprovedNextWorkDrain);
          return json(response, 200, outcome);
        }
        return json(response, 405, { message: "Method not allowed" });
      } catch (error) { return json(response, 409, { message: error instanceof Error ? error.message : "Cognitive cycle unavailable" }); }
    }
    if (method === "GET" && path === "/api/jarvis/admin/bridge/events") {
      const params = new URL(request.url!, "http://localhost").searchParams;
      const goalId = params.get("goalId")?.trim() || undefined;
      return json(response, 200, { events: await goalBridgeEvents.pending(goalId) });
    }
    if (method === "POST" && path === "/api/jarvis/admin/bridge/events/ack") {
      if (typeof payload.eventId !== "string" || !payload.eventId) return json(response, 400, { message: "eventId required" });
      await goalBridgeEvents.markDelivered(payload.eventId);
      return json(response, 200, { ok: true });
    }
    if (method === "GET" && path === "/api/jarvis/admin/work-successors") {
      try { return json(response, 200, { successors: approvedNextWork.list() }); }
      catch { return json(response, 409, { message: "承認済み次案件の保存状態を確認してください。" }); }
    }
    if (method === "GET" && path.startsWith("/api/jarvis/admin/work/")) {
      const goalId = decodeURIComponent(path.slice("/api/jarvis/admin/work/".length));
      const run = await workRuns.getByGoal(goalId);
      if (!run) {
        if (!goalDecisions.isOwnerMaterialGoal(goalId)) return json(response, 404, { message: "Work Runがありません", goalId });
        const record = compass.getGoal();
        const status = await (await getCognitive()).status();
        if (status.goalId !== goalId) return json(response, 404, { message: "現在のGoalと一致しません。", goalId });
        if (!record || compass.getGoal()?.updatedAt !== record.updatedAt) {
          return json(response, 409, { message: "現在のGoalを再読み込みしてください。", goalId });
        }
        const paused = compass.getState().status === "PAUSED";
        const hostBlocker = !status.materialIntakeEnabled ? "このホストでは材料の登録を利用できません。" : null;
        const blockers = paused ? ["Goalは一時停止中です。"] : hostBlocker ? [hostBlocker] : status.blockers;
        const nextAction = blockers[0] ?? (status.goalComplete ? "検証済み成果物をプロジェクトで取得できます。"
          : !status.criteria.length ? "プロジェクトで完了条件を登録してください。"
          : !status.materials ? "プロジェクトで材料を登録してください。"
          : status.nextAction ?? "プロジェクトで現在のGoalを続けてください。");
        const materialRun = createQueuedWorkRun(goalId, record.createdAt);
        materialRun.updatedAt = status.updatedAt ?? record.updatedAt;
        materialRun.phase = blockers.length ? "BLOCKED" : status.goalComplete ? "COMPLETED" : status.busy ? "RUNNING" : "QUEUED";
        materialRun.currentWork = nextAction;
        materialRun.blockers = blockers;
        materialRun.nextAction = status.goalComplete && !blockers.length ? null : nextAction;
        return json(response, 200, { run: materialRun, progress: workRunProgress(materialRun), completion: null,
          goalAuthority: { kind: "CURRENT_COMPASS_GOAL", goalId, current: true } });
      }
      // Owner authentication protects both current and historical readback.
      // A persisted WorkRun alone never grants present Goal execution authority.
      const registry = new CompassGoalRegistryAdapter(compass);
      const before = (await registry.listActive())[0];
      const expectedGoalDigest = before?.goalId === goalId
        ? residentDevelopmentGoalDigest(before.goal) : null;
      const completion = (await completionWorkState.getCompletionHistory(goalId)).at(-1) ?? null;
      // Same-host Job snapshots are evidence of persisted records, not a
      // cross-host execution lease or approval to run them.
      let jobs: DevelopmentJob[] = [];
      try {
        if (expectedGoalDigest) jobs = await developmentJobs.getByGoal(goalId);
      } catch {
        return json(response, 503, { code: "LOCAL_JOB_READBACK_UNAVAILABLE", goalId });
      }
      if (jobs.length > 32) {
        return json(response, 409, { code: "LOCAL_JOB_READBACK_EXCEEDS_BOUND", goalId });
      }
      const after = (await registry.listActive())[0];
      const current = expectedGoalDigest !== null && after?.goalId === goalId
        && residentDevelopmentGoalDigest(after.goal) === expectedGoalDigest;
      const executionHold = current && residentGoalScheduling.kind === "compass" && !["COMPLETED", "FAILED", "BLOCKED", "HUMAN_GATE"].includes(run.phase)
        ? expiredTrackedRepairHold(expectedGoalDigest) : null;
      return json(response, 200, {
        run, progress: workRunProgress(run), completion,
        ...(executionHold ? { executionHold } : {}),
        goalAuthority: {
          kind: current ? "CURRENT_COMPASS_GOAL" : "HISTORICAL_WORK_RUN",
          goalId, current,
        },
        jobReadback: {
          kind: !current ? "HISTORICAL_ONLY" : jobs.length ? "LOCAL_PERSISTED_JOBS" : "LOCAL_JOBS_NOT_OBSERVED",
          goalId,
          goalDigest: current ? expectedGoalDigest : null,
          remoteAuthorityVerified: false,
          jobs: current ? jobs.map(job => ({
            jobId: job.jobId,
            phase: job.phase,
            recordSha256: createHash("sha256").update(JSON.stringify(job)).digest("hex"),
            approvalScope: {
              taskScopeId: job.approvalScope.taskScopeId,
              maxRisk: job.approvalScope.maxRisk,
              ...(job.approvalScope.expiresAt ? { expiresAt: job.approvalScope.expiresAt } : {}),
            },
          })) : [],
        },
      });
    }
    if (method === "POST" && (path === "/api/jarvis/admin/work/yesterday" ||
        (path === "/api/jarvis/admin/work" && typeof payload.text === "string" && isYesterdayContinuation(payload.text)))) {
      if (body.length > 64000 || typeof payload.text !== "string" || !isYesterdayContinuation(payload.text) ||
          Object.keys(payload).some(k => !["text", "goalHint", "idempotencyKey", "revision"].includes(k)) ||
          (payload.goalHint !== undefined && (typeof payload.goalHint !== "string" || !/^goal-[a-f0-9]{16}$/.test(payload.goalHint))) ||
          (payload.revision !== undefined && (!payload.goalHint || typeof payload.revision !== "string"))) {
        return json(response, 400, { message: "再開と別の操作は分けてください。", executionScheduled: false });
      }
      try {
        const result = yesterdaySnapshot(payload.goalHint as string | undefined, payload.revision as string | undefined);
        response.setHeader("Cache-Control", "private, no-store");
        return json(response, 200, result);
      } catch {
        return json(response, 409, { message: "作業履歴を照合できません。実行していません。", executionScheduled: false });
      }
    }
    if (method === "POST" && path.startsWith("/api/jarvis/admin/work/")) {
      if (body.length > 8_192) return json(response, 413, { message: 'notification receipt too large' });
      const goalId = decodeURIComponent(path.slice('/api/jarvis/admin/work/'.length));
      if (Object.hasOwn(payload, "action")) {
        const control = parsePublicResearchWaitRequest(payload);
        if (!control || !/^goal-[a-f0-9]{16}$/.test(goalId)) return json(response, 400, { message: "調査の操作内容が不正です。" });
        const conflict = () => json(response, 409, { message: "現在の公開調査の待機状態を確認してください。" });
        if (!localResearchWaitControlAvailable()) return conflict();
        let wait;
        try { wait = await setPublicResearchWaitPaused(compass, compassPath, goalId, control, localResearchWaitControlAvailable); }
        catch (error) {
          if (!(error instanceof ResidentExecutionBusyError)) console.error("[goriq-goal] research_wait_control_failed", error);
          return conflict();
        }
        if (!wait) return conflict();
        if (!wait.paused) {
          try { await resourceWaitScheduler.arm(goalId); }
          catch (error) {
            console.error("[goriq-goal] resource_resume_failed", error);
            return json(response, 503, { message: "一時停止を解除しました。次の取得時刻を確認してください。" });
          }
        }
        return json(response, 200, { publicResearchWait: wait });
      }
      if (!(await workRuns.getByGoal(goalId))) return json(response, 404, { message: 'Work Runがありません' });
      try {
        const completion = await completionWorkState.acknowledgeCompletionNotifications(goalId, payload as unknown as { cycleId: string; notificationIds: string[] });
        return json(response, 200, { completion });
      } catch { return json(response, 409, { message: '通知の表示内容を再取得してください。承認状態は変更していません。' }); }
    }
    const follow = path === "/api/jarvis/admin/work-follow";
    if (method === "POST" && (path === "/api/jarvis/admin/work" || follow)) {
      try {
        if (body.length > 64_000) return json(response, 413, { message: "work input too large" });
        if (follow) {
          if (Object.keys(payload).sort().join() !== "goalHint,idempotencyKey,resumeRevision,text" ||
              typeof payload.text !== "string" || isYesterdayContinuation(payload.text) ||
              typeof payload.goalHint !== "string" || !/^goal-[a-f0-9]{16}$/.test(payload.goalHint) ||
              typeof payload.resumeRevision !== "string" || !/^[a-f0-9]{64}$/.test(payload.resumeRevision) ||
              typeof payload.idempotencyKey !== "string" || !payload.idempotencyKey.trim() ||
              parseDailyDriverDeviceCommand(payload.text).kind !== "not-device") {
            return json(response, 400, { message: "再開中の案件への指示だけを入力してください。" });
          }
          if (await goalDecisions.get(payload.idempotencyKey.trim())) {
            return json(response, 409, { message: "受付済みです。履歴から結果を確認してください。", executionScheduled: false });
          }
        } else if (Object.hasOwn(payload, "resumeRevision")) return json(response, 400, { message: "invalid resume route" });
        if (Object.hasOwn(payload, "refreshResearch") && (payload.refreshResearch !== true || payload.workKind !== "owner-public-research" ||
          typeof payload.afterGoalId !== "string" || !/^goal-[a-f0-9]{16}$/.test(payload.afterGoalId))) {
          return json(response, 400, { accepted: false, message: "NEXT_WORK_INVALID" });
        }
        if (Object.hasOwn(payload, "afterGoalId")) {
          const materialReservation = payload.workKind === "owner-material";
          const researchReservation = payload.workKind === "owner-public-research";
          if (typeof payload.text !== "string" || (!materialReservation && parseDailyDriverDeviceCommand(payload.text).kind !== "not-device")) {
            return json(response, 409, { accepted: false, message: "次案件はGoalとして受け付けます。端末操作は既存の個別Gateを使用してください。" });
          }
          const materialRequest = isArtifactWorkRequest(payload.text);
          if (materialReservation && !materialRequest) {
            return json(response, 400, { accepted: false, message: "ExcelやWordなどにまとめる単発の資料作成を入力してください。" });
          }
          if (materialRequest && !researchReservation && !cognitiveOptions.materialIntake) {
            return json(response, 503, { accepted: false, message: "このホストでは材料の登録を利用できません。" });
          }
          const research = researchReservation && isPublicResearchWorkRequest(payload.text) && residentGoalScheduling.kind === "compass" && !shuttingDown
            ? await admittedPublicResearch(payload.text, payload.refreshResearch === true ? payload.afterGoalId as string : undefined) : null;
          if (researchReservation && !research) return json(response, 409, { accepted: false, message: "NEXT_WORK_PUBLIC_RESEARCH_NOT_ADMITTED" });
          const next = approvedNextWork.accept(payload, research ?? undefined);
          setImmediate(requestApprovedNextWorkDrain);
          return json(response, 202, { accepted: true, action: "QUEUED_SUCCESSOR", successorId: next.id,
            targetGoalId: next.targetGoalId, afterGoalId: next.afterGoalId, executionScheduled: false, status: next.status });
        }
        const text = typeof payload.text === "string" ? payload.text.trim() : "";
        if (!text) return json(response, 400, { message: "仕事の内容を入力してください" });
        const idempotencyKey = typeof payload.idempotencyKey === "string" ? payload.idempotencyKey.trim() : undefined;
        const deviceIntent = parseDailyDriverDeviceCommand(text);
        if (deviceIntent.kind === "protected") {
          return json(response, 409, {
            accepted: false,
            action: "DEVICE_ACTION_PROTECTED",
            message: deviceIntent.message,
            nextAction: "端末の詳細操作または既存Human Gateを使用してください",
          });
        }
        if (deviceIntent.kind === "device") {
          const type = deviceIntent.task.type;
          let cleanPayload: Record<string, unknown>;
          try { cleanPayload = validatedAndroidTask(type, deviceIntent.task.payload); }
          catch (error) { return json(response, 400, { message: error instanceof Error ? error.message : "invalid device task" }); }
          const fingerprint = JSON.stringify({ type, cleanPayload, source: "daily-driver" });
          const taskKey = idempotencyKey || `daily-driver:${createHash("sha256").update(fingerprint).digest("hex")}`;
          const placement = {
            type,
            requiredCapabilities: [androidTaskCapabilities[type]],
            preferredKinds: ["android" as const],
          };
          const statusRequest = type === "device-status";
          const now = new Date();
          const previous = statusRequest ? plane.queue.findByIdempotencyKey(taskKey, Boolean(idempotencyKey)) : undefined;
          if (previous && (previous.type !== type || previous.targetNodeId)) {
            return json(response, 409, { accepted: false, message: "この受付キーは別の依頼に使われています。" });
          }
          const savedMessage = previous && savedDeviceStatusMessage(previous, now);
          if (savedMessage) return json(response, 200, {
            accepted: true, executionScheduled: false, goalId: null,
            action: "DEVICE_STATUS_OBSERVATION", resolution: "STANDALONE_ACTION",
            message: savedMessage, task: previous,
          });
          if (statusRequest && previous?.status !== "running" && previous?.status !== "leased" && !plane.fleet.select(placement, now)) {
            const registered = plane.fleet.list().filter(node => node.kind === "android").length;
            return json(response, 200, {
              accepted: true, executionScheduled: false, goalId: null,
              action: "DEVICE_STATUS_OBSERVATION", resolution: "STANDALONE_ACTION",
              message: `現在応答できるAndroid端末はありません（登録${registered}台）。端末画面で最終接続を確認できます。`,
            });
          }
          const task = previous ?? plane.enqueueTask({
            idempotencyKey: taskKey,
            payload: cleanPayload,
            ...placement,
            ...(statusRequest ? { dispatchBefore: new Date(now.getTime() + ANDROID_STATUS_WINDOW_MS).toISOString() } : {}),
            priority: "normal",
            requiresOnline: true,
            maxAttempts: 3,
          }, now);
          if (!previous) persist();
          return json(response, 202, {
            accepted: true,
            executionScheduled: true,
            goalId: null,
            action: "DEVICE_ACTION",
            resolution: "STANDALONE_ACTION",
            nextAction: statusRequest ? "Android端末の状態確認を受け付けました。" : "端末タスクを実行中",
            task,
          });
        }
        const requestedGoalHint = typeof payload.goalHint === "string" ? payload.goalHint.trim() : undefined;
        const requestedGoalContract = payload.goalContract && typeof payload.goalContract === "object" && !Array.isArray(payload.goalContract)
          ? payload.goalContract as { successCriteria?: unknown; constraints?: unknown }
          : undefined;
        const goalContract = requestedGoalContract
          ? {
              successCriteria: Array.isArray(requestedGoalContract.successCriteria) ? requestedGoalContract.successCriteria as string[] : [],
              constraints: Array.isArray(requestedGoalContract.constraints) ? requestedGoalContract.constraints as string[] : [],
            }
          : undefined;
        const activeGoal = (await new CompassGoalRegistryAdapter(compass).listActive())[0];
        if(payload.requirementReferenceId!==undefined&&typeof payload.requirementReferenceId!=="string")return json(response,400,{message:"invalid requirement reference"});
        const prepared = payload.requirement!==undefined ? ownerRequirements.prepare(text,idempotencyKey,payload.requirement) : ownerRequirements.prepareConversation(text,idempotencyKey,{goalId:activeGoal?.goalId??null,referenceId:payload.requirementReferenceId as string|undefined});
        if(prepared.resolution?.needsClarification)return json(response,202,{accepted:false,requirement:null,conversation:prepared.resolution,goalId:activeGoal?.goalId??null,action:"CLARIFY_REQUIREMENT",nextAction:prepared.resolution.message});
        const artifactRequest = !prepared.input && isArtifactWorkRequest(text);
        const researchRequest = !prepared.input && (artifactRequest || isPublicResearchWorkRequest(text));
        if (follow && (prepared.input || artifactRequest || researchRequest || requestedGoalHint !== activeGoal?.goalId)) {
          return json(response, 409, { message: "別の依頼や仕様変更は通常の入力から行ってください。", executionScheduled: false });
        }
        let research = researchRequest ? await admittedPublicResearch(text) : null;
        if (research && (payload.goalContract !== undefined || residentGoalScheduling.kind !== "compass"
          || shuttingDown || compass.getState().status === "PAUSED")) {
          return json(response, 409, { accepted: false, message: "登録済みの調査条件と現在の実行状態を確認してください。" });
        }
        if (research && cognitiveOptions.publicResearch) {
          const replay = idempotencyKey ? await goalDecisions.get(idempotencyKey) : null;
          const existing = replay?.resolution.goal ?? activeGoal;
          if (existing && existing.goalId !== research.goalId && existing.goal.description === research.goal.description) {
            const pinned = goalDecisions.getOwnerPublicResearchDigest(existing.goalId);
            const { manifestPath, dataRoot } = cognitiveOptions.publicResearch;
            const { loadCognitivePublicResearchOutcomes } = await import("../src/gai/cognitive-public-research-outcomes.ts");
            const edition = await loadCognitivePublicResearchOutcomes(manifestPath, dataRoot, existing.goalId, existing.goal, cognitiveOptions.publicResearch);
            if (edition.contractDigest !== pinned) throw new OwnerMaterialGoalConflict(existing.goalId);
            research = { goal: { ...existing.goal, description: research.goal.description }, goalId: existing.goalId, contractDigest: pinned };
          }
        }
        if (artifactRequest && !research && !cognitiveOptions.materialIntake) {
          return json(response, 503, { message: "このホストでは材料の登録を利用できません。" });
        }
        if (prepared.input && activeGoal && goalDecisions.isOwnerMaterialGoal(activeGoal.goalId)) {
          throw new OwnerMaterialGoalConflict(activeGoal.goalId);
        }
        const rows = JSON.parse(readFileSync(new URL("../docs/jarvis-requirements.json", import.meta.url), "utf8")).requirements;
        if (prepared.input) matchRequirementCandidates(prepared.input, rows);
        // Write the receipt before creating/changing Goal state. An interrupted bind
        // leaves a visible unassigned sync gate instead of an untracked accepted Goal.
        let requirement = ownerRequirements.capture(prepared, activeGoal?.goalId ?? null, rows);
        const decision = await goalController.handle({
          source: "jarvis",
          text: research?.goal.description ?? text,
          idempotencyKey: prepared.input ? prepared.keyDigest : idempotencyKey,
          goalHint: requestedGoalHint || (artifactRequest || research ? undefined : activeGoal?.goalId),
          goalContract: research?.goal ?? goalContract,
          ...(follow ? { sourceContext: { resumeRevision: payload.resumeRevision } } : {}),
          ...(research ? { sourceContext: { ownerPublicResearchContractDigest: research.contractDigest } }
            : artifactRequest ? { sourceContext: { ownerMaterialIntake: true } } : {}),
        });
        if (follow && (decision.goalId !== requestedGoalHint || decision.resolution.intake.sourceContext.resumeRevision !== payload.resumeRevision)) {
          return json(response, 409, { message: "履歴を再取得してください。", executionScheduled: false });
        }
        const materialGoal = !!decision.goalId && goalDecisions.isOwnerMaterialGoal(decision.goalId);
        if (decision.goalId && ((artifactRequest && !research && !materialGoal) || (materialGoal && prepared.input))) {
          throw new OwnerMaterialGoalConflict(decision.goalId);
        }
        if (requirement) requirement = ownerRequirements.bindGoal(requirement.id, decision.goalId ?? activeGoal?.goalId ?? null);
        const existingRun = decision.goalId ? await workRuns.getByGoal(decision.goalId) : null;
        if (research && (decision.goalId !== research.goalId || !existingRun
          || goalDecisions.getOwnerPublicResearchDigest(research.goalId) !== research.contractDigest)) {
          throw Error("公開調査の受付記録を確認してください。");
        }
        if (decision.goalId && !existingRun && !materialGoal) await workRuns.put(createQueuedWorkRun(decision.goalId));
        const terminal = existingRun && ["COMPLETED", "BLOCKED", "FAILED", "HUMAN_GATE"].includes(existingRun.phase);
        const executionScheduled = !materialGoal && !terminal && scheduleGoalExecution(decision, [{ source: "owner-work-intake", text,
          intent: decision.resolution.intent, intakeId: decision.resolution.intake.id }]);
        return json(response, 202, {
          accepted: true,
          executionScheduled,
          requirement,
          conversation: prepared.resolution ?? null,
          goalId: decision.goalId ?? null,
          action: decision.action,
          resolution: decision.resolution.kind,
          nextAction: decision.nextAction ?? (materialGoal ? "プロジェクトで完了条件と材料を登録してください。" : null),
          remainingCriteria: decision.remainingCriteria ?? [],
        });
      } catch (error) {
        if (error instanceof OwnerMaterialGoalConflict) return json(response, 409, {
          accepted: false, executionScheduled: false, goalId: error.goalId, action: "CLARIFY_GOAL", message: error.message,
        });
        return json(response, 409, { message: error instanceof Error ? error.message : "Goal受付に失敗しました" });
      }
    }
    if (method === "POST" && path === "/api/jarvis/admin/development-intake") {
      if (body.length > 64_000) return json(response, 413, { message: "development intake too large" });
      const deviceId = typeof payload.deviceId === "string" ? payload.deviceId.trim() : "";
      if (!deviceId || !store.getWorkerIdentity(deviceId)) return json(response, 403, { message: "trusted device identity required" });
      try {
        const record = await deviceDevelopmentIntake.receive({
          deviceId,
          platform: payload.platform as "ios" | "windows" | "macos",
          ownerCommandId: typeof payload.ownerCommandId === "string" ? payload.ownerCommandId : "",
          text: typeof payload.text === "string" ? payload.text : "",
          connectivity: payload.connectivity as "online" | "degraded" | "offline" | "recovering",
          goalSnapshotDigest: typeof payload.goalSnapshotDigest === "string" ? payload.goalSnapshotDigest : "",
          causalParentId: typeof payload.causalParentId === "string" ? payload.causalParentId : undefined,
        });
        return json(response, record.status === "SUBMITTED" ? 202 : 201, { accepted: true, record });
      } catch (error) {
        return json(response, 409, { message: error instanceof Error ? error.message : "development intake failed" });
      }
    }
    if (path === "/api/jarvis/admin/enrollment-pending") {
      if (method === "GET") return json(response, 200, { pending: pendingEnrollment.list() });
      if (method === "POST") {
        if (!Array.isArray(payload.ids) || !payload.ids.every(id => typeof id === "string")) return json(response, 400, { message: "登録する端末を選択してください" });
        try {
          const candidates = pendingEnrollment.selected(payload.ids as string[]);
          if (plane.fleet.list().length + candidates.length > 100) throw new Error("Fleet capacity reached");
          if (candidates.some(item => plane.fleet.get(item.node.id) || store.getWorkerIdentity(item.node.id))) throw new Error("Existing identity cannot be overwritten");
          const enrolled: string[] = [];
          for (const candidate of candidates) {
            const token = plane.createEnrollment({ mode: "quick", ttlMs: 30 * 60_000, maxDevices: 1 }).token;
            const node = plane.enroll(token, assignFleetNumber(candidate.node));
            store.saveWorkerIdentity(candidate.identity); persist();
            pendingEnrollment.complete(node.id); enrolled.push(node.id);
          }
          return json(response, 201, { enrolled, pending: pendingEnrollment.list() });
        } catch (error) { return json(response, 409, { message: error instanceof Error ? error.message : "登録できません" }); }
      }
    }
    if (method === "POST" && path === "/api/jarvis/admin/remote/wake") {
      const node = typeof payload.nodeId === "string" ? plane.fleet.get(payload.nodeId) : undefined;
      if (!node || !remoteDeviceInventory([node], [])[0].remoteAssistCapability || !node.capabilities.includes("wake-device")) return json(response, 409, { message: "画面起動に対応した接続済み端末ではありません" });
      const current = plane.queue.list().find(task => task.type === "wake-device" && task.targetNodeId === node.id && task.dispatchBefore && ["queued", "leased", "running"].includes(task.status) && Date.parse(task.dispatchBefore) > Date.now());
      if (current) return json(response, 200, { task: current });
      if (plane.queue.assignedTo(node.id).length || remoteMailbox.pending(node.id)) return json(response, 409, { message: "端末は別の操作を実行中です" });
      const task = plane.enqueueTask({ type: "wake-device", payload: {}, targetNodeId: node.id, requiredCapabilities: ["wake-device"], preferredKinds: ["android"], requiresOnline: true, priority: "high", maxAttempts: 1, idempotencyKey: `remote-wake:${node.id}:${Date.now()}`, dispatchBefore: new Date(Date.now() + 15_000).toISOString() });
      persist(); return json(response, 201, { task });
    }
    if (method === "POST" && path === "/api/jarvis/admin/remote/end") {
      if (typeof payload.sessionId !== "string") return json(response, 400, { message: "sessionId required" });
      remoteMailbox.endSession(payload.sessionId);
      return json(response, 200, { ok: true });
    }
    if (method === "POST" && path === "/api/jarvis/admin/remote/command") {
      const node = typeof payload.nodeId === "string" ? plane.fleet.get(payload.nodeId) : undefined;
      if (!node || !remoteDeviceInventory([node], [])[0].remoteAssistCapability || plane.queue.assignedTo(node.id).length) return json(response, 409, { message: "Worker未接続・権限不足・作業中です" });
      if (typeof payload.sessionId !== "string" || typeof payload.expiresAt !== "number" || !Number.isFinite(payload.expiresAt) || !payload.input || typeof payload.input !== "object" || Array.isArray(payload.input)) return json(response, 400, { message: "Remote session binding required" });
      const abort = new AbortController();
      const close = () => abort.abort();
      response.on("close", close);
      try {
        const result = await remoteMailbox.request(node.id, payload.sessionId, payload.input as Record<string, unknown>, payload.expiresAt, abort.signal);
        if (result.ok !== true && (payload.input as Record<string, unknown>).action === "screenshot") {
          return json(response, 503, { ...result, code: "REMOTE_CAPTURE_UNAVAILABLE", message: "画面を取得できませんでした。接続を保持して間隔を空けて再確認します" });
        }
        return json(response, result.ok === true ? 200 : 409, result);
      } catch { return json(response, 409, { message: "端末の操作結果を確認できません。画面を再確認してください。操作は再送していません" }); }
      finally { response.off("close", close); }
    }
    if (method === "GET" && path === "/api/jarvis/admin/replacement/ready") {
      return json(response, 200, { candidates: replacementTransport.listReady(), pendingCount: replacementTransport.pendingSize() });
    }
    if (method === "POST" && path === "/api/jarvis/admin/replacement/challenge") {
      const nodeId = typeof payload.nodeId === "string" ? payload.nodeId : "";
      const publicKeyPem = typeof payload.publicKeyPem === "string" ? payload.publicKeyPem : "";
      const algorithm = payload.algorithm === "ed25519" ? "ed25519" : payload.algorithm === "ecdsa-p256-sha256" ? "ecdsa-p256-sha256" : undefined;
      if (!nodeId || !publicKeyPem || !algorithm) return json(response, 400, { message: "nodeId, publicKeyPem and supported algorithm are required" });
      try {
        const challenge = replacementTransport.createChallenge({ nodeId, publicKeyPem, algorithm, ttlMs: asNumber(payload.ttlMs, 10 * 60_000) });
        return json(response, 201, { challenge });
      } catch (error) {
        return json(response, 400, { message: error instanceof Error ? error.message : "invalid replacement candidate" });
      }
    }
    if (method === "POST" && path === "/api/jarvis/admin/replacement/discard") {
      if (typeof payload.candidateId !== "string" || !payload.candidateId) return json(response, 400, { message: "candidateId required" });
      return json(response, 200, { discarded: replacementTransport.discard(payload.candidateId) });
    }
    if (path === "/api/jarvis/admin/invitation") {
      if (method === "GET") return json(response, 200, { invitation: invitations.status() });
      if (method === "POST" && payload.action === "revoke") return json(response, 200, { invitation: invitations.revoke() });
      if (method === "POST" && payload.action === "create") {
        try {
          // Validate installation before creating a credential; never return an unusable link.
          invitationUrl(publicBrokerUrl, "ji_" + "a".repeat(43));
          const { secret, ...invitation } = invitations.create(asNumber(payload.maxDevices, 100));
          return json(response, 201, { invitation, url: invitationUrl(publicBrokerUrl, secret) });
        } catch { return json(response, 409, { message: "招待リンクを作成できません。既存リンクの状態と拠点設定を確認してください。" }); }
      }
      return json(response, 400, { message: "Invitation action must be create or revoke" });
    }
    if (method === "GET" && path === "/api/jarvis/admin/enrollment-window") {
      return json(response, 200, { window: pairingWindow.status(), fixedUrl: fixedEnrollmentUrl });
    }
    if (method === "POST" && path === "/api/jarvis/admin/enrollment-window") {
      const action = payload.action === "close" ? "close" : payload.action === "open" ? "open" : "";
      if (!action) return json(response, 400, { message: "pairing window action must be open or close" });
      try {
        const window = action === "close"
          ? pairingWindow.close()
          : pairingWindow.open({ ttlMs: asNumber(payload.ttlMs, 10 * 60_000), maxIssues: asNumber(payload.maxIssues, 100), group: typeof payload.group === "string" ? payload.group : undefined });
        return json(response, 200, { window, fixedUrl: fixedEnrollmentUrl });
      } catch (error) {
        return json(response, 400, { message: error instanceof Error ? error.message : "invalid pairing window request" });
      }
    }
    if (method === "POST" && path === "/api/jarvis/admin/enrollment") {
      const mode = payload.mode === "full" || payload.mode === "fleet" ? payload.mode : "quick";
      const ttlMs = Math.min(Math.max(asNumber(payload.ttlMs, 5 * 60_000), 60_000), 60 * 60_000);
      const maxDevices = Math.min(Math.max(asNumber(payload.maxDevices, mode === "fleet" ? 100 : 1), 1), 100);
      const group = typeof payload.group === "string" ? payload.group : undefined;
      const token = plane.createEnrollment({ mode, ttlMs, maxDevices, group });
      const fullToken = mode === "fleet" ? plane.createEnrollment({ mode: "full", ttlMs, maxDevices, group }) : mode === "full" ? token : undefined;
      const deepLink = publicBrokerUrl ? `jarvis://enroll?broker=${encodeURIComponent(publicBrokerUrl)}&token=${encodeURIComponent(token.token)}` : undefined;
      const grant = publicBrokerUrl ? issueEnrollmentGrant(token.token, token.expiresAt) : undefined;
      const oneTapUrl = grant ? `${publicBrokerUrl}/enroll/${encodeURIComponent(grant)}` : undefined;
      const apk = workerApkInfo();
      const provisioning = fullToken && publicBrokerUrl && apk ? fullProvisioningPayload(publicBrokerUrl, fullToken.token, apk) : undefined;
      const qrPngBase64 = provisioning ? provisioningQrPngBase64(provisioning) : undefined;
      return json(response, 201, { token, fullToken, oneTapUrl, deepLink, apkUrl: apk?.url, apkSha256Base64Url: apk?.sha256Base64Url, provisioning, qrPngBase64 });
    }
    if (method === "POST" && path === "/api/jarvis/admin/windows-verification") {
      const targetNodeId = typeof payload.targetNodeId === "string" ? payload.targetNodeId : "";
      const operation = typeof payload.operation === "string" ? payload.operation : "";
      const taskPayload = payload.payload && typeof payload.payload === "object" && !Array.isArray(payload.payload) ? payload.payload as Record<string, unknown> : {};
      const node = targetNodeId ? plane.fleet.get(targetNodeId) : undefined;
      try {
        const spec = validateWindowsVerificationDispatch({ targetNodeId, operation, payload: taskPayload, idempotencyKey: typeof payload.idempotencyKey === "string" ? payload.idempotencyKey : undefined }, node ? { id: node.id, kind: node.kind, capabilities: node.capabilities } : undefined);
        const task = plane.enqueueTask(spec);
        persist(); return json(response, 201, { task });
      } catch (error) { return json(response, 400, { message: error instanceof Error ? error.message : "invalid Windows verification task" }); }
    }
    if (method === "POST" && path === "/api/jarvis/admin/pc-tasks") {
      try { return json(response, 201, { task: await pcWork.enqueue(payload) }); }
      catch (error) { return json(response, error instanceof PcWorkConflict ? 409 : 400, { message: error instanceof PcWorkConflict ? "PC task conflict" : "PC task scope or input rejected" }); }
    }
    if (method === "POST" && path === "/api/jarvis/admin/tasks") {
      const type = typeof payload.type === "string" ? payload.type : "";
      const taskPayload = payload.payload && typeof payload.payload === "object" && !Array.isArray(payload.payload) ? payload.payload as Record<string, unknown> : {};
      let cleanPayload: Record<string, unknown>;
      try { cleanPayload = validatedAndroidTask(type, taskPayload); }
      catch (error) { return json(response, 400, { message: error instanceof Error ? error.message : "invalid task" }); }
      const capability = androidTaskCapabilities[type];
      const targetNodeId = typeof payload.targetNodeId === "string" ? payload.targetNodeId : undefined;
      const fingerprint = JSON.stringify({ type, cleanPayload, targetNodeId });
      const task = plane.enqueueTask({
        idempotencyKey: typeof payload.idempotencyKey === "string" ? payload.idempotencyKey : `${type}:${createHash("sha256").update(fingerprint).digest("hex")}`,
        type, payload: cleanPayload, requiredCapabilities: [capability], preferredKinds: ["android"],
        priority: payload.priority === "urgent" || payload.priority === "high" || payload.priority === "low" || payload.priority === "background" ? payload.priority : "normal",
        requiresOnline: true, targetNodeId, maxAttempts: Math.min(Math.max(asNumber(payload.maxAttempts, 3), 1), 10),
      });
      persist(); return json(response, 201, { task });
    }
    if (method === "POST" && path === "/api/jarvis/admin/takeover/resolve") {
      if (typeof payload.sessionId !== "string") return json(response, 400, { message: "sessionId required" });
      const session = plane.resolveTakeover(payload.sessionId, payload.resumeTask !== false); persist(); return json(response, 200, { session });
    }
    return json(response, 404, { message: "unknown admin route" });
  }

  if (method === "POST" && path === "/api/jarvis/replacement/prove") {
    const payload = parseJson(body);
    if (typeof payload.candidateId !== "string" || typeof payload.nodeId !== "string" || typeof payload.signatureBase64 !== "string") {
      return json(response, 400, { message: "candidateId, nodeId and signatureBase64 are required" });
    }
    try {
      const candidate = replacementTransport.prove({ candidateId: payload.candidateId, nodeId: payload.nodeId, signatureBase64: payload.signatureBase64 });
      return json(response, 200, { candidate });
    } catch (error) {
      return json(response, 400, { message: error instanceof Error ? error.message : "replacement proof rejected" });
    }
  }

  if (method === "POST" && path === "/api/jarvis/enroll") {
    const payload = parseJson(body); let tokenValue = "";
    if (payload.node && typeof payload.node === "object" && "pcAuthority" in payload.node) return json(response, 400, { message: "Android cannot self-assign PC authority" });
    if (typeof payload.grant === "string" && payload.grant) {
      const grant = resolveEnrollmentGrant(payload.grant); if (!grant) return json(response, 410, { message: "expired or invalid enrollment link" }); tokenValue = grant.token;
    } else if (typeof payload.token === "string" && payload.token) {
      const legacyGrant = resolveEnrollmentGrant(payload.token); tokenValue = legacyGrant?.token ?? payload.token;
    }
    if (!tokenValue) return json(response, 400, { message: "enrollment token or grant required" });
    const node = assignFleetNumber(validatedNode(payload.node));
    const identityInput = payload.identity as Record<string, unknown> | undefined;
    if (!identityInput || typeof identityInput.publicKeyPem !== "string") return json(response, 400, { message: "worker public identity required" });
    const algorithm = identityInput.algorithm === "ed25519" ? "ed25519" : identityInput.algorithm === "ecdsa-p256-sha256" ? "ecdsa-p256-sha256" : undefined;
    if (!algorithm) return json(response, 400, { message: "unsupported worker signature algorithm" });
    const key = createPublicKey(identityInput.publicKeyPem);
    if (algorithm === "ecdsa-p256-sha256" && key.asymmetricKeyType !== "ec") return json(response, 400, { message: "ECDSA worker must provide EC public key" });
    if (algorithm === "ed25519" && key.asymmetricKeyType !== "ed25519") return json(response, 400, { message: "Ed25519 worker must provide Ed25519 public key" });
    // An issued opaque enrollment token can share the invitation prefix.
    if (tokenValue.startsWith(INVITATION_PREFIX) && !plane.enrollment.hasToken(tokenValue)) {
      if (!invitationLimiter.consume(request.socket.remoteAddress || "unknown").allowed) return json(response, 429, { message: "Registration rate limit" });
      if (plane.fleet.get(node.id)) return json(response, 409, { message: "Existing identity must reconnect, not re-enroll" });
      if (plane.snapshot().fleet.length >= 100) return json(response, 409, { message: "Fleet capacity reached" });
      try { invitations.consume(tokenValue, node.id); }
      catch { return json(response, 403, { message: "招待リンクは無効・停止中、または登録上限です" }); }
      // Reusable invitation remains local; each successful redemption uses a fresh bounded quick grant.
      tokenValue = plane.createEnrollment({ mode: "quick", ttlMs: 30 * 60_000, maxDevices: 1 }).token;
    }
    const enrolled = plane.enroll(tokenValue, node);
    store.saveWorkerIdentity({ nodeId: enrolled.id, publicKeyPem: identityInput.publicKeyPem, algorithm, enrolledAt: new Date().toISOString() });
    persist(); return json(response, 201, { node: enrolled });
  }

  if (method === "POST" && path === "/api/jarvis/enrollment-request") {
    if (!invitationLimiter.consume(request.socket.remoteAddress || "unknown").allowed) return json(response, 429, { message: "Registration rate limit" });
    try {
      const payload = parseJson(body);
      const node = validatedNode(payload.node);
      if (plane.fleet.get(node.id) || store.getWorkerIdentity(node.id)) return json(response, 409, { message: "Existing identity must reconnect" });
      const key = payload.publicKeyPem;
      if (typeof key !== "string" || key.length > 2_000 || !/^[A-Za-z0-9_-]{1,100}$/.test(node.id) || typeof node.label !== "string" || node.label.length > 150 || node.capabilities.length > 64 || !node.capabilities.every(value => typeof value === "string" && value.length <= 64)) throw new Error("Invalid device identity");
      const identity = { nodeId: node.id, publicKeyPem: key, algorithm: "ecdsa-p256-sha256" as const, enrolledAt: new Date().toISOString() };
      const signed = signedWorkerRequest(request, path, body);
      if (!signed || !verifyWorkerRequest({ identity, request: signed, seenNonce: (id, nonce) => nonces.has(id, nonce) }).ok) return json(response, 401, { message: "Device key proof required" });
      nonces.record(signed.nodeId, signed.nonce);
      const safeNode: JarvisNode = { id: node.id, label: node.label, kind: "android", capabilities: node.capabilities, status: "offline", enrollment: "quick", lastSeenAt: new Date().toISOString(), telemetry: { checkedAt: new Date().toISOString() }, nodeContract: node.nodeContract, policy: { allowPaidServices: false, allowDestructiveActions: false, allowExternalPublication: false, allowRemoteControl: false, requireHumanForLockedDevice: true } };
      return json(response, 202, { pending: true, ...pendingEnrollment.offer(safeNode, identity) });
    } catch { return json(response, 400, { message: "Invalid registration request" }); }
  }
  if (path.startsWith("/api/jarvis/worker/")) {
    const identity = authenticateWorker(request, path, body); if (!identity) return json(response, 401, { message: "valid signed worker request required" });
    const payload = parseJson(body);
    if (method === "POST" && [PC_OBSERVATION_EXPORT, PC_OBSERVATION_RECEIVE].includes(path)) {
      try { assertPcObserver(plane.fleet.get(identity.nodeId), identity); }
      catch { return json(response, 403, { message: "registered PC Storage and Coordinator required" }); }
      try {
        if (typeof payload.taskId !== "string" || !/^pc-[a-f0-9]{64}$/.test(payload.taskId) ||
          typeof payload.revision !== "string" || !/^[a-f0-9]{40}$/.test(payload.revision) ||
          payload.revision !== process.env.GORIQ_RUNTIME_REVISION) throw Error("PC observation scope rejected");
        if (path === PC_OBSERVATION_EXPORT) {
          if (Object.keys(payload).some(key => !["taskId", "revision"].includes(key))) throw Error("PC observation scope rejected");
          const runtime = new DurableTaskRuntime(new JsonFileDurableTaskStore((process.env.JARVIS_DB_PATH?.trim() || resolve(".jarvis", "jarvis.db")) + ".pc-tasks.json"));
          const task = await runtime.get(payload.taskId);
          if (!task) return json(response, 404, { message: "PC observation task unavailable" });
          return json(response, 200, projectPcObservation(task));
        }
        const signed = signedWorkerRequest(request, path, body);
        if (!signed) throw Error("PC observation proof rejected");
        return json(response, 200, await pcObservations.receive(payload, { identity, signed, rawBody: body.toString("utf8") }));
      } catch { return json(response, 409, { message: "PC observation rejected or storage unavailable" }); }
    }
    if (method === "POST" && path === "/api/jarvis/worker/heartbeat") {
      const now = new Date();
      const telemetry = sanitizeJarvisNodeTelemetry(payload.telemetry, now);
      const status = payload.status === "busy" || payload.status === "locked" || payload.status === "needs-human" ? payload.status : "ready";
      const capabilities = Array.isArray(payload.capabilities) ? payload.capabilities.filter((item): item is JarvisCapability => typeof item === "string") : undefined;
      const pc = plane.fleet.get(identity.nodeId);
      if (pc?.pcAuthority) {
        if (payload.nodeContract !== undefined || payload.pcAuthority !== undefined ||
          capabilities?.some(c => !pc.pcAuthority!.capabilityCeiling.includes(c))) return json(response, 403, { message: "PC capability or authority escalation rejected" });
        const node = plane.heartbeat(identity.nodeId, { status, telemetry, capabilities, policy: pc.policy }, now);
        persist(false); return json(response, 200, { node });
      }
      const rawContract = payload.nodeContract;
      const nodeContract = rawContract === undefined ? undefined : sanitizeJarvisAndroidNodeContract(rawContract, now);
      if (rawContract !== undefined && !nodeContract) return json(response, 400, { message: "invalid Android distributed node contract" });
      const current = plane.fleet.get(identity.nodeId);
      const policy = current ? { ...current.policy, allowPaidServices: false as const, allowRemoteControl: capabilities?.includes("ui-automation") === true, requireHumanForLockedDevice: true } : undefined;
      const node = plane.heartbeat(identity.nodeId, { status, telemetry, nodeContract, capabilities, policy }, now); persist(false); return json(response, 200, { node });
    }
    if (method === "POST" && path === "/api/jarvis/worker/remote/next") {
      const node = plane.fleet.get(identity.nodeId);
      const ready = node && remoteDeviceInventory([node], [])[0].remoteAssistCapability && !plane.queue.assignedTo(node.id).length;
      return json(response, 200, { command: ready ? remoteMailbox.claim(identity.nodeId) : null });
    }
    if (method === "POST" && path === "/api/jarvis/worker/remote/result") {
      if (typeof payload.id !== "string" || typeof payload.ok !== "boolean") return json(response, 400, { message: "Invalid remote result" });
      try { remoteMailbox.finish(identity.nodeId, payload.id, payload); return json(response, 200, { ok: true }); }
      catch { return json(response, 409, { message: "Unknown or expired remote result" }); }
    }
    if (method === "POST" && (path === "/api/jarvis/worker/pc/next" || path === "/api/jarvis/worker/pc/result")) {
      try { assertPcExecutor(plane.fleet.get(identity.nodeId)); }
      catch { return json(response, 403, { message: "registered PC Executor required" }); }
      try {
        const result = path.endsWith("/next") ? await pcWork.next(identity.nodeId, new Date(), payload.taskId as string | undefined) : { task: await pcWork.complete(identity.nodeId, payload) };
        return json(response, 200, result);
      } catch { return json(response, 409, { message: "PC execution claim, input or result rejected" }); }
    }
    if (method === "POST" && path === "/api/jarvis/worker/next") {
      if (remoteMailbox.pending(identity.nodeId)) return json(response, 200, { task: null });
      let assigned = plane.queue.assignedTo(identity.nodeId)[0];
      if (!assigned) { plane.dispatch({ mobileOnline: true, pcOnline: true, sameLanAvailable: false }); assigned = plane.queue.assignedTo(identity.nodeId)[0]; }
      if (assigned?.status === "leased") assigned = plane.markRunning(assigned.id, identity.nodeId);
      if (assigned) persist(); return json(response, 200, { task: assigned ?? null });
    }
    if (method === "POST" && path === "/api/jarvis/worker/result") {
      if (typeof payload.taskId !== "string" || typeof payload.ok !== "boolean") return json(response, 400, { message: "taskId and ok required" });
      const detail = payload.detail && typeof payload.detail === "object" && !Array.isArray(payload.detail) ? payload.detail as Record<string, unknown> : {};
      const task = payload.ok ? plane.completeTask(payload.taskId, identity.nodeId, detail) : plane.failTask(payload.taskId, identity.nodeId, typeof detail.error === "string" ? detail.error : "worker reported failure");
      persist(); return json(response, 200, { task });
    }
    return json(response, 404, { message: "unknown worker route" });
  }
  return json(response, 404, { message: "not found" });
}

const server = createServer((request, response) => {
  handler(request, response).catch((error) => { console.error("[jarvis-broker] request failed", error); json(response, 500, { message: error instanceof Error ? error.message : "internal error" }); });
});
const { wakes: verifierReceiptWakes, trackedScope } = createResidentReceiptWatch(process.env, process.cwd());
const verifierReceiptPollMs = residentReceiptPollIntervalMs(process.env);
let verifierReceiptTimer: NodeJS.Timeout | undefined;
let inspectingVerifierReceipts = false;

function trackedRepairScopeElapsed(): boolean {
  return trackedScope !== null && Date.parse(trackedScope.expiresAt) <= Date.now();
}
function expiredTrackedRepairHold(goalDigest: string | null) {
  return trackedScope && goalDigest === trackedScope.goalDigest && trackedRepairScopeElapsed()
    ? { reason: "TRACKED_REPAIR_SCOPE_EXPIRED", expiresAt: trackedScope.expiresAt } : null;
}
function expiredTrackedRepairHoldForGoalId(goalId: string) {
  if (!trackedRepairScopeElapsed()) return null;
  const record = compass.getGoal();
  const goal = record ? compassGoalToLoopGoal(record) : null;
  return goal && goalWorkStateId(goal) === goalId ? expiredTrackedRepairHold(residentDevelopmentGoalDigest(goal)) : null;
}

// Receipt bytes wake an accepted non-terminal Goal. The executor independently
// checks the signature, artifact binding and all execution gates.
function inspectVerifierReceipts(expectedGoalId?: string): void {
  if (trackedRepairScopeElapsed()) {
    if (verifierReceiptTimer) clearInterval(verifierReceiptTimer);
    verifierReceiptTimer = undefined;
    return;
  }
  if (shuttingDown || inspectingVerifierReceipts || activeGoalExecutions.size > 0) return;
  inspectingVerifierReceipts = true;
  void (async () => {
    const active = (await new CompassGoalRegistryAdapter(compass).listActive())[0];
    if (!active || expectedGoalId && active.goalId !== expectedGoalId) return;
    const { goalId } = active;
    const run = await workRuns.getByGoal(goalId);
    if (!run || !["RUNNING", "VERIFYING"].includes(run.phase) || !canScheduleGoalExecution(goalId) ||
        activeGoalExecutions.has(goalId) || residentGoalScheduling.isPending(goalId) ||
        localExecutorRetryTimers.has(goalId) ||
        (localExecutorRetryAttempts.get(goalId) ?? 0) > localExecutorRetryLimit) return;
    const receipts = verifierReceiptWakes.flatMap(wake => {
      const digest = wake.pendingDigest();
      return digest ? [{ wake, digest }] : [];
    });
    if (!receipts.length) return;
    const scheduled = await residentGoalScheduling.schedule({
      action: "CONTINUE_GOAL", goalId, resolution: {
        kind: "EXISTING_GOAL", intent: "COMMAND", goal: active,
        reason: receiptWakeReason,
        intake: { id: `verifier-resume-${goalId}`, source: "event",
          text: "Resume accepted Goal after signed verifier receipt",
          sourceContext: {}, idempotencyKey: `verifier-resume-${goalId}`, goalHint: goalId },
      },
    }, goalExecutionContexts.get(goalId));
    // Retain the same bytes across an owner pause or refused dispatch.
    // A newer receipt written during execution stays pending for the next poll.
    if (scheduled) for (const { wake, digest } of receipts) wake.markScheduled(digest);
  })().catch(error => console.error("[goriq-goal] verifier_receipt_wake_failed",
    error instanceof Error ? error.name : "unknown"))
    .finally(() => { inspectingVerifierReceipts = false; });
}

server.listen(port, host, () => {
  requestApprovedNextWorkDrain();
  console.log(`[jarvis-broker] listening on http://${host}:${port}`);
  console.log(`[jarvis-broker] nodes=${plane.snapshot().stats.registered} tasks=${plane.snapshot().tasks.length} workerApk=${workerApkInfo() ? "ready" : "missing"}`);
  if (verifierReceiptWakes.length) {
    verifierReceiptTimer = setInterval(inspectVerifierReceipts, verifierReceiptPollMs);
    verifierReceiptTimer.unref();
  }
  // Only a previously accepted, non-terminal Work Run has execution authority.
  // A Broker restart must resume it without another owner message.
  void (async () => {
    const active = (await new CompassGoalRegistryAdapter(compass).listActive())[0];
    if (!active || compass.getState().status === "PAUSED" || expiredTrackedRepairHold(residentDevelopmentGoalDigest(active.goal))) return;
    const run = await workRuns.getByGoal(active.goalId);
    if (!run || !["QUEUED", "PLANNING", "RUNNING", "VERIFYING", "RECOVERING"].includes(run.phase)) return;
    if (await resourceWaitScheduler.arm(active.goalId)) return;
    scheduleGoalExecution({
      action: "CONTINUE_GOAL", goalId: active.goalId, resolution: {
        kind: "EXISTING_GOAL", intent: "COMMAND", goal: active, reason: "resume_persisted_work_run",
        intake: { id: `resume-${active.goalId}`, source: "event", text: "Resume accepted Goal", sourceContext: {}, idempotencyKey: `resume-${active.goalId}`, goalHint: active.goalId },
      },
    }, goalExecutionContexts.get(active.goalId));
  })().catch((error) => console.error("[goriq-goal] startup_resume_failed", error));
});
function shutdown(): void {
  shuttingDown = true;
  if (nextWorkTimer) clearTimeout(nextWorkTimer);
  for (const timer of localExecutorRetryTimers.values()) clearTimeout(timer);
  localExecutorRetryTimers.clear();
  if (verifierReceiptTimer) clearInterval(verifierReceiptTimer);
  resourceWaitScheduler.close();
  for (const child of activeGoalExecutions.values()) {
    if (child.exitCode === null && child.signalCode === null) child.kill();
  }
  server.close(() => { persist(); store.close(); compass.close(); process.exit(0); });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
