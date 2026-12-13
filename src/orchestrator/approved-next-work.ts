import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import type { CompassStore, GoalRecord, StateRecord } from "../compass/store.ts";
import { matchesPublicResearchRequest, type PreparedPublicResearchIntake } from "../gai/cognitive-public-research-outcomes.ts";
import { hasOwnerMaterialGoal, ownerPublicResearchDigest, recordApprovedMaterialSuccessor, recordApprovedPublicResearchSuccessor } from "./compass-goal-controller.ts";
import { compassGoalToLoopGoal } from "./compass-state-store.ts";
import { goalWorkStateId } from "./work-state-integration.ts";
import { normalizeIntake, publicResearchIntakeDigest, type GoalContractSeed, type NormalizedIntake } from "./goal-controller-runtime.ts";
import { canonicalRequirementBlockers } from "./owner-requirement-canonical.ts";
import { isArtifactWorkRequest, isPublicResearchWorkRequest } from "./owner-conversation.ts";
import type { WorkState } from "./work-state.ts";

const KIND="jarvis-approved-next-work",VERSION=1;
const hash=(value:unknown)=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const idValid=(v:unknown)=>typeof v==="string"&&/^[A-Za-z0-9:_-]{1,128}$/.test(v);
function seed(request: NormalizedIntake) {
 const refreshTitle = request.sourceContext.ownerPublicResearchRefreshTitle;
 return { title: publicResearchIntakeDigest(request) && typeof refreshTitle === "string" ? refreshTitle : request.text.slice(0,120),
  description: request.text, successCriteria: request.goalContract!.successCriteria, constraints: request.goalContract!.constraints ?? [] };
}
const seedId=(input:ReturnType<typeof seed>)=>goalWorkStateId(input);
export interface ApprovedNextWorkInput {afterGoalId:string;taskScopeId:string;text:string;goalContract?:GoalContractSeed;idempotencyKey?:string;expiresAt:string;workKind?:"owner-material"|"owner-public-research";refreshResearch?:true;}
export interface ApprovedNextWorkRecord {id:string;afterGoalId:string;targetGoalId:string;taskScopeId:string;expiresAt:string;createdAt:string;request:NormalizedIntake;requestDigest:string;status:"QUEUED"|"PROMOTED"|"STARTED"|"HELD";holdReason?:"OWNER_INTAKE_REQUIRES_CLARIFICATION"|"INTAKE_RECONCILIATION_REQUIRED"|"TARGET_GOAL_ALREADY_EXISTS";}
interface Envelope {kind:typeof KIND;version:typeof VERSION;records:ApprovedNextWorkRecord[];}
interface MaterialOutput { id: string; format: string; criteria: string[] }
interface MaterialArchiveEvidence { contractDigest: string; outputs: MaterialOutput[] }
export interface VerifiedMaterialCompletion extends MaterialArchiveEvidence {
  goal: GoalRecord;
  workState: WorkState;
}
interface RetiredGoal {
  goalId: string;
  record: GoalRecord;
  retiredAt: string;
}
export interface PublicResearchOutput { id: string; format: "csv" | "md"; filename: string }
interface PublicResearchArchiveEvidence { contractDigest: string; outputs: PublicResearchOutput[] }
export interface VerifiedPublicResearchCompletion extends PublicResearchArchiveEvidence {
  goal: GoalRecord;
  workState: WorkState;
}

function materialArchiveEvidence(value: unknown): value is MaterialArchiveEvidence {
  if (!object(value) || typeof value.contractDigest !== "string" || !/^[a-f0-9]{64}$/.test(value.contractDigest)
      || !Array.isArray(value.outputs) || !value.outputs.length || value.outputs.length > 8) return false;
  return value.outputs.every(output => object(output) && typeof output.id === "string" && /^output-[1-8]$/.test(output.id)
    && ["text", "workbook-json", "document-json"].includes(output.format as string)
    && Array.isArray(output.criteria) && output.criteria.length > 0
    && output.criteria.every(criterion => typeof criterion === "string" && /^criterion-[1-9]\d*$/.test(criterion)))
    && new Set(value.outputs.map(output => output.id)).size === value.outputs.length;
}

