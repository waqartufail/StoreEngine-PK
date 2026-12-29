// eBay seller offers and shipment operations, pinned to credential revision/environment.
import {ebayHost} from "./marketplaceAdapters.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
const text=(x,n)=>typeof x==="string"&&x.length>0&&x.length<=n&&/^[\x20-\x7e]+$/.test(x);
const price=x=>typeof x==="string"&&/^\d{1,9}(?:\.\d{1,2})?$/.test(x)&&Number(x)>0;
const jobs=s=>s.ebaySandboxWrites??=[];
const orders=(s,connection)=>connection&&s.otherOrderSync?.ebay?.connection===connection?s.otherOrderSync.ebay.rows||[]:[];
const units=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000;
function remainingEbay(o,prior,queued=[]){
 if(!Array.isArray(o.items)||!o.items.length||new Set(o.items.map(i=>i.id)).size!==o.items.length||o.items.some(i=>!id(i.id)||!units(i.quantity)))return null;
 const used=new Map();
 for(const lines of [...prior,...queued]){if(!Array.isArray(lines)||!lines.length||new Set(lines.map(i=>i.lineItemId)).size!==lines.length)return null;for(const i of lines){const item=o.items.find(x=>x.id===i.lineItemId),n=(used.get(i.lineItemId)||0)+i.quantity;if(!item||!units(i.quantity)||n>item.quantity)return null;used.set(i.lineItemId,n);}}
 return o.items.map(i=>({...i,orderedQuantity:i.quantity,quantity:i.quantity-(used.get(i.id)||0)})).filter(i=>i.quantity>0&&["NOT_STARTED","IN_PROGRESS"].includes(i.fulfillmentStatus));
}
function shippingState(s,o,connection,excludeId=null){
 if(!o||!["NOT_STARTED","IN_PROGRESS"].includes(o.status)||o.itemsTruncated||o.paymentStatus!=="PAID"||o.cancelState!=="NONE_REQUESTED"||o.sellerShipping!==true)return null;
 const all=jobs(s).filter(j=>j.kind==="shipment"&&j.input.orderId===o.externalId&&j.id!==excludeId&&j.status!=="Cancelled");if(all.some(j=>j.connection!==connection||["Sending","Review","Reviewed"].includes(j.status)))return null;
 const accepted=all.filter(j=>j.status==="Accepted"),queued=all.filter(j=>j.status==="Queued"),packs=o.detailPackages||[];
 if(packs.some(p=>!Array.isArray(p.lines)||!p.lines.length))return null;
 if(packs.length&&o.detailObservedUpdate!==o.updatedAt)return null;
 const observed=accepted.every(j=>packs.some(p=>p.id===j.reference&&p.tracking===j.input.tracking&&JSON.stringify(p.lines.map(i=>[i.lineItemId,i.quantity]).sort())===JSON.stringify(j.input.lines.map(i=>[i.lineItemId,i.quantity]).sort())));
 const unobserved=accepted.filter(j=>!packs.some(p=>p.id===j.reference));
 if(accepted.some(j=>packs.some(p=>p.id===j.reference)&&!packs.some(p=>p.id===j.reference&&p.tracking===j.input.tracking&&JSON.stringify(p.lines.map(i=>[i.lineItemId,i.quantity]).sort())===JSON.stringify(j.input.lines.map(i=>[i.lineItemId,i.quantity]).sort()))))return null;
 const items=remainingEbay(o,[...packs.map(p=>p.lines),...unobserved.map(j=>j.input.lines)],queued.map(j=>j.input.lines));
 return items?{items,observed,queued}:null;
}
const shippingOrders=(s,connection)=>orders(s,connection).flatMap(o=>{const x=shippingState(s,o,connection);return x?.items.length?[{...o,items:x.items}]:[];});
export function ebayWriteView(s,connection,environment="sandbox"){return {environment,connected:!!connection,jobs:jobs(s).filter(j=>j.connection===connection).map(({connection,...j})=>j),orders:shippingOrders(s,connection).map(o=>({id:o.externalId,items:o.items})),products:(s.products||[]).filter(p=>p.published!==false&&!p.variants?.length&&p.productType!=="bundle"&&p.productType!=="digital").map(p=>({id:p.id,name:p.name,sku:"buildzy-"+s.id+"-"+p.id}))};}
export function configureEbayWrite(s,b,connection,environment="sandbox"){
 if(!connection)fail("Connect eBay Sandbox first.",409);
 if(b.action==="queue"){
  if(b.confirm!==true||environment==="production"&&b.confirmLive!==true||!["create","publish","withdraw","price","shipment"].includes(b.kind))fail("Confirm sandbox operation.");
  let input;
  if(b.kind==="shipment"){
   const o=shippingOrders(s,connection).find(x=>x.externalId===b.orderId);
   const lines=b.lines===undefined?(Array.isArray(b.lineIds)?b.lineIds.map(id=>({lineItemId:id,quantity:o?.items.find(i=>i.id===id)?.quantity})):[]):b.lines;
   if(!o||!id(o.externalId)||!Array.isArray(lines)||!lines.length||lines.length>100||new Set(lines.map(i=>i?.lineItemId)).size!==lines.length||!lines.every(i=>i&&id(i.lineItemId)&&units(i.quantity)&&o.items.some(x=>x.id===i.lineItemId&&x.quantity>=i.quantity))||!text(b.carrier,60)||!text(b.tracking,120)||typeof b.shipDate!=="string"||!Number.isFinite(Date.parse(b.shipDate))||Date.parse(b.shipDate)>Date.now()||Date.now()-Date.parse(b.shipDate)>7*86400000)fail("Select positive remaining quantities and actual carrier handover details.");
   input={orderId:o.externalId,carrier:b.carrier,tracking:b.tracking,shipDate:new Date(b.shipDate).toISOString(),lines:lines.map(i=>({lineItemId:i.lineItemId,quantity:i.quantity}))};
   if(jobs(s).some(j=>j.connection===connection&&j.kind==="shipment"&&j.input.orderId===o.externalId&&["Queued","Sending","Review","Accepted"].includes(j.status)&&j.input.tracking===input.tracking))fail("An existing package overlaps these lines or tracking.",409);
  }else{
   const p=s.products?.find(x=>x.id===b.productId&&x.published!==false&&!x.variants?.length&&x.productType!=="bundle"&&x.productType!=="digital");if(!p||b.kind!=="create"&&!id(b.offerId))fail("Select a Buildzy product and matching offer.");
   input={productId:p.id,sku:"buildzy-"+s.id+"-"+p.id,offerId:b.kind==="create"?"":b.offerId};
   if(b.kind==="create"){if(!["EBAY_US","EBAY_GB","EBAY_DE","EBAY_AU","EBAY_CA"].includes(b.marketplace)||!["categoryId","locationKey","paymentPolicyId","returnPolicyId","fulfillmentPolicyId"].every(k=>id(b[k]))||!price(b.price)||!/^[A-Z]{3}$/.test(b.currency||"")||!Number.isSafeInteger(b.quantity)||b.quantity<0||b.quantity>p.stock)fail("Enter marketplace, category, location, policies, price and allocated quantity.");const currencies={EBAY_US:"USD",EBAY_GB:"GBP",EBAY_DE:"EUR",EBAY_AU:"AUD",EBAY_CA:"CAD"};if(currencies[b.marketplace]!==b.currency)fail("Currency does not match marketplace.");Object.assign(input,{marketplace:b.marketplace,categoryId:b.categoryId,locationKey:b.locationKey,paymentPolicyId:b.paymentPolicyId,returnPolicyId:b.returnPolicyId,fulfillmentPolicyId:b.fulfillmentPolicyId,price:b.price,currency:b.currency,quantity:b.quantity});}
   if(b.kind==="price"){if(!price(b.expectedPrice)||!price(b.price)||!/^[A-Z]{3}$/.test(b.currency||""))fail("Specify the exact current and new offer prices.");Object.assign(input,{expectedPrice:b.expectedPrice,price:b.price,currency:b.currency});}
  }
  const identity=b.kind==="shipment"?input.orderId+":"+input.tracking:input.offerId||input.sku+":"+input.marketplace;
  if(jobs(s).length>=100)fail("Sandbox operation limit reached.",409);
  if(jobs(s).some(j=>j.connection===connection&&j.kind===b.kind&&j.identity===identity&&(["Queued","Sending","Review"].includes(j.status)||["create","shipment"].includes(b.kind)&&j.status==="Accepted")))fail("Operation already queued or accepted.",409);
  jobs(s).push({id:crypto.randomUUID(),connection,kind:b.kind,identity,input,environment,status:"Queued",createdAt:new Date().toISOString()});
 }else if(b.action==="cancel"||b.action==="review"){const j=jobs(s).find(x=>x.id===b.id&&x.connection===connection);if(!j|| (b.action==="cancel"?j.status!=="Queued":b.confirm!==true||!(j.status==="Review"||j.status==="Sending"&&Date.now()-Date.parse(j.attemptAt)>15*60000)))fail("Operation unavailable.",409);j.status=b.action==="cancel"?"Cancelled":"Reviewed";}
 else fail("Unknown sandbox action.");
 return ebayWriteView(s,connection,environment);
}
export function nextEbayWrite(s,connection){return connection?jobs(s).find(j=>{if(j.connection!==connection||j.status!=="Queued")return false;if(j.kind!=="shipment")return true;const x=shippingState(s,orders(s,connection).find(o=>o.externalId===j.input.orderId),connection,j.id);return !!x?.observed&&j.input.lines.every(i=>x.items.some(z=>z.id===i.lineItemId&&z.quantity>=i.quantity))&&!x.queued.some(k=>jobs(s).indexOf(k)<jobs(s).indexOf(j));})||null:null;}
export function reserveEbayWrite(s,expected,connection){const j=nextEbayWrite(s,connection);if(!j||JSON.stringify(j)!==JSON.stringify(expected))return null;j.status="Sending";j.attemptAt=new Date().toISOString();return structuredClone(j);}
export function ebayWriteValid(s,a,connection){const j=jobs(s).find(x=>x.id===a.id&&x.connection===connection);return !!j&&j.status==="Sending"&&j.attemptAt===a.attemptAt&&(j.kind==="shipment"?(()=>{const x=shippingState(s,orders(s,connection).find(o=>o.externalId===j.input.orderId),connection,j.id);return !!x?.observed&&JSON.stringify(j.input)===JSON.stringify(a.input)&&j.input.lines.every(i=>x.items.some(z=>z.id===i.lineItemId&&z.quantity>=i.quantity));})():s.products?.some(p=>p.id===j.input.productId&&p.published!==false&&!p.variants?.length&&p.productType!=="bundle"&&p.productType!=="digital"&&(j.kind!=="create"||p.stock>=j.input.quantity)));}
export function finishEbayWrite(s,a,result){const j=jobs(s).find(x=>x.id===a.id&&x.connection===a.connection&&x.status==="Sending"&&x.attemptAt===a.attemptAt);if(j){j.status=result.status;j.reference=result.reference||"";}}
async function read(c,path,fetcher){const r=await fetcher(ebayHost(c)+path,{redirect:"manual",signal:AbortSignal.timeout(12000),headers:{Authorization:"Bearer "+c.token,Accept:"application/json"}});if(!r.ok)fail("Sandbox lookup failed.",502);return r.json();}
async function post(c,path,body,fetcher){return fetcher(ebayHost(c)+path,{method:"POST",redirect:"manual",signal:AbortSignal.timeout(12000),headers:{Authorization:"Bearer "+c.token,"Content-Type":"application/json","Content-Language":"en-US"},body:JSON.stringify(body)});}
export async function executeEbayWrite(c,a,guard,fetcher=fetch){
 const x=a.input;if((a.environment||"sandbox")!==(c.environment||"sandbox"))return {status:"Review"};
 if(a.kind==="create"){const inventory=await read(c,"/sell/inventory/v1/inventory_item/"+encodeURIComponent(x.sku),fetcher);if(inventory.sku!==x.sku||!Number.isSafeInteger(inventory.availability?.shipToLocationAvailability?.quantity)||inventory.availability.shipToLocationAvailability.quantity<x.quantity)return {status:"Review"};const offers=await read(c,"/sell/inventory/v1/offer?"+new URLSearchParams({sku:x.sku,marketplace_id:x.marketplace}),fetcher);if(!Array.isArray(offers.offers)||offers.offers.length||!await guard())return {status:"Review"};const r=await post(c,"/sell/inventory/v1/offer",{sku:x.sku,marketplaceId:x.marketplace,format:"FIXED_PRICE",availableQuantity:x.quantity,categoryId:x.categoryId,merchantLocationKey:x.locationKey,listingPolicies:{paymentPolicyId:x.paymentPolicyId,returnPolicyId:x.returnPolicyId,fulfillmentPolicyId:x.fulfillmentPolicyId},pricingSummary:{price:{value:x.price,currency:x.currency}},listingDescription:inventory.product?.description||inventory.product?.title||""},fetcher);if(r.status!==201)return {status:"Review"};const out=await r.json();return id(out.offerId)?{status:"Accepted",reference:out.offerId}:{status:"Review"};}
 if(a.kind==="shipment"){const path="/sell/fulfillment/v1/order/"+encodeURIComponent(x.orderId),o=await read(c,path,fetcher),p=await read(c,path+"/shipping_fulfillment",fetcher);
  if(o.orderId!==x.orderId||!["NOT_STARTED","IN_PROGRESS"].includes(o.orderFulfillmentStatus)||o.orderPaymentStatus!=="PAID"||o.cancelStatus?.cancelState!=="NONE_REQUESTED"||o.fulfillmentStartInstructions?.length!==1||o.fulfillmentStartInstructions[0].fulfillmentInstructionsType!=="SHIP_TO"||o.fulfillmentStartInstructions[0].ebaySupportedFulfillment!==false||!Number.isFinite(Date.parse(x.shipDate))||Date.parse(x.shipDate)>Date.now()||Date.now()-Date.parse(x.shipDate)>7*86400000||!Array.isArray(o.lineItems)||!Array.isArray(p.fulfillments)||p.fulfillments.some(f=>!Array.isArray(f.lineItems)||f.trackingNumber===x.tracking)||!(()=>{const remaining=remainingEbay({items:o.lineItems.map(i=>({id:i.lineItemId,quantity:i.quantity,fulfillmentStatus:i.lineItemFulfillmentStatus}))},p.fulfillments.map(f=>f.lineItems));return !!remaining&&Array.isArray(x.lines)&&x.lines.length>0&&new Set(x.lines.map(i=>i.lineItemId)).size===x.lines.length&&x.lines.every(i=>units(i.quantity)&&remaining.some(z=>z.id===i.lineItemId&&z.quantity>=i.quantity));})()||!await guard())return {status:"Review"};
  const r=await post(c,path+"/shipping_fulfillment",{lineItems:x.lines,shippingCarrierCode:x.carrier,trackingNumber:x.tracking,shippedDate:x.shipDate},fetcher);const location=r.headers.get("Location")||"";return r.status===201&&location?{status:"Accepted",reference:location.split("/").pop().slice(0,120)}:{status:"Review"};
 }
 const path="/sell/inventory/v1/offer/"+encodeURIComponent(x.offerId),o=await read(c,path,fetcher);if(o.offerId!==x.offerId||o.sku!==x.sku)return {status:"Review"};
 if(a.kind==="withdraw"){if(o.status==="UNPUBLISHED")return {status:"Accepted",reference:x.offerId};if(o.status!=="PUBLISHED"||!await guard())return {status:"Review"};const r=await post(c,path+"/withdraw",{},fetcher);if(!r.ok)return {status:"Review"};const after=await read(c,path,fetcher);return after.offerId===x.offerId&&after.sku===x.sku&&after.status==="UNPUBLISHED"?{status:"Accepted",reference:x.offerId}:{status:"Review"};}
 if(a.kind==="publish"){if(o.status==="PUBLISHED"&&id(o.listing?.listingId))return {status:"Accepted",reference:o.listing.listingId};if(o.status!=="UNPUBLISHED"||!await guard())return {status:"Review"};const r=await post(c,path+"/publish",{},fetcher);if(!r.ok)return {status:"Review"};const data=await r.json();return id(data.listingId)?{status:"Accepted",reference:data.listingId}:{status:"Review"};}
 if(a.kind==="price"){const p=o.pricingSummary?.price;if(o.status==="PUBLISHED"&&p?.currency===x.currency&&Number(p.value)===Number(x.price))return {status:"Accepted",reference:x.offerId};if(o.status!=="PUBLISHED"||p?.currency!==x.currency||Number(p.value)!==Number(x.expectedPrice)||!await guard())return {status:"Review"};const r=await post(c,"/sell/inventory/v1/bulk_update_price_quantity",{requests:[{sku:x.sku,offers:[{offerId:x.offerId,price:{value:x.price,currency:x.currency}}]}]},fetcher);if(!r.ok)return {status:"Review"};const d=await r.json(),row=d.responses?.[0];return d.responses?.length===1&&row.sku===x.sku&&row.offerId===x.offerId&&row.statusCode===200?{status:"Accepted",reference:x.offerId}:{status:"Review"};}
 return {status:"Review"};
}
