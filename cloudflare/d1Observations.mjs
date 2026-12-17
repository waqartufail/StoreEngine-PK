import {bindingKey} from "./d1Metrics.mjs";
import {auditUsage,budget,dayOf,resetAt,allocation} from "./d1Budget.mjs";
const observations=new WeakMap();
function daily(env,environment,now){
 const db=bindingKey(env.DB);
 if(!observations.has(db))observations.set(db,new Map());
 const scopes=observations.get(db);
 const key=JSON.stringify([environment,env.BUILDZY_D1_ACCOUNT_ID,env.BUILDZY_D1_DEV_PERCENT,env.BUILDZY_D1_QA_PERCENT]);
 let current=scopes.get(key);
 if(current?.date!==dayOf(now)){
  current={date:dayOf(now),queries:0,measured:0,rowsRead:0,rowsWritten:0,requests:0,quotaHit:false};
  if(scopes.size>=8)scopes.delete(scopes.keys().next().value);
  scopes.set(key,current);
 }
 return current;
}
export function observe(env,environment,metrics,hit,now=Date.now()){
 if(!env.DB)return;
 const state=daily(env,environment,now);
 for(const k of ["queries","measured","rowsRead","rowsWritten"])state[k]+=metrics[k];
 state.requests++;
 if(hit)state.quotaHit=true;
}
// Aggregate telemetry only. No raw database IDs, credentials or tenant data.
export async function usageView(env,environment,now=Date.now(),send=fetch){
 const state=daily(env,environment,now);
 const configured=!!(env.BUILDZY_D1_ACCOUNT_ID&&env.BUILDZY_D1_ANALYTICS_TOKEN);
 if(configured&&(!state.next||now>=state.next)){
  state.next=now+300000;
  try{state.report=await auditUsage(env,now,send);state.failed=false;}
  catch{state.failed=true;}
 }
 const report=configured?state.report:null;
 const {queries,measured,requests,rowsRead,rowsWritten,quotaHit,date}=state;
 let share;
 try{share=allocation(env)[environment];}catch{share=undefined;}
 const observed={queries,measured,requests,rowsRead,rowsWritten};
 return {date,resetAt:new Date(resetAt(now)).toISOString(),quotaHit,
  source:report?state.failed?"stale":"analytics":configured?"unavailable":"unconfigured",
  checkedAt:report?.checkedAt??null,account:report?.account??null,
  environment:share&&report?report[environment]:null,
  observed:budget(observed,share)};
}