function retiredGoal(entry: unknown): entry is RetiredGoal & Record<string, unknown> {
  return object(entry) && entry.kind === "gai-retired-goal" && entry.version === 1
    && typeof entry.goalId === "string" && /^goal-[a-f0-9]{16}$/.test(entry.goalId)
    && typeof entry.retiredAt === "string" && Number.isFinite(Date.parse(entry.retiredAt))
    && object(entry.record) && typeof entry.record.title === "string" && typeof entry.record.description === "string"
    && Array.isArray(entry.record.successCriteria) && Array.isArray(entry.record.constraints)
    && currentId(entry.record as unknown as GoalRecord) === entry.goalId;
}

export function retiredMaterialGoals(active: unknown[]) {
  return active.filter((entry): entry is RetiredGoal & { material: MaterialArchiveEvidence } =>
    retiredGoal(entry) && materialArchiveEvidence(entry.material));
}

function publicResearchArchiveEvidence(value: unknown): value is PublicResearchArchiveEvidence {
  return object(value) && typeof value.contractDigest === "string" && /^[a-f0-9]{64}$/.test(value.contractDigest)
    && Array.isArray(value.outputs) && value.outputs.length >= 2 && value.outputs.length <= 16 && value.outputs.length % 2 === 0
    && value.outputs.every(output => object(output) && (output.format === "csv" || output.format === "md")
      && typeof output.id === "string" && /^research-[1-8]-(csv|md)$/.test(output.id) && output.id.endsWith("-" + output.format)
      && typeof output.filename === "string" && /^[A-Za-z0-9_-]{1,80}\.(csv|md)$/.test(output.filename) && output.filename.endsWith("." + output.format))
    && new Set(value.outputs.map(output => output.id)).size === value.outputs.length;
}

