import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { createResidentReceiptWatch } from "../src/orchestrator/resident-receipt-wakes.ts";
import { createHash, createPrivateKey, createPublicKey, sign } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, toNamespacedPath } from "node:path";
import { tmpdir } from "node:os";
import { createTrackedRepairResidentRuntime, type TrackedRepairManifest } from "../src/orchestrator/tracked-repair-resident-runtime.ts";
import { residentDevelopmentGoalDigest } from "../src/orchestrator/resident-development-sequence.ts";
import { goalWorkStateId } from "../src/orchestrator/work-state-integration.ts";
import { JsonFileDevelopmentJobStore } from "../src/orchestrator/development-job-store.ts";
import { JsonFileDevelopmentChangeSetStore } from "../src/orchestrator/development-change-set-store.ts";
import { canonicalLocalVerifierPayload, type SignedLocalVerifierPayload } from "../src/orchestrator/signed-local-verifier-receipt.ts";
import { ResourceWaitError } from "../src/gai/development-resource-admission.ts";
import { ResidentExecutionStop } from "../src/orchestrator/resident-development-admission.ts";
import { createServer } from "node:http";
import { once } from "node:events";
import { spawn, type ChildProcess } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CompassStore } from "../src/compass/store.ts";
import { compassGoalToLoopGoal } from "../src/orchestrator/compass-state-store.ts";
import { CompassWorkRunStore } from "../src/orchestrator/compass-work-run-store.ts";
import { createQueuedWorkRun } from "../src/orchestrator/work-run-state.ts";
import { completionDigest } from "../src/orchestrator/completion-path.ts";

