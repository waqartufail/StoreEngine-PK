// eBay seller offers and shipment operations, pinned to credential revision/environment.
import {ebayHost} from "./marketplaceAdapters.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
const text=(x,n)=>typeof x==="string"&&x.length>0&&x.length<=n&&/^[\x20-\x7e]+$/.test(x);
const price=x=>typeof x==="string"&&/^\d{1,9}(?:\.\d{1,2})?$/.test(x)&&Number(x)>0;
const jobs=s=>s.ebaySandboxWrites??=[];
const orders=(s,connection)=>s.otherOrderSync?.ebay?.connection===connection?s.otherOrderSync.ebay.rows:[];
export function ebayWriteView(s,connection,environment="sandbox"){return {environment,connected:!!connection,jobs:jobs(s).filter(j=>j.connection===connection).map(({connection,...j})=>j),orders:orders(s,connection).filter(o=>o.status==="NOT_STARTED"&&!o.detailPackages?.length).map(o=>({id:o.externalId,items:o.items})),products:(s.products||[]).filter(p=>p.published!==false&&!p.variants?.length&&p.productType!=="bundle"&&p.productType!=="digital").map(p=>({id:p.id,name:p.name,sku:"buildzy-"+s.id+"-"+p.id}))};}
export function configureEbayWrite(s,b,connection,environment="sandbox"){
 if(!connection)fail("Connect eBay Sandbox first.",409);
 if(b.action==="queue"){
  if(b.confirm!==true||environment==="production"&&b.confirmLive!==true||!["create","publish","price","shipment"].includes(b.kind))fail("Confirm sandbox operation.");
  let input;
  if(b.kind==="shipment"){
   const o=orders(s,connection).find(x=>x.externalId===b.orderId&&x.status==="NOT_STARTED"&&!x.detailPackages?.length);
   if(!o||!id(o.externalId)||!o.items.length||o.items.length>100||o.items.some(i=>!id(i.id)||!Number.isSafeInteger(i.quantity)||i.quantity<1)||!text(b.carrier,60)||!text(b.tracking,120))fail("Select an unshipped sandbox order and carrier/tracking.");
   input={orderId:o.externalId,carrier:b.carrier,tracking:b.tracking,lines:o.items.map(i=>({lineItemId:i.id,quantity:i.quantity}))};
  }else{
   const p=s.products?.find(x=>x.id===b.productId&&x.published!==false&&!x.variants?.length&&x.productType!=="bundle"&&x.productType!=="digital");if(!p||b.kind!=="create"&&!id(b.offerId))fail("Select a Buildzy product and matching offer.");
   input={productId:p.id,sku:"buildzy-"+s.id+"-"+p.id,offerId:b.kind==="create"?"":b.offerId};
   if(b.kind==="create"){if(!["EBAY_US","EBAY_GB","EBAY_DE","EBAY_AU","EBAY_CA"].includes(b.marketplace)||!["categoryId","locationKey","paymentPolicyId","returnPolicyId","fulfillmentPolicyId"].every(k=>id(b[k]))||!price(b.price)||!/^[A-Z]{3}$/.test(b.currency||"")||!Number.isSafeInteger(b.quantity)||b.quantity<0||b.quantity>p.stock)fail("Enter marketplace, category, location, policies, price and allocated quantity.");const currencies={EBAY_US:"USD",EBAY_GB:"GBP",EBAY_DE:"EUR",EBAY_AU:"AUD",EBAY_CA:"CAD"};if(currencies[b.marketplace]!==b.currency)fail("Currency does not match marketplace.");Object.assign(input,{marketplace:b.marketplace,categoryId:b.categoryId,locationKey:b.locationKey,paymentPolicyId:b.paymentPolicyId,returnPolicyId:b.returnPolicyId,fulfillmentPolicyId:b.fulfillmentPolicyId,price:b.price,currency:b.currency,quantity:b.quantity});}
   if(b.kind==="price"){if(!price(b.expectedPrice)||!price(b.price)||!/^[A-Z]{3}$/.test(b.currency||""))fail("Specify the exact current and new offer prices.");Object.assign(input,{expectedPrice:b.expectedPrice,price:b.price,currency:b.currency});}
  }
  const identity=input.orderId||input.offerId||input.sku+":"+input.marketplace;
  if(jobs(s).length>=100)fail("Sandbox operation limit reached.",409);
  if(jobs(s).some(j=>j.connection===connection&&j.kind===b.kind&&j.identity===identity&&(["Queued","Sending","Review"].includes(j.status)||b.kind!=="price"&&j.status==="Accepted")))fail("Operation already queued or accepted.",409);
  jobs(s).push({id:crypto.randomUUID(),connection,kind:b.kind,identity,input,environment,status:"Queued",createdAt:new Date().toISOString()});
 }else if(b.action==="cancel"||b.action==="review"){const j=jobs(s).find(x=>x.id===b.id&&x.connection===connection);if(!j|| (b.action==="cancel"?j.status!=="Queued":b.confirm!==true||!(j.status==="Review"||j.status==="Sending"&&Date.now()-Date.parse(j.attemptAt)>15*60000)))fail("Operation unavailable.",409);j.status=b.action==="cancel"?"Cancelled":"Reviewed";}
 else fail("Unknown sandbox action.");
 return ebayWriteView(s,connection,environment);
}
export function nextEbayWrite(s,connection){return connection?jobs(s).find(x=>x.connection===connection&&x.status==="Queued")||null:null;}
export function reserveEbayWrite(s,expected,connection){const j=nextEbayWrite(s,connection);if(!j||JSON.stringify(j)!==JSON.stringify(expected))return null;j.status="Sending";j.attemptAt=new Date().toISOString();return structuredClone(j);}
export function ebayWriteValid(s,a,connection){const j=jobs(s).find(x=>x.id===a.id&&x.connection===connection);return !!j&&j.status==="Sending"&&j.attemptAt===a.attemptAt&&(j.kind==="shipment"||s.products?.some(p=>p.id===j.input.productId&&p.published!==false&&!p.variants?.length&&p.productType!=="bundle"&&p.productType!=="digital"&&(j.kind!=="create"||p.stock>=j.input.quantity)));}
export function finishEbayWrite(s,a,result){const j=jobs(s).find(x=>x.id===a.id&&x.connection===a.connection&&x.status==="Sending"&&x.attemptAt===a.attemptAt);if(j){j.status=result.status;j.reference=result.reference||"";}}
async function read(c,path,fetcher){const r=await fetcher(ebayHost(c)+path,{redirect:"manual",signal:AbortSignal.timeout(12000),headers:{Authorization:"Bearer "+c.token,Accept:"application/json"}});if(!r.ok)fail("Sandbox lookup failed.",502);return r.json();}
async function post(c,path,body,fetcher){return fetcher(ebayHost(c)+path,{method:"POST",redirect:"manual",signal:AbortSignal.timeout(12000),headers:{Authorization:"Bearer "+c.token,"Content-Type":"application/json","Content-Language":"en-US"},body:JSON.stringify(body)});}
export async function executeEbayWrite(c,a,guard,fetcher=fetch){
 const x=a.input;if((a.environment||"sandbox")!==(c.environment||"sandbox"))return {status:"Review"};
 if(a.kind==="create"){const inventory=await read(c,"/sell/inventory/v1/inventory_item/"+encodeURIComponent(x.sku),fetcher);if(inventory.sku!==x.sku||!Number.isSafeInteger(inventory.availability?.shipToLocationAvailability?.quantity)||inventory.availability.shipToLocationAvailability.quantity<x.quantity)return {status:"Review"};const offers=await read(c,"/sell/inventory/v1/offer?"+new URLSearchParams({sku:x.sku,marketplace_id:x.marketplace}),fetcher);if(!Array.isArray(offers.offers)||offers.offers.length||!await guard())return {status:"Review"};const r=await post(c,"/sell/inventory/v1/offer",{sku:x.sku,marketplaceId:x.marketplace,format:"FIXED_PRICE",availableQuantity:x.quantity,categoryId:x.categoryId,merchantLocationKey:x.locationKey,listingPolicies:{paymentPolicyId:x.paymentPolicyId,returnPolicyId:x.returnPolicyId,fulfillmentPolicyId:x.fulfillmentPolicyId},pricingSummary:{price:{value:x.price,currency:x.currency}},listingDescription:inventory.product?.description||inventory.product?.title||""},fetcher);if(r.status!==201)return {status:"Review"};const out=await r.json();return id(out.offerId)?{status:"Accepted",reference:out.offerId}:{status:"Review"};}
 if(a.kind==="shipment"){const path="/sell/fulfillment/v1/order/"+encodeURIComponent(x.orderId),o=await read(c,path,fetcher),p=await read(c,path+"/shipping_fulfillment",fetcher);
  if(o.orderId!==x.orderId||o.orderFulfillmentStatus!=="NOT_STARTED"||!Array.isArray(o.lineItems)||o.lineItems.length!==x.lines.length||!x.lines.every(i=>o.lineItems.some(y=>y.lineItemId===i.lineItemId&&y.quantity===i.quantity&&y.lineItemFulfillmentStatus==="NOT_STARTED"))||!Array.isArray(p.fulfillments)||p.fulfillments.length||!await guard())return {status:"Review"};
  const r=await post(c,path+"/shipping_fulfillment",{lineItems:x.lines,shippingCarrierCode:x.carrier,trackingNumber:x.tracking,shippedDate:new Date().toISOString()},fetcher);const location=r.headers.get("Location")||"";return r.status===201&&location?{status:"Accepted",reference:location.split("/").pop().slice(0,120)}:{status:"Review"};
 }
 const path="/sell/inventory/v1/offer/"+encodeURIComponent(x.offerId),o=await read(c,path,fetcher);if(o.offerId!==x.offerId||o.sku!==x.sku)return {status:"Review"};
 if(a.kind==="publish"){if(o.status!=="UNPUBLISHED"||!await guard())return {status:"Review"};const r=await post(c,path+"/publish",{},fetcher);if(!r.ok)return {status:"Review"};const data=await r.json();return id(data.listingId)?{status:"Accepted",reference:data.listingId}:{status:"Review"};}
 if(a.kind==="price"){const p=o.pricingSummary?.price;if(o.status!=="PUBLISHED"||p?.currency!==x.currency||Number(p.value)!==Number(x.expectedPrice)||!await guard())return {status:"Review"};const r=await post(c,"/sell/inventory/v1/bulk_update_price_quantity",{requests:[{sku:x.sku,offers:[{offerId:x.offerId,price:{value:x.price,currency:x.currency}}]}]},fetcher);if(!r.ok)return {status:"Review"};const d=await r.json(),row=d.responses?.[0];return d.responses?.length===1&&row.sku===x.sku&&row.offerId===x.offerId&&row.statusCode===200?{status:"Accepted",reference:x.offerId}:{status:"Review"};}
 return {status:"Review"};
}
