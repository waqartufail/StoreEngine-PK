import {replenishmentPlan,plannedQuantity,recordReplenishment,samePlan} from "./marketplaceReplenishment.mjs";
// Existing MFN listings only. Automatic quantity sync is decrease-only,
// explicitly capped per SKU. Shipping is an approved, actual handover, not booking.
// Accepted writes never imply delivery, payment, or a fully published listing.
import {channelReservationLimit} from "../checkout-service/channelReservations.mjs";
import {amazonToken} from "./amazonChannelSync.mjs";
import {amazonOrderRead} from "./amazonOrderRead.mjs";
import {reconciliationView} from "./channelReconciliation.mjs";
import {providerOrderView} from "./channelOperations.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const hosts={na:"https://sellingpartnerapi-na.amazon.com",eu:"https://sellingpartnerapi-eu.amazon.com",fe:"https://sellingpartnerapi-fe.amazon.com"};
const opt=()=>({redirect:"manual",signal:AbortSignal.timeout(12000)});
const str=(x,n=100)=>typeof x==="string"&&x.length>0&&x.length<=n&&/^[\x20-\x7e]+$/.test(x);
const qty=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000;
const list=shop=>shop.amazonWrites??=[];
function mapping(shop,id,connection){const r=reconciliationView(shop).rows.find(x=>x.id===id);if(!r||!r.current||r.channel!=="amazon"||r.location!=="DEFAULT"||r.connectionRevision!==connection||r.listingId!==r.externalSku)fail("Map an Amazon seller-fulfilled DEFAULT stock row first.",409);return r;}

// Quantities may be split across packages; aggregate allocations must not exceed ordered units.
// Unknown historical packages
// and uncertain submissions block further writes rather than guessing.
function validShipmentQuantities(original,prior,lines){if(!Array.isArray(lines)||!lines.length||new Set(lines.map(i=>i.orderItemId)).size!==lines.length)return false;const used=new Map();for(const i of [...prior.flatMap(p=>p.items||[]),...lines]){if(!qty(i.quantity)||!i.quantity)return false;const n=(used.get(i.orderItemId)||0)+i.quantity;if(!original.some(z=>z.id===i.orderItemId&&z.quantity>=n))return false;used.set(i.orderItemId,n);}return true;}
const lineSet=items=>JSON.stringify(items.map(i=>[i.orderItemId??i.id,i.quantity]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))));
const ref=j=>String(j.input.packageReferenceId||"1");
const liveJobs=(shop,orderId)=>list(shop).filter(j=>j.kind==="shipment"&&j.input.externalId===orderId&&j.status!=="Cancelled");
function shipmentState(shop,o,connection,excludeId=null){
 if(!o||o.fulfilledBy!=="MERCHANT"||!["UNSHIPPED","PARTIALLY_SHIPPED"].includes(o.status)||o.itemsTruncated||o.packagesTruncated||o.programs?.length||!Array.isArray(o.items)||!o.items.length||o.items.some(i=>!str(i.id,150)||!qty(i.quantity)||!i.quantity||i.programs?.length)||new Set(o.items.map(i=>i.id)).size!==o.items.length||!Array.isArray(o.packages))return null;
 const jobs=liveJobs(shop,o.externalId).filter(j=>j.id!==excludeId);
 if(jobs.some(j=>j.connection!==connection||["Review","Reviewed","Sending"].includes(j.status)))return null;
 const accepted=jobs.filter(j=>j.status==="Accepted"),queued=jobs.filter(j=>j.status==="Queued");
 if(o.status==="PARTIALLY_SHIPPED"&&!accepted.length)return null;
 if(o.packages.some(p=>!accepted.some(j=>ref(j)===p.id&&j.input.tracking===p.tracking)))return null;
 // A fresh provider observation must confirm every previous accepted
 // package before another package can be submitted.
 const observed=accepted.every(j=>o.packages.some(p=>p.id===ref(j)&&p.tracking===j.input.tracking));
 const used=new Map();
 for(const j of [...accepted,...queued])for(const i of j.input.items||[]){const original=o.items.find(x=>x.id===i.orderItemId),n=(used.get(i.orderItemId)||0)+i.quantity;if(!original||!qty(i.quantity)||!i.quantity||n>original.quantity)return null;used.set(i.orderItemId,n);}
 return {items:o.items.map(i=>({...i,orderedQuantity:i.quantity,quantity:i.quantity-(used.get(i.id)||0)})).filter(i=>i.quantity>0),observed,accepted,queued};
}

