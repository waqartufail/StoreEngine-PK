// External operation reconciliation: compare immutable reservation identities,
// preserve live queue state, and never submit/retry a provider operation in recovery.
import {supplierCredentials,supplierRevision,readSupplierOrderEvidence} from "./supplierApi.mjs";
import {readTestTransferEvidence} from "./payoutAdapters.mjs";
import {marketplaceConnectionRevision} from "./marketplaceRead.mjs";
import {ebayOrderConnectionRevision} from "./marketplaceAdapters.mjs";
import {observations,observeMarketplaceOrder} from "./recoveryMarketplaceOrders.mjs";
import {observeGatewayRecovery} from "./recoveryGateway.mjs";
import {courierAdapter} from "./courierAdapters.mjs";
const list=x=>Array.isArray(x)?x:[],stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const valid=x=>typeof x==="string"&&x.length>0&&x.length<=180||Number.isSafeInteger(x)&&x>0;
const review=reason=>({status:"Review",reason}),match=reason=>({status:"Match",reason});
const writeRoots={amazonWrites:"amazon",tiktokWrites:"tiktok",darazJobs:"daraz",ebaySandboxWrites:"ebay"};
export const queueRoots=new Set([...Object.keys(writeRoots),"channelListingCreates","channelPricePolicies","ebayStockPolicies","courierFulfillment","metaCatalogSync","googleCatalogSync","supplierProcurement","growth","channelStockLedger","marketplaceOperationHistory","marketplaceExecutionHistory","marketplaceReplenishmentHistory"]);
const normalized=s=>String(s||"").trim().toLowerCase(),hasAttempt=r=>!!(r.attemptAt||r.lastAttempt||r.lastAttemptAt||r.api?.attemptAt||r.familyIndex>0||list(r.familyReceipts).length||r.reference||r.draftId);
const uncertain=new Set(["sending","review","api sending","api review","creating","checking","syncing","running"]);
const terminal=new Set(["accepted","cancelled","canceled","reviewed","disabled","within allocation","observed","match","matched","deducted","restored","draft created","group prepared","ordered","received","partially received","test transferred","verified","paid","failed","rejected","published","completed","sent","no change","skipped"]);
function rows(shop){
 const out=[],add=(type,id,row,channel="",connection="",context={})=>{out.push({type,id:String(id??""),row,channel,connection,...context});};
 for(const [root,ch] of Object.entries(writeRoots))for(const j of list(shop[root]))add(root,j.id,j,ch,j.connection);
 for(const root of ["channelListingCreates","channelPricePolicies","ebayStockPolicies","courierFulfillment"])for(const j of list(shop[root]))add(root,j.id,j,root==="ebayStockPolicies"?"ebay":j.channel,j.connection);
 for(const m of list(shop.channelReconciliation))for(const key of ["amazonDecrease","tiktokDecrease","darazStock"])if(m[key])add(key,m.id,m[key],m.channel,m.connectionRevision,{mapping:m});
 for(const [root,ch] of [["metaCatalogSync","meta"],["googleCatalogSync","google"]])for(const j of list(shop[root]?.entries))add(root,j.productId,j,ch,shop[root].connection);
 for(const j of list(shop.supplierProcurement?.orders))if(j.api)add("supplier",j.id,j,"supplier",j.api.connection);
 for(const j of list(shop.growth?.commissions))if(j.testPayout)add("affiliateTransfer",j.testPayout.id,j.testPayout,"stripe-connect",j.testPayout.revision,{orderId:j.orderId});
 for(const j of list(shop.channelStockLedger))add("stockLedger",String(j.channel)+":"+String(j.externalId),j,j.channel,j.connection);
 for(const j of list(shop.sandboxPayments))add("payment",j.id,j,j.adapterId,j.providerId);
 for(const o of list(shop.orders)){
 for(const j of list(o.gatewayRefundAttempts))add("refund",j.id,j,o.gatewayPayment?.adapterId,o.gatewayPayment?.providerId,{orderId:o.id});
 if(o.bookingAttempt||["Sending","Review"].includes(o.booking))add("booking",o.bookingAttempt||"order:"+o.id,{status:o.booking,tracking:o.tracking,courier:o.courier,bookingStarted:o.bookingStarted},o.courier,"",{orderId:o.id});
 }
 return out;
}
const key=j=>JSON.stringify([j.type,j.id]),operationRef=j=>j.type+":"+j.id;
function state(j){const r=j.row,v=normalized(r.status);
 if(!v)return "Invalid";
 if(j.type==="payment"){if(v==="paid")return "Receipt";if(["failed","cancelled"].includes(v))return "Closed";return "Uncertain";}
 if(j.type==="refund")return v==="verified"?"Receipt":"Uncertain";
 if(j.type==="booking")return v==="booked"&&r.tracking?"Receipt":"Uncertain";
 if(j.type==="supplier"&&v==="api queued"&&!hasAttempt(r))return "Queued";
 if(j.type==="affiliateTransfer")return v==="test transferred"&&r.reference?"Receipt":"Uncertain";
 if(uncertain.has(v)||v.includes("review")&&v!=="reviewed")return "Uncertain";
 if(["queued","pending","waiting","api queued"].includes(v)){if(j.type==="courierFulfillment"&&v==="queued"&&r.jobId)return "Linked";if(v==="queued"&&hasAttempt(r))return "Uncertain";return "Queued";}
 if(["reviewed","cancelled","canceled","disabled","failed","rejected"].includes(v))return "Closed";
 if(terminal.has(v))return "Receipt";
 return "Invalid";
}
function immutable(j){const r=j.row;switch(j.type){
 case "payment":return [r.id,r.providerId,r.adapterId,r.environment,r.amount,r.currency];
 case "refund":return [j.orderId,r.id,r.amount,r.prior,r.reason];
 case "booking":return [j.orderId,j.id,r.courier,r.bookingStarted];
 case "supplier":return [r.id,r.supplierId,r.supplierSku,r.quantity,r.currency,r.unitCost,r.warehouseId,r.api?.requestId];
 case "affiliateTransfer":return [j.orderId,r.id,r.amount,r.currency,r.destination,r.revision];
 case "stockLedger":return [r.channel,r.externalId,r.fingerprint,r.movements];
 case "courierFulfillment":return [r.channel,r.orderId,r.packageId,r.tracking,r.courier,r.lines,r.connection];
 default:return [j.channel,j.connection,r.kind,r.identity,r.input?.externalId,r.input?.orderId,r.orderId,r.packageId,r.input?.packageId,r.input?.tracking,r.productId,r.sku,r.input?.sku,r.createdAt];
 }}
