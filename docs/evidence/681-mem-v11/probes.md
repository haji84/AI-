# 隔離した合成試験の再現用スクリプト

本体の判定基準は変更しない。空の一時ディレクトリを <probe>、検査対象の作業ツリーを file URI で <checkout-uri> に指定する。以下の各コードをその名前で一時ディレクトリへ保存し、対象リポジトリを作業場所にする。最初の2本は別々の未使用出力名を引数に与える。公開APIを使う practical.mjs の取得値は時点で変わる。UI試験は PLAYWRIGHT_MODULE に既設モジュール、BROWSER_EXE に Chrome を設定し合成APIだけに接続する。認証情報や本物の履歴は不要。

## probe.mjs

~~~js
import {PersistentMemoryStore} from "<checkout-uri>/src/gai/memory-store.ts";
import {mkdtempSync,writeFileSync} from "node:fs";import {join} from "node:path";import {tmpdir} from "node:os";import {spawnSync} from "node:child_process";import {fileURLToPath} from "node:url";
const item=(id,content,confidence=.9)=>({id,content,kind:"semantic",tags:["other"],confidence});
if (process.argv[2]==="read") {
 const s=new PersistentMemoryStore(process.argv[3]),out=[];
 const queries=["研究費の上限はゼロ円","研究費","研究費の上限はいくら？","天気","交通費の精算期限はいつ？","経費精算しない","別案件の工事","ALPHA","水温"];
 const st=performance.now();
 for(const text of queries)out.push([text,(await s.query({text})).map(v=>v.id)]);
 console.log(JSON.stringify({out,ms:performance.now()-st,corrected:(await s.get("budget"))?.content}));
} else {
 const root=mkdtempSync(join(tmpdir(),"jv11-")),f=join(root,"a.json"),m=new PersistentMemoryStore(f);
 for(const row of [item("noise","動画の素材は四秒",1),item("budget","研究費の上限は千円"),item("budget","研究費の上限はゼロ円")])await m.upsert(row);
 const probe=()=>{const p=spawnSync(process.execPath,[fileURLToPath(import.meta.url),"read",f],{encoding:"utf8",windowsHide:true});if(p.status)throw Error(p.stderr);return JSON.parse(p.stdout)};
 const basic=probe();await m.upsert(item("travel","交通費の精算期限は金曜日"));await m.upsert(item("code","Release Alpha ready"));const extra=probe();
 const races=[];
 for(const [i,order] of ["AB","AB","AB","BA"].entries()){const path=join(root,i+".json");const a=new PersistentMemoryStore(path),b=new PersistentMemoryStore(path);await Promise.all([a.load(),b.load()]);for(const k of order)await (k==="A"?a:b).upsert(item(k,k));const s=new PersistentMemoryStore(path);races.push([order,!!await s.get("A"),!!await s.get("B")]);}
 const r={basic,extra,races,rss:process.memoryUsage().rss};console.log(JSON.stringify(r));writeFileSync(join("<probe>",process.argv[2]+".json"),JSON.stringify(r),{flag:"wx"});
}
~~~

## practical.mjs

