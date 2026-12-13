import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deliverOnce, transferName } from "../scripts/jarvis-verifier-taildrop.mjs";

const hash = b => createHash("sha256").update(b).digest("hex");
function setup(t, role="request"){
  const root=mkdtempSync(join(realpathSync(tmpdir()),"goriq-device-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const me={UserID:17,Online:true,ID:"local",OS:role==="request"?"windows":"macOS"};
  const peer={...me,ID:"remote",OS:role==="request"?"macOS":"windows",TailscaleIPs:["100.80.1.2"]};
  const state={Self:me,Peer:{peer},BackendState:"Running"};
  const calls=[];
  const bytes=Buffer.from("test payload");
  const transport=(args,body)=>{
    if (args[0]==="status") return JSON.stringify(state);
    if (args.includes("--targets")) return peer.TailscaleIPs[0]+"\tfixture-only\n";
    calls.push({args,body});
  };
  const input={role,bytes,from:hash(me.ID),to:hash(peer.ID),requestSha256:hash(bytes),expiresAt:new Date(Date.now()+60000).toISOString(),
    journal:join(root,"outgoing"),workspaces:[join(root,"candidate")],transport,assertCurrent:async()=>{}};
  return {input,calls,state,peer};
}
for(const role of ["request","reply"])test("Taildrop pins the "+role+" recipient and sends immutable stdin once",async t=>{
  const {input,calls}=setup(t,role);
  const first=await deliverOnce(input);
  assert.equal(first.reused,false);
  assert.equal((await deliverOnce(input)).reused,true);
  assert.equal(first.name,transferName(role,input.requestSha256));
  assert.deepEqual(calls,[{args:["file","cp","--name",first.name,"-","100.80.1.2:"],body:input.bytes}]);
  await assert.rejects(deliverOnce({...input,to:hash("different")}),/CONFLICT/);
  assert.equal(calls.length,1);
});
test("offline, tagged, wrong owner, identity, device class and address conflicts never send",async t=>{
  for(const patch of [{Online:false},{Tags:["unsafe"]},{UserID:18},{ID:"other"},{OS:"windows"},{TailscaleIPs:["bad:target"]},{TailscaleIPs:["100.80.1.2","100.80.1.3"]}]){
    const {input,peer,calls}=setup(t);
    Object.assign(peer,patch);await assert.rejects(deliverOnce(input),/DENIED/);assert.equal(calls.length,0);
  }
  const {input,peer,calls,state}=setup(t);
  state.Peer.another={...peer,ID:"other"};
  await assert.rejects(deliverOnce(input),/DENIED/);assert.equal(calls.length,0);
});
test("no destination in the approved targets, request mutation, false approval or late pause stops before write",async t=>{
  const {input,calls}=setup(t);
  const transport=(args,body)=>args.includes("--targets")?"":input.transport(args,body);
  await assert.rejects(deliverOnce({...input,transport}),/DENIED/);
  await assert.rejects(deliverOnce({...input,bytes:Buffer.from("other")}),/DENIED/);
  await assert.rejects(deliverOnce({...input,assertCurrent:async()=>false}),/DENIED/);
  let n=0;
  await assert.rejects(deliverOnce({...input,assertCurrent:async()=>{if(++n===2)throw Error("paused");}}),/paused/);
  assert.equal(calls.length,0);assert.equal(existsSync(input.journal),false);
  assert.throws(()=>transferName("request","../bad"),/DENIED/);
});
test("address reassignment and receipt expiry during approval prevent sending",async t=>{
  const {input,peer,calls}=setup(t,"reply");
  let n=0;
  await assert.rejects(deliverOnce({...input,assertCurrent:async()=>{if(++n===2)peer.TailscaleIPs=["100.80.2.3"];}}),/DENIED/);
  await assert.rejects(deliverOnce({...input,expiresAt:new Date(0).toISOString()}),/EXPIRED/);
  assert.equal(calls.length,0);assert.equal(existsSync(input.journal),false);
});
test("an interrupted send is preserved and cannot be repeated on restart",async t=>{
  const {input,calls}=setup(t);
  const transport=(args,body)=>{if(body)throw Error("no acknowledgement");return input.transport(args);};
  await assert.rejects(deliverOnce({...input,transport}),/no acknowledgement/);
  assert.ok(existsSync(input.journal));
  await assert.rejects(deliverOnce(input),/UNCONFIRMED/);assert.equal(calls.length,0);
});
