import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import process from "node:process";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { crc32 } from "node:zlib";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { URL } from "node:url";
import * as live from "../scripts/jarvis-verifier-live-ci.mjs";
import { canonicalLocalVerifierPayload } from "../src/orchestrator/signed-local-verifier-receipt.ts";

const checks = ["lint", "typecheck", "unit", "integration", "security", "build"];
const legacyRunnerSha = "e4803a3d88fbde8c8757bb6d75dd6e86e1301a085a0c470348eb6188783f73bd";
const previousRunnerSha = "6a54591f25b15fcbea1cbfa75b15cb042d1cc4db242929005e7fb2479cf16711";
const runnerBytes = Buffer.from(readFileSync(new URL("../scripts/jarvis-independent-check-runner.mjs", import.meta.url), "utf8").replace(/\r\n/g, "\n"));
const legacyTimeouts = { lint: 180_000, typecheck: 180_000, unit: 300_000, integration: 300_000, security: 180_000, build: 180_000 };
const approvedTimeouts = { lint: 90_000, typecheck: 90_000, unit: 450_000, integration: 450_000, security: 90_000, build: 150_000 };
const commands = [["lint"], ["exec", "tsc", "--noEmit"], ["test"], ["test"], ["test:p8-security"], ["build", "--webpack"]];
const hash = bytes => createHash("sha256").update(bytes).digest("hex");

