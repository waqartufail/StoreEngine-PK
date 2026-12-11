// Tenant recovery observations are read-only, revision-bound and resumable.
// The candidate has no separate credentials: unchanged credentials are read from the live tenant.
import {marketplaceOrderChecks,observeMarketplaceOrder} from "./recoveryMarketplaceOrders.mjs";
import {marketplaceFinanceChecks,observeMarketplaceFinance} from "./recoveryMarketplaceFinance.mjs";
import {coverageChecks,observeCoverage} from "./recoveryMarketplaceCoverage.mjs";
import {recoveryBankChecks,observeRecoveryBank} from "./recoveryBank.mjs";
import {enumerationRecoveryTasks,observeTenantEnumeration} from "./tenantEnumerationRecovery.mjs";
import {observeRecoveryCheck} from "./recoveryReconciliation.mjs";
import {observeGatewayRecovery} from "./recoveryGateway.mjs";
import {externalQueueChecks,observeExternalQueue} from "./recoveryExternalQueues.mjs";
const fail=m=>{throw Object.assign(Error(m),{status:409});};
const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const nonempty=v=>Array.isArray(v)?v.length>0:v&&typeof v==="object"?Object.keys(v).length>0:!!v;
export const observedExternalKeys=new Set(["paymentProviders","sandboxPayments","amazonOrderObservations","otherOrderSync","channelFinanceSync","ebayPayoutReconciliation","darazPayouts","amazonFinance","accountPayoutObservations","bankIntegration","channelReconciliation","channelOrders"]);
export function tenantExternalTasks(current,archived,createdAt,independent=null,rawArchive=archived){
 const out=[],market=[...observedExternalKeys].filter(k=>/amazon|ebay|daraz|channel|otherOrder|payout/i.test(k)).some(k=>nonempty(current[k])||nonempty(archived[k]));
 const changedMappedStock=(archived.channelReconciliation||[]).some(m=>stable(current.products?.find(p=>p.id===m.productId))!==stable(archived.products?.find(p=>p.id===m.productId)));const actualMarketEvidence=["amazonOrderObservations","otherOrderSync","channelFinanceSync","accountPayoutObservations","channelOrders"].some(k=>nonempty(archived[k]));
 if(market&&([ ...observedExternalKeys].some(k=>k!=="sandboxPayments"&&k!=="paymentProviders"&&stable(current[k])!==stable(archived[k]))||changedMappedStock&&actualMarketEvidence)){out.push(...marketplaceOrderChecks(current,archived),...marketplaceFinanceChecks(current,archived),...coverageChecks(current,archived,createdAt));}
 if(stable(current.bankIntegration)!==stable(archived.bankIntegration)||stable(current.accountPayoutObservations)!==stable(archived.accountPayoutObservations)||stable(current.ebayPayoutReconciliation)!==stable(archived.ebayPayoutReconciliation)||stable(current.darazPayouts)!==stable(archived.darazPayouts))out.push(...recoveryBankChecks(current,archived));
 for(const row of archived.channelReconciliation||[]){const old=current.channelReconciliation?.find(x=>x.id===row.id),liveProduct=current.products?.find(p=>p.id===row.productId),nextProduct=archived.products?.find(p=>p.id===row.productId);if(stable(old)===stable(row)&&stable(liveProduct)===stable(nextProduct))continue;if(!row.id||!row.connectionRevision)out.push({kind:"Review",reference:"Inventory mapping",reason:"Marketplace inventory mapping identity incomplete"});else out.push({kind:"Inventory",storeId:archived.id,reference:String(row.id)});}
 const shipments=new Map();for(const row of archived.orders||[]){if(row.tracking){const k=String(row.courier).trim().toLowerCase().replace(/^dhl express$/,"dhl")+":"+row.tracking.trim(),ids=shipments.get(k)||[];ids.push(row.id);shipments.set(k,ids);}}
 for(const row of archived.orders||[]){const previous=current.orders.find(x=>x.id===row.id);if(stable(previous)===stable(row)||!row.tracking)continue;if((shipments.get(String(row.courier).trim().toLowerCase().replace(/^dhl express$/,"dhl")+":"+row.tracking.trim())||[]).length!==1||row.booking!=="Booked"||!row.courierStatus)out.push({kind:"Review",reference:String(row.id),reason:"Changed shipment has incomplete tracking evidence"});else out.push({kind:"Courier",storeId:archived.id,reference:String(row.id)});}
 for(const row of archived.orders||[]){const before=current.orders.find(o=>o.id===row.id);if(stable(before)===stable(row))continue;if(row.gatewayPayment&&!(archived.sandboxPayments||[]).some(p=>p.orderId===row.id&&p.transactionId===row.gatewayPayment.tracker&&p.captureId===row.gatewayPayment.captureId))out.push({kind:"Review",reference:String(row.id),reason:"Gateway order has no matching capture session"});}
 // Existing paid sessions also need proof; changed/missing orders are checked again at publication.
 for(const p of archived.sandboxPayments||[]){const old=current.sandboxPayments?.find(q=>q.id===p.id),o=archived.orders.find(q=>q.id===p.orderId),before=current.orders.find(q=>q.id===p.orderId);if(stable(old)===stable(p)&&stable(o)===stable(before))continue;if(p.status==="paid"&&p.captureId&&p.transactionId)out.push({kind:"Payment",reference:String(p.id)});else if(!["failed","cancelled"].includes(p.status))out.push({kind:"Review",reference:String(p.id),reason:"Unresolved payment session"});}
 out.push(...enumerationRecoveryTasks(archived,independent),...externalQueueChecks(current,archived,rawArchive));
 if(out.length>1000)fail("External recovery check capacity exceeded.");
 return out;
}
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(stable(value)))),x=>x.toString(16).padStart(2,"0")).join("");
async function init(db){await db.prepare("CREATE TABLE IF NOT EXISTS workspace_tenant_external_recovery(id TEXT PRIMARY KEY,revision INTEGER NOT NULL,task_hash TEXT NOT NULL,cursor INTEGER NOT NULL,total INTEGER NOT NULL,version INTEGER NOT NULL,status TEXT NOT NULL,progress TEXT NOT NULL,reason TEXT NOT NULL,started_at INTEGER NOT NULL,updated_at INTEGER NOT NULL)").run();}
function view(r,tasks){const total=tasks.length,current=tasks[r?.cursor||0],last=r?.cursor>0?tasks[r.cursor-1]:null,describe=t=>t?{kind:t.kind,reference:String(t.reference||"").slice(0,160)}:null;const cursor=r?.cursor||0,rows=tasks.map((t,position)=>({...describe(t),position,status:position<cursor?"Matched":position===cursor&&r?.status==="Review"?"Review":position===cursor&&r?.status==="Running"?"Running":"Pending",reason:position===cursor&&r?.status==="Review"?r.reason:t.kind==="Review"?String(t.reason||"").slice(0,300):""}));const detail={rows,version:r?.version??null,retryAllowed:r?.status==="Review"&&current?.kind!=="Review"&&Date.now()-r.started_at<60*60000,requiresNewCandidate:r?.status==="Review"&&current?.kind==="Review"};return r?{...detail,status:r.status,cursor:r.cursor,total:r.total,reason:r.reason,updatedAt:r.updated_at,startedAt:r.started_at,expiresAt:Math.min(r.started_at+60*60000,r.updated_at+15*60000),current:describe(current),lastCompleted:describe(last)}:{...detail,status:total?"Not started":"Matched",cursor:0,total,reason:"",current:describe(current),lastCompleted:null};}
export async function tenantExternalStatus(db,r,tasks){await init(db);const row=await db.prepare("SELECT * FROM workspace_tenant_external_recovery WHERE id=?").bind(r.id).first();if(!row||row.revision!==r.expected_revision||row.task_hash!==await hash(tasks))return view(null,tasks);return view(row,tasks);}
export async function assertTenantExternal(db,r,tasks,now=Date.now()){
 if(!tasks.length)return;
 const v=await tenantExternalStatus(db,r,tasks);if(v.status!=="Matched"||v.cursor!==tasks.length||now-v.updatedAt>15*60000||now-v.startedAt>60*60000)fail("Complete fresh tenant external reconciliation before publication.");
}
async function observe(env,current,archived,t,progress){
 if(t.kind==="Review")return {status:"Review",reason:t.reason};
 const local={...env,RECOVERY_DB:env.DB};
 if(t.kind==="ExternalQueue")return observeExternalQueue(local,archived,current,t);
 if(t.kind==="TenantEnumeration")return observeTenantEnumeration(local,current,t,progress);
 if(["Inventory","Courier"].includes(t.kind))return observeRecoveryCheck(local,archived,current,t);
 if(t.kind==="Payment")return observeGatewayRecovery(local,archived,current,archived.sandboxPayments.find(p=>String(p.id)===t.reference),{requireRefundIdentities:true});
 if(t.kind==="MarketplaceOrder")return observeMarketplaceOrder(local,archived,current,t,{},progress);
 if(["MarketplaceFinance","MarketplaceFinanceLegacy","MarketplacePayout"].includes(t.kind))return observeMarketplaceFinance(local,archived,current,t,{},progress);
 if(t.kind==="RecoveryBank")return observeRecoveryBank(local,archived,current,t,progress);
 if(["MarketplaceDiscovery","MarketplacePayoutDiscovery"].includes(t.kind))return observeCoverage(local,archived,current,t,progress);
 return {status:"Review",reason:"Unsupported reconciliation check"};
}
export async function advanceTenantExternal(env,r,current,archived,tasks,{restart=false,retry=false,expectedVersion=null,observeCheck=observe}={}){
 const db=env.DB;await init(db);if(!tasks.length)return view(null,tasks);
 const fingerprint=await hash(tasks),now=Date.now();
 let row=await db.prepare("SELECT * FROM workspace_tenant_external_recovery WHERE id=?").bind(r.id).first();
 if(retry){if(restart||!row||row.version!==expectedVersion||row.status!=="Review"||row.task_hash!==fingerprint||row.revision!==r.expected_revision||tasks[row.cursor]?.kind==="Review"||now-row.started_at>=60*60000)fail("Discrepancy changed or requires a fresh candidate; refresh.");const changed=await db.prepare("UPDATE workspace_tenant_external_recovery SET status='Running',version=version+1 WHERE id=? AND version=? AND status='Review' AND EXISTS(SELECT 1 FROM workspace_meta WHERE id=1 AND revision=?) AND EXISTS(SELECT 1 FROM workspace_transactional_recovery WHERE id=? AND status='Quarantined') RETURNING id").bind(r.id,row.version,r.expected_revision,r.id).first();if(!changed)fail("Recovery changed; refresh.");}
 else if(!row){await db.prepare("INSERT OR IGNORE INTO workspace_tenant_external_recovery VALUES(?,?,?,0,?,0,'Running','','',?,?)").bind(r.id,r.expected_revision,fingerprint,tasks.length,now,now).run();}
 else if(restart===true){await db.prepare("UPDATE workspace_tenant_external_recovery SET revision=?,task_hash=?,cursor=0,total=?,version=version+1,status='Running',progress='',reason='',started_at=?,updated_at=? WHERE id=? AND version=? AND EXISTS(SELECT 1 FROM workspace_transactional_recovery WHERE id=? AND status='Quarantined')").bind(r.expected_revision,fingerprint,tasks.length,now,now,r.id,row.version,r.id).run();}
 row=await db.prepare("SELECT * FROM workspace_tenant_external_recovery WHERE id=?").bind(r.id).first();
 if(!row||row.task_hash!==fingerprint||row.revision!==r.expected_revision||row.total!==tasks.length)fail("Recovery reconciliation scope changed.");
 if(row.status!=="Running")return view(row,tasks);
 if(now-row.started_at>60*60000)fail("Reconciliation expired; restart external checks.");
 let result;try{result=await observeCheck(env,current,archived,tasks[row.cursor],row.progress?JSON.parse(row.progress):null);}catch{result={status:"Review",reason:"Provider check unavailable"};}
 const cursor=row.cursor+(result.status==="Match"?1:0),status=result.status==="Match"?(cursor===tasks.length?"Matched":"Running"):result.status==="Continue"?"Running":"Review";
 const progress=result.status==="Continue"?JSON.stringify(result.continuation):result.status==="Review"?row.progress:"";
 if(new TextEncoder().encode(progress).length>60000)fail("Provider continuation exceeds safe storage capacity.");
 const saved=await db.prepare("UPDATE workspace_tenant_external_recovery SET cursor=?,version=version+1,status=?,progress=?,reason=?,updated_at=? WHERE id=? AND version=? AND EXISTS(SELECT 1 FROM workspace_meta WHERE id=1 AND revision=?) AND EXISTS(SELECT 1 FROM workspace_transactional_recovery WHERE id=? AND status='Quarantined') RETURNING id").bind(cursor,status,progress,String(result.reason||"").slice(0,300),Date.now(),r.id,row.version,r.expected_revision,r.id).first();
 if(!saved)fail("Workspace or reconciliation changed; inspect candidate again.");
 return tenantExternalStatus(db,r,tasks);
}
