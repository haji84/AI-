import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createPublicKey, createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { platform, tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { residentDevelopmentGoalDigest } from "../src/orchestrator/resident-development-sequence.ts";
import { sharedFixture, hash as recordHash } from "./fixtures/resident-shared-authority.ts";
import { createGitHubResidentExecutionAuthority } from "../scripts/goriq-github-resident-authority.ts";
import { enrollmentGuard, enrollMacVerifier, registerVerifierPin, checkMacSigner } from "../scripts/jarvis-verifier-enrollment.mjs";
import { deliverOnce, transferName } from "../scripts/jarvis-verifier-taildrop.mjs";

// Public RFC 8032 vector. No private key generation, Mac claims, or device access.
const hash = b => createHash("sha256").update(b).digest("hex");
const publicBytes = Buffer.from(createPublicKey({key:Buffer.from("302a300506032b6570032100"+
  "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a","hex"),format:"der",type:"spki"})
  .export({type:"spki",format:"pem"}));
const pin = hash(publicBytes);
function fixture(t) {
  const root = mkdtempSync(join(realpathSync(tmpdir()),"goriq-pin-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const inbox=join(root,"drop"), publicKeyFile=join(root,"trusted.pem");
  mkdirSync(inbox);
  const source=join(inbox,transferName("pin",pin));
  const state=sharedFixture();
  const grant={goalId:state.goalId,runId:state.checkpoint.workRun.runId,goalDigest:residentDevelopmentGoalDigest(state.goal),taskScopeId:"issue:1984",
    maxJobs:1,maxCandidates:2,keyPairs:1,additionalApiYen:0,deploy:false,operatorUid:503,builderUid:501,runnerUid:502,
    operatorDevice:hash("mac"),builderDevice:hash("pc"),verifierId:"test-only",
    approval:"https://github.com/haji84/AI-/issues/1984#issuecomment-1",notBefore:new Date(Date.now()-1000).toISOString(),
    expiresAt:new Date(Date.now()+60000).toISOString()};
  const calls=[];
  const input={inbox,workspaces:[join(root,"candidate")],grant,publicKeyFile,approvedPublicKeySha256:pin,
    stores:state.stores(),authorityPath:join(root,"authority"),
    assertApproved:async ({operation,publicKeySha256})=>{calls.push([operation,publicKeySha256]);}};
  return {root,source,state,grant,input,calls};
}

test("registration checks a separately supplied SPKI hash and never replaces an existing pin",async t=>{
  const {source,input,calls}=fixture(t);
  writeFileSync(source,publicBytes);
  const expected={publicKeyFile:input.publicKeyFile,publicKeySha256:pin};
  assert.deepEqual(await registerVerifierPin(input),expected);
  assert.deepEqual(calls,[["register-public-key",pin],["use-public-key",pin]]);
  assert.deepEqual(await registerVerifierPin(input),expected);
  writeFileSync(input.publicKeyFile,"unrelated");
  await assert.rejects(registerVerifierPin(input));
  assert.equal(readFileSync(input.publicKeyFile,"utf8"),"unrelated");
});
test("the inbox cannot select a key, redirect the pin, or change bytes during approval",async t=>{
  const {source,input}=fixture(t);
  writeFileSync(source,publicBytes);
  await assert.rejects(registerVerifierPin({...input,approvedPublicKeySha256:undefined}));
  await assert.rejects(registerVerifierPin({...input,publicKeyFile:source}));
  const other=hash("other");
  writeFileSync(join(input.inbox,transferName("pin",other)),publicBytes);
  await assert.rejects(registerVerifierPin({...input,approvedPublicKeySha256:other}),/PIN_MISMATCH/);
  await assert.rejects(registerVerifierPin({...input,assertApproved:async()=>{writeFileSync(source,"changed");}}));
  assert.equal(existsSync(input.publicKeyFile),false);
});
test("independent Mac grant cannot authorize more jobs, longer time, role reuse, reset or billing",async t=>{
  const {input,grant,state}=fixture(t);
  for (const changes of [{operatorUid:501},{operatorUid:502},{runnerUid:0},{operatorDevice:grant.builderDevice},
    {maxJobs:2},{maxCandidates:3},{keyPairs:2},{additionalApiYen:1},{deploy:true},{taskScopeId:"other"},
    {expiresAt:new Date(Date.parse(grant.notBefore)+7200001).toISOString()}]) {
    await assert.rejects(enrollmentGuard({...input,grant:{...grant,...changes}}),/REFUSED/);
  }
  await assert.rejects(enrollmentGuard({...input,stores:undefined,authority:{kind:"shared"}}));
  await assert.rejects(checkMacSigner({...grant,operatorUid:grant.builderUid}),/DISTINCT_MAC_LOGIN_REQUIRED/);
  await assert.rejects(enrollmentGuard({...input,grant:{...grant,expiresAt:new Date(Date.now()-1).toISOString()}}),/EXPIRED/);
  const checkpoint=globalThis.structuredClone(state.checkpoint);
  checkpoint.events.shift();
  state.replace(checkpoint);
  await assert.rejects(enrollmentGuard(input),/IMPORT_REQUIRED/);
  assert.equal(state.rootWrites,0);
});
test("registration stops on revoked approval, paused run, changed fence or consumed budget",async t=>{
  const {input,source,state}=fixture(t);
  writeFileSync(source,publicBytes);
  await assert.rejects(registerVerifierPin({...input,assertApproved:async()=>false}));
  await assert.rejects(registerVerifierPin({...input,assertApproved:async()=>{throw Error("BUDGET_STOP");}}),/BUDGET_STOP/);
  await assert.rejects(registerVerifierPin({...input,grant:{...input.grant,runId:"r2"}}),/REFUSED/);
  const controller=await createGitHubResidentExecutionAuthority(input);
  const before=await controller.read(state.goalId);
  await assert.rejects(registerVerifierPin({...input,assertApproved:async()=>{
    const checkpoint=await state.store().loadCheckpoint();
    const record={kind:"goriq-resident-authority-update-v1",goalId:state.goalId,
      goalContractDigest:checkpoint.goalContractDigest,previousRecordSha256:checkpoint.events[0].recordSha256,
      snapshot:{...before,control:{...before.control,status:"PAUSED",blockers:["owner_stop"]}}};
    checkpoint.events.push({eventId:"owner-control-update",record,recordSha256:recordHash(record)});
    state.replace(checkpoint);
  }}),/paused/);
  assert.equal(state.rootWrites,0);
  assert.equal(existsSync(input.publicKeyFile),false);
});
test("a changed parent during approval cannot redirect pin creation into the inbox",async t=>{
  const {root,input,source}=fixture(t);
  const dir=join(root,"trusted");
  mkdirSync(dir);
  writeFileSync(source,publicBytes);
  await assert.rejects(registerVerifierPin({...input,publicKeyFile:join(dir,"out.pem"),assertApproved:async()=>{
    renameSync(dir,join(root,"original"));
    symlinkSync(input.inbox,dir,platform()==="win32"?"junction":"dir");
  }}),/PATH_ALIAS/);
  assert.equal(existsSync(join(input.inbox,"out.pem")),false);
});
test("a stopped host cannot reach native preflight or reserve a key",async t=>{
  const {input}=fixture(t);
  await assert.rejects(enrollMacVerifier({...input,assertApproved:async()=>{throw Error("EARLY_STOP");}}),/EARLY_STOP/);
});
test("pinned Mac transfers exactly the public key once, never an envelope or private key",async t=>{
  const {root,grant}=fixture(t);
  const peer={ID:"pc",OS:"windows",Online:true,UserID:1,TailscaleIPs:["100.80.1.2"]};
  const status={BackendState:"Running",Self:{ID:"mac",OS:"macOS",Online:true,UserID:1},Peer:{peer}};
  const calls=[];
  const transport=(args,body)=>{
    if (args[0]==="status") return JSON.stringify(status);
    if (args.includes("--targets")) return "100.80.1.2\tfixture";
    calls.push({args,body});
  };
  const send=bytes=>deliverOnce({role:"pin",bytes,requestSha256:hash(bytes),from:grant.operatorDevice,to:grant.builderDevice,
    journal:join(root,"send"),workspaces:[join(root,"repo")],assertCurrent:async()=>{},transport,expiresAt:grant.expiresAt});
  const invalidBody=Buffer.from(publicBytes);
  invalidBody.fill(0,30,52);
  for(const bytes of [Buffer.alloc(publicBytes.length),invalidBody,Buffer.concat([publicBytes,publicBytes]),Buffer.from("envelope")])
    await assert.rejects(send(bytes));
  assert.equal(calls.length,0);
  assert.equal((await send(publicBytes)).reused,false);
  assert.equal((await send(publicBytes)).reused,true);
  assert.equal(calls.length,1);
  assert.equal(calls[0].args[3],"goriq-pin-"+pin+".pem");
  assert.deepEqual(calls[0].body,publicBytes);
});
