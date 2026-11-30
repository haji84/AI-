import type { CompassStore } from "../compass/store.ts";

const KIND="goriq-goal-execution-context", VERSION=1, MAX=100;
export type GoalExecutionContextRecord={goalId:string;context:unknown[];updatedAt:string};
type Envelope={kind:typeof KIND;version:typeof VERSION;records:GoalExecutionContextRecord[]};
function isEnvelope(v:unknown):v is Envelope{return !!v&&typeof v==="object"&&(v as {kind?:unknown}).kind===KIND&&(v as {version?:unknown}).version===VERSION&&Array.isArray((v as {records?:unknown}).records);}
export class CompassGoalExecutionContextStore {
 private readonly compass: CompassStore;
 constructor(compass: CompassStore){ this.compass = compass; }
 put(goalId:string,context:unknown[]):void{this.compass.updateActive(active=>{const e=active.find(isEnvelope)??{kind:KIND,version:VERSION,records:[]};const records=[...e.records.filter(r=>r.goalId!==goalId),{goalId,context:structuredClone(context),updatedAt:new Date().toISOString()}].slice(-MAX);return [...active.filter(x=>!isEnvelope(x)),{...e,records}];});}
 get(goalId:string):unknown[]{return this.getRecord(goalId)?.context??[];}
 getRecord(goalId:string):GoalExecutionContextRecord|null{
  const record=this.read().records.find(item=>item.goalId===goalId);return record?structuredClone(record):null;
 }
 private read():Envelope{return this.compass.getState().active.find(isEnvelope)??{kind:KIND,version:VERSION,records:[]};}
}
