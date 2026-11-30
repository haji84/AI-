import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { URL } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

test("Goal Bridge renders each supplied material Goal as the default", async t => {
  const source = new URL("../src/app/jarvis/tasks/GoalBridgeStatus.tsx", import.meta.url);
  const hooks = registerHooks({ load(url, context, nextLoad) {
    if (url !== source.href) return nextLoad(url, context);
    const compiled = ts.transpileModule(readFileSync(source, "utf8"), {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX },
    });
    return { format: "module", source: compiled.outputText, shortCircuit: true };
  } });
  t.after(() => hooks.deregister());
  const { default: GoalBridgeStatus } = await import(source.href);
  const predecessor = "goal-1111111111111111";
  const successor = "goal-2222222222222222";
  const render = currentMaterialGoalId => renderToStaticMarkup(createElement(GoalBridgeStatus, { currentMaterialGoalId }));
  assert.match(render(predecessor), /id="goriq-goal-id"[^>]*value="goal-1111111111111111"/);
  const after = render(successor);
  assert.match(after, /id="goriq-goal-id"[^>]*value="goal-2222222222222222"/);
  assert.ok(!after.includes(predecessor));
  assert.match(render(null), /id="goriq-goal-id"[^>]*value=""/);
});