export function retiredPublicResearchGoals(active: unknown[]) {
  return active.filter((entry): entry is RetiredGoal & { publicResearch: PublicResearchArchiveEvidence } =>
    retiredGoal(entry) && publicResearchArchiveEvidence(entry.publicResearch));
}
function binding(row:ApprovedNextWorkRecord){return hash({afterGoalId:row.afterGoalId,targetGoalId:row.targetGoalId,taskScopeId:row.taskScopeId,expiresAt:row.expiresAt,request:row.request});}
function envelope(active:unknown[]):Envelope {
 const rows=active.filter(v=>object(v)&&v.kind===KIND);
 if(rows.length>1)throw Error("NEXT_WORK_STATE_INVALID");
 if(!rows.length)return {kind:KIND,version:VERSION,records:[]};
 const value=rows[0] as unknown as Envelope;
 if(value.version!==VERSION||!Array.isArray(value.records)||value.records.length>128)throw Error("NEXT_WORK_STATE_INVALID");
 const seen=new Set<string>();
 for(const row of value.records){
  if(!row||!/^[a-f0-9]{64}$/.test(row.id)||seen.has(row.id)||!idValid(row.afterGoalId)||!idValid(row.targetGoalId)
   ||!/^issue:[1-9]\d{0,9}$/.test(row.taskScopeId)||!Number.isFinite(Date.parse(row.expiresAt))
   ||!["QUEUED","PROMOTED","STARTED","HELD"].includes(row.status)||row.requestDigest!==binding(row)
   ||!row.request?.goalContract||seedId(seed(row.request))!==row.targetGoalId
   ||row.request.idempotencyKey!=="next-work:"+row.id)throw Error("NEXT_WORK_STATE_INVALID");
  seen.add(row.id);
 }
 return structuredClone(value);
}
function replace(active:unknown[],value:Envelope){return [...active.filter(v=>!(object(v)&&v.kind===KIND)),value];}
function currentId(goal:GoalRecord|null){return goal?goalWorkStateId(compassGoalToLoopGoal(goal)):null;}
function targetAlreadyExists(active: unknown[], goalId: string): boolean {
 return active.some(value => object(value) && (
  ((value.kind === "gai-work-state" || value.kind === "gai-retired-goal") && value.goalId === goalId)
  || (value.kind === "jarvis-work-runs" && Array.isArray(value.runs) && value.runs.some(run => object(run) && run.goalId === goalId))
 ));
}
function targetMatches(goal:GoalRecord|null,row:ApprovedNextWorkRecord){
 const next=seed(row.request);return !!goal&&currentId(goal)===row.targetGoalId&&goal.title===next.title&&goal.description===next.description
  &&JSON.stringify(goal.successCriteria)===JSON.stringify(next.successCriteria)&&JSON.stringify(goal.constraints)===JSON.stringify(next.constraints);
}
/** A handoff cannot silently reuse a predecessor-specific capability or grant. */
export function approvedNextRuntimeReady(env:Record<string,string|undefined>):boolean {
 return !["GORIQ_TRACKED_REPAIR_SEQUENCE_FILE","GORIQ_TRACKED_REPAIR_SEQUENCE_SHA256",
  "GORIQ_TRACKED_REPAIR_MANIFEST_FILE","GORIQ_TRACKED_REPAIR_MANIFEST_SHA256",
  "GORIQ_SELF_DEVELOPMENT_SEQUENCE_FILE","GORIQ_SELF_DEVELOPMENT_SEQUENCE_SHA256",
  "GORIQ_COMPLETION_HANDOFF_PATH","GORIQ_COMPLETION_HANDOFF_SHA256","GORIQ_COMPLETION_DATA_ROOT",
  "GORIQ_LOCAL_OLLAMA_BUILDER_ENABLED","GORIQ_LOCAL_OLLAMA_BUILDER_WORKSPACE","GORIQ_LOCAL_OLLAMA_ALLOWED_FILES",
  "GORIQ_LOCAL_NODE_CASES_JSON",
  "GORIQ_LOCAL_VERIFIER_RECEIPT_FILE","GORIQ_LOCAL_VERIFIER_PUBLIC_KEY_FILE","GORIQ_LOCAL_VERIFIER_PUBLIC_KEY_SHA256",
  "GORIQ_SELF_DEVELOPMENT_TASK_AUTHORIZATION_JSON","GORIQ_SELF_DEVELOPMENT_TASK_SCOPE_ID","GORIQ_SELF_DEVELOPMENT_TARGET_FILES",
  "GORIQ_SELF_DEVELOPMENT_RELEASE_URL","GORIQ_SELF_DEVELOPMENT_RELEASE_TOKEN"].some(key=>Boolean(env[key]?.trim()));
}
function stopped(state:StateRecord,id:string):boolean {
 return state.status!==null&&!["COMPLETED","IN_PROGRESS","RUNNING","ACTIVE","VERIFYING","goal_complete"].includes(state.status)
  ||state.blockers.length>0||canonicalRequirementBlockers(state.active,id).length>0;
}
function completed(goal:GoalRecord,state:StateRecord,id:string,options:PromotionOptions):boolean {
 if(currentId(goal)!==id||stopped(state,id))return false;
 const work=state.active.filter(v=>object(v)&&v.kind==="gai-work-state"&&v.goalId===id);
 const runs=state.active.filter(v=>object(v)&&v.kind==="jarvis-work-runs");
 if(work.length!==1||(work[0] as {version?:unknown}).version!==1||runs.length>1)return false;
 const runEnvelope=runs[0] as {version?:unknown;runs?:Array<{goalId:string;phase:string;blockers?:unknown}>}|undefined;
 if(runEnvelope&&(runEnvelope.version!==1||!Array.isArray(runEnvelope.runs)))return false;
 const ws=(work[0] as {state?:WorkState}).state,rr=runEnvelope?.runs?.filter(r=>r.goalId===id)??[];
 if(!ws||ws.goalId!==id||ws.objective!==(goal.description.trim()||goal.title)||JSON.stringify(ws.constraints)!==JSON.stringify(goal.constraints)||ws.status!=="COMPLETED"
  ||!Array.isArray(ws.definitionOfDone)||!ws.definitionOfDone.length||!Array.isArray(ws.verificationResults)
  ||!Array.isArray(ws.blockers)||ws.blockers.length||!Array.isArray(ws.childWorkItems)||ws.childWorkItems.some(x=>x.status!=="COMPLETED"))return false;
 const { materialCompletion, publicResearchCompletion } = options;
 const publicResearchDigest = ownerPublicResearchDigest(state.active, id);
 if (hasOwnerMaterialGoal(state.active, id)) {
  if (state.status !== "goal_complete" || rr.length || !materialCompletion || publicResearchCompletion || !materialArchiveEvidence(materialCompletion)
    || !isDeepStrictEqual(goal, materialCompletion.goal) || !isDeepStrictEqual(ws, materialCompletion.workState)) return false;
 } else {
  if (materialCompletion || rr.length !== 1 || rr[0]!.phase !== "COMPLETED" || !Array.isArray(rr[0]!.blockers) || rr[0]!.blockers.length > 0) return false;
  if (publicResearchDigest) {
   if (state.status !== "goal_complete" || !publicResearchCompletion || !publicResearchArchiveEvidence(publicResearchCompletion)
     || publicResearchCompletion.contractDigest !== publicResearchDigest || !isDeepStrictEqual(goal, publicResearchCompletion.goal)
     || !isDeepStrictEqual(ws, publicResearchCompletion.workState)) return false;
  } else if (publicResearchCompletion) return false;
 }
 const criteria=goal.successCriteria;
 if(!criteria.length||ws.definitionOfDone.length!==criteria.length||ws.definitionOfDone.some((c,i)=>c.id!==`criterion-${i+1}`||c.description!==criteria[i]||c.required!==true))return false;
 const resultIds=new Set<string>(),criterionIds=new Set(ws.definitionOfDone.map(c=>c.id));
 for(const r of ws.verificationResults){
  if(!object(r)||typeof r.itemId!=="string"||!criterionIds.has(r.itemId)||resultIds.has(r.itemId)||typeof r.passed!=="boolean"
   ||r.waived!==undefined&&typeof r.waived!=="boolean")return false;
  resultIds.add(r.itemId);
 }
 const proof=(v:unknown):boolean=>typeof v==="string"?v.trim().length>0:Array.isArray(v)?v.length>0&&v.some(proof):object(v)&&Object.keys(v).length>0;
 return ws.definitionOfDone.every(c=>ws.verificationResults.some(r=>r.itemId===c.id&&r.passed===true&&!r.waived&&proof(r.evidence)));
}

