import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { randomBytes, createHash } from "node:crypto";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CompassStore } from "../src/compass/store.ts";
import { compassGoalToLoopGoal } from "../src/orchestrator/compass-state-store.ts";
import { CompassWorkRunStore } from "../src/orchestrator/compass-work-run-store.ts";
import { goalWorkStateId } from "../src/orchestrator/work-state-integration.ts";

for (const contractMode of ["steps", "outcomes", "intake"] as const) test("authenticated Broker executes only configured local work and restores verified cognition after restart: " + contractMode,{timeout:30000},async()=>{
 const dir=await mkdtemp(join(tmpdir(),"goriq-broker-cognitive-")),token=randomBytes(32).toString("hex");
 const server=createServer();server.listen(0,"127.0.0.1");await once(server,"listening");const port=(server.address() as {port:number}).port;await new Promise<void>(r=>server.close(()=>r()));
 const base="http://127.0.0.1:"+port, endpoint=base+"/api/jarvis/admin/cognitive", dbPath=join(dir,"compass.sqlite"),dataRoot=join(dir,"files"),manifestPath=join(dir,"manifest.json");
 let child:ReturnType<typeof spawn>|undefined;
 const launch=async()=>{child=spawn(process.execPath,["scripts/jarvis-broker.ts"],{windowsHide:true,stdio:"ignore",env:{...process.env,GITHUB_TOKEN:"",GAI_LOCAL_MODEL_NAME:"",JARVIS_BROKER_HOST:"127.0.0.1",JARVIS_BROKER_PORT:String(port),JARVIS_OWNER_TOKEN:token,JARVIS_DB_PATH:join(dir,"broker.sqlite"),JARVIS_COMPASS_DB_PATH:dbPath,GORIQ_LOCAL_WORK_MANIFEST:contractMode === "steps" ? manifestPath : "",GORIQ_LOCAL_OUTCOMES:contractMode === "outcomes" ? manifestPath : "",GORIQ_LOCAL_DATA_ROOT:dataRoot,GORIQ_LOCAL_MATERIAL_INTAKE:contractMode === "intake" ? "1" : "",JARVIS_PUBLIC_BROKER_URL:"",JARVIS_WORKER_INSTALL_URL:"",JARVIS_WORKER_APK_PATH:""}});for(let n=0;n<100;n++){try{if((await fetch(base+"/health",{signal:AbortSignal.timeout(500)})).ok)return;}catch{ /* bounded isolated startup */ }await new Promise(r=>setTimeout(r,50));}throw Error("Isolated Broker startup failed");};
 const stop=async()=>{if(child&&child.exitCode===null&&child.signalCode===null){const done=once(child,"exit");child.kill();await done;}};
 const send=(body:unknown,auth=true)=>fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json",...(auth?{Authorization:"Bearer "+token}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(5000)});
 const status=()=>fetch(endpoint,{headers:{Authorization:"Bearer "+token},signal:AbortSignal.timeout(5000)}).then(r=>r.json());
 const work = base + "/api/jarvis/admin/work";
 const ownerHeaders = {Authorization:"Bearer "+token,"Content-Type":"application/json"};
 const submitWork = (body: unknown) => fetch(work,{method:"POST",headers:ownerHeaders,body:JSON.stringify(body),signal:AbortSignal.timeout(5000)});
 const readRun = async (goalId: string) => {
  const response = await fetch(work + "/" + goalId,{headers:ownerHeaders,signal:AbortSignal.timeout(5000)});
  assert.equal(response.status,200);
  return response.json();
 };
 try{
  await mkdir(dataRoot);
  let goalId: string;
  if (contractMode !== "intake") {
   const db = new CompassStore(dbPath);
   try { goalId = goalWorkStateId(compassGoalToLoopGoal(db.setGoal({title:"Create verified local output",successCriteria:["Output contains 42"]}))); }
   finally { db.close(); }
   await writeFile(join(dataRoot,"source.txt"),"42");
   const sha256=createHash("sha256").update("42").digest("hex");
   await writeFile(manifestPath,JSON.stringify(contractMode === "steps" ? {version:1,goalId,steps:[{id:"save",operation:"create",path:"result.txt",text:"42",expectedSha256:sha256,criteria:["criterion-1"]}]} : {version:1,goalId,materials:[{id:"source",path:"source.txt",sha256,format:"text"}],outcomes:[{id:"copy",materialId:"source",path:"result.txt",domain:"file",criteria:["criterion-1"]}]}));
  } else {
   await launch();
   const input = {text:"PR #1959 の検査記録をExcelとWordにまとめて、あとから取得できるようにして",idempotencyKey:"artifact-work"};
   const accepted = await submitWork(input);
   assert.equal(accepted.status,202);
   const receipt = await accepted.json();
   assert.equal(receipt.resolution,"NEW_GOAL");
   assert.equal(receipt.requirement,null);
   assert.equal(receipt.executionScheduled,false);
   goalId = receipt.goalId;
   assert.match(goalId,/^goal-[a-f0-9]{16}$/);
   assert.equal((await (await submitWork(input)).json()).goalId,goalId);
   const other = await submitWork({text:"PR #1959 の別の作業記録をExcelとWordにまとめて"});
   assert.equal(other.status,409);
   assert.equal((await other.json()).action,"CLARIFY_GOAL");
   const continued = await (await submitWork({text:"続きから進めて"})).json();
   assert.equal(continued.goalId,goalId);
   assert.equal(continued.executionScheduled,false);
   assert.equal((await fetch(work+"/"+goalId)).status,401);
   assert.equal((await readRun(goalId)).run.phase,"QUEUED");
   const unapproved = await send({goalId});
   assert.equal(unapproved.status,409);
   assert.match((await unapproved.json()).message,/完了条件/);
   assert.equal((await status()).goalRefinementAvailable,true);
   await stop();
   const db = new CompassStore(dbPath);
   try { assert.equal(await new CompassWorkRunStore(db).getByGoal(goalId),null); }
   finally { db.close(); }
  }
  await launch();assert.equal((await fetch(endpoint)).status,401);assert.equal((await send({goalId},false)).status,401);
  for(const extra of [{allowExternalAI:true},{dataRoot:"/"},{maxCycles:999}])assert.equal((await send({goalId,...extra})).status,400);
  assert.equal((await send({goalId:"goal-"+"0".repeat(16)})).status,409);
  let intakeReceipt: {outputs:{id:string}[]}|undefined;
  if(contractMode === "intake") {
   const before = await status();
   assert.equal(before.goalRefinementAvailable,true);
   assert.equal(before.attempts,0);
   const refined = await fetch(endpoint+"/goal",{method:"POST",headers:ownerHeaders,body:JSON.stringify({goalId,goalDigest:before.goalDigest,successCriteria:["Output contains 42"],acknowledgement:true})});
   assert.equal(refined.status,200);
   const missingMaterials = await send({goalId});
   assert.equal(missingMaterials.status,409);
   assert.match((await missingMaterials.json()).message,/材料/);
   assert.equal((await status()).attempts,0);
   const snapshot=await status(), material={goalId,goalDigest:snapshot.goalDigest,materials:[{format:"text",content:"42",criteria:["criterion-1"]}],mappingAcknowledged:true};
   const request=(auth:boolean)=>fetch(endpoint+"/materials",{method:"POST",headers:{"Content-Type":"application/json",...(auth?{Authorization:"Bearer "+token}:{})},body:JSON.stringify(material)});
   assert.equal((await request(false)).status,401);
   const prepared=await request(true);assert.equal(prepared.status,200);intakeReceipt=await prepared.json();
  }
  const response=await send({goalId});assert.equal(response.status,200);assert.equal((await response.json()).stopReason,"goal_complete");
  if(contractMode === "intake") {
   const url=endpoint+"/materials?goalId="+goalId+"&outputId="+intakeReceipt!.outputs[0].id;
   assert.equal((await fetch(url)).status,401);
   const download=await fetch(url,{headers:{Authorization:"Bearer "+token}});assert.equal(download.status,200);
   assert.equal(Buffer.from((await download.json()).contentBase64,"base64").toString(),"42");
  } else assert.equal(await readFile(join(dataRoot,"result.txt"),"utf8"),"42");
  const before=await status();assert.equal(before.goalComplete,true);assert.equal(before.metrics.completedGoals,1);assert.equal(before.metrics.externalAiCallsPerGoal,0);assert.equal(before.attempts,contractMode === "steps" ? 1 : 2);
  await stop();await launch();const after=await status();assert.equal(after.goalId,goalId);assert.equal(after.metrics.completedGoals,1);assert.equal(after.attempts,contractMode === "steps" ? 1 : 2);
  if (contractMode === "intake") {
   const readback = await readRun(goalId);
   assert.equal(readback.goalAuthority.kind,"CURRENT_COMPASS_GOAL");
   assert.equal(readback.run.phase,"COMPLETED");
   assert.equal(readback.progress.value,1);
  }
 }finally{await stop();await rm(dir,{recursive:true,force:true});}
});
