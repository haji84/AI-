import type { GoalControllerDecision } from "./goal-controller-runtime.ts";
import type { ResidentExecutionAuthority, ResidentAuthoritySnapshot } from "./resident-execution-authority.ts";
import { assertResidentAuthority } from "./resident-execution-authority.ts";
import type { DevelopmentGoalRuntime } from "./compass-goal-execution-adapter.ts";
import { executeGoal } from "./resident-goal-executor.ts";
import { assertGoalContinuation } from "./work-run-state.ts";
import { resourceWaitExhausted } from "./development-resource-wait.ts";
import { ResidentExecutionStop } from "./resident-development-admission.ts";

export interface SharedResidentGoalBinding {
  authority: ResidentExecutionAuthority;
  runtimeFor(snapshot: ResidentAuthoritySnapshot): Promise<DevelopmentGoalRuntime>;
  /** Trusted device transport only. Delivery can wake the existing verifier,
   * never satisfy a criterion or write a Job outcome. */
  exchangeVerification?(input: {authority: ResidentExecutionAuthority; goalId: string; jobId: string; attempt: number}): Promise<{status:string}>;
  maxRuns?: number;
}

/** Scheduling for accepted decisions in the existing Broker. This creates no
 * Goal/intake, trigger, election or recurring task. The default callback keeps
 * the existing child process isolation; an explicit shared binding never calls it. */
export function createBrokerResidentGoalScheduling(input: {
  authority: ResidentExecutionAuthority;
  dispatchLocal(decision: GoalControllerDecision, context: unknown[]): Promise<boolean>;
}) {
  let binding: SharedResidentGoalBinding | undefined;
  const pending = new Set<string>();
  const schedule = (decision: GoalControllerDecision, context: unknown[] = []): Promise<boolean> => {
    const selected=binding,authority=selected?.authority??input.authority;
    if(authority.kind==="shared"&&!selected)throw Error("SHARED_BINDING_REQUIRED");
    if(decision.action!=="CONTINUE_GOAL"||!decision.goalId||pending.has(decision.goalId))return Promise.resolve(false);
    const goalId=decision.goalId;pending.add(goalId);
    return (async()=>{
      try{
        await authority.assertFence();const current=await authority.read(goalId);
        try{assertResidentAuthority(current);}catch(error){if(error instanceof ResidentExecutionStop)return false;throw error;}
        if(current.run.continuationWait){assertGoalContinuation(current.run.continuationWait);
          if(current.run.resourceWait)throw Error("GOAL_CONTINUATION_CONFLICTS_WITH_RESOURCE_WAIT");
          if(Date.now()<Date.parse(current.run.continuationWait.retryAt))return false;}
        if(current.run.resourceWait&&!resourceWaitExhausted(current.run.resourceWait,new Date())&&Date.now()<Date.parse(current.run.resourceWait.retryAt))return false;
        if(selected){
          const runtime=await selected.runtimeFor(current);
          // Runtime selection awaited host code; the runner independently rereads
          // canonical control/budget/fence before any work or result mutation.
          let remaining=selected.maxRuns??12;
          const run=async()=>{
            const outcome=await executeGoal({goalId,context,authority,runtime,maxRuns:remaining});
            remaining-=Math.max(1,outcome.reports?.length??1);
            return outcome;
          };
          let result=await run();
          // No writer is held while waiting. Each independently delivered
          // attempt can request one new read, never a spin on the same receipt.
          const delivered=new Set<string>();
          while(selected.exchangeVerification && result.reason==="verification_wait"){
            await authority.assertFence();
            const verifying=(await authority.persistence.jobs.getByGoal(goalId)).filter(job=>job.phase==="VERIFYING");
            const job=verifying[0];
            if(!job||verifying.length!==1||job.blockers.length)break;
            const attempt=job.attempts.length+1, key=JSON.stringify([job.jobId,attempt]);
            if(delivered.has(key))break;
            const latest=await authority.read(goalId);
            assertResidentAuthority(latest);
            if(latest.run.nextAction!=="verification_wait"||latest.run.blockers.length)break;
            const transfer=await selected.exchangeVerification({authority,goalId,jobId:job.jobId,attempt});
            if(transfer.status!=="DELIVERED_FOR_RESIDENT_CHECK"||remaining<=0)break;
            delivered.add(key);
            result=await run();
          }
          return result.executed&&result.reason!=="paused";
        }
        return await input.dispatchLocal(decision,context);
      }finally{pending.delete(goalId);}
    })();
  };
  return {schedule,isPending:(goalId:string)=>pending.has(goalId),get kind(){return binding?.authority.kind??input.authority.kind;},
    bindShared(next:SharedResidentGoalBinding){
      if(binding||pending.size)throw Error("RESIDENT_BINDING_ALREADY_ACTIVE");
      if(next.authority.kind!=="shared")throw Error("SHARED_AUTHORITY_REQUIRED");
      binding=Object.freeze({...next});
    },
  };
}
