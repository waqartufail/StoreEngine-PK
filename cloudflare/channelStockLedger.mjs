import {ebayLocalItems} from "./ebayLocalItem.mjs";
import {consumeReservation} from "../checkout-service/channelReservations.mjs";
import {externalInventorySale,externalInventoryRestore} from "../checkout-service/engine.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const channels=["amazon","tiktok","ebay","daraz"];
const ready={daraz:new Set(["DARAZ_VERIFIED"]),ebay:new Set(["NOT_STARTED","IN_PROGRESS","FULFILLED"]),amazon:new Set(["UNSHIPPED","PARTIALLY_SHIPPED","SHIPPED"]),tiktok:new Set(["AWAITING_SHIPMENT","PARTIALLY_SHIPPING","AWAITING_COLLECTION","IN_TRANSIT","DELIVERED","COMPLETED"])};
const cfg=s=>s.channelStockPolicy??={};
const ledger=s=>s.channelStockLedger??=[];
export function stockLedgerView(s,connections){return {policies:channels.map(channel=>{const p=s.channelStockPolicy?.[channel];return {channel,connected:!!connections[channel],enabled:p?.enabled===true,cutoff:p?.cutoff||null,reconnect:!!p?.enabled&&p.connection!==connections[channel]};}),rows:(s.channelStockLedger||[]).slice().reverse().slice(0,150)};}
export function configureStockLedger(s,b,connections,now=new Date().toISOString()){
 if(!channels.includes(b.channel)||typeof b.enabled!=="boolean")fail("Choose a supported stock policy.");
 const connection=connections[b.channel],previous=cfg(s)[b.channel];
 if(b.enabled&&(!connection||b.confirm!==true))fail("Connect and explicitly confirm new order deductions.",409);
 // Turning off/on or changing credentials never silently backfills history.
 cfg(s)[b.channel]={enabled:b.enabled,connection:connection||"",cutoff:b.enabled&&previous?.enabled&&previous.connection===connection?previous.cutoff:now};
 return stockLedgerView(s,connections);
}
function eligible(channel,o){if(channel==="daraz")return o.detailStatus==="Observed"&&o.detailObservedUpdate===o.updatedAt&&o.items?.length>0&&o.items.every(i=>i.sellerFulfilled===true&&["pending","packed","ready_to_ship","shipped","delivered","confirmed"].includes(String(i.status).toLowerCase()));if(channel==="ebay")return o.environment==="production"&&o.paymentStatus==="PAID"&&o.cancelState==="NONE_REQUESTED"&&o.sellerShipping===true;return channel==="amazon"?o.fulfilledBy==="MERCHANT"&&!o.programs?.length: o.shippingType==="SELLER"&&o.fulfillmentType==="FULFILLMENT_BY_SELLER";}
function plan(s,channel,connection,o){
 if(o.itemsTruncated||!Array.isArray(o.items)||!o.items.length||o.items.length>100||!eligible(channel,o))fail("Order is not a complete supported seller-fulfilled order.",409);
 const seen=new Set(),lines=[];
 for(const i of o.items){
  if(!i.id||seen.has(i.id)||!i.sku||i.programs?.length||!Number.isSafeInteger(i.quantity)||i.quantity<1||i.quantity>10000)fail("Order item identity or quantity needs review.",409);seen.add(i.id);
  if(channel==="ebay"){const matches=ebayLocalItems(s).filter(p=>p.sku===i.sku);if(matches.length!==1)fail("No exact unambiguous Buildzy eBay SKU: "+i.sku,409);const p=matches[0];if(p.variantId!=null&&!s.channelReservations?.some(r=>r.channel==="ebay"&&r.connection===connection&&r.productId===p.id&&r.variantId===p.variantId&&r.sku===i.sku&&r.quantity>=i.quantity))fail("eBay variant requires sufficient dedicated stock.",409);lines.push({productId:p.id,variantId:p.variantId,quantity:i.quantity});continue;}
  const matches=(s.channelReconciliation||[]).filter(r=>r.channel===channel&&r.connectionRevision===connection&&r.externalSku===i.sku&&(channel!=="amazon"||r.location==="DEFAULT")&&(channel!=="daraz"||!r.location));
  if(matches.length!==1)fail("Missing or ambiguous SKU mapping: "+i.sku,409);
  if(channel==="daraz"&&!s.channelReservations?.some(r=>r.channel==="daraz"&&r.connection===connection&&r.mappingId===matches[0].id&&r.quantity>=i.quantity))fail("Daraz item has no sufficient dedicated reservation.",409);
  lines.push({productId:matches[0].productId,variantId:matches[0].variantId,mappingId:matches[0].id??null,quantity:i.quantity});
 }
 return lines;
}
const fingerprint=o=>JSON.stringify((o.items||[]).map(i=>[i.id,i.sku,i.quantity]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))));
export function processChannelStock(s,channel,connection,orders){
 const policy=s.channelStockPolicy?.[channel];
 if(!policy?.enabled||!connection||policy.connection!==connection||!ready[channel])return;
 const records=ledger(s);
 for(const observation of orders){
  let o=observation;
  if(channel==="ebay"&&o.environment!=="production")continue;
  if(!o.externalId||!Number.isFinite(Date.parse(o.createdAt))||!Number.isFinite(Date.parse(o.updatedAt)))continue;
  if(channel==="daraz"){if(o.detailStatus!=="Observed"||o.detailObservedUpdate!==o.updatedAt)continue;const statuses=(o.items||[]).map(i=>String(i.status).toLowerCase());o={...o,status:eligible(channel,o)?"DARAZ_VERIFIED":statuses.length&&statuses.every(x=>x==="canceled"||x==="cancelled")?"CANCELLED":statuses.length&&statuses.every(x=>x==="returned")?"RETURNED":"DARAZ_REVIEW"};}
  const prior=records.find(r=>r.channel===channel&&r.externalId===o.externalId);
  if(prior&&Date.parse(o.updatedAt)<Date.parse(prior.updatedAt))continue;
  if(prior?.movements?.length){
   // Never deduct twice, even after a credential rotation, and never
   // replenish stock from cancellation status alone (physical return unknown).
   if(prior.restoredAt&&ready[channel].has(o.status))prior.status="Reopened after restoration — review";else if(!prior.restoredAt&&(["CANCELLED","UNFULFILLABLE","RETURNED"].includes(o.status)||channel==="ebay"&&o.cancelState!=="NONE_REQUESTED"||channel==="daraz"&&o.status==="DARAZ_REVIEW"||fingerprint(o)!==prior.fingerprint))prior.status="Return / quantity review";
   prior.providerStatus=channel==="ebay"&&o.cancelState==="CANCELED"?"CANCELLED":o.status;prior.updatedAt=o.updatedAt;continue;
  }
  if(Date.parse(o.createdAt)<Date.parse(policy.cutoff)||!ready[channel].has(o.status)||!eligible(channel,o))continue;
  // No eviction of idempotency receipts. Stop before an unsafe duplicate.
  if(!prior&&records.length>=2000){policy.enabled=false;policy.limitReached=true;break;}
  const row=prior||{channel,externalId:o.externalId,createdAt:o.createdAt,movements:[]};
  row.updatedAt=o.updatedAt;row.providerStatus=o.status;row.fingerprint=fingerprint(o);
  try{const lines=plan(s,channel,connection,o);const staged={...s,products:structuredClone(s.products),channelReservations:structuredClone(s.channelReservations||[])};consumeReservation(staged,channel,connection,lines);row.movements=externalInventorySale(staged,lines,channel+":"+o.externalId);s.products=staged.products;s.channelReservations=staged.channelReservations;row.status="Deducted";row.message="";}catch(e){row.status="Review";row.message=e.status?String(e.message).slice(0,180):"Inventory operation needs review";if(!e.status)throw e;}
  if(!prior)records.push(row);
 }
}
export function retryStockObservation(s,b,connections){
 if(!channels.includes(b.channel)||!connections[b.channel]||b.confirm!==true)fail("Confirm retry of an existing provider observation.");
 const row=ledger(s).find(r=>r.channel===b.channel&&r.externalId===b.externalId&&r.status==="Review"&&!r.movements.length);
 if(!row)fail("Only undeducted review records can be retried.",409);
 const connection=connections[b.channel],orders=b.channel==="amazon"?(s.amazonOrderObservations||[]).filter(o=>o.connectionRevision===connection):(s.otherOrderSync?.[b.channel]?.connection===connection?s.otherOrderSync[b.channel].rows:[]);
 const order=orders.find(o=>o.externalId===b.externalId);if(!order)fail("Refresh the provider order observation first.",409);
 processChannelStock(s,b.channel,connection,[order]);return stockLedgerView(s,connections);
}

export function restoreStockReceipt(s,b,connections){
 const r=ledger(s).find(x=>x.channel===b.channel&&x.externalId===b.externalId);if(!r||r.status!=="Return / quantity review"||r.restoredAt||!r.movements.length||b.confirm!==true||!["CANCELLED","UNFULFILLABLE","RETURNED"].includes(r.providerStatus))fail("Only a reviewed cancelled/returned order with confirmed physical stock can be restored.",409);
 const staged={...s,products:structuredClone(s.products)};externalInventoryRestore(staged,r.movements,r.channel+":"+r.externalId);s.products=staged.products;r.restoredAt=new Date().toISOString();r.status="Restored";r.message="Merchant confirmed all deducted units physically available.";return stockLedgerView(s,connections);
}
