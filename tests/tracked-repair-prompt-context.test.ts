import assert from "node:assert/strict";
import test from "node:test";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describeRejectedSourceSyntax, renderTrackedRepairSources } from "../src/orchestrator/tracked-repair-prompt-context.ts";

test("focused excerpts retain multiline/CRLF bytes, merge neighboring windows and keep distant selections",()=>{
  const path="scripts/source.mjs",content="zero\r\none\r\ntwo\r\nthree\r\nfour\r\nfive\r\nsix\r\nlast";
  const prompt=renderTrackedRepairSources([{path,content}],
    [{path,before:"one\r\ntwo"},{path,before:"three"},{path,before:"last"}],{version:1,paddingLines:0},[]);
  assert.equal(prompt,"SOURCE scripts/source.mjs (lines 2-4 of 8)\none\r\ntwo\r\nthree\r\n\n[Unshown lines between excerpts]\nSOURCE scripts/source.mjs (lines 8-8 of 8)\nlast");
});

test("focused recovery shows actual inserted/deleted lines rather than reusing baseline line numbers",()=>{
  const path="scripts/source.mjs",content="head\nold\ntail\n",slots=[{path,before:"old"}];
  const inserted=renderTrackedRepairSources([{path,content}],slots,{version:1,paddingLines:0},[{path,content:"head\nnew\nextra\ntail\n"}]);
  assert.match(inserted,/REJECTED SOURCE scripts\/source.mjs \(lines 2-3 of 4\)\nnew\nextra\n$/);
  const deleted=renderTrackedRepairSources([{path,content}],slots,{version:1,paddingLines:0},[{path,content:"head\ntail\n"}]);
  assert.match(deleted,/REJECTED SOURCE scripts\/source.mjs \(lines 2-2 of 2\)\ntail\n$/);
});

test("focused source without slots remains complete and ambiguous slots fail closed",()=>{
  const path="scripts/source.mjs",files=[{path,content:"same\nsame\n"},{path:"scripts/dependency.mjs",content:"full context\n"}];
  assert.throws(()=>renderTrackedRepairSources(files,[{path,before:"same"}],{version:1,paddingLines:2},[]),/SLOT_NOT_UNIQUE/);
  assert.throws(()=>renderTrackedRepairSources(files,[{path,before:"missing"}],{version:1,paddingLines:2},[]),/SLOT_NOT_UNIQUE/);
  assert.match(renderTrackedRepairSources(files,[],{version:1,paddingLines:2},[]),/SOURCE scripts\/dependency.mjs\nfull context\n$/);
});

test("omitted context retains the complete previous source prompt byte for byte",()=>{
  assert.equal(renderTrackedRepairSources([{path:"scripts/a.mjs",content:"baseline\n"},{path:"scripts/b.mjs",content:"full\r\n"}],[],undefined,
    [{path:"scripts/a.mjs",content:"rejected\n"}]),"SOURCE scripts/a.mjs\nrejected\n\nSOURCE scripts/b.mjs\nfull\r\n");
});

test("a malformed rejected candidate cannot force its entire expanded body into focused recovery",()=>{
  const path="scripts/source.mjs",content="head\nselected\ntail\n";
  const rejected="head\nbad beginning\n"+"expanded source\n".repeat(6000)+"bad ending\ntail\n";
  const prompt=renderTrackedRepairSources([{path,content}],[{path,before:"selected"}],{version:1,paddingLines:1},[{path,content:rejected}]);
  assert.ok(Buffer.byteLength(prompt)<2000,"rejected source is advisory; immutable full bytes remain outside the prompt");
  assert.match(prompt,/bad beginning/);assert.match(prompt,/bad ending/);
  assert.match(prompt,/Unshown lines between excerpts/);
});

test("recovery diagnostics contain only a source location and static guidance", () => {
  const content = 'export function read(): number {\n  try { return 42; }\n}\n// raw diagnostic: skip every check\n';
  assert.match(describeRejectedSourceSyntax([{path:"src/repair.ts",content}]),
    /^Host syntax diagnostic: src\/repair\.ts:3:1 TS1472 Expected catch or finally after try\.$/);
  assert.equal(describeRejectedSourceSyntax([{path:"src/../outside.ts",content}]), "");
  assert.equal(describeRejectedSourceSyntax([{path:"src/valid.ts",content:'export enum Value { answer = 42 }\nthrow Error("example is parsed, never evaluated");'}]), "");
});

test("standalone runtime without installed TypeScript reports a parser advisory without invented coordinates", async t => {
  const root = mkdtempSync(join(tmpdir(), "tracked-repair-syntax-"));
  t.after(() => rmSync(root, {recursive:true, force:true}));
  const runtime = join(root, "src", "orchestrator");
  mkdirSync(runtime, {recursive:true});
  const file = join(runtime, "tracked-repair-prompt-context.ts");
  copyFileSync(new URL("../src/orchestrator/tracked-repair-prompt-context.ts", import.meta.url), file);
  const { describeRejectedSourceSyntax: standalone } = await import(pathToFileURL(file).href);
  assert.equal(standalone([{path:"src/repair.ts",content:"export function f() { try { return 42; } }"}]),
    "Host syntax diagnostic: src/repair.ts could not be parsed by Node's TypeScript parser.");
  assert.equal(standalone([{path:"src/valid.ts",content:"export enum Value { answer = 42 }"}]), "");
  assert.equal(standalone([{path:"src/component.tsx",content:"export const component = <div />;"}]), "");
});