const hash=(s:string|Buffer)=>createHash("sha256").update(s).digest("hex");
// Published RFC8032 fixture, not a newly generated or trusted operator key.
const fixtureKey=createPrivateKey({key:Buffer.from("302e020100300506032b657004220420"+"9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60","hex"),format:"der",type:"pkcs8"});
const publicKey=createPublicKey(fixtureKey).export({format:"pem",type:"spki"}).toString();
const admit=async<T>(work:()=>Promise<T>)=>work();
function fixture(t:TestContext,bookkeeping=false,rows="valid",cleanup=true,padding="",secondFile=""){
  const root=mkdtempSync(join(tmpdir(),"tracked-runtime-"));if(cleanup)t.after(()=>rmSync(root,{recursive:true,force:true}));
  const repo=join(root,"repo"),workspace=join(root,"candidate"),baselineWorkspace=join(root,"baseline"),runtimeRoot=join(root,"runtime");
  mkdirSync(repo);mkdirSync(runtimeRoot);mkdirSync(join(repo,"scripts"));mkdirSync(join(repo,"tests"));
  writeFileSync(join(repo,"tests/.keep"),"keep\n");const before="export const answer = 0;\n"+padding;
  writeFileSync(join(repo,"scripts/logic.mjs"),before);
  if(secondFile){
    if(secondFile.startsWith("src/ui/"))mkdirSync(join(repo,"src/ui"),{recursive:true});
    writeFileSync(join(repo,secondFile),"export const delta = 0;\n");
  }
  const mapPath="docs/jarvis-reverse-traceability.json",map=JSON.stringify({schema_version:1,scope:"unchanged",padding:"x".repeat(276713),surfaces:[{path:"scripts/logic.mjs",sha256:hash(before),classification:"INTERNAL_IMPLEMENTATION_DETAIL",requirement_ids:["CORE-014"],reason:"unchanged"}]},null,2)+"\n";
  if(bookkeeping){mkdirSync(join(repo,"docs"));const doc=JSON.parse(map);if(rows==="missing")doc.surfaces=[];if(rows==="duplicate")doc.surfaces.push(structuredClone(doc.surfaces[0]));
    const text=JSON.stringify(doc,null,2)+"\n";
    const formatted=rows==="noncanonical"?text.replace(/\[\n\s+"CORE-014"\n\s+\]/,'["CORE-014"]'):
      rows==="repeated-property"?text.replace('"scope": "unchanged",','"scope": "ambiguous", "scope": "unchanged",'):text;
    writeFileSync(join(repo,mapPath),formatted);}
  const git=(...args:string[])=>execFileSync("git",args,{cwd:repo,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
  git("init");git("config","user.name","Runtime test");git("config","user.email","runtime@example.invalid");git("config","core.autocrlf","false");git("add",".");git("commit","-m","base");
  const base=git("rev-parse","HEAD");git("worktree","add","--detach",workspace,base);git("worktree","add","--detach",baselineWorkspace,base);
  const text="Repair the pinned frozen source regression",goal={title:text,description:text,successCriteria:["Frozen regression and the signed suite pass"],constraints:["Isolated artifacts only; no publication"]};
  const probeFile=join(root,"probe.mjs"),probe="import assert from 'node:assert/strict';\nimport {pathToFileURL} from 'node:url';\nimport {join} from 'node:path';\nconst {answer}=await import(pathToFileURL(join(process.cwd(),'scripts/logic.mjs')).href);\nassert.equal(answer,42);\n";
  writeFileSync(probeFile,probe);const publicKeyFile=join(root,"public.pem");writeFileSync(publicKeyFile,publicKey);
  const manifest:TrackedRepairManifest={version:1,profile:"tracked-source-repair-v1",sequence:{version:1,goalDigest:residentDevelopmentGoalDigest(goal),taskScopeId:"issue:1219",maxRisk:"low",completionMode:"verified-local-artifact",
    expiresAt:new Date(Date.now()+3600000).toISOString(),jobs:[{key:"repair",objective:"Repair answer to pass the frozen regression",criterionIds:["criterion-1"],targetFiles:["scripts/logic.mjs","tests/frozen.test.mjs"],baseRevision:base}]},
    workspace,baselineWorkspace,targetPath:"scripts/logic.mjs",trackedFiles:[{path:"scripts/logic.mjs",beforeSha256:hash(before)}],slots:[{id:1,path:"scripts/logic.mjs",before:"0"}],
    probe:{file:probeFile,sha256:hash(probe),targetPath:"tests/frozen.test.mjs",expectedRedText:"0 !== 42"},model:{endpoint:"http://127.0.0.1:11435/completion",id:"fixture-model",sha256:"a".repeat(64),nPredict:512,timeoutMs:5000},
    verifier:{publicKeyFile,publicKeySha256:hash(publicKey),receiptFile:join(root,"receipt.json")}};
  if(bookkeeping){Object.assign(manifest,{bookkeeping:{path:mapPath,beforeSha256:hash(readFileSync(join(repo,mapPath)))}});manifest.sequence.jobs[0]!.targetFiles.push(mapPath);}
  if(secondFile){
    const path=secondFile;
    manifest.trackedFiles.push({path,beforeSha256:hash(readFileSync(join(repo,path)))});
    manifest.sequence.jobs[0]!.targetFiles.push(path);
    manifest.slots.push({id:2,path,before:"0"});
  }
  const manifestFile=join(root,"manifest.json");let bytes=JSON.stringify(manifest);writeFileSync(manifestFile,bytes);
  const env={GORIQ_TRACKED_REPAIR_MANIFEST_FILE:manifestFile,GORIQ_TRACKED_REPAIR_MANIFEST_SHA256:hash(bytes)};
  const compassPath=join(root,"state/compass.sqlite"),stateRoot=join(root,"state/self-development");
  let calls=0,templates=0;
  const fetchImpl:typeof fetch=async(url,options)=>{
    if(String(url).endsWith("/apply-template")){
      templates++;const prompt=JSON.parse(String(options?.body)).messages[1].content as string;
      assert.ok(prompt.includes("SOURCE scripts/logic.mjs\nexport const answer = 0;\n"));
      assert.ok(prompt.indexOf("SOURCE ")<prompt.indexOf("Objective: "));
      assert.ok(prompt.includes("Repair answer to pass the frozen regression"));
      assert.ok(prompt.includes("complete replacement"),"a slot response must preserve the complete selected source syntax");
      assert.ok(prompt.includes(probe),"the Builder must receive the frozen regression before its first repair");
      assert.equal(prompt.includes("Objective: undefined"),false);
      return new Response(JSON.stringify({prompt:"<|im_start|>user\n"+prompt+"<|im_end|>\n<|im_start|>assistant\n"}));
    }
    calls++;assert.ok(existsSync(join(stateRoot,"tracked-repair")),"state exists before inference");
    if(secondFile)return new Response(JSON.stringify({model:"fixture-model",stop:true,truncated:false,stop_type:"eos",
      content:JSON.stringify({edits:[{slot:1,after:"42"},{slot:2,after:"7"}]})}));
    return new Response(JSON.stringify({model:"fixture-model",stop:true,truncated:false,stop_type:"eos",content:JSON.stringify({edits:[{slot:1,after:"42"}]})}));
  };
  const create=(overrides:Partial<Parameters<typeof createTrackedRepairResidentRuntime>[0]>={})=>createTrackedRepairResidentRuntime({env,runtimeRoot,compassPath,goal,fetchImpl,resourceAdmission:admit,...overrides})!;
  return {root,workspace,baselineWorkspace,manifest,env,goal,goalId:goalWorkStateId(goal),compassPath,stateRoot,create,fetchImpl,
    counts:()=>({calls,templates}),jobs:()=>new JsonFileDevelopmentJobStore(join(stateRoot,"jobs.json")),
    changes:()=>new JsonFileDevelopmentChangeSetStore(join(stateRoot,"change-sets.json")),
    repin:()=>{bytes=JSON.stringify(manifest);writeFileSync(manifestFile,bytes);env.GORIQ_TRACKED_REPAIR_MANIFEST_SHA256=hash(bytes);}};
}

type RuntimeFixture = ReturnType<typeof fixture>;
function recoveryFixture(t:TestContext,bookkeeping=false,padding=""){
  const f=fixture(t,bookkeeping,"valid",true,padding),workspace=join(f.root,"repair-attempt-2"),receiptFile=join(f.root,"receipt-attempt-2.json");
  execFileSync("git",["worktree","add","--detach",workspace,f.manifest.sequence.jobs[0]!.baseRevision],{cwd:f.baselineWorkspace,stdio:"pipe"});
  Object.assign(f.manifest,{recoveryAttempts:[{workspace,receiptFile}]});f.repin();
  const prompts:string[]=[];let calls=0;
  const fetchImpl:typeof fetch=async(url,options)=>{
    if(String(url).endsWith("/apply-template")){
      prompts.push(JSON.parse(String(options?.body)).messages[1].content);
      return new Response(JSON.stringify({prompt:"<|im_start|>assistant\n"}));
    }
    calls++;
    return new Response(JSON.stringify({model:"fixture-model",stop:true,truncated:false,stop_type:"eos",
      content:JSON.stringify({edits:[{slot:1,after:calls===1?"41":"42"}]})}));
  };
  return {...f,recoveryWorkspace:workspace,recoveryReceipt:receiptFile,repairFetch:fetchImpl,prompts,repairCalls:()=>calls};
}
async function fixtureReceipt(f:RuntimeFixture,file:string,failed=false,amend?:(payload:SignedLocalVerifierPayload)=>void,jobId?:string){
  const job=(await f.jobs().getByGoal(f.goalId)).find(j=>!jobId||j.jobId===jobId)!,change=(await f.changes().list()).find(c=>c.jobId===job.jobId&&c.workItemId.endsWith(":implement")&&c.status!=="REJECTED")!;
  const at=new Date().toISOString(),payload:SignedLocalVerifierPayload={version:1,verifierId:"fixture-not-independent",goalId:f.goalId,
    jobId:job.jobId,changeSetId:change.changeSetId,builderId:change.deviceId,baseRevision:change.baseRevision,
    sourceRevision:change.candidateRevision,artifactDigest:change.artifactDigest,issuedAt:at,expiresAt:new Date(Date.now()+600000).toISOString(),
    checks:["lint","typecheck","unit","integration","security","build"].map(check=>({check:check as "lint",
      status:failed&&check==="unit"?"failed":"passed",outputDigest:hash("fixture:"+check),recordedAt:at}))};
  amend?.(payload);
  const bytes=JSON.stringify({payload,signatureBase64:sign(null,Buffer.from(canonicalLocalVerifierPayload(payload)),fixtureKey).toString("base64")});
  writeFileSync(file,bytes,{flag:"wx"});return {bytes,job,change};
}

function interruptedChecks(payload: SignedLocalVerifierPayload) {
  payload.checks = payload.checks.slice(0, 3);
  payload.checks[0]!.status = "failed";
  payload.checks[1]!.status = "failed";
  payload.checks[2]!.status = "inconclusive";
}

function trackedSequenceFixture(t:TestContext,cleanup=true){
  const leaves=[fixture(t,false,"valid",cleanup),fixture(t,false,"valid",cleanup)];
  const goal={title:"Repair two scoped sources under one Goal",description:"Repair two scoped sources under one Goal",successCriteria:["First source independently verified","Second source independently verified"],constraints:["local only"]};
  const jobs=leaves.map((f,i)=>({...f.manifest.sequence.jobs[0]!,key:"repair"+(i+1),criterionIds:["criterion-"+(i+1)]}));
  const sequence={...leaves[0]!.manifest.sequence,goalDigest:residentDevelopmentGoalDigest(goal),jobs};
  for(const [i,f] of leaves.entries()){
    Object.assign(f.goal,goal);f.manifest.sequence={...sequence,jobs:[jobs[i]!]};f.repin();
  }
  const file=join(leaves[0]!.root,"tracked-sequence.json");
  const manifest={version:1,profile:"tracked-source-sequence-v1",sequence,repairs:leaves.map((f,i)=>({key:jobs[i]!.key,manifestFile:f.env.GORIQ_TRACKED_REPAIR_MANIFEST_FILE,manifestSha256:f.env.GORIQ_TRACKED_REPAIR_MANIFEST_SHA256}))};
  const env={GORIQ_TRACKED_REPAIR_SEQUENCE_FILE:file,GORIQ_TRACKED_REPAIR_SEQUENCE_SHA256:""};
  const repin=()=>{const bytes=JSON.stringify(manifest);writeFileSync(file,bytes);env.GORIQ_TRACKED_REPAIR_SEQUENCE_SHA256=hash(bytes);};repin();
  const f=leaves[0]!;
  const create=async(overrides:Partial<Parameters<typeof createTrackedRepairResidentRuntime>[0]>={})=>{
    const {createTrackedRepairSequenceRuntime}=await import("../src/orchestrator/tracked-repair-sequence.ts");
    return createTrackedRepairSequenceRuntime({env,runtimeRoot:join(f.root,"runtime"),compassPath:f.compassPath,goal,fetchImpl:f.fetchImpl,resourceAdmission:admit,...overrides})!;
  };
  return {leaves,goal,goalId:goalWorkStateId(goal),manifest,env,repin,create,f};
}

for (const boundary of ["Broker", "executor"] as const) test(`an elapsed tracked approval keeps the same Job readable across the ${boundary} boundary`, {timeout:20000}, async t => {
  const f = fixture(t, false, "valid", false);
  let child: ChildProcess | undefined;
  const stop = async () => {
    if (child?.exitCode === null && child.signalCode === null) { const exited = once(child,"exit"); child.kill(); await exited; }
  };
  t.after(async () => { await stop(); rmSync(f.root,{recursive:true,force:true}); });
  const db = new CompassStore(f.compassPath);
  const goal = compassGoalToLoopGoal(db.setGoal({ title:f.goal.title, successCriteria:f.goal.successCriteria, constraints:f.goal.constraints }));
  const goalId = goalWorkStateId(goal);
  const run = { ...createQueuedWorkRun(goalId), phase:"RUNNING" as const, nextAction:"verification_wait" };
  try { await new CompassWorkRunStore(db).put(run); } finally { db.close(); }
  f.manifest.sequence.goalDigest = residentDevelopmentGoalDigest(goal);
  f.repin();
  await f.create({ goal }).run({ goalId, goal, context:[] });
  const [job] = await f.jobs().getByGoal(goalId);
  assert.equal(job?.phase, "VERIFYING");
  const request = readFileSync(f.manifest.verifier.receiptFile + ".request.json");
  const setStatus = (status: "READY" | "PAUSED") => {
    const state = new CompassStore(f.compassPath);
    try { state.updateState({status}); } finally { state.close(); }
  };
  setStatus("PAUSED");
  const socket = createServer();
  socket.listen(0, "127.0.0.1"); await once(socket, "listening");
  const port = (socket.address() as {port:number}).port;
  await new Promise<void>(resolve => socket.close(() => resolve()));
  const appRoot = fileURLToPath(new URL("../", import.meta.url));
  const launcherLog = join(f.root, "executor-started");
  const clockExpired = join(f.root, "clock-at-deadline");
  const expireInExecutor = join(f.root,"expire-in-executor");
  const expiredExecutorExit = join(f.root,"expired-executor-exit");
  const clock = Buffer.from(`
    import { appendFileSync, existsSync, writeFileSync } from 'node:fs';
    const actualNow = Date.now;
    const isExecutor = Boolean(process.env.JARVIS_GOAL_EXECUTION_GOAL_ID);
    const deadlineInExecutor = isExecutor && existsSync(${JSON.stringify(expireInExecutor)});
    if (isExecutor) appendFileSync(${JSON.stringify(launcherLog)}, 'executor started\\n');
    if (deadlineInExecutor) process.once('exit', () => writeFileSync(${JSON.stringify(expiredExecutorExit)}, String(process.exitCode ?? 0)));
    Date.now = () => {
      if (deadlineInExecutor && !existsSync(${JSON.stringify(clockExpired)}) && new Error().stack?.includes('ResidentDevelopmentGoalHost.matches')) {
        writeFileSync(${JSON.stringify(clockExpired)}, 'expiry after runtime construction inside executor');
      }
      return existsSync(${JSON.stringify(clockExpired)}) ? ${Date.parse(f.manifest.sequence.expiresAt)} : actualNow();
    };
  `).toString("base64");
  const owner = "expired-tracked-fixture-owner";
  let stderr = "";
  const start = () => {
    stderr = "";
    child = spawn(process.execPath, [join(appRoot,"scripts","jarvis-broker.ts")], {
      cwd:appRoot, windowsHide:true, stdio:["ignore","ignore","pipe"],
      env:{ PATH:process.env.PATH??"", SystemRoot:process.env.SystemRoot??"", NODE_ENV:"test", ...f.env,
        NODE_OPTIONS:`--import=data:text/javascript;base64,${clock}`, GORIQ_VERIFIER_RECEIPT_POLL_MS:"1000",
        JARVIS_BROKER_HOST:"127.0.0.1", JARVIS_BROKER_PORT:String(port), JARVIS_OWNER_TOKEN:owner,
        JARVIS_DB_PATH:join(f.root,"broker.sqlite"), JARVIS_COMPASS_DB_PATH:f.compassPath },
    });
    child.stderr?.on("data", bytes => { stderr = (stderr + bytes).slice(-3000); });
  };
  const url = `http://127.0.0.1:${port}/api/jarvis/admin`;
  const headers = { Authorization:`Bearer ${owner}`, "Content-Type":"application/json" };
  const inspect = async () => {
    let status: Response | undefined;
    const until = Date.now() + 5000;
    while (!status && Date.now() < until) {
      assert.equal(child?.exitCode, null, stderr);
      try { status = await fetch(`${url}/work/${goalId}`, { headers, signal:AbortSignal.timeout(500) }); }
      catch { await new Promise(resolve => setTimeout(resolve, 50)); }
    }
    assert.equal(status?.status, 200, stderr);
    return await status!.json() as { run:typeof run; executionHold?:{reason:string;expiresAt:string}; jobReadback:{jobs:Array<{jobId:string;phase:string}>} };
  };
  const inspectCognitive = async () => {
    const response = await fetch(`${url}/cognitive?view=progress`, { headers, signal:AbortSignal.timeout(5000) });
    assert.equal(response.status, 200, stderr);
    const status = await response.json();
    assert.equal(status.goalId, goalId);
    return status.executionHold;
  };
  start();
  assert.equal((await inspect()).executionHold, undefined);
  assert.equal(await inspectCognitive(), undefined);
  writeFileSync(boundary === "Broker" ? clockExpired : expireInExecutor, "fixture clock is at the pinned expiry");
  const receipt = await fixtureReceipt({ ...f, goalId }, f.manifest.verifier.receiptFile);
  setStatus("READY");
  if (boundary === "executor") {
    const limit = Date.now() + 5000;
    while (!existsSync(expiredExecutorExit) && Date.now() < limit) await new Promise(resolve => setTimeout(resolve, 50));
    assert.match(readFileSync(clockExpired,"utf8"), /inside executor/);
    assert.equal(readFileSync(expiredExecutorExit,"utf8"),"76");
  }
  const expectedHold = { reason:"TRACKED_REPAIR_SCOPE_EXPIRED", expiresAt:f.manifest.sequence.expiresAt };
  const halted = await inspect();
  assert.deepEqual(halted.executionHold, expectedHold);
  assert.deepEqual(await inspectCognitive(), expectedHold);
  if (boundary === "Broker") assert.deepEqual(halted.run, run);
  else {
    assert.equal(halted.run.phase,"RUNNING");
    assert.deepEqual(halted.run.blockers,[]);
  }
  await new Promise(resolve => setTimeout(resolve, 1150));
  await stop();
  start();
  const body = await inspect();
  assert.deepEqual(body.run, halted.run);
  assert.deepEqual(body.executionHold, expectedHold);
  assert.deepEqual(await inspectCognitive(), expectedHold);
  assert.equal(body.jobReadback.jobs[0]?.jobId, job?.jobId);
  assert.equal(body.jobReadback.jobs[0]?.phase, "VERIFYING");
  assert.equal((await fetch(`${url}/work/${goalId}`)).status, 401);
  const direct = await fetch(`${url}/cognitive`, { method:"POST", headers, body:JSON.stringify({goalId}) });
  assert.equal(direct.status, 409);
  assert.equal((await direct.json()).code, "TRACKED_REPAIR_SCOPE_EXPIRED");
  await new Promise(resolve => setTimeout(resolve, 1150));
  if (boundary === "Broker") assert.equal(existsSync(launcherLog), false);
  else assert.equal(readFileSync(launcherLog,"utf8"), "executor started\n");
  assert.deepEqual(await f.jobs().getByGoal(goalId), [job]);
  assert.deepEqual(readFileSync(f.manifest.verifier.receiptFile + ".request.json"), request);
  assert.equal(readFileSync(f.manifest.verifier.receiptFile, "utf8"), receipt.bytes);
});

test("a pinned expired sequence exposes a closed scope while a bad pin or deadline stays invalid", async t => {
  const f = trackedSequenceFixture(t);
  const runtimeRoot = join(f.f.root,"runtime");
  const { trackedScope, wakes } = createResidentReceiptWatch(f.env, runtimeRoot);
  assert.equal(wakes.length, 2);
  assert.deepEqual(trackedScope, { goalDigest:f.manifest.sequence.goalDigest, expiresAt:f.manifest.sequence.expiresAt });
  const expiresAt = "2000-01-01T00:00:00.000Z";
  f.manifest.sequence.expiresAt = expiresAt;
  for (const [index, leaf] of f.leaves.entries()) {
    leaf.manifest.sequence.expiresAt = expiresAt;
    leaf.repin();
    f.manifest.repairs[index]!.manifestSha256 = leaf.env.GORIQ_TRACKED_REPAIR_MANIFEST_SHA256;
  }
  f.repin();
  assert.throws(() => createResidentReceiptWatch({...f.env, GORIQ_TRACKED_REPAIR_SEQUENCE_SHA256:"f".repeat(64)}, runtimeRoot), /TRACKED_SEQUENCE_PIN_MISMATCH/);
  assert.deepEqual(createResidentReceiptWatch(f.env, runtimeRoot), { wakes:[], trackedScope:{ goalDigest:f.manifest.sequence.goalDigest, expiresAt } });
  await assert.rejects(f.create(), /TRACKED_REPAIR_EXPIRED/);
  f.manifest.repairs[0]!.manifestSha256 = "f".repeat(64);
  f.repin();
  assert.throws(() => createResidentReceiptWatch(f.env, runtimeRoot), /TRACKED_REPAIR_MANIFEST_PIN_MISMATCH/);
  f.manifest.sequence.expiresAt = "invalid";
  f.repin();
  assert.throws(() => createResidentReceiptWatch(f.env, runtimeRoot), /TRACKED_SEQUENCE_SCOPE_INVALID/);
});

test("tracked sequence reuses one Goal authority and starts a real source successor only after verified predecessor",async t=>{
  const f=trackedSequenceFixture(t),input={goalId:f.goalId,goal:f.goal,context:[]};
  assert.equal(createResidentReceiptWatch(f.env,join(f.f.root,"runtime")).wakes.length,2,"both declared receipts must wake the existing runtime");
  await (await f.create()).run(input);assert.equal(f.f.counts().calls,1);
  assert.equal((await f.f.jobs().getByGoal(f.goalId)).length,1);
  await (await f.create()).run(input);assert.equal(f.f.counts().calls,1,"restart cannot repeat a prepared inference");
  await fixtureReceipt({...f.f,goalId:f.goalId},f.leaves[0]!.manifest.verifier.receiptFile);
  await (await f.create()).run(input);
  assert.equal((await f.f.jobs().getByGoal(f.goalId))[0]!.phase,"COMPLETED");
  const paused=await (await f.create()).run({...input,assertExecutionAuthority:async()=>{throw new ResidentExecutionStop("paused","project_paused");}});
  assert.equal(paused.stopReason,"paused");
  const refused=await (await f.create({admission:{async assertAuthority(){throw new ResidentExecutionStop("blocked","invalid_authority");},async check(){assert.fail("invalid authority cannot route");}}})).run(input);
  assert.ok(refused.goalEvaluation?.blockers.includes("invalid_authority"));
  assert.equal((await f.f.jobs().getByGoal(f.goalId)).length,1);assert.equal(f.f.counts().calls,1,"a paused/refused successor must not plan or infer");
  await (await f.create()).run(input);assert.equal(f.f.counts().calls,2);
  const jobs=await f.f.jobs().getByGoal(f.goalId);assert.equal(jobs.length,2);assert.ok(jobs.every(j=>j.goalId===f.goalId));
  const second=jobs.find(j=>j.phase!=="COMPLETED")!;
  await fixtureReceipt({...f.f,goalId:f.goalId},f.leaves[1]!.manifest.verifier.receiptFile,false,undefined,second.jobId);
  assert.equal((await (await f.create()).run(input)).goalEvaluation?.achieved,true);
  assert.equal((await f.f.jobs().getByGoal(f.goalId)).filter(j=>j.phase==="COMPLETED").length,2);
  await (await f.create()).run(input);assert.equal(f.f.counts().calls,2);
});

test("tracked sequence refuses changed pins, reused workspaces, receipts and mismatched criteria before inference",async t=>{
  for(const kind of ["outer-pin","leaf-pin","workspace","receipt","criteria"]){
    const f=trackedSequenceFixture(t);
    if(kind==="outer-pin")f.env.GORIQ_TRACKED_REPAIR_SEQUENCE_SHA256="0".repeat(64);
    else if(kind==="leaf-pin"){f.manifest.repairs[1]!.manifestSha256="0".repeat(64);f.repin();}
    else if(kind==="workspace"){
      f.leaves[1]!.manifest.workspace=f.leaves[0]!.manifest.workspace;f.leaves[1]!.repin();
      f.manifest.repairs[1]!.manifestSha256=f.leaves[1]!.env.GORIQ_TRACKED_REPAIR_MANIFEST_SHA256;f.repin();
    }else if(kind==="receipt"){
      f.leaves[1]!.manifest.verifier.receiptFile=f.leaves[0]!.manifest.verifier.receiptFile;f.leaves[1]!.repin();
      f.manifest.repairs[1]!.manifestSha256=f.leaves[1]!.env.GORIQ_TRACKED_REPAIR_MANIFEST_SHA256;f.repin();
    }else{f.manifest.sequence.jobs[1]!.criterionIds=["criterion-1"];f.repin();}
    await assert.rejects(f.create(),kind==="workspace"||kind==="receipt"?/OVERLAP/:kind==="criteria"?/CRITERIA|BINDING/:/PIN/);assert.equal(f.f.counts().calls,0);
  }
});

test("tracked sequence rejects competing profiles instead of silently selecting another controller",t=>{
  const f=trackedSequenceFixture(t);
  assert.throws(()=>createResidentReceiptWatch({...f.env,...f.leaves[0]!.env},join(f.f.root,"runtime")),/MULTIPLE_RUNTIME_PROFILES/);
});

test("tracked sequence rejects Windows namespace aliases of another Job's workspace or receipt",{skip:process.platform!=="win32"},async t=>{
  for(const kind of ["workspace","receipt"]){
    const f=trackedSequenceFixture(t),first=f.leaves[0]!,second=f.leaves[1]!;
    if(kind==="workspace")second.manifest.workspace=toNamespacedPath(first.manifest.workspace);
    else second.manifest.verifier.receiptFile=toNamespacedPath(first.manifest.verifier.receiptFile);
    second.repin();f.manifest.repairs[1]!.manifestSha256=second.env.GORIQ_TRACKED_REPAIR_MANIFEST_SHA256;f.repin();
    await assert.rejects(f.create(),/OVERLAP/);assert.equal(first.counts().calls,0);
  }
});

test("tracked sequence shares default persistence through successive failures of its second Job",async t=>{
  const f=trackedSequenceFixture(t),second=f.leaves[1]!,attempts=[2,3].map(n=>({workspace:join(second.root,"attempt-"+n),receiptFile:join(second.root,"receipt-"+n+".json")}));
  for(const attempt of attempts)execFileSync("git",["worktree","add","--detach",attempt.workspace,second.manifest.sequence.jobs[0]!.baseRevision],{cwd:second.baselineWorkspace,stdio:"pipe"});
  second.manifest.recoveryAttempts=attempts;second.repin();f.manifest.repairs[1]!.manifestSha256=second.env.GORIQ_TRACKED_REPAIR_MANIFEST_SHA256;f.repin();
  let calls=0;
  const fetchImpl:typeof fetch=async url=>String(url).endsWith("/apply-template")?new Response(JSON.stringify({prompt:"<|im_start|>assistant\n"})):
    new Response(JSON.stringify({model:"fixture-model",stop:true,truncated:false,stop_type:"eos",content:JSON.stringify({edits:[{slot:1,after:String([42,41,40,42][calls++])}]})}));
  const runtime=await f.create({fetchImpl}),input={goalId:f.goalId,goal:f.goal,context:[]};
  await runtime.run(input);await fixtureReceipt({...f.f,goalId:f.goalId},f.leaves[0]!.manifest.verifier.receiptFile);await runtime.run(input);await runtime.run(input);
  const secondJob=(await f.f.jobs().getByGoal(f.goalId)).find(j=>j.phase!=="COMPLETED")!;
  const receipts=[second.manifest.verifier.receiptFile,...attempts.map(a=>a.receiptFile)];
  for(let i=0;i<2;i++){
    await fixtureReceipt({...f.f,goalId:f.goalId},receipts[i]!,false,p=>{p.checks.find(c=>c.check===(i===0?"unit":"typecheck"))!.status="failed";},secondJob.jobId);
    await runtime.run(input);await runtime.run(input);
  }
  assert.equal(calls,4,"both rejected candidates must be read from the host's shared store");
  await fixtureReceipt({...f.f,goalId:f.goalId},receipts[2]!,false,undefined,secondJob.jobId);
  assert.equal((await runtime.run(input)).goalEvaluation?.achieved,true);
});

test("tracked recovery supplies rejected source once so a real-size source stays within the prompt bound",async t=>{
  const padding="/*"+"context".repeat(2600)+"*/\n",f=recoveryFixture(t,false,padding),input={goalId:f.goalId,goal:f.goal,context:[]};
  await f.create({fetchImpl:f.repairFetch}).run(input);
  await fixtureReceipt(f,f.manifest.verifier.receiptFile,true);
  await f.create({fetchImpl:f.repairFetch}).run(input);
  await f.create({fetchImpl:f.repairFetch}).run(input);
  assert.equal(f.repairCalls(),2);
  assert.equal(f.prompts[1]!.split(padding).length,2,"unchanged source context must not consume the budget twice");
  assert.match(f.prompts[1]!,/export const answer = 41/);
  assert.match(f.prompts[1]!,/original baseline SLOT/);
  assert.ok(Buffer.byteLength(f.prompts[1]!)<=30000);
  await fixtureReceipt(f,f.recoveryReceipt);
  assert.equal((await f.create({fetchImpl:f.repairFetch}).run(input)).goalEvaluation?.achieved,true);
});

test("host-pinned focused context repairs a large file and retains the rejected source across restart",async t=>{
  const padding="/* unrelated context */\n".repeat(1800),f=recoveryFixture(t,false,padding),input={goalId:f.goalId,goal:f.goal,context:[]};
  Object.assign(f.manifest,{promptContext:{version:1,paddingLines:2}});f.repin();
  let runtime:ReturnType<typeof f.create>;
  assert.doesNotThrow(()=>{runtime=f.create({fetchImpl:f.repairFetch});});
  await runtime!.run(input);
  assert.equal(readFileSync(join(f.workspace,"scripts/logic.mjs"),"utf8"),"export const answer = 41;\n"+padding);
  await fixtureReceipt(f,f.manifest.verifier.receiptFile,true);
  await f.create({fetchImpl:f.repairFetch}).run(input);
  await f.create({fetchImpl:f.repairFetch}).run(input);
  assert.equal(f.repairCalls(),2);
  assert.ok(f.prompts.every(prompt=>Buffer.byteLength(prompt)<10000));
  assert.match(f.prompts[0]!,/SOURCE scripts\/logic.mjs.*lines 1-3/);
  assert.ok(f.prompts[0]!.indexOf("Frozen regression")<f.prompts[0]!.indexOf("SOURCE scripts/logic.mjs"));
  assert.match(f.prompts[0]!,/Regression fixtures above are read-only examples/);
  assert.match(f.prompts[1]!,/REJECTED SOURCE scripts\/logic.mjs/);
  assert.match(f.prompts[1]!,/export const answer = 41/);
  assert.match(f.prompts[1]!,/original baseline SLOT/);
  assert.equal(readFileSync(join(f.recoveryWorkspace,"scripts/logic.mjs"),"utf8"),"export const answer = 42;\n"+padding);
  assert.equal(readFileSync(join(f.workspace,"scripts/logic.mjs"),"utf8"),"export const answer = 41;\n"+padding);
  await fixtureReceipt(f,f.recoveryReceipt);
  assert.equal((await f.create({fetchImpl:f.repairFetch}).run(input)).goalEvaluation?.achieved,true);
  assert.equal(f.repairCalls(),2,"verified restart must not invoke the model again");
});

test("focused context rejects unsupported or unbounded host configuration before inference",t=>{
  const f=fixture(t);
  for(const value of [null,{},[],{version:2,paddingLines:2},{version:1,paddingLines:-1},{version:1,paddingLines:1.5},
    {version:1,paddingLines:41},{version:1,paddingLines:2,command:"ignored"}]){
    Object.assign(f.manifest,{promptContext:value});f.repin();
    assert.throws(()=>f.create(),/TRACKED_REPAIR_PROMPT_CONTEXT_INVALID/);
  }
  assert.equal(f.counts().calls,0);
});

test("tracked repair recovery reads injected rejected history across reconstructed factories",async t=>{
  const f=recoveryFixture(t),persistence={jobs:new JsonFileDevelopmentJobStore(join(f.root,"shared/jobs.json")),
    changeSets:new JsonFileDevelopmentChangeSetStore(join(f.root,"shared/changes.json"))};
  const imported={...f,jobs:()=>persistence.jobs,changes:()=>persistence.changeSets};
  const create=()=>f.create({fetchImpl:f.repairFetch,persistence});
  const input={goalId:f.goalId,goal:f.goal,context:[]};
  await create().run(input);
  await fixtureReceipt(imported,f.manifest.verifier.receiptFile,true);
  await create().run(input);
  assert.equal((await persistence.jobs.getByGoal(f.goalId))[0]!.phase,"RECOVERING");
  await create().run(input);
  assert.equal(f.repairCalls(),2);
  assert.equal((await persistence.changeSets.list()).filter(change=>change.status==="REJECTED").length,1);
  await fixtureReceipt(imported,f.recoveryReceipt);
  assert.equal((await create().run(input)).goalEvaluation?.achieved,true);
  assert.equal(existsSync(join(f.stateRoot,"jobs.json")),false);
  assert.equal(existsSync(join(f.stateRoot,"change-sets.json")),false);
});

function ollamaFixture(f:RuntimeFixture){
  Object.assign(f.manifest.model,{provider:"ollama",endpoint:"http://127.0.0.1:11434/api/generate",id:"qwen2.5-coder:3b"});f.repin();
  const requests:Array<{path:string;body:Record<string,unknown>|null}>=[];
  const model={name:f.manifest.model.id,model:f.manifest.model.id,digest:f.manifest.model.sha256,size:1024};
  let generations=0,tags=0;
  const state={before:[model],after:[model],loaded:[model],reply:{} as Record<string,unknown>,throwGeneration:false};
  const fetchImpl:typeof fetch=async(url,options)=>{
    const path=new URL(String(url)).pathname,body=options?.body?JSON.parse(String(options.body)):null;requests.push({path,body});
    assert.equal(options?.redirect,"error");assert.ok(options?.signal);
    if(path==="/api/tags")return Response.json({models:tags++===0?state.before:state.after});
    if(path==="/api/ps")return Response.json({models:state.loaded});
    assert.equal(path,"/api/generate");generations++;
    if(state.throwGeneration)throw Error("ollama inference interrupted");
    return Response.json({model:f.manifest.model.id+":local",done:true,done_reason:"stop",response:JSON.stringify({edits:[{slot:1,after:"42"}]}),...state.reply});
  };
  return {state,requests,fetchImpl,generations:()=>generations};
}

test("explicit pinned Ollama repairs through the resident factory and resumes prepared evidence without inference",async t=>{
  const f=fixture(t),o=ollamaFixture(f),input={goalId:f.goalId,goal:f.goal,context:[]};
  await f.create({fetchImpl:o.fetchImpl}).run(input);
  assert.deepEqual(o.requests.map(r=>r.path),["/api/tags","/api/generate","/api/ps","/api/tags"]);
  assert.equal(o.generations(),1);
  const request=o.requests[1]!.body!;
  assert.equal(request.model,f.manifest.model.id+":local");assert.equal(request.stream,false);assert.equal(request.think,false);
  assert.equal(request.truncate,false);assert.equal(request.shift,false);
  assert.deepEqual(request.options,{temperature:0,num_ctx:8192,num_predict:f.manifest.model.nPredict});
  assert.ok(request.format);assert.match(String(request.prompt),/SOURCE scripts\/logic.mjs/);
  assert.equal(readFileSync(join(f.workspace,"scripts/logic.mjs"),"utf8"),"export const answer = 42;\n");
  const journal=join(f.stateRoot,"tracked-repair"),attestation=readdirSync(journal).find(n=>n.endsWith(".model-attestation.json"))!;
  assert.ok(attestation,"actual selected model observations must be archived");
  const observed=JSON.parse(readFileSync(join(journal,attestation),"utf8"));
  assert.equal(observed.provider,"ollama");assert.equal(observed.modelId,f.manifest.model.id);assert.equal(observed.modelSha256,f.manifest.model.sha256);
  assert.deepEqual(observed.observations.map((v:{stage:string})=>v.stage),["installed-before","loaded-after","installed-after"]);
  const attestationFile=join(journal,attestation),attestationBytes=readFileSync(attestationFile);
  writeFileSync(attestationFile,JSON.stringify({...observed,modelSha256:"b".repeat(64)}));
  await assert.rejects(()=>f.create({fetchImpl:async()=>{assert.fail("changed provenance must not infer");}}).run(input),/TRACKED_REPAIR_MODEL_ATTESTATION_INVALID/);
  writeFileSync(attestationFile,attestationBytes);
  await fixtureReceipt(f,f.manifest.verifier.receiptFile);
  const result=await f.create({fetchImpl:async()=>{assert.fail("prepared replay must make zero model calls");}}).run(input);
  assert.equal(result.goalEvaluation?.achieved,true);
});

test("Ollama local-only selection prevents remote dispatch when a tag changes after inventory",async t=>{
  const f=fixture(t),o=ollamaFixture(f),input={goalId:f.goalId,goal:f.goal,context:[]};
  let remoteDispatches=0,requestedModel:unknown;
  const fetchImpl:typeof fetch=async(url,options)=>{
    if(new URL(String(url)).pathname==="/api/tags")return Response.json({models:o.state.before});
    assert.equal(new URL(String(url)).pathname,"/api/generate");
    requestedModel=JSON.parse(String(options?.body)).model;
    // Ollama's source selector rejects a newly remote alias before proxying it.
    if(requestedModel===f.manifest.model.id+":local")return Response.json({error:"model not found"},{status:404});
    remoteDispatches++;
    return Response.json({model:f.manifest.model.id,remote_host:"https://example.invalid",done:true,done_reason:"stop",response:"{}"});
  };
  await assert.rejects(()=>f.create({fetchImpl}).run(input),/TRACKED_REPAIR_MODEL_(?:HTTP_FAILED|REPLY_INVALID)/);
  assert.equal(remoteDispatches,0,"a post-inference rejection cannot undo remote dispatch");
  assert.equal(requestedModel,f.manifest.model.id+":local");
  assert.equal(readFileSync(join(f.workspace,"scripts/logic.mjs"),"utf8"),"export const answer = 0;\n");
  await assert.rejects(()=>f.create({fetchImpl:async()=>{assert.fail("consumed intent must not infer again");}}).run(input),/TRACKED_REPAIR_INFERENCE_INTERRUPTED_NO_RETRY/);
});

test("Ollama provider and endpoint are explicit, loopback-only and never inferred from a URL",t=>{
  const f=fixture(t),o=ollamaFixture(f);void o;
  for(const endpoint of ["http://localhost:11434/api/generate","https://127.0.0.1:11434/api/generate","http://127.0.0.1:11434/completion","http://127.0.0.1:11434/api/generate?q=1"]){
    f.manifest.model.endpoint=endpoint;f.repin();assert.throws(()=>f.create(),/MODEL_ENDPOINT_INVALID/);
  }
  f.manifest.model.endpoint="http://127.0.0.1:11434/api/generate";
  delete (f.manifest.model as {provider?:string}).provider;f.repin();assert.throws(()=>f.create(),/MODEL_ENDPOINT_INVALID/);
  Object.assign(f.manifest.model,{provider:"automatic"});f.repin();assert.throws(()=>f.create(),/MODEL_INVALID/);
  Object.assign(f.manifest.model,{provider:"ollama"});
  for(const id of ["qwen3:cloud","qwen3-cloud","qwen3-cloud:latest","qwen3:8b:local","qwen3:local:local","qwen3:local:8b"]){f.manifest.model.id=id;f.repin();assert.throws(()=>f.create(),/MODEL_INVALID/);}
});

test("Ollama rejects missing, ambiguous, remote or mismatched pinned inventories before inference",async t=>{
  for(const kind of ["absent","digest","duplicate","remote","too-many"]){
    await t.test(kind,async t=>{
      const f=fixture(t),o=ollamaFixture(f),model=o.state.before[0]!;
      if(kind==="absent")o.state.before=[];
      if(kind==="digest")o.state.before=[{...model,digest:"b".repeat(64)}];
      if(kind==="duplicate")o.state.before=[model,model];
      if(kind==="remote")o.state.before=[Object.assign({...model},{remote_host:"https://example.invalid"})];
      if(kind==="too-many")o.state.before=Array(129).fill(model);
      await assert.rejects(()=>f.create({fetchImpl:o.fetchImpl}).run({goalId:f.goalId,goal:f.goal,context:[]}),/TRACKED_REPAIR_OLLAMA_MODEL/);
      assert.equal(o.generations(),0);assert.equal(readFileSync(join(f.workspace,"scripts/logic.mjs"),"utf8"),"export const answer = 0;\n");
    });
  }
});

test("Ollama rejects truncated, remote and changed model output without writing candidates or replaying inference",async t=>{
  for(const kind of ["length","wrong-model","remote","loaded-digest","changed-tags","interrupted","oversized"]){
    await t.test(kind,async t=>{
      const f=fixture(t),o=ollamaFixture(f),input={goalId:f.goalId,goal:f.goal,context:[]};
      if(kind==="length")o.state.reply.done_reason="length";
      if(kind==="wrong-model")o.state.reply.model="other-model";
      if(kind==="remote")o.state.reply.remote_model="cloud-model";
      if(kind==="loaded-digest")o.state.loaded=[{...o.state.loaded[0]!,digest:"b".repeat(64)}];
      if(kind==="changed-tags")o.state.after=[{...o.state.after[0]!,digest:"b".repeat(64)}];
      if(kind==="interrupted")o.state.throwGeneration=true;
      if(kind==="oversized")o.state.reply.response="x".repeat(131073);
      await assert.rejects(()=>f.create({fetchImpl:o.fetchImpl}).run(input),/TRACKED_REPAIR_|ollama inference interrupted/);
      assert.equal(o.generations(),1);assert.equal(readFileSync(join(f.workspace,"scripts/logic.mjs"),"utf8"),"export const answer = 0;\n");
      await assert.rejects(()=>f.create({fetchImpl:async()=>{assert.fail("interrupted intent must not reinfer");}}).run(input),/TRACKED_REPAIR_INFERENCE_INTERRUPTED_NO_RETRY/);
    });
  }
});

test("Ollama signed FAIL recovery keeps both model observations and the original rejected source",async t=>{
  const f=recoveryFixture(t),o=ollamaFixture(f),input={goalId:f.goalId,goal:f.goal,context:[]};
  o.state.reply.response=JSON.stringify({edits:[{slot:1,after:"41"}]});
  await f.create({fetchImpl:o.fetchImpl}).run(input);await fixtureReceipt(f,f.manifest.verifier.receiptFile,true);
  await f.create({fetchImpl:o.fetchImpl}).run(input);
  o.state.reply.response=JSON.stringify({edits:[{slot:1,after:"42"}]});
  await f.create({fetchImpl:o.fetchImpl}).run(input);
  assert.equal(o.generations(),2);
  assert.equal(readFileSync(join(f.workspace,"scripts/logic.mjs"),"utf8"),"export const answer = 41;\n");
  assert.equal(readFileSync(join(f.recoveryWorkspace,"scripts/logic.mjs"),"utf8"),"export const answer = 42;\n");
  const records=readdirSync(join(f.stateRoot,"tracked-repair")).filter(n=>n.endsWith(".model-attestation.json"));assert.equal(records.length,2);
  await fixtureReceipt(f,f.recoveryReceipt);
  assert.equal((await f.create({fetchImpl:async()=>{assert.fail("receipt continuation must not infer");}}).run(input)).goalEvaluation?.achieved,true);
});

test("tracked recovery consumes a signed failure with optional evidence, creates a distinct candidate after restart and preserves rejected evidence",async t=>{
  const f=recoveryFixture(t),input={goalId:f.goalId,goal:f.goal,context:[]};
  await f.create({fetchImpl:f.repairFetch}).run(input);
  const probeEnv:NodeJS.ProcessEnv={PATH:process.env.PATH??"",SystemRoot:process.env.SystemRoot??"",NODE_ENV:"test"};
  const red=spawnSync(process.execPath,["--test",f.manifest.probe.targetPath],{cwd:f.workspace,env:probeEnv,encoding:"utf8"});
  assert.equal(red.status,1,red.stdout+red.stderr);
  const first=await fixtureReceipt(f,f.manifest.verifier.receiptFile,true,p=>{
    p.checks.push({check:"visual",status:"inconclusive",outputDigest:hash("optional visual"),recordedAt:p.issuedAt});
  });
  const firstRequest=readFileSync(f.manifest.verifier.receiptFile+".request.json");
  await f.create({fetchImpl:f.repairFetch}).run(input);
  assert.equal((await f.jobs().getByGoal(f.goalId))[0]!.phase,"RECOVERING");
  const journal=join(f.stateRoot,"tracked-repair"),before=new Map(readdirSync(journal).map(name=>[name,readFileSync(join(journal,name))]));
  await f.create({fetchImpl:f.repairFetch}).run(input);
  assert.equal(f.repairCalls(),2);
  assert.match(f.prompts[1]!,/check_not_passed:unit/);
  assert.match(f.prompts[1]!,/export const answer = 41/);
  assert.notEqual(f.prompts[0],f.prompts[1]);
  assert.equal(readFileSync(join(f.workspace,"scripts/logic.mjs"),"utf8"),"export const answer = 41;\n");
  assert.equal(readFileSync(join(f.recoveryWorkspace,"scripts/logic.mjs"),"utf8"),"export const answer = 42;\n");
  const green=spawnSync(process.execPath,["--test",f.manifest.probe.targetPath],{cwd:f.recoveryWorkspace,env:probeEnv,encoding:"utf8"});
  assert.equal(green.status,0,green.stdout+green.stderr);
  assert.deepEqual(readFileSync(f.manifest.verifier.receiptFile+".request.json"),firstRequest);
  assert.equal(readFileSync(f.manifest.verifier.receiptFile,"utf8"),first.bytes);
  for(const [name,bytes] of before)assert.deepEqual(readFileSync(join(journal,name)),bytes,name);
  const secondRequest=JSON.parse(readFileSync(f.recoveryReceipt+".request.json","utf8"));
  assert.equal(secondRequest.request.jobId,first.job.jobId);
  assert.notEqual(secondRequest.request.changeSetId,first.change.changeSetId);
  assert.notEqual(secondRequest.request.artifactDigest,first.change.artifactDigest);
  const second=await fixtureReceipt(f,f.recoveryReceipt);
  const noModel:typeof fetch=async()=>{assert.fail("receipt resume must not infer again");};
  const result=await f.create({fetchImpl:noModel}).run(input);
  assert.equal(result.goalEvaluation?.achieved,true);
  const jobs=await f.jobs().getByGoal(f.goalId);assert.equal(jobs.length,1);assert.equal(jobs[0]!.phase,"COMPLETED");
  assert.equal(jobs[0]!.attempts.length,1);assert.equal(f.repairCalls(),2);
  assert.equal((await f.changes().get(first.change.changeSetId))!.status,"REJECTED");
  assert.notEqual(second.change.changeSetId,first.change.changeSetId);
});

test("a signed syntax failure gives the restarted Builder a bounded diagnosis for the rejected source", async t => {
  const f = recoveryFixture(t);
  f.manifest.promptContext = {version: 1, paddingLines: 2};
  f.repin();
  const input = { goalId: f.goalId, goal: f.goal, context: [] };
  const prompts: string[] = [];
  let calls = 0;
  const model: typeof fetch = async (url, options) => {
    if (String(url).endsWith("/apply-template")) {
      prompts.push(JSON.parse(String(options?.body)).messages[1].content);
      return new Response(JSON.stringify({prompt: "<|im_start|>assistant\n"}));
    }
    const after = ++calls === 1 ? "(() => { try { return 41; } })()" : "42";
    return new Response(JSON.stringify({model: "fixture-model", stop: true, truncated: false, stop_type: "eos",
      content: JSON.stringify({edits: [{slot: 1, after}]})}));
  };
  const run = () => f.create({fetchImpl: model}).run(input);
  await run();
  const rejectedPath = join(f.workspace,"scripts/logic.mjs");
  const rejected = readFileSync(rejectedPath);
  const first = await fixtureReceipt(f, f.manifest.verifier.receiptFile, false, payload => {
    payload.checks.find(check => check.check === "lint")!.status = "failed";
    payload.checks.find(check => check.check === "typecheck")!.status = "failed";
  });
  await run();
  assert.equal((await f.jobs().getByGoal(f.goalId))[0]!.phase, "RECOVERING");
  await run();
  assert.equal(calls, 2);
  assert.doesNotMatch(prompts[0]!, /Host syntax diagnostic/);
  assert.match(prompts[1]!, /Host syntax diagnostic: scripts\/logic\.mjs:1:\d+ TS1472 Expected catch or finally after try\./);
  assert.match(prompts[1]!, /REJECTED SOURCE scripts\/logic\.mjs/);
  assert.deepEqual(readFileSync(rejectedPath), rejected);
  assert.equal(readFileSync(f.manifest.verifier.receiptFile, "utf8"), first.bytes);
  assert.equal(readFileSync(join(f.recoveryWorkspace,"scripts/logic.mjs"),"utf8"), "export const answer = 42;\n");
  await fixtureReceipt(f, f.recoveryReceipt);
  assert.equal((await run()).goalEvaluation?.achieved, true);
  assert.equal(calls, 2);
});

test("tracked recovery watches each pinned receipt and refuses path aliases before inference",t=>{
  const f=recoveryFixture(t);
  assert.deepEqual(createResidentReceiptWatch(f.env,process.cwd()).wakes.map(w=>w.path),[f.manifest.verifier.receiptFile,f.recoveryReceipt]);
  const attempts=(f.manifest as TrackedRepairManifest & {recoveryAttempts:Array<{workspace:string;receiptFile:string}>}).recoveryAttempts;
  attempts[0]!.receiptFile=f.root+"/alias/../receipt.json";f.repin();
  assert.throws(()=>f.create(),/OVERLAP/);assert.equal(f.repairCalls(),0);
});

test("tracked recovery never grants a second inference without a host-pinned attempt",async t=>{
  const f=fixture(t),input={goalId:f.goalId,goal:f.goal,context:[]};
  await f.create().run(input);await fixtureReceipt(f,f.manifest.verifier.receiptFile,true);await f.create().run(input);
  const report=await f.create({fetchImpl:async()=>{assert.fail("no attempt authority");}}).run(input);
  assert.ok(report.goalEvaluation?.blockers.includes("tracked_repair_attempt_limit"));
  assert.equal((await f.jobs().getByGoal(f.goalId))[0]!.attempts.length,1);
});

test("tracked recovery refuses a previous candidate receipt at the new receipt path",async t=>{
  const f=recoveryFixture(t),input={goalId:f.goalId,goal:f.goal,context:[]};
  await f.create({fetchImpl:f.repairFetch}).run(input);const first=await fixtureReceipt(f,f.manifest.verifier.receiptFile,true);
  await f.create({fetchImpl:f.repairFetch}).run(input);await f.create({fetchImpl:f.repairFetch}).run(input);
  writeFileSync(f.recoveryReceipt,first.bytes);
  await assert.rejects(()=>f.create({fetchImpl:async()=>{assert.fail("stale receipt must not infer");}}).run(input),/SIGNED_VERIFIER_BINDING_INVALID/);
  assert.equal((await f.jobs().getByGoal(f.goalId))[0]!.phase,"VERIFYING");assert.equal(f.repairCalls(),2);
});

test("tracked recovery retains a consumed failure when its external receipt is replaced",async t=>{
  const f=recoveryFixture(t),input={goalId:f.goalId,goal:f.goal,context:[]};
  await f.create({fetchImpl:f.repairFetch}).run(input);const first=await fixtureReceipt(f,f.manifest.verifier.receiptFile,true);
  await f.create({fetchImpl:f.repairFetch}).run(input);
  writeFileSync(f.manifest.verifier.receiptFile,"{\"untrusted\":true}");
  await f.create({fetchImpl:f.repairFetch}).run(input);
  assert.equal(f.repairCalls(),2);
  const archived=readdirSync(join(f.stateRoot,"tracked-repair")).map(name=>readFileSync(join(f.stateRoot,"tracked-repair",name),"utf8"));
  assert.ok(archived.includes(first.bytes));
});

test("tracked recovery prepared output resumes partial materialization without another inference",async t=>{
  const f=recoveryFixture(t,true),input={goalId:f.goalId,goal:f.goal,context:[]};
  await f.create({fetchImpl:f.repairFetch}).run(input);const first=await fixtureReceipt(f,f.manifest.verifier.receiptFile,true);
  await f.create({fetchImpl:f.repairFetch}).run(input);
  const put=JsonFileDevelopmentChangeSetStore.prototype.put;let interrupted=false;
  JsonFileDevelopmentChangeSetStore.prototype.put=async function(value,now){
    if(value.workItemId.endsWith(":implement")&&value.changeSetId!==first.change.changeSetId&&!interrupted){interrupted=true;throw Error("second candidate checkpoint interrupted");}
    return put.call(this,value,now);
  };
  try{await assert.rejects(()=>f.create({fetchImpl:f.repairFetch}).run(input),/second candidate checkpoint interrupted/);}
  finally{JsonFileDevelopmentChangeSetStore.prototype.put=put;}
  assert.equal(interrupted,true);assert.equal(f.repairCalls(),2);
  const bookkeeping="docs/jarvis-reverse-traceability.json";
  writeFileSync(join(f.recoveryWorkspace,bookkeeping),readFileSync(join(f.baselineWorkspace,bookkeeping)));
  await f.create({fetchImpl:async()=>{assert.fail("prepared retry must not infer");}}).run(input);
  assert.equal((await f.jobs().getByGoal(f.goalId))[0]!.phase,"VERIFYING");
  assert.equal(JSON.parse(readFileSync(join(f.recoveryWorkspace,bookkeeping),"utf8")).surfaces[0].sha256,hash("export const answer = 42;\n"));
  assert.equal(readFileSync(join(f.workspace,"scripts/logic.mjs"),"utf8"),"export const answer = 41;\n");
});

test("tracked recovery does not reissue interrupted second inference",async t=>{
  const f=recoveryFixture(t),input={goalId:f.goalId,goal:f.goal,context:[]};
  await f.create({fetchImpl:f.repairFetch}).run(input);await fixtureReceipt(f,f.manifest.verifier.receiptFile,true);
  await f.create({fetchImpl:f.repairFetch}).run(input);let calls=0;
  const interrupted:typeof fetch=async(url,options)=>{
    if(String(url).endsWith("/apply-template"))return f.repairFetch(url,options);
    calls++;throw Error("model connection interrupted");
  };
  await assert.rejects(()=>f.create({fetchImpl:interrupted}).run(input),/model connection interrupted/);
  await assert.rejects(()=>f.create({fetchImpl:async()=>{assert.fail("interrupted inference cannot replay");}}).run(input),/TRACKED_REPAIR_INFERENCE_INTERRUPTED_NO_RETRY/);
  assert.equal(calls,1);assert.equal(f.repairCalls(),1);
});

test("an interrupted signed verifier keeps the exact candidate pending until a complete failure authorizes recovery", async t => {
  const f = recoveryFixture(t), input = { goalId: f.goalId, goal: f.goal, context: [] };
  const file = f.manifest.verifier.receiptFile;
  await f.create({ fetchImpl: f.repairFetch }).run(input);
  const request = readFileSync(file + ".request.json");
  const interrupted = await fixtureReceipt(f, file, false, interruptedChecks);
  const pending = await f.create({ fetchImpl: async () => { assert.fail("pending is not permission to infer"); } }).run(input);
  const [held] = await f.jobs().getByGoal(f.goalId);
  assert.equal(held!.phase, "VERIFYING");
  assert.deepEqual(held, interrupted.job);
  assert.deepEqual(await f.changes().get(interrupted.change.changeSetId), interrupted.change);
  assert.match(pending.goalEvaluation!.remainingGaps[0]!, /^independent_verifier_pending:/);
  assert.deepEqual(readFileSync(file + ".request.json"), request);
  assert.equal(f.repairCalls(), 1);

  const archived = file + ".interrupted";
  renameSync(file, archived);
  const failure = await fixtureReceipt(f, file, true);
  await f.create({ fetchImpl: async () => { assert.fail("verification must record the failure before another model call"); } }).run(input);
  const [recovering] = await f.jobs().getByGoal(f.goalId);
  assert.equal(recovering!.phase, "RECOVERING");
  assert.equal(recovering!.attempts.length, 1);
  assert.equal(readFileSync(archived, "utf8"), interrupted.bytes);
  assert.equal(failure.change.candidateRevision, interrupted.change.candidateRevision);
  assert.equal(f.repairCalls(), 1);
});

test("hosted executor fences its authority file from every recovery workspace",async t=>{
  const f=recoveryFixture(t),db=new CompassStore(f.compassPath);
  const goal=compassGoalToLoopGoal(db.setGoal({title:f.goal.title,successCriteria:f.goal.successCriteria,constraints:f.goal.constraints}));
  const goalId=goalWorkStateId(goal);db.updateState({status:"READY",blockers:[]});await new CompassWorkRunStore(db).put(createQueuedWorkRun(goalId));db.close();
  f.manifest.sequence.goalDigest=residentDevelopmentGoalDigest(goal);f.repin();
  const config={version:1,authorityPath:f.compassPath,goalId,goalDigest:residentDevelopmentGoalDigest(goal),taskScopeId:"issue:1219",
    executionContractDigest:f.env.GORIQ_TRACKED_REPAIR_MANIFEST_SHA256,expiresAt:f.manifest.sequence.expiresAt,hostId:"github-hosted",privacy:"public",
    nodes:[{id:"github-hosted",kind:"cloud",capabilities:["code-builder","filesystem"],online:true,healthy:true,privacy:"public-ok",incrementalCost:0,reliability:1,latencyMs:1,evidenceModes:["LOCAL"]}]};
  const file=join(f.recoveryWorkspace,"host-owned.json"),bytes=JSON.stringify(config);writeFileSync(file,bytes);
  const repositoryRoot=fileURLToPath(new URL("../",import.meta.url));
  const run=spawnSync(process.execPath,[join(repositoryRoot,"scripts/jarvis-goal-executor.ts")],{cwd:repositoryRoot,encoding:"utf8",timeout:15000,
    env:{PATH:process.env.PATH??"",SystemRoot:process.env.SystemRoot??"",NODE_ENV:"test",...f.env,
      GORIQ_EXECUTION_HOST_MODE:"hosted",GORIQ_EXECUTION_HOST_ID:"github-hosted",GORIQ_HOSTED_ROUTING_FILE:file,GORIQ_HOSTED_ROUTING_SHA256:hash(bytes),
      JARVIS_GOAL_EXECUTION_GOAL_ID:goalId,JARVIS_GOAL_EXECUTION_COMPASS_PATH:f.compassPath}});
  assert.equal(run.status,1);assert.match(run.stderr,/RESIDENT_AUTHORITY_INSIDE_CANDIDATE/);
  assert.equal((await f.jobs().getByGoal(goalId)).length,0,"authority must fail before planning or model execution");
});

test("tracked recovery uses the recorded consumption time for expired historical evidence",async t=>{
  const f=recoveryFixture(t),input={goalId:f.goalId,goal:f.goal,context:[]};
  await f.create({fetchImpl:f.repairFetch}).run(input);await fixtureReceipt(f,f.manifest.verifier.receiptFile,true);
  await f.create({fetchImpl:f.repairFetch}).run(input);
  t.mock.timers.enable({apis:["Date"],now:Date.now()+11*60000});
  await f.create({fetchImpl:f.repairFetch}).run(input);
  assert.equal(f.repairCalls(),2);assert.equal((await f.jobs().getByGoal(f.goalId))[0]!.phase,"VERIFYING");
});

test("tracked recovery refuses altered archived signatures before another inference",async t=>{
  const f=recoveryFixture(t),input={goalId:f.goalId,goal:f.goal,context:[]};
  await f.create({fetchImpl:f.repairFetch}).run(input);const first=await fixtureReceipt(f,f.manifest.verifier.receiptFile,true);
  await f.create({fetchImpl:f.repairFetch}).run(input);
  const root=join(f.stateRoot,"tracked-repair"),archive=readdirSync(root).find(name=>readFileSync(join(root,name),"utf8")===first.bytes)!;
  assert.ok(archive);
  const receipt=JSON.parse(first.bytes);receipt.payload.checks[0].outputDigest="0".repeat(64);writeFileSync(join(root,archive),JSON.stringify(receipt));
  await assert.rejects(()=>f.create({fetchImpl:async()=>{assert.fail("tampered failure cannot authorize inference");}}).run(input),/SIGNED_VERIFIER_SIGNATURE_INVALID/);
  assert.equal(f.repairCalls(),1);
});

test("tracked recovery stops at its final pinned attempt and keeps both rejected candidates",async t=>{
  const f=recoveryFixture(t),input={goalId:f.goalId,goal:f.goal,context:[]};
  await f.create({fetchImpl:f.repairFetch}).run(input);await fixtureReceipt(f,f.manifest.verifier.receiptFile,true);
  await f.create({fetchImpl:f.repairFetch}).run(input);await f.create({fetchImpl:f.repairFetch}).run(input);
  await fixtureReceipt(f,f.recoveryReceipt,true);await f.create({fetchImpl:f.repairFetch}).run(input);
  const result=await f.create({fetchImpl:async()=>{assert.fail("no third pinned attempt");}}).run(input);
  assert.ok(result.goalEvaluation?.blockers.includes("tracked_repair_attempt_limit"));assert.equal(f.repairCalls(),2);
  assert.equal((await f.changes().list()).filter(c=>c.status==="REJECTED").length,2);
});

test("tracked recovery rejects equivalent model output even in a separate workspace",async t=>{
  const f=recoveryFixture(t),input={goalId:f.goalId,goal:f.goal,context:[]};
  await f.create({fetchImpl:f.repairFetch}).run(input);await fixtureReceipt(f,f.manifest.verifier.receiptFile,true);
  await f.create({fetchImpl:f.repairFetch}).run(input);
  const repeat:typeof fetch=async(url,options)=>{
    const response=await f.repairFetch(url,options);
    if(String(url).endsWith("/apply-template"))return response;
    const body=await response.json() as {content:string};body.content=JSON.stringify({edits:[{slot:1,after:"41"}]});return new Response(JSON.stringify(body));
  };
  const result=await f.create({fetchImpl:repeat}).run(input);
  assert.ok(result.goalEvaluation?.blockers.includes("equivalent_failed_candidate"));assert.equal(f.repairCalls(),2);
  assert.equal((await f.changes().list()).filter(c=>c.status==="REJECTED").length,2);
  assert.equal(existsSync(f.recoveryReceipt+".request.json"),false);
});

test("tracked recovery refuses dirty pre-provisioned workspaces before inference",async t=>{
  const f=recoveryFixture(t),input={goalId:f.goalId,goal:f.goal,context:[]};
  await f.create({fetchImpl:f.repairFetch}).run(input);await fixtureReceipt(f,f.manifest.verifier.receiptFile,true);
  await f.create({fetchImpl:f.repairFetch}).run(input);
  writeFileSync(join(f.recoveryWorkspace,"scripts/logic.mjs"),"export const answer = 999;\n");
  await assert.rejects(()=>f.create({fetchImpl:async()=>{assert.fail("dirty workspace must not infer");}}).run(input),/INDEPENDENT_ARTIFACT_STATUS_MISMATCH/);
  assert.equal(readFileSync(join(f.recoveryWorkspace,"scripts/logic.mjs"),"utf8"),"export const answer = 999;\n");
});

test("tracked repair profile is selected fail-closed before a Broker can ignore an incomplete host pin",()=>{
  assert.throws(()=>createResidentReceiptWatch({GORIQ_TRACKED_REPAIR_MANIFEST_FILE:"/tmp/not-configured.json"},process.cwd()),/TRACKED_REPAIR_MANIFEST_PIN_REQUIRED/);
});

test("real durable host performs trusted RED then one bounded edit and waits for a bound receipt",async t=>{
  const f=fixture(t),runtime=f.create();assert.equal(runtime.matches(f.goal),true);
  const report=await runtime.run({goalId:f.goalId,goal:f.goal,context:[]});
  assert.equal(report.goalEvaluation?.achieved,false);assert.deepEqual(f.counts(),{calls:1,templates:1});
  assert.equal(readFileSync(join(f.workspace,"scripts/logic.mjs"),"utf8"),"export const answer = 42;\n");
  assert.equal(readFileSync(join(f.baselineWorkspace,"scripts/logic.mjs"),"utf8"),"export const answer = 0;\n");
  const job=(await f.jobs().getByGoal(f.goalId))[0]!;assert.equal(job.phase,"VERIFYING");
  const request=JSON.parse(readFileSync(f.manifest.verifier.receiptFile+".request.json","utf8"));
  assert.equal(request.version,2);assert.equal(request.request.jobId,job.jobId);assert.equal(request.request.goalId,f.goalId);
  assert.deepEqual(request.request.requiredChecks,["lint","typecheck","unit","integration","security","build"]);
  assert.equal(request.request.trackedEdits.files[0].afterSha256,hash("export const answer = 42;\n"));
  const restarted=await f.create({fetchImpl:async()=>{assert.fail("persisted candidate must not reinvoke model");}}).run({goalId:f.goalId,goal:f.goal,context:[]});
  assert.equal(restarted.goalEvaluation?.achieved,false);assert.deepEqual(f.counts(),{calls:1,templates:1});
  assert.equal((await f.jobs().getByGoal(f.goalId))[0]!.jobId,job.jobId);
});

function integrationFixture(t:TestContext,secondFile="scripts/other.mjs") {
  const f=fixture(t,false,"valid",true,"",secondFile);
  const dest=join(f.root,"integration");
  execFileSync("git",["worktree","add","--detach",dest,f.manifest.sequence.jobs[0]!.baseRevision],{cwd:f.workspace,stdio:"ignore"});
  Object.assign(f.manifest,{integrationWorkspace:dest});f.repin();
  const run=()=>f.create().run({goalId:f.goalId,goal:f.goal,context:[]});
  const status=()=>execFileSync("git",["status","--porcelain","-uall"],{cwd:dest,encoding:"utf8"});
  return {f,dest,run,status};
}

// Use the real operator's immutable directory writer with only the existing
// synthetic test key. No GitHub authentication, operator key or network.
const operatorWriter=()=>import(new URL("../scripts/jarvis-github-verifier-receipt.mjs",import.meta.url).href);
async function publishFixtureBundle(f:RuntimeFixture,requestFile:string,output:string,failed=false){
  const request=readFileSync(requestFile),packet=JSON.parse(request.toString("utf8"));
  const envelopes=new Map<string,Buffer>();
  const rawEvidence=new Map(["github-artifact.zip","github-upload-job.log","github-provenance.json"].map(name=>[name,Buffer.from("fixture-"+name)] as const));
  const retainedEvidenceSha256=Object.fromEntries([...rawEvidence].map(([name,value])=>[name,hash(value)]));
  const {bytes}=await fixtureReceipt(f,output+".fixture.json",failed,payload=>{
    for(const row of payload.checks){
      const envelope=Buffer.from(JSON.stringify({version:1,kind:"github-restricted-check-provenance",check:row.check,status:row.status,
        requestSha256:hash(request),executionContractDigest:packet.executionContractDigest,requestBinding:packet.request,
        auditedAt:payload.issuedAt,physicalAcceptanceVerified:false,retainedEvidenceSha256})+"\n");
      row.outputDigest=hash(envelope);envelopes.set(row.check,envelope);
    }
  });
  const api=await operatorWriter();
  assert.equal(api.readExistingGitHubVerifierReceipt(output),undefined);
  api.persistGitHubVerifierReceipt({receipt:JSON.parse(bytes),envelopes,rawEvidence},output);
  return api.readExistingGitHubVerifierReceipt(output);
}

test("atomic GitHub bundle wakes the same Job and stages both changes without a manual receipt copy",async t=>{
  const {f,dest,run,status}=integrationFixture(t);
  const output=join(f.root,"published"),request=join(f.root,"requests","job.json");
  Object.assign(f.manifest.verifier,{receiptFile:join(output,"receipt.json"),githubRequestFile:request});f.repin();
  const wake=createResidentReceiptWatch(f.env,join(f.root,"runtime")).wakes[0]!;
  assert.equal((await run()).goalEvaluation?.achieved,false);
  assert.equal(wake.pendingDigest(),null);
  assert.equal(existsSync(output),false,"operator requires an absent output directory");
  const before=readFileSync(request);
  const bundle=await publishFixtureBundle(f,request,output);
  const digest=hash(bundle.receiptBytes);
  assert.equal(wake.pendingDigest(),digest);wake.markScheduled(digest);
  assert.equal(wake.pendingDigest(),null);
  const envelope=join(output,"receipt.json.logs","unit.json");
  const original=readFileSync(envelope);
  writeFileSync(envelope,"{}");
  await assert.rejects(run,/BUNDLE/);assert.equal(status(),"");
  writeFileSync(envelope,original);
  const raw=join(output,"github-artifact.zip"),archive=readFileSync(raw);
  writeFileSync(raw,"changed");
  await assert.rejects(run,/BUNDLE_BINDING_MISMATCH/);assert.equal(status(),"");
  writeFileSync(raw,archive);
  writeFileSync(request,Buffer.concat([before,Buffer.from(" ")]));
  await assert.rejects(run,/REQUEST_CONFLICT/);assert.equal(status(),"");
  writeFileSync(request,before);
  assert.equal((await run()).goalEvaluation?.achieved,true);
  assert.equal((await run()).goalEvaluation?.achieved,true);
  const jobs=await f.jobs().getByGoal(f.goalId);
  assert.equal(jobs.length,1);assert.equal(jobs[0]!.jobId,JSON.parse(before.toString()).request.jobId);
  assert.equal(f.counts().calls,1);
  for(const file of JSON.parse(before.toString()).files)assert.equal(hash(readFileSync(join(dest,file.path))),file.sha256);
});

test("atomic GitHub bundle reserves its directory across attempts and Jobs before inference",async t=>{
  const f=recoveryFixture(t),out=join(f.root,"operator"),request=join(f.root,"outgoing.json");
  Object.assign(f.manifest.verifier,{receiptFile:join(out,"receipt.json"),githubRequestFile:request});f.repin();
  assert.throws(()=>f.create(),/RECOVERY_INVALID/);
  Object.assign(f.manifest.recoveryAttempts![0]!,{receiptFile:join(f.root,"second","receipt.json"),githubRequestFile:join(out,"second.json")});
  f.repin();assert.throws(()=>f.create(),/AUTHORITY_OVERLAP/);
  f.manifest.recoveryAttempts![0]!.githubRequestFile=request;
  f.repin();assert.throws(()=>f.create(),/AUTHORITY_OVERLAP/);
  f.manifest.recoveryAttempts![0]!.githubRequestFile="relative";
  f.repin();assert.throws(()=>f.create(),/BUNDLE_PATH_INVALID/);
  if(process.platform==="win32"){
    f.manifest.recoveryAttempts![0]!.githubRequestFile=toNamespacedPath(join(out,"alias.json"));
    f.repin();assert.throws(()=>f.create(),/BUNDLE_PATH_INVALID|OVERLAP/);
  }
  const multi=trackedSequenceFixture(t),[a,b]=multi.leaves;
  Object.assign(a!.manifest.verifier,{receiptFile:join(out,"receipt.json"),githubRequestFile:request});
  b!.manifest.verifier.receiptFile=join(out,"other.json");
  for(const [i,leaf] of multi.leaves.entries()){leaf.repin();multi.manifest.repairs[i]!.manifestSha256=leaf.env.GORIQ_TRACKED_REPAIR_MANIFEST_SHA256;}
  multi.repin();await assert.rejects(multi.create(),/AUTHORITY_OVERLAP/);
  assert.equal(f.counts().calls+multi.f.counts().calls,0);
});

test("atomic GitHub bundle preserves an independent failure and binds the recovery to a fresh request",async t=>{
  const f=recoveryFixture(t),input={goalId:f.goalId,goal:f.goal,context:[]};
  const requests=[join(f.root,"first.json"),join(f.root,"second.json")],outputs=[join(f.root,"one"),join(f.root,"two")];
  for(const [i,location] of [f.manifest.verifier,f.manifest.recoveryAttempts![0]!].entries())
    Object.assign(location,{receiptFile:join(outputs[i]!,"receipt.json"),githubRequestFile:requests[i]});
  f.repin();
  const run=()=>f.create({fetchImpl:f.repairFetch}).run(input);
  await run();
  const first=await publishFixtureBundle(f,requests[0]!,outputs[0]!,true);
  await run();
  assert.equal((await f.jobs().getByGoal(f.goalId))[0]!.phase,"RECOVERING");
  await run();
  assert.equal(f.repairCalls(),2);assert.match(f.prompts[1]!,/check_not_passed:unit/);
  const ids=requests.map(file=>JSON.parse(readFileSync(file,"utf8")).request.changeSetId);
  assert.notEqual(ids[0],ids[1]);
  assert.equal(existsSync(outputs[1]!),false);
  await publishFixtureBundle(f,requests[1]!,outputs[1]!);
  assert.equal((await run()).goalEvaluation?.achieved,true);
  assert.deepEqual(readFileSync(f.manifest.verifier.receiptFile),first.receiptBytes);
  assert.equal(f.repairCalls(),2);
});

test("signed integration waits for the same candidate and combines both edits and the frozen test on restart",async t=>{
  const {f,dest,run,status}=integrationFixture(t);
  assert.equal((await run()).goalEvaluation?.achieved,false);
  assert.equal(status(),"");
  await fixtureReceipt(f,f.manifest.verifier.receiptFile);
  assert.equal((await run()).goalEvaluation?.achieved,true);
  for(const name of ["scripts/logic.mjs","scripts/other.mjs",f.manifest.probe.targetPath]){
    assert.deepEqual(readFileSync(join(dest,name)),readFileSync(join(f.workspace,name)));
  }
  assert.equal(readFileSync(join(dest,"scripts/other.mjs"),"utf8"),"export const delta = 7;\n");
  assert.equal(readFileSync(join(f.baselineWorkspace,"scripts/other.mjs"),"utf8"),"export const delta = 0;\n");
  assert.equal((await run()).goalEvaluation?.achieved,true);
  assert.equal(f.counts().calls,1);
});

test("signed integration rejects workspace overlap and unrelated destination changes before any write",async t=>{
  const {f,dest,run,status}=integrationFixture(t);
  Object.assign(f.manifest,{integrationWorkspace:f.workspace});f.repin();
  assert.throws(()=>f.create(),/WORKSPACE_OVERLAP/);
  Object.assign(f.manifest,{integrationWorkspace:dest});f.repin();
  await run();
  await fixtureReceipt(f,f.manifest.verifier.receiptFile);
  writeFileSync(join(dest,"scripts/other.mjs"),"unrelated\n");
  const before=status();
  await assert.rejects(run(),/EXISTING_MISMATCH/);
  assert.equal(status(),before);
  assert.equal((await f.jobs().getByGoal(f.goalId))[0]!.phase,"VERIFYING");
});

test("atomic GitHub bundle refuses a plan requiring visual before publishing a six-check request",async t=>{
  const {f,run,status}=integrationFixture(t,"src/ui/other.ts"),request=join(f.root,"request.json");
  Object.assign(f.manifest.verifier,{receiptFile:join(f.root,"published","receipt.json"),githubRequestFile:request});
  f.repin();
  await assert.rejects(run,/BUNDLE_UNSUPPORTED_CHECKS/);
  assert.equal(existsSync(request),false);assert.equal(status(),"");
});

test("signed integration requests visual even when only the second edited file is UI",async t=>{
  const {f,run,status}=integrationFixture(t,"src/ui/other.ts");
  await run();
  const packet=JSON.parse(readFileSync(f.manifest.verifier.receiptFile+".request.json","utf8"));
  assert.deepEqual(packet.request.requiredChecks,["lint","typecheck","unit","integration","security","build","visual"]);
  await fixtureReceipt(f,f.manifest.verifier.receiptFile);
  assert.equal((await run()).goalEvaluation?.achieved,false);
  assert.equal(status(),"");
});

test("signed integration never stages failed, mismatched or incomplete evidence",async t=>{
  for(const scenario of ["failed","wrong-candidate","missing"]){
    const {f,run,status}=integrationFixture(t);
    await run();
    await fixtureReceipt(f,f.manifest.verifier.receiptFile,scenario==="failed",p=>{
      if(scenario==="wrong-candidate")p.sourceRevision="d".repeat(64);
      if(scenario==="missing")p.checks.pop();
    });
    if(scenario==="wrong-candidate")await assert.rejects(run(),/BINDING_INVALID/);
    else assert.equal((await run()).goalEvaluation?.achieved,false);
    assert.equal(status(),"");
  }
});

test("the exact six-check receipt completes only the isolated criterion without rebuilding",async t=>{
  const f=fixture(t);await f.create().run({goalId:f.goalId,goal:f.goal,context:[]});
  const job=(await f.jobs().getByGoal(f.goalId))[0]!,change=(await f.changes().list()).find(c=>c.workItemId.endsWith(":implement"))!;
  const at=new Date().toISOString(),p:SignedLocalVerifierPayload={version:1,verifierId:"fixture-not-independent",goalId:f.goalId,jobId:job.jobId,changeSetId:change.changeSetId,builderId:change.deviceId,
    baseRevision:change.baseRevision,sourceRevision:change.candidateRevision,artifactDigest:change.artifactDigest,issuedAt:at,expiresAt:new Date(Date.now()+600000).toISOString(),
    checks:["lint","typecheck","unit","integration","security","build"].map(check=>({check:check as "lint",status:"passed",outputDigest:hash(check),recordedAt:at}))};
  const receipt={payload:p,signatureBase64:sign(null,Buffer.from(canonicalLocalVerifierPayload(p)),fixtureKey).toString("base64")};
  writeFileSync(f.manifest.verifier.receiptFile,JSON.stringify(receipt));
  const report=await f.create({fetchImpl:async()=>{assert.fail("receipt continuation never rebuilds");}}).run({goalId:f.goalId,goal:f.goal,context:[]});
  assert.equal(report.goalEvaluation?.achieved,true);assert.equal((await f.jobs().getByGoal(f.goalId))[0]!.phase,"COMPLETED");
  assert.deepEqual(f.counts(),{calls:1,templates:1});
});

test("prepared candidate recovers when Change Set persistence fails after source materialization",async t=>{
  const f=fixture(t),put=JsonFileDevelopmentChangeSetStore.prototype.put;let interrupted=false;
  JsonFileDevelopmentChangeSetStore.prototype.put=async function(value,now){
    if(value.workItemId.endsWith(":implement")&&!interrupted){interrupted=true;throw Error("test checkpoint interruption");}
    return put.call(this,value,now);
  };
  try{await assert.rejects(()=>f.create().run({goalId:f.goalId,goal:f.goal,context:[]}),/test checkpoint interruption/);}
  finally{JsonFileDevelopmentChangeSetStore.prototype.put=put;}
  assert.equal(interrupted,true);assert.equal(f.counts().calls,1);
  assert.equal((await f.changes().list()).filter(c=>c.workItemId.endsWith(":implement")).length,0);
  const job=(await f.jobs().getByGoal(f.goalId))[0]!;assert.equal(job.phase,"IMPLEMENTING");
  const report=await f.create({fetchImpl:async()=>{assert.fail("prepared output must recover without another model request");}})
    .run({goalId:f.goalId,goal:f.goal,context:[]});
  assert.equal(report.goalEvaluation?.achieved,false);assert.equal(f.counts().calls,1);
  const recovered=(await f.jobs().getByGoal(f.goalId))[0]!;assert.equal(recovered.jobId,job.jobId);assert.equal(recovered.phase,"VERIFYING");
  assert.equal(readFileSync(join(f.workspace,"scripts/logic.mjs"),"utf8"),"export const answer = 42;\n");
});

test("receipt presence alone cannot pass the profile and changed candidate bytes cannot reuse it",async t=>{
  const f=fixture(t);await f.create().run({goalId:f.goalId,goal:f.goal,context:[]});
  writeFileSync(f.manifest.verifier.receiptFile,JSON.stringify({payload:{},signatureBase64:"A".repeat(86)+"=="}));
  await assert.rejects(()=>f.create().run({goalId:f.goalId,goal:f.goal,context:[]}),/SIGNED_VERIFIER_/);
  writeFileSync(join(f.workspace,"scripts/logic.mjs"),"export const answer = 43;\n");
  await assert.rejects(()=>f.create().run({goalId:f.goalId,goal:f.goal,context:[]}),/CONTENT_MISMATCH/);
  assert.equal((await f.jobs().getByGoal(f.goalId))[0]!.phase,"VERIFYING");assert.equal(f.counts().calls,1);
});

test("generated source is treated as bytes and is never executed by the Broker-side runtime",async t=>{
  const f=fixture(t),marker=join(f.root,"host-execution-forbidden");
  const fetchImpl:typeof fetch=async(url,options)=>String(url).endsWith("/apply-template")?f.fetchImpl(url,options):
    new Response(JSON.stringify({model:"fixture-model",stop:true,truncated:false,stop_type:"eos",content:JSON.stringify({edits:[{slot:1,after:"42; await import('node:fs').then(m=>m.writeFileSync("+JSON.stringify(marker)+",'bad'))"}]})}));
  const report=await f.create({fetchImpl}).run({goalId:f.goalId,goal:f.goal,context:[]});
  assert.equal(report.goalEvaluation?.achieved,false);assert.equal(existsSync(marker),false);
});

test("probe and manifest pins fail before model execution",t=>{
  const f=fixture(t);f.env.GORIQ_TRACKED_REPAIR_MANIFEST_SHA256="0".repeat(64);
  assert.throws(()=>f.create(),/MANIFEST_PIN_MISMATCH/);
  f.repin();writeFileSync(f.manifest.probe.file,"changed test\n");assert.throws(()=>f.create(),/PROBE_PIN_MISMATCH/);
  assert.deepEqual(f.counts(),{calls:0,templates:0});
});

test("pinned verifier input admits only one public PEM and rejects an appended private PEM bundle",t=>{
  const f=fixture(t),bundle=publicKey+fixtureKey.export({format:"pem",type:"pkcs8"}).toString();
  writeFileSync(f.manifest.verifier.publicKeyFile,bundle);f.manifest.verifier.publicKeySha256=hash(bundle);f.repin();
  assert.throws(()=>f.create(),/TRACKED_REPAIR_PUBLIC_KEY_INVALID/);assert.deepEqual(f.counts(),{calls:0,templates:0});
});

test("resource wait before network leaves inference retry available without duplicating a call",async t=>{
  const f=fixture(t),wait=async()=>{throw new ResourceWaitError({status:"WAITING_FOR_RESOURCE",reason:"test pressure",retryAfterMs:1,observedAt:new Date().toISOString()});};
  await f.create({resourceAdmission:wait}).run({goalId:f.goalId,goal:f.goal,context:[]});
  assert.deepEqual(f.counts(),{calls:0,templates:0});
  const records=await f.jobs().getByGoal(f.goalId);assert.equal(records[0]!.phase,"WAITING_FOR_RESOURCE");
});

test("standalone executor refuses a valid legacy handoff when tracked profile is selected",async t=>{
  const f=fixture(t),db=new CompassStore(f.compassPath);
  const goal=compassGoalToLoopGoal(db.setGoal({title:f.goal.title,successCriteria:f.goal.successCriteria,constraints:f.goal.constraints}));
  const goalId=goalWorkStateId(goal);db.updateState({status:"READY",blockers:[]});
  await new CompassWorkRunStore(db).put(createQueuedWorkRun(goalId));db.close();
  f.manifest.sequence.goalDigest=residentDevelopmentGoalDigest(goal);f.repin();
  const revision="a".repeat(40),handoffFile=join(f.root,"legacy-handoff.json");writeFileSync(join(f.root,"artifact.txt"),"accepted bytes");
  const handoff={version:1,goalId,goalDigest:completionDigest(goal),dataRootDigest:hash(f.root),sourceRevision:revision,expiresAt:f.manifest.sequence.expiresAt,
    requirements:[{criterionId:"criterion-1",weight:1,evidence:[{kind:"software",environment:"host-local-artifact:artifact.txt",sourceRevision:revision,artifactDigest:hash("accepted bytes"),trustedIssuers:["completion-local-sha256-v1"]}]}],
    candidates:[{workItem:{id:"inspect",objective:"Inspect accepted artifact",requiredCapabilities:["context.inspect"],dependsOn:[]},criterionIds:["criterion-1"],strategyId:"readback",rationale:"required artifact condition",evidenceRefs:["issue:1858"],feasibility:"available",estimatedMinutes:1,riskSignals:{},humanActions:[],action:{id:"inspect",description:"Inspect accepted artifact",capability:"context.inspect",risk:"low"}}],
    checks:[{criterionId:"criterion-1",taskId:"inspect",path:"artifact.txt",expectedSha256:hash("accepted bytes")}]};
  const bytes=JSON.stringify(handoff);writeFileSync(handoffFile,bytes);
  const repositoryRoot=fileURLToPath(new URL("../",import.meta.url));
  const result=spawnSync(process.execPath,[join(repositoryRoot,"scripts/jarvis-goal-executor.ts")],{cwd:repositoryRoot,encoding:"utf8",timeout:15000,
    env:{...process.env,...f.env,GORIQ_COMPLETION_HANDOFF_PATH:handoffFile,GORIQ_COMPLETION_HANDOFF_SHA256:hash(bytes),GORIQ_COMPLETION_DATA_ROOT:f.root,GORIQ_RUNTIME_REVISION:revision,
      JARVIS_GOAL_EXECUTION_GOAL_ID:goalId,JARVIS_GOAL_EXECUTION_COMPASS_PATH:f.compassPath,GORIQ_SELF_DEVELOPMENT_SEQUENCE_FILE:"",GORIQ_SELF_DEVELOPMENT_SEQUENCE_SHA256:""}});
  assert.equal(result.status,1,result.stderr);assert.match(result.stderr,/TRACKED_REPAIR_MULTIPLE_RUNTIME_PROFILES/);
  const reopened=new CompassStore(f.compassPath);try{assert.equal((await new CompassWorkRunStore(reopened).getByGoal(goalId))?.phase,"BLOCKED");}finally{reopened.close();}
});

for(const variant of ["profile","sequence","bundle"])test(`authenticated Broker selects tracked ${variant} and restarts the same waiting Job without another model call`,{timeout:45000},async t=>{
  const sequenced=variant==="sequence",bundle=variant==="bundle";
  const sequence=sequenced?trackedSequenceFixture(t,false):null;
  const f=sequence?{...sequence.f,goal:sequence.goal,goalId:sequence.goalId}:fixture(t,false,"valid",false,"",bundle?"scripts/other.mjs":""),repositoryRoot=fileURLToPath(new URL("../",import.meta.url));let child:ChildProcess|undefined,diagnostics="",calls=0;
  const output=join(f.root,"signed"),dest=join(f.root,"integrated");
  if(bundle){
    execFileSync("git",["worktree","add","--detach",dest,f.manifest.sequence.jobs[0]!.baseRevision],{cwd:f.workspace,stdio:"ignore"});
    f.manifest.integrationWorkspace=dest;
    Object.assign(f.manifest.verifier,{githubRequestFile:join(f.root,"outgoing.json"),receiptFile:join(output,"receipt.json")});
  }
  const requestFile=f.manifest.verifier.githubRequestFile??f.manifest.verifier.receiptFile+".request.json";
  let acceptedGoalId=f.goalId;
  const model=createServer((request,response)=>{
    const chunks:Buffer[]=[];request.on("data",c=>chunks.push(Buffer.from(c)));request.once("end",()=>{
      response.setHeader("content-type","application/json");
      if(request.url==="/apply-template")return response.end(JSON.stringify({prompt:"<|im_start|>assistant\n"}));
      const edits=[{slot:1,after:"42"}];if(bundle)edits.push({slot:2,after:"7"});
      calls++;response.end(JSON.stringify({model:"fixture-model",stop:true,truncated:false,stop_type:"eos",content:JSON.stringify({edits})}));
    });
  });
  model.listen(0,"127.0.0.1");await once(model,"listening");
  t.after(async()=>{await stop();model.closeAllConnections();await new Promise<void>(r=>model.close(()=>r()));for(const leaf of sequence?.leaves??[f])rmSync(leaf.root,{recursive:true,force:true});});
  for(const leaf of sequence?.leaves??[f]){leaf.manifest.model.endpoint=`http://127.0.0.1:${(model.address() as {port:number}).port}/completion`;leaf.repin();}
  if(sequence){for(const [i,leaf] of sequence.leaves.entries())sequence.manifest.repairs[i]!.manifestSha256=leaf.env.GORIQ_TRACKED_REPAIR_MANIFEST_SHA256;sequence.repin();}
  const socket=createServer();socket.listen(0,"127.0.0.1");await once(socket,"listening");const port=(socket.address() as {port:number}).port;await new Promise<void>(r=>socket.close(()=>r()));
  const owner="tracked-profile-test-owner",headers={Authorization:`Bearer ${owner}`,"content-type":"application/json"},url=`http://127.0.0.1:${port}/api/jarvis/admin`;
  const resource=join(f.root,"resource");mkdirSync(resource);
  const env={...process.env,...(sequence?.env??f.env),GORIQ_VERIFIER_RECEIPT_POLL_MS:sequenced||bundle?"1000":"15000",GITHUB_TOKEN:"",GH_TOKEN:"",CODE_BUILDER_LOCAL_TOKEN:"",CODE_BUILDER_LOCAL_URL:"",
    GORIQ_SELF_DEVELOPMENT_SEQUENCE_FILE:"",GORIQ_SELF_DEVELOPMENT_SEQUENCE_SHA256:"",GORIQ_COMPLETION_HANDOFF_PATH:"",GORIQ_COMPLETION_HANDOFF_SHA256:"",
    JARVIS_BROKER_HOST:"127.0.0.1",JARVIS_BROKER_PORT:String(port),JARVIS_OWNER_TOKEN:owner,JARVIS_DB_PATH:join(f.root,"broker.sqlite"),JARVIS_COMPASS_DB_PATH:f.compassPath,
    JARVIS_PUBLIC_BROKER_URL:"",JARVIS_WORKER_INSTALL_URL:"",JARVIS_WORKER_APK_PATH:"",XDG_STATE_HOME:resource,
    NODE_OPTIONS:`${process.env.NODE_OPTIONS??""} --import=${pathToFileURL(join(repositoryRoot,"tests/helpers/resource-telemetry-preload.mjs")).href}`.trim()};
  async function stop(){if(child&&child.exitCode===null&&child.signalCode===null){const done=once(child,"exit");child.kill();await done;}child=undefined;}
  const start=()=>{child=spawn(process.execPath,[join(repositoryRoot,"scripts/jarvis-broker.ts")],{cwd:repositoryRoot,env,stdio:["ignore","ignore","pipe"]});
    child.stderr?.on("data",c=>{diagnostics=(diagnostics+String(c)).slice(-12000);});};
  const failureSnapshot=async()=>{
    const jobs=await f.jobs().getByGoal(acceptedGoalId),journal=join(f.stateRoot,"tracked-repair");
    return JSON.stringify({calls,jobs:jobs.map(job=>({jobId:job.jobId,phase:job.phase,attempts:job.attempts.length,
      lastTransition:job.history.at(-1)})),journals:existsSync(journal)?readdirSync(journal):[],
      receiptRequested:existsSync(requestFile)});
  };
  const wait=async(label:string,check:()=>Promise<boolean>)=>{const until=Date.now()+15000;while(Date.now()<until){if(child?.exitCode!==null&&child?.exitCode!==undefined)assert.fail(label+diagnostics+"\n"+await failureSnapshot());
    if(await check())return;await new Promise(r=>setTimeout(r,100));}assert.fail(label+diagnostics+"\n"+await failureSnapshot());};
  const ready=()=>wait("Broker ready",async()=>{try{return(await fetch(url+"/bridge/events",{headers,signal:AbortSignal.timeout(500)})).ok;}catch{return false;}});
  start();await ready();
  const body=JSON.stringify({text:f.goal.title,goalContract:{successCriteria:f.goal.successCriteria,constraints:f.goal.constraints},idempotencyKey:"tracked-profile-intake"});
  assert.equal((await fetch(url+"/work",{method:"POST",headers:{"content-type":"application/json"},body})).status,401);
  const response=await fetch(url+"/work",{method:"POST",headers,body});assert.equal(response.status,202);
  const accepted=await response.json() as {goalId:string;executionScheduled:boolean};assert.equal(accepted.executionScheduled,true);
  acceptedGoalId=accepted.goalId;
  await wait("tracked Job VERIFYING",async()=>{const jobs=await f.jobs().getByGoal(accepted.goalId);return jobs.length===1&&jobs[0]!.phase==="VERIFYING"&&existsSync(requestFile);});
  const before=(await f.jobs().getByGoal(accepted.goalId))[0]!;assert.equal(calls,1);const pid=child!.pid;
  const currentRun = async () => {
    const state = await (await fetch(url + "/work/" + accepted.goalId, { headers })).json() as
      { run?: { nextAction?: string; updatedAt: string } };
    return state.run;
  };
  if (sequence) {
    const file = sequence.leaves[0]!.manifest.verifier.receiptFile;
    await wait("initial verification wait", async () => (await currentRun())?.nextAction === "verification_wait");
    const beforeReceipt = (await currentRun())!.updatedAt;
    await fixtureReceipt({ ...f, goalId: accepted.goalId }, file, false, interruptedChecks, before.jobId);
    await wait("Broker processed interrupted verifier evidence", async () => {
      const run = await currentRun();
      return run?.nextAction === "verification_wait" && run.updatedAt > beforeReceipt;
    });
    assert.deepEqual((await f.jobs().getByGoal(accepted.goalId))[0], before);
    assert.equal(calls, 1);
  }
  const beforeRestart = sequence ? (await currentRun())!.updatedAt : null;
  await stop();start();await ready();assert.notEqual(child!.pid,pid);
  await wait("same waiting Job", async () => {
    const run = await currentRun();
    return run?.nextAction === "verification_wait" && (!beforeRestart || run.updatedAt > beforeRestart);
  });
  assert.equal(calls,1);assert.equal((await f.jobs().getByGoal(accepted.goalId))[0]!.jobId,before.jobId);
  if(bundle){
    const {exchangeWaitingRepair}=await import(new URL("../scripts/jarvis-verifier-device-exchange.mjs",import.meta.url).href);
    const {createCompassResidentExecutionAuthority}=await import("../src/orchestrator/compass-resident-execution-authority.ts");
    const requestBytes=readFileSync(requestFile),packet=JSON.parse(requestBytes.toString("utf8"));
    const inbox=join(f.root,"fixture-inbox");mkdirSync(inbox);
    const sent:Buffer[]=[];
    const transfer={authority:createCompassResidentExecutionAuthority({compassPath:f.compassPath}),goalId:accepted.goalId,
      env:f.env,inbox,wait:false,assertApproved:async()=>{},approvedScope:{
        requestSha256:hash(requestBytes),executionContractDigest:f.env.GORIQ_TRACKED_REPAIR_MANIFEST_SHA256,
        builderDevice:hash("fixture-a"),operatorDevice:hash("fixture-b"),publicKeySha256:f.manifest.verifier.publicKeySha256,
        verifierId:"fixture-not-independent",taskScopeId:f.manifest.sequence.taskScopeId,goalId:accepted.goalId,
        jobId:before.jobId,changeSetId:packet.request.changeSetId,attempt:1,expiresAt:f.manifest.sequence.expiresAt},
      transport:(args:string[],bytes?:Buffer)=>{
        if(args[0]==="status")return JSON.stringify({BackendState:"Running",Self:{ID:"fixture-a",OS:"windows",UserID:7,Online:true},
          Peer:{test:{ID:"fixture-b",UserID:7,OS:"macOS",Online:true,TailscaleIPs:["100.80.1.2"]}}});
        if(args.includes("--targets"))return "100.80.1.2\tfixture\n";
        assert.ok(bytes);sent.push(bytes);return "";
      }};
    assert.equal((await exchangeWaitingRepair(transfer)).status,"AWAITING_SIGNED_BUNDLE");
    assert.equal((await exchangeWaitingRepair(transfer)).delivery.reused,true);
    assert.deepEqual(sent,[requestBytes]);
    await publishFixtureBundle({...f,goalId:accepted.goalId},requestFile,output);
    await wait("automatic signed integration",async()=>{const db=new CompassStore(f.compassPath);try{return(await new CompassWorkRunStore(db).getByGoal(accepted.goalId))?.phase==="COMPLETED";}finally{db.close();}});
    const jobs=await f.jobs().getByGoal(accepted.goalId);
    assert.deepEqual(jobs.map(j=>[j.jobId,j.phase]),[[before.jobId,"COMPLETED"]]);
    await assert.rejects(exchangeWaitingRepair(transfer),/AUTHORITY_CHANGED|no_longer_runnable/);
    assert.equal(sent.length,1);
    assert.equal(calls,1);
    for(const file of JSON.parse(readFileSync(requestFile,"utf8")).files)assert.equal(hash(readFileSync(join(dest,file.path))),file.sha256);
  }
  if(sequence){
    assert.deepEqual((await f.jobs().getByGoal(accepted.goalId))[0], before);
    const file = sequence.leaves[0]!.manifest.verifier.receiptFile;
    const interrupted = readFileSync(file);
    renameSync(file, file + ".interrupted");
    await fixtureReceipt({...f,goalId:accepted.goalId},file,false,undefined,before.jobId);
    await wait("automatic next source Job",async()=>{const jobs=await f.jobs().getByGoal(accepted.goalId);return jobs.length===2&&jobs.some(j=>j.phase==="VERIFYING");});
    assert.deepEqual(readFileSync(file + ".interrupted"), interrupted);
    const second=(await f.jobs().getByGoal(accepted.goalId)).find(j=>j.phase==="VERIFYING")!;assert.equal(calls,2);
    await stop();start();await ready();
    await wait("same successor after restart",async()=>{const state=await(await fetch(url+"/work/"+accepted.goalId,{headers})).json() as {run?:{nextAction?:string}};return state.run?.nextAction==="verification_wait";});
    assert.equal(calls,2);
    await fixtureReceipt({...f,goalId:accepted.goalId},sequence.leaves[1]!.manifest.verifier.receiptFile,false,undefined,second.jobId);
    await wait("verified same Goal complete",async()=>{const db=new CompassStore(f.compassPath);try{return(await new CompassWorkRunStore(db).getByGoal(accepted.goalId))?.phase==="COMPLETED";}finally{db.close();}});
    assert.equal(calls,2);assert.equal((await f.jobs().getByGoal(accepted.goalId)).filter(j=>j.phase==="COMPLETED").length,2);
  }
});


test("host bookkeeping binds a large pinned map and preserves every field except changed source SHA",async t=>{
  const f=fixture(t,true),before=JSON.parse(readFileSync(join(f.baselineWorkspace,"docs/jarvis-reverse-traceability.json"),"utf8"));
  await f.create().run({goalId:f.goalId,goal:f.goal,context:[]});
  const after=JSON.parse(readFileSync(join(f.workspace,"docs/jarvis-reverse-traceability.json"),"utf8"));
  const expected=structuredClone(before);expected.surfaces[0].sha256=hash("export const answer = 42;\n");assert.deepEqual(after,expected);
  assert.equal(readFileSync(join(f.workspace,"docs/jarvis-reverse-traceability.json"),"utf8"),readFileSync(join(f.baselineWorkspace,"docs/jarvis-reverse-traceability.json"),"utf8").replace(before.surfaces[0].sha256,expected.surfaces[0].sha256));
  const request=JSON.parse(readFileSync(f.manifest.verifier.receiptFile+".request.json","utf8"));
  const doc=request.request.trackedEdits.files.find((v:{path:string})=>v.path==="docs/jarvis-reverse-traceability.json");
  assert.equal(doc.beforeSha256,hash(readFileSync(join(f.baselineWorkspace,doc.path))));assert.equal(doc.afterSha256,hash(readFileSync(join(f.workspace,doc.path))));
  await f.create({fetchImpl:async()=>{assert.fail("bookkeeping recovery must not infer");}}).run({goalId:f.goalId,goal:f.goal,context:[]});assert.equal(f.counts().calls,1);
});

test("host bookkeeping accepts pinned inline arrays and verifies the resulting canonical bytes", async t => {
  const f = fixture(t, true, "noncanonical");
  const path = "docs/jarvis-reverse-traceability.json";
  const original = readFileSync(join(f.baselineWorkspace, path), "utf8");
  assert.ok(original.includes('"requirement_ids": ["CORE-014"]'));
  const expected = JSON.parse(original);
  expected.surfaces[0].sha256 = hash("export const answer = 42;\n");

  await f.create().run({ goalId: f.goalId, goal: f.goal, context: [] });

  const updated = readFileSync(join(f.workspace, path), "utf8");
  assert.equal(updated, JSON.stringify(expected, null, 2) + "\n");
  assert.equal(readFileSync(join(f.baselineWorkspace, path), "utf8"), original);
  const request = JSON.parse(readFileSync(f.manifest.verifier.receiptFile + ".request.json", "utf8"));
  const entry = request.request.trackedEdits.files.find((file: { path: string }) => file.path === path);
  assert.equal(entry.beforeSha256, hash(original));
  assert.equal(entry.afterSha256, hash(updated));
  await f.create({ fetchImpl: async () => assert.fail("bookkeeping recovery must not infer") })
    .run({ goalId: f.goalId, goal: f.goal, context: [] });
  assert.deepEqual(f.counts(), { calls: 1, templates: 1 });
});

test("bookkeeping prepared recovery rejects metadata tampering without invoking a model",async t=>{
  const f=fixture(t,true);await f.create().run({goalId:f.goalId,goal:f.goal,context:[]});
  const job=(await f.jobs().getByGoal(f.goalId))[0]!,file=join(f.stateRoot,"tracked-repair",hash(job.jobId)+".prepared.json");
  const prepared=JSON.parse(readFileSync(file,"utf8")),doc=prepared.files.find((v:{path:string})=>v.path==="docs/jarvis-reverse-traceability.json");
  doc.content=doc.content.replace('"scope": "unchanged"','"scope": "forged"');writeFileSync(file,JSON.stringify(prepared));
  await assert.rejects(()=>f.create({fetchImpl:async()=>{assert.fail("no retry");}}).run({goalId:f.goalId,goal:f.goal,context:[]}),/BOOKKEEPING/);assert.equal(f.counts().calls,1);
});

test("bookkeeping cannot be used as a model slot or select an arbitrary docs path",t=>{
  const f=fixture(t,true);f.manifest.slots.push({id:2,path:"docs/jarvis-reverse-traceability.json",before:"unchanged"});f.repin();
  assert.throws(()=>f.create(),/SCOPE_INVALID/);f.manifest.slots.pop();Object.assign(f.manifest,{bookkeeping:{path:"docs/other.json",beforeSha256:"a".repeat(64)}});f.repin();
  assert.throws(()=>f.create(),/BOOKKEEPING/);
});

test("bookkeeping rejects duplicate JSON keys before invoking a model", async t => {
  const f = fixture(t, true, "repeated-property");
  await assert.rejects(() => f.create().run({ goalId: f.goalId, goal: f.goal, context: [] }),
    /TRACKED_REPAIR_BOOKKEEPING_FORMAT_INVALID/);
  assert.deepEqual(f.counts(), { calls: 0, templates: 0 });
});

for(const rows of ["missing","duplicate"]){test(`bookkeeping refuses ${rows} source rows before invoking a model`,async t=>{
  const f=fixture(t,true,rows);await assert.rejects(()=>f.create().run({goalId:f.goalId,goal:f.goal,context:[]}),/BOOKKEEPING_ROW_PIN_INVALID/);
  assert.equal(readFileSync(join(f.workspace,"scripts/logic.mjs"),"utf8"),"export const answer = 0;\n");
  assert.deepEqual(f.counts(),{calls:0,templates:0});
  assert.equal(readdirSync(join(f.stateRoot,"tracked-repair")).some(file=>file.endsWith(".intent.json")),false);
});}

test("tracked repair rejects impossible literal slots before taking model capacity", async t => {
  const cases = [
    { name: "missing", before: "not in the admitted source", padding: "" },
    { name: "repeated", before: "0", padding: "// another 0\n" },
    { name: "overlapping", before: "aa", padding: "export const sample = 'aaa';\n" },
  ];
  for (const { name, before, padding } of cases) {
    await t.test(name, async t => {
      const f = fixture(t, false, "valid", true, padding);
      f.manifest.slots[0]!.before = before;
      f.repin();
      let admissions = 0;
      const runtime = f.create({ resourceAdmission: async work => { admissions++; return work(); } });

      await assert.rejects(runtime.run({ goalId: f.goalId, goal: f.goal, context: [] }), /TRACKED_REPAIR_SLOT_NOT_UNIQUE/);

      assert.equal(admissions, 0);
      assert.deepEqual(f.counts(), { calls: 0, templates: 0 });
      assert.equal(readFileSync(join(f.workspace, "scripts/logic.mjs"), "utf8"), "export const answer = 0;\n" + padding);
      assert.equal(readdirSync(join(f.stateRoot, "tracked-repair")).some(file => file.includes(".prepared.json")), false);
      assert.equal(existsSync(f.manifest.verifier.receiptFile + ".request.json"), false);
    });
  }
});

test("tracked repair manifest requires an editable slot on the required target file", t => {
  const f = fixture(t);
  const target = "scripts/other-pinned-target.mjs";
  f.manifest.targetPath = target;
  f.manifest.trackedFiles.push({ path: target, beforeSha256: hash("export const other = 0;\n") });
  f.manifest.sequence.jobs[0]!.targetFiles.push(target);
  f.repin();

  assert.throws(() => f.create(), /TRACKED_REPAIR_TARGET_SLOT_REQUIRED/);
  assert.deepEqual(f.counts(), { calls: 0, templates: 0 });
  assert.equal(existsSync(f.stateRoot), false);
});
