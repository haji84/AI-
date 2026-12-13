// Trusted host calls only. Never accept approvals, file locations, credentials
// or a public-key fingerprint from the model or from the transport.
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { execFileSync } from "node:child_process";
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { userInfo } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { assertResidentAuthority } from "../src/orchestrator/resident-execution-authority.ts";
import { residentDevelopmentGoalDigest } from "../src/orchestrator/resident-development-sequence.ts";
import { assertExternalRuntimePath, readBoundedRuntimeFile } from "../src/orchestrator/resident-runtime-files.ts";
import { pathGuard } from "./goriq-mac-private-dashboard-native.mjs";
import { createGitHubResidentExecutionAuthority } from "./goriq-github-resident-authority.ts";
import { assertVerifierPublicKey, checkVerifierPeer, deliverOnce, transferName } from "./jarvis-verifier-taildrop.mjs";

const denied = "VERIFIER_ENROLLMENT_REFUSED";
const digest = s => typeof s === "string" && /^[a-f0-9]{64}$/.test(s);
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const uid = id => Number.isSafeInteger(id) && id >= 501;
const pem = key => Buffer.from(key.export({ type:"spki", format:"pem" }));
const exclusive = { flag:"wx", mode:0o600, flush:true };

// The host independently checks the Builder and runner UIDs, machine identity,
// trusted installation, approval record, budget and precise grant on every use.
// The public audit URL is an identifier only. Reading it never grants access.
export async function enrollmentGuard({ stores, authorityPath, grant, assertApproved, workspaces, signal }) {
  const scope = Object.freeze(globalThis.structuredClone(grant));
  const start = Date.parse(scope?.notBefore), end = Date.parse(scope?.expiresAt);
  assert.ok(scope && typeof scope.approval === "string" && stores && isAbsolute(authorityPath) && typeof assertApproved === "function"
    && workspaces?.length && workspaces.every(isAbsolute)
    && /^https:\/\/github\.com\/haji84\/AI-\/issues\/1984#issuecomment-[1-9]\d*$/.test(scope.approval)
    && scope.taskScopeId === "issue:1984" && scope.maxJobs === 1 && scope.maxCandidates === 2
    && scope.keyPairs === 1 && scope.additionalApiYen === 0 && scope.deploy === false
    && start < end && end - start <= 7200000 && new Date(start).toISOString() === scope.notBefore
    && new Date(end).toISOString() === scope.expiresAt && digest(scope.goalDigest)
    && digest(scope.operatorDevice) && digest(scope.builderDevice) && scope.operatorDevice !== scope.builderDevice
    && [scope.operatorUid,scope.builderUid,scope.runnerUid].every(uid)
    && ![scope.builderUid,scope.runnerUid].includes(scope.operatorUid)
    && typeof scope.goalId === "string" && scope.goalId && typeof scope.runId === "string" && scope.runId
    && typeof scope.verifierId === "string" && /^[A-Za-z0-9_.:-]{1,128}$/.test(scope.verifierId)
    && scope.verifierId !== "ci-host-signer", denied);
  const current = () => {
    signal?.throwIfAborted();
    assert.ok(start <= Date.now() && Date.now() < end, "VERIFIER_ENROLLMENT_EXPIRED");
  };
  current();
  // Open only the existing authenticated import. Never bootstrap authority
  // from the issue, grant, inbox or a local copy of a handoff.
  const authority = await createGitHubResidentExecutionAuthority({stores,authorityPath});
  const read = async () => {
    current();
    await authority.assertFence();
    const state = await authority.read(scope.goalId);
    assertResidentAuthority(state);
    assert.ok(state.goalId === scope.goalId && state.run.goalId === scope.goalId && state.run.runId === scope.runId
      && residentDevelopmentGoalDigest(state.goal) === scope.goalDigest && !state.run.blockers.length
      && state.run.completedJobs === 0 && state.run.recoveryCount === 0 && [1,null].includes(state.run.totalJobs)
      && !state.run.resourceWait && !state.run.continuationWait
      && ["QUEUED","PLANNING","RUNNING"].includes(state.run.phase), denied);
    assert.equal((await authority.persistence.jobs.getByGoal(scope.goalId)).length,0,denied);
    return state;
  };
  return { scope, async check(operation, publicKeySha256) {
    const before = globalThis.structuredClone(await read());
    assert.equal(await assertApproved({ scope, operation, publicKeySha256 }), undefined, denied);
    assert.ok(isDeepStrictEqual(before, await read()), denied);
    current();
  } };
}

