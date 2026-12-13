import { approvedNextRuntimeReady } from "../src/orchestrator/approved-next-work.ts";
import { CompassStore } from "../src/compass/store.ts";
import { compassGoalToLoopGoal } from "../src/orchestrator/compass-state-store.ts";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { PublicResearchExecutionHold } from "../src/gai/cognitive-public-research-outcomes.ts";
import { cognitiveHostOptions } from "../src/gai/cognitive-host-config.ts";
import { CompassGoalDecisionStoreAdapter, ownerPublicResearchDigest } from "../src/orchestrator/compass-goal-controller.ts";
import { CompassGoalExecutionAdapter, PUBLIC_RESEARCH_RETRY_REASON, type DevelopmentRuntimeOptions } from "../src/orchestrator/compass-goal-execution-adapter.ts";
import { RECEIPT_WAKE_DEFERRED_EXIT_CODE } from "../src/orchestrator/goal-verifier-receipt-wake.ts";
import { CompassGoalBridgeEventStore } from "../src/orchestrator/compass-goal-bridge-event-store.ts";
import { CompassWorkRunStore, readStoredWorkRun } from "../src/orchestrator/compass-work-run-store.ts";
import { assertGoalContinuation, nextGoalContinuation, goalExecutionPhase, isPublicResearchWaitPaused, type GoalContinuationWait } from "../src/orchestrator/work-run-state.ts";
import { GoalControllerExecutionBridge } from "../src/orchestrator/goal-controller-execution-bridge.ts";
import { createGoalBridgeEvent } from "../src/orchestrator/goal-bridge-events.ts";
import type { GoalControllerDecision } from "../src/orchestrator/goal-controller-runtime.ts";
import { createDevelopmentChangeSet } from "../src/orchestrator/development-change-set.ts";
import { JsonFileDevelopmentChangeSetStore } from "../src/orchestrator/development-change-set-store.ts";
import { JsonFileDevelopmentJobStore } from "../src/orchestrator/development-job-store.ts";
import { ResidentDevelopmentGoalHost } from "../src/orchestrator/resident-development-goal-host.ts";
import { createRuntimeBuilderRouter } from "../src/orchestrator/runtime-builder-capability.ts";
import { resolveResidentDevelopmentScope } from "../src/orchestrator/resident-development-scope.ts";
import { localOllamaFixtureTestPath, runLocalTddVerification } from "../src/orchestrator/local-ollama-tdd.ts";
import { readSignedLocalVerifierReceipt } from "../src/orchestrator/signed-local-verifier-receipt.ts";
import { createRuntimeDevelopmentVerifier } from "../src/orchestrator/runtime-development-verifier.ts";
import { HttpDevelopmentReleaseCapability } from "../src/orchestrator/http-development-release-capability.ts";
import { normalizeTaskCompletionAuthorization, type TaskCompletionAuthorization } from "../src/orchestrator/task-authorization.ts";
import { buildRepositoryDevelopmentContext } from "../src/orchestrator/repository-development-context.ts";
import { createSequencedResidentRuntime } from "../src/orchestrator/sequenced-resident-runtime.ts";
import { assertTrackedRepairProfileExclusive, createTrackedRepairResidentRuntime, readTrackedRepairManifest } from "../src/orchestrator/tracked-repair-resident-runtime.ts";
import { createTrackedRepairSequenceRuntime, readTrackedRepairSequence } from "../src/orchestrator/tracked-repair-sequence.ts";
import { readResidentExecutionManifest } from "../src/orchestrator/resident-execution-manifest.ts";
import { ResidentDevelopmentSequenceExpired, residentDevelopmentGoalDigest } from "../src/orchestrator/resident-development-sequence.ts";
import { boundNodeCases, parseNodeCases, readNodeCandidate, stageNodeTest, verifyNodeRed } from "../src/orchestrator/local-node-cases.ts";
import { createPreparedLocalWriteCheckpoint } from "../src/orchestrator/local-prepared-write.ts";
import { isolatedWorkspace } from "../src/orchestrator/runtime-local-ollama-builder.ts";
import { createRuntimeResidentAdmission } from "../src/orchestrator/runtime-resident-admission.ts";
import { acquireResidentExecutionWriter, ResidentExecutionBusyError, type ResidentExecutionWriter } from "../src/orchestrator/resident-development-admission.ts";
import type { Goal } from "../src/orchestrator/goal-loop.ts";
import { ResourceWaitError } from "../src/gai/development-resource-admission.ts";
import { nextResourceWait, resourceWaitExhausted, resourceWaitFromEvidence, type DevelopmentResourceWait } from "../src/orchestrator/development-resource-wait.ts";
import { loadCompletionRuntimeHandoff } from "../src/orchestrator/completion-runtime-handoff.ts";

import { createCompassResidentExecutionAuthority } from "../src/orchestrator/compass-resident-execution-authority.ts";
import { executeGoal } from "../src/orchestrator/resident-goal-executor.ts";
import type { ResidentPersistence } from "../src/orchestrator/resident-execution-authority.ts";

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function decodeContext(value: string | undefined): unknown[] {
  if (!value) return [];
  if (value.length > 64_000) throw new Error("Goal execution context is too large");
  const decoded = Buffer.from(value, "base64").toString("utf8");
  const parsed: unknown = JSON.parse(decoded);
  if (!Array.isArray(parsed)) throw new Error("Goal execution context must be an array");
  return parsed;
}

