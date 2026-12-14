import {bindingKey} from "./d1Metrics.mjs";
// DEV-099 outbound webhooks. Durable outbox committed with normal commerce writes.
// Never call tenant-controlled URLs except exact platform-approved HTTPS origins.
import {availableStock} from "../checkout-service/engine.mjs";
import {initTenantMaintenance} from "./tenantMaintenance.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const enc=new TextEncoder(),hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,"0")).join("");
const uuid=v=>typeof v==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
export const webhookTopics=["product.created","product.updated","product.deleted","inventory.updated","order.created","order.updated","order.cancelled","payment.verified","payment.refunded","support.created","support.updated","store.updated"];
const ddl=[
 "CREATE TABLE IF NOT EXISTS outbound_webhooks(id TEXT PRIMARY KEY,store_id INTEGER NOT NULL,name TEXT NOT NULL,url TEXT NOT NULL,topics TEXT NOT NULL,enabled INTEGER NOT NULL,revision INTEGER NOT NULL,secret_epoch TEXT NOT NULL,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS webhook_deliveries(id TEXT PRIMARY KEY,store_id INTEGER NOT NULL,subscription_id TEXT NOT NULL,subscription_revision INTEGER NOT NULL,event_id TEXT NOT NULL,topic TEXT NOT NULL,payload TEXT NOT NULL,status TEXT NOT NULL,attempts INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL,due_at INTEGER NOT NULL,claim TEXT,last_status INTEGER,last_error TEXT,finished_at INTEGER)",
 "CREATE TABLE IF NOT EXISTS webhook_attempts(id TEXT PRIMARY KEY,store_id INTEGER NOT NULL,delivery_id TEXT NOT NULL,attempt INTEGER NOT NULL,at INTEGER NOT NULL,http_status INTEGER,error TEXT,duration INTEGER NOT NULL)",
 "CREATE INDEX IF NOT EXISTS outbound_webhooks_store ON outbound_webhooks(store_id,enabled)",
 "CREATE INDEX IF NOT EXISTS webhook_deliveries_due ON webhook_deliveries(status,due_at)",
 "CREATE INDEX IF NOT EXISTS webhook_deliveries_store ON webhook_deliveries(store_id,created_at DESC)",
 "CREATE INDEX IF NOT EXISTS webhook_attempts_store ON webhook_attempts(store_id,at DESC)"];
