import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { URL } from "node:url";
import ts from "typescript";

// Compile the view at its original URL so its real relative imports resolve.
export async function loadGoalBridge() {
  const source = new URL("../../src/app/jarvis/tasks/GoalBridgeStatus.tsx", import.meta.url);
  const hooks = registerHooks({ load(url, context, nextLoad) {
    if (url !== source.href) return nextLoad(url, context);
    const compiled = ts.transpileModule(readFileSync(source, "utf8"), {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX },
    });
    return { format: "module", source: compiled.outputText, shortCircuit: true };
  } });
  try {
    return await import(source.href);
  } finally {
    hooks.deregister();
  }
}