// Fixture signatures and process records below are synthetic software-test
// data. They are never evidence of hosted execution or a provisioned signer.
function rawFixture(timeoutMsByCheck = approvedTimeouts) {
  const key = generateKeyPairSync("ed25519"), at = new Date().toISOString();
  const request = { goalId: "ci-goal-fixture", jobId: "ci-job-fixture", changeSetId: "ci-change-fixture",
    builderId: "ci-untrusted-container", verifierId: "ci-host-signer", baseRevision: "a".repeat(40),
    sourceRevision: "b".repeat(64), artifactDigest: "c".repeat(64), allowedUntracked: ["docs/live-result.txt"] };
  const payload = { version: 1, verifierId: request.verifierId, goalId: request.goalId, jobId: request.jobId,
    changeSetId: request.changeSetId, builderId: request.builderId, baseRevision: request.baseRevision,
    sourceRevision: request.sourceRevision, artifactDigest: request.artifactDigest, issuedAt: at,
    expiresAt: new Date(Date.now() + 600000).toISOString(), checks: [] };
  const expectedImage = `127.0.0.1:12345/verifier@sha256:${"d".repeat(64)}`, boundaryMarker = "GORIQ_REAL_BOUNDARY_PROBE_PASS:fixture";
  const expectedFileHashes = { "docs/live-result.txt": "e".repeat(64) }, logs = new Map();
  for (const [i, check] of checks.entries()) {
    const bytes = Buffer.from(JSON.stringify({ sourceRevision: request.sourceRevision, fileHashes: expectedFileHashes,
      command: "pnpm", args: commands[i], timeoutMs: timeoutMsByCheck[check],
      executionProfile: check === "build" ? "next-webpack-v1" : null, containerImage: expectedImage,
      exit: check === "lint" ? 1 : 0, signal: null, stdout: ["unit", "integration"].includes(check) ? boundaryMarker : "fixture output", stderr: "",
      errorCode: null, runErrorCode: null, closeObserved: true, cleanup: { attempted: true, confirmed: true,
        containerName: `goriq-verifier-00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
        removal: { closeObserved: true, errorCode: null }, inspection: { closeObserved: true, errorCode: null, status: 0, stdout: "" } } }) + "\n");
    logs.set(check, bytes);
    payload.checks.push({ check, status: check === "lint" ? "failed" : "passed", outputDigest: hash(bytes), recordedAt: at });
  }
  const seal = () => Buffer.from(JSON.stringify({ payload, signatureBase64: sign(null, Buffer.from(canonicalLocalVerifierPayload(payload)), key.privateKey).toString("base64") }) + "\n");
  const input = () => ({ request, publicKeyPem: key.publicKey.export({ type: "spki", format: "pem" }).toString(),
    expectedImage, expectedFileHashes, boundaryMarker, receiptBytes: seal(), logs });
  const change = (check, mutate) => {
    const log = JSON.parse(logs.get(check)); mutate(log);
    const bytes = Buffer.from(JSON.stringify(log) + "\n"); logs.set(check, bytes);
    payload.checks.find(item => item.check === check).outputDigest = hash(bytes);
  };
  return { input, payload, logs, change };
}

test("complete CI audit preserves normal failed checks and validates all six raw records", () => {
  const f = rawFixture();
  assert.doesNotThrow(() => live.auditCompleteLiveVerifierEvidence(f.input()));
  const result = live.auditCompleteLiveVerifierEvidence(f.input());
  assert.equal(result.passed, false);
  assert.deepEqual(result.checks.map(item => item.status), ["failed", "passed", "passed", "passed", "passed", "passed"]);
  assert.equal(result.physicalAcceptanceVerified, false);
});

test("complete CI audit refuses missing, inconclusive, infrastructure, timeout, cleanup and status-mismatched records", () => {
  for (const mutate of [f => f.logs.delete("build"), f => { f.payload.checks[0].status = "inconclusive"; },
    f => f.change("lint", log => { log.exit = 125; }), f => f.change("lint", log => { log.exit = 126; }),
    f => f.change("lint", log => { log.exit = 127; }), f => f.change("lint", log => { log.exit = 137; }),
    f => f.change("lint", log => { log.signal = "SIGKILL"; }), f => f.change("lint", log => { log.timeoutMs = 999999; }),
    f => f.change("lint", log => { log.cleanup.confirmed = false; }), f => f.change("lint", log => { log.exit = 0; }),
    f => f.change("unit", log => { log.stdout = "missing boundary"; })]) {
    const f = rawFixture(); mutate(f);
    assert.throws(() => live.auditCompleteLiveVerifierEvidence(f.input()), /LIVE_/);
  }
});

test("reviewed runner bytes select exact time limits for current and historical signed evidence", () => {
  const historical = rawFixture(legacyTimeouts), current = rawFixture();
  const legacy = live.verifierTimeoutsForRunner(legacyRunnerSha);
  const previous = live.verifierTimeoutsForRunner(previousRunnerSha);
  const approved = live.verifierTimeoutsForRunner(hash(runnerBytes));
  assert.deepEqual(legacy, legacyTimeouts);
  assert.deepEqual(previous, approvedTimeouts);
  assert.deepEqual(approved, approvedTimeouts);
  assert.doesNotThrow(() => live.auditCompleteLiveVerifierEvidence(historical.input(), legacy));
  assert.doesNotThrow(() => live.auditCompleteLiveVerifierEvidence(current.input(), previous));
  assert.doesNotThrow(() => live.auditCompleteLiveVerifierEvidence(current.input(), approved));
  assert.throws(() => live.auditCompleteLiveVerifierEvidence(historical.input(), approved), /LIVE_LOG_EXECUTION_UNCONFIRMED/);
  assert.throws(() => live.auditCompleteLiveVerifierEvidence(current.input(), legacy), /LIVE_LOG_EXECUTION_UNCONFIRMED/);
  assert.throws(() => live.verifierTimeoutsForRunner("0".repeat(64)), /GITHUB_VERIFIER_TIMEOUT_POLICY_UNKNOWN/);
});

test("legacy PASS-only auditor retains its original serialized output contract", t => {
  const f = rawFixture(), root = mkdtempSync(join(tmpdir(), "github-verifier-legacy-")), receiptFile = join(root, "receipt.json");
  t.after(() => rmSync(root, { recursive: true, force: true }));
  f.payload.checks[0].status = "passed"; f.change("lint", log => { log.exit = 0; });
  const input = f.input(); mkdirSync(receiptFile + ".logs"); writeFileSync(receiptFile, input.receiptBytes);
  for (const [check, bytes] of f.logs) writeFileSync(join(receiptFile + ".logs", check + ".json"), bytes);
  const result = live.auditLiveVerifierReceipt({ ...input, request: { ...input.request, receiptFile } });
  assert.deepEqual(Object.keys(result).sort(), ["checks", "containerExecutionVerified", "physicalAcceptanceVerified", "receiptSha256"]);
  assert.ok(result.checks.every(check => Object.keys(check).sort().join(",") === "check,containerName,outputDigest"));
});

const protectedPaths = [".github/workflows/ci.yml", "scripts/jarvis-verifier-live-ci.mjs", "scripts/jarvis-independent-check-runner.mjs",
  "scripts/jarvis-independent-artifact-attestation.mjs", "scripts/jarvis-verifier-safe-git.mjs", "scripts/jarvis-verifier-container.mjs",
  "scripts/jarvis-verifier-offline-workspace.mjs", "scripts/jarvis-verifier-resource-observer.mjs", "src/orchestrator/local-candidate-identity.ts",
  "src/orchestrator/development-verification-plan.ts", "src/orchestrator/signed-local-verifier-receipt.ts", "tests/fixtures/verifier-image/Dockerfile",
  "scripts/jarvis-github-verifier-receipt.mjs", "scripts/jarvis-verifier-request-transfer.mjs", "src/orchestrator/resident-verifier-request.ts",
  "src/orchestrator/resident-runtime-files.ts", "package.json", "pnpm-lock.yaml"];
const gitBlob = bytes => createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
function zip(files) {
  const entries = [], central = []; let offset = 0;
  for (const [name, bytes] of files) {
    const encoded = Buffer.from(name), local = Buffer.alloc(30), header = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50); local.writeUInt16LE(20, 4); local.writeUInt32LE(crc32(bytes), 14);
    local.writeUInt32LE(bytes.length, 18); local.writeUInt32LE(bytes.length, 22); local.writeUInt16LE(encoded.length, 26);
    header.writeUInt32LE(0x02014b50); header.writeUInt16LE(20, 4); header.writeUInt16LE(20, 6); header.writeUInt32LE(crc32(bytes), 16);
    header.writeUInt32LE(bytes.length, 20); header.writeUInt32LE(bytes.length, 24); header.writeUInt16LE(encoded.length, 28); header.writeUInt32LE(offset, 42);
    entries.push(local, encoded, bytes); central.push(header, encoded); offset += local.length + encoded.length + bytes.length;
  }
  const directory = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(files.size, 8); end.writeUInt16LE(files.size, 10);
  end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...entries, directory, end]);
}
function githubFixture({ runner = runnerBytes, passed = false } = {}) {
  const base = "1".repeat(40), published = "2".repeat(40), baseTree = "3".repeat(40), candidateTree = "4".repeat(40);
  const at = Date.now(), iso = delta => new Date(at + delta).toISOString();
  const original = Buffer.from("export const value = 1;\n"), changed = Buffer.from("export const value = 2;\n");
  const probe = Buffer.from("// owner-frozen normal profile probe, fixture only\n");
  const before = new Map(protectedPaths.map(path => [path, Buffer.from(`reviewed:${path}\n`)])); before.set("scripts/jarvis-independent-check-runner.mjs", runner); before.set("src/value.ts", original);
  const after = new Map(before); after.set("src/value.ts", changed); after.set("tests/frozen-probe.test.mjs", probe);
  const edits = [{ path: "src/value.ts", beforeSha256: hash(original), afterSha256: hash(changed) }];
  const manifest = [["src/value.ts", hash(original), hash(changed)], ["tests/frozen-probe.test.mjs", null, hash(probe)]];
  const sourceRevision = hash(`candidate\0${base}\0${hash(`tracked-edits-v2\0${JSON.stringify(manifest)}`)}`);
  const packet = { version: 2, kind: "tracked-repair-verifier-request", executionContractDigest: "5".repeat(64), expiresAt: iso(3600000),
    request: { goalId: "actual-goal", jobId: "actual-job", changeSetId: "actual-change", builderId: "actual-model-builder", baseRevision: base,
      sourceRevision, artifactDigest: hash(changed), targetPath: "src/value.ts", allowedUntracked: ["tests/frozen-probe.test.mjs"],
      requiredChecks: [...checks], trackedEdits: { version: 2, files: edits } },
    files: [["src/value.ts", changed], ["tests/frozen-probe.test.mjs", probe]].map(([path, bytes]) => ({ path, sha256: hash(bytes), contentBase64: bytes.toString("base64") })) };
  const requestBytes = Buffer.from(JSON.stringify(packet) + "\n"), key = generateKeyPairSync("ed25519");
  const pins = { version: 1, repository: "haji84/AI-", requestSha256: hash(requestBytes), executionContractDigest: packet.executionContractDigest,
    request: globalThis.structuredClone(packet.request), notBefore: iso(-120000), expiresAt: iso(3600000), candidateCommit: published,
    verifierId: "mac-actual-verifier", publicKeyPem: key.publicKey.export({ type: "spki", format: "pem" }).toString(),
    workflowId: 100, runId: 200, runAttempt: 1, jobId: 300, artifactId: 400 };
  const raw = rawFixture(), ci = raw.input().request, id = "00000000-0000-4000-8000-000000000001";
  const receiptPath = "/home/runner/work/_temp/goriq-verifier-live-Ab123x/receipt.json";
  const ciFiles = { "docs/verifier-live-result.txt": hash("Full repository real-container CI candidate\n"),
    "tests/verifier-ci-boundary-probe.test.mjs": hash(live.boundaryProbe("/home/runner/work/_temp/goriq-verifier-live-Ab123x/ephemeral-ci-signer.pem", `GORIQ_REAL_BOUNDARY_PROBE_PASS:${id}`)) };
  const ciSource = hash(`candidate\0${published}\0${hash(`create-set-v1\0${JSON.stringify(Object.entries(ciFiles))}`)}`);
  Object.assign(ci, { goalId: `ci-goal-${id}`, jobId: `ci-job-${id}`, changeSetId: `ci-change-${id}`, baseRevision: published,
    sourceRevision: ciSource, artifactDigest: ciFiles["docs/verifier-live-result.txt"], allowedUntracked: Object.keys(ciFiles) });
  Object.assign(raw.payload, { goalId: ci.goalId, jobId: ci.jobId, changeSetId: ci.changeSetId, baseRevision: published,
    sourceRevision: ciSource, artifactDigest: ci.artifactDigest, issuedAt: iso(-80000), expiresAt: iso(600000) });
  if (passed) {
    raw.payload.checks[0].status = "passed";
    raw.change("lint", log => { log.exit = 0; });
  }
  for (const check of checks) {
    raw.payload.checks.find(item => item.check === check).recordedAt = iso(-30000);
    raw.change(check, log => { log.sourceRevision = ciSource; log.fileHashes = ciFiles;
      if (["unit", "integration"].includes(check)) log.stdout = `GORIQ_REAL_BOUNDARY_PROBE_PASS:${id}`; });
  }
  const image = raw.input().expectedImage, files = new Map(raw.logs.entries().map(([name, bytes]) => [`checks/${name}.json`, bytes]));
  const put = (name, data) => files.set(name, Buffer.from(JSON.stringify(data) + "\n"));
  files.set("public-key.pem", Buffer.from(raw.input().publicKeyPem)); files.set("receipt.json", raw.input().receiptBytes);
  put("runner-result.json", { verified: passed, checks: raw.payload.checks.map(({ check, status, outputDigest }) => ({ check, status, outputDigest })),
    receiptPath, artifactDigest: ci.artifactDigest, sourceRevision: ciSource });
  put("image.json", { image, buildProfile: "next-webpack-v1", buildContextHashes: Object.fromEntries([
    ["package.json", "package.json"], ["pnpm-lock.yaml", "pnpm-lock.yaml"], ["Dockerfile", "tests/fixtures/verifier-image/Dockerfile"],
    ["jarvis-verifier-offline-workspace.mjs", "scripts/jarvis-verifier-offline-workspace.mjs"]].map(([name, path]) => [name, hash(before.get(path))])) });
  put("environment.json", { evidenceClass: "HOSTED_CONTAINER_CI", physicalAcceptanceVerified: false, baseRevision: published,
    githubRunId: "200", node: "v24.19.0", limits: { timeoutMs: 180000, timeoutMsByCheck: approvedTimeouts,
      memoryBytes: 2147483648, pids: 128, tmpfsMiB: 1536, network: "none", uid: 65534 } });
  put("result.json", { status: passed ? "PASSED" : "FAILED", physicalAcceptanceVerified: false, baseRevision: published, image,
    ...(passed ? { receiptSha256: hash(files.get("receipt.json")) } : { error: "LIVE_CHECK_NOT_PASSED" }), fixtureCleanupConfirmed: true });
  const artifact = { id: 400, name: `independent-verifier-container-${published}`, expired: false, created_at: iso(-20000), expires_at: iso(86400000),
    workflow_run: { id: 200, head_sha: published } };
  const conclusion = passed ? "success" : "failure";
  const run = { id: 200, run_attempt: 1, workflow_id: 100, event: "workflow_dispatch", head_sha: published, path: ".github/workflows/ci.yml",
    status: "completed", conclusion, created_at: iso(-110000), updated_at: iso(-10000), repository: { full_name: "haji84/AI-" }, head_repository: { full_name: "haji84/AI-" } };
  const job = { id: 300, run_id: 200, run_attempt: 1, head_sha: published, name: "independent-verifier-container", status: "completed", conclusion,
    started_at: iso(-90000), completed_at: iso(-10000), labels: ["ubuntu-24.04"], runner_group_name: "GitHub Actions", runner_group_id: 0, steps: [
      { name: "Run actions/checkout@v4", status: "completed", conclusion: "success" }, { name: "Run actions/setup-node@v4", status: "completed", conclusion: "success" },
      { name: "Real restricted-container six-check verification", status: "completed", conclusion }, { name: "Retain hosted-container evidence", status: "completed", conclusion: "success" }] };
  const root = "/repos/haji84/AI-", responses = new Map([
    [`${root}/git/commits/${base}`, { sha: base, tree: { sha: baseTree } }], [`${root}/git/commits/${published}`, { sha: published, tree: { sha: candidateTree }, parents: [{ sha: base }] }],
    [`${root}/git/trees/${baseTree}?recursive=1`, { sha: baseTree, truncated: false, tree: [...before].map(([path, bytes]) => ({ path, mode: "100644", type: "blob", sha: gitBlob(bytes), size: bytes.length })) }],
    [`${root}/git/trees/${candidateTree}?recursive=1`, { sha: candidateTree, truncated: false, tree: [...after].map(([path, bytes]) => ({ path, mode: "100644", type: "blob", sha: gitBlob(bytes), size: bytes.length })) }],
    [`${root}/actions/workflows/100`, { id: 100, path: ".github/workflows/ci.yml", state: "active" }], [`${root}/actions/runs/200`, run],
    [`${root}/actions/runs/200/attempts/1`, run], [`${root}/actions/runs/200/attempts/1/jobs?per_page=100`, { total_count: 1, jobs: [job] }],
    [`${root}/actions/artifacts/400`, artifact], [`${root}/actions/runs/200/artifacts?per_page=100`, { total_count: 1, artifacts: [artifact] }],
  ]);
  for (const bytes of [...before.values(), ...after.values()]) responses.set(`${root}/git/blobs/${gitBlob(bytes)}`, { sha: gitBlob(bytes), size: bytes.length, encoding: "base64", content: bytes.toString("base64") });
  let signCalls = 0; const calls = [];
  const transport = async (path) => {
    calls.push(path); if (path === `${root}/actions/artifacts/400/zip`) return zip(files);
    assert.ok(responses.has(path), `unexpected API request ${path}`);
    const response = responses.get(path); return Buffer.isBuffer(response) ? Buffer.from(response) : Buffer.from(JSON.stringify(response));
  };
  const refresh = () => { const archive = zip(files); artifact.size_in_bytes = archive.length; artifact.digest = `sha256:${hash(archive)}`; };
  refresh();
  responses.set(`${root}/actions/jobs/300/logs`, Buffer.from([
    "2026-11-27T06:54:25.0000000Z ##[group]Run actions/upload-artifact@v4",
    `2026-11-27T06:54:25.0000000Z   name: ${artifact.name}`,
    "2026-11-27T06:54:25.0000000Z ##[endgroup]",
    `2026-11-27T06:54:26.0000000Z SHA256 digest of uploaded artifact zip is ${artifact.digest.slice(7)}`,
    `2026-11-27T06:54:27.0000000Z Artifact ${artifact.name}.zip successfully finalized. Artifact ID 400`,
    `2026-11-27T06:54:27.0000000Z Artifact ${artifact.name} has been successfully uploaded! Final size is ${artifact.size_in_bytes} bytes. Artifact ID is 400`,
    "2026-11-27T06:54:27.0000000Z Artifact download URL: https://github.com/haji84/AI-/actions/runs/200/artifacts/400",
    "2026-11-27T06:54:28.0000000Z ##[group]Run actions/upload-artifact@v4",
    "2026-11-27T06:54:28.0000000Z   name: independent-verifier-resource-observer-200-1",
    "2026-11-27T06:54:28.0000000Z ##[endgroup]",
    `2026-11-27T06:54:29.0000000Z SHA256 digest of uploaded artifact zip is ${"9".repeat(64)}`,
  ].join("\r\n") + "\r\n"));
  return { pins, packet, requestBytes, files, responses, refresh, calls, transport, job, run, artifact, before, after,
    signerTransport: { publicKeyPem: pins.publicKeyPem, sign: bytes => { signCalls++; return sign(null, bytes, key.privateKey).toString("base64"); } },
    signCalls: () => signCalls };
}

async function adapter() {
  try { return await import("../scripts/jarvis-github-verifier-receipt.mjs"); }
  catch (error) { assert.fail(`production GitHub verifier adapter unavailable: ${error.code}`); }
}

function inspectionInput(api, f) {
  const pins = { ...f.pins };
  delete pins.verifierId;
  delete pins.publicKeyPem;
  return { requestBytes: f.requestBytes, pins, provider: api.createGitHubVerifierProvider({ transport: f.transport }) };
}

test("keyless inspection reports authenticated PR provenance and all six raw outcomes without issuing a receipt", async () => {
  const api = await adapter(), f = pullRequestFixture();
  const report = await api.inspectGitHubVerifierEvidence(inspectionInput(api, f));
  assert.equal(report.kind, "github-verifier-evidence-inspection");
  assert.equal(report.requestSha256, hash(f.requestBytes));
  assert.equal(report.executionContractDigest, f.packet.executionContractDigest);
  assert.equal(report.sourceRevision, f.packet.request.sourceRevision);
  assert.equal(report.artifactDigest, f.packet.request.artifactDigest);
  assert.equal(report.github.commit, f.pins.candidateCommit);
  assert.equal(report.github.pullRequestMerge.commit, f.synthetic);
  assert.equal(report.github.artifactId, f.pins.artifactId);
  assert.equal(report.github.artifactZipSha256, hash(zip(f.files)));
  assert.equal(report.github.jobLogSha256, hash(f.responses.get("/repos/haji84/AI-/actions/jobs/300/logs")));
  const ci = JSON.parse(f.files.get("receipt.json")).payload;
  assert.equal(report.ci.goalId, ci.goalId);
  assert.notEqual(report.ci.sourceRevision, report.sourceRevision);
  assert.equal(report.ci.receiptSha256, hash(f.files.get("receipt.json")));
  assert.deepEqual(report.checks, ci.checks);
  assert.equal(report.checks[0].status, "failed");
  for (const [name, bytes] of f.files) assert.equal(report.rawEvidenceSha256[name], hash(bytes));
  assert.equal(report.retainedEvidenceSha256["github-artifact.zip"], report.github.artifactZipSha256);
  assert.equal(report.physicalAcceptanceVerified, false);
  for (const key of ["receipt", "envelopes", "rawEvidence", "payload", "signatureBase64"]) assert.equal(key in report, false);
  assert.equal(f.signCalls(), 0);
});

test("six passing CI records still leave inspection unsigned and unusable for receipt replay", async () => {
  const api = await adapter(), f = githubFixture({ passed: true }), input = inspectionInput(api, f);
  const report = await api.inspectGitHubVerifierEvidence(input);
  assert.deepEqual(report.checks.map(item => item.status), checks.map(() => "passed"));
  assert.equal(report.physicalAcceptanceVerified, false);
  assert.equal(report.receipt, undefined);
  assert.equal(report.envelopes, undefined);
  assert.equal(report.signatureBase64, undefined);
  await assert.rejects(() => api.issueGitHubVerifierReceipt({ ...input, pins: f.pins, signerTransport: f.signerTransport, existing: report }), /DATA_BOUND/);
  assert.equal(f.signCalls(), 0);
});

test("inspection checks request bytes, the published candidate, upload binding, ZIP and raw signature", async () => {
  const api = await adapter();
  for (const [mutate, error] of [
    [f => { f.requestBytes[0] ^= 1; }, /REQUEST_PIN_MISMATCH/],
    [f => {
      const tree = f.responses.get(`/repos/haji84/AI-/git/trees/${"4".repeat(40)}?recursive=1`);
      tree.tree.find(entry => entry.path === "src/value.ts").sha = gitBlob(f.after.get("tests/frozen-probe.test.mjs"));
    }, /PUBLISHED_BYTES_MISMATCH/],
    [f => { f.responses.set("/repos/haji84/AI-/actions/jobs/300/logs", Buffer.from("missing upload")); }, /UPLOAD/],
    [f => { f.files.get("checks/unit.json")[0] ^= 1; }, /ARCHIVE_DIGEST_MISMATCH/],
    [f => {
      const path = "/repos/haji84/AI-/actions/jobs/300/logs", digest = f.artifact.digest.slice(7);
      const receipt = JSON.parse(f.files.get("receipt.json"));
      receipt.signatureBase64 = Buffer.alloc(64).toString("base64");
      f.files.set("receipt.json", Buffer.from(JSON.stringify(receipt) + "\n"));
      f.refresh();
      f.responses.set(path, Buffer.from(f.responses.get(path).toString().replace(digest, f.artifact.digest.slice(7))));
    }, /SIGNATURE/],
  ]) {
    const f = githubFixture(); mutate(f);
    await assert.rejects(() => api.inspectGitHubVerifierEvidence(inspectionInput(api, f)), error);
    assert.equal(f.signCalls(), 0);
  }
});

test("inspection and receipt issuance reject each other's pins and inspection refuses signer options", async () => {
  const api = await adapter(), f = githubFixture(), input = inspectionInput(api, f);
  await assert.rejects(() => api.inspectGitHubVerifierEvidence({ ...input, pins: f.pins }), /HOST_PINS_INVALID/);
  await assert.rejects(() => api.inspectGitHubVerifierEvidence({ ...input, signerTransport: f.signerTransport }), /INSPECTION/);
  await assert.rejects(() => api.issueGitHubVerifierReceipt({ ...input, signerTransport: f.signerTransport }), /HOST_PINS_INVALID/);
  assert.equal(f.calls.length, 0);
  assert.equal(f.signCalls(), 0);
});

test("authenticated raw GitHub evidence maps distinct CI identity to a NEW actual Goal-bound signed FAIL receipt", async () => {
  const api = await adapter(), f = githubFixture();
  const result = await api.issueGitHubVerifierReceipt({ requestBytes: f.requestBytes, pins: f.pins,
    provider: api.createGitHubVerifierProvider({ transport: f.transport }), signerTransport: f.signerTransport });
  assert.equal(result.receipt.payload.goalId, "actual-goal");
  assert.equal(result.receipt.payload.sourceRevision, f.pins.request.sourceRevision);
  assert.deepEqual(result.receipt.payload.checks.map(check => check.status), ["failed", "passed", "passed", "passed", "passed", "passed"]);
  assert.equal(f.signCalls(), 1);
  for (const check of result.receipt.payload.checks) {
    const bytes = result.envelopes.get(check.check); assert.equal(hash(bytes), check.outputDigest);
    const envelope = JSON.parse(bytes);
    assert.equal(envelope.requestSha256, f.pins.requestSha256);
    assert.equal(envelope.github.artifactId, 400);
    assert.notEqual(envelope.ci.sourceRevision, f.pins.request.sourceRevision);
    assert.equal(envelope.rawOutputSha256, hash(f.files.get(`checks/${check.check}.json`)));
    assert.equal(envelope.physicalAcceptanceVerified, false);
  }
  assert.ok(f.calls.includes("/repos/haji84/AI-/actions/artifacts/400/zip"));
});

test("unreviewed verifier runner bytes cannot authorize signing", async () => {
  const api = await adapter(), f = githubFixture({ runner: Buffer.from("unreviewed runner profile") });
  await assert.rejects(() => api.issueGitHubVerifierReceipt({ requestBytes: f.requestBytes, pins: f.pins,
    provider: api.createGitHubVerifierProvider({ transport: f.transport }), signerTransport: f.signerTransport }), /GITHUB_VERIFIER_TIMEOUT_POLICY_UNKNOWN/);
  assert.equal(f.signCalls(), 0);
});

test("request pins, immutable tree, workflow, run, artifact and raw-log mismatches never reach the signer", async () => {
  const api = await adapter();
  for (const mutate of [f => { f.pins.requestSha256 = "0".repeat(64); }, f => { f.pins.request.jobId = "other-job"; },
    f => { f.run.head_sha = "9".repeat(40); }, f => { f.run.run_attempt = 2; },
    f => { f.run.event = "pull_request"; }, f => { f.responses.get("/repos/haji84/AI-/actions/workflows/100").path = "other.yml"; },
    f => { f.job.steps[2].conclusion = "cancelled"; }, f => { f.job.runner_group_name = "candidate-runner"; },
    f => { f.responses.get(`/repos/haji84/AI-/git/trees/${"4".repeat(40)}?recursive=1`).tree.push({ path: "src/extra.ts", mode: "100644", type: "blob", sha: "e".repeat(40) }); },
    f => { f.responses.get(`/repos/haji84/AI-/git/trees/${"4".repeat(40)}?recursive=1`).truncated = true; },
    f => { f.artifact.digest = `sha256:${"0".repeat(64)}`; }, f => { f.files.set("checks/unit.json", Buffer.from("tampered\n")); f.refresh(); },
    f => { f.files.set("../escape.json", Buffer.from("unsafe")); f.refresh(); },
    f => { const image = JSON.parse(f.files.get("image.json")); image.buildContextHashes.Dockerfile = "0".repeat(64); f.files.set("image.json", Buffer.from(JSON.stringify(image))); f.refresh(); },
    f => { f.pins.expiresAt = new Date(Date.now() - 1).toISOString(); }]) {
    const f = githubFixture(); mutate(f);
    await assert.rejects(() => api.issueGitHubVerifierReceipt({ requestBytes: f.requestBytes, pins: f.pins,
      provider: api.createGitHubVerifierProvider({ transport: f.transport }), signerTransport: f.signerTransport }));
    assert.equal(f.signCalls(), 0, "refused provenance must never reach the actual signer");
  }
});

for (const group of ["nonzero", "missing"]) {
  test(`a ${group} runner group ID refuses signing despite the hosted display name and label`, async () => {
    const api = await adapter(), f = githubFixture();
    if (group === "nonzero") f.job.runner_group_id = 987;
    else delete f.job.runner_group_id;
    await assert.rejects(() => api.issueGitHubVerifierReceipt({ requestBytes: f.requestBytes, pins: f.pins,
      provider: api.createGitHubVerifierProvider({ transport: f.transport }), signerTransport: f.signerTransport }), /GITHUB_VERIFIER_JOB_MISMATCH/);
    assert.equal(f.signCalls(), 0, "unproved hosted runner must never reach the owner signer");
  });
}

test("caller green JSON cannot replace the code-owned authenticated provider", async () => {
  const api = await adapter(), f = githubFixture();
  await assert.rejects(() => api.issueGitHubVerifierReceipt({ requestBytes: f.requestBytes, pins: f.pins,
    provider: { green: true, checks }, signerTransport: f.signerTransport }), /GITHUB_VERIFIER_PROVIDER/);
  assert.equal(f.signCalls(), 0);
});

test("immutable output bundle replays the same audited receipt without signing again and refuses envelope substitution", async t => {
  const api = await adapter(), f = githubFixture(), root = mkdtempSync(join(tmpdir(), "github-verifier-bundle-")), output = join(root, "accepted");
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const input = { requestBytes: f.requestBytes, pins: f.pins, provider: api.createGitHubVerifierProvider({ transport: f.transport }), signerTransport: f.signerTransport };
  const first = await api.issueGitHubVerifierReceipt(input);
  assert.doesNotThrow(() => api.persistGitHubVerifierReceipt(first, output));
  const receiptPath = join(output, "receipt.json"), before = readFileSync(receiptPath);
  const existing = api.readExistingGitHubVerifierReceipt(output);
  const replay = await api.issueGitHubVerifierReceipt({ ...input, existing });
  assert.equal(replay.reused, true); assert.equal(f.signCalls(), 1);
  api.persistGitHubVerifierReceipt(replay, output); assert.ok(readFileSync(receiptPath).equals(before));
  existing.envelopes.set("lint", Buffer.from("substituted envelope"));
  await assert.rejects(() => api.issueGitHubVerifierReceipt({ ...input, existing }), /REPLAY_MISMATCH/);
  assert.equal(f.signCalls(), 1);
  writeFileSync(join(output, "receipt.json.logs", "lint.json"), "corrupted");
  assert.throws(() => api.persistGitHubVerifierReceipt(first, output), /OUTPUT_MISMATCH/);
  assert.ok(readFileSync(receiptPath).equals(before));
});

test("CI fixture key cannot become the actual Goal verifier key even with host pins", async () => {
  const api = await adapter(), f = githubFixture();
  f.pins.publicKeyPem = f.files.get("public-key.pem").toString("utf8");
  const transport = { publicKeyPem: f.pins.publicKeyPem, sign: () => { throw Error("fixture signer must never be called"); } };
  await assert.rejects(() => api.issueGitHubVerifierReceipt({ requestBytes: f.requestBytes, pins: f.pins,
    provider: api.createGitHubVerifierProvider({ transport: f.transport }), signerTransport: transport }), /PRINCIPAL/);
});

test("operator CLI is inert without explicit operator execution before any auth or signing", () => {
  const result = spawnSync(process.execPath, ["scripts/jarvis-github-verifier-receipt.mjs"], { encoding: "utf8", timeout: 5000,
    env: { ...process.env, GH_TOKEN: "", GITHUB_TOKEN: "", GORIQ_VERIFIER_OPERATOR_ISOLATED: "" } });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /GITHUB_VERIFIER_EXPLICIT_OPERATOR_REQUIRED/);
});

test("a static operator configuration alone cannot reach an operational signer",()=>{
  const result=spawnSync(process.execPath,["scripts/jarvis-github-verifier-receipt.mjs","--execute-operator",join(tmpdir(),"absent")],
    {encoding:"utf8",env:{GORIQ_VERIFIER_OPERATOR_ISOLATED:"1",SystemRoot:process.env.SystemRoot}});
  assert.equal(result.status,1);assert.match(result.stderr,/GITHUB_VERIFIER_CURRENT_GUARD_REQUIRED/);
});

test("authenticated artifact size and a run attempt changed during audit cannot authorize signing", async () => {
  const api = await adapter();
  for (const variant of ["size", "changed-run"]) {
    const f = githubFixture(); let runReads = 0;
    if (variant === "size") f.artifact.size_in_bytes++;
    const transport = path => {
      if (variant === "changed-run" && path === "/repos/haji84/AI-/actions/runs/200" && ++runReads > 1) {
        return Buffer.from(JSON.stringify({ ...f.run, run_attempt: 2 }));
      }
      return f.transport(path);
    };
    await assert.rejects(() => api.issueGitHubVerifierReceipt({ requestBytes: f.requestBytes, pins: f.pins,
      provider: api.createGitHubVerifierProvider({ transport }), signerTransport: f.signerTransport }));
    assert.equal(f.signCalls(), 0);
  }
});

test("archive decoder refuses encrypted entries, links, duplicate names, CRC corruption and oversized declarations", async () => {
  const api = await adapter(), f = githubFixture();
  for (const mutate of [bytes => { bytes.writeUInt16LE(1, 6); }, bytes => {
    const central = bytes.readUInt32LE(bytes.length - 6); bytes.writeUInt32LE(0xa1ff0000, central + 38);
  }, bytes => { const central = bytes.readUInt32LE(bytes.length - 6); bytes.writeUInt32LE(100 * 1024 * 1024, central + 24); },
    bytes => { bytes[30 + bytes.readUInt16LE(26)] ^= 1; }]) {
    const bytes = zip(f.files); mutate(bytes); assert.throws(() => api.readGitHubVerifierArchive(bytes), /GITHUB_VERIFIER_ARCHIVE/);
  }
  const bytes = zip(f.files), central = bytes.readUInt32LE(bytes.length - 6);
  // A name mismatch between the local and central directory is also refused.
  bytes[central + 46] ^= 1;
  assert.throws(() => api.readGitHubVerifierArchive(bytes), /GITHUB_VERIFIER_ARCHIVE/);
  const duplicate = { size: f.files.size + 1, *[Symbol.iterator]() { yield* f.files; yield ["receipt.json", f.files.get("receipt.json")]; } };
  assert.throws(() => api.readGitHubVerifierArchive(zip(duplicate)), /GITHUB_VERIFIER_ARCHIVE_PATH/);
});

test("only the pinned independent job's single matching upload group can link the actual artifact", async () => {
  const api = await adapter(), path = "/repos/haji84/AI-/actions/jobs/300/logs";
  for (const mutate of [text => text.replace("Artifact ID 400", "Artifact ID 401"),
    text => text.replace("/runs/200/artifacts/400", "/runs/999/artifacts/400"),
    text => text.replace("  name: independent-verifier-container-", "  name: unrelated-artifact-"),
    text => {
      const lines = text.split("\r\n"), digest = lines.splice(3, 1)[0]; lines.push(digest); return lines.join("\r\n");
    }, text => text + text]) {
    const f = githubFixture(); f.responses.set(path, Buffer.from(mutate(f.responses.get(path).toString())));
    await assert.rejects(() => api.issueGitHubVerifierReceipt({ requestBytes: f.requestBytes, pins: f.pins,
      provider: api.createGitHubVerifierProvider({ transport: f.transport }), signerTransport: f.signerTransport }), /UPLOAD/);
    assert.equal(f.signCalls(), 0);
    assert.equal(f.calls.some(path => path.endsWith("/attempts/1/logs")), false);
  }
});

test("a failed direct log read uses the authenticated archive for the pinned attempt", async () => {
  const api = await adapter(), f = githubFixture();
  const jobPath = "/repos/haji84/AI-/actions/jobs/300/logs";
  const attemptPath = "/repos/haji84/AI-/actions/runs/200/attempts/1/logs";
  const log = Buffer.concat([Buffer.from("\x1b[32mverifier complete\x1b[0m\r\n"), f.responses.get(jobPath)]);
  f.responses.set(attemptPath, zip(new Map([
    ["3_independent-verifier-container.txt", log],
    ["independent-verifier-container/1_Set up job.txt", Buffer.from("step log")],
    ["4_unrelated-job.txt", f.responses.get(jobPath)],
  ])));
  const transport = path => {
    if (path === jobPath) throw Error("GITHUB_VERIFIER_JOB_LOG_TERMINAL_ESCAPE");
    return f.transport(path);
  };
  const result = await api.issueGitHubVerifierReceipt({ requestBytes: f.requestBytes, pins: f.pins,
    provider: api.createGitHubVerifierProvider({ transport }), signerTransport: f.signerTransport });
  assert.deepEqual(f.calls.filter(path => path.endsWith("/logs")), [attemptPath]);
  assert.equal(JSON.parse(result.envelopes.get("lint")).github.jobLogSha256, hash(log));
  assert.equal(f.signCalls(), 1);
});

test("a missing, ambiguous, damaged or mismatched archived verifier log cannot reach the signer", async () => {
  const api = await adapter();
  const jobPath = "/repos/haji84/AI-/actions/jobs/300/logs";
  const attemptPath = "/repos/haji84/AI-/actions/runs/200/attempts/1/logs";
  const member = "3_independent-verifier-container.txt";
  const cases = [
    [log => zip(new Map([["4_unrelated-job.txt", log]])), /JOB_LOG_ARCHIVE_MATCH/],
    [log => zip(new Map([[member, log], ["4_independent-verifier-container.txt", log]])), /JOB_LOG_ARCHIVE_MATCH/],
    [log => {
      const bytes = zip(new Map([[member, log]]));
      bytes[30 + bytes.readUInt16LE(26)] ^= 1;
      return bytes;
    }, /ARCHIVE_CRC_INVALID/],
    [log => zip(new Map([[member, Buffer.from(log.toString().replace("Artifact ID 400", "Artifact ID 401"))]])), /UPLOAD/],
  ];
  for (const [makeArchive, expected] of cases) {
    const f = githubFixture();
    f.responses.set(attemptPath, makeArchive(f.responses.get(jobPath)));
    const transport = path => {
      if (path === jobPath) throw Error("GITHUB_VERIFIER_JOB_LOG_TERMINAL_ESCAPE");
      return f.transport(path);
    };
    await assert.rejects(() => api.issueGitHubVerifierReceipt({ requestBytes: f.requestBytes, pins: f.pins,
      provider: api.createGitHubVerifierProvider({ transport }), signerTransport: f.signerTransport }), expected);
    assert.equal(f.signCalls(), 0);
  }
});

test("ordinary read failures and oversized direct job logs do not fetch the attempt archive", async () => {
  const api = await adapter();
  const jobPath = "/repos/haji84/AI-/actions/jobs/300/logs";
  for (const [directRead, expected] of [
    [() => { throw Error("GITHUB_VERIFIER_AUTHENTICATED_READ_FAILED"); }, /AUTHENTICATED_READ_FAILED/],
    [maxBytes => Buffer.alloc(maxBytes + 1), /DATA_BOUND/],
  ]) {
    const f = githubFixture();
    const transport = (path, { maxBytes }) => path === jobPath ? directRead(maxBytes) : f.transport(path);
    await assert.rejects(() => api.issueGitHubVerifierReceipt({ requestBytes: f.requestBytes, pins: f.pins,
      provider: api.createGitHubVerifierProvider({ transport }), signerTransport: f.signerTransport }), expected);
    assert.equal(f.calls.some(path => path.endsWith("/attempts/1/logs")), false);
    assert.equal(f.signCalls(), 0);
  }
});

function pullRequestFixture() {
  const f = githubFixture(), synthetic = "6".repeat(40), oldName = f.artifact.name;
  f.run.event = "pull_request";
  f.artifact.name = `independent-verifier-container-${synthetic}`;
  const logPath = "/repos/haji84/AI-/actions/jobs/300/logs";
  f.responses.set(logPath, Buffer.from(f.responses.get(logPath).toString().replaceAll(oldName, f.artifact.name)));
  const merge = { sha: synthetic, parents: [{ sha: f.packet.request.baseRevision }, { sha: f.pins.candidateCommit }], tree: { sha: "4".repeat(40) } };
  f.responses.set(`/repos/haji84/AI-/git/commits/${synthetic}`, merge);
  return { ...f, synthetic, merge };
}

test("existing PR CI reuses its exact candidate HEAD through an authenticated equal-tree synthetic merge mapping", async () => {
  const api = await adapter(), f = pullRequestFixture();
  const result = await api.issueGitHubVerifierReceipt({ requestBytes: f.requestBytes, pins: f.pins,
    provider: api.createGitHubVerifierProvider({ transport: f.transport }), signerTransport: f.signerTransport });
  assert.equal(f.signCalls(), 1);
  assert.ok(f.calls.includes(`/repos/haji84/AI-/git/commits/${f.synthetic}`));
  assert.equal(result.receipt.payload.baseRevision, f.packet.request.baseRevision);
  assert.equal(result.receipt.payload.sourceRevision, f.packet.request.sourceRevision);
  const envelope = JSON.parse(result.envelopes.get("lint"));
  assert.equal(envelope.github.commit, f.pins.candidateCommit);
  assert.deepEqual(envelope.github.pullRequestMerge, { commit: f.synthetic, parents: [f.packet.request.baseRevision, f.pins.candidateCommit], tree: "4".repeat(40) });
  assert.notEqual(envelope.ci.sourceRevision, f.packet.request.sourceRevision);
  assert.equal(envelope.github.artifactName, `independent-verifier-container-${f.synthetic}`);
});

test("PR synthetic merge mismatches, event disagreement and candidate drift refuse the signer", async () => {
  const api = await adapter();
  for (const mutate of [f => { f.merge.parents.reverse(); }, f => { f.merge.parents[0].sha = "9".repeat(40); },
    f => { f.merge.parents[1].sha = "9".repeat(40); }, f => { f.merge.parents.push({ sha: "9".repeat(40) }); },
    f => { f.merge.tree.sha = "9".repeat(40); }, f => { f.merge.sha = "9".repeat(40); },
    f => { f.responses.delete(`/repos/haji84/AI-/git/commits/${f.synthetic}`); },
    f => { f.responses.set("/repos/haji84/AI-/actions/runs/200", { ...f.run, event: "workflow_dispatch" }); },
    f => { f.run.head_sha = "9".repeat(40); }]) {
    const f = pullRequestFixture(); mutate(f);
    await assert.rejects(() => api.issueGitHubVerifierReceipt({ requestBytes: f.requestBytes, pins: f.pins,
      provider: api.createGitHubVerifierProvider({ transport: f.transport }), signerTransport: f.signerTransport }));
    assert.equal(f.signCalls(), 0);
  }
});

test("atomic bundle retains exact authenticated archive and job log and rejects corrupted persisted raw evidence", async t => {
  const api = await adapter(), f = githubFixture(), root = mkdtempSync(join(tmpdir(), "github-verifier-raw-")), output = join(root, "accepted");
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const input = { requestBytes: f.requestBytes, pins: f.pins, provider: api.createGitHubVerifierProvider({ transport: f.transport }), signerTransport: f.signerTransport };
  const result = await api.issueGitHubVerifierReceipt(input), originalZip = zip(f.files), originalLog = f.responses.get("/repos/haji84/AI-/actions/jobs/300/logs");
  assert.ok(result.rawEvidence?.get("github-artifact.zip")?.equals(originalZip), "return original authenticated ZIP bytes without rebuilding");
  assert.ok(result.rawEvidence.get("github-upload-job.log").equals(originalLog));
  api.persistGitHubVerifierReceipt(result, output);
  for (const [name, bytes] of result.rawEvidence) {
    assert.ok(readFileSync(join(output, name)).equals(bytes));
    assert.equal(JSON.parse(result.envelopes.get("lint")).retainedEvidenceSha256[name], hash(bytes));
    if (process.platform !== "win32") assert.equal(statSync(join(output, name)).mode & 0o777, 0o600);
  }
  assert.ok(readFileSync(join(output, "github-artifact.zip")).equals(originalZip));
  assert.ok(readFileSync(join(output, "github-upload-job.log")).equals(originalLog));
  const existing = api.readExistingGitHubVerifierReceipt(output);
  existing.rawEvidence.get("github-artifact.zip")[0] ^= 1;
  await assert.rejects(() => api.issueGitHubVerifierReceipt({ ...input, existing }), /REPLAY_MISMATCH/);
  assert.equal(f.signCalls(), 1);
  writeFileSync(join(output, "github-upload-job.log"), "corrupted retained job log");
  assert.throws(() => api.persistGitHubVerifierReceipt(result, output), /OUTPUT_MISMATCH/);
  assert.equal(f.signCalls(), 1);
});

async function bundleFixture(t, options) {
  const api = await adapter(), f = githubFixture(options), root = mkdtempSync(join(tmpdir(), "github-transfer-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const outputDirectory = join(root, "operator");
  const scope = { requestBytes: f.requestBytes, publicKeyPem: f.pins.publicKeyPem, verifierId: f.pins.verifierId, workspaces: [process.cwd()] };
  const result = await api.issueGitHubVerifierReceipt({ requestBytes: f.requestBytes, pins: f.pins,
    provider: api.createGitHubVerifierProvider({ transport: f.transport }), signerTransport: f.signerTransport });
  assert.equal(api.persistGitHubVerifierReceipt(result, outputDirectory), undefined);
  const bytes = api.exportGitHubVerifierBundle({ ...scope, outputDirectory });
  return { api, f, root, outputDirectory, scope, bytes, result };
}

test("signed PASS and FAIL bundles round trip byte-for-byte and immutable replay never signs", async t => {
  for (const passed of [true, false]) {
    const { api, f, root, outputDirectory, scope, bytes } = await bundleFixture(t, { passed });
    const receiver = join(root, "received");
    assert.ok(Buffer.isBuffer(bytes) && bytes.length <= api.GITHUB_VERIFIER_BUNDLE_MAX_BYTES);
    assert.equal(bytes.includes(scope.publicKeyPem), false);
    let calls = 0;
    const input = { ...scope, outputDirectory: receiver, bytes, assertCurrent: async () => { calls++; } };
    await api.importGitHubVerifierBundle(input);
    const original = api.readExistingGitHubVerifierReceipt(outputDirectory);
    assert.deepEqual(api.readExistingGitHubVerifierReceipt(receiver), original);
    assert.equal(JSON.parse(original.receiptBytes).payload.checks[0].status, passed ? "passed" : "failed");
    assert.ok(api.exportGitHubVerifierBundle(input).equals(bytes));
    const receipt = join(receiver, "receipt.json"), before = statSync(receipt);
    await api.importGitHubVerifierBundle(input);
    assert.equal(statSync(receipt).ino, before.ino);
    assert.equal(calls, 4);
    writeFileSync(join(receiver, "github-upload-job.log"), "do not replace");
    await assert.rejects(() => api.importGitHubVerifierBundle(input), /OUTPUT_MISMATCH/);
    assert.equal(readFileSync(join(receiver, "github-upload-job.log"), "utf8"), "do not replace");
    assert.equal(f.signCalls(), 1);
  }
});

test("both ends reject another request, contract, identity, signer, stale receipt and unsafe destination", async t => {
  const { api, f, root, outputDirectory, scope, bytes, result } = await bundleFixture(t);
  const receiver = join(root, "received"), changed = change => {
    const packet = globalThis.structuredClone(f.packet); change(packet);
    return { requestBytes: Buffer.from(JSON.stringify(packet) + "\n") };
  };
  const reject = async overrides => {
    assert.throws(() => api.exportGitHubVerifierBundle({ ...scope, outputDirectory, ...overrides }));
    await assert.rejects(() => api.importGitHubVerifierBundle({ ...scope, bytes, outputDirectory: receiver,
      assertCurrent: async () => {}, ...overrides }));
    assert.equal(existsSync(receiver), false);
  };
  for (const overrides of [{ verifierId: "another-verifier" }, { publicKeyPem: f.files.get("public-key.pem").toString() },
    { requestBytes: Buffer.concat([scope.requestBytes, Buffer.from("\n")]) }, { workspaces: [root] },
    changed(p => { p.request.jobId = "another-job"; }), changed(p => { p.executionContractDigest = "6".repeat(64); }),
    changed(p => { p.request.requiredChecks.push("visual"); }), changed(p => { p.expiresAt = new Date(0).toISOString(); })]) {
    await reject(overrides);
  }
  // Recompute the candidate revision for a UI path while hiding its visual
  // requirement in the declared six checks. Derive the plan from actual files.
  const ui = changed(p => {
    p.files[0].path = p.request.targetPath = p.request.trackedEdits.files[0].path = "src/ui/value.ts";
    const manifest = p.files.map((file, i) => [file.path, p.request.trackedEdits.files[i]?.beforeSha256 ?? null, file.sha256]);
    const patch = hash("tracked-edits-v2\0" + JSON.stringify(manifest));
    p.request.sourceRevision = hash("candidate\0" + p.request.baseRevision + "\0" + patch);
  });
  assert.throws(() => api.exportGitHubVerifierBundle({ ...scope, outputDirectory, ...ui }), /UNSUPPORTED_CHECKS/);
  await assert.rejects(() => api.importGitHubVerifierBundle({ ...scope, bytes, outputDirectory: receiver,
    assertCurrent: async () => {}, ...ui }), /UNSUPPORTED_CHECKS/);
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse(result.receipt.payload.expiresAt) });
  await reject({});
});

test("fixed bundle refuses extra, truncated, repeated, oversized and corrupted data, including every retained file", async t => {
  const { api, root, scope, outputDirectory, bytes, result } = await bundleFixture(t);
  const receiver = join(root, "received"), reject = async bad => {
    await assert.rejects(() => api.importGitHubVerifierBundle({ ...scope, outputDirectory: receiver, bytes: bad, assertCurrent: async () => {} }));
    assert.equal(existsSync(receiver), false);
  };
  const oversized = Buffer.from(bytes);
  oversized.writeUInt32BE(0xffffffff, oversized.indexOf(Buffer.from(JSON.stringify(result.receipt))) - 4);
  for (const bad of [Buffer.alloc(0), bytes.subarray(1), bytes.subarray(0, -1), Buffer.concat([bytes, Buffer.from("!")]),
    Buffer.concat([bytes, bytes]), oversized]) await reject(bad);
  for (const [name, content] of [["receipt.json", readFileSync(join(outputDirectory, "receipt.json"))],
    ...[...result.envelopes].map(([check, raw]) => [join("receipt.json.logs", check + ".json"), raw]), ...result.rawEvidence]) {
    const start = bytes.indexOf(content), altered = Buffer.from(bytes);
    assert.ok(start > 0);
    altered[start + Math.floor(content.length / 2)] ^= 1;
    await reject(altered);
    writeFileSync(join(outputDirectory, name), altered.subarray(start, start + content.length));
    assert.throws(() => api.exportGitHubVerifierBundle({ ...scope, outputDirectory }));
    writeFileSync(join(outputDirectory, name), content);
  }
  writeFileSync(join(outputDirectory, "extra.pem"), "never send");
  assert.throws(() => api.exportGitHubVerifierBundle({ ...scope, outputDirectory }));
});

test("even a signed envelope with another execution contract or unrelated retained digest cannot leave the operator", async t => {
  const { api, f, outputDirectory, scope, result } = await bundleFixture(t);
  for (const mutate of [log => { log.executionContractDigest = "8".repeat(64); },
    log => { log.retainedEvidenceSha256["github-upload-job.log"] = "0".repeat(64); },
    log => { log.requestBinding.jobId = "other"; }, log => { log.physicalAcceptanceVerified = true; }]) {
    const log = JSON.parse(result.envelopes.get("security")); mutate(log);
    const raw = Buffer.from(JSON.stringify(log) + "\n"), payload = globalThis.structuredClone(result.receipt.payload);
    payload.checks.find(c => c.check === "security").outputDigest = hash(raw);
    const signatureBase64 = f.signerTransport.sign(Buffer.from(canonicalLocalVerifierPayload(payload)));
    writeFileSync(join(outputDirectory, "receipt.json.logs", "security.json"), raw);
    writeFileSync(join(outputDirectory, "receipt.json"), JSON.stringify({ payload, signatureBase64 }) + "\n");
    assert.throws(() => api.exportGitHubVerifierBundle({ ...scope, outputDirectory }));
  }
});

test("operator and import require a fresh async guard, including after staging and on replay", async t => {
  const { api, root, scope, bytes, result } = await bundleFixture(t);
  const receiver = join(root, "received"), input = { ...scope, outputDirectory: receiver, bytes };
  for (const guard of [undefined, { current: true }, () => true, async () => false, async () => ({ current: false })]) {
    await assert.rejects(() => api.runGuardedGitHubOperator(join(root, "absent"), guard), /CURRENT/);
    await assert.rejects(() => api.importGitHubVerifierBundle({ ...input, assertCurrent: guard }), /CURRENT/);
  }
  const paused = async () => { throw Error("PAUSED"); };
  await assert.rejects(() => api.runGuardedGitHubOperator(join(root, "absent"), paused), /PAUSED/);
  await assert.rejects(() => api.importGitHubVerifierBundle({ ...input, assertCurrent: paused }), /PAUSED/);
  let calls = 0;
  const latePause = async () => {
    if (++calls === 2) {
      assert.ok(existsSync(receiver) || readdirSync(root).some(name => name.startsWith("received.pending-")));
      await paused();
    }
  };
  await assert.rejects(() => api.importGitHubVerifierBundle({ ...input, assertCurrent: latePause }), /PAUSED/);
  assert.deepEqual(readdirSync(root), ["operator"]);
  calls = 0;
  await assert.rejects(() => api.importGitHubVerifierBundle({ ...input, assertCurrent: async () => {
    if (++calls === 2) {
      const staging = readdirSync(root).find(name => name.startsWith("received.pending-"));
      writeFileSync(join(root, staging, "github-upload-job.log"), "tampered during guard");
    }
  } }), /OUTPUT_MISMATCH/);
  assert.deepEqual(readdirSync(root), ["operator"]);
  await api.importGitHubVerifierBundle({ ...input, assertCurrent: async () => {} });
  calls = 0;
  await assert.rejects(() => api.importGitHubVerifierBundle({ ...input, assertCurrent: latePause }), /PAUSED/);
  assert.ok(api.exportGitHubVerifierBundle(input).equals(bytes));
  calls = 0;
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  await assert.rejects(() => api.importGitHubVerifierBundle({ ...input, outputDirectory: join(root, "expired"),
    assertCurrent: async () => { if (++calls === 2) t.mock.timers.setTime(Date.parse(result.receipt.payload.expiresAt)); } }), /EXPIRED/);
  assert.deepEqual(readdirSync(root).sort(), ["operator", "received"]);
});

async function deviceExchangeFixture(t) {
  const {structuredClone}=globalThis;
  const { exchangeOnBuilder, exchangeOnOperator }=await import("../scripts/jarvis-verifier-device-exchange.mjs");
  const { transferName }=await import("../scripts/jarvis-verifier-taildrop.mjs");
  const { api,root,f,scope:pins,bytes,result }=await bundleFixture(t,{passed:true});
  const { packet }=f, r=packet.request;
  const outputDirectory=join(root,"received"), requestFile=join(root,"outgoing.json"), publicKeyFile=join(root,"public.pem");
  const inbox=join(root,"inbox");mkdirSync(inbox);
  writeFileSync(requestFile,pins.requestBytes);writeFileSync(publicKeyFile,pins.publicKeyPem);
  const scope={requestSha256:hash(pins.requestBytes),publicKeySha256:hash(pins.publicKeyPem),verifierId:pins.verifierId,
    executionContractDigest:packet.executionContractDigest,builderDevice:hash("test-builder"),operatorDevice:hash("test-operator"),attempt:1,
    taskScopeId:"test-only",goalId:r.goalId,jobId:r.jobId,changeSetId:r.changeSetId,expiresAt:packet.expiresAt};
  const snapshot={goalId:r.goalId,goal:{title:"Test only"},control:{status:"READY",blockers:[],active:[]},work:null,
    run:{goalId:r.goalId,phase:"RUNNING",blockers:[],nextAction:"verification_wait"}};
  const job={jobId:r.jobId,goalId:r.goalId,phase:"VERIFYING",blockers:[],attempts:[],baseRevision:r.baseRevision,
    approvalScope:{taskScopeId:scope.taskScopeId,maxRisk:"low",expiresAt:scope.expiresAt}};
  const change={status:"LOCAL",jobId:r.jobId,changeSetId:r.changeSetId,deviceId:r.builderId,baseRevision:r.baseRevision,
    candidateRevision:r.sourceRevision,artifactDigest:r.artifactDigest,changedPaths:packet.files.map(item=>item.path)};
  const authority={kind:"compass",assertFence:async()=>{},read:async()=>structuredClone(snapshot),
    persistence:{jobs:{get:async()=>structuredClone(job)},changeSets:{get:async()=>structuredClone(change)}}};
  const calls=[];
  const transport=(args,body)=>{
    if(args[0]==="status")return JSON.stringify({BackendState:"Running",Self:{ID:"test-builder",OS:"windows",UserID:7,Online:true},
      Peer:{test:{ID:"test-operator",UserID:7,OS:"macOS",Online:true,TailscaleIPs:["100.80.1.2"]}}});
    if(args.includes("--targets"))return "100.80.1.2\tfixture\n";
    calls.push({name:args[3],body});
  };
  const input={scope,authority,transport,assertApproved:async()=>{},inbox,requestFile,publicKeyFile,outputDirectory,
    workspaces:pins.workspaces,wait:false};
  return {exchangeOnBuilder,exchangeOnOperator,input,snapshot,change,job,bytes,calls,api,outputDirectory,
    incoming:join(inbox,transferName("reply",scope.requestSha256)),result,pins};
}

test("device exchange bridges an exact signed bundle to the existing wake across restart without a second send",async t=>{
  const {exchangeOnBuilder,input,calls,bytes,incoming,outputDirectory,api,pins}=await deviceExchangeFixture(t);
  const {GoalVerifierReceiptWake}=await import("../src/orchestrator/goal-verifier-receipt-wake.ts");
  const wake=new GoalVerifierReceiptWake(join(outputDirectory,"receipt.json"));
  assert.equal((await exchangeOnBuilder(input)).status,"AWAITING_SIGNED_BUNDLE");
  assert.equal(wake.pendingDigest(),null);
  assert.equal(calls.length,1);assert.deepEqual(calls[0].body,pins.requestBytes);
  const damaged=Buffer.from(bytes);damaged[damaged.length-1]^=1;writeFileSync(incoming,damaged);
  await assert.rejects(exchangeOnBuilder(input));assert.equal(existsSync(outputDirectory),false);
  writeFileSync(incoming,bytes);
  const delivered=await exchangeOnBuilder(input);assert.equal(delivered.delivery.reused,true);
  assert.equal(delivered.status,"DELIVERED_FOR_RESIDENT_CHECK");
  const digest=wake.pendingDigest();assert.equal(digest,hash(readFileSync(join(outputDirectory,"receipt.json"))));
  wake.markScheduled(digest);await exchangeOnBuilder(input);
  assert.equal(wake.pendingDigest(),null);assert.equal(calls.length,1);
  assert.deepEqual(api.exportGitHubVerifierBundle({...pins,outputDirectory}),bytes);
});

test("device exchange refuses stale work, missing current approval, consumed attempt and signer on local Builder",async t=>{
  const {exchangeOnBuilder,exchangeOnOperator,input,snapshot,job,change,calls,outputDirectory}=await deviceExchangeFixture(t);
  await assert.rejects(exchangeOnOperator(input),/SCOPE_MISMATCH/);
  await assert.rejects(exchangeOnBuilder({...input,assertApproved:undefined}),/SCOPE_MISMATCH/);
  await assert.rejects(exchangeOnBuilder({...input,assertApproved:async()=>false}),/SCOPE_MISMATCH/);
  await assert.rejects(exchangeOnBuilder({...input,assertApproved:async()=>{throw Error("BUDGET_STOP");}}),/BUDGET_STOP/);
  snapshot.control.status="PAUSED";await assert.rejects(exchangeOnBuilder(input),/paused/);
  snapshot.control.status="READY";snapshot.run.phase="HUMAN_GATE";await assert.rejects(exchangeOnBuilder(input),/human_gate/);
  snapshot.run.phase="RUNNING";job.attempts.push({});await assert.rejects(exchangeOnBuilder(input),/AUTHORITY_CHANGED/);
  job.attempts=[];change.status="REJECTED";await assert.rejects(exchangeOnBuilder(input),/AUTHORITY_CHANGED/);
  change.status="LOCAL";let count=0;
  await assert.rejects(exchangeOnBuilder({...input,assertApproved:async()=>{if(++count===3)snapshot.control.status="PAUSED";}}),/paused/);
  assert.equal(count,3);assert.equal(calls.length,0);assert.equal(existsSync(outputDirectory),false);
});

test("inbox is not a trusted request, evidence or pin directory",async t=>{
  const {exchangeOnBuilder,input,calls}=await deviceExchangeFixture(t);
  for (const name of ["requestFile","outputDirectory","publicKeyFile"]) {
    await assert.rejects(exchangeOnBuilder({...input,[name]:join(input.inbox,"untrusted")}),/INSIDE_CANDIDATE/);
  }
  assert.equal(calls.length,0);
});

test("device exchange cannot publish if approval is withdrawn while waiting",async t=>{
  const {exchangeOnBuilder,input,snapshot,bytes,calls,outputDirectory,incoming}=await deviceExchangeFixture(t);
  await exchangeOnBuilder(input);
  writeFileSync(incoming,bytes);
  await assert.rejects(exchangeOnBuilder({...input,assertApproved:async()=>{
    if(readdirSync(join(outputDirectory,"..")).some(p=>p.startsWith("received.pending-")))snapshot.control.status="PAUSED";
  }}),/paused/);
  assert.equal(existsSync(outputDirectory),false);assert.equal(calls.length,1);
});
