import {channelReservationLimit} from "../checkout-service/channelReservations.mjs";
import {reconciliationView} from "./channelReconciliation.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const enc=new TextEncoder(),digits=x=>typeof x==="string"&&/^[1-9]\d{0,29}$/.test(x),qty=x=>Number.isSafeInteger(x)&&x>=0&&x<=999999,price=x=>typeof x==="string"&&/^\d{1,9}(?:\.\d{1,2})?$/.test(x)&&Number(x)>0;
const clean=(x,n)=>typeof x==="string"&&x.length>0&&x.length<=n&&/^[\x20-\x7e]+$/.test(x);
export async function tiktokRequest(c,path,body,fetcher=fetch,now=Date.now()){
 const p={app_key:c.appKey,shop_cipher:c.shopCipher,timestamp:String(Math.floor(now/1000))},payload=body==null?"":JSON.stringify(body),key=await crypto.subtle.importKey("raw",enc.encode(c.appSecret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 p.sign=Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode(c.appSecret+path+Object.keys(p).sort().map(k=>k+p[k]).join("")+payload+c.appSecret))),b=>b.toString(16).padStart(2,"0")).join("");
 const r=await fetcher("https://open-api.tiktokglobalshop.com"+path+"?"+new URLSearchParams(p),{method:body==null?"GET":"POST",redirect:"manual",signal:AbortSignal.timeout(12000),headers:{"Content-Type":"application/json","x-tts-access-token":c.accessToken},...(body==null?{}:{body:payload})});
 if(!r.ok)fail("TikTok request failed.",502);const out=await r.json();if(out.code!==0)fail("TikTok rejected the request; check Seller Center.",502);return out;
}
function mapping(shop,id,connection){const r=reconciliationView(shop).rows.find(x=>x.id===id&&x.channel==="tiktok"&&x.connectionRevision===connection&&x.current);if(!r||!digits(r.listingId)||!digits(r.location))fail("Map an exact TikTok product SKU and warehouse first.",409);return r;}
const list=s=>s.tiktokWrites??=[];
function orders(s,connection){return connection&&s.otherOrderSync?.tiktok?.connection===connection?s.otherOrderSync.tiktok.rows||[]:[];}
export function tiktokWriteView(s,connection){return {connected:!!connection,mappings:reconciliationView(s).rows.filter(x=>x.channel==="tiktok"&&x.connectionRevision===connection&&x.current).map(x=>({id:x.id,sku:x.externalSku,name:x.current.name,stock:x.current.stock,policy:x.tiktokDecrease||null})),packages:orders(s,connection).filter(o=>o.shippingType==="SELLER"&&o.fulfillmentType==="FULFILLMENT_BY_SELLER"&&o.status==="AWAITING_SHIPMENT").flatMap(o=>o.packages.map(id=>({id,orderId:o.externalId}))),jobs:list(s).filter(x=>x.connection===connection).map(({connection,...x})=>x)};}
export function configureTikTokWrite(s,b,connection){
 if(!connection)fail("Connect TikTok first.",409);
 if(b.action==="policy"){const r=mapping(s,b.mappingId,connection),row=s.channelReconciliation.find(x=>x.id===r.id);if(row.tiktokDecrease?.status==="Sending")fail("Review unresolved stock submission first.",409);if(typeof b.enabled!=="boolean"||b.enabled&&(!qty(b.cap)||b.confirm!==true))fail("Confirm allocation cap.");row.tiktokDecrease={enabled:b.enabled,cap:b.enabled?b.cap:0,status:b.enabled?"Pending":"Disabled",lastAttempt:null};}
 else if(b.action==="queue"){
  if(b.confirm!==true||!["price","shipment","activate"].includes(b.kind))fail("Confirm provider submission.");
  let input;
  if(b.kind==="shipment"){const o=orders(s,connection).find(x=>x.externalId===b.orderId&&x.shippingType==="SELLER"&&x.fulfillmentType==="FULFILLMENT_BY_SELLER"&&x.status==="AWAITING_SHIPMENT"&&x.packages.includes(b.packageId));if(!o||!digits(b.packageId)||!digits(b.providerId)||!clean(b.tracking,120))fail("Select a seller package, carrier ID and actual tracking.");input={orderId:o.externalId,packageId:b.packageId,providerId:b.providerId,tracking:b.tracking};}
  else {const r=mapping(s,b.mappingId,connection);input={mappingId:r.id,productId:r.listingId,sku:r.externalSku,warehouse:r.location};if(b.kind==="price"){if(!price(b.expectedPrice)||!price(b.price)||!/^[A-Z]{3}$/.test(b.currency))fail("Enter exact current price, target price and currency.");Object.assign(input,{expectedPrice:b.expectedPrice,price:b.price,currency:b.currency});}}
  const identity=b.kind==="shipment"?input.packageId:b.kind==="activate"?input.productId:input.mappingId;
  if(list(s).length>=100)fail("Operation limit reached; review queue.",409);
  if(list(s).some(j=>j.connection===connection&&j.kind===b.kind&&j.identity===identity&&(["Queued","Sending","Review"].includes(j.status)||b.kind!=="price"&&j.status==="Accepted")))fail("Operation already queued or accepted.",409);
  list(s).push({id:crypto.randomUUID(),connection,kind:b.kind,identity,input,status:"Queued",createdAt:new Date().toISOString()});
 }else if(b.action==="cancel"||b.action==="review"){
  const j=list(s).find(x=>x.id===b.id&&x.connection===connection);
  if(j){if(b.action==="cancel"?j.status!=="Queued":b.confirm!==true||!(j.status==="Review"||j.status==="Sending"&&Date.now()-Date.parse(j.attemptAt)>15*60000))fail("Operation unavailable.",409);j.status=b.action==="cancel"?"Cancelled":"Reviewed";}else if(b.action==="review"&&b.confirm===true){const r=mapping(s,b.id,connection),row=s.channelReconciliation.find(x=>x.id===r.id),p=row.tiktokDecrease;if(!p||!(p.status==="Review"||p.status==="Sending"&&Date.now()-Date.parse(p.lastAttempt)>15*60000))fail("Review unavailable.",409);p.enabled=false;p.status="Reviewed";}else fail("Operation unavailable.",409);
 }else fail("Unknown operation.");
 return tiktokWriteView(s,connection);
}
export function nextTikTokWrite(s,connection,now=Date.now()){
 if(!connection)return null;const job=list(s).find(j=>j.connection===connection&&j.status==="Queued");if(job)return {kind:"job",job:structuredClone(job)};
 const r=reconciliationView(s).rows.filter(x=>x.channel==="tiktok"&&x.connectionRevision===connection&&x.current&&digits(x.location)&&x.tiktokDecrease?.enabled&&!["Sending","Review"].includes(x.tiktokDecrease.status)&&(!x.tiktokDecrease.lastAttempt||now-Date.parse(x.tiktokDecrease.lastAttempt)>=3600000)).sort((a,b)=>String(a.tiktokDecrease.lastAttempt||"").localeCompare(String(b.tiktokDecrease.lastAttempt||"")))[0];
 return r?{kind:"stock",id:r.id,connection,productId:r.listingId,sku:r.externalSku,warehouse:r.location,maximum:Math.min(channelReservationLimit(s,"tiktok",connection,r.productId,r.variantId,r.current.stock,r.id),r.tiktokDecrease.cap),version:r.current.version,lastAttempt:r.tiktokDecrease.lastAttempt}:null;
}
export function reserveTikTokWrite(s,expected,connection){const n=nextTikTokWrite(s,connection);if(!n||JSON.stringify(n)!==JSON.stringify(expected))return null;const at=new Date().toISOString();if(n.kind==="job"){const j=list(s).find(x=>x.id===n.job.id);j.status="Sending";j.attemptAt=at;}else{const p=s.channelReconciliation.find(x=>x.id===n.id).tiktokDecrease;p.lastAttempt=at;p.status="Sending";}return {...n,attemptAt:at};}
export function tiktokWriteValid(s,a,connection){try{if(a.kind==="job"){const j=list(s).find(x=>x.id===a.job.id&&x.connection===connection);if(!j||j.status!=="Sending"||j.attemptAt!==a.attemptAt)return false;if(j.kind!=="shipment")mapping(s,j.input.mappingId,connection);return true;}const r=mapping(s,a.id,connection),p=r.tiktokDecrease;return p?.enabled&&p.status==="Sending"&&p.lastAttempt===a.attemptAt&&r.current.version===a.version&&Math.min(channelReservationLimit(s,"tiktok",connection,r.productId,r.variantId,r.current.stock,r.id),p.cap)===a.maximum;}catch{return false;}}
export function finishTikTokWrite(s,a,result){if(a.kind==="job"){const j=list(s).find(x=>x.id===a.job.id&&x.status==="Sending"&&x.attemptAt===a.attemptAt);if(j){j.status=result.status;j.reference=result.reference||"";}}else{const p=s.channelReconciliation?.find(x=>x.id===a.id)?.tiktokDecrease;if(p?.lastAttempt===a.attemptAt&&p.status==="Sending"){p.status=result.status;p.reference=result.reference||"";}}}
const accepted=r=>typeof r.request_id==="string"&&r.request_id?{status:"Accepted",reference:r.request_id}:{status:"Review"};
export async function executeTikTokWrite(c,a,guard,fetcher=fetch){
 const kind=a.kind==="stock"?"stock":a.job.kind,x=a.kind==="stock"?a:a.job.input;
 if(kind==="shipment"){const path="/fulfillment/202309/packages/"+x.packageId,p=(await tiktokRequest(c,path,null,fetcher)).data;if(p?.package_id!==x.packageId||p.shipping_type!=="SELLER"||p.package_status!=="TO FULFILL"||p.tracking_number||!Array.isArray(p.orders)||p.orders.length!==1||p.orders[0].id!==x.orderId||!await guard())return {status:"Review"};return accepted(await tiktokRequest(c,path+"/ship",{self_shipment:{tracking_number:x.tracking,shipping_provider_id:x.providerId}},fetcher));}
 const path="/product/202309/products/"+x.productId,p=(await tiktokRequest(c,path,null,fetcher)).data;if(p?.id!==x.productId||!Array.isArray(p.skus))return {status:"Review"};const matches=p.skus.filter(y=>y.seller_sku===x.sku);if(matches.length!==1||!digits(matches[0].id))return {status:"Review"};const sku=matches[0];
 if(kind==="stock"){const inv=(sku.inventory||[]).filter(y=>y.warehouse_id===x.warehouse);if(inv.length!==1||!qty(inv[0].quantity)||!qty(x.maximum)||inv[0].backorder_quantity>0)return {status:"Review"};if(inv[0].quantity<=x.maximum)return {status:"Within allocation"};if(!await guard())return {status:"Review"};return accepted(await tiktokRequest(c,path+"/inventory/update",{skus:[{id:sku.id,inventory:[{warehouse_id:x.warehouse,quantity:x.maximum}]}],sku_warehouse_stock_update_mode:"INCREMENTAL"},fetcher));}
 if(kind==="price"){if(p.status!=="ACTIVATE"||sku.price?.currency!==x.currency||!price(String(sku.price.amount))||Number(sku.price.amount)!==Number(x.expectedPrice)||sku.price.sale_price!=null||!await guard())return {status:"Review"};return accepted(await tiktokRequest(c,path+"/prices/update",{skus:[{id:sku.id,price:{amount:x.price,currency:x.currency}}]},fetcher));}
 if(kind==="activate"){if(p.status!=="SELLER_DEACTIVATED"||!await guard())return {status:"Review"};return accepted(await tiktokRequest(c,"/product/202309/products/activate",{product_ids:[x.productId]},fetcher));}
 return {status:"Review"};
}
