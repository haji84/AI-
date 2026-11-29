import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("CLI recognizes only paired host outcome configuration and rejects conflicting or incomplete scope", async () => {
  const root = await mkdtemp(join(tmpdir(), "goriq-host-config-"));
  const base = { ...process.env, JARVIS_COMPASS_DB_PATH: join(root, "compass.db"), GORIQ_LOCAL_WORK_MANIFEST: "", GORIQ_LOCAL_OUTCOMES: "", GORIQ_LOCAL_DATA_ROOT: "" };
  const run = (env: Record<string,string | undefined>) => spawnSync(process.execPath, ["scripts/goriq-cognitive-run.ts", "status"], { windowsHide: true, encoding: "utf8", env: { ...base, ...env }, timeout: 5000 });
  try {
    const configured = run({ GORIQ_LOCAL_OUTCOMES: join(root, "outcomes.json"), GORIQ_LOCAL_DATA_ROOT: root });
    assert.equal(configured.status, 0, configured.stderr);
    assert.equal(JSON.parse(configured.stdout).localActionsConfigured, true);
    for (const env of [
      { GORIQ_LOCAL_OUTCOMES: "outcomes.json" },
      { GORIQ_LOCAL_DATA_ROOT: root },
      { GORIQ_LOCAL_WORK_MANIFEST: "old.json", GORIQ_LOCAL_OUTCOMES: "outcomes.json", GORIQ_LOCAL_DATA_ROOT: root },
    ]) { const invalid = run(env); assert.notEqual(invalid.status, 0, "invalid host scope must fail closed"); }
    assert.equal(JSON.parse(run({}).stdout).localActionsConfigured, false);
    const legacy = run({ GORIQ_LOCAL_WORK_MANIFEST: "old.json", GORIQ_LOCAL_DATA_ROOT: root });
    assert.equal(legacy.status, 0, legacy.stderr);
    assert.equal(JSON.parse(legacy.stdout).localActionsConfigured, true);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("CLI enables public research only with a host manifest, isolated data root and source policy", async () => {
  const root = await mkdtemp(join(tmpdir(), "goriq-public-research-config-"));
  const base = {
    ...process.env,
    JARVIS_COMPASS_DB_PATH: join(root, "compass.db"),
    GORIQ_PUBLIC_RESEARCH_MANIFEST: "",
    JARVIS_RESEARCH_SOURCE_POLICY_JSON: "",
    GORIQ_LOCAL_DATA_ROOT: "",
    GORIQ_LOCAL_WORK_MANIFEST: "",
    GORIQ_LOCAL_OUTCOMES: "",
    GORIQ_LOCAL_MATERIAL_INTAKE: "",
    GORIQ_HISTORY_MANIFEST: "",
  };
  const run = (env: Record<string, string | undefined>) => spawnSync(process.execPath, ["scripts/goriq-cognitive-run.ts", "status"], {
    windowsHide: true, encoding: "utf8", env: { ...base, ...env }, timeout: 5000,
  });
  const manifest = join(root, "research.json");
  const policy = JSON.stringify({ version: 1, sources: [{ url: "https://example.com/latest", sourceClass: "official", fields: ["tag_name"] }] });
  try {
    const configured = run({
      GORIQ_PUBLIC_RESEARCH_MANIFEST: manifest, GORIQ_LOCAL_DATA_ROOT: root, JARVIS_RESEARCH_SOURCE_POLICY_JSON: policy,
    });
    assert.equal(configured.status, 0, configured.stderr);
    const configuredStatus = JSON.parse(configured.stdout);
    assert.equal(configuredStatus.localActionsConfigured, true);
    assert.equal(configuredStatus.externalAIEnabled, false);
    for (const overrides of [
      { GORIQ_LOCAL_DATA_ROOT: "" },
      { JARVIS_RESEARCH_SOURCE_POLICY_JSON: " " },
      { GORIQ_LOCAL_WORK_MANIFEST: "steps.json" },
      { GORIQ_LOCAL_OUTCOMES: "outcomes.json" },
      { GORIQ_LOCAL_MATERIAL_INTAKE: "1" },
    ]) {
      const invalid = run({
        GORIQ_PUBLIC_RESEARCH_MANIFEST: manifest, GORIQ_LOCAL_DATA_ROOT: root, JARVIS_RESEARCH_SOURCE_POLICY_JSON: policy, ...overrides,
      });
      assert.notEqual(invalid.status, 0, "incomplete or conflicting host configuration must fail closed");
    }
    const policyOnly = run({ JARVIS_RESEARCH_SOURCE_POLICY_JSON: policy });
    assert.equal(policyOnly.status, 0, policyOnly.stderr);
    assert.equal(JSON.parse(policyOnly.stdout).localActionsConfigured, false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