const initialized=new WeakSet();
export async function initWebhooks(db){if(initialized.has(bindingKey(db)))return;await db.batch(ddl.map(s=>db.prepare(s)));initialized.add(bindingKey(db));}
const missing=e=>/no such table/i.test(String(e?.message||e));
export function approvedWebhookOrigins(env){return [...new Set(String(env.WEBHOOK_ALLOWED_ORIGINS||"").split(",").map(s=>s.trim()).filter(s=>{try{const u=new URL(s);return u.protocol==="https:"&&u.origin===s&&!u.port&&!u.username&&!u.password&&/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/.test(u.hostname)&&!/(?:^|\.)(?:localhost|local|internal|test|invalid|example|onion)$/.test(u.hostname);}catch{return false;}}))];}
export function validateWebhookUrl(env,value){if(typeof value!=="string"||value.length>1500)fail("Enter an approved HTTPS endpoint.");let u;try{u=new URL(value);}catch{fail("Enter an approved HTTPS endpoint.");}if(!approvedWebhookOrigins(env).includes(u.origin)||u.origin===env.PAGES_ORIGIN||u.hostname===env.CUSTOM_DOMAIN_API_HOST||u.username||u.password||u.hash||u.search||u.port)fail("Webhook origin must be explicitly approved by Executive. URL queries and fragments are not allowed.",403);return u.href;}
const master=env=>{const secret=env.WEBHOOK_SIGNING_SECRET;if(typeof secret!=="string"||secret.length<32)fail("Platform webhook signing is not configured.",503);return secret;};
async function hmac(key,value){const k=await crypto.subtle.importKey("raw",enc.encode(key),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return hex(await crypto.subtle.sign("HMAC",k,enc.encode(value)));}
export async function webhookSecret(env,row){return "whsec_"+await hmac(master(env),JSON.stringify(["buildzy:webhook:v1",row.store_id,row.id,row.secret_epoch]));}
export const signWebhook=(secret,timestamp,payload)=>hmac(secret,timestamp+"."+payload);
const view=r=>({id:r.id,name:r.name,url:r.url,topics:JSON.parse(r.topics),enabled:r.enabled===1,revision:r.revision,createdAt:r.created_at,updatedAt:r.updated_at});
const deliveryView=r=>({id:r.id,subscriptionId:r.subscription_id,eventId:r.event_id,topic:r.topic,status:r.status,attempts:r.attempts,createdAt:r.created_at,dueAt:r.due_at,httpStatus:r.last_status,error:r.last_error,finishedAt:r.finished_at});
const event=(shop,topic,data,at=Date.now())=>({id:crypto.randomUUID(),type:topic,apiVersion:"v1",createdAt:new Date(at).toISOString(),storeId:shop.id,data});
function enqueueStatement(db,deliveries){const raw=JSON.stringify(deliveries);if(enc.encode(raw).length>512000)fail("Webhook outbox batch too large; split the commerce operation.",413);return db.prepare("INSERT OR IGNORE INTO webhook_deliveries(id,store_id,subscription_id,subscription_revision,event_id,topic,payload,status,created_at,due_at) SELECT json_extract(j.value,'$.id'),s.store_id,s.id,s.revision,json_extract(j.value,'$.eventId'),json_extract(j.value,'$.topic'),json_extract(j.value,'$.payload'),'Queued',json_extract(j.value,'$.at'),json_extract(j.value,'$.at') FROM json_each(?) j JOIN outbound_webhooks s ON s.id=json_extract(j.value,'$.subscriptionId') AND s.store_id=json_extract(j.value,'$.storeId') AND s.revision=json_extract(j.value,'$.revision') AND s.enabled=1").bind(raw);}
function delivery(row,e,at){return {id:crypto.randomUUID(),subscriptionId:row.id,storeId:row.store_id,revision:row.revision,eventId:e.id,topic:e.type,payload:JSON.stringify(e),at};}
export async function manageWebhooks(env,shop,method,b={},now=Date.now()){
 const db=env.DB;await initWebhooks(db);const id=shop.id;
 if(method==="GET"){
  const rows=(await db.prepare("SELECT * FROM outbound_webhooks WHERE store_id=? ORDER BY created_at DESC").bind(id).all()).results;
  const history=(await db.prepare("SELECT id,subscription_id,event_id,topic,status,attempts,created_at,due_at,last_status,last_error,finished_at FROM webhook_deliveries WHERE store_id=? ORDER BY created_at DESC,id DESC LIMIT 100").bind(id).all()).results;
  const attempts=(await db.prepare("SELECT id,delivery_id,attempt,at,http_status,error,duration FROM webhook_attempts WHERE store_id=? ORDER BY at DESC,id DESC LIMIT 100").bind(id).all()).results;
  const stats=(await db.prepare("SELECT status,COUNT(*) AS count FROM webhook_deliveries WHERE store_id=? GROUP BY status").bind(id).all()).results;
  return {configured:typeof env.WEBHOOK_SIGNING_SECRET==="string"&&env.WEBHOOK_SIGNING_SECRET.length>=32,allowedOrigins:approvedWebhookOrigins(env),topics:webhookTopics,subscriptions:rows.map(view),deliveries:history.map(deliveryView),attempts,stats};
 }
 if(b.confirm!==true)fail("Confirm webhook change.");
 if(b.operation==="inspectDelivery"){if(!uuid(b.deliveryId))fail("Invalid delivery reference.");const row=await db.prepare("SELECT * FROM webhook_deliveries WHERE store_id=? AND id=?").bind(id,b.deliveryId).first();if(!row)fail("Delivery unavailable.",404);return {...deliveryView(row),payload:JSON.parse(row.payload)};}
 if(b.operation==="replay"||b.operation==="cancelDelivery"){
  if(!uuid(b.deliveryId))fail("Invalid delivery reference.");
  const row=await db.prepare("SELECT d.*,s.enabled,s.revision AS current_revision FROM webhook_deliveries d JOIN outbound_webhooks s ON s.id=d.subscription_id AND s.store_id=d.store_id WHERE d.id=? AND d.store_id=?").bind(b.deliveryId,id).first();
  if(!row)fail("Delivery unavailable.",404);
  if(b.operation==="cancelDelivery"){const result=await db.prepare("UPDATE webhook_deliveries SET status='Cancelled',finished_at=? WHERE id=? AND store_id=? AND status='Queued'").bind(now,row.id,id).run();if(result.meta?.changes!==1)fail("Only queued deliveries can be cancelled.",409);return {ok:true};}
  if(!row.enabled||row.current_revision!==row.subscription_revision||!["Failed","Delivered"].includes(row.status)||row.created_at<now-7*86400000)fail("Replay requires a current subscription and a completed delivery less than seven days old.",409);
  const count=await db.prepare("SELECT COUNT(*) AS n FROM webhook_deliveries WHERE subscription_id=? AND event_id=?").bind(row.subscription_id,row.event_id).first();if(count.n>=5)fail("Replay limit reached.",409);
  const newId=crypto.randomUUID();await db.prepare("INSERT INTO webhook_deliveries(id,store_id,subscription_id,subscription_revision,event_id,topic,payload,status,created_at,due_at) VALUES(?,?,?,?,?,?,?,'Queued',?,?)").bind(newId,id,row.subscription_id,row.subscription_revision,row.event_id,row.topic,row.payload,now,now).run();return {id:newId,eventId:row.event_id};
 }
 if(b.operation==="create"){
  master(env);const url=validateWebhookUrl(env,b.url);validateConfig(b);const count=await db.prepare("SELECT COUNT(*) AS n FROM outbound_webhooks WHERE store_id=?").bind(id).first();if(count.n>=10)fail("Maximum 10 subscriptions per store.",409);
  const row={id:crypto.randomUUID(),store_id:id,name:b.name.trim(),url,topics:JSON.stringify(b.topics),enabled:b.enabled?1:0,revision:1,secret_epoch:crypto.randomUUID(),created_at:now,updated_at:now};
  await db.prepare("INSERT INTO outbound_webhooks(id,store_id,name,url,topics,enabled,revision,secret_epoch,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(row.id,id,row.name,row.url,row.topics,row.enabled,row.revision,row.secret_epoch,now,now).run();return {subscription:view(row),secret:await webhookSecret(env,row)};
 }
 if(!uuid(b.id)||!integer(b.revision,1,Number.MAX_SAFE_INTEGER))fail("Invalid subscription reference.");
 const row=await db.prepare("SELECT * FROM outbound_webhooks WHERE id=? AND store_id=?").bind(b.id,id).first();if(!row||row.revision!==b.revision)fail("Subscription unavailable or changed.",409);
 if(b.operation==="test"){master(env);validateWebhookUrl(env,row.url);if(!row.enabled)fail("Enable the subscription first.",409);const e=event(shop,"webhook.test",{message:"Buildzy webhook test"},now),d=delivery(row,e,now);const queued=await enqueueStatement(db,[d]).run();if(queued.meta?.changes!==1)fail("Subscription changed before test was queued.",409);return {id:d.id,eventId:e.id};}
 if(b.operation==="delete"){if(row.enabled)fail("Disable the subscription before removing it.",409);const result=await db.prepare("DELETE FROM outbound_webhooks WHERE id=? AND store_id=? AND revision=? AND enabled=0").bind(row.id,id,row.revision).run();if(result.meta?.changes!==1)fail("Subscription changed.",409);await db.prepare("UPDATE webhook_deliveries SET status='Cancelled',finished_at=? WHERE subscription_id=? AND store_id=? AND status='Queued'").bind(now,row.id,id).run();return {ok:true};}
 if(!["update","rotate"].includes(b.operation))fail("Unknown webhook operation.");
 const next={...row,revision:row.revision+1,updated_at:now};if(b.operation==="rotate"){master(env);next.secret_epoch=crypto.randomUUID();}else{validateConfig(b);if(b.enabled){master(env);next.url=validateWebhookUrl(env,b.url);}else if(b.url!==row.url)next.url=validateWebhookUrl(env,b.url);next.name=b.name.trim();next.topics=JSON.stringify(b.topics);next.enabled=b.enabled?1:0;}
 const result=await db.prepare("UPDATE outbound_webhooks SET name=?,url=?,topics=?,enabled=?,revision=?,secret_epoch=?,updated_at=? WHERE id=? AND store_id=? AND revision=?").bind(next.name,next.url,next.topics,next.enabled,next.revision,next.secret_epoch,now,row.id,id,row.revision).run();if(result.meta?.changes!==1)fail("Subscription changed.",409);
 await db.prepare("UPDATE webhook_deliveries SET status='Cancelled',finished_at=?,last_error='Subscription configuration changed' WHERE subscription_id=? AND store_id=? AND subscription_revision<? AND status='Queued'").bind(now,row.id,id,next.revision).run();
 return {subscription:view(next),...(b.operation==="rotate"?{secret:await webhookSecret(env,next)}:{})};
}
function validateConfig(b){if(typeof b.name!=="string"||!b.name.trim()||b.name.trim().length>80||typeof b.enabled!=="boolean"||!Array.isArray(b.topics)||!b.topics.length||new Set(b.topics).size!==b.topics.length||b.topics.some(x=>!webhookTopics.includes(x)))fail("Check webhook name, event topics and status.");}
const product=p=>({id:p.id,version:p.version??0,name:p.name,sku:p.sku||"",price:p.price,salePrice:p.salePrice,published:p.published!==false,type:p.productType||"physical",category:p.category||""});
const inventory=(s,p)=>({id:p.id,stock:p.stock,available:p.variants?.length?p.variants.reduce((n,v)=>n+availableStock(s,p,v),0):availableStock(s,p),locations:p.warehouseStock||null,variants:(p.variants||[]).map(v=>({id:v.id,stock:v.stock,available:availableStock(s,p,v),locations:v.warehouseStock||null}))});
const order=o=>({id:o.id,orderNumber:o.orderNumber||String(o.id),status:o.status,total:o.total,country:o.country||"PK",paymentVerified:!!o.paymentVerified,booking:o.booking||null,courier:o.courier||null,tracking:o.tracking||null,refunds:(o.refunds||[]).filter(r=>r.providerVerified===true||r.status==="Recorded"||o.pos&&Number.isFinite(r.amount)).map(r=>({id:r.id,status:r.providerVerified===true?"Verified":r.status||"Recorded",amount:r.amount})),items:(o.items||[]).map(i=>({productId:i.productId??i.id,variantId:i.variantId||null,quantity:i.quantity,unitPrice:i.unitPrice}))});
const support=t=>({id:t.id,status:t.status,priority:t.priority,revision:t.revision});
const store=s=>({id:s.id,slug:s.slug,name:s.name,status:s.status,plan:s.plan});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function snap(s,topics){const wants=p=>topics.some(t=>t.startsWith(p));return {store:wants("store.")?store(s):null,products:wants("product.")?(s.products||[]).map(product):[],inventory:wants("inventory.")?(s.products||[]).map(p=>inventory(s,p)):[],orders:wants("order.")||wants("payment.")?(s.orders||[]).map(order):[],support:wants("support.")?(s.supportTickets||[]).map(support):[]};}
export async function captureWebhookState(db,state,loadedIds=null){
 let rows;try{if(loadedIds&&loadedIds.length===1)rows=(await db.prepare("SELECT id,store_id,revision,topics FROM outbound_webhooks WHERE enabled=1 AND store_id=?").bind(loadedIds[0]).all()).results;else rows=(await db.prepare("SELECT id,store_id,revision,topics FROM outbound_webhooks WHERE enabled=1").all()).results;}catch(e){if(missing(e))return [];throw e;}
 const out=[];for(const s of state.stores){if(loadedIds&&!loadedIds.includes(s.id))continue;const subscriptions=rows.filter(r=>r.store_id===s.id).map(r=>({...r,topics:JSON.parse(r.topics)}));if(!subscriptions.length)continue;const topics=[...new Set(subscriptions.flatMap(r=>r.topics))];out.push({id:s.id,subscriptions,topics,before:snap(s,topics)});}return out;
}
export function webhookChanges(before,after){
 const result=[];const emit=(topic,data)=>result.push({topic,data});if(!same(before.store,after.store)&&after.store)emit("store.updated",after.store);
 const diff=(old,rows,visit,deleted)=>{const map=new Map(old.map(x=>[x.id,x]));for(const x of rows){const prior=map.get(x.id);map.delete(x.id);visit(prior,x);}if(deleted)for(const prior of map.values())deleted(prior);};
 diff(before.products,after.products,(a,b)=>{if(!a)emit("product.created",b);else if(!same(a,b))emit("product.updated",b);},a=>emit("product.deleted",{id:a.id}));
 diff(before.inventory,after.inventory,(a,b)=>{if(!a||!same(a,b))emit("inventory.updated",b);});
 diff(before.orders,after.orders,(a,b)=>{if(!a)emit("order.created",b);else if(!same(a,b)){emit("order.updated",b);if(a.status!==b.status&&b.status==="Cancelled")emit("order.cancelled",b);}if(b.paymentVerified&&!a?.paymentVerified)emit("payment.verified",{id:b.id,total:b.total});const oldRefunds=new Set((a?.refunds||[]).map(r=>r.id));for(const refund of b.refunds)if(!oldRefunds.has(refund.id))emit("payment.refunded",{id:b.id,refund});});
 diff(before.support,after.support,(a,b)=>{if(!a)emit("support.created",b);else if(!same(a,b))emit("support.updated",b);});return result;
}
export function webhookOutboxStatements(db,captured,state,at=Date.now()){
 const rows=[];for(const c of captured){const s=state.stores.find(x=>x.id===c.id);if(!s)continue;for(const change of webhookChanges(c.before,snap(s,c.topics))){const subs=c.subscriptions.filter(r=>r.topics.includes(change.topic));if(!subs.length)continue;const e=event(s,change.topic,change.data,at);for(const r of subs)rows.push(delivery(r,e,at));}}
 return rows.length?[enqueueStatement(db,rows)]:[];
}
const retryDelays=[60000,300000,1800000,7200000,43200000];
export async function runWebhookDeliveries(env,{load,guard,fetcher=fetch,now=Date.now(),limit=8}){
 const db=env.DB;if(typeof env.WEBHOOK_SIGNING_SECRET!=="string"||env.WEBHOOK_SIGNING_SECRET.length<32)return;let due;
 try{const exists=await db.prepare("SELECT id FROM webhook_deliveries WHERE status IN ('Queued','Sending') AND due_at<=? LIMIT 1").bind(now).first();if(exists){await initTenantMaintenance(db);due=(await db.prepare("SELECT id,store_id FROM (SELECT d.id,d.store_id,d.due_at,ROW_NUMBER() OVER(PARTITION BY d.store_id ORDER BY d.due_at,d.id) AS priority FROM webhook_deliveries d WHERE d.status IN ('Queued','Sending') AND d.due_at<=? AND NOT EXISTS(SELECT 1 FROM tenant_maintenance m WHERE m.store_id=d.store_id AND m.enabled=1)) ORDER BY priority,due_at,id LIMIT ?").bind(now,Math.max(1,Math.min(10,limit))).all()).results;}else due=[];}catch(e){if(missing(e))return;throw e;}
 for(const candidate of due){try{await guard(candidate.store_id,async()=>{
  const claim=crypto.randomUUID(),row=await db.prepare("UPDATE webhook_deliveries SET status='Sending',claim=?,attempts=attempts+1,due_at=? WHERE id=? AND status IN ('Queued','Sending') AND due_at<=? RETURNING *").bind(claim,now+120000,candidate.id,now).first();if(!row)return;
  const start=Date.now();let status=null,error="",terminal=false,delivered=false;
  try{const sub=await db.prepare("SELECT * FROM outbound_webhooks WHERE id=? AND store_id=?").bind(row.subscription_id,row.store_id).first();if(!sub||!sub.enabled||sub.revision!==row.subscription_revision){error="Subscription configuration changed";terminal=true;}else if(row.created_at<now-7*86400000||row.attempts>6){error="Delivery retry window exhausted";terminal=true;}else if(!await load(row.store_id)){error="Store unavailable";terminal=true;}else{
    const current=await db.prepare("SELECT enabled,revision FROM outbound_webhooks WHERE id=? AND store_id=?").bind(sub.id,row.store_id).first();if(!current?.enabled||current.revision!==sub.revision)fail("Subscription configuration changed",409);
    const url=validateWebhookUrl(env,sub.url),timestamp=String(Math.floor(Date.now()/1000)),secret=await webhookSecret(env,sub),signature=await signWebhook(secret,timestamp,row.payload);
    const response=await fetcher(url,{method:"POST",redirect:"manual",signal:AbortSignal.timeout(6000),headers:{"Content-Type":"application/json","User-Agent":"Buildzy-Webhooks/1","X-Buildzy-Event":row.topic,"X-Buildzy-Event-Id":row.event_id,"X-Buildzy-Delivery-Id":row.id,"X-Buildzy-Timestamp":timestamp,"X-Buildzy-Signature":"v1="+signature},body:row.payload});status=response.status;try{await response.body?.cancel();}catch{}delivered=status>=200&&status<300;if(!delivered){error="HTTP "+status;terminal=status>=300&&status<500&&![408,425,429].includes(status);}
  }}catch(e){error=e?.status===403?"Endpoint no longer approved":e?.status===409?"Subscription configuration changed":"Delivery connection unavailable";terminal=[403,409].includes(e?.status);}
  const finished=Math.max(now,Date.now()),next=delivered?"Delivered":terminal||row.attempts>=6?"Failed":"Queued",delay=retryDelays[Math.min(row.attempts-1,retryDelays.length-1)];
  await db.batch([db.prepare("UPDATE webhook_deliveries SET status=?,due_at=?,last_status=?,last_error=?,finished_at=?,claim=NULL WHERE id=? AND claim=?").bind(next,next==="Queued"?finished+delay:finished,status,error||null,next==="Queued"?null:finished,row.id,claim),db.prepare("INSERT INTO webhook_attempts(id,store_id,delivery_id,attempt,at,http_status,error,duration) VALUES(?,?,?,?,?,?,?,?)").bind(claim,row.store_id,row.id,row.attempts,finished,status,error||null,Math.max(0,finished-start))]);
 });}catch{console.error("Webhook attempt could not be finalized");}}
 // Keep retained payloads and logs bounded in time. Do not purge active claims.
 await db.batch([db.prepare("DELETE FROM webhook_attempts WHERE id IN (SELECT id FROM webhook_attempts WHERE at<? ORDER BY at LIMIT 500)").bind(now-30*86400000),db.prepare("DELETE FROM webhook_deliveries WHERE id IN (SELECT id FROM webhook_deliveries WHERE created_at<? AND status IN ('Delivered','Failed','Cancelled') ORDER BY created_at LIMIT 500)").bind(now-30*86400000)]);
}