// Check both the installed command path (including the link parent) and the
// actual binary. Root-owned system directories are permitted, writable or
// ACL-granted ancestry and tools owned by the development user are not.
export function checkMacTools() {
  assert.equal(process.platform,"darwin",denied);
  const ghPath = "/opt/homebrew/bin/gh";
  const gh = realpathSync.native(ghPath);
  assert.ok(/^\/opt\/homebrew\/Cellar\/gh\/[^/]+\/bin\/gh$/.test(gh),denied);
  const checked = new Set();
  for (const file of [process.execPath,gh,dirname(ghPath)]) {
    for (let p=file; !checked.has(p); p=dirname(p)) {
      const info=lstatSync(p);
      assert.ok((p === file && file !== dirname(ghPath) ? info.isFile() : info.isDirectory())
        && [0,process.getuid()].includes(info.uid) && !(info.mode & 0o022),denied);
      const acl=execFileSync("/bin/ls",["-lde",p],{encoding:"utf8",timeout:3000,env:{LC_ALL:"C"}});
      assert.ok(!/^\s*\d+: .+\ballow\b/m.test(acl),denied);
      checked.add(p);
    }
  }
  return gh;
}

// Only the independently operated Mac may run this check. No login, new service,
// privilege elevation, directory creation, or reading of private keys here.
export async function checkMacSigner({ operatorUid, builderUid, runnerUid }) {
  assert.ok(process.platform === "darwin" && [operatorUid,builderUid,runnerUid].every(uid)
    && ![builderUid,runnerUid].includes(operatorUid) && process.getuid() === operatorUid
    && process.geteuid() === operatorUid && !process.getgroups().includes(80)
    && lstatSync("/dev/console").uid === operatorUid
    && !["CI","GITHUB_ACTIONS","RUNNER_TEMP","SUDO_UID","NODE_OPTIONS","GH_TOKEN","GITHUB_TOKEN","GH_CONFIG_DIR"]
      .some(k => process.env[k]), "VERIFIER_DISTINCT_MAC_LOGIN_REQUIRED");
  const home = userInfo().homedir;
  assert.ok(home === process.env.HOME && dirname(home) === "/Users" && (await pathGuard(home)).isDirectory(), denied);
  const gh = checkMacTools();
  const env = { HOME:home, PATH:"/usr/bin:/bin", GH_PROMPT_DISABLED:"1", GH_PAGER:"cat" };
  try {
    execFileSync(gh,["api","--hostname","github.com","--method","GET","/repos/haji84/AI-/actions/runs?per_page=1"],
      { cwd:home, env, timeout:15000, stdio:"ignore" });
  } catch { throw Error("VERIFIER_EXISTING_GITHUB_ACCESS_REQUIRED"); }
  return home;
}

