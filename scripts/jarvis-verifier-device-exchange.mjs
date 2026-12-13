// A bounded step of the existing Resident. No background listener, endpoint,
// executable payload, key enrolment, state writer or independent job scheduler.
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { assertResidentAuthority } from "../src/orchestrator/resident-execution-authority.ts";
import { selectResidentDevelopmentSequenceJob } from "../src/orchestrator/resident-development-sequence.ts";
import { readTrackedRepairManifest, trackedRepairWorkspaces, trackedVerifierLocations } from "../src/orchestrator/tracked-repair-resident-runtime.ts";
import { readTrackedRepairSequence } from "../src/orchestrator/tracked-repair-sequence.ts";
import { assertExternalRuntimePath, readBoundedRuntimeFile } from "../src/orchestrator/resident-runtime-files.ts";
import { deliverOnce, transferName } from "./jarvis-verifier-taildrop.mjs";
import { exportGitHubVerifierBundle, importGitHubVerifierBundle, runGuardedGitHubOperator,
  GITHUB_VERIFIER_BUNDLE_MAX_BYTES, validateRequest } from "./jarvis-github-verifier-receipt.mjs";

const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const { structuredClone } = globalThis;
const digest = value => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
const denied = "VERIFIER_EXCHANGE_SCOPE_MISMATCH";
const stale = "VERIFIER_EXCHANGE_AUTHORITY_CHANGED";

function checkPacket(bytes, scope) {
  assert.equal(hash(bytes), scope.requestSha256, denied);
  const {packet} = validateRequest(bytes);
  assert.ok(bytes.equals(Buffer.from(JSON.stringify(packet)+"\n")),denied);
  const r = packet.request;
  assert.ok(r.goalId === scope.goalId && r.jobId === scope.jobId && r.changeSetId === scope.changeSetId
    && packet.executionContractDigest === scope.executionContractDigest
    && Date.parse(packet.expiresAt) >= Date.parse(scope.expiresAt) && r.builderId !== scope.verifierId, denied);
  return packet;
}

// Static pins bind one attempt; only the existing trusted lead can assert current
// approval, consumed budgets, custody and permission to transfer its exact data.
// No result, URL, self-asserted approval or hook is accepted from the packet.
function guard({ authority, assertApproved, scope, signal, operator }) {
  assert.ok(typeof assertApproved === "function" && (authority?.kind === "shared" || !operator && authority?.kind === "compass"), denied);
  assert.ok([scope.requestSha256,scope.executionContractDigest,scope.publicKeySha256,scope.builderDevice,scope.operatorDevice].every(digest)
    && scope.builderDevice !== scope.operatorDevice && Number.isSafeInteger(scope.attempt) && scope.attempt > 0
    && typeof scope.taskScopeId === "string" && scope.taskScopeId.trim() && typeof scope.verifierId === "string"
    && scope.verifierId && typeof scope.expiresAt === "string" && Date.parse(scope.expiresAt) > Date.now(), denied);
  const checkTime = () => {
    signal?.throwIfAborted();
    assert.ok(Date.now() < Date.parse(scope.expiresAt), "VERIFIER_EXCHANGE_EXPIRED");
  };
  return async packet => {
    checkTime();
    await authority.assertFence();
    const snapshot = await authority.read(scope.goalId);
    assertResidentAuthority(snapshot);
    assert.ok(snapshot.goalId === scope.goalId && snapshot.run.goalId === scope.goalId && !snapshot.run.blockers?.length
      && snapshot.run.nextAction === "verification_wait", stale);
    const job = await authority.persistence.jobs.get(scope.jobId);
    const change = await authority.persistence.changeSets.get(scope.changeSetId);
    assert.ok(job?.phase === "VERIFYING" && job.jobId === scope.jobId && job.goalId === scope.goalId && !job.blockers.length
      && job.attempts.length + 1 === scope.attempt && job.approvalScope.maxRisk === "low"
      && job.approvalScope.taskScopeId === scope.taskScopeId && Date.parse(job.approvalScope.expiresAt) >= Date.parse(scope.expiresAt)
      && change?.status === "LOCAL" && change.jobId === scope.jobId && change.changeSetId === scope.changeSetId
      && change.baseRevision === job.baseRevision, stale);
    if (packet) {
      const r = packet.request;
      assert.ok(change.deviceId === r.builderId && change.baseRevision === r.baseRevision
        && change.candidateRevision === r.sourceRevision && change.artifactDigest === r.artifactDigest
        && isDeepStrictEqual([...change.changedPaths].sort(), packet.files.map(f => f.path).sort()), stale);
    }
    assert.equal(await assertApproved({ scope, operator, job:structuredClone(job), change:structuredClone(change) }), undefined, denied);
    assert.ok(isDeepStrictEqual(job,await authority.persistence.jobs.get(scope.jobId))
      && isDeepStrictEqual(change,await authority.persistence.changeSets.get(scope.changeSetId)), stale);
    await authority.assertFence();
    const latest = await authority.read(scope.goalId);
    assertResidentAuthority(latest);
    assert.ok(isDeepStrictEqual(latest.goal,snapshot.goal) && isDeepStrictEqual(latest.run,snapshot.run)
      && isDeepStrictEqual(latest.control,snapshot.control), stale);
    checkTime();
  };
}

