import assert from "node:assert/strict";
import { spawnSync, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, appendFile, lstat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createDevelopmentJob, DevelopmentJobStateController } from "../src/orchestrator/development-job.ts";
import { JsonFileDevelopmentJobStore } from "../src/orchestrator/development-job-store.ts";
import { BuilderRouter } from "../src/orchestrator/builder-router.ts";
import { withDevelopmentResourceAdmission } from "../src/gai/development-resource-admission.ts";

const PIN = "f219ab1b0ed732ae599c66589c3cce228ea9a3fc610d4c0b960237c5a269d688";
const TEST_PIN = "8c74c9266ef84400521880c50bc3a7817b5f4664797c9d30e818a0321869e1d0";
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const input = { runs: [["Goose", 1], ["Cline", 0], ["OpenCode", 0], ["OpenHands", 4]].map(([engine, passed]) => ({ engine, passed, total: 4, externalApiCalls: 0 })) };
const expected = { passing: ["openhands"], rejected: ["goose", "cline", "opencode"], trialCount: 4, externalApiCalls: 0 };

export function parseSummaryRequest(text) {
  return parseRequest(text);
}

function parseRequest(text, issueNumber) {
  assert.ok(typeof text === "string" && Buffer.byteLength(text) <= 65536, "REQUEST_SIZE_OR_TYPE");
  const value = JSON.parse(text);
  const nonstrings = text.replace(/"(?:\\.|[^"\\])*"/g, '""');
  for (const match of nonstrings.matchAll(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g)) {
    assert.match(match[0], /^-?(?:0|[1-9]\d*)$/, "INTEGER_JSON_REQUIRED");
  }
  assert.ok(value && typeof value === "object" && !Array.isArray(value), "REQUEST_FIELDS");
  const fromIssueNumber = issueNumber !== undefined && !Object.hasOwn(value, "requestId");
  const fields = Object.keys(value).sort().join(",");
  assert.equal(fields, fromIssueNumber ? "runs" : "requestId,runs", "REQUEST_FIELDS");
  // A dot cannot occur in a caller-supplied ID, so these jobs have their own namespace.
  const requestId = fromIssueNumber ? `issue.${issueNumber}` : value.requestId;
  if (!fromIssueNumber) assert.match(requestId, /^[a-z0-9][a-z0-9_-]{0,63}$/, "REQUEST_ID");
  assert.ok(Array.isArray(value.runs) && value.runs.length <= 1000, "REQUEST_RUNS");
  const seen = new Set(); let calls = 0;
  const runs = value.runs.map(run => {
    assert.ok(run && !Array.isArray(run) && Object.keys(run).sort().join(",") === "engine,externalApiCalls,passed,total", "RUN_FIELDS");
    assert.ok(typeof run.engine === "string" && /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(run.engine), "ENGINE_NAME");
    const name = run.engine.toLowerCase();
    assert.ok(!seen.has(name), "DUPLICATE_ENGINE"); seen.add(name);
    for (const count of [run.passed, run.total, run.externalApiCalls]) assert.ok(Number.isSafeInteger(count) && count >= 0, "UNKNOWN_OR_INVALID_COUNT");
    assert.ok(run.total > 0 && run.passed <= run.total, "INCONSISTENT_TEST_COUNTS");
    calls += run.externalApiCalls; assert.ok(Number.isSafeInteger(calls), "CALL_COUNT_OVERFLOW");
    return Object.freeze({ engine: run.engine, passed: run.passed, total: run.total, externalApiCalls: run.externalApiCalls });
  });
  // Field types prohibit quoted/colon-bearing values, so these tokens enumerate all object keys.
  const counts = new Map();
  for (const match of text.matchAll(/("(?:\\.|[^"\\])*")\s*:/g)) {
    const key = JSON.parse(match[1]); counts.set(key, (counts.get(key) || 0) + 1);
  }
  const required = { runs: 1, engine: runs.length, passed: runs.length, total: runs.length, externalApiCalls: runs.length };
  if (!fromIssueNumber) required.requestId = 1;
  assert.ok([...counts.keys()].every(key => Object.hasOwn(required, key)), "UNKNOWN_JSON_KEY");
  for (const [key, count] of Object.entries(required)) assert.equal(counts.get(key) || 0, count, "DUPLICATE_JSON_KEY");
  return Object.freeze({ requestId, input: Object.freeze({ runs: Object.freeze(runs) }) });
}