~~~js
import {LocalSpreadsheetCapability,decodeXlsx} from '<checkout-uri>/src/orchestrator/local-spreadsheet-capability.ts';
import {CognitivePublicResearchOutcomeCatalog} from '<checkout-uri>/src/gai/cognitive-public-research-outcomes.ts';
import {cognitiveDigest} from '<checkout-uri>/src/gai/cognitive-state.ts';
import {CapabilityRegistry} from '<checkout-uri>/src/orchestrator/capabilities.ts';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';import {join} from 'node:path'; import assert from 'node:assert/strict';
const root=join('<probe>',process.argv[2]);mkdirSync(root);const report={started:new Date().toISOString()};
const cap=new LocalSpreadsheetCapability(root),rows=[12,31,16],cells=rows.map((value,i)=>({sheet:'Summary',cell:'B'+(i+1),value}));
cells.push({sheet:'Summary',cell:'B4',value:59,formula:'SUM(B1:B3)'});
const x=await cap.execute({goalId:'g',jobId:'j',attemptId:'a',strategyId:'s',capability:'spreadsheet.local',domain:'spreadsheet',operation:'write',input:{path:'report.xlsx',workbook:{cells}},scope:[{kind:'filesystem',ids:['workspace']}],expectedOutputs:[],risk:'low',access:'write',externalSideEffect:false,irreversible:false,verifier:{kind:'spreadsheet.cells_exact',required:true,spec:{}}});assert.equal(x.ok,true,x.error);
const decoded=decodeXlsx(readFileSync(join(root,'report.xlsx')));report.sheet={sha:x.outputs.sha256,decoded};
const goal={title:'公開情報を調べ、出典付きCSVと確認メモを保存',successCriteria:['CSV contains acquired fields','Memo cites provenance'],constraints:[]},url="https://api.github.com/repos/ollama/ollama/releases/latest";
const fields=["tag_name","published_at","html_url"];const manifest={version:1,goalId:'goal-v11',goalDigest:cognitiveDigest(goal),sources:[{id:'release',url}],outcomes:[{id:'release-report',sourceId:'release',fields:fields.map((jsonField,i)=>({jsonField,label:['版','公開日時','公式ページ'][i]})),csvPath:'reports/release.csv',memoPath:'reports/release.md',criteria:['criterion-1','criterion-2'],publishedAtField:'published_at'}]};
try{const catalog=new CognitivePublicResearchOutcomeCatalog(root,manifest,'goal-v11',goal,{sourcePolicyJson:JSON.stringify({version:1,sources:[{url,sourceClass:'official',fields}]})}),reg=new CapabilityRegistry();catalog.register(reg);const [candidate]=await catalog.candidates();const action=candidate.action;const result=await reg.execute(action,[]);report.research={ok:result.ok,summary:result.summary};if(result.ok){const v=await catalog.verifier({async verify(){return {ok:false,summary:"unhandled"}}}).verify({goal,action,result,context:[]});report.research.verified=v.ok;report.research.memo=readFileSync(join(root,'reports/release.md'),'utf8').slice(0,800)}}
catch(e){report.error=e.message}report.finished=new Date().toISOString();console.log(JSON.stringify(report));writeFileSync(join(root,'out.json'),JSON.stringify(report),{flag:'wx'})
~~~

## chat-browser2.mjs

