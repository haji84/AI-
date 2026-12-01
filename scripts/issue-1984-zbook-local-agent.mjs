import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, lstat, writeFile } from "node:fs/promises";
import { totalmem } from "node:os";
import { resolve, parse, join } from "node:path";
import { performance } from "node:perf_hooks";
import { setTimeout as delay } from "node:timers/promises";
import { probeWorkerResources } from "../src/gai/worker-resource-probe.ts";
import { ResourceWaitError, withDevelopmentResourceAdmission } from "../src/gai/development-resource-admission.ts";

const env = process.env;
assert.equal(process.platform, "win32");
assert.equal(env.RUNNER_NAME, "ZBook");
assert.equal(env.GITHUB_REPOSITORY, "haji84/AI-");
assert.equal(env.GITHUB_ACTOR, "haji84");
assert.equal(env.GITHUB_REF, "refs/heads/codex/1984-zbook-local-agent-check");
assert.equal(env.GITHUB_EVENT_NAME, "workflow_dispatch");
assert.match(env.GITHUB_SHA ?? "", /^[a-f0-9]{40}$/);
assert.match(env.GITHUB_RUN_ID ?? "", /^[1-9][0-9]{0,19}$/);
assert.match(env.GITHUB_RUN_ATTEMPT ?? "", /^[1-9][0-9]{0,19}$/);
const sha = data => createHash("sha256").update(data).digest("hex");
const command = (binary, args) => {
  try { return execFileSync(binary, args, { encoding:"utf8", windowsHide:true, timeout:4000, maxBuffer:10_000 }).trim(); }
  catch { return ""; }
};
const endpoint = "http://127.0.0.1:11434";
async function local(path, body, timeoutMs=4500) {
  try {
    const response = await fetch(endpoint+path, {
      redirect:"error", signal:AbortSignal.timeout(timeoutMs),
      ...(body ? { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify(body) } : {})
    });
    if (!response.ok) throw Error("OLLAMA_HTTP_"+response.status);
    return await response.json();
  } catch (error) {
    throw Error(/^OLLAMA_HTTP_[0-9]{3}$/.test(error.message) ? error.message :
      error.name==="TimeoutError" ? "OLLAMA_TIMEOUT" : "OLLAMA_UNREACHABLE");
  }
}

const startedAt = new Date().toISOString();
const started = performance.now();
const inventory = await probeWorkerResources();
const outputLimit = 900;
const contextLimit = 4096;
const baseline = 'def normalize_label(text: str) -> str:\n    """Remove whitespace only at the ends of a label."""\n    return text.replace(" ", "")\n';
const fixtures = [
  { id:"log-summary", filename:"report.json", base:"{}\n", json:true,
    prompt:"Write only JSON to report.json. Classify these measured runs by fixture pass, even if they connected. Goose tests 1/4, Cline tests 0/4, OpenCode tests 0/4, OpenHands tests 4/4. All requests used local inference only. Write exactly four keys: passing (array of passing engine names, lowercase), rejected (array of nonpassing engine names, lowercase), trialCount (number of runs listed), and externalApiCalls (integer)." },
  { id:"test-generation", filename:"test_trim.py", base:"# Starter: Python unittest coverage for normalize_label.\n",
    prompt:"Replace test_trim.py with Python unittest tests, importing normalize_label from trim. Test and require whitespace stripping at both ends, no changes to interior doubled spaces, tabs and newlines at edges, and empty result for whitespace-only input. Use at least four distinct test methods and standard unittest. Edit only test_trim.py." },
  { id:"repair", filename:"trim.py", base:baseline,
    prompt:"Fix trim.py so normalize_label removes whitespace at the edges only, preserving every internal space. Edit only trim.py, keep its signature, and finish." },
];
const localName = /^[A-Za-z0-9][A-Za-z0-9_.:/-]{0,127}$/;
const digest = /^(?:sha256:)?[a-f0-9]{64}$/;
const usableRecord = model => localName.test(model?.name || "") &&
  !/(?:^|[:/.-])cloud(?:$|[:/.-])/i.test(model.name) && digest.test(model.digest || "") &&
  Number.isSafeInteger(model.size) && model.size>0 && !model.remote_host && !model.remote_model;
const vram = command("nvidia-smi", ["--query-gpu=memory.total","--format=csv,noheader,nounits"]);
const diskInventory = command("powershell.exe", ["-NoLogo","-NoProfile","-NonInteractive","-Command",
  "Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | Select-Object DeviceID,Size,FreeSpace | ConvertTo-Json -Compress"]);