interface PromotionOptions {
  materialIntakeEnabled?: boolean;
  materialCompletion?: VerifiedMaterialCompletion;
  publicResearchCompletion?: VerifiedPublicResearchCompletion;
  publicResearchTarget?: PreparedPublicResearchIntake;
}

/** Trusted Owner-admin integration only. Persisted context/model proposals do
 * not call accept(). Queue expiry bounds adoption; later execution retains the
 * normal task authorization, verification and non-bypassable Human Gates. */
export class CompassApprovedNextWork {
 private readonly compass:CompassStore;private readonly now:()=>Date;
 constructor(compass:CompassStore,now:()=>Date=()=>new Date()){this.compass=compass;this.now=now;}
 list(active=this.compass.getState().active){return envelope(active).records;}
 pending(){const now=this.now().getTime(),goal=this.compass.getGoal();return this.list().filter(r=>r.status==="PROMOTED"&&targetMatches(goal,r)||r.status==="QUEUED"&&Date.parse(r.expiresAt)>now&&r.afterGoalId===currentId(goal));}
 accept(raw:unknown, prepared?: PreparedPublicResearchIntake):ApprovedNextWorkRecord {
  if(!object(raw))throw Error("NEXT_WORK_INVALID");
  const input=raw as unknown as ApprovedNextWorkInput;
  const research = input.workKind === "owner-public-research" ? prepared : undefined;
  if(Object.keys(input).some(k=>!["afterGoalId","taskScopeId","text","goalContract","idempotencyKey","expiresAt","workKind","refreshResearch"].includes(k))
   ||!idValid(input.afterGoalId)||typeof input.taskScopeId!=="string"||!/^issue:[1-9]\d{0,9}$/.test(input.taskScopeId)
   ||typeof input.text!=="string"||!input.text.trim()||input.text.length>4000||(!input.goalContract && !research)
   ||input.refreshResearch!==undefined&&(input.refreshResearch!==true||input.workKind!=="owner-public-research")
   ||input.idempotencyKey!==undefined&&(typeof input.idempotencyKey!=="string"||!input.idempotencyKey.trim()||input.idempotencyKey.length>256)
   ||typeof input.expiresAt!=="string"||!Number.isFinite(Date.parse(input.expiresAt))||new Date(input.expiresAt).toISOString()!==input.expiresAt)throw Error("NEXT_WORK_INVALID");
  if (input.workKind === "owner-public-research") {
   if (!research || input.goalContract !== undefined || !isPublicResearchWorkRequest(input.text) || !matchesPublicResearchRequest(research.goal.description, input.text)
     || !/^[a-f0-9]{64}$/.test(research.contractDigest)
     || research.refreshFromGoalId !== (input.refreshResearch === true ? input.afterGoalId : undefined)
     || research.goalId !== goalWorkStateId(research.goal)) throw Error("NEXT_WORK_PUBLIC_RESEARCH_NOT_ADMITTED");
  } else if (input.workKind !== undefined && (input.workKind !== "owner-material" || !isArtifactWorkRequest(input.text))) {
   throw Error("NEXT_WORK_MATERIAL_REQUEST_REQUIRED");
  }
  const now = this.now(), normalized = normalizeIntake({ source: "jarvis", text: research?.goal.description ?? input.text,
   goalContract: research?.goal ?? input.goalContract, idempotencyKey: input.idempotencyKey,
   sourceContext: { taskScopeId: input.taskScopeId, afterGoalId: input.afterGoalId,
    ...(research?.refreshFromGoalId ? { ownerPublicResearchRefreshTitle: research.goal.title } : {}),
    ...(research ? { ownerPublicResearchContractDigest: research.contractDigest } : input.workKind === "owner-material" ? { ownerMaterialIntake: true } : {}) } });
  if (research && research.goalId !== seedId(seed(normalized))) throw Error("NEXT_WORK_PUBLIC_RESEARCH_NOT_ADMITTED");
  const id=hash(normalized.idempotencyKey),request={...normalized,id:"next-work-"+id,idempotencyKey:"next-work:"+id};
  const row:ApprovedNextWorkRecord={id,afterGoalId:input.afterGoalId,targetGoalId:seedId(seed(request)),taskScopeId:input.taskScopeId,expiresAt:input.expiresAt,createdAt:now.toISOString(),request,requestDigest:"",status:"QUEUED"};row.requestDigest=binding(row);
  let accepted=row;
  this.compass.updateActive(active=>{const e=envelope(active),prior=e.records.find(r=>r.id===id);
   if(prior){if(prior.requestDigest!==row.requestDigest)throw Error("NEXT_WORK_IDEMPOTENCY_CONFLICT");accepted=prior;return active;}
   if(Date.parse(row.expiresAt)<=now.getTime())throw Error("NEXT_WORK_EXPIRED");
   if(Date.parse(row.expiresAt)>now.getTime()+7*24*3600000)throw Error("NEXT_WORK_INVALID");
   const current=this.compass.getGoal();
   if(row.afterGoalId!==currentId(current))throw Error("NEXT_WORK_PREDECESSOR_MISMATCH");
   if (research && !ownerPublicResearchDigest(active, row.afterGoalId)) throw Error("NEXT_WORK_PUBLIC_RESEARCH_PREDECESSOR_REQUIRED");
   if (input.refreshResearch === true && (!current || !matchesPublicResearchRequest(current.description, input.text))) {
    throw Error("NEXT_WORK_PUBLIC_RESEARCH_NOT_ADMITTED");
   }
   if(row.targetGoalId===row.afterGoalId)throw Error("NEXT_WORK_SAME_GOAL");
   if(targetAlreadyExists(active,row.targetGoalId))throw Error("NEXT_WORK_TARGET_ALREADY_EXISTS");
   if (research && e.records.some(record => record.afterGoalId === row.afterGoalId && record.status === "QUEUED"
     && Date.parse(record.expiresAt) > now.getTime())) throw Error("NEXT_WORK_PUBLIC_RESEARCH_ALREADY_RESERVED");
   if(e.records.length>=128||e.records.filter(r=>r.status!=="STARTED"&&Date.parse(r.expiresAt)>now.getTime()).length>=16)throw Error("NEXT_WORK_STORAGE_REVIEW_REQUIRED");
   return replace(active,{...e,records:[...e.records,row]});
  });return structuredClone(accepted);
 }
 promote(id:string,options:PromotionOptions={}):ApprovedNextWorkRecord|null {
  let result:ApprovedNextWorkRecord|null=null;
  let conflictingTarget=false;
  this.compass.promoteGoal((goal,state)=>{const e=envelope(state.active),row=e.records.find(r=>r.id===id);if(!goal||!row||stopped(state,currentId(goal)!))return null;
   if(row.status!=="QUEUED"){if(targetMatches(goal,row)&&row.status!=="HELD")result=row;return null;}
   const research = publicResearchIntakeDigest(row.request);
   const materialTarget = !research && (row.request.sourceContext.ownerMaterialIntake === true || isArtifactWorkRequest(row.request.text));
   if(currentId(goal)!==row.afterGoalId||Date.parse(row.expiresAt)<=this.now().getTime())return null;
   // Existing Goal identities cannot inherit historical verification/cached work.
   if(targetAlreadyExists(state.active,row.targetGoalId)){conflictingTarget=true;return null;}
   const target = seed(row.request), prepared = options.publicResearchTarget;
   if (research && (!prepared || prepared.goalId !== row.targetGoalId || prepared.contractDigest !== research || !isDeepStrictEqual(prepared.goal, target))) return null;
   if ((materialTarget && !options.materialIntakeEnabled) || !completed(goal, state, row.afterGoalId, options)) return null;
   result={...row,status:materialTarget?"STARTED":"PROMOTED"};
   let active=replace(state.active,{...e,records:e.records.map(r=>r.id===id?result!:r)});
   const material = options.materialCompletion, publicResearch = options.publicResearchCompletion;
   active.push({kind:"gai-retired-goal",version:1,goalId:row.afterGoalId,record:goal,successorGoalId:row.targetGoalId,handoffId:row.id,retiredAt:this.now().toISOString(),
    ...(material ? { material: { contractDigest: material.contractDigest, outputs: material.outputs } } : {}),
    ...(publicResearch ? { publicResearch: { contractDigest: publicResearch.contractDigest, outputs: publicResearch.outputs } } : {})});
   const destination = { goal: target, goalId: row.targetGoalId, workState: null };
   if (materialTarget) active = recordApprovedMaterialSuccessor(active, row.request, destination);
   if (research) active = recordApprovedPublicResearchSuccessor(active, row.request, destination);
   if(Date.parse(row.expiresAt)<=this.now().getTime()){result=null;return null;}
   return {goal:target,active};
  });
  if(conflictingTarget)this.compass.updateActive(active=>{
   const e=envelope(active), row=e.records.find(record=>record.id===id);
   if(!row||row.status!=="QUEUED"||row.afterGoalId!==currentId(this.compass.getGoal())
    ||Date.parse(row.expiresAt)<=this.now().getTime()||stopped(this.compass.getState(),row.afterGoalId)
    ||!targetAlreadyExists(active,row.targetGoalId))return active;
   return replace(active,{...e,records:e.records.map(record=>record.id===id
    ? {...record,status:"HELD",holdReason:"TARGET_GOAL_ALREADY_EXISTS"} : record)});
  });
  return result;
 }
 held(id:string,targetGoalId:string,reason:NonNullable<ApprovedNextWorkRecord["holdReason"]>):void {
  this.compass.updateActive(active=>{const e=envelope(active),row=e.records.find(r=>r.id===id);
   if(!row||row.status!=="PROMOTED"||row.targetGoalId!==targetGoalId||!targetMatches(this.compass.getGoal(),row))throw Error("NEXT_WORK_HOLD_BINDING_INVALID");
   return replace(active,{...e,records:e.records.map(r=>r.id===id?{...r,status:"HELD",holdReason:reason}:r)});
  });
 }
 started(id:string,targetGoalId:string):void {
  this.compass.updateActive(active=>{const e=envelope(active),row=e.records.find(r=>r.id===id);
   if(!row||row.status==="QUEUED"||row.targetGoalId!==targetGoalId||!targetMatches(this.compass.getGoal(),row))throw Error("NEXT_WORK_START_BINDING_INVALID");
   return replace(active,{...e,records:e.records.map(r=>r.id===id?{...r,status:"STARTED"}:r)});
  });
 }
}