function executorDecision(goalId: string): GoalControllerDecision {
  const key = `executor-${goalId}`;
  return {
    resolution: {
      kind: "EXISTING_GOAL",
      intent: "COMMAND",
      intake: {
        id: key,
        source: "event",
        text: "Continue persisted autonomous Goal execution",
        sourceContext: {},
        idempotencyKey: key,
        goalHint: goalId,
      },
      reason: "broker_scheduled_goal_execution",
    },
    action: "CONTINUE_GOAL",
    goalId,
    nextAction: null,
    remainingCriteria: [],
  };
}

function configuredDevelopmentRuntime(compassPath: string, context: unknown[], persistence?: ResidentPersistence): DevelopmentRuntimeOptions | undefined {
  const contextText = JSON.stringify(context);
  const taskScopeId = process.env.GORIQ_SELF_DEVELOPMENT_TASK_SCOPE_ID?.trim()
    || `goal:${createHash("sha256").update(requiredEnv("JARVIS_GOAL_EXECUTION_GOAL_ID")).digest("hex").slice(0, 24)}`;
  const configuredAuthorization = process.env.GORIQ_SELF_DEVELOPMENT_TASK_AUTHORIZATION_JSON;
  const goalStore = new CompassStore(compassPath);
  let persistedGoalText = "";
  let persistedGoal: Goal | undefined;
  let persistedAuthorization: TaskCompletionAuthorization | undefined;
  try {
    const record = goalStore.getGoal();
    if (record) {
      const goal = compassGoalToLoopGoal(record);
      persistedGoal = goal;
      persistedGoalText = [goal.title, goal.description ?? "", ...goal.successCriteria].join("\n");
      if (!configuredAuthorization) {
        persistedAuthorization = new CompassGoalDecisionStoreAdapter(goalStore).taskCompletionAuthorizationForGoal(record, context, taskScopeId);
      }
    }
  } finally {
    goalStore.close();
  }
  const routingRequested = Boolean(process.env.GORIQ_EXECUTION_HOST_MODE || process.env.GORIQ_HOSTED_ROUTING_FILE || process.env.GORIQ_HOSTED_ROUTING_SHA256);
  const nodeCaseData = process.env.GORIQ_LOCAL_NODE_CASES_JSON;
  if (nodeCaseData !== undefined && (routingRequested || !persistedGoal || process.env.GORIQ_LOCAL_OLLAMA_TDD_PROFILE
    || process.env.GORIQ_LOCAL_OLLAMA_BUILDER_ENABLED !== "1" || process.env.GORIQ_LOCAL_OLLAMA_FALLBACK_MODELS
    || process.env.GORIQ_TRACKED_REPAIR_SEQUENCE_FILE || process.env.GORIQ_TRACKED_REPAIR_SEQUENCE_SHA256
    || process.env.GORIQ_TRACKED_REPAIR_MANIFEST_FILE || process.env.GORIQ_TRACKED_REPAIR_MANIFEST_SHA256
    || process.env.GORIQ_SELF_DEVELOPMENT_SEQUENCE_FILE || process.env.GORIQ_SELF_DEVELOPMENT_SEQUENCE_SHA256)) {
    throw Error("NODE_CASES_SCOPE_CONFLICT");
  }
  if (routingRequested && !persistedGoal) throw Error("HOSTED_PERSISTED_GOAL_REQUIRED");
  let executionContractDigest: string | undefined;
  let candidateWorkspaces: string[] = [];
  if (routingRequested && (process.env.GORIQ_TRACKED_REPAIR_SEQUENCE_FILE || process.env.GORIQ_TRACKED_REPAIR_SEQUENCE_SHA256)) {
    const tracked = readTrackedRepairSequence(process.env, persistedGoal);
    if (tracked) { executionContractDigest = tracked.pin; candidateWorkspaces = tracked.workspaces; }
  } else if (routingRequested && (process.env.GORIQ_TRACKED_REPAIR_MANIFEST_FILE || process.env.GORIQ_TRACKED_REPAIR_MANIFEST_SHA256)) {
    const tracked = readTrackedRepairManifest(process.env, persistedGoal);
    if (tracked) { executionContractDigest = tracked.pin; candidateWorkspaces = [tracked.manifest.workspace, tracked.manifest.baselineWorkspace,
      ...(tracked.manifest.recoveryAttempts ?? []).map(attempt => attempt.workspace)]; }
  } else if (routingRequested && (process.env.GORIQ_SELF_DEVELOPMENT_SEQUENCE_FILE || process.env.GORIQ_SELF_DEVELOPMENT_SEQUENCE_SHA256)) {
    const sequence = readResidentExecutionManifest(process.env, process.cwd(), persistedGoal);
    if (sequence) { executionContractDigest = process.env.GORIQ_SELF_DEVELOPMENT_SEQUENCE_SHA256!.trim(); candidateWorkspaces = sequence.executions.map(item => item.workspace); }
  }
  const admission = persistedGoal ? createRuntimeResidentAdmission({ env: process.env, runtimeRoot: process.cwd(), compassPath, goal: persistedGoal,
    executionContractDigest, workspaces: candidateWorkspaces }) : undefined;
  if (process.env.GORIQ_TRACKED_REPAIR_SEQUENCE_FILE || process.env.GORIQ_TRACKED_REPAIR_SEQUENCE_SHA256) {
    if (!persistedGoal) throw Error("TRACKED_SEQUENCE_PERSISTED_GOAL_REQUIRED");
    const runtime = createTrackedRepairSequenceRuntime({ env: process.env, runtimeRoot: process.cwd(), compassPath, goal: persistedGoal, admission, persistence });
    if (!runtime) throw Error("TRACKED_SEQUENCE_MANIFEST_REQUIRED");
    return { runtime };
  }
  if (process.env.GORIQ_TRACKED_REPAIR_MANIFEST_FILE || process.env.GORIQ_TRACKED_REPAIR_MANIFEST_SHA256) {
    if (!persistedGoal) throw Error("TRACKED_REPAIR_PERSISTED_GOAL_REQUIRED");
    if (process.env.GORIQ_SELF_DEVELOPMENT_SEQUENCE_FILE || process.env.GORIQ_SELF_DEVELOPMENT_SEQUENCE_SHA256) throw Error("TRACKED_REPAIR_MULTIPLE_RUNTIME_PROFILES");
    const runtime = createTrackedRepairResidentRuntime({ env: process.env, runtimeRoot: process.cwd(), compassPath, goal: persistedGoal, admission, persistence });
    if (!runtime) throw Error("TRACKED_REPAIR_MANIFEST_REQUIRED");
    return { runtime };
  }
  if (process.env.GORIQ_SELF_DEVELOPMENT_SEQUENCE_FILE || process.env.GORIQ_SELF_DEVELOPMENT_SEQUENCE_SHA256) {
    if (!persistedGoal) throw Error("RESIDENT_SEQUENCE_PERSISTED_GOAL_REQUIRED");
    const runtime = createSequencedResidentRuntime({ env: process.env, runtimeRoot: process.cwd(), compassPath, goal: persistedGoal, admission, persistence });
    if (!runtime) throw Error("RESIDENT_SEQUENCE_CONFIGURATION_REQUIRED");
    return { runtime };
  }
  const developmentSignalText = `${contextText}\n${persistedGoalText}`;
  const explicitDevelopment = process.env.GORIQ_SELF_DEVELOPMENT_RUNTIME === "1";
  const declaredDevelopment = context.some((item) => item && typeof item === "object" && (item as { intent?: unknown }).intent === "DEVELOPMENT_TASK");
  const inferredDevelopment = /(?:GitHub|issue|PR|pull request|実装|修正|コード|開発|CI|test|テスト|src\/|tests\/|scripts\/|docs\/)/i.test(developmentSignalText);
  if (!explicitDevelopment && !declaredDevelopment && !inferredDevelopment) return undefined;
  const configuredFiles = (process.env.GORIQ_SELF_DEVELOPMENT_TARGET_FILES ?? "").split(",").map((item) => item.trim()).filter(Boolean);
  const inferredFiles = contextText.match(/(?:src|tests|scripts|docs|apps)\/[A-Za-z0-9_./-]+/g) ?? [];
  const executionScope = resolveResidentDevelopmentScope(process.env, process.cwd(), configuredFiles, inferredFiles);
  const targetFiles = executionScope.targetFiles;
  const authorization = configuredAuthorization
    ? normalizeTaskCompletionAuthorization(JSON.parse(configuredAuthorization))
    : persistedAuthorization;
  const repositoryRoot = executionScope.repositoryRoot;
  const baseRevision = execFileSync("git", ["rev-parse", "HEAD"], { cwd: repositoryRoot, encoding: "utf8" }).trim();
  const tracked = execFileSync("git", ["ls-files"], { cwd: repositoryRoot, encoding: "utf8" }).split(/\r?\n/).filter(Boolean);
  const nodeCases = nodeCaseData !== undefined && persistedGoal
    ? parseNodeCases(nodeCaseData, residentDevelopmentGoalDigest(persistedGoal), baseRevision, targetFiles[0])
    : undefined;
  if (nodeCases) {
    isolatedWorkspace(repositoryRoot);
    if (tracked.includes(nodeCases.testPath) || tracked.includes(nodeCases.sourcePath)) throw Error("NODE_CASES_NEW_FILES_REQUIRED");
  }
  const resolvedTargets = targetFiles.length
    ? targetFiles
    : executionScope.localOllama ? [] : tracked.filter((path) => /^(?:src|scripts|apps)\//.test(path)).slice(0, 80);
  const relatedTests = tracked.filter((path) => path.startsWith("tests/") && resolvedTargets.some((target) => path.includes(target.split("/").at(-1)?.split(".")[0] ?? "\0")));
  const candidatePaths = [...new Set([...resolvedTargets, ...relatedTests])].slice(0, 200);
  const entries = candidatePaths.flatMap((path) => {
    const absolute = resolve(repositoryRoot, path);
    const rel = relative(repositoryRoot, absolute);
    if (isAbsolute(rel) || rel === ".." || rel.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`) || !existsSync(absolute)) return [];
    const content = readFileSync(absolute, "utf8");
    return [{ path: rel.replaceAll("\\", "/"), content: content.slice(0, 100_000) }];
  });
  const repositoryContext = buildRepositoryDevelopmentContext({ objective: "resident self-development", preferredFiles: resolvedTargets, entries, maxChars: 40_000 });
  const verifier = createRuntimeDevelopmentVerifier();
  const verifierReceipt = process.env.GORIQ_LOCAL_VERIFIER_RECEIPT_FILE?.trim();
  const verifierPublicKey = process.env.GORIQ_LOCAL_VERIFIER_PUBLIC_KEY_FILE?.trim();
  if (executionScope.localOllama && Boolean(verifierReceipt) !== Boolean(verifierPublicKey)) {
    throw new Error("SIGNED_LOCAL_VERIFIER_CONFIGURATION_INCOMPLETE");
  }
  const verifierPublicKeySha256 = process.env.GORIQ_LOCAL_VERIFIER_PUBLIC_KEY_SHA256?.trim();
  if (executionScope.localOllama && verifierReceipt && verifierPublicKey) {
    if (!/^[a-f0-9]{64}$/.test(verifierPublicKeySha256 ?? "")) {
      throw new Error("SIGNED_LOCAL_VERIFIER_PUBLIC_KEY_PIN_REQUIRED");
    }
    for (const file of [verifierReceipt, verifierPublicKey]) {
      const rel = relative(repositoryRoot, resolve(file));
      if (!isAbsolute(file) || rel === "" || (!isAbsolute(rel) && rel !== ".." && !rel.startsWith(".." + sep))) {
        throw new Error("SIGNED_LOCAL_VERIFIER_AUTHORITY_MUST_BE_OUTSIDE_BUILDER_WORKSPACE");
      }
    }
  }
  const verifierKeyPem = executionScope.localOllama && verifierPublicKey
    ? readFileSync(verifierPublicKey, "utf8") : null;
  if (verifierKeyPem && createHash("sha256").update(verifierKeyPem).digest("hex") !== verifierPublicKeySha256) {
    throw new Error("SIGNED_LOCAL_VERIFIER_PUBLIC_KEY_PIN_MISMATCH");
  }
  const releaseUrl = process.env.GORIQ_SELF_DEVELOPMENT_RELEASE_URL?.trim();
  const releaseToken = process.env.GORIQ_SELF_DEVELOPMENT_RELEASE_TOKEN?.trim();
  if (Boolean(releaseUrl) !== Boolean(releaseToken)) throw new Error("GORIQ release URL and token must be configured together");
  const releaseRequired = /(?:PR|pull request|merge|マージ|本番反映|反映まで)/i.test(developmentSignalText);
  if (releaseRequired && (!releaseUrl || !releaseToken)) throw new Error("SELF_DEVELOPMENT_RELEASE_CAPABILITY_MISSING: accepted Goal requires PR/merge/release but canonical Runtime did not inherit release configuration");
  const release = releaseUrl && releaseToken ? new HttpDevelopmentReleaseCapability({ url: releaseUrl, token: releaseToken }) : undefined;
  const stateRoot = join(dirname(compassPath), "self-development");
  const host = new ResidentDevelopmentGoalHost({
    admission,
    jobs: persistence?.jobs ?? new JsonFileDevelopmentJobStore(join(stateRoot, "jobs.json")),
    changeSets: persistence?.changeSets ?? new JsonFileDevelopmentChangeSetStore(join(stateRoot, "change-sets.json")),
    planning: {
      requirementIds: ["CORE-014"],
      baseRevision,
      taskScopeId,
      maxRisk: "medium",
      targetFiles: resolvedTargets,
      contextDigest: createHash("sha256").update(developmentSignalText).digest("hex"),
    },
    stages: {
      builderId: "builder:resident",
      deferMissingVerification: executionScope.localOllama,
      async build({ job, context: runtimeContext, workItemId, beforeWrite }) {
        const workItem = job.workItems.find((item) => item.id === workItemId);
        if (!workItem) throw new Error("resident Builder Work Item is not in the durable Job");
        const tddPhase = workItem.id.endsWith(":test") ? "red" as const : "green" as const;
        if (nodeCases && tddPhase === "red") {
          await beforeWrite?.();
          const identity = stageNodeTest(repositoryRoot, job.baseRevision, nodeCases);
          return createDevelopmentChangeSet({
            changeSetId: job.jobId + ":node-test", jobId: job.jobId, workItemId,
            deviceId: "host-frozen-test", baseRevision: job.baseRevision, changedPaths: [nodeCases.testPath],
            affectedSymbols: [], patchDigest: identity.patchDigest, artifactDigest: identity.artifactDigest,
            evidenceDigest: identity.artifactDigest, tddPhase, tddEvidenceDigest: identity.artifactDigest,
            rollback: { kind: "git-base", reference: job.baseRevision },
          });
        }
        const frozen = boundNodeCases(job, nodeCases);
        const action = {
          id: `${job.jobId}:build:${workItem.id}:attempt:${job.attempts.length + 1}`,
          description: workItem.objective,
          capability: "code.builder",
          risk: "low" as const,
          input: {
            goalId: job.goalId,
            attemptId: `${job.jobId}:attempt:${job.attempts.length + 1}`,
            strategyId: `${job.jobId}:strategy:${job.attempts.length + 1}`,
            objective: workItem.objective,
            files: executionScope.localOllama && process.env.GORIQ_LOCAL_OLLAMA_TDD_PROFILE === "python_add_v1" && tddPhase === "red"
              ? [localOllamaFixtureTestPath] : resolvedTargets,
            baseRevision: job.baseRevision,
            previousFailureSignatures: job.failureSignatures,
            previousStrategyFingerprints: job.rejectedStrategyIds,
            hypothesis: job.attempts.at(-1)?.hypothesis,
            localOnly: executionScope.localOnly,
            tddPhase,
          },
        };
        const preparedWrite = nodeCases && nodeCaseData ? createPreparedLocalWriteCheckpoint({
          stateRoot, workspaces: [repositoryRoot],
          binding: {
            executionContractDigest: createHash("sha256").update(nodeCaseData).digest("hex"),
            goalId: job.goalId, jobId: job.jobId, workItemId,
            attemptId: action.input.attemptId, strategyId: action.input.strategyId,
            phase: tddPhase, baseRevision: job.baseRevision, workspace: repositoryRoot,
            path: nodeCases.sourcePath, model: requiredEnv("GAI_LOCAL_MODEL_NAME"),
          },
        }) : undefined;
        const router = createRuntimeBuilderRouter(process.env, fetch, { beforeWrite, nodeCases: frozen, preparedWrite });
        const result = await router.execute(action, [...runtimeContext, { source: "repository.development-context", summary: `Selected ${repositoryContext.selectedPaths.length} repository files`, data: repositoryContext }]);
        if (!result.ok) throw (result.blocker === "WAITING_FOR_RESOURCE" ? resourceWaitFromEvidence(result.evidence) : null) ?? new Error(result.blocker ?? result.summary);
        const envelope = (result.evidence as { changeSet?: { baseRevision?: string | null; changedPaths?: string[]; patchDigest?: string; candidateRevision?: string; artifactDigest?: string; artifactRef?: string; tddPhase?: "red" | "green"; tddEvidenceDigest?: string; builderId?: string } } | undefined)?.changeSet;
        if (!envelope || envelope.baseRevision !== job.baseRevision || !envelope.patchDigest) throw new Error("resident Builder returned incomplete Change Set evidence");
        return createDevelopmentChangeSet({
          changeSetId: `${job.jobId}:change-set:${tddPhase}:attempt:${job.attempts.length + 1}`,
          jobId: job.jobId,
          workItemId,
          deviceId: envelope.builderId ?? "builder:resident",
          baseRevision: job.baseRevision,
          changedPaths: envelope.changedPaths ?? [],
          affectedSymbols: [],
          patchDigest: envelope.patchDigest,
          candidateRevision: envelope.candidateRevision,
          artifactDigest: envelope.artifactDigest,
          artifactRef: envelope.artifactRef,
          tddPhase: envelope.tddPhase,
          tddEvidenceDigest: envelope.tddEvidenceDigest,
          evidenceDigest: createHash("sha256").update(JSON.stringify(result.evidence ?? null)).digest("hex"),
          rollback: { kind: "git-base", reference: job.baseRevision },
        });
      },
      ...(nodeCases ? {
        async verifyRed({ changeSet }) {
          const observed = readNodeCandidate(repositoryRoot, changeSet.baseRevision, nodeCases, "red");
          if (observed.candidateRevision !== changeSet.candidateRevision
            || observed.artifactDigest !== changeSet.artifactDigest) throw Error("NODE_CASES_RED_NOT_BOUND");
          return verifyNodeRed(repositoryRoot, changeSet.baseRevision, nodeCases);
        },
      } : executionScope.localOllama && process.env.GORIQ_LOCAL_OLLAMA_TDD_PROFILE === "python_add_v1" ? {
        async verifyRed({ changeSet }: { changeSet: { baseRevision: string; artifactDigest: string; candidateRevision: string; changedPaths: string[] } }) {
          const red = runLocalTddVerification(repositoryRoot, changeSet.baseRevision, "red");
          if (!red.ok || !red.evidenceDigest ||
              red.evidence?.artifactSha256 !== changeSet.artifactDigest ||
              red.evidence?.candidateRevision !== changeSet.candidateRevision ||
              changeSet.changedPaths.length !== 1 || changeSet.changedPaths[0] !== localOllamaFixtureTestPath) {
            throw new Error(red.blocker ?? "independent_red_artifact_binding_invalid");
          }
          return { digest: red.evidenceDigest, issuer: red.evidence!.verifierId };
        },
      } : {}),
      async verify({ job, changeSet, plan, goal, context: runtimeContext }) {
        const frozen = boundNodeCases(job, nodeCases);
        const action = {
          id: `${job.jobId}:verify:${changeSet.changeSetId}`,
          description: `Independently verify ${goal.title}`,
          capability: "code.builder",
          risk: "low" as const,
          input: {
            verificationContract: { kind: "repository_checks", profile: "standard", requiredChecks: plan.requiredChecks },
            candidate: { artifactRef: changeSet.artifactRef, changedPaths: changeSet.changedPaths },
            releaseBinding: { builderId: plan.builderId, sourceRevision: plan.sourceRevision, artifactDigest: plan.artifactDigest },
          },
        };
        if (executionScope.localOllama && process.env.GORIQ_LOCAL_OLLAMA_TDD_PROFILE === "python_add_v1") {
          const green = runLocalTddVerification(repositoryRoot, changeSet.baseRevision, "green");
          if (!green.ok || green.evidence?.artifactSha256 !== changeSet.artifactDigest ||
              green.evidence?.candidateRevision !== plan.sourceRevision) return [];
          if (verifierReceipt && verifierPublicKey && existsSync(verifierReceipt)) {
            return readSignedLocalVerifierReceipt({ receiptPath: verifierReceipt,
              publicKeyPem: verifierKeyPem!,
              plan, changeSet, goalId: job.goalId });
          }
          // This narrow Python unit proof cannot be mislabeled as the complete
          // repository-wide lint/typecheck/build/security gate.
          return [{ check: "unit" as const, verifierId: green.evidence!.verifierId,
            sourceRevision: plan.sourceRevision, artifactDigest: plan.artifactDigest,
            status: "passed" as const, recordedAt: green.evidence!.recordedAt }];
        }
        if (executionScope.localOllama) {
          if (frozen) {
            const observed = readNodeCandidate(repositoryRoot, job.baseRevision, frozen, "green");
            if (observed.candidateRevision !== plan.sourceRevision || observed.artifactDigest !== plan.artifactDigest
              || observed.patchDigest !== changeSet.patchDigest) throw Error("NODE_CASES_GREEN_NOT_BOUND");
          }
          if (!verifierReceipt || !verifierPublicKey || !existsSync(verifierReceipt)) return [];
          return readSignedLocalVerifierReceipt({ receiptPath: verifierReceipt,
            publicKeyPem: verifierKeyPem!, plan, changeSet, goalId: job.goalId });
        }
        const result = await verifier.verify({ goal, action, result: { actionId: action.id, ok: true, summary: "Change Set ready for verification" }, context: runtimeContext });
        if (!result.ok) {
          const wait = resourceWaitFromEvidence(result.evidence);
          if (wait) throw wait;
        }
        // The verifier validates complete candidate-bound FAIL sets too. Keep
        // those checks so the existing host can diagnose and plan recovery.
        const evidence = result.evidence as { verificationEvidence?: unknown } | undefined;
        return Array.isArray(evidence?.verificationEvidence) ? evidence.verificationEvidence as never : [];
      },
      async releaseState(input) {
        if (!release) return { connected: false, taskScopeId, taskAuthorization: authorization, protectedConditions: [], classifications: null, pullRequest: null, mainCi: null, deployment: null, postDeploymentEvidence: null };
        const state = await release.state(input);
        return { ...state, taskScopeId, taskAuthorization: authorization };
      },
      ...(release ? { async executeRelease(action: string, input: Parameters<HttpDevelopmentReleaseCapability["execute"]>[1]) { await release.execute(action, input); } } : {}),
    },
  });
  return { runtime: host };
}

async function appendEvent(
  compassPath: string,
  input: Parameters<typeof createGoalBridgeEvent>[0],
): Promise<void> {
  const compass = new CompassStore(compassPath);
  try {
    await new CompassGoalBridgeEventStore(compass).append(createGoalBridgeEvent(input));
  } finally {
    compass.close();
  }
}

async function updateWorkRun(compassPath: string, goalId: string, phase: "RUNNING" | "COMPLETED" | "BLOCKED" | "HUMAN_GATE" | null, reason: string | null, resourceWait?: DevelopmentResourceWait | null, continuationWait?: GoalContinuationWait | null): Promise<boolean> {
  const compass = new CompassStore(compassPath);
  try {
    const store = new CompassWorkRunStore(compass);
    const current = await store.getByGoal(goalId);
    if (!current) throw new Error("Accepted Goal has no durable Work Run");
    if (compass.getState().status === "PAUSED" || ["HUMAN_GATE", "BLOCKED", "COMPLETED", "FAILED"].includes(current.phase)) return false;
    if (!phase && current.nextAction === reason) return true;
    const changed = new Error("WORK_RUN_CHANGED_DURING_EXECUTION");
    try {
      await store.put({ ...current, phase: phase ?? current.phase,
        resourceWait: resourceWait === undefined ? current.resourceWait : resourceWait ?? undefined,
        continuationWait: continuationWait === undefined ? current.continuationWait : continuationWait ?? undefined,
        blockers: phase === "BLOCKED" ? [...new Set([...current.blockers, reason ?? "execution_failed"])] : current.blockers,
        nextAction: phase === "COMPLETED" ? null : reason, updatedAt: new Date().toISOString() }, active => {
        if (compass.getState().status === "PAUSED" || !isDeepStrictEqual(readStoredWorkRun(active, goalId), current)) throw changed;
      });
      return true;
    } catch (error) {
      if (error === changed) return false;
      throw error;
    }
  } finally {
    compass.close();
  }
}

async function checkpointGoalContinuation(compassPath:string,goalId:string):Promise<"queued"|"blocked"|"paused">{
 const compass=new CompassStore(compassPath);
 try{
  if(compass.getState().status==="PAUSED")return "paused";
  const store=new CompassWorkRunStore(compass);
  const current=await store.getByGoal(goalId);
  if(!current||current.phase!=="RUNNING")throw Error("GOAL_CONTINUATION_NOT_RUNNING");
  if(current.resourceWait)throw Error("GOAL_CONTINUATION_CONFLICTS_WITH_RESOURCE_WAIT");
  const next=nextGoalContinuation(current.continuationWait,new Date());
  if(!next){
    await store.put({...current,phase:"BLOCKED",continuationWait:undefined,
      blockers:["goal_continuation_slice_limit"],nextAction:"goal_continuation_slice_limit",
      updatedAt:new Date().toISOString()});
    return "blocked";
  }
  await store.put({...current,phase:"RUNNING",continuationWait:next,
    blockers:[],nextAction:"resume_bounded_goal_chunk",updatedAt:new Date().toISOString()});
  return "queued";
 }finally{compass.close();}
}

async function main(): Promise<"deferred" | void> {
  const goalId = requiredEnv("JARVIS_GOAL_EXECUTION_GOAL_ID");
  const compassPath = requiredEnv("JARVIS_GOAL_EXECUTION_COMPASS_PATH");
  const context = decodeContext(process.env.JARVIS_GOAL_EXECUTION_CONTEXT_B64);
  const decision = executorDecision(goalId);
  let executionWriter: ResidentExecutionWriter | undefined;
  try {
    // One existing writer covers validation, continuation and status writeback.
    // A losing process exits before changing any WorkRun or constructing a Builder.
    executionWriter = await acquireResidentExecutionWriter(`${compassPath}.cognitive-run.lock`, goalId);
    assertTrackedRepairProfileExclusive(process.env);
    const inspectionFlag = process.env.JARVIS_GOAL_EXECUTION_INSPECTION_ONLY?.trim();
    if (inspectionFlag && inspectionFlag !== "1") throw Error("INSPECTION_RESTRICTION_INVALID");
    const inspectionOnly = inspectionFlag === "1";
    if (inspectionOnly && !approvedNextRuntimeReady(process.env)) throw Error("INSPECTION_CONFLICTS_WITH_BOUND_RUNTIME");
    const compass = new CompassStore(compassPath);
    try {
      const current = await new CompassWorkRunStore(compass).getByGoal(goalId);
      if (compass.getState().status === "PAUSED" || !current || isPublicResearchWaitPaused(current) ||
        !["QUEUED", "PLANNING", "RUNNING", "VERIFYING", "RECOVERING"].includes(current.phase)) return "deferred";
      if(current.continuationWait){
        assertGoalContinuation(current.continuationWait);
        if(current.resourceWait)throw Error("GOAL_CONTINUATION_CONFLICTS_WITH_RESOURCE_WAIT");
        if(Date.now()<Date.parse(current.continuationWait.retryAt))return "deferred";
      }
      if (current.resourceWait) {
        if (resourceWaitExhausted(current.resourceWait, new Date())) {
          if (await updateWorkRun(compassPath, goalId, "BLOCKED", "resource_wait_budget_exhausted", null)) {
            await appendEvent(compassPath, { goalId, type: "GOAL_BLOCKED", summary: "resource_wait_budget_exhausted", evidenceRefs: [] });
          }
          return;
        }
        if (Date.now() < Date.parse(current.resourceWait.retryAt)) return "deferred";
      }
    } finally { compass.close(); }
    const goalStore = new CompassStore(compassPath);
    const { completionSource, publicResearch } = await (async () => {
      try {
        const record = goalStore.getGoal();
        if (!record) throw new Error("Compass goal is not set");
        const research = ownerPublicResearchDigest(goalStore.getState().active, goalId);
        try {
          const completionSource = await loadCompletionRuntimeHandoff(process.env, goalId, compassGoalToLoopGoal(record));
          if (!research) return { completionSource };
          const publicResearch = cognitiveHostOptions(process.env).publicResearch;
          if (!publicResearch || completionSource || inspectionOnly) throw new PublicResearchExecutionHold();
          return { completionSource, publicResearch };
        } catch (error) {
          if (research) throw new PublicResearchExecutionHold();
          throw error;
        }
      } finally { goalStore.close(); }
    })();
    // Validate an explicit host handoff before inspecting text for development
    // intent. Invalid handoffs must never fall back to another model/controller.
    if ((completionSource || inspectionOnly || publicResearch) && (process.env.GORIQ_EXECUTION_HOST_MODE === "hosted" || process.env.GORIQ_HOSTED_ROUTING_FILE || process.env.GORIQ_HOSTED_ROUTING_SHA256)) {
      if (publicResearch) throw new PublicResearchExecutionHold();
      throw Error("HOSTED_ROUTING_REQUIRES_RESIDENT_RUNTIME");
    }
    const residentAuthority = createCompassResidentExecutionAuthority({ compassPath });
    const developmentRuntime = completionSource || inspectionOnly || publicResearch ? undefined : configuredDevelopmentRuntime(compassPath, context, residentAuthority.persistence);
    if (developmentRuntime) {
      const result = await executeGoal({ goalId, context, authority: residentAuthority, runtime: developmentRuntime.runtime, writer: executionWriter });
      if (result.reason && result.reason !== "goal_complete") console.error("[goriq-goal-executor]", goalId, result.reason);
      if (!result.executed || result.reason === "paused") return "deferred";
      return;
    }
    if (!await updateWorkRun(compassPath, goalId, "RUNNING", "Execute accepted Goal")) return "deferred";
    const adapter = publicResearch
      ? new CompassGoalExecutionAdapter(compassPath, {}, { publicResearch, useCore: true, writer: executionWriter })
      : completionSource
      ? new CompassGoalExecutionAdapter(compassPath, {}, {}, undefined, completionSource)
      : inspectionOnly
        ? new CompassGoalExecutionAdapter(compassPath, {}, {}, undefined, undefined, { inspectionOnly: true })
        : new CompassGoalExecutionAdapter(compassPath);
    const bridge = new GoalControllerExecutionBridge(adapter);
    const result = await bridge.executeUntilGoalTerminal(decision, { maxRuns: 12, context });
    const report = result.report;
    if (result.reason === "paused") return "deferred";
    const type = result.reason === "goal_complete"
      ? "GOAL_COMPLETED"
      : result.reason === "human_gate"
        ? "HUMAN_REQUIRED"
        : result.reason === "blocked" || result.reason === "retry_exhausted"
          ? "GOAL_BLOCKED"
          : "IMPORTANT_UPDATE";
    if(result.reason==="goal_continuation_budget_exhausted"){
      const checkpoint=await checkpointGoalContinuation(compassPath,goalId);
      if(checkpoint==="paused")return "deferred";
      await appendEvent(compassPath,{goalId,type:checkpoint==="blocked"?"GOAL_BLOCKED":"IMPORTANT_UPDATE",
        summary:checkpoint==="blocked"?"goal_continuation_slice_limit":"goal_continuation_checkpointed",evidenceRefs:[]});
      return;
    }
    const phase=goalExecutionPhase(result.reason);
    // The research adapter persisted this wait with its authority guard in
    // the transaction. Replacing it here could race a subsequent owner stop.
    const researchWaitPersisted = publicResearch && report?.resourceWait?.reason === PUBLIC_RESEARCH_RETRY_REASON;
    if (!researchWaitPersisted && !await updateWorkRun(compassPath,goalId,phase,result.reason??report?.stopReason??"goal_execution_incomplete",report?.resourceWait??null,null)) return;
    await appendEvent(compassPath, {
      goalId,
      type,
      summary: result.reason ?? report?.stopReason ?? "goal_execution_updated",
      evidenceRefs: [],
    });
    if (result.reason && result.reason !== "goal_complete") {
      console.error("[goriq-goal-executor]", goalId, result.reason);
    }
  } catch (error) {
    if (error instanceof ResidentDevelopmentSequenceExpired && (process.env.GORIQ_TRACKED_REPAIR_MANIFEST_FILE || process.env.GORIQ_TRACKED_REPAIR_SEQUENCE_FILE)) {
      if (process.env.JARVIS_GOAL_EXECUTION_RECEIPT_WAKE === "1") return "deferred";
      console.error("[goriq-goal-executor]", goalId, error.message);
      process.exitCode = 1;
      return;
    }
    // The losing process is not the owner. It must not overwrite the live
    // executor's WorkRun, resource wait or terminal result with BLOCKED.
    if (error instanceof ResidentExecutionBusyError) {
      // Distinct transient status: the losing process changes no WorkRun,
      // allowing only the Broker to recheck current Goal and retry boundedly.
      process.exitCode = 75;
      return;
    }
    if (!executionWriter) {
      console.error("[goriq-goal-executor]", goalId, "execution_writer_unavailable");
      process.exitCode = 1;
      return;
    }
    if (error instanceof PublicResearchExecutionHold) {
      await updateWorkRun(compassPath, goalId, null, error.message);
      return;
    }
    if (error instanceof ResourceWaitError) {
      const compass = new CompassStore(compassPath);
      try {
        const current = await new CompassWorkRunStore(compass).getByGoal(goalId);
        if (!current) throw new Error("Accepted Goal has no durable Work Run");
        const exhausted = current.resourceWait && resourceWaitExhausted(current.resourceWait, new Date());
        const wait = exhausted ? null : nextResourceWait(current.resourceWait, error.outcome, new Date());
        await updateWorkRun(compassPath, goalId, exhausted ? "BLOCKED" : "RUNNING", exhausted ? "resource_wait_budget_exhausted" : "resource_wait:" + error.outcome.reason, wait, null);
        await appendEvent(compassPath, { goalId, type: exhausted ? "GOAL_BLOCKED" : "IMPORTANT_UPDATE", summary: exhausted ? "resource_wait_budget_exhausted" : "resource_wait", evidenceRefs: [] });
      } finally { compass.close(); }
      return;
    }
    try {
      await updateWorkRun(compassPath, goalId, "BLOCKED", error instanceof Error ? error.message : "execution_failed", null, null);
      await appendEvent(compassPath, {
        goalId,
        type: "GOAL_BLOCKED",
        summary: "execution_failed",
        evidenceRefs: [],
      });
    } catch {
      // The original execution failure remains authoritative.
    }
    console.error("[goriq-goal-executor]", goalId, error instanceof Error ? error.message : "execution_failed");
    process.exitCode = 1;
  } finally {
    await executionWriter?.release();
  }
}

const outcome = await main();
if (outcome === "deferred" && process.env.JARVIS_GOAL_EXECUTION_RECEIPT_WAKE === "1") {
  process.exitCode = RECEIPT_WAKE_DEFERRED_EXIT_CODE;
}