let fixedDisks = [];
try {
  const parsed = JSON.parse(diskInventory);
  fixedDisks = (Array.isArray(parsed) ? parsed : [parsed])
    .filter(row=>/^[A-Z]:$/.test(row?.DeviceID) && Number.isSafeInteger(row.FreeSpace) && Number.isSafeInteger(row.Size))
    .map(row=>({drive:row.DeviceID,freeBytes:row.FreeSpace,totalBytes:row.Size}));
} catch { /* Unavailable native data stays unknown. */ }
let executionDirectory = null;
const report = {
  revision:env.GITHUB_SHA, runId:env.GITHUB_RUN_ID, attempt:env.GITHUB_RUN_ATTEMPT, startedAt,
  host:"ZBook", platform:process.platform, arch:process.arch, physicalRamBytes:totalmem(),
  vramTotalMiB:/^[0-9]+(?:\r?\n[0-9]+)*$/.test(vram)?vram.split(/\r?\n/).map(Number):null,
  node:process.version, python:command("python",["--version"]).match(/^Python \d+\.\d+\.\d+$/)?.[0]??null,
  resources:inventory.resources, fixedDisks, checkoutDrive:parse(process.cwd()).root.slice(0,2),
  runnerTempDrive:env.RUNNER_TEMP?parse(env.RUNNER_TEMP).root.slice(0,2):null, ollamaVersion:null, candidates:[], results:[],
  endpointClass:"local-loopback", meteredApiCalls:0, inferenceRequests:0,
  engine:"Ollama direct", workload:"Mac pilot cases, same content, direct-output transport",
  contextLimit, outputLimit, state:"INVENTORY_ONLY",
};

async function requireIdle() {
  for (let attempt=0; attempt<4; attempt++) {
    const ps = await local("/api/ps");
    if (!Array.isArray(ps.models)) throw Error("OLLAMA_RESIDENCY_UNVERIFIED");
    if (ps.models.length===0) return;
    if (attempt<3) await delay(300);
  }
  throw Error("OLLAMA_ALREADY_IN_USE");
}