export async function enrollMacVerifier(input) {
  const { scope, check } = await enrollmentGuard(input);
  const workspaces = [...input.workspaces];
  await check("preflight");
  const home = await checkMacSigner(scope);
  const directory = assertExternalRuntimePath(join(home,".goriq-signer-"+hash(scope.approval)),workspaces);
  const keyFile = join(directory,"operator.pem"), publicFile = join(directory,"public.pem");
  checkVerifierPeer(scope.operatorDevice, scope.builderDevice, "pin");
  await check("reserve-key");
  // Exclusive reservation survives interruption. Even an empty/partial slot
  // blocks generation of a second key. Never replace, clean up or rotate here.
  mkdirSync(assertExternalRuntimePath(directory,workspaces),{ mode:0o700 });
  const slot = lstatSync(directory);
  const checkedFile = file => {
    const info = lstatSync(assertExternalRuntimePath(directory,workspaces));
    assert.ok(info.isDirectory() && info.dev === slot.dev && info.ino === slot.ino
      && info.uid === scope.operatorUid && (info.mode & 0o777) === 0o700,denied);
    return assertExternalRuntimePath(file,workspaces);
  };
  await pathGuard(directory,{secret:true});
  await check("create-key");
  checkedFile(keyFile);
  const pair = generateKeyPairSync("ed25519");
  // Existing operator reads PKCS8 PEM. Only this file contains private data.
  const secret = Buffer.from(pair.privateKey.export({type:"pkcs8",format:"pem"}));
  try { writeFileSync(checkedFile(keyFile),secret,exclusive); } finally { secret.fill(0); }
  const publicBytes = pem(pair.publicKey);
  assertVerifierPublicKey(publicBytes);
  await pathGuard(keyFile,{secret:true});
  const saved = readBoundedRuntimeFile(keyFile,8192,workspaces);
  try { assert.ok(pem(createPublicKey(createPrivateKey(saved))).equals(publicBytes), denied); }
  finally { saved.fill(0); }
  writeFileSync(checkedFile(publicFile),publicBytes,exclusive);
  const publicKeySha256 = hash(publicBytes);
  const delivery = await deliverOnce({ role:"pin", bytes:publicBytes, requestSha256:publicKeySha256,
    from:scope.operatorDevice, to:scope.builderDevice, journal:publicFile+".taildrop", workspaces,
    expiresAt:scope.expiresAt, assertCurrent:() => check("send-public-key",publicKeySha256) });
  return { publicKeySha256, delivery, verifierId:scope.verifierId };
}

// A separately authenticated fingerprint is mandatory; never trust a received
// filename or use a first-seen key. Existing pins cannot be overwritten.
export async function registerVerifierPin(input) {
  const { check } = await enrollmentGuard(input);
  const { approvedPublicKeySha256:pin, inbox } = input;
  const workspaces = [...input.workspaces];
  assert.ok(digest(pin) && isAbsolute(inbox),denied);
  const source = assertExternalRuntimePath(join(inbox,transferName("pin",pin)),workspaces);
  const target = assertExternalRuntimePath(input.publicKeyFile,[...workspaces,inbox]);
  const read = file => {
    const bytes = readBoundedRuntimeFile(file,512,workspaces);
    assertVerifierPublicKey(bytes);
    assert.equal(hash(bytes),pin,"VERIFIER_ENROLLMENT_PIN_MISMATCH");
    return bytes;
  };
  const bytes = read(source);
  await check("register-public-key",pin);
  assert.ok(read(source).equals(bytes),denied);
  if (!existsSync(target)) writeFileSync(assertExternalRuntimePath(target,[...workspaces,inbox]),bytes,exclusive);
  assert.ok(read(target).equals(bytes),denied);
  await check("use-public-key",pin);
  assert.ok(read(target).equals(bytes),denied);
  return { publicKeyFile:target, publicKeySha256:pin };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    assert.ok(process.argv.length === 6 && process.argv[2] === "--check-only",denied);
    const [operatorUid,builderUid,runnerUid] = process.argv.slice(3).map(Number);
    await checkMacSigner({operatorUid,builderUid,runnerUid});
    console.log("MAC_PREREQUISITES_CHECKED_NO_KEY_CREATED");
  } catch { process.exitCode=1; console.error("VERIFIER_MAC_PREREQUISITES_UNCONFIRMED"); }
}