async function waitFor(file, max, check, signal, wait, expiresAt) {
  for (;;) {
    signal?.throwIfAborted();
    const remaining=Date.parse(expiresAt)-Date.now();
    assert.ok(remaining>0,"VERIFIER_EXCHANGE_EXPIRED");
    if (existsSync(file)) {
      await check();
      const info = lstatSync(file);
      assert.ok(info.isFile() && info.size > 0 && info.size <= max, "VERIFIER_EXCHANGE_SIZE_INVALID");
      return readBoundedRuntimeFile(file,info.size);
    }
    if (!wait) return null;
    // An idle inbox requires only a local file check, no remote state reads.
    await delay(Math.min(15000,remaining), undefined, { signal });
  }
}

function prepare(input, operator) {
  const scope = Object.freeze(structuredClone(input.scope));
  const workspaces = [...input.workspaces];
  assert.ok(workspaces.length && workspaces.every(p => typeof p === "string" && p && resolve(p) === (process.platform==="win32"?p.replaceAll("/","\\"):p)), denied);
  const verify = guard({ ...input, scope, operator });
  const incoming = assertExternalRuntimePath(join(input.inbox, transferName(operator ? "request" : "reply",scope.requestSha256)),workspaces);
  const privateLocations = [...workspaces, dirname(incoming)];
  const request = assertExternalRuntimePath(input.requestFile,privateLocations);
  const output = assertExternalRuntimePath(input.outputDirectory,privateLocations);
  // Neither the OS inbox nor the journal is an operator-owned publication directory.
  for(const p of [incoming,request])assertExternalRuntimePath(p,[output]);
  assert.notEqual(incoming,request,denied);
  return { scope, workspaces, verify, incoming, request, output };
}

/** Trusted host continuation after the existing executor has committed its
 * verification wait. Derive every source, destination and attempt from the
 * pinned manifest and the current durable Job, never from chat or the model.
 * The approval reader is an existing lead dependency, not a JSON grant. */
export async function exchangeWaitingRepair({env,authority,goalId,approvedScope,assertApproved,inbox,signal,transport,wait}) {
  const scope=Object.freeze(structuredClone(approvedScope));
  assert.ok(scope.goalId===goalId && typeof assertApproved==="function",denied);
  const selected=async()=>{
    const snapshot=await authority.read(goalId);
    assertResidentAuthority(snapshot);
    assert.ok(snapshot.run.nextAction==="verification_wait" && !snapshot.run.blockers.length,stale);
    const all=readTrackedRepairSequence(env,snapshot.goal);
    const single=all?null:readTrackedRepairManifest(env,snapshot.goal);
    assert.ok(all||single,denied);
    const sequence=all?{...all.manifest.sequence,executionContractDigest:all.pin}
      :{...single.manifest.sequence,executionContractDigest:single.pin};
    const active=selectResidentDevelopmentSequenceJob(sequence,goalId,await authority.persistence.jobs.getByGoal(goalId));
    const job=active?.job;
    assert.ok(job?.phase==="VERIFYING" && job.jobId===scope.jobId && job.attempts.length+1===scope.attempt,stale);
    const leaf=all?.repairs.find(item=>item.binding.key===active.definition.key);
    const manifest=leaf?.manifest??single?.manifest;
    assert.ok(manifest && (leaf?.binding.manifestSha256??single?.pin)===scope.executionContractDigest
      && manifest.verifier.publicKeySha256===scope.publicKeySha256 && manifest.integrationWorkspace,denied);
    const location=trackedVerifierLocations(manifest)[job.attempts.length];
    assert.ok(location?.githubRequestFile && scope.changeSetId===job.jobId+":tracked-candidate"+(job.attempts.length?":"+scope.attempt:""),stale);
    return {requestFile:location.githubRequestFile,outputDirectory:dirname(location.receiptFile),
      publicKeyFile:manifest.verifier.publicKeyFile,workspaces:all?.workspaces??trackedRepairWorkspaces(manifest)};
  };
  const files=await selected();
  return exchangeOnBuilder({...files,authority,scope,inbox,signal,transport,wait,assertApproved:async context=>{
    assert.deepEqual(await selected(),files,stale);
    return assertApproved(context);
  }});
}