try {
  const version = await local("/api/version");
  report.ollamaVersion = /^\d+\.\d+\.\d+(?:-[A-Za-z0-9.-]+)?$/.test(version.version) ? version.version : null;
  const tags = await local("/api/tags");
  assert.ok(Array.isArray(tags.models), "OLLAMA_MODEL_LIST_INVALID");
  const installed = tags.models.filter(usableRecord);
  report.ollamaResidentBefore = (await local("/api/ps")).models.length;
  report.candidates = installed.map(model=>({model:model.name,digest:model.digest,sizeBytes:model.size}));
  if (env.ISSUE_1984_PROBE_MODE === "inventory") {
    report.state="INVENTORY_OK";
  } else {
    assert.equal(env.ISSUE_1984_PROBE_MODE, "qualification");
    const disk=fixedDisks.find(volume=>volume.drive==="D:" && volume.freeBytes>=8192*2**20);
    assert.ok(disk, "NO_APPROVED_FIXED_WORK_VOLUME");
    const drive=disk.drive+"/";
    const metadata=await lstat(drive);
    assert.ok(metadata.isDirectory()&&!metadata.isSymbolicLink(), "WORK_VOLUME_ROOT_INVALID");
    executionDirectory=await mkdtemp(join(drive,"goriq-local-agent-"+env.GITHUB_RUN_ID+"-"));
    report.executionDrive=parse(executionDirectory).root.slice(0,2);
    report.executionWorkspaceIsolated=true;
    report.resourceChecks=[];
    for (let i=0;i<3;i++) {
      const activeCheck=performance.now();
      try {
        await withDevelopmentResourceAdmission(async()=>{}, {kind:"local-model", directory:executionDirectory});
        report.resourceChecks.push({status:"ELIGIBLE",checkedAt:new Date().toISOString(),elapsedMs:Math.round(performance.now()-activeCheck)});
        break;
      } catch (error) {
        if (!(error instanceof ResourceWaitError)) throw error;
        report.resourceChecks.push({...error.outcome,elapsedMs:Math.round(performance.now()-activeCheck)});
        if (i===2) throw Error("WAITING_FOR_RESOURCE");
        const pause=performance.now();
        await delay(error.outcome.retryAfterMs);
        report.waitingMs=(report.waitingMs??0)+Math.round(performance.now()-pause);
      }
    }
    const model = ["qwen2.5-coder:7b","qwen3:8b","qwen2.5:7b","qwen3:4b","qwen2.5-coder:3b","qwen2.5:3b"]
      .map(name=>installed.find(candidate=>candidate.name===name))
      .find(candidate=>candidate && (inventory.resources.gpuMemoryAvailableMb >= candidate.size/2**20+768 ||
        inventory.resources.memoryAvailableMb >= 2048+candidate.size/2**20+768));
    assert.ok(model, "NO_COMPATIBLE_INSTALLED_MODEL");
    report.model = { name:model.name, digest:model.digest, sizeBytes:model.size };
    const details = await local("/api/show",{model:model.name});
    assert.ok(details.model_info?.["general.architecture"] && details.details?.quantization_level &&
      !details.remote_host && !details.remote_model, "LOCAL_MODEL_MANIFEST_UNVERIFIED");
    report.state="QUALIFICATION_PENDING";
    for (const fixture of fixtures) {
      const prompt = fixture.prompt+"\nCurrent "+fixture.filename+":\n"+fixture.base;
      const sentPrompt = prompt+"\nReturn only the complete replacement file, with no explanatory chat.";
      const row = { id:fixture.id, promptSha256:sha(sentPrompt), baselineSha256:sha(fixture.base),
        status:"REFUSED", completion:null, usage:null, inferenceMs:null };
      report.results.push(row);
      const before = performance.now();
      try {
        await withDevelopmentResourceAdmission(async()=>{
          await requireIdle();
          const inferenceStarted=performance.now();
          report.inferenceRequests++;
          let result;
          try { result = await local("/api/chat",{
            model:model.name, stream:false, think:false, keep_alive:0,
            options:{num_ctx:contextLimit,num_predict:outputLimit,temperature:0,seed:7},
            ...(fixture.json?{format:"json"}:{}),
            messages:[{role:"user",content:sentPrompt}]
          },50000); }
          finally { row.inferenceMs=Math.round(performance.now()-inferenceStarted); }
          const output = result.message?.content;
          row.usage = {
            inputTokens:result.prompt_eval_count??null, outputTokens:result.eval_count??null,
            modelWorkNs:result.total_duration??null, modelLoadNs:result.load_duration??null
          };
          row.doneReason = ["stop","length","load","unload"].includes(result.done_reason) ? result.done_reason : null;
          row.responseModel = result.model===model.name ? result.model : null;
          if (!result.done || row.doneReason!=="stop" || !row.responseModel || typeof output!=="string" || Buffer.byteLength(output)>18000 || result.message?.tool_calls?.length) {
            row.status="RESPONSE_REJECTED";
            return;
          }
          row.status="RESPONSE_CAPTURED";
          row.completion = output;
          row.completionSha256 = sha(output);
        }, {kind:"local-model", directory:executionDirectory});
      } catch (error) {
        row.status=error instanceof ResourceWaitError ? error.outcome.status :
          /^OLLAMA_[A-Z0-9_]+$/.test(error.message) ? error.message : "LOCAL_RUN_REFUSED";
        if (error instanceof ResourceWaitError) row.resourceWait = error.outcome;
      } finally { row.elapsedMs=Math.round(performance.now()-before); }
      if (["WAITING_FOR_RESOURCE","OLLAMA_ALREADY_IN_USE","OLLAMA_TIMEOUT","OLLAMA_RESIDENCY_UNVERIFIED"].includes(row.status)) break;
    }
    try {
      const after = await local("/api/tags");
      report.modelPinStable = after.models.some(candidate=>candidate.name===model.name && candidate.digest===model.digest);
      report.residentAfterCount = (await local("/api/ps")).models.length;
    } catch { report.modelPinStable=null; }
    report.state=report.results.length===fixtures.length && report.results.every(row=>row.status==="RESPONSE_CAPTURED") &&
      report.modelPinStable===true && report.residentAfterCount===0 ? "THREE_OUTPUTS_READY_FOR_SCORING" : "QUALIFICATION_INCOMPLETE";
  }
} catch (error) {
  report.state=/^(?:OLLAMA_[A-Z0-9_]+|NO_COMPATIBLE_INSTALLED_MODEL|LOCAL_MODEL_MANIFEST_UNVERIFIED|NO_APPROVED_FIXED_WORK_VOLUME|WORK_VOLUME_ROOT_INVALID|WAITING_FOR_RESOURCE)$/.test(error.message) ?
    error.message : "INVENTORY_REFUSED";
} finally {
  report.finishedAt=new Date().toISOString();
  report.activeWindowMs=Math.round(performance.now()-started);
  await mkdir(".gai-results",{recursive:true});
  const payload=JSON.stringify(report,null,2)+"\n";
  if(executionDirectory) await writeFile(join(executionDirectory,"issue-1984-zbook-local-agent.json"),payload,{flag:"wx"});
  await writeFile(resolve(".gai-results","issue-1984-zbook-local-agent.json"),payload,{flag:"wx"});
  console.log(JSON.stringify({host:report.host,revision:report.revision,state:report.state,model:report.model?.name??null,
    installedModelCount:report.candidates.length,inferenceRequests:report.inferenceRequests,statuses:report.results.map(row=>row.status)}));
}