export function amazonWriteView(shop,connection){
 const mappings=reconciliationView(shop).rows.filter(r=>r.channel==="amazon"&&r.location==="DEFAULT"&&r.connectionRevision===connection&&r.current).map(r=>({id:r.id,name:r.current.name,sku:r.externalSku,stock:r.current.stock,auto:r.amazonDecrease||null}));
 return {connected:!!connection,mappings,orders:providerOrderView(shop,connection).rows.flatMap(o=>{const x=shipmentState(shop,o,connection);return x&&x.items.length?[{id:o.externalId,items:x.items,status:o.status,acceptedPackages:x.accepted.length,queuedPackages:x.queued.length,previousPackagesObserved:x.observed}]:[];}),jobs:(shop.amazonWrites||[]).filter(x=>x.connection===connection).map(({connection,...x})=>x)};
}
export function configureAmazonDecrease(shop,b,connection){
 const r=mapping(shop,b.mappingId,connection),row=shop.channelReconciliation.find(x=>x.id===r.id);if(row.amazonDecrease?.status==="Sending")fail("Stock submission is in progress or uncertain. Check Seller Central before changing it.",409);if(typeof b.enabled!=="boolean"||b.enabled&&(!qty(b.cap)||b.confirm!==true))fail("Confirm the maximum allocated stock.");
 row.amazonDecrease={enabled:b.enabled,cap:b.enabled?b.cap:0,lastAttempt:null,status:b.enabled?"Pending":"Disabled"};return amazonWriteView(shop,connection);
}
export function nextDecrease(shop,connection,now=Date.now()){
 const rows=reconciliationView(shop).rows.filter(r=>r.channel==="amazon"&&r.location==="DEFAULT"&&r.connectionRevision===connection&&r.current&&r.amazonDecrease?.enabled&&!["Review","Sending"].includes(r.amazonDecrease.status)&&(!r.amazonDecrease.lastAttempt||now-Date.parse(r.amazonDecrease.lastAttempt)>=3600000));
 const r=rows.sort((a,b)=>String(a.amazonDecrease.lastAttempt||"").localeCompare(String(b.amazonDecrease.lastAttempt||"")))[0];return r?{id:r.id,connection,version:r.current.version,...replenishmentPlan(shop,"amazon",r.id,connection,Math.min(channelReservationLimit(shop,"amazon",connection,r.productId,r.variantId,r.current.stock,r.id),r.amazonDecrease.cap),now),sku:r.externalSku,previous:r.amazonDecrease.lastAttempt}:null;
}
export function reserveDecrease(shop,expected,connection,now=new Date().toISOString()){const n=nextDecrease(shop,connection,Date.parse(now));if(!n||JSON.stringify(n)!==JSON.stringify(expected))return null;const r=shop.channelReconciliation.find(x=>x.id===n.id);r.amazonDecrease.lastAttempt=now;r.amazonDecrease.status="Sending";return {...n,attemptAt:now};}
export function decreaseStillValid(shop,attempt){try{const r=mapping(shop,attempt.id,attempt.connection);return r.amazonDecrease?.enabled&&r.amazonDecrease.lastAttempt===attempt.attemptAt&&r.amazonDecrease.status==="Sending"&&r.current.version===attempt.version&&samePlan(shop,"amazon",r.id,attempt.connection,Math.min(channelReservationLimit(shop,"amazon",attempt.connection,r.productId,r.variantId,r.current.stock,r.id),r.amazonDecrease.cap),attempt);}catch{return false;}}
export function finishDecrease(shop,attempt,result){const r=shop.channelReconciliation?.find(x=>x.id===attempt.id);if(r?.connectionRevision===attempt.connection&&r.amazonDecrease?.lastAttempt===attempt.attemptAt){r.amazonDecrease.status=result.status;r.amazonDecrease.reference=result.reference||"";r.amazonDecrease.lastQuantity=result.quantity??null;recordReplenishment(shop,"amazon",attempt.id,attempt,result);}}
async function listing(c,sku,access,fetcher){if(!Object.hasOwn(hosts,c.region)||!str(sku,80))fail("Invalid listing identity.");const u=new URL(hosts[c.region]+"/listings/2021-08-01/items/"+encodeURIComponent(c.sellerId)+"/"+encodeURIComponent(sku));u.searchParams.set("marketplaceIds",c.marketplaceId);u.searchParams.set("includedData","summaries,attributes,offers,fulfillmentAvailability");const res=await fetcher(u.href,{...opt(),headers:{"x-amz-access-token":access,"User-Agent":"Buildzy/1.0"}});if(!res.ok)fail("Listing read failed.",502);const data=await res.json();if(data.sku!==sku||!data.summaries?.some(x=>x.marketplaceId===c.marketplaceId))fail("Listing identity mismatch.",502);return {u,data};}
async function patch(c,sku,u,access,patches,fetcher){u.searchParams.delete("includedData");const r=await fetcher(u.href,{...opt(),method:"PATCH",headers:{"x-amz-access-token":access,"User-Agent":"Buildzy/1.0","Content-Type":"application/json"},body:JSON.stringify({productType:"PRODUCT",patches})});if(!r.ok)return {status:"Review"};const data=await r.json();return data.sku===sku&&data.status==="ACCEPTED"&&str(data.submissionId,200)?{status:"Accepted",reference:data.submissionId}:{status:"Review"};}
export async function writeDecrease(c,attempt,fetcher=fetch,guard=async()=>true){
 const access=await amazonToken(c,fetcher),{u,data}=await listing(c,attempt.sku,access,fetcher);
 const entries=(data.fulfillmentAvailability||[]).filter(x=>x.fulfillmentChannelCode==="DEFAULT");if(entries.length!==1||!qty(entries[0].quantity)||!qty(attempt.maximum))return {status:"Review"};
 const current=entries[0].quantity,target=plannedQuantity(current,attempt);if(target===null)return {status:"Review"};if(target===current)return {status:"Within allocation",quantity:current,previous:current};
 if(!await guard())return {status:"Review"};
 const r=await patch(c,attempt.sku,u,access,[{op:"merge",path:"/attributes/fulfillment_availability",value:[{fulfillment_channel_code:"DEFAULT",marketplace_id:c.marketplaceId,quantity:target}]}],fetcher);return {...r,quantity:target,previous:current};
}
const price=v=>typeof v==="string"&&/^\d{1,9}(?:\.\d{1,2})?$/.test(v)&&Number(v)>0;
export function queueAmazonWrite(shop,b,connection){
 if(!connection||b.confirm!==true||!["price","shipment"].includes(b.kind))fail("Connect Amazon and confirm the exact operation.",409);
 const jobs=list(shop);if(jobs.length>=100)fail("Review the existing queue first (100 operations).",409);
 let input;
 if(b.kind==="price"){const r=mapping(shop,b.mappingId,connection);if(!price(b.price)||!price(b.expectedPrice)||typeof b.currency!=="string"||!/^[A-Z]{3}$/.test(b.currency))fail("Enter current and new prices in the listing currency.");input={mappingId:r.id,sku:r.externalSku,price:b.price,expectedPrice:b.expectedPrice,currency:b.currency};}
 else{const order=providerOrderView(shop,connection).rows.find(o=>o.externalId===b.externalId);const state=shipmentState(shop,order,connection);if(!state||!state.items.length)fail("Choose a verified merchant-fulfilled order with unallocated lines; reconcile prior shipments first.",409);
 if(!str(b.carrier,50)||!str(b.tracking,120)||!str(b.service,80)||typeof b.shipDate!=="string"||!Number.isFinite(Date.parse(b.shipDate))||Date.parse(b.shipDate)>Date.now()||Date.now()-Date.parse(b.shipDate)>7*86400000)fail("Enter actual carrier code, service, tracking and handover date.");
 if(b.carrier==="Other"&&!str(b.carrierName,80))fail("Enter the carrier name.");
 const ids=b.lineIds===undefined?state.items.map(i=>i.id):b.lineIds;
 const selected=b.lines===undefined?(Array.isArray(ids)?ids.map(id=>({orderItemId:id,quantity:state.items.find(i=>i.id===id)?.quantity})):[]):b.lines;
 if(!Array.isArray(selected)||!selected.length||selected.length>100||new Set(selected.map(i=>i?.orderItemId)).size!==selected.length||selected.some(i=>!i||!qty(i.quantity)||!i.quantity||!state.items.some(z=>z.id===i.orderItemId&&z.quantity>=i.quantity)))fail("Choose positive package quantities within remaining order units.",409);
 const historical=list(shop).filter(j=>j.kind==="shipment"&&j.input.externalId===order.externalId);
 if(historical.some(j=>j.status!=="Cancelled"&&j.input.tracking===b.tracking))fail("Tracking already used for this order.",409);
 const number=Math.max(0,...historical.map(j=>Number(ref(j))||0))+1;
 input={externalId:order.externalId,packageReferenceId:String(number),carrier:b.carrier,carrierName:b.carrier==="Other"?b.carrierName:"",tracking:b.tracking,service:b.service,shipDate:new Date(b.shipDate).toISOString(),items:selected.map(i=>({orderItemId:i.orderItemId,quantity:i.quantity})),orderItems:order.items.map(i=>({orderItemId:i.id,quantity:i.quantity}))};
 }
 if(b.kind==="price"&&jobs.some(j=>j.connection===connection&&j.kind===b.kind&&j.input.sku===input.sku&&["Queued","Sending","Review"].includes(j.status)))fail("An operation for this identity is already queued or requires review.",409);
 jobs.push({id:crypto.randomUUID(),connection,kind:b.kind,input,status:"Queued",createdAt:new Date().toISOString(),reference:""});return amazonWriteView(shop,connection);
}
export function reviewAmazonWrite(shop,b,connection){if(b.confirm!==true)fail("Verify the operation in Seller Central before closing review.");const j=list(shop).find(x=>x.id===b.id&&x.connection===connection);if(j){if(j.status!=="Review"&&!(j.status==="Sending"&&Date.now()-Date.parse(j.attemptAt)>15*60000))fail("Operation is not ready for review.",409);j.status="Reviewed";j.reference="Merchant reviewed externally; no success inferred";return amazonWriteView(shop,connection);}const r=mapping(shop,b.id,connection),row=shop.channelReconciliation.find(x=>x.id===r.id);if(!row.amazonDecrease||row.amazonDecrease.status!=="Review"&&!(row.amazonDecrease.status==="Sending"&&Date.now()-Date.parse(row.amazonDecrease.lastAttempt)>15*60000))fail("Stock operation is not ready for review.",409);row.amazonDecrease={...row.amazonDecrease,enabled:false,status:"Reviewed"};return amazonWriteView(shop,connection);}
export function cancelAmazonWrite(shop,id,connection){const j=list(shop).find(x=>x.id===id&&x.connection===connection);if(!j||j.status!=="Queued")fail("Only unsent operations can be cancelled.",409);j.status="Cancelled";return amazonWriteView(shop,connection);}
export function nextAmazonWrite(shop,connection){return (shop.amazonWrites||[]).find(j=>{if(j.connection!==connection||j.status!=="Queued")return false;if(j.kind!=="shipment")return true;const o=providerOrderView(shop,connection).rows.find(o=>o.externalId===j.input.externalId),x=shipmentState(shop,o,connection,j.id);return !!x&&x.observed&&j.input.items.every(i=>x.items.some(z=>z.id===i.orderItemId&&z.quantity>=i.quantity))&&!x.queued.some(k=>Number(ref(k))<Number(ref(j)));})||null;}
export function reserveAmazonWrite(shop,expected,connection){const j=nextAmazonWrite(shop,connection);if(!j||JSON.stringify(j)!==JSON.stringify(expected))return null;if(j.kind==="shipment"){const o=providerOrderView(shop,connection).rows.find(o=>o.externalId===j.input.externalId),x=shipmentState(shop,o,connection,j.id);if(!x?.observed)return null;j.input.priorPackages=x.accepted.map(k=>({id:ref(k),tracking:k.input.tracking,items:k.input.items}));}j.status="Sending";j.attemptAt=new Date().toISOString();return structuredClone(j);}
export function amazonWriteStillValid(shop,attempt){const j=shop.amazonWrites?.find(x=>x.id===attempt.id);if(!j||j.status!=="Sending"||j.connection!==attempt.connection||j.attemptAt!==attempt.attemptAt)return false;if(j.kind==="price"){try{return mapping(shop,j.input.mappingId,j.connection).externalSku===j.input.sku;}catch{return false;}}if(j.kind==="shipment"){const o=providerOrderView(shop,j.connection).rows.find(o=>o.externalId===j.input.externalId),x=shipmentState(shop,o,j.connection,j.id);return !!x?.observed&&JSON.stringify(j.input)===JSON.stringify(attempt.input)&&j.input.items.every(i=>x.items.some(z=>z.id===i.orderItemId&&z.quantity>=i.quantity));}return false;}
export function finishAmazonWrite(shop,attempt,result){const j=shop.amazonWrites?.find(x=>x.id===attempt.id);if(j&&j.status==="Sending"&&j.connection===attempt.connection&&j.attemptAt===attempt.attemptAt){j.status=result.status;j.reference=result.reference||"";j.finishedAt=new Date().toISOString();}}
export async function performAmazonWrite(c,j,fetcher=fetch,guard=async()=>true){
 const x=j.input,access=await amazonToken(c,fetcher);
 if(j.kind==="price"){
  const {u,data}=await listing(c,x.sku,access,fetcher),offers=data.attributes?.purchasable_offer;
  // Only simple single-currency, single-price offers: never overwrite
  // promotions, B2B tiers, schedules or another marketplace's offer.
  if(!Array.isArray(offers)||offers.length!==1)return {status:"Review"};
  const o=offers[0],p=o.our_price;if(o.marketplace_id!==c.marketplaceId||o.currency!==x.currency||o.audience&&o.audience!=="ALL"||Object.keys(o).some(k=>!["marketplace_id","currency","audience","our_price"].includes(k))||!Array.isArray(p)||p.length!==1||!Array.isArray(p[0].schedule)||p[0].schedule.length!==1||Object.keys(p[0]).some(k=>k!=="schedule")||Object.keys(p[0].schedule[0]).some(k=>k!=="value_with_tax") )return {status:"Review"};
  const current=Number(p[0].schedule[0].value_with_tax);if(!Number.isFinite(current)||current<=0)return {status:"Review"};if(current===Number(x.price))return {status:"Accepted",reference:x.sku,verified:true};if(current!==Number(x.expectedPrice))return {status:"Review"};
  if(!await guard())return {status:"Review"};const value=[{...o,our_price:[{schedule:[{value_with_tax:Number(x.price)}]}]}];const result=await patch(c,x.sku,u,access,[{op:"replace",path:"/attributes/purchasable_offer",value}],fetcher);if(result.status!=="Accepted")return result;try{const after=(await listing(c,x.sku,access,fetcher)).data.attributes?.purchasable_offer;if(JSON.stringify(after)===JSON.stringify(value))return {...result,verified:true};}catch{}return {...result,verified:false};
 }
 if(j.kind==="shipment"){
  // Read the fresh order before any write. All items in one actual package;
  // special-program or already partially shipped orders need Seller Central.
  const read=await amazonOrderRead(c,{action:"lookup",externalId:x.externalId},fetcher),o=read.rows[0];
  const prior=x.priorPackages||[],expected=x.orderItems||x.items;
  if(!o||o.fulfilledBy!=="MERCHANT"||!["UNSHIPPED","PARTIALLY_SHIPPED"].includes(o.status)||o.itemsTruncated||o.packagesTruncated||o.programs?.length||o.items.some(i=>i.programs?.length)||Date.now()-Date.parse(x.shipDate)>7*86400000||lineSet(o.items)!==lineSet(expected)||o.packages.length!==prior.length||prior.some(p=>!o.packages.some(z=>z.id===p.id&&z.tracking===p.tracking))||o.packages.some(p=>p.id===String(x.packageReferenceId||"1")||p.tracking===x.tracking)||!validShipmentQuantities(o.items,prior,x.items))return {status:"Review"};
  if(!await guard())return {status:"Review"};
  const u=hosts[c.region]+"/orders/v0/orders/"+encodeURIComponent(x.externalId)+"/shipmentConfirmation";
  const body={marketplaceId:c.marketplaceId,packageDetail:{packageReferenceId:String(x.packageReferenceId||"1"),carrierCode:x.carrier,...(x.carrierName?{carrierName:x.carrierName}:{}),shippingMethod:x.service,trackingNumber:x.tracking,shipDate:x.shipDate,orderItems:x.items}};
  const res=await fetcher(u,{...opt(),method:"POST",headers:{"x-amz-access-token":access,"User-Agent":"Buildzy/1.0","Content-Type":"application/json"},body:JSON.stringify(body)});
  return res.status===204?{status:"Accepted",reference:"Package "+String(x.packageReferenceId||"1")+" confirmation submitted"}:{status:"Review"};
 }
 return {status:"Review"};
}
