// Cloudflare Workers Free daily allowances are shared across the account.
// The allocations below are planning warnings. They never deny commerce.
export const dailyLimits=Object.freeze({rowsRead:5000000,rowsWritten:100000});
export const databases=Object.freeze({
 dev:"2807c03b-b136-444c-b0a7-649a0a46fb78",
 qa:"3bd764a1-5b1e-4acb-a09b-0e3870120ae6",
 production:"0263ce42-a573-4d20-ac65-6f7a7b96abfe",
 preview:"fa0f0c20-4e8c-4979-8924-a9d8be205026"
});
export const dayOf=now=>new Date(now).toISOString().slice(0,10);
export const resetAt=now=>(Math.floor(now/86400000)+1)*86400000;
export const retrySeconds=now=>Math.max(1,Math.ceil((resetAt(now)-now)/1000));
export function quotaError(error){
 for(let e=error,i=0;e&&i<4;i++,e=e.cause){
  const text=String(e.message||e);
  if(/\bD1(?:_ERROR)?\b/i.test(text)&&/daily (?:row (?:read|write)|rows (?:read|written)) limit|daily.*quota/i.test(text))return true;
 }
 return false;
}
const empty=()=>({rowsRead:0,rowsWritten:0,readQueries:0,writeQueries:0});
const query="query Usage($accountTag:string!,$date:Date!){viewer{accounts(filter:{accountTag:$accountTag}){d1AnalyticsAdaptiveGroups(limit:10000,filter:{date_geq:$date,date_leq:$date}){dimensions{databaseId date} sum{rowsRead rowsWritten readQueries writeQueries}}}}}";
export function allocation(env={}){
 const dev=Number(env.BUILDZY_D1_DEV_PERCENT??25),qa=Number(env.BUILDZY_D1_QA_PERCENT??10);
 if(![dev,qa].every(n=>Number.isInteger(n)&&n>0)||dev+qa>=100)throw Error("Invalid DEV and QA allocation");
 return {dev,qa,reserve:100-dev-qa};
}
export function budget(usage,percent=100){
 const limit={rowsRead:dailyLimits.rowsRead*percent/100,rowsWritten:dailyLimits.rowsWritten*percent/100};
 const fraction=Math.max(usage.rowsRead/limit.rowsRead,usage.rowsWritten/limit.rowsWritten);
 return {...usage,limit,percent,level:fraction>=1?"exhausted":fraction>=0.9?"critical":fraction>=0.75?"warning":"normal"};
}
export function summarize(groups,now,env={}){
 if(!Array.isArray(groups)||groups.length>=10000)throw Error("Incomplete analytics response");
 const totals={account:empty(),dev:empty(),qa:empty(),reserve:empty()};
 const shares=allocation(env);
 for(const row of groups){
  const id=row?.dimensions?.databaseId;
  if(typeof id!=="string"||!id||row.dimensions.date!==dayOf(now))throw Error("Invalid analytics scope");
  const target=id===databases.dev?"dev":id===databases.qa?"qa":"reserve";
  for(const key of Object.keys(totals.account)){
   const value=row.sum?.[key];
   if(!Number.isSafeInteger(value)||value<0)throw Error("Incomplete analytics totals");
   totals[target][key]+=value;
   totals.account[key]+=value;
  }
 }
 if(!groups.length)throw Error("No analytics data for this UTC day");
 const result={date:dayOf(now),checkedAt:new Date(now).toISOString(),resetAt:new Date(resetAt(now)).toISOString()};
 for(const [key,usage] of Object.entries(totals))result[key]=budget(usage,shares[key]);
 return result;
}
export async function auditUsage(env,now=Date.now(),send=fetch){
 const accountTag=env.BUILDZY_D1_ACCOUNT_ID,token=env.BUILDZY_D1_ANALYTICS_TOKEN;
 if(!/^[a-f0-9]{32}$/i.test(accountTag||"")||!token)throw Error("D1 analytics is not configured");
 const response=await send("https://api.cloudflare.com/client/v4/graphql",{
  method:"POST",redirect:"error",signal:AbortSignal.timeout(5000),
  headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
  body:JSON.stringify({query,variables:{accountTag,date:dayOf(now)}})
 });
 if(!response.ok)throw Error("D1 analytics unavailable");
 const body=await response.json(),accounts=body?.data?.viewer?.accounts;
 if(body?.errors?.length||accounts?.length!==1)throw Error("D1 analytics response rejected");
 return summarize(accounts[0].d1AnalyticsAdaptiveGroups,now,env);
}
