// Compare independently persisted enumeration evidence without exposing transaction bodies.
// Recovery control remains in the original database. Missing or changed evidence blocks release.
const tables=[
["marketing_jobs",["store_id","id","channel","recipient","subject","message","due","status","kind","reference","error"],["id"]],
["design_schedule",["store_id","id","due","kind","payload","status","created","finished","error"],["id"]],
["supplier_api_credentials",["store_id","supplier_id","revision","iv","cipher"],["store_id","supplier_id"]],
["accounting_audit",["store_id","id","at","kind","status","detail"],["store_id","id"]],
["acquisition_spend",["store_id","id","date","source","campaign","amount","note"],["store_id","id"]],
["ad_spend_daily",["store_id","provider","account","date","currency","micros","observed_at"],["store_id","provider","account","date"]],
["ad_spend_campaign",["store_id","provider","account","date","campaign_id","campaign_name","currency","micros","pkr_minor","fx_rate","fx_date","fx_source","observed_at"],["store_id","provider","account","date","campaign_id"]],
["ad_spend_snapshots",["store_id","provider","account","date","observed_at","currency","fx_ready"],["store_id","provider","account","date"]],
["marketplace_read_credentials",["store_id","channel","revision","iv","cipher"],["store_id","channel"]],
["account_enum_runs",["store_id","channel","payout_id","connection","fingerprint","run_id","revision","phase","cursor","status","updated_at"],["store_id","channel","payout_id"]],
["account_enum_rows",["run_id","scope","id","body","amount","currency"],["run_id","scope","id"]],
["account_enum_tokens",["run_id","scope","token"],["run_id","scope","token"]],
["account_enum_done",["run_id","scope"],["run_id","scope"]],["account_enum_verify",["run_id","scope","last_id","sum","count","currency"],["run_id","scope"]]];
const enc=new TextEncoder(),hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join(""),fail=m=>{throw Object.assign(Error(m),{status:409});};
async function exists(db,name){return !!await db.prepare("SELECT 1 AS present FROM sqlite_master WHERE type='table' AND name=?").bind(name).first();}
export async function evidenceTasks(env){const out=[];for(const [table] of tables){const a=await exists(env.DB,table),b=await exists(env.RECOVERY_DB,table);if(a||b)out.push({kind:"IndependentEvidence",storeId:0,reference:table,table});}return out;}
async function page(db,table,columns,keys,last){const clause=last?" WHERE ("+keys.join(",")+") > ("+keys.map(()=>"?").join(",")+")":"";let q=db.prepare("SELECT "+columns.join(",")+" FROM "+table+clause+" ORDER BY "+keys.join(",")+" LIMIT 100");if(last)q=q.bind(...last);return (await q.all()).results;}
export async function observeIndependentEvidence(env,t,state=null){try{const spec=tables.find(x=>x[0]===t.table);if(!spec)fail("Unknown evidence table");const [table,columns,keys]=spec;if(!await exists(env.DB,table)||!await exists(env.RECOVERY_DB,table))fail("Independent evidence table missing");const last=state?.last||null,a=await page(env.DB,table,columns,keys,last),b=await page(env.RECOVERY_DB,table,columns,keys,last);if(a.length!==b.length)fail("Independent evidence row count differs");for(let i=0;i<a.length;i++){const x=columns.map(k=>a[i][k]),y=columns.map(k=>b[i][k]);if(JSON.stringify(x)!==JSON.stringify(y))fail("Independent evidence row differs");}const count=(state?.count||0)+a.length;if(a.length===100){const next=keys.map(k=>a[a.length-1][k]);if(JSON.stringify(next)===JSON.stringify(last))fail("Evidence cursor stalled");return {status:"Continue",continuation:{last:next,count}};}return {status:"Match",reason:"Independent evidence rows match ("+count+")"};}catch{return {status:"Review",reason:"Independent evidence missing, changed, or unreadable"};}}