export function requestFromGithubEvent(event, mode) {
  assert.equal(event.repository?.full_name, "haji84/AI-", "REQUEST_REPOSITORY");
  assert.equal(event.sender?.login, "haji84", "REQUEST_OWNER");
  if (mode === "classification-issue") {
    const issue = event.issue;
    assert.ok(["opened", "reopened"].includes(event.action), "ISSUE_ACTION");
    assert.ok(issue && !Object.hasOwn(issue, "pull_request"), "ISSUE_ONLY");
    assert.equal(issue.user?.login, "haji84", "ISSUE_OWNER");
    assert.ok(Number.isSafeInteger(issue.number) && issue.number > 0, "ISSUE_NUMBER");
    assert.ok(typeof issue.title === "string" && issue.title.startsWith("[GORIQ CLASSIFY] "), "ISSUE_TITLE");
    return parseRequest(issue.body, issue.number);
  }
  assert.equal(event.inputs?.mode, mode, "REQUEST_MODE");
  if (mode === "classification-request") return parseSummaryRequest(event.inputs.request_json);
  assert.equal(mode, "classification", "UNSUPPORTED_CLASSIFICATION_MODE");
  assert.ok(!event.inputs.request_json, "REQUEST_DATA_REQUIRES_REQUEST_MODE");
  return null;
}

