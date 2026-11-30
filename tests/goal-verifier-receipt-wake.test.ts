import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, rmSync, writeFileSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GoalVerifierReceiptWake } from "../src/orchestrator/goal-verifier-receipt-wake.ts";

test("a verifier receipt stays pending until scheduled, and scheduling older bytes does not consume newer bytes",()=>{
  const root=mkdtempSync(join(tmpdir(),"goriq-verifier-wake-"));
  try {
    const path=join(root,"receipt.json"),wake=new GoalVerifierReceiptWake(path);
    assert.equal(wake.pendingDigest(),null);
    writeFileSync(path,'{"receipt":"one"}');
    const first=wake.pendingDigest();
    assert.match(first!,/^[a-f0-9]{64}$/);
    assert.equal(wake.pendingDigest(),first);
    writeFileSync(path,'{"receipt":"two"}');
    wake.markScheduled(first!);
    const second=wake.pendingDigest();
    assert.match(second!,/^[a-f0-9]{64}$/);
    assert.notEqual(second,first);
    wake.markScheduled(second!);
    assert.equal(wake.pendingDigest(),null);
  }finally{rmSync(root,{recursive:true,force:true});}
});
test("receipt wake does not follow symlink or read oversized attacker-controlled receipt",()=>{
  const root=mkdtempSync(join(tmpdir(),"goriq-verifier-wake-"));
  try{
    const original=join(root,"real.json"),linked=join(root,"symlink.json");
    writeFileSync(original,"sensitive");
    symlinkSync(original,linked);
    assert.equal(new GoalVerifierReceiptWake(linked).pendingDigest(),null);
    writeFileSync(join(root,"huge.json"),"x".repeat(25_000));
    assert.equal(new GoalVerifierReceiptWake(join(root,"huge.json")).pendingDigest(),null);
    assert.throws(()=>new GoalVerifierReceiptWake("relative.json"),/WAKE_PATH_INVALID/);
  }finally{rmSync(root,{recursive:true,force:true});}
});
