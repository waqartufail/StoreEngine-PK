import {ebayLocalItem,ebayLocalItems} from "./ebayLocalItem.mjs";
// Opt-in bounded price propagation, independent of manual write queues.
import {executeDarazPrice} from "./darazWrites.mjs";
import {reconciliationView} from "./channelReconciliation.mjs";
import {performAmazonWrite} from "./amazonWrites.mjs";
import {executeTikTokWrite} from "./tiktokWrites.mjs";
import {executeEbayWrite} from "./ebaySandboxWrites.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const channels=["amazon","tiktok","ebay","daraz"],amount=x=>typeof x==="string"&&/^\d{1,9}(?:\.\d{1,2})?$/.test(x)&&Number(x)>0,factor=x=>typeof x==="string"&&/^\d{1,5}(?:\.\d{1,8})?$/.test(x)&&Number(x)>0;
const policies=s=>s.channelPricePolicies??=[];
function resolve(s,p,connections){
 if(!connections[p.channel]||p.connection!==connections[p.channel])return null;
 let product,input,variant=null;
 if(p.channel==="ebay"){const x=ebayLocalItem(s,p);if(!x)return null;product=x.product;variant=x.variant;input={productId:p.productId,localVariantId:p.variantId??null,sku:x.sku,offerId:p.offerId};}
 else {const r=reconciliationView(s).rows.find(r=>r.id===p.mappingId&&r.channel===p.channel&&r.connectionRevision===p.connection&&r.current&&(p.channel!=="amazon"||r.location==="DEFAULT"));if(!r)return null;product=s.products?.find(x=>x.id===r.productId);input={mappingId:r.id,sku:r.externalSku,productId:r.listingId,warehouse:r.location};if(product?.variants?.length){variant=product.variants.find(v=>v.id===r.variantId);if(!variant)return null;}if(p.channel==="amazon"&&r.listingId!==r.externalSku)return null;if(p.channel==="tiktok"&&(!/^\d+$/.test(r.listingId)||!/^\d+$/.test(r.location)))return null;input.localVariantId=variant?.id??null;if(p.channel==="daraz"){if(r.location||!/^\d+$/.test(r.listingId)||!r.externalSku)return null;input.localVariantId=variant?.id??null;}}
 if(!product||product.productType==="digital"||product.productType==="bundle"||product.published===false||!Number.isFinite(product.salePrice)||product.salePrice<=0)return null;
 const localPrice=variant&&p.variantBasePrice!=null?Number(p.variantBasePrice):product.salePrice;
 const target=(Math.round(localPrice*Number(p.factor)*100)/100).toFixed(2);
 if(!amount(target)||Number(target)<Number(p.minimum)||Number(target)>Number(p.maximum))return {product,variant,input,localPrice,blocked:true,target};
 return {product,variant,input,localPrice,target};
}
export function pricePolicyView(s,connections){return {policies:policies(s).map(p=>{const r=resolve(s,p,connections);const {connection,...safe}=p;return {...safe,connected:connections[p.channel]===connection,productName:r? r.product.name+(r.variant?" / "+r.variant.label:""):"Unavailable",variantId:r?.variant?.id??null,localPrice:r?.localPrice??null,target:r?.target??null,outsideBounds:r?.blocked===true};}),mappings:reconciliationView(s).rows.filter(r=>channels.includes(r.channel)&&connections[r.channel]===r.connectionRevision&&r.current&&(r.channel==="daraz"?!r.location:r.channel==="amazon"?r.listingId===r.externalSku:r.channel==="tiktok"?/^\d+$/.test(r.listingId)&&/^\d+$/.test(r.location):false)&&(r.channel!=="amazon"||r.location==="DEFAULT")).map(r=>({id:r.id,channel:r.channel,name:r.current.name+(r.current.variant?" / "+r.current.variant:""),variantId:r.variantId??null,sku:r.externalSku,listingId:r.listingId})),products:ebayLocalItems(s),channels:channels.map(id=>({id,connected:!!connections[id]}))};}
export function configurePricePolicy(s,b,connections){
 const list=policies(s);
 if(b.action==="disable"){const p=list.find(x=>x.id===b.id);if(!p)fail("Policy unavailable.",404);p.enabled=false;p.revision++;if(p.status!=="Sending")p.status="Disabled";return pricePolicyView(s,connections);}
 if(b.action!=="save"||!channels.includes(b.channel)||!connections[b.channel]||b.confirm!==true||!amount(b.currentPrice)||!factor(b.factor)||!amount(b.minimum)||!amount(b.maximum)||Number(b.minimum)>Number(b.maximum)||!/^[A-Z]{3}$/.test(b.currency||""))fail("Confirm exact current price, currency, positive conversion factor and bounds.");
 if(b.variantBasePrice!=null&&b.variantBasePrice!==""&&(!channels.includes(b.channel)||!amount(b.variantBasePrice)))fail("Enter a valid optional mapped variant base price.");
 if(b.channel==="daraz"&&b.currency!=="PKR")fail("Daraz Pakistan uses PKR.");
 if(!["USD","GBP","EUR","AUD","CAD","PKR","AED","SAR","MYR","SGD","THB","PHP","PLN","BRL","MXN"].includes(b.currency))fail("Choose supported two-decimal currency.");
 const identity=b.channel==="ebay"?String(b.offerId):String(b.mappingId);
 if(b.channel==="ebay"&&(!Number.isSafeInteger(b.productId)||!/^[A-Za-z0-9_-]{1,100}$/.test(b.offerId||"")))fail("Choose exact eBay offer.");
 const old=list.find(p=>p.channel===b.channel&&p.identity===identity);
 if(old?.status==="Sending"&&Date.now()-Date.parse(old.lastAttempt)<15*60000)fail("Submission in progress. Review in seller portal before editing.",409);
 if(!old&&list.length>=200)fail("Policy limit reached.",409);
 const p={id:old?.id||crypto.randomUUID(),revision:(old?.revision||0)+1,channel:b.channel,identity,connection:connections[b.channel],mappingId:b.channel==="ebay"?null:b.mappingId,productId:b.channel==="ebay"?b.productId:null,variantId:b.channel==="ebay"?b.variantId??null:null,offerId:b.channel==="ebay"?b.offerId:null,currency:b.currency,variantBasePrice:b.variantBasePrice?Number(b.variantBasePrice).toFixed(2):null,expectedPrice:Number(b.currentPrice).toFixed(2),factor:b.factor,minimum:b.minimum,maximum:b.maximum,enabled:true,status:"Pending",lastAttempt:null};
 const resolved=resolve(s,p,connections);if(p.variantBasePrice!=null&&!resolved?.variant)fail("A variant base price requires an exact variant mapping.");
 if(!resolved||resolved.blocked)fail("Product or mapping unavailable, or computed target exceeds bounds.",409);
 if(old&&["Review","Sending"].includes(old.status)&&b.confirmReviewed!==true)fail("Review the seller portal and confirm the current price before replacing an uncertain rule.",409);
 if(old)Object.assign(old,p);else list.push(p);return pricePolicyView(s,connections);
}
export function nextPricePolicy(s,connections,now=Date.now()){
 const candidates=policies(s).flatMap(p=>{if(!p.enabled||["Review","Sending"].includes(p.status)||p.lastAttempt&&now-Date.parse(p.lastAttempt)<3600000)return [];const r=resolve(s,p,connections);if(!r||r.blocked||Number(r.target)===Number(p.expectedPrice))return [];if(p.retryRequested&&(p.attemptVersion!==r.product.version||JSON.stringify(p.attemptInput)!==JSON.stringify({...r.input,expectedPrice:p.expectedPrice,price:r.target,currency:p.currency})))return [];const manual=p.channel==="amazon"?s.amazonWrites:p.channel==="tiktok"?s.tiktokWrites:s.ebaySandboxWrites;if((manual||[]).some(j=>j.kind==="price"&&j.connection===p.connection&&["Queued","Sending","Review"].includes(j.status)&&(p.channel==="ebay"?j.input.offerId===p.offerId:j.input.mappingId===p.mappingId)))return [];return [{id:p.id,revision:p.revision,connection:p.connection,channel:p.channel,version:r.product.version,previous:p.lastAttempt,input:{...r.input,expectedPrice:p.expectedPrice,price:r.target,currency:p.currency}}];});
 return candidates.sort((a,b)=>String(a.previous||"").localeCompare(String(b.previous||"")))[0]||null;
}
export function reservePricePolicy(s,a,connections,now=new Date().toISOString()){const n=nextPricePolicy(s,connections,Date.parse(now));if(!n||JSON.stringify(n)!==JSON.stringify(a))return null;const p=policies(s).find(x=>x.id===a.id);p.status="Sending";p.lastAttempt=now;p.attemptInput=structuredClone(a.input);p.attemptVersion=a.version;return {...a,attemptAt:now};}
export function pricePolicyValid(s,a,connection){const p=policies(s).find(x=>x.id===a.id);if(!p?.enabled||p.revision!==a.revision||p.connection!==connection||p.status!=="Sending"||p.lastAttempt!==a.attemptAt)return false;const r=resolve(s,p,{[p.channel]:connection});return !!r&&!r.blocked&&r.product.version===a.version&&r.target===a.input.price&&p.expectedPrice===a.input.expectedPrice&&Object.entries(r.input).every(([k,v])=>a.input[k]===v);}
export function finishPricePolicy(s,a,result){const p=policies(s).find(x=>x.id===a.id);if(!p||p.revision!==a.revision||p.lastAttempt!==a.attemptAt||p.status!=="Sending")return;delete p.retryRequested;p.status=result.status==="Accepted"?"Accepted":"Review";p.verified=result.verified===true;p.reference=result.reference||"";if(p.status==="Accepted")p.expectedPrice=a.input.price;}
export async function executePricePolicy(credentials,a,guard,fetcher=fetch){
 const j={kind:"price",input:a.input,environment:credentials.environment||"sandbox"};
 if(a.channel==="amazon")return performAmazonWrite(credentials,j,fetcher,guard);
 if(a.channel==="tiktok")return executeTikTokWrite(credentials,{kind:"job",job:j},guard,fetcher);
 if(a.channel==="daraz")return executeDarazPrice(credentials,a.input,guard,fetcher);
 if(a.channel==="ebay")return executeEbayWrite(credentials,j,guard,fetcher);
 return {status:"Review"};
}