function exclusive(j){const r=j.row;if(j.type==="payment"&&r.transactionId)return ["payment",r.providerId,r.environment,r.transactionId];if(j.type==="affiliateTransfer"&&r.reference)return ["transfer",r.reference];if(j.type==="booking"&&r.tracking)return ["shipment",normalized(r.courier).replace(/^dhl express$/,"dhl"),r.tracking];if(j.type==="supplier")return ["supplier",r.supplierId,r.api?.requestId||r.id];if(j.type==="refund")return ["refund",j.orderId,r.id];if(j.type==="courierFulfillment"&&state(j)!=="Closed")return ["fulfillment",normalized(r.courier),r.tracking];if(Object.hasOwn(writeRoots,j.type)&&r.kind==="shipment"&&state(j)!=="Closed"){const i=r.input||r;return ["marketplace-shipment",j.channel,j.connection,i.orderId||i.externalId,i.packageId||i.tracking];}return null;}
function inspect(shop){const jobs=rows(shop),map=new Map(),issues=[],keys=new Set();for(const j of jobs){const k=key(j),q=exclusive(j);if(!valid(j.id)||j.id==="undefined"||map.has(k))issues.push(operationRef(j)+": missing or duplicate operation ID");else map.set(k,j);if(q){const a=stable(q);if(keys.has(a))issues.push(operationRef(j)+": duplicate external operation identity");keys.add(a);}if(state(j)==="Invalid")issues.push(operationRef(j)+": unknown operation state");}return {map,issues};}
function recoverableReceipt(j,target){const r=j.row;if(state(j)!=="Receipt")return false;if(j.type==="payment")return r.status==="paid"&&!!r.captureId&&!!r.transactionId;if(j.type==="refund"){const o=list(target.orders).find(x=>x.id===j.orderId);return !!o?.gatewayPayment&&list(o.refunds).some(x=>x.id===r.id&&x.providerVerified===true)&&list(target.sandboxPayments).some(p=>p.orderId===o.id&&p.status==="paid"&&p.captureId===o.gatewayPayment.captureId);}if(j.type==="booking"){const o=list(target.orders).find(x=>x.id===j.orderId);return !!o?.tracking&&!!o.courierStatus&&o.booking==="Booked";}return false;}
function report(current,target,archive,{full=false}={}){
 const a=inspect(current),b=inspect(target),old=inspect(archive),tasks=[],summary=[],issue=(reference,reason)=>tasks.push({kind:"Review",storeId:target.id,reference,reason});
 for(const reason of [...new Set([...a.issues,...b.issues,...old.issues])])issue("Operation identity",reason);
 for(const [k,j] of old.map){const live=a.map.get(k),v=state(j);if(!live){if(full||v!=="Queued"&&v!=="Closed"&&!(recoverableReceipt(j,target)&&b.map.has(k))){issue(operationRef(j),"Historical external operation missing from live queue; reconcile original outcome before recovery.");summary.push({reference:operationRef(j),status:"Review",reason:"Missing original operation"});}else summary.push({reference:operationRef(j),status:"Not replayed",reason:"Historical queue is not reactivated"});continue;}
 if(stable(immutable(live))!==stable(immutable(j))){issue(operationRef(j),"Original external operation identity differs.");continue;}
 if(!full&&v==="Receipt"&&["Queued","Uncertain"].includes(state(live))){issue(operationRef(j),"A previously submitted operation is no longer terminal in the live queue; never replay it.");continue;}
 if(full&&stable(live.row)!==stable(j.row))issue(operationRef(j),"External operation checkpoint differs between databases.");
 }
 for(const [k,j] of b.map){const live=a.map.get(k),v=state(j),reference=operationRef(j);
 if(!live){if(!full&&recoverableReceipt(j,target)){summary.push({reference,status:"Provider evidence required",reason:"Original receipt must pass the existing capture/refund or shipment verification"});continue;}issue(reference,"Candidate introduces an external operation absent from the current queue.");continue;}
 if(stable(immutable(live))!==stable(immutable(j))||stable(live.row)!==stable(j.row)){issue(reference,"Recovery would overwrite a live external operation checkpoint.");continue;}
 if(v==="Invalid")continue;
 if(v==="Uncertain"){
 // In-flight payment checks without a completed capture remain locked in the
 // live tenant; unaffected ordinary pending sessions are not replayed.
 if(!full&&j.type==="payment"&&j.row.status==="pending"&&stable(live.row)===stable(j.row)&&!list(target.orders).some(o=>o.id===j.row.orderId&&o.paymentVerified===true)){summary.push({reference,status:"Preserved",reason:"Current pending payment remains under its existing verification flow"});continue;}
 issue(reference,"Uncertain external outcome; resolve through the original provider/operation review before recovery.");summary.push({reference,status:"Review",reason:"No automatic retry"});continue;
 }
 if(v==="Linked"){
 const linked=[...b.map.values()].filter(x=>writeRoots[x.type]===j.channel&&x.id===String(j.row.jobId));
 if(linked.length!==1||linked[0].connection!==j.connection||linked[0].row.kind!=="shipment"){issue(reference,"Courier fulfillment lacks a unique original marketplace queue receipt.");continue;}
 const input=linked[0].row.input||linked[0].row;if((input.orderId||input.externalId)!==j.row.orderId||input.tracking!==j.row.tracking||j.row.packageId&&input.packageId!==j.row.packageId){issue(reference,"Courier fulfillment queue identity differs.");continue;}
 }
 if(v==="Receipt"&&["supplier","affiliateTransfer"].includes(j.type))tasks.push({kind:"ExternalQueue",storeId:target.id,reference,queueKey:k});
 else if(v==="Receipt"&&j.type==="booking"&&!full&&!list(target.orders).some(o=>o.id===j.orderId&&o.tracking&&o.courierStatus))issue(reference,"Booked operation has incomplete tracking evidence.");
 else if(v==="Queued"&&j.channel&&j.connection&&["amazon","tiktok","ebay","daraz","supplier"].includes(j.channel))tasks.push({kind:"ExternalQueue",storeId:target.id,reference,queueKey:k});
 // Completed marketplace receipts are preserved as receipts, not proof that
 // an old desired price/listing remains the current provider state.
 summary.push({reference,status:v==="Queued"?"Preserved unsent":v==="Receipt"?"Receipt retained":v==="Linked"?"Linked queue retained":"Closed",reason:v==="Receipt"?"Original receipt kept; no write replay":"Original live state kept"});
 }
 if(full)for(const [k,j] of a.map)if(!b.map.has(k))issue(operationRef(j),"Live operation missing from recovered database.");
 return {tasks,summary};
}
export function externalQueueChecks(current,target,archive=target,options={}){return report(current,target,archive,options).tasks;}
export function externalQueueSummary(current,target,archive=target){const q=report(current,target,archive);return {total:q.summary.length,issues:q.tasks.filter(t=>t.kind==="Review").length,rows:q.summary.slice(0,100)};}
export async function observeExternalQueue(env,target,source,t,deps={}){
 try{const a=inspect(source),b=inspect(target),j=b.map.get(t.queueKey),prior=a.map.get(t.queueKey);if(a.issues.length||b.issues.length||!j||!prior||stable(j.row)!==stable(prior.row)||stable(immutable(j))!==stable(immutable(prior)))return review("External queue changed or duplicate identity");
 const v=state(j);
 if(j.type==="supplier"){const rev=await (deps.supplierRevision||supplierRevision)(env,source,j.row.supplierId);if(!rev||rev!==j.connection)return review("Supplier connection changed");if(v==="Queued")return match("Original unsent supplier reservation retained; no provider submission");if(v!=="Receipt")return review("Supplier outcome unresolved");const creds=await (deps.supplierCredentials||supplierCredentials)(env,source,j.row.supplierId,rev),result=await (deps.readSupplierOrderEvidence||readSupplierOrderEvidence)(creds,j.row,deps.fetcher||fetch);if(await (deps.supplierRevision||supplierRevision)(env,source,j.row.supplierId)!==rev||result.status!=="Match")return review("Supplier receipt or connection differs");return result;}
 if(j.type==="affiliateTransfer")return (deps.readTestTransferEvidence||readTestTransferEvidence)(env,source,j.row,deps.fetcher||fetch);
 if(v==="Queued"&&["amazon","tiktok","ebay","daraz"].includes(j.channel)){const lookup=j.channel==="ebay"?(deps.ebayOrderConnectionRevision||ebayOrderConnectionRevision):(deps.marketplaceConnectionRevision||marketplaceConnectionRevision),rev=await lookup(env,source,j.channel),recovered=await lookup({...env,DB:env.RECOVERY_DB||env.DB},target,j.channel);return rev&&rev===j.connection&&rev===recovered?match("Unsent queue reservation and seller connection match; no provider submission"):review("Queued operation seller connection changed");}
 return review("Unsupported external queue evidence");
 }catch{return review("External operation evidence unavailable or identity mismatch");}
}
