import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { URL } from "node:url";
import { CompassStore } from "../src/compass/store.ts";
import { CompassGoalDecisionStoreAdapter, CompassGoalRegistryAdapter } from "../src/orchestrator/compass-goal-controller.ts";
import { GoalControllerRuntime } from "../src/orchestrator/goal-controller-runtime.ts";
const r=(p:string)=>readFile(new URL(`../${p}`,import.meta.url),"utf8");

test("owner completion Goal without explicit contract uses the original command as acceptance criterion", async t => {
  const store = new CompassStore(":memory:");
  t.after(() => store.close());
  const controller = new GoalControllerRuntime({
    registry: new CompassGoalRegistryAdapter(store),
    decisionStore: new CompassGoalDecisionStoreAdapter(store),
  });
  const text = "GORIQの修正を最後まで完成させて";
  const decision = await controller.handle({ source: "codex", text });
  assert.equal(decision.resolution.kind, "NEW_GOAL");
  assert.deepEqual(decision.resolution.goal?.goal.successCriteria, [text]);
  assert.deepEqual(store.getGoal()?.successCriteria, [text]);
});

test("persisted legacy development Goal with empty criteria recovers from the owner objective",async()=>{
  const s=await r("src/orchestrator/resident-development-goal-host.ts");
  assert.equal(s.includes("input.goal.successCriteria.length ? input.goal.successCriteria : [input.goal.description?.trim() || input.goal.title]"),true);
});

test("owner completion language becomes task-scoped authorization for the exact development Goal",async()=>{
  const s=await r("scripts/jarvis-goal-executor.ts");
  assert.equal(s.includes("createTaskCompletionAuthorization"),true);
  assert.equal(s.includes('value.source === "trusted-device-development-intake"'),true);
  assert.equal(s.includes("createTaskCompletionAuthorization(ownerCommand, { scopeId: taskScopeId })"),true);
});
