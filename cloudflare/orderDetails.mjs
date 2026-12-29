// Provider detail lookup tied to an already-observed order.
// No PII, external shipment creation or inferred payment confirmation.
import {processChannelStock} from "./channelStockLedger.mjs";
import {tiktokRequest} from "./tiktokWrites.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const safe=(x,n=150)=>typeof x==="string"?x.slice(0,n):"";
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,100}$/.test(x)?x:Number.isSafeInteger(x)&&x>0?String(x):"";
const enc=new TextEncoder();
const opt=()=>({redirect:"manual",signal:AbortSignal.timeout(12000)});
async function json(r){if(!r.ok)fail("Order detail request failed.",502);return r.json();}
export async function darazRequest(c,path,params,fetcher=fetch,now=Date.now(),method="GET"){
 const p={app_key:c.appKey,access_token:c.accessToken,timestamp:String(now),sign_method:"sha256",...params},key=await crypto.subtle.importKey("raw",enc.encode(c.appSecret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 p.sign=Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode(path+Object.keys(p).sort().map(k=>k+p[k]).join("")))),x=>x.toString(16).padStart(2,"0")).join("").toUpperCase();
 const url="https://api.daraz.pk/rest"+path,r=await json(await fetcher(method==="POST"?url:url+"?"+new URLSearchParams(p),{...opt(),method,...(method==="POST"?{headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams(p)}:{})}));
 if(String(r.code)!=="0")fail("Daraz rejected request; check seller permissions.",502);return r;
}
export async function readOrderDetail(channel,c,o,fetcher=fetch){
 if(!id(o.externalId))fail("Invalid order identity.");
 if(channel==="daraz"){
  const r=await darazRequest(c,"/order/items/get",{order_id:o.externalId},fetcher),items=r.data;
  if(!Array.isArray(items)||!items.length||items.length>100||items.some(i=>id(i.order_id)!==o.externalId||!id(i.order_item_id)||!safe(i.sku||i.SellerSku||i.seller_sku)))fail("Daraz order item identity or schema needs review.",502);
  const ids=new Set(),lines=items.map(i=>{const key=id(i.order_item_id);if(ids.has(key))fail("Duplicate order item.",502);ids.add(key);return {id:key,sku:safe(i.sku||i.SellerSku||i.seller_sku),quantity:1,sellerFulfilled:String(i.fulfillment_type||"").toLowerCase()==="dropship",status:safe(i.status),tracking:safe(i.tracking_code||i.tracking_number),carrier:safe(i.shipment_provider),packageId:id(i.package_id)};});
  return {items:lines,packages:lines.filter(i=>i.tracking).map(i=>({id:i.packageId||i.id,tracking:i.tracking,carrier:i.carrier,status:i.status})),detailsComplete:true};
 }
 if(channel==="ebay"){
  const u=(c.environment==="production"?"https://api.ebay.com":"https://api.sandbox.ebay.com")+"/sell/fulfillment/v1/order/"+encodeURIComponent(o.externalId)+"/shipping_fulfillment",r=await json(await fetcher(u,{...opt(),headers:{Authorization:"Bearer "+c.token,Accept:"application/json"}}));
  if(!Array.isArray(r.fulfillments)||r.fulfillments.length>50)fail("eBay fulfillment schema requires review.",502);
  const lineIds=new Set(o.items.map(i=>i.id));const packages=r.fulfillments.map(p=>{if(!id(p.fulfillmentId)||!Array.isArray(p.lineItems)||p.lineItems.some(i=>!lineIds.has(i.lineItemId)))fail("eBay package identity mismatch.",502);return {id:p.fulfillmentId,carrier:safe(p.shippingCarrierCode),tracking:safe(p.trackingNumber),status:"Shipment recorded",lineIds:p.lineItems.map(i=>i.lineItemId),lines:p.lineItems.map(i=>({lineItemId:i.lineItemId,quantity:Number.isSafeInteger(i.quantity)&&i.quantity>0?i.quantity:null}))};});
  return {packages,detailsComplete:true};
 }
 if(channel==="tiktok"){
  // Single package per invocation keeps worker subrequest budget bounded.
  const packageId=o.packages?.find(x=>!(o.detailPackages||[]).some(p=>p.id===x&&p.observedOrderUpdate===o.updatedAt));
  if(!id(packageId))return {packages:o.detailPackages||[],detailsComplete:true};
  const p=(await tiktokRequest(c,"/fulfillment/202309/packages/"+packageId,null,fetcher)).data;
  if(p?.package_id!==packageId||!p.orders?.some(x=>x.id===o.externalId))fail("TikTok package identity mismatch.",502);
  const packages=[...(o.detailPackages||[]).filter(x=>x.id!==packageId),{id:packageId,carrier:safe(p.shipping_provider_name),tracking:safe(p.tracking_number),status:safe(p.package_status),observedOrderUpdate:o.updatedAt}];
  return {packages,detailsComplete:o.packages.every(x=>packages.some(p=>p.id===x&&p.observedOrderUpdate===o.updatedAt))};
 }
 fail("Unsupported order detail channel.");
}
export function detailCandidate(s,connections,now=Date.now()){
 const candidates=["daraz","ebay","tiktok"].flatMap(channel=>{const c=s.otherOrderSync?.[channel];if(!c?.enabled||!connections[channel]||c.connection!==connections[channel])return [];return (c.rows||[]).filter(o=>o.detailObservedUpdate!==o.updatedAt&&(!o.detailAttempt||now-Date.parse(o.detailAttempt)>300000)&&(channel!=="tiktok"||o.packages?.length)).map(o=>({channel,connection:c.connection,externalId:o.externalId,updatedAt:o.updatedAt,lastAttempt:o.detailAttempt||"",order:structuredClone(o)}));});return candidates.sort((a,b)=>a.lastAttempt.localeCompare(b.lastAttempt))[0]||null;
}
export function reserveDetail(s,a,connections,now=new Date().toISOString()){const c=s.otherOrderSync?.[a.channel],o=c?.rows.find(x=>x.externalId===a.externalId);if(!c?.enabled||c.connection!==connections[a.channel]||c.connection!==a.connection||!o||o.updatedAt!==a.updatedAt||(o.detailAttempt||"")!==a.lastAttempt)return null;o.detailAttempt=now;o.detailStatus="Reading";return {...a,attemptAt:now};}
export function finishDetail(s,a,result){const c=s.otherOrderSync?.[a.channel],o=c?.rows.find(x=>x.externalId===a.externalId);if(!c?.enabled||c.connection!==a.connection||!o||o.updatedAt!==a.updatedAt||o.detailAttempt!==a.attemptAt)return;if(!result){o.detailStatus="Review";return;}if(result.items)o.items=result.items;o.detailPackages=result.packages;o.detailStatus=result.detailsComplete?"Observed":"More packages";if(result.detailsComplete)o.detailObservedUpdate=o.updatedAt;if(a.channel==="daraz"&&result.detailsComplete)processChannelStock(s,"daraz",a.connection,[o]);}
