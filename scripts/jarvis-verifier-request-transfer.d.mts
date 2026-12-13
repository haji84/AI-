/** Host-selected detached worktree. Acceptance and signature checks stay in the calling Resident. */
export function stageTrackedIntegration(packet: unknown, destination: string, beforeWrite: () => Promise<void>, assertCurrent: () => void): Promise<void>;
