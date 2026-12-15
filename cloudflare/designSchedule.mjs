import {initTenantMaintenance} from "./tenantMaintenance.mjs";
import {safeStoreUrl} from "../checkout-service/advancedStore.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const table="CREATE TABLE IF NOT EXISTS design_schedule(id TEXT PRIMARY KEY,store_id TEXT NOT NULL,due INTEGER NOT NULL,kind TEXT NOT NULL,payload TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL,finished INTEGER,error TEXT)";
export async function scheduleAction(db,shop,method,b){await db.prepare(table).run();const id=String(shop.id);if(method==="GET"){const r=await db.prepare("SELECT id,due,kind,status,created,finished,error FROM design_schedule WHERE store_id=? ORDER BY created DESC LIMIT 100").bind(id).all();return {items:r.results,version:shop.version,draftRevision:shop.designRecovery?.revision??0};}if(b.action==="cancel"){const result=await db.prepare("UPDATE design_schedule SET status='Cancelled',finished=? WHERE id=? AND store_id=? AND status='Pending'").bind(Date.now(),String(b.id),id).run();if(result.meta.changes!==1)fail("Schedule unavailable or already processed. Refresh the list.",409);return {ok:true};}const due=Date.parse(b.due);if(!Number.isFinite(due)||due<Date.now()+60000||due>Date.now()+366*86400000)fail("Schedule between one minute and one year ahead.");if(!["banner","design"].includes(b.kind))fail("Invalid schedule type.");let payload;if(b.kind==="banner"){const url=safeStoreUrl(b.url);if(!url)fail("Use a valid HTTPS banner image.");payload={banner:url};}else{
  if(b.source==="draft"){
    if(b.expectedDraftRevision!==undefined&&b.expectedDraftRevision!==(shop.designRecovery?.revision??0))fail("Draft changed. Refresh before scheduling.",409);
  }else if(b.expectedVersion!==undefined&&b.expectedVersion!==shop.version)fail("Design changed. Refresh before scheduling.",409);
  const source=b.source==="draft"?shop.designRecovery?.draft?.layout:undefined;const layout=source===undefined?shop.brand.homepage?.layout||"{}":JSON.stringify(source);if(b.source==="draft"&&!source)fail("Save a design draft first.");if(typeof layout!=="string"||layout.length>48000)fail("Invalid layout snapshot.");JSON.parse(layout);payload={layout};}
 // Check the quota and identical pending requests in the same D1 statement.
 const job=crypto.randomUUID(),value=JSON.stringify(payload);
 const result=await db.prepare(`INSERT INTO design_schedule(id,store_id,due,kind,payload,status,created)
   SELECT ?,?,?,?,?,'Pending',?
   WHERE (SELECT count(*) FROM design_schedule WHERE store_id=? AND status='Pending')<20
   AND NOT EXISTS (SELECT 1 FROM design_schedule WHERE store_id=? AND status='Pending' AND due=? AND kind=? AND payload=?)`)
   .bind(job,id,due,b.kind,value,Date.now(),id,id,due,b.kind,value).run();
 if(result.meta.changes===1)return {id:job};
 const match=await db.prepare("SELECT id FROM design_schedule WHERE store_id=? AND due=? AND kind=? AND payload=? AND status='Pending' LIMIT 1").bind(id,due,b.kind,value).first();
 if(match)return {id:match.id};
 fail("Maximum 20 pending schedules.");
}
export async function runDesignSchedule(db,apply,withJob=null){await db.prepare(table).run();if(withJob)await initTenantMaintenance(db);const jobs=await db.prepare("SELECT * FROM design_schedule WHERE status='Pending' AND due<=?"+(withJob?" AND NOT EXISTS(SELECT 1 FROM tenant_maintenance m WHERE m.store_id=design_schedule.store_id AND m.enabled=1)":"")+" ORDER BY due LIMIT 3").bind(Date.now()).all();for(const job of jobs.results){const execute=async()=>{try{await apply(job,JSON.parse(job.payload));await db.prepare("UPDATE design_schedule SET status='Published',finished=? WHERE id=? AND status='Pending'").bind(Date.now(),job.id).run();}catch(e){if(e.status===400||e.status===404||e.status===403)await db.prepare("UPDATE design_schedule SET status='Failed',finished=?,error=? WHERE id=? AND status='Pending'").bind(Date.now(),String(e.message).slice(0,200),job.id).run();else console.error("Scheduled design retry",job.id,String(e.message));}};if(withJob)await withJob(job.store_id,execute);else await execute();}}
