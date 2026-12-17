import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { URL } from "node:url";
import { runInNewContext } from "node:vm";

const workflow = () => readFile(new URL("../.github/workflows/iphone-owner-auto-update.yml", import.meta.url), "utf8");

test("native iPhone auto-update is main-CI gated and pins the exact commit", async () => {
  const yml = await workflow();
  assert.match(yml, /workflow_run:/);
  assert.match(yml, /workflows: \["CI"\]/);
  assert.match(yml, /conclusion == 'success'/);
  assert.match(yml, /git merge-base --is-ancestor/);
  assert.match(yml, /native-ios-installed-main-sha/);
});

test("auto-update fails closed for sensitive or unclassified iOS changes", async () => {
  const yml = await workflow();
  assert.match(yml, /eligible-minor-ios-change/);
  assert.match(yml, /sensitive-or-unclassified-ios-change/);
  assert.ok(yml.includes("apps/ios-owner/Sources/JarvisIOSOwnerApp.swift|apps/ios-owner/Sources/DailyDriverRuntime.swift"));
  assert.doesNotMatch(yml, /JARVIS_OWNER_SECRET|AI_COMPANY_OWNER_SECRET/);
});

test("auto-update preserves bundle identity and requires exactly one reachable iPhone", async () => {
  const yml = await workflow();
  assert.match(yml, /com\.haji84\.jarvis\.iosowner/);
  assert.match(yml, /len\(phones\)==1/);
  assert.match(yml, /device install app/);
  assert.match(yml, /device process launch/);
  assert.match(yml, /IPHONE_AUTO_UPDATE_VERIFIED/);
});

test("only an unmixed first owner dispatch can diagnose, with no route to installation", async () => {
  const yml = (await workflow()).replaceAll("\r\n", "\n");
  assert.match(yml, /diagnose_signing_only:\n +description:.*\n +type: boolean\n +default: false/);
  const owner = { repository: "haji84/AI-", actor: "haji84", triggering_actor: "haji84", ref: "refs/heads/main",
    event_name: "workflow_dispatch", run_attempt: "1", event: { workflow_run: { conclusion: "success" } } };
  const request = { diagnose_signing_only: true, target_sha: "", approve_sensitive_owner_update: false };
  const runs = (job: string, github = owner, inputs: Partial<typeof request> = request) => {
    const condition = yml.split(`\n  ${job}:\n`)[1]?.match(/^ {4}if: (.+)$/m)?.[1];
    assert.ok(condition, job);
    return runInNewContext(condition.replace(/^\$\{\{ (.+) \}\}$/, "$1"),
      { github, inputs, needs: { classify: { outputs: { eligible: "true" } } } });
  };
  assert.equal(runs("diagnose_signing"), true);
  for (const change of [{ actor: "other" }, { triggering_actor: "other" }, { repository: "other/AI-" },
    { ref: "refs/heads/test" }, { event_name: "workflow_run" }, { run_attempt: "2" }]) {
    assert.equal(runs("diagnose_signing", { ...owner, ...change }), false);
  }
  for (const change of [{}, { target_sha: "a".repeat(40) }, { approve_sensitive_owner_update: true }]) {
    const inputs = { ...request, ...change };
    assert.equal(runs("diagnose_signing", owner, inputs), Object.keys(change).length === 0);
    for (const job of ["classify", "install"]) assert.equal(runs(job, owner, inputs), false);
  }
  const normal = { ...request, diagnose_signing_only: false };
  assert.equal(runs("diagnose_signing", owner, normal), false);
  assert.equal(runs("classify", owner, normal), true);
  assert.equal(runs("install", owner, normal), true);
  const automatic = { ...owner, event_name: "workflow_run" };
  assert.equal(runs("classify", automatic, {}), true);
  assert.equal(runs("classify", { ...automatic, event: { workflow_run: { conclusion: "failure" } } }, {}), false);
});

test("diagnostic checkout refuses another Mac or a retained source path before checkout", async t => {
  const bash = process.env.GORIQ_LOCAL_TDD_BASH ?? (process.platform === "win32" ? null : "bash");
  if (!bash) return t.skip("explicit fixture Bash required on Windows");
  const job = (await workflow()).replaceAll("\r\n", "\n").split("  diagnose_signing:\n")[1]?.split("      - uses: actions/checkout")[0];
  const script = job?.split("        run: |\n")[1];
  assert.ok(script);
  const root = mkdtempSync(join(tmpdir(), "ios-signing-fixture-"));
  try {
    const reserve = (runner: string, id = "42") => spawnSync(bash, ["--noprofile", "--norc", "-c",
      'GITHUB_WORKSPACE="$(pwd -P)"\n' + script], { cwd: root, encoding: "utf8", timeout: 5000,
      env: { ...process.env, RUNNER_NAME: runner, GITHUB_RUN_ID: id, GITHUB_RUN_ATTEMPT: "1" } });
    assert.notEqual(reserve("other").status, 0);
    assert.notEqual(reserve("MacBook", "../42").status, 0);
    const accepted = reserve("MacBook");
    assert.equal(accepted.status, 0, accepted.stderr);
    const canary = join(root, "goriq-ios-signing-source-42-1", "canary");
    writeFileSync(canary, "unchanged");
    assert.notEqual(reserve("MacBook").status, 0);
    assert.equal(readFileSync(canary, "utf8"), "unchanged");
  } finally { rmSync(root, { recursive: true }); }
});

test("diagnosis requires approved bytes, exact CI and isolated Python with no credentials or upload", async () => {
  const yml = (await workflow()).replaceAll("\r\n", "\n");
  assert.ok(yml.includes("permissions:\n  contents: read\n\n"));
  const job = yml.split("  diagnose_signing:\n")[1].split("\n  classify:")[0];
  assert.match(job, /runs-on: \[self-hosted, macOS, ARM64\]/);
  assert.match(job, /ref: \$\{\{ github.sha \}\}/);
  const source = "goriq-ios-signing-source-${{ github.run_id }}-${{ github.run_attempt }}";
  assert.ok(job.includes(`path: ${source}\n          clean: false\n          persist-credentials: false`));
  assert.ok(job.includes(`working-directory: ${source}`));
  assert.match(job, /GORIQ_PC_APPROVED_REVISION: \$\{\{ github.sha \}\}/);
  assert.ok(job.includes('test "$(git rev-parse HEAD)" = "$GITHUB_SHA"'));
  for (const path of ["scripts/goriq-ios-owner-signing-check.py", "scripts/goriq-pc-approved-source.mjs"]) {
    const hash = createHash("sha256").update(readFileSync(path, "utf8").replaceAll("\r\n", "\n")).digest("hex");
    assert.ok(job.includes(`${hash}  ${path}`), path);
  }
  assert.match(job, /set -euo pipefail[\s\S]+shasum -a 256 -c[\s\S]+node scripts\/goriq-pc-approved-source\.mjs >\/dev\/null 2>&1\n +python3 -I -B scripts\/goriq-ios-owner-signing-check\.py 2>\/dev\/null\s*$/);
  assert.doesNotMatch(job, /upload-artifact|token:|secrets\.|sudo|security |xcrun|xcode|environment:|continue-on-error|always\(|GITHUB_OUTPUT/i);
});
