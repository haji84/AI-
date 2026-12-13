import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { boundNodeCases, parseNodeCases, stageNodeTest, verifyNodeRed } from "../src/orchestrator/local-node-cases.ts";
import { createPreparedLocalWriteCheckpoint } from "../src/orchestrator/local-prepared-write.ts";
import { createRuntimeBuilderRouter } from "../src/orchestrator/runtime-builder-capability.ts";
import { fixtureResourceAdmission } from "./helpers/resource-admission-fixture.ts";

const goalDigest = "a".repeat(64);
const sourcePath = "src/greet.ts";
const testPath = "tests/greet.test.mjs";
const hostCases = (baseRevision: string) => ({
  goalDigest, baseRevision, sourcePath, testPath, exportName: "greet", cases: [["hi", "hello"], ["a", "b"]],
});

test("frozen Node cases reject mismatched scope, unsafe paths and ambiguous examples", () => {
  const baseRevision = "b".repeat(40);
  const host = hostCases(baseRevision);
  for (const change of [
    { goalDigest: "c".repeat(64) }, { baseRevision: "d".repeat(40) }, { sourcePath: "src/other.ts" },
    { testPath: "tests/../outside.test.mjs" }, { exportName: "greet()" }, { cases: [] },
    { cases: [["hi", "hello"], ["hi", "bye"]] }, { cases: [["hi", 1]] }, { content: "custom test" },
  ]) {
    const raw = JSON.stringify({ ...host, ...change });
    assert.throws(() => parseNodeCases(raw, goalDigest, baseRevision, sourcePath), /NODE_CASES_SCOPE_INVALID/, raw);
  }
  const traversal = "src/../other.ts";
  assert.throws(() => parseNodeCases(JSON.stringify({ ...host, sourcePath: traversal }), goalDigest, baseRevision, traversal),
    /NODE_CASES_SCOPE_INVALID/);
});

function isolatedCases(t: test.TestContext) {
  const root = mkdtempSync(join(tmpdir(), "goriq-node-cases-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const main = join(root, "main");
  const workspace = join(root, "candidate");
  mkdirSync(main);
  const git = (...args: string[]) => execFileSync("git", args, { cwd: main, encoding: "utf8" }).trim();
  git("init", "-q");
  git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "--allow-empty", "-m", "baseline");
  const baseRevision = git("rev-parse", "HEAD");
  git("worktree", "add", "-q", "--detach", workspace, baseRevision);
  mkdirSync(join(workspace, "tests"));
  mkdirSync(join(workspace, "src"));
  const contract = parseNodeCases(JSON.stringify(hostCases(baseRevision)), goalDigest, baseRevision, sourcePath);
  assert.equal(contract.testPath, testPath);
  assert.equal(contract.sourcePath, sourcePath);
  const frozen = join(workspace, testPath);
  const source = join(workspace, sourcePath);
  return { root, workspace, git, baseRevision, contract, frozen, source };
}

test("detached Node cases prove RED only for the frozen test and missing source, then check both examples", t => {
  const { workspace, git, baseRevision, contract, frozen, source } = isolatedCases(t);
  const verify = () => verifyNodeRed(workspace, baseRevision, contract);
  writeFileSync(frozen, contract.content);
  const red = verify();
  assert.equal(red.issuer, "node-baseline-test");
  assert.match(red.digest, /^[a-f0-9]{64}$/);
  writeFileSync(frozen, contract.content + "// changed\n");
  assert.throws(verify, /NODE_CASES_BINDING_MISMATCH/);
  writeFileSync(frozen, contract.content);
  writeFileSync(source, 'export const greet = () => "hello";\n');
  assert.throws(verify, /NODE_CASES_(READBACK_FAILED|BINDING_MISMATCH)/);

  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const run = () => spawnSync(process.execPath, ["--test", "--test-reporter=tap", testPath],
    { cwd: workspace, env, encoding: "utf8", timeout: 15000 });
  const wrong = run();
  assert.equal(wrong.status, 1, wrong.stderr + wrong.stdout);
  assert.match(wrong.stdout, /ERR_ASSERTION/);
  writeFileSync(source, 'export const greet = (input: string) => input === "hi" ? "hello" : "b";\n');
  const matching = run();
  assert.equal(matching.status, 0, matching.stderr + matching.stdout);
  assert.match(matching.stdout, /# pass 1\b/);
  assert.equal(git("status", "--porcelain", "-uall"), "");
});

test("a local Node implementation resumes the exact prepared bytes without another model call", async t => {
  const { root, workspace, baseRevision, contract, source } = isolatedCases(t);
  const red = stageNodeTest(workspace, baseRevision, contract);
  const job = { baseRevision, evidence: [{ id: "test", kind: "development-tdd-red", criterionId: "repository-tdd",
    issuer: "node-baseline-test", verified: true, sourceRevision: red.candidateRevision }] };
  boundNodeCases(job, contract);
  assert.throws(() => boundNodeCases(job), /EVIDENCE_MISMATCH/);
  assert.throws(() => boundNodeCases(job, { ...contract, content: contract.content + " " }), /EVIDENCE_MISMATCH/);
  const binding = { executionContractDigest: goalDigest, goalId: "goal", jobId: "job", workItemId: "job:implement",
    attemptId: "attempt", strategyId: "strategy", phase: "green" as const, baseRevision, workspace, path: sourcePath, model: "test" };
  const checkpoint = () => createPreparedLocalWriteCheckpoint({ stateRoot: join(root, "state"), workspaces: [workspace], binding });
  let calls = 0;
  const model: typeof fetch = async url => {
    if (String(url).endsWith("/api/tags")) return Response.json({ models: [{ name: binding.model }] });
    calls++;
    return Response.json({ model: binding.model, done: true, response: JSON.stringify({ path: sourcePath, content: "export const greet = String;" }) });
  };
  const execute = (interrupted = false) => {
    const stored = checkpoint();
    const preparedWrite = interrupted ? { ...stored, prepare(content: string) {
      stored.prepare(content);
      throw Error("interrupt after checkpoint");
    } } : stored;
    return createRuntimeBuilderRouter({
      GORIQ_LOCAL_OLLAMA_BUILDER_ENABLED: "1", GORIQ_LOCAL_OLLAMA_BUILDER_WORKSPACE: workspace,
      GORIQ_LOCAL_OLLAMA_ALLOWED_FILES: sourcePath, GAI_LOCAL_MODEL_NAME: binding.model,
    }, model, { preparedWrite, nodeCases: contract, resourceAdmission: fixtureResourceAdmission }).execute({
      id: "builder", description: "implementation", capability: "code.builder", risk: "low",
      input: { ...binding, files: [sourcePath], localOnly: true, tddPhase: binding.phase },
    }, []);
  };
  assert.equal((await execute(true)).ok, false);
  const recovered = await execute();
  assert.equal(recovered.ok, true, recovered.summary);
  assert.deepEqual((await execute()).evidence, recovered.evidence);
  writeFileSync(source, "// stale");
  assert.equal((await execute()).ok, false);
  assert.equal(calls, 1);
});