/** A bounded data-processing adapter. Existing Job/Router/resource controls own execution. */
export async function executeSummaryJob({ directory, sharedRoot, jobId, baseRevision, runnerProof = { kind: "local-test" },
  issueEvent, requestJson = issueEvent?.issue?.body }) {
  let request = null;
  if (issueEvent !== undefined) {
    request = requestFromGithubEvent(issueEvent, "classification-issue");
    assert.equal(requestJson, issueEvent.issue.body, "ISSUE_BODY_BINDING");
  } else if (requestJson !== undefined) {
    request = parseSummaryRequest(requestJson);
  }
  const jobInput = request?.input || input;
  const inputBinding = sha(JSON.stringify(jobInput));
  const requiredOutput = request ? {
    passing: jobInput.runs.filter(x => x.passed === x.total).map(x => x.engine.toLowerCase()),
    rejected: jobInput.runs.filter(x => x.passed !== x.total).map(x => x.engine.toLowerCase()),
    trialCount: jobInput.runs.length, externalApiCalls: jobInput.runs.reduce((sum, x) => sum + x.externalApiCalls, 0),
  } : expected;
  if (request) assert.equal(jobId, "classification-request-" + request.requestId, "REQUEST_JOB_BINDING");
  const cli = join(sharedRoot, "bundle", "local_run_summary.py");
  assert.equal(sha(await readFile(cli)), PIN, "CLI_PIN_MISMATCH");
  assert.equal(sha(await readFile(join(sharedRoot, "tests", "test_local_run_summary.py"))), TEST_PIN, "TEST_PIN_MISMATCH");
  await mkdir(directory, { recursive: true });
  assert.equal((await lstat(directory)).isSymbolicLink(), false, "UNSAFE_JOB_DIRECTORY");
  const store = new JsonFileDevelopmentJobStore(join(directory, "jobs.json"));
  const controller = new DevelopmentJobStateController();
  const reportPath = join(directory, "report.json");
  const commands = [];
  return withDevelopmentResourceAdmission(async () => {
    let job = await store.get(jobId);
    if (job) {
      assert.ok(job.goalId === "issue-1984" && job.baseRevision === baseRevision, "JOB_BINDING_MISMATCH");
      assert.ok(job.acceptanceCriteria.includes("input-sha256:" + inputBinding), "JOB_INPUT_BINDING_MISMATCH");
      assert.equal(job.phase, "COMPLETED", "EXISTING_JOB_NEEDS_RECOVERY");
      assert.equal(sha(await readFile(reportPath)), job.evidence.find(x => x.criterionId === "artifact")?.artifactDigest, "ARTIFACT_CHANGED");
      return { status: "already_completed", dispatches: 0, job, runnerProof };
    }
    job = createDevelopmentJob({ jobId, goalId: "issue-1984", requirementIds: ["deterministic-classification"],
      acceptanceCriteria: ["Original four-field classification", "Independent check and CLI regressions", "No inference or paid API", "input-sha256:" + inputBinding],
      definitionOfDone: ["artifact", "checks", "deterministic"].map(id => ({ id, description: id, required: true })),
      baseRevision, approvalScope: { taskScopeId: "issue-1984-classification", maxRisk: "low" },
      workItems: [{ id: "classify", objective: "Classify the frozen measured runs", dependsOn: [], requiredCapabilities: ["local-python"] }] });
    await store.put(job);
    const transition = async (to, evidence = []) => {
      job = controller.apply(job, { actor: "state-controller", transitionId: `${jobId}:${to}`, to,
        reason: `bounded classification ${to}`, evidence });
      await store.put(job);
    };
    const python = (args, options = {}) => {
      const program = process.platform === "win32" ? "py" : "python3.13";
      const actualArgs = process.platform === "win32" ? ["-3.13", ...args] : args;
      const result = spawnSync(program, actualArgs, { encoding: "utf8", timeout: 10000, maxBuffer: 65536, windowsHide: true, ...options });
      commands.push({ program, args: actualArgs, pid: result.pid, exit: result.status, stdout: result.stdout, stderr: result.stderr });
      assert.equal(result.status, 0, "PYTHON_PROCESS_FAILED");
      return result.stdout;
    };
    try {
      await transition("PLANNING");
      await writeFile(join(directory, "input.json"), JSON.stringify(jobInput) + "\n", { flag: "wx" });
      if (request) await writeFile(join(directory, "request-source.json"), JSON.stringify({ requestId: request.requestId, rawRequest: requestJson,
        inputSha256: inputBinding, github: runnerProof.requestSource || null }, null, 2) + "\n", { flag: "wx" });
      await transition("IMPLEMENTING");
      const router = new BuilderRouter([{ kind: "local", available: async () => true,
        build: async () => {
          const output = python(["-B", cli], { input: JSON.stringify(jobInput) });
          await writeFile(reportPath, output, { flag: "wx" });
          return { actionId: "classify", ok: true, summary: "Pinned deterministic CLI generated report" };
        } }]);
      const built = await router.execute({ id: "classify", capability: "local-python", description: "Frozen classification",
        input: { goalId: job.goalId, attemptId: jobId + ":1", strategyId: "deterministic-python-v1", baseRevision, localOnly: true } }, []);
      assert.equal(built.ok, true, "ROUTER_EXECUTION_FAILED");
      await transition("VERIFYING");
      // Separate process, original fixed expected values; does not import the classifier.
      python(["-B", "-c", "import json,sys; assert json.load(open(sys.argv[1],encoding='utf-8')) == json.load(sys.stdin); print('FOUR_FIELDS_VERIFIED')", reportPath], { input: JSON.stringify(requiredOutput) });
      python(["-B", "-m", "unittest", "discover", "-s", "tests", "-p", "test_local_run_summary.py", "-v"], { cwd: sharedRoot });
      assert.equal(sha(await readFile(cli)), PIN, "CLI_CHANGED_DURING_EXECUTION");
      const artifactDigest = sha(await readFile(reportPath));
      await transition("COMPLETED", ["artifact", "checks", "deterministic"].map(id => ({ id: jobId + ":" + id,
        criterionId: id, kind: id === "checks" ? "independent-python-check" : "bounded-runtime", issuer: "classification-data-job",
        verified: true, artifactDigest, sourceRevision: baseRevision, environment: runnerProof.kind, recordedAt: new Date().toISOString() })));
      const persisted = await new JsonFileDevelopmentJobStore(join(directory, "jobs.json")).get(jobId);
      assert.equal(persisted.phase, "COMPLETED");
      const result = { status: "completed", dispatches: commands.length, job: persisted, runnerProof, commands,
        cliSha256: PIN, artifactDigest, inferenceCalls: 0, extraApiFeeJPY: 0, signedOperationalAcceptance: false, releaseAuthority: false };
      await writeFile(join(directory, "execution.json"), JSON.stringify(result, null, 2) + "\n", { flag: "wx" });
      return result;
    } catch (error) {
      if (job.phase !== "COMPLETED") await transition("BLOCKED");
      await writeFile(join(directory, "failure.json"), JSON.stringify({ name: error.name, message: error.message, commands }) + "\n");
      throw error;
    }
  }, { kind: "verify", directory });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  assert.equal(process.env.GITHUB_ACTIONS, "true", "EXISTING_ACTIONS_RUNNER_REQUIRED");
  assert.equal(process.env.GITHUB_REPOSITORY, "haji84/AI-");
  assert.equal(process.env.GITHUB_ACTOR, "haji84");
  const issueEvent = process.env.GITHUB_EVENT_NAME === "issues";
  assert.ok(issueEvent || process.env.GITHUB_EVENT_NAME === "workflow_dispatch", "CLASSIFICATION_EVENT");
  assert.equal(process.env.GITHUB_REF, issueEvent ? "refs/heads/main" : "refs/heads/codex/1984-classification-job");
  assert.match(process.env.GITHUB_RUN_ID || "", /^\d+$/);
  assert.match(process.env.GITHUB_SHA || "", /^[a-f0-9]{40}$/);
  const eventPath = process.env.GITHUB_EVENT_PATH;
  const eventStat = await lstat(eventPath);
  assert.ok(!eventStat.isSymbolicLink() && eventStat.size <= 1048576, "REQUEST_EVENT_SIZE");
  const eventBytes = await readFile(eventPath);
  const event = JSON.parse(eventBytes.toString("utf8"));
  const mode = process.env.CLASSIFICATION_MODE;
  if (issueEvent) assert.equal(mode, "classification-issue", "ISSUE_MODE");
  else assert.notEqual(mode, "classification-issue", "ISSUE_EVENT_REQUIRED");
  const request = requestFromGithubEvent(event, mode);
  const requestJson = request ? (issueEvent ? event.issue.body : event.inputs.request_json) : undefined;
  const ancestry = JSON.parse(execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command",
    `$p=${process.pid}; $r=@(); for($i=0;$i -lt 12 -and $p -gt 0;$i++){ $x=Get-CimInstance Win32_Process -Filter "ProcessId=$p"; if(!$x){break}; $r+=@{pid=$x.ProcessId;parent=$x.ParentProcessId;name=$x.Name}; $p=$x.ParentProcessId }; ConvertTo-Json -Compress -InputObject $r`],
    { encoding: "utf8", timeout: 5000, windowsHide: true }));
  assert.ok(ancestry.some(x => /^Runner\.Worker/i.test(x.name)), "RUNNER_ANCESTRY_REQUIRED");
  assert.ok(!ancestry.some(x => /codex/i.test(x.name)), "CODEX_ANCESTOR_REFUSED");
  const runnerProof = { kind: "github-actions", runnerName: process.env.RUNNER_NAME, runId: process.env.GITHUB_RUN_ID,
    attempt: process.env.GITHUB_RUN_ATTEMPT, sourceRevision: process.env.GITHUB_SHA, ancestry };
  if (request) runnerProof.requestSource = { kind: issueEvent ? "issues.issue.body" : "workflow_dispatch.inputs.request_json", requestId: request.requestId,
    actor: process.env.GITHUB_ACTOR, repository: process.env.GITHUB_REPOSITORY, eventSha256: sha(eventBytes), requestSha256: sha(requestJson),
    ...(issueEvent ? { issueNumber: event.issue.number, issueUrl: event.issue.html_url, action: event.action, author: event.issue.user.login } : {}) };
  const sharedRoot = resolve(process.env.CLASSIFICATION_SHARED_ROOT || "shared-classifier");
  const sharedRevision = execFileSync("git", ["-c", "safe.directory=" + sharedRoot, "-C", sharedRoot, "rev-parse", "HEAD"], { encoding: "utf8", timeout: 5000, windowsHide: true }).trim();
  assert.equal(sharedRevision, "13b6909935f50b33af23aeceff4f0a2b2779e06f", "SHARED_REVISION_MISMATCH");
  runnerProof.sharedRevision = sharedRevision;
  assert.ok(process.env.LOCALAPPDATA, "LOCAL_STATE_ROOT_REQUIRED");
  const directory = join(process.env.LOCALAPPDATA, "GAIWorker", "classification-jobs", request ? "request-" + request.requestId : process.env.GITHUB_RUN_ID);
  const jobId = request ? "classification-request-" + request.requestId : "classification-" + process.env.GITHUB_RUN_ID;
  let result; let executionError;
  try {
    result = await executeSummaryJob({ directory, sharedRoot,
      jobId, baseRevision: process.env.GITHUB_SHA, runnerProof, requestJson, issueEvent: issueEvent ? event : undefined });
  } catch (error) {
    await mkdir(".gai-results/classification-job", { recursive: true });
    await writeFile(".gai-results/classification-job/worker-error.json", JSON.stringify({ name: error.name, message: error.message, runnerProof }));
    executionError = error;
  }
  await mkdir(".gai-results/classification-job", { recursive: true });
  for (const name of ["jobs.json", "input.json", "request-source.json", "report.json", "execution.json", "failure.json"]) {
    try { await writeFile(join(".gai-results/classification-job", name), await readFile(join(directory, name))); }
    catch (error) { if (error.code !== "ENOENT") throw error; }
  }
  if (executionError) throw executionError;
  await writeFile(join(".gai-results/classification-job", result.status + ".json"), JSON.stringify({ status: result.status, dispatches: result.dispatches, runnerProof }, null, 2));
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY,
    `### Classification ${request?.requestId || "fixture"}\nJob: ${jobId}\nStatus: ${result.job.phase} / ${result.status}\n${issueEvent ? `Issue: https://github.com/haji84/AI-/issues/${event.issue.number}\nRequest SHA-256: ${sha(requestJson)}\n` : ""}Dispatches: ${result.dispatches}\n\n\x60\x60\x60json\n${await readFile(join(directory, "report.json"), "utf8")}\x60\x60\x60\n`);
  console.log(JSON.stringify({ status: result.status, phase: result.job.phase, jobId: result.job.jobId, dispatches: result.dispatches, artifactDigest: result.artifactDigest }));
}
