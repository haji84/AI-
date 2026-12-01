import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import test from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { requireMacReleaseCi } from '../scripts/goriq-mac-private-release-staging.mjs';

const revision = 'a'.repeat(40);
const other = 'b'.repeat(40);
const ci = {
  id: 1234, run_attempt: 2, name: 'CI', path: '.github/workflows/ci.yml',
  head_sha: revision, head_branch: 'main', event: 'push', status: 'completed', conclusion: 'success',
};

function metadata({ main = revision, runs = [ci], unavailable = false } = {}) {
  return async (url, options) => {
    assert.equal(options.redirect, 'error');
    assert.equal(new URL(url).origin, 'https://api.github.com');
    const base = 'https://api.github.com/repos/haji84/AI-/';
    if (url === base + 'git/ref/heads/main') {
      return globalThis.Response.json({ object: { sha: main } });
    }
    assert.equal(url, base + 'actions/workflows/ci.yml/runs?event=push&branch=main&head_sha=' + revision + '&per_page=1');
    return unavailable ? new globalThis.Response(null, { status: 503 }) : globalThis.Response.json({ workflow_runs: runs });
  };
}

test('staging verifies latest successful CI on the precise current main revision', async () => {
  assert.deepEqual(await requireMacReleaseCi(revision, metadata()), { runId: 1234, attempt: 2 });
});

test('staging rejects a main update observed after successful CI is read', async () => {
  let mainReads = 0;
  await assert.rejects(requireMacReleaseCi(revision, (url, options) => {
    if (url.endsWith('/git/ref/heads/main') && ++mainReads === 2) {
      return metadata({ main: other })(url, options);
    }
    return metadata()(url, options);
  }), /MAC_RELEASE_STALE_MAIN/);
});

for (const [label, fixture] of [
  ['superseded revision', { main: other }],
  ['unavailable metadata', { unavailable: true }],
  ['wrong revision', { runs: [{ ...ci, head_sha: other }] }],
  ['PR check', { runs: [{ ...ci, event: 'pull_request' }] }],
  ['different workflow', { runs: [{ ...ci, path: '.github/workflows/other.yml' }] }],
  ['failed latest attempt with older green run', { runs: [{ ...ci, conclusion: 'failure' }, ci] }],
  ['pending latest attempt with older green run', { runs: [{ ...ci, status: 'in_progress' }, ci] }],
  ['missing CI', { runs: [] }],
]) {
  test(`staging rejects ${label}`, async () => {
    await assert.rejects(requireMacReleaseCi(revision, metadata(fixture)), /MAC_RELEASE_/);
  });
}

test('the owner-invoked staging command rejects activation arguments', () => {
  const entry = fileURLToPath(new URL('../scripts/goriq-mac-private-release-staging.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [entry, '--apply', revision], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /MAC_RELEASE_USAGE/);
});

test('the staging command rejects an externally supplied destination without writing to it', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'mac-release-destination-'));
  t.after(() => rm(directory, { recursive: true }));
  const entry = fileURLToPath(new URL('../scripts/goriq-mac-private-release-staging.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [entry, revision, directory], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /MAC_RELEASE_USAGE/);
  assert.deepEqual(await readdir(directory), []);
});
