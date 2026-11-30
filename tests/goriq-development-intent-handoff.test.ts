import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { URL } from "node:url";

const readSource = (path: string) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("Broker preserves development intent and original Owner text into Goal executor context", async () => {
  const source = await readSource("scripts/jarvis-broker.ts");
  const device = /source:\s*"trusted-device-development-intake",\s*text:\s*request\.text,\s*intent:\s*decision\.resolution\.intent,\s*intakeId:\s*decision\.resolution\.intake\.id\b/;
  const owner = /source:\s*"owner-work-intake",\s*text,\s*intent:\s*decision\.resolution\.intent,\s*intakeId:\s*decision\.resolution\.intake\.id\b/;
  assert.ok(device.test(source), "Trusted device must hand off the original text, intent, and intake ID");
  assert.ok(owner.test(source), "Owner intake must hand off the original text, intent, and intake ID");
});

test("Goal executor activates development runtime from declared DEVELOPMENT_TASK without keyword guessing", async () => {
  const source = await readSource("scripts/jarvis-goal-executor.ts");
  assert.match(source, /declaredDevelopment/);
  assert.match(source, /intent === "DEVELOPMENT_TASK"/);
  assert.match(source, /!explicitDevelopment && !declaredDevelopment && !inferredDevelopment/);
});
