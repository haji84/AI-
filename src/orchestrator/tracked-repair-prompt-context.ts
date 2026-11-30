import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export interface TrackedRepairPromptContext {version:1;paddingLines:number}
interface Source {path:string;content:string}
interface Slot {path:string;before:string}

const syntaxParser = String.raw`
import { readFileSync } from "node:fs";
import { createRequire, stripTypeScriptTypes } from "node:module";
let compiler;
try { compiler = createRequire(import.meta.url)(process.argv[1]); } catch {}
const files = JSON.parse(readFileSync(0, "utf8"));
for (const [index, file] of files.entries()) {
  if (compiler) {
    const parsed = compiler.createSourceFile(file.path, file.content, compiler.ScriptTarget.Latest);
    const issue = parsed.parseDiagnostics.find(issue => Number.isSafeInteger(issue.start));
    if (!issue) continue;
    const { line, character } = parsed.getLineAndCharacterOfPosition(issue.start);
    console.log(JSON.stringify({ index, code: issue.code, line: line + 1, column: character + 1 }));
    break;
  }
  if (!/\.(ts|mts|cts)$/i.test(file.path)) continue;
  try {
    stripTypeScriptTypes(file.content, { mode: "transform" });
  } catch (error) {
    if (error?.code !== "ERR_INVALID_TYPESCRIPT_SYNTAX") continue;
    console.log(JSON.stringify({ index, nodeOnly: true }));
    break;
  }
}
`;

/** Only parse the caller's attested edit bytes. No candidate modules are loaded or executed. */
export function describeRejectedSourceSyntax(sources: readonly Source[]): string {
  const files = sources.filter(file => /^(src|scripts)\/[A-Za-z0-9_./-]+\.(ts|mts|cts|tsx|js|mjs|cjs|jsx)$/i.test(file.path)
    && !file.path.split("/").some(part => !part || part === "." || part === "..")
    && file.path.length <= 512 && Buffer.byteLength(file.content) <= 131_072);
  if (!files.length || files.length > 8) return "";
  const runtimeDirectory = dirname(fileURLToPath(import.meta.url));
  const compilerPath = resolve(runtimeDirectory, "../../node_modules/typescript/lib/typescript.js");
  const parsed = spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", "--input-type=module", "-e", syntaxParser, compilerPath], {
    cwd: runtimeDirectory, input: JSON.stringify(files), encoding: "utf8",
    env: { NODE_ENV: "production", SystemRoot: process.env.SystemRoot ?? "" }, timeout: 3_000, maxBuffer: 4096, windowsHide: true,
  });
  if (parsed.error || parsed.status !== 0 || !parsed.stdout.trim()) return "";
  try {
    const { index, code, line, column, nodeOnly } = JSON.parse(parsed.stdout);
    if (!Number.isSafeInteger(index) || !files[index]) return "";
    const { path } = files[index];
    if (nodeOnly === true) return "Host syntax diagnostic: " + path + " could not be parsed by Node's TypeScript parser.";
    if (![code, line, column].every(value => Number.isSafeInteger(value) && value > 0)) return "";
    const guidance = code === 1472 ? "Expected catch or finally after try." : "Check syntax at the reported location.";
    return "Host syntax diagnostic: " + path + ":" + line + ":" + column + " TS" + code + " " + guidance;
  } catch {
    return "";
  }
}

/** Host-pinned presentation only. Full source hashes, edit scope and prompt limits remain authoritative. */
export function validateTrackedRepairPromptContext(value:unknown):asserts value is TrackedRepairPromptContext|undefined {
  if(value===undefined)return;
  if(!value||typeof value!=="object"||Array.isArray(value)
    ||Object.keys(value).sort().join(",")!=="paddingLines,version"
    ||!("version" in value)||value.version!==1||!("paddingLines" in value)
    ||!Number.isInteger(value.paddingLines)||Number(value.paddingLines)<0||Number(value.paddingLines)>40)
    throw Error("TRACKED_REPAIR_PROMPT_CONTEXT_INVALID");
}

function excerpt(label:string,source:Source,ranges:Array<[number,number]>,padding:number):string {
  // Retain exact newline bytes inside every excerpt, including CRLF and the final line.
  const lines=source.content.match(/[^\n]*\n|[^\n]+$/g)??[""];
  const lineAt=(offset:number)=>Math.min(source.content.slice(0,offset).split("\n").length-1,lines.length-1);
  const windows=ranges.map(([first,last])=>[Math.max(0,lineAt(first)-padding),Math.min(lines.length-1,lineAt(last)+padding)] as [number,number])
    .sort((a,b)=>a[0]-b[0]);
  const merged:Array<[number,number]>=[];
  for(const window of windows){const previous=merged.at(-1);if(previous&&window[0]<=previous[1]+1)previous[1]=Math.max(previous[1],window[1]);else merged.push(window);}
  return merged.map(([first,last])=>label+" "+source.path+" (lines "+(first+1)+"-"+(last+1)+" of "+lines.length+")\n"+
    lines.slice(first,last+1).join("")).join("\n[Unshown lines between excerpts]\n");
}

export function locateTrackedRepairSlot(content: string, before: string): number {
  const start = content.indexOf(before);
  if (start < 0 || content.indexOf(before, start + 1) >= 0) throw Error("TRACKED_REPAIR_SLOT_NOT_UNIQUE");
  return start;
}

export function renderTrackedRepairSources(files:Source[],slots:Slot[],context:TrackedRepairPromptContext|undefined,previousFiles:Source[]):string {
  const baseline=files.map(source=>{
    const selected=slots.filter(slot=>slot.path===source.path);
    const ranges=selected.map(slot=>{
      const start=locateTrackedRepairSlot(source.content,slot.before);
      return [start,start+slot.before.length-1] as [number,number];
    });
    if(!context)return "SOURCE "+source.path+"\n"+(previousFiles.find(previous=>previous.path===source.path)?.content??source.content);
    if(!ranges.length)return "SOURCE "+source.path+"\n"+source.content;
    return excerpt("SOURCE",source,ranges,context.paddingLines);
  }).join("\n");
  if(!context)return baseline;
  const rejected=previousFiles.flatMap(source=>{
    const original=files.find(f=>f.path===source.path)?.content;
    if(original===undefined)throw Error("TRACKED_REPAIR_CONTEXT_SOURCE_UNKNOWN");
    if(original===source.content)return [];
    // Show the exact changed boundaries without guessing alignment after inserted/deleted lines.
    // The rejected candidate is advisory; its full immutable bytes were already re-attested.
    let start=0,end=source.content.length,oldEnd=original.length;
    while(start<end&&start<oldEnd&&source.content[start]===original[start])start++;
    while(end>start&&oldEnd>start&&source.content[end-1]===original[oldEnd-1]){end--;oldEnd--;}
    const last=Math.max(start,end-1);
    return [excerpt("REJECTED SOURCE",source,[[start,start],[last,last]],context.paddingLines)];
  }).join("\n");
  return baseline+(rejected?"\n"+rejected:"");
}
