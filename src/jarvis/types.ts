import type { WorkerResourceRequirements, WorkerThermalState } from "../gai/worker-runtime.ts";

export const JARVIS_MAX_NODES = 100;

export type JarvisNodeKind = "android" | "ios" | "windows" | "macos" | "linux" | "cloud";
export type JarvisConnectionMode = "full-online" | "lan-only" | "mobile-offline" | "pc-offline" | "full-offline";
export type JarvisNodeStatus = "ready" | "busy" | "offline" | "locked" | "needs-human" | "disabled";
export type JarvisTaskStatus =
  | "queued"
  | "leased"
  | "running"
  | "waiting-connectivity"
  | "waiting-human"
  | "completed"
  | "failed"
  | "cancelled";

export type JarvisCapability =
  | "browser"
  | "open-url"
  | "open-app"
  | "launch-settings"
  | "device-status"
  | "show-notification"
  | "lock-device"
  | "reboot"
  | "device-owner"
  | "ui-automation"
  | "self-update"
  | "filesystem"
  | "windows-tooling"
  | "camera"
  | "gps"
  | "bluetooth"
  | "local-model"
  | "speech-to-text"
  | "text-to-speech"
  | "gpu"
  | "remote-view"
  | "remote-control"
  | "wake-device"
  | "background-worker"
  | "long-running";

export interface JarvisNodePolicy {
  allowPaidServices: false;
  allowDestructiveActions: boolean;
  allowExternalPublication: boolean;
  allowRemoteControl: boolean;
  requireHumanForLockedDevice: boolean;
}

export interface JarvisAndroidNodeContractV1 {
  schemaVersion: 1;
  platform: "android";
  architecture: string | null;
  executionModes: Array<"foreground" | "background-scheduled" | "deferred">;
  networkRequirement: "offline-capable";
  persistence: {
    localState: boolean;
    checkpointResume: boolean;
    offlineQueue: boolean;
  };
  migration: {
    supported: Array<"RESTARTABLE" | "PINNED">;
    checkpointResume: boolean;
    sideEffectingFencing: boolean;
  };
  security: {
    credentialIsolation: boolean;
    taskScopedAuthorization: boolean;
  };
  constraints: {
    residentExecution: false;
    lockedUiRequiresHuman: true;
  };
  resources: {
    cpuCores?: number;
    memoryAvailableMb?: number;
    freeStorageMb?: number;
    batteryPercent?: number;
    charging?: boolean;
    network?: "wifi" | "cellular" | "lan" | "offline";
  };
  checkedAt: string;
}

export interface JarvisNodeTelemetry {
  remoteProtocol?: number;
  androidApi?: number;
  batteryPercent?: number;
  charging?: boolean;
  temperatureC?: number;
  freeStorageMb?: number;
  cpuLoadPercent?: number;
  gpuLoadPercent?: number;
  memoryAvailableMb?: number;
  cpuAvailable?: boolean;
  gpuAvailable?: boolean;
  onExternalPower?: boolean;
  thermalState?: WorkerThermalState;
  dataLocalityKeys?: string[];
  network?: "wifi" | "cellular" | "lan" | "offline";
  deviceOwner?: boolean;
  adminActive?: boolean;
  accessibilityEnabled?: boolean;
  locked?: boolean;
  screenInteractive?: boolean;
  checkedAt: string;
}

export interface JarvisNode {
  id: string;
  label: string;
  kind: JarvisNodeKind;
  status: JarvisNodeStatus;
  capabilities: JarvisCapability[];
  policy: JarvisNodePolicy;
  telemetry: JarvisNodeTelemetry;
  nodeContract?: JarvisAndroidNodeContractV1;
  pcAuthority?: {
    version: 1;
    approvalIssue: number;
    goalIssue: number;
    roles: Array<"Executor" | "Storage" | "Verifier" | "Coordinator">;
    capabilityCeiling: JarvisCapability[];
  };
  enrollment: "quick" | "full";
  fleetNumber?: number;
  group?: string;
  lastSeenAt: string;
}

export interface JarvisTask {
  id: string;
  idempotencyKey: string;
  type: string;
  payload: Record<string, unknown>;
  status: JarvisTaskStatus;
  requiredCapabilities: JarvisCapability[];
  preferredKinds?: JarvisNodeKind[];
  resourceRequirements?: WorkerResourceRequirements;
  priority: "urgent" | "high" | "normal" | "low" | "background";
  requiresOnline: boolean;
  targetNodeId?: string;
  assignedNodeId?: string;
  leaseUntil?: string;
  /** Latest server dispatch time for bounded preparation; never retries input. */
  dispatchBefore?: string;
  attempts: number;
  maxAttempts: number;
  createdAt: string;
  updatedAt: string;
}

export const ANDROID_STATUS_WINDOW_MS = 60_000;

export function isUntargetedAndroidStatus(task: Pick<JarvisTask, "type" | "targetNodeId" | "preferredKinds">): boolean {
  return task.type === "device-status" && !task.targetNodeId
    && task.preferredKinds?.length === 1 && task.preferredKinds[0] === "android";
}

export function jarvisDispatchDeadline(task: JarvisTask): number | undefined {
  if (task.dispatchBefore) return Date.parse(task.dispatchBefore);
  if (isUntargetedAndroidStatus(task)) {
    // Older Brokers saved the same request without a deadline.
    return Date.parse(task.createdAt) + ANDROID_STATUS_WINDOW_MS;
  }
}

export interface JarvisConnectionSnapshot {
  mobileOnline: boolean;
  pcOnline: boolean;
  sameLanAvailable: boolean;
}

export interface JarvisRouteDecision {
  mode: JarvisConnectionMode;
  transport: "internet" | "lan" | "local" | "queue";
  canExecuteOnlineTasks: boolean;
  shouldQueueRemoteWork: boolean;
}

export interface JarvisEnrollmentToken {
  token: string;
  mode: "quick" | "full" | "fleet";
  expiresAt: string;
  maxDevices: number;
  usedDevices: number;
  group?: string;
}

export interface JarvisTakeoverSession {
  id: string;
  nodeId: string;
  taskId?: string;
  status: "requested" | "active" | "resolved" | "cancelled";
  reason: string;
  lastAction?: string;
  currentUrl?: string;
  appName?: string;
  screenshotRef?: string;
  createdAt: string;
  updatedAt: string;
}