/** Host-side exchange: after the Resident has persisted verification_wait.
 * Re-entering after interruption never resends a recorded delivery. */
export async function exchangeOnBuilder(input) {
  const {scope,workspaces,verify,incoming,request,output} = prepare(input,false);
  await verify();
  const requestBytes = readBoundedRuntimeFile(request,1048576,workspaces);
  const packet = checkPacket(requestBytes,scope);
  const keyFile = assertExternalRuntimePath(input.publicKeyFile,[...workspaces,output,dirname(incoming)]);
  const publicKeyPem = readBoundedRuntimeFile(keyFile,8192).toString("utf8");
  const assertCurrent = async () => {
    await verify(packet);
    assert.equal(hash(readBoundedRuntimeFile(keyFile,8192,workspaces)),scope.publicKeySha256,denied);
    assert.ok(requestBytes.equals(readBoundedRuntimeFile(request,1048576,workspaces)),denied);
  };
  const delivery = await deliverOnce({role:"request",bytes:requestBytes,requestSha256:scope.requestSha256,
    from:scope.builderDevice,to:scope.operatorDevice,journal:request+".taildrop",workspaces,assertCurrent,transport:input.transport,expiresAt:scope.expiresAt});
  const bytes = await waitFor(incoming,GITHUB_VERIFIER_BUNDLE_MAX_BYTES,assertCurrent,input.signal,input.wait !== false,scope.expiresAt);
  if (!bytes) return {status:"AWAITING_SIGNED_BUNDLE",delivery};
  await importGitHubVerifierBundle({bytes,outputDirectory:output,requestBytes,publicKeyPem,verifierId:scope.verifierId,workspaces,assertCurrent});
  // Only the existing receipt wake and host can transition the Job or integrate.
  return {status:"DELIVERED_FOR_RESIDENT_CHECK",delivery};
}

/** Separate Mac principal only. Config, key and signer paths are never
 * supplied by the received data. Both sides require the same live authority. */
export async function exchangeOnOperator(input) {
  const {scope,workspaces,verify,incoming,request,output} = prepare(input,true);
  await verify();
  const configPath = assertExternalRuntimePath(input.configPath,[...workspaces,output]);
  const configBytes = readBoundedRuntimeFile(configPath,65536);
  assert.equal(hash(configBytes),scope.configSha256,denied);
  const config = JSON.parse(configBytes.toString("utf8"));
  assert.ok(config.requestFile === request && config.outputDirectory === output && config.pins.requestSha256 === scope.requestSha256
    && config.pins.verifierId === scope.verifierId && hash(config.pins.publicKeyPem) === scope.publicKeySha256
    && config.pins.executionContractDigest === scope.executionContractDigest && Date.parse(config.pins.expiresAt) <= Date.parse(scope.expiresAt)
    && isDeepStrictEqual(config.workspaces,workspaces),denied);
  for (const path of [configPath,config.privateKeyFile]) {
    assertExternalRuntimePath(path,[...workspaces,output,dirname(incoming)]);
    assert.ok(path !== request && path !== request+".taildrop" && path !== request+".taildrop.sent",denied);
  }
  const requestBytes = await waitFor(incoming,1048576,verify,input.signal,input.wait !== false,config.pins.expiresAt);
  if (!requestBytes) return {status:"AWAITING_REQUEST"};
  const packet=checkPacket(requestBytes,scope);
  const assertCurrent = async () => {
    await verify(packet);
    assert.ok(configBytes.equals(readBoundedRuntimeFile(configPath,65536))
      && Date.now() < Date.parse(config.pins.expiresAt),stale);
  };
  await assertCurrent();
  if (!existsSync(request)) writeFileSync(assertExternalRuntimePath(request,workspaces),requestBytes,{flag:"wx",mode:0o600});
  assert.ok(requestBytes.equals(readBoundedRuntimeFile(request,1048576,workspaces)),denied);
  const receipt=await runGuardedGitHubOperator(configPath,assertCurrent,scope.configSha256);
  const bytes = exportGitHubVerifierBundle({outputDirectory:output,requestBytes,publicKeyPem:config.pins.publicKeyPem,
    verifierId:scope.verifierId,workspaces});
  const delivery = await deliverOnce({role:"reply",bytes,requestSha256:scope.requestSha256,from:scope.operatorDevice,
    to:scope.builderDevice,journal:request+".taildrop",workspaces,transport:input.transport,
    expiresAt:receipt.expiresAt,assertCurrent:async()=>{
      await assertCurrent();
      assert.equal(hash(readBoundedRuntimeFile(receipt.receiptFile,24576,workspaces)),receipt.receiptSha256,stale);
    }});
  return {status:"RETURN_SENT",delivery};
}
