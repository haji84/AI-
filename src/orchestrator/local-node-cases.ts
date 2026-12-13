import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { localCandidateIdentity } from "./local-candidate-identity.ts";
import type { DevelopmentJob } from "./development-job.ts";
import { assertExternalRuntimePath, readBoundedRuntimeFile } from "./resident-runtime-files.ts";

const hash = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");

export interface NodeCases {
  sourcePath: string;
  testPath: string;
  content: string;
}

/** Host data only. The model gets one new source file and never supplies test code. */
export function parseNodeCases(raw: string, goalDigest: string, baseRevision: string, sourcePath: string): NodeCases {
  if (Buffer.byteLength(raw) > 16384) throw Error("NODE_CASES_TOO_LARGE");
  const data = JSON.parse(raw);
  if (!data || Object.keys(data).sort().join(",") !== "baseRevision,cases,exportName,goalDigest,sourcePath,testPath"
    || !/^[a-f0-9]{64}$/.test(goalDigest) || data.goalDigest !== goalDigest
    || !/^[a-f0-9]{40}$/.test(baseRevision) || data.baseRevision !== baseRevision
    || data.sourcePath !== sourcePath || !/^src\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:ts|mjs)$/.test(sourcePath)
    || typeof data.testPath !== "string" || !/^tests\/[a-zA-Z0-9_-]+\.test\.mjs$/.test(data.testPath)
    || typeof data.exportName !== "string" || !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(data.exportName)
    || !Array.isArray(data.cases) || !data.cases.length || data.cases.length > 64
    || data.cases.some((row: unknown) => !Array.isArray(row) || row.length !== 2
      || row.some(value => typeof value !== "string" || value.length > 512))
    || new Set(data.cases.map(([key]: string[]) => key)).size !== data.cases.length) {
    throw Error("NODE_CASES_SCOPE_INVALID");
  }

  const content = [
    'import assert from "node:assert/strict";',
    'import { existsSync } from "node:fs";',
    'import test from "node:test";',
    'import { URL } from "node:url";',
    '',
    'const source = new URL("../' + sourcePath + '", import.meta.url);',
    'const cases = ' + JSON.stringify(data.cases, null, 2) + ';',
    'test("' + data.exportName + ' matches the frozen examples", async () => {',
    '  assert.ok(existsSync(source), "TDD_RED_MISSING_SOURCE");',
    '  const subject = (await import(source.href))[' + JSON.stringify(data.exportName) + '];',
    '  for (const [input, expected] of cases) assert.equal(subject(input), expected);',
    '});',
    '',
  ].join("\n");
  return { sourcePath, testPath: data.testPath, content };
}

const readback = fileURLToPath(new URL("../../scripts/jarvis-local-artifact-readback.mjs", import.meta.url));
const env = { NODE_ENV: "test" as const, PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, SystemDrive: process.env.SystemDrive,
  TEMP: process.env.TEMP, TMP: process.env.TMP };

export function boundNodeCases(job: Pick<DevelopmentJob, "evidence" | "baseRevision">, contract?: NodeCases) {
  const proof = job.evidence.filter(item => item.issuer === "node-baseline-test" && item.kind === "development-tdd-red");
  if (!contract && !proof.length) return;
  if (!contract || proof.length !== 1 || !proof[0].verified) throw Error("NODE_CASES_RED_EVIDENCE_MISMATCH");
  // The first persisted tests used Node's global URL. Keep the exact RED bytes across that import change.
  const original = contract.content.replace('import { URL } from "node:url";\n', "");
  for (const content of [contract.content, original]) {
    const identity = localCandidateIdentity(job.baseRevision, contract.testPath, { [contract.testPath]: content });
    if (proof[0].sourceRevision === identity.candidateRevision) return { ...contract, content };
  }
  throw Error("NODE_CASES_RED_EVIDENCE_MISMATCH");
}

export function readNodeCandidate(workspace: string, baseRevision: string, contract: NodeCases, phase: "red" | "green") {
  const { sourcePath, testPath, content } = contract;
  const red = phase === "red";
  const result = spawnSync(process.execPath, [readback], {
    input: JSON.stringify({ workspace, baseRevision, targetPath: red ? testPath : sourcePath,
      allowedUntracked: red ? [testPath] : [testPath, sourcePath] }),
    env, encoding: "utf8", timeout: 15000, maxBuffer: 131072, windowsHide: true,
  });
  if (result.error || result.status !== 0) throw Error("NODE_CASES_READBACK_FAILED");
  const value = JSON.parse(result.stdout);
  if (!value.ok || value.attestation?.fileHashes?.[testPath] !== hash(content)
      || (red && existsSync(join(workspace, sourcePath)))) throw Error("NODE_CASES_BINDING_MISMATCH");
  return value.attestation as ReturnType<typeof localCandidateIdentity>;
}

export function stageNodeTest(workspace: string, baseRevision: string, contract: NodeCases) {
  const path = assertExternalRuntimePath(join(workspace, contract.testPath), []);
  assertExternalRuntimePath(join(workspace, contract.sourcePath), []);
  if (!existsSync(path)) {
    const git = (...args: string[]) => execFileSync("git", args, {
      cwd: workspace, encoding: "utf8", timeout: 8000, windowsHide: true,
    }).trim();
    if (git("rev-parse", "HEAD") !== baseRevision || git("status", "--porcelain", "-uall")
      || existsSync(join(workspace, contract.sourcePath))) throw Error("NODE_CASES_BASELINE_CHANGED");
    writeFileSync(path, contract.content, { flag: "wx", mode: 0o600 });
  }
  if (!readBoundedRuntimeFile(path, 32768).equals(Buffer.from(contract.content))) throw Error("NODE_CASES_CONTENT_CHANGED");
  return readNodeCandidate(workspace, baseRevision, contract, "red");
}

export function verifyNodeRed(workspace: string, baseRevision: string, contract: NodeCases) {
  const before = readNodeCandidate(workspace, baseRevision, contract, "red");
  // Only execute the trusted in-memory test. Refuse every non-builtin load in the RED process.
  const prelude = [
    'import { registerHooks } from "node:module";',
    'registerHooks({ resolve(name, context, next) {',
    '  if (!name.startsWith("node:")) throw Error("RED_IMPORT_REFUSED");',
    '  return next(name, context);',
    '} });',
  ].join("\n");
  const child = spawnSync(process.execPath, ["--input-type=module"], {
    input: prelude + "\n" + contract.content, cwd: join(workspace, "tests"),
    env, encoding: "utf8", timeout: 15000, maxBuffer: 65536, windowsHide: true,
  });
  const output = child.stdout + child.stderr;
  if (child.error || child.status !== 1 || !output.includes("TDD_RED_MISSING_SOURCE")
    || !output.includes("ERR_ASSERTION") || output.includes("RED_IMPORT_REFUSED")) throw Error("NODE_CASES_RED_UNPROVEN");
  const after = readNodeCandidate(workspace, baseRevision, contract, "red");
  if (after.candidateRevision !== before.candidateRevision) throw Error("NODE_CASES_RED_CHANGED");
  return { issuer: "node-baseline-test", digest: hash(JSON.stringify({
    baseRevision, candidateRevision: before.candidateRevision, exit: child.status, output: hash(output),
  })) };
}