~~~js
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";
import assert from "node:assert/strict";
const req=createRequire(path.join(process.cwd(),"package.json"));
const {chromium}=req(process.env.PLAYWRIGHT_MODULE);
const ts=req('typescript'),deps=createRequire(req.resolve('react-dom/client'));
const modules={};
for(const [name,file] of Object.entries({'react':'react','react/jsx-runtime':'react-jsx-runtime','react-dom':'react-dom','react-dom/client':'react-dom-client','scheduler':'scheduler'})){
 modules[name]=fs.readFileSync(path.join(path.dirname(deps.resolve(name)),'cjs',file+'.production.js'),'utf8');
}
for(const [name,p] of Object.entries({'./chat-memory':'src/app/chat-memory.ts','../gai/memory-search.ts':'src/gai/memory-search.ts','./jarvis/voice-output':'src/app/jarvis/voice-output.ts',chat:'src/app/CommandChat.tsx'})){
 modules[name]=ts.transpileModule(fs.readFileSync(p,'utf8'),{fileName:p,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
}
const bundle="const process={env:{NODE_ENV:'production'}},modules={"+Object.entries(modules).map(([k,v])=>JSON.stringify(k)+":function(module,exports,require){\n"+v+"\n}").join(",")+"},cache={};function require(id){if(!cache[id]){let m=cache[id]={exports:{}};modules[id](m,m.exports,require)}return cache[id].exports};require('react-dom/client').createRoot(document.getElementById('app')).render(require('react').createElement(require('chat').default,{enabled:true}))";
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXE||'<chrome>',headless:true,chromiumSandbox:true});
try{
 for(const width of [1280,390]){
 const p=await browser.newPage({viewport:{width,height:860}}),events=[],out=[];
 p.setDefaultTimeout(4500);
 p.on('pageerror',err=>console.error(err.message.slice(0,160)));
 const conversations=[1,2].map(id=>({id,title:'案件'+id,pinned:false,project:'P'+id,updatedAt:'2026-12-15T01:00:00Z'}));
 await p.route("**/*",async r=>{
 const url=new URL(r.request().url()),id=Number(url.searchParams.get('id'));
 if(url.origin!=='http://goriq.invalid')return r.abort();
 if(r.request().method()!=='GET'){
  if(url.pathname==='/api/attachments/presign'){await new Promise(done=>setTimeout(done,450));return r.fulfill({status:503,json:{message:"fixture-presign-failure"}})}
  if(url.pathname==='/api/conversations')return r.fulfill({status:503,json:{message:'fixture-save-failure'}});
  throw Error('unexpected command');
 }
 if(url.pathname==='/')return r.fulfill({contentType:'text/html',body:'<meta charset=utf-8><div id=app></div>'});
 events.push(url.pathname+url.search);if(url.pathname!=='/api/conversations')return r.abort();
 const messages=(id===1?['決定 動画の素材は四秒','決定 研究費の上限は千円','訂正 研究費の上限はゼロ円']:['決定 動画の素材は三秒']).map((text,i)=>({role:'owner',text,id:'row-'+i,createdAt:'2026-12-15T01:00:00Z'}));
 return r.fulfill({json:id?{...conversations[id-1],messages}:{conversations}});
 });
 await p.goto('http://goriq.invalid/');await p.addScriptTag({content:bundle});
 await p.locator('.chat-conversation-main').first().click();
 const title=p.getByText('この会話の記憶を検索',{exact:true});
 await title.click();const input=p.getByRole('searchbox');const n=events.length;
 for(const q of ['研究費の上限はゼロ円','研究費','研究費の上限はいくら？','天気']){
 await input.fill(q);const count=q==='天気'?0:1;
 await p.getByText(count?'1件':'該当なし',{exact:true}).first().waitFor();
 assert.equal(await p.locator('details details').count(),count);
 if(count){const row=p.locator('details details').first();if(await row.getAttribute('open')===null)await row.locator('summary').click();
 assert.match(await row.innerText(),/発言ID row-2/);assert.doesNotMatch(await row.innerText(),/千円/);}
 out.push(count);}
 assert.equal(events.length,n);
 const form=p.locator('textarea');await form.fill("訂正 研究費の上限は未確定");await p.locator('.command-send').click();
 await p.getByText("fixture-save-failure",{exact:true}).first().waitFor();await input.fill("未確定");await p.getByText("該当なし",{exact:true}).waitFor();
 await p.locator('input[type=file]').setInputFiles({name:'sample.txt',mimeType:'text/plain',buffer:Buffer.from("fixture")});
 await p.locator('.command-send').click();
 assert.equal(await p.locator('.chat-conversation-main').last().isDisabled(),true);
 await p.getByText("fixture-presign-failure",{exact:true}).first().waitFor();
 await p.locator('.chat-conversation-main').last().click();
 await p.getByText('決定 動画の素材は三秒',{exact:true}).waitFor();
 await title.click();assert.equal(await input.inputValue(),'');await input.fill('研究費');await p.getByText('該当なし',{exact:true}).waitFor();
 console.log(JSON.stringify({width,version:browser.version(),out,other:0,saveFailureSkipped:true,switchBlocked:true,events}));await p.close();
 }
} finally {await browser.close()}
~~~
