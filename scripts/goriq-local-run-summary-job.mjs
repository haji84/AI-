import assert from "node:assert/strict";
import { spawnSync, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, lstat } from "node:fs/promises";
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

/** A bounded data-processing adapter. Existing Job/Router/resource controls own execution. */
export async function executeSummaryJob({ directory, sharedRoot, jobId, baseRevision, runnerProof = { kind: "local-test" } }) {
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
      assert.equal(job.phase, "COMPLETED", "EXISTING_JOB_NEEDS_RECOVERY");
      assert.equal(sha(await readFile(reportPath)), job.evidence.find(x => x.criterionId === "artifact")?.artifactDigest, "ARTIFACT_CHANGED");
      return { status: "already_completed", dispatches: 0, job, runnerProof };
    }
    job = createDevelopmentJob({ jobId, goalId: "issue-1984", requirementIds: ["deterministic-classification"],
      acceptanceCriteria: ["Original four-field classification", "Independent check and CLI regressions", "No inference or paid API"],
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
      await writeFile(join(directory, "input.json"), JSON.stringify(input) + "\n", { flag: "wx" });
      await transition("IMPLEMENTING");
      const router = new BuilderRouter([{ kind: "local", available: async () => true,
        build: async () => {
          const output = python(["-B", cli], { input: JSON.stringify(input) });
          await writeFile(reportPath, output, { flag: "wx" });
          return { actionId: "classify", ok: true, summary: "Pinned deterministic CLI generated report" };
        } }]);
      const built = await router.execute({ id: "classify", capability: "local-python", description: "Frozen classification",
        input: { goalId: job.goalId, attemptId: jobId + ":1", strategyId: "deterministic-python-v1", baseRevision, localOnly: true } }, []);
      assert.equal(built.ok, true, "ROUTER_EXECUTION_FAILED");
      await transition("VERIFYING");
      // Separate process, original fixed expected values; does not import the classifier.
      python(["-B", "-c", "import json,sys; assert json.load(open(sys.argv[1],encoding='utf-8')) == json.loads(sys.argv[2]); print('FOUR_FIELDS_VERIFIED')", reportPath, JSON.stringify(expected)]);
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
  assert.equal(process.env.GITHUB_REF, "refs/heads/codex/1984-classification-job");
  assert.match(process.env.GITHUB_RUN_ID || "", /^\d+$/);
  assert.match(process.env.GITHUB_SHA || "", /^[a-f0-9]{40}$/);
  const ancestry = JSON.parse(execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command",
    `$p=${process.pid}; $r=@(); for($i=0;$i -lt 12 -and $p -gt 0;$i++){ $x=Get-CimInstance Win32_Process -Filter \"ProcessId=$p\"; if(!$x){break}; $r+=@{pid=$x.ProcessId;parent=$x.ParentProcessId;name=$x.Name}; $p=$x.ParentProcessId }; ConvertTo-Json -Compress -InputObject $r`],
    { encoding: "utf8", timeout: 5000, windowsHide: true }));
  assert.ok(ancestry.some(x => /^Runner\.Worker/i.test(x.name)), "RUNNER_ANCESTRY_REQUIRED");
  assert.ok(!ancestry.some(x => /codex/i.test(x.name)), "CODEX_ANCESTOR_REFUSED");
  const runnerProof = { kind: "github-actions", runnerName: process.env.RUNNER_NAME, runId: process.env.GITHUB_RUN_ID,
    attempt: process.env.GITHUB_RUN_ATTEMPT, sourceRevision: process.env.GITHUB_SHA, ancestry };
  const sharedRoot = resolve(process.env.CLASSIFICATION_SHARED_ROOT || "shared-classifier");
  const sharedRevision = execFileSync("git", ["-c", "safe.directory=" + sharedRoot, "-C", sharedRoot, "rev-parse", "HEAD"], { encoding: "utf8", timeout: 5000, windowsHide: true }).trim();
  assert.equal(sharedRevision, "13b6909935f50b33af23aeceff4f0a2b2779e06f", "SHARED_REVISION_MISMATCH");
  runnerProof.sharedRevision = sharedRevision;
  assert.ok(process.env.LOCALAPPDATA, "LOCAL_STATE_ROOT_REQUIRED");
  const directory = join(process.env.LOCALAPPDATA, "GAIWorker", "classification-jobs", process.env.GITHUB_RUN_ID);
  let result;
  try {
    result = await executeSummaryJob({ directory, sharedRoot,
      jobId: "classification-" + process.env.GITHUB_RUN_ID, baseRevision: process.env.GITHUB_SHA, runnerProof });
  } catch (error) {
    await mkdir(".gai-results/classification-job", { recursive: true });
    await writeFile(".gai-results/classification-job/worker-error.json", JSON.stringify({ name: error.name, message: error.message, runnerProof }));
    throw error;
  } finally {
    await mkdir(".gai-results/classification-job", { recursive: true });
    for (const name of ["jobs.json", "input.json", "report.json", "execution.json", "failure.json"]) {
      try { await writeFile(join(".gai-results/classification-job", name), await readFile(join(directory, name))); }
      catch (error) { if (error.code !== "ENOENT") throw error; }
    }
  }
  await writeFile(join(".gai-results/classification-job", result.status + ".json"), JSON.stringify({ status: result.status, dispatches: result.dispatches, runnerProof }, null, 2));
  console.log(JSON.stringify({ status: result.status, phase: result.job.phase, jobId: result.job.jobId, dispatches: result.dispatches, artifactDigest: result.artifactDigest }));
}
