import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateResumeBinding, validateResumeSource, validateCompletionActivation, prepareCompletionConfiguration, validateCompletionSource } from '../src/jarvis/completion-native-activation.ts';

const approval = JSON.parse(readFileSync('docs/authorizations/1858-native-activation.json', 'utf8'));
const now = new Date('2026-10-23T12:00:00Z');
const revision = 'b'.repeat(40);
const old = 'a49c458d69a28c0266be8fcad5b26253e5ed8d75';
const current = { version: 1, commit: old, releaseRoot: `C:\\Users\\qq113\\JARVIS\\releases\\${old}`, environment: { TOKEN: 'fixture-existing', JARVIS_DB_PATH: 'fixture' }, extra: { preserve: true } };
test('activation binds the reviewed Issue1858 PR merge, never an unrelated later main', () => {
  const proof = { number: 1863, merged: true, merge_commit_sha: revision, base: { ref: 'main', repo: { full_name: 'haji84/AI-' } }, head: { ref: 'codex/1858-native-console-host', repo: { full_name: 'haji84/AI-' } } };
  assert.doesNotThrow(() => validateCompletionSource(proof, revision));
  for (const change of [{ number: 1861 }, { merged: false }, { merge_commit_sha: old }, { head: { ...proof.head, ref: 'other' } }, { base: { ...proof.base, ref: 'other' } }, { head: { ...proof.head, repo: { full_name: 'other/AI-' } } }]) {
    assert.throws(() => validateCompletionSource({ ...proof, ...change }, revision));
  }
  assert.throws(() => validateCompletionSource(proof, 'c'.repeat(40)));
  assert.throws(() => validateCompletionSource(null, revision));
});
test('1858 scope accepts owner response only within separate forward and recovery deadlines', () => {
  assert.equal(validateCompletionActivation(approval, 'forward', now).issue, 1858);
  assert.throws(() => validateCompletionActivation(approval, 'forward', new Date('2026-10-23T14:30:00Z')));
  assert.equal(validateCompletionActivation(approval, 'recovery', new Date('2026-10-23T14:40:00Z')).issue, 1858);
  assert.throws(() => validateCompletionActivation(approval, 'recovery', new Date('2026-10-23T14:59:59Z')));
  assert.throws(() => validateCompletionActivation(approval, 'forward', new Date('2026-10-23T10:00:00Z')));
});
test('different issue, owner, proposal, operation, or extended deadline never reuse the gate', () => {
  for (const change of [{ issue: 1662 }, { issue: 1787 }, { ownerSid: 'S-1-1-0' }, { proposalSha256: 'a'.repeat(64) },
    { operation: 'root-acl' }, { expiresAt: '2026-10-24T14:59:59Z' }, { forwardUntil: '2026-10-23T14:40:00Z' }, { unexpected: true }, { ownerResponse: '' }]) {
    assert.throws(() => validateCompletionActivation({ ...approval, ...change }, 'forward', now));
  }
});
test('configuration only updates the exact native revision and release root', () => {
  const next = prepareCompletionConfiguration(current, revision, approval, now);
  assert.deepEqual(next, { ...current, commit: revision, releaseRoot: `C:\\Users\\qq113\\JARVIS\\releases\\${revision}` });
  next.environment.TOKEN = 'changed';
  assert.equal(current.environment.TOKEN, 'fixture-existing');
  assert.throws(() => prepareCompletionConfiguration({ ...current, commit: revision }, revision, approval, now));
  assert.throws(() => prepareCompletionConfiguration({ ...current, releaseRoot: current.releaseRoot.replace('qq113', 'another') }, revision, approval, now));
  assert.throws(() => prepareCompletionConfiguration(current, old, approval, now));
  assert.throws(() => prepareCompletionConfiguration(current, '../escape', approval, now));
});

test('681 is bound to one owner instruction, machine, reviewed merge and separate recovery window', () => {
  const binding = { ...{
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
  }, pr: 2003, head: 'd'.repeat(40), sourceRevision: revision, helperSha256: 'e'.repeat(64) };
  const time = new Date(binding.approvedAt);
  const check = (patch: object, phase: 'forward' | 'recovery' = 'forward', at = time) =>
    validateResumeBinding({ ...binding, ...patch }, revision, binding.helperSha256, phase, at);
  const scope = check({});
  for (const change of [{ issue: 1858 }, { pr: 2002 }, { nodeId: 'mac' }, { ownerInstructionSha256: old }, { sourceRevision: old },
    { base: old }, { helperSha256: 'b'.repeat(64) }, { expiresAt: '2099-01-01' }, { extra: true }]) assert.throws(() => check(change));
  assert.throws(() => check({}, 'forward', new Date(time.getTime() - 1)));
  assert.throws(() => check({}, 'forward', new Date(binding.forwardUntil)));
  assert.doesNotThrow(() => check({}, 'recovery', new Date(binding.forwardUntil)));
  assert.throws(() => check({}, 'recovery', new Date(binding.expiresAt)));
  const repo = { full_name: binding.repository };
  const proof = { number: binding.pr, merged: true, merge_commit_sha: revision, base: { ref: 'main', repo },
    head: { ref: 'codex/681-mac-signing-readonly', sha: binding.head, repo } };
  const parents = [binding.base, binding.head];
  assert.doesNotThrow(() => validateResumeSource(proof, scope, parents));
  for (const patch of [{ number: 2004 }, { merged: false }, { merge_commit_sha: old }, { head: { ...proof.head, sha: old } },
    { head: { ...proof.head, repo: { full_name: 'other/AI-' } } }]) assert.throws(() => validateResumeSource({ ...proof, ...patch }, scope, parents));
  assert.throws(() => validateResumeSource(proof, scope, [old, binding.head]));
});
