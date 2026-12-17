export interface CompletionActivationApproval {
  version: 1; issue: 1858; operation: 'five-target-acl-and-native-cutover';
  ownerSid: string; ownerResponse: string; questionItem: string; proposalSha256: string;
  approvedAt: string; forwardUntil: string; expiresAt: string;
}
const fields = ['version', 'issue', 'operation', 'ownerSid', 'ownerResponse', 'questionItem', 'proposalSha256', 'approvedAt', 'forwardUntil', 'expiresAt'];
export function validateCompletionSource(value: unknown, revision: string): void {
  const proof = value as { number?: number; merged?: boolean; merge_commit_sha?: string; base?: { ref?: string; repo?: { full_name?: string } }; head?: { ref?: string; repo?: { full_name?: string } } } | null;
  if (!/^[a-f0-9]{40}$/.test(revision) || proof?.number !== 1863 || proof.merged !== true || proof.merge_commit_sha !== revision ||
    proof.base?.ref !== 'main' || proof.base.repo?.full_name !== 'haji84/AI-' ||
    proof.head?.ref !== 'codex/1858-native-console-host' || proof.head.repo?.full_name !== 'haji84/AI-') throw Error('COMPLETION_NATIVE_SOURCE_REJECTED');
}
export function validateCompletionActivation(value: unknown, phase: 'forward' | 'recovery', now = new Date()): CompletionActivationApproval {
  const a = value as CompletionActivationApproval;
  if (!a || typeof a !== 'object' || Object.keys(a).length !== fields.length || Object.keys(a).some(k => !fields.includes(k)) ||
    a.version !== 1 || a.issue !== 1858 || a.operation !== 'five-target-acl-and-native-cutover' ||
    a.ownerSid !== 'S-1-5-21-3241814747-1938433149-1705921193-1004' ||
    a.ownerResponse !== 'この限定範囲の実装・権限修復・常用反映を承認する' ||
    a.questionItem !== 'call_d6ff976d41c642de923b5e70cd50164a:0' ||
    a.proposalSha256 !== 'b1bfc50a28f7fd65b4c8819ae3da10f98e4739b217abb9115430d04a105866a7' ||
    a.approvedAt !== '2026-10-23T11:16:26Z' || a.forwardUntil !== '2026-10-23T14:30:00Z' || a.expiresAt !== '2026-10-23T14:59:59Z' ||
    !['forward', 'recovery'].includes(phase) || !Number.isFinite(now.getTime()) ||
    now.getTime() < Date.parse(a.approvedAt) || now.getTime() >= Date.parse(phase === 'forward' ? a.forwardUntil : a.expiresAt)) {
    throw Error('COMPLETION_NATIVE_APPROVAL_REQUIRED');
  }
  return structuredClone(a);
}
export function prepareCompletionConfiguration<T extends { version: number; commit: string; releaseRoot: string; environment: Record<string, unknown> }>(current: T, revision: string, approval: unknown, now = new Date()): T {
  validateCompletionActivation(approval, 'forward', now);
  const old = 'a49c458d69a28c0266be8fcad5b26253e5ed8d75';
  const root = 'C:\\Users\\qq113\\JARVIS\\releases\\';
  if (current.version !== 1 || current.commit !== old || current.releaseRoot !== root + old ||
    !/^[a-f0-9]{40}$/.test(revision) || revision === old || !current.environment ||
    typeof current.environment !== 'object' || Array.isArray(current.environment)) throw Error('COMPLETION_NATIVE_CONFIGURATION_REJECTED');
  return { ...structuredClone(current), commit: revision, releaseRoot: root + revision };
}

// New owner approval, separate from the expired #1858 activation and its recovery.
// The exact post-merge binding is local. Never infer approval from branch or CI alone.
const resumeScope = {
  "version": 1,
  "issue": 681,
  "repository": "haji84/AI-",
  "scopeId": "issue:681",
  "operation": "five-target-acl-and-native-cutover",
  "nodeId": "zbook",
  "base": "083f5c1e41074dd98c20d2006abc417cf10e888e",
  "ownerInstructionSha256": "c0d703071bc47e0a7928d2481b02f926ce837da2a9fc962348c95daf3bc03739",
  "approvedAt": "2026-12-17T14:39:20.626Z",
  "forwardUntil": "2026-12-18T13:39:20.626Z",
  "expiresAt": "2026-12-18T14:39:20.626Z"
} as const;
type ResumeBinding = typeof resumeScope & { pr: number; head: string; sourceRevision: string; helperSha256: string };
export function validateResumeBinding(value: unknown, revision: string, helperSha256: string,
  phase: 'forward' | 'recovery', now = new Date()): ResumeBinding {
  const a = value as ResumeBinding;
  if (!a || typeof a !== 'object' || Object.keys(a).length !== Object.keys(resumeScope).length + 4 ||
    Object.entries(resumeScope).some(([k, v]) => a[k as keyof typeof resumeScope] !== v) ||
    !Number.isSafeInteger(a.pr) || a.pr <= 2002 || typeof a.head !== 'string' || !/^[a-f0-9]{40}$/.test(a.head) ||
    !/^[a-f0-9]{40}$/.test(revision) || a.sourceRevision !== revision || !/^[a-f0-9]{64}$/.test(helperSha256) ||
    a.helperSha256 !== helperSha256 || !['forward', 'recovery'].includes(phase) || !Number.isFinite(now.getTime()) ||
    now.getTime() < Date.parse(a.approvedAt) || now.getTime() >= Date.parse(phase === 'forward' ? a.forwardUntil : a.expiresAt)) {
    throw Error('RESUME_BINDING_REJECTED');
  }
  return structuredClone(a);
}
export function validateResumeSource(value: unknown, binding: ResumeBinding, parents: string[]): void {
  type Branch = { ref?: string; sha?: string; repo?: { full_name?: string } };
  const proof = value as { number?: number; merged?: boolean; merge_commit_sha?: string; base?: Branch; head?: Branch };
  if (proof?.number !== binding.pr || proof.merged !== true || proof.merge_commit_sha !== binding.sourceRevision ||
    proof.base?.ref !== 'main' || proof.base.repo?.full_name !== binding.repository ||
    proof.head?.ref !== 'codex/681-mac-signing-readonly' || proof.head.repo?.full_name !== binding.repository ||
    proof.head.sha !== binding.head || parents.length !== 2 || parents[0] !== binding.base || parents[1] !== binding.head) {
    throw Error('RESUME_SOURCE_REJECTED');
  }
}
