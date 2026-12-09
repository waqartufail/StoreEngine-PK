import {ebayLocalItem,ebayLocalItems} from "./ebayLocalItem.mjs";
import {replenishmentPlan,plannedQuantity,recordReplenishment,samePlan} from "./marketplaceReplenishment.mjs";
import {channelReservationLimit} from "../checkout-service/channelReservations.mjs";
import {ebayHost} from "./marketplaceAdapters.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const qty=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000;
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
const list=s=>s.ebayStockPolicies??=[];
const product=(s,p)=>{const x=ebayLocalItem(s,p);return x&&qty(x.stock)?x:null;};
export function ebayStockView(s,connection,environment){return {connected:!!connection,environment,products:ebayLocalItems(s).filter(p=>qty(p.stock)),policies:list(s).map(({connection:c,...p})=>({...p,connected:c===connection,localStock:product(s,p)?.stock??null}))};}
export function configureEbayStock(s,b,connection,environment){
 if(b.action==="disable"){const p=list(s).find(x=>x.id===b.id);if(!p)fail("Policy not found.",404);if(p.status==="Sending"&&Date.now()-Date.parse(p.lastAttempt)<15*60000)fail("Submission in progress; wait for review.",409);p.enabled=false;p.status="Disabled";p.revision++;return ebayStockView(s,connection,environment);}
 if(b.action!=="save"||!connection||b.confirm!==true||!id(b.offerId)||!qty(b.cap)||!product(s,b)||!["production","sandbox"].includes(environment))fail("Select exact offer, product and allocation cap.");
 const old=list(s).find(p=>p.productId===b.productId&&(p.variantId??null)===(b.variantId??null));
 if(old?.status==="Sending"&&Date.now()-Date.parse(old.lastAttempt)<15*60000)fail("Submission in progress.",409);
 if(list(s).some(p=>p.id!==old?.id&&p.connection===connection&&p.offerId===b.offerId))fail("Offer already assigned.",409);
 if(!old&&list(s).length>=100)fail("Policy limit reached.",409);
 const p={id:old?.id||crypto.randomUUID(),revision:(old?.revision||0)+1,connection,environment,productId:b.productId,variantId:b.variantId??null,offerId:b.offerId,cap:b.cap,enabled:true,status:"Pending",lastAttempt:null};
 if(old)Object.assign(old,p);else list(s).push(p);return ebayStockView(s,connection,environment);
}
export function nextEbayStock(s,connection,now=Date.now()){const candidates=list(s).flatMap(p=>{const x=product(s,p);if(!x||!p.enabled||p.connection!==connection||["Sending","Review"].includes(p.status)||p.lastAttempt&&now-Date.parse(p.lastAttempt)<3600000)return [];return [{id:p.id,revision:p.revision,connection,environment:p.environment,sku:x.sku,offerId:p.offerId,version:x.version,...(p.variantId!=null?{maximum:Math.min(p.cap,p.environment==="production"?channelReservationLimit(s,"ebay",connection,p.productId,p.variantId,x.stock):x.stock),allowIncrease:false}:replenishmentPlan(s,"ebay",p.id,connection,Math.min(p.cap,p.environment==="production"?channelReservationLimit(s,"ebay",connection,p.productId,null,x.stock):x.stock),now)),previous:p.lastAttempt}];});return candidates.sort((a,b)=>String(a.previous||"").localeCompare(String(b.previous||"")))[0]||null;}
export function reserveEbayStock(s,a,connection,now=new Date().toISOString()){const n=nextEbayStock(s,connection,Date.parse(now));if(!n||JSON.stringify(n)!==JSON.stringify(a))return null;const p=list(s).find(x=>x.id===a.id);p.status="Sending";p.lastAttempt=now;return {...a,attemptAt:now};}
export function ebayStockValid(s,a,connection){const p=list(s).find(x=>x.id===a.id),x=p&&product(s,p);return !!x&&p.enabled&&p.connection===connection&&p.revision===a.revision&&p.status==="Sending"&&p.lastAttempt===a.attemptAt&&x.version===a.version&&x.sku===a.sku&&(p.variantId!=null?a.allowIncrease===false&&a.maximum===Math.min(p.cap,p.environment==="production"?channelReservationLimit(s,"ebay",connection,p.productId,p.variantId,x.stock):x.stock):samePlan(s,"ebay",p.id,connection,Math.min(p.cap,p.environment==="production"?channelReservationLimit(s,"ebay",connection,p.productId,null,x.stock):x.stock),a));}
export function finishEbayStock(s,a,r){const p=list(s).find(x=>x.id===a.id);if(p?.revision===a.revision&&p.status==="Sending"&&p.lastAttempt===a.attemptAt){p.status=r.status;p.reference=r.reference||"";p.lastQuantity=r.quantity??null;recordReplenishment(s,"ebay",a.id,a,r);}}
export async function executeEbayStock(c,a,guard,fetcher=fetch){
 if((c.environment||"sandbox")!==a.environment||!qty(a.maximum))return {status:"Review"};
 const host=ebayHost(c),headers={Authorization:"Bearer "+c.token,Accept:"application/json"},opts=()=>({headers,redirect:"manual",signal:AbortSignal.timeout(12000)});
 const read=async path=>{const r=await fetcher(host+path,opts());if(!r.ok)fail("eBay stock lookup unavailable.",502);return r.json();};
 const item=await read("/sell/inventory/v1/inventory_item/"+encodeURIComponent(a.sku)),offer=await read("/sell/inventory/v1/offer/"+encodeURIComponent(a.offerId));
 const availability=item.availability?.shipToLocationAvailability;
 if(item.sku!==a.sku||offer.sku!==a.sku||offer.offerId!==a.offerId||offer.status!=="PUBLISHED"||!qty(offer.availableQuantity)||!qty(availability?.quantity)||availability.allocationByFormat||availability.availabilityDistributions?.length)return {status:"Review"};
 // Multiple active offers for the same SKU need an explicit allocation model.
 const offers=await read("/sell/inventory/v1/offer?"+new URLSearchParams({sku:a.sku,limit:"2"}));
 if(!Array.isArray(offers.offers)||offers.offers.length!==1||offers.offers[0].offerId!==a.offerId||offers.total!==1)return {status:"Review"};
 const current=Math.min(offer.availableQuantity,availability.quantity),target=plannedQuantity(current,a);if(target===null)return {status:"Review"};if(a.allowIncrease&&target>current&&offer.availableQuantity!==availability.quantity)return {status:"Review"};
 if(target===offer.availableQuantity&&target===availability.quantity)return {status:"Within allocation",quantity:target,previous:current};
 if(!await guard())return {status:"Review"};
 const r=await fetcher(host+"/sell/inventory/v1/bulk_update_price_quantity",{...opts(),method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({requests:[{sku:a.sku,shipToLocationAvailability:{quantity:target},offers:[{offerId:a.offerId,availableQuantity:target}]}]})});
 if(!r.ok)return {status:"Review"};const data=await r.json(),row=data.responses?.[0];return data.responses?.length===1&&row.sku===a.sku&&row.offerId===a.offerId&&row.statusCode===200?{status:"Accepted",reference:a.offerId,quantity:target,previous:current}:{status:"Review"};
}
