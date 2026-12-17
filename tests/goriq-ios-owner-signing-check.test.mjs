import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import process from "node:process";
import test from "node:test";

test("Owner signing diagnosis uses only synthetic profiles on CI", t => {
  const python = process.env.GORIQ_LOCAL_TDD_PYTHON ?? (process.platform === "win32" ? null : "python3");
  if (!python) return t.skip("explicit fixture Python required on Windows");
  const result = spawnSync(python, ["-I", "-B", "-X", "utf8", "tests/goriq-ios-owner-signing-check.test.py"], {
    encoding: "utf8", timeout: 15000, env: { ...process.env, PYTHON_MANAGER_AUTOMATIC_INSTALL: "false" },
  });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
});

test("read-only iOS diagnostic targets the existing Owner selector", () => {
  const workflow = readFileSync(".github/workflows/iphone-owner-auto-update.yml", "utf8");
  const check = readFileSync("scripts/goriq-ios-owner-signing-check.py", "utf8");
  for (const value of ["com.haji84.jarvis.iosowner", "Developer/Xcode/UserData/Provisioning Profiles",
    "MobileDevice/Provisioning Profiles", "find-identity", "codesigning", "DeveloperCertificates"]) {
    assert.ok(workflow.includes(value) && check.includes(value), value);
  }
});
