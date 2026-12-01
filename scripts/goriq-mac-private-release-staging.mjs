import { execFile } from 'node:child_process';
import { lstat, mkdir, mkdtemp, unlink, writeFile } from 'node:fs/promises';
import { userInfo } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import {
  buildDashboardArtifacts, pathGuard, sealDashboardRelease, verifyNodeExecutable,
} from './goriq-mac-private-dashboard-native.mjs';

const sha = /^[a-f0-9]{40}$/;
const github = 'https://api.github.com/repos/haji84/AI-/';
const runFile = promisify(execFile);

export async function requireMacReleaseCi(revision, request = fetch) {
  if (!sha.test(revision ?? '')) throw Error('MAC_RELEASE_USAGE');
  async function read(endpoint) {
    try {
      const response = await request(github + endpoint, {
        headers: { Accept: 'application/vnd.github+json' },
        redirect: 'error', signal: AbortSignal.timeout(15_000),
      });
      if (response.ok) return await response.json();
    } catch {
      // The public metadata capability is required; report only the failure class.
    }
    throw Error('MAC_RELEASE_METADATA_UNAVAILABLE');
  }
  async function checkMain() {
    if ((await read('git/ref/heads/main'))?.object?.sha !== revision) throw Error('MAC_RELEASE_STALE_MAIN');
  }
  await checkMain();
  const runs = await read('actions/workflows/ci.yml/runs?event=push&branch=main&head_sha=' + revision + '&per_page=1');
  const ci = Array.isArray(runs?.workflow_runs) ? runs.workflow_runs[0] : null;
  if (ci?.name !== 'CI' || ci.path !== '.github/workflows/ci.yml' || ci.head_sha !== revision ||
      ci.head_branch !== 'main' || ci.event !== 'push' || ci.status !== 'completed' || ci.conclusion !== 'success' ||
      !Number.isSafeInteger(ci.id) || ci.id < 1 || !Number.isSafeInteger(ci.run_attempt) || ci.run_attempt < 1) {
    throw Error('MAC_RELEASE_EXACT_MAIN_CI_REQUIRED');
  }
  await checkMain();
  return { runId: ci.id, attempt: ci.run_attempt };
}

async function stage(revision) {
  if (process.platform !== 'darwin' || process.arch !== 'arm64' || !process.getuid() || process.version !== 'v24.19.0') {
    throw Error('MAC_RELEASE_TOOLCHAIN_REQUIRED');
  }
  process.umask(0o077);
  await verifyNodeExecutable(process.execPath);
  const firstCi = await requireMacReleaseCi(revision);

  const ownerHome = userInfo().homedir;
  const stageRoot = join(ownerHome, '.goriq-private-release-staging');
  await pathGuard(stageRoot, { secret: true, allowAbsent: true });
  await mkdir(stageRoot, { mode: 0o700 }).catch(error => {
    if (error.code !== 'EEXIST') throw error;
  });
  const root = await pathGuard(stageRoot, { secret: true });
  if (!root?.isDirectory() || (root.mode & 0o077)) throw Error('MAC_RELEASE_PRIVATE_STAGE_REQUIRED');
  const attempt = await mkdtemp(join(stageRoot, 'release-' + revision.slice(0, 12) + '-'));
  const release = join(attempt, 'release');
  const seal = join(attempt, 'release-' + revision + '.seal.json');
  const buildHome = join(attempt, 'home');
  const temp = join(attempt, 'tmp');
  await Promise.all([release, buildHome, temp].map(directory => mkdir(directory, { mode: 0o700 })));
  const env = {
    PATH: dirname(process.execPath) + ':/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin',
    HOME: buildHome, TMPDIR: temp, CI: 'true', NO_COLOR: '1', NEXT_TELEMETRY_DISABLED: '1',
    COREPACK_HOME: join(ownerHome, '.cache', 'node', 'corepack'), COREPACK_ENABLE_NETWORK: '0',
    COREPACK_DEFAULT_TO_LATEST: '0', COREPACK_ENABLE_AUTO_PIN: '0', GIT_NO_REPLACE_OBJECTS: '1',
    GIT_ATTR_NOSYSTEM: '1', GIT_CONFIG_NOSYSTEM: '1',
  };
  async function run(step, command, args, cwd = release, timeout = 60_000) {
    try {
      return (await runFile(command, args, { cwd, env, timeout, maxBuffer: 4 * 1024 * 1024 })).stdout;
    } catch (error) {
      await writeFile(join(attempt, step + '.log'), String(error.stdout ?? '') + '\n' + String(error.stderr ?? ''),
        { mode: 0o600 });
      throw Error('MAC_RELEASE_' + step);
    }
  }

  const archive = join(attempt, 'source.tar');
  const attributes = (await run('GIT_ATTRIBUTES', '/usr/bin/git',
    ['rev-parse', '--path-format=absolute', '--git-path', 'info/attributes'], process.cwd())).trim();
  const localAttributes = await lstat(attributes).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (localAttributes) throw Error('MAC_RELEASE_LOCAL_ATTRIBUTES');
  await run('ARCHIVE', '/usr/bin/git',
    ['-c', 'core.attributesFile=/dev/null', 'archive', '--format=tar', '--output=' + archive, revision], process.cwd());
  await run('EXTRACT', '/usr/bin/tar', ['-xf', archive]);
  await unlink(archive);
  if ((await run('PNPM_VERSION', 'pnpm', ['--version'])).trim() !== '11.19.0') {
    throw Error('MAC_RELEASE_PNPM_VERSION_REQUIRED');
  }
  await run('INSTALL', 'pnpm', ['install', '--frozen-lockfile', '--offline', '--frozen-store',
    '--store-dir', join(ownerHome, 'Library', 'pnpm', 'store', 'v11'), '--package-import-method', 'copy'], release, 300_000);
  await buildDashboardArtifacts({ release, env });
  const manifest = await sealDashboardRelease({ release, revision, seal, node: process.execPath });
  const ci = await requireMacReleaseCi(revision);
  if (ci.runId !== firstCi.runId || ci.attempt !== firstCi.attempt) throw Error('MAC_RELEASE_CI_CHANGED');

  const receipt = { revision, ci, release, seal, ...manifest, stagingOnly: true };
  await writeFile(join(attempt, 'staged.json'), JSON.stringify(receipt) + '\n', { flag: 'wx', mode: 0o600 });
  return receipt;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const revision = process.argv[2];
  const work = process.argv.length === 3 && sha.test(revision)
    ? stage(revision) : Promise.reject(Error('MAC_RELEASE_USAGE'));
  work.then(receipt => console.log(JSON.stringify(receipt))).catch(error => {
    console.error(/^MAC_RELEASE_[A-Z_]+$/.test(error?.message) ? error.message : 'MAC_RELEASE_STAGING_FAILED');
    process.exitCode = 1;
  });
}
