import {buildChannelFeed} from "../checkout-service/channelFeed.mjs";
import {marketplacePayload} from "./marketplaceAdapters.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const cfg=s=>s.metaCatalogSync??={enabled:false,revision:0,connection:"",entries:[]};
function eligible(s,url){return buildChannelFeed(s.products||[],url).rows;}
function payload(s,e,url){const p=s.products?.find(p=>p.id===e.productId),row=eligible(s,url).find(r=>Number(r.id)===e.productId);if(!row||!p)return null;return marketplacePayload("meta",s.id,row,p,e);}
export function metaCatalogView(s,connection,url){const c=s.metaCatalogSync||{enabled:false,revision:0,entries:[]};return {enabled:c.enabled,autoRemove:c.autoRemove===true,revision:c.revision,connected:!!connection,reconnect:c.enabled&&c.connection!==connection,eligible:eligible(s,url).map(r=>({id:Number(r.id),name:r.title,price:r.price})),entries:c.entries.map(({sentFingerprint,attemptFingerprint,...e})=>({...e,eligible:!!payload(s,e,url)}))};}
export function configureMetaCatalog(s,b,connection,url){
 const c=cfg(s);if(c.revision!==b.revision||typeof b.enabled!=="boolean"||!Array.isArray(b.entries)||b.entries.length>100)fail("Settings changed or invalid entries.",409);
 if(b.enabled&&(!connection||b.confirm!==true||!b.entries.length))fail("Connect Meta and confirm staged catalog updates.",409);
 if(c.entries.some(e=>e.status==="Sending"&&Date.now()-Date.parse(e.lastAttempt)<15*60000))fail("Submission in progress.",409);
 if(b.autoRemove!==undefined&&typeof b.autoRemove!=="boolean")fail("Invalid removal preference.");
 if(b.autoRemove===true&&b.confirmRemoval!==true)fail("Confirm removal of managed unpublished items.");
 const old=c.connection===connection?new Map(c.entries.map(e=>[e.productId,e])):new Map(),ids=new Set(),entries=[];
 for(const e of b.entries){if(!Number.isSafeInteger(e.productId)||ids.has(e.productId)||typeof e.brand!=="string"||!e.brand.trim()||e.brand.length>100||!["new","used","refurbished"].includes(e.condition))fail("Enter each product's actual brand and condition.");ids.add(e.productId);
  const prior=old.get(e.productId);const next={productId:e.productId,brand:e.brand.trim(),condition:e.condition,status:"Pending",lastAttempt:null};
  if(b.enabled&&!payload(s,next,url)&&!prior?.sentFingerprint)fail("Select eligible public products.",409);
  if(prior?.status==="Sending"&&Date.now()-Date.parse(prior.lastAttempt)<15*60000)fail("Submission in progress.",409);
  entries.push({...prior,...next,...(prior?{sentFingerprint:prior.sentFingerprint||null,status:b.retryReview&&["Review","Sending","Reviewed"].includes(prior.status)?"Pending":prior.status==="Sending"?"Review":prior.status,lastAttempt:b.retryReview?null:prior.lastAttempt}:{} )});
 }
 c.enabled=b.enabled;c.autoRemove=b.autoRemove===true;c.connection=connection||"";c.revision++;c.entries=entries;return metaCatalogView(s,connection,url);
}
export function nextMetaCatalog(s,connection,url,now=Date.now()){
 const c=s.metaCatalogSync;if(!c?.enabled||!connection||c.connection!==connection)return null;
 for(const e of [...c.entries].sort((a,b)=>String(a.lastAttempt||"").localeCompare(String(b.lastAttempt||"")))){if(["Review","Sending","Reviewed"].includes(e.status)||e.lastAttempt&&now-Date.parse(e.lastAttempt)<3600000)continue;const p=payload(s,e,url);if(!p){const product=s.products?.find(x=>x.id===e.productId);if(c.autoRemove&&e.sentFingerprint&&/^[1-9][0-9]{0,29}$/.test(e.managedReference||"")&&(!product||product.published===false))return {kind:"remove",productId:e.productId,connection,revision:c.revision,hash:e.sentFingerprint,reference:e.managedReference,sku:"buildzy-"+s.id+"-"+e.productId};continue;}const hash=JSON.stringify(p);if(hash===e.sentFingerprint)continue;return {productId:e.productId,connection,revision:c.revision,hash,payload:p};}return null;
}
export function reserveMetaCatalog(s,a,connection,url,now=new Date().toISOString()){const n=nextMetaCatalog(s,connection,url,Date.parse(now));if(!n||JSON.stringify(n)!==JSON.stringify(a))return null;const e=cfg(s).entries.find(x=>x.productId===a.productId);e.status="Sending";e.lastAttempt=now;e.attemptFingerprint=a.hash;return {...a,attemptAt:now};}
export function metaCatalogValid(s,a,connection,url){const c=s.metaCatalogSync,e=c?.entries.find(x=>x.productId===a.productId);return !!c?.enabled&&c.connection===connection&&c.revision===a.revision&&e?.status==="Sending"&&e.lastAttempt===a.attemptAt&&(a.kind==="remove"?c.autoRemove===true&&e.managedReference===a.reference&&e.sentFingerprint===a.hash&&(!s.products?.find(x=>x.id===a.productId)||s.products.find(x=>x.id===a.productId).published===false):JSON.stringify(payload(s,e,url))===a.hash);}
export function finishMetaCatalog(s,a,result){const c=s.metaCatalogSync,e=c?.entries.find(x=>x.productId===a.productId);if(!e||c.connection!==a.connection||c.revision!==a.revision||e.status!=="Sending"||e.lastAttempt!==a.attemptAt)return;e.status=a.kind==="remove"?(result.status==="Removed"?"Removed":"Review"):(result.status==="Staged"?"Staged":"Review");e.reference=result.reference||"";if(e.status==="Staged"){e.sentFingerprint=a.hash;e.managedReference=result.reference;}if(e.status==="Removed"){e.sentFingerprint=null;e.managedReference=null;}}
