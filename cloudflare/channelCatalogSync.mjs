import {buildChannelFeed} from "../checkout-service/channelFeed.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const fingerprint=row=>JSON.stringify(row);
const config=shop=>shop.googleCatalogSync??={enabled:false,revision:0,connection:"",entries:[]};
export function catalogSyncView(shop,connection,storeUrl){
 const c=shop.googleCatalogSync||{enabled:false,revision:0,entries:[]};let rows=[];try{rows=buildChannelFeed(shop.products||[],storeUrl).rows;}catch{}
 const byId=new Map(rows.map(r=>[Number(r.id),r]));
 return {enabled:c.enabled,autoRemove:c.autoRemove===true,revision:c.revision,connected:!!connection,reconnect:c.enabled&&c.connection!==connection,entries:c.entries.map(({sentFingerprint,attemptFingerprint,...e})=>({...e,eligible:byId.has(e.productId),changed:byId.has(e.productId)&&sentFingerprint!==fingerprint(byId.get(e.productId))})),eligible:rows.map(r=>({id:Number(r.id),name:r.title,price:r.price,availability:r.availability}))};
}
export function configureCatalogSync(shop,b,connection,storeUrl){
 const c=config(shop);if(b.revision!==c.revision)fail("Sync settings changed. Refresh.",409);
 if(typeof b.enabled!=="boolean"||!Array.isArray(b.ids)||b.ids.length>100||!b.ids.every(Number.isSafeInteger)||new Set(b.ids).size!==b.ids.length)fail("Select up to 100 unique products.");
 if(b.enabled&&(!connection||b.confirm!==true||!b.ids.length))fail("Connect Google and confirm automatic product updates.",409);
 const eligible=new Set(buildChannelFeed(shop.products||[],storeUrl).rows.map(r=>Number(r.id)));
 if(b.autoRemove!==undefined&&typeof b.autoRemove!=="boolean")fail("Invalid removal preference.");
 if(b.autoRemove===true&&b.confirmRemoval!==true)fail("Confirm removal of previously managed unpublished inputs.");
 if(b.enabled&&b.ids.some(id=>!eligible.has(id)&&!(c.connection===connection&&c.entries.some(e=>e.productId===id))))fail("Select eligible published physical products.",409);
 const old=c.connection===connection?new Map(c.entries.map(e=>[e.productId,e])):new Map();
 c.entries=b.ids.map(id=>{const prior=old.get(id);return prior?{...prior,status:b.retryReview&&["Review","Reviewed"].includes(prior.status)?"Pending":prior.status,...(b.retryReview&&["Review","Reviewed"].includes(prior.status)?{lastAttemptAt:null}:{})}:{productId:id,status:"Pending",sentFingerprint:null,lastAttemptAt:null};});
 c.enabled=b.enabled;c.autoRemove=b.autoRemove===true;c.connection=connection||"";c.revision++;return catalogSyncView(shop,connection,storeUrl);
}
export function nextCatalogSync(shop,connection,storeUrl,now=Date.now()){
 const c=shop.googleCatalogSync;if(!c?.enabled||!connection||c.connection!==connection)return null;
 let rows;try{rows=buildChannelFeed(shop.products||[],storeUrl).rows;}catch{return null;}
 const byId=new Map(rows.map(r=>[Number(r.id),r]));
 for(const e of [...c.entries].sort((a,b)=>String(a.lastAttemptAt||"").localeCompare(String(b.lastAttemptAt||"")))){
  const row=byId.get(e.productId),product=shop.products?.find(p=>p.id===e.productId);if(["Review","Sending","Reviewed"].includes(e.status)||e.lastAttemptAt&&now-Date.parse(e.lastAttemptAt)<3600000)continue;
  if(!row){if(c.autoRemove&&e.sentFingerprint&&e.inputName&&(!product||product.published===false))return {kind:"remove",productId:e.productId,hash:e.sentFingerprint,name:e.inputName,revision:c.revision,connection};continue;}
  const hash=fingerprint(row);if(e.sentFingerprint===hash)continue;
  return {kind:"upsert",productId:e.productId,hash,revision:c.revision,connection};
 }return null;
}
export function reserveCatalogSync(shop,expected,connection,storeUrl,now=new Date().toISOString()){
 const next=nextCatalogSync(shop,connection,storeUrl,Date.parse(now));if(!next||JSON.stringify(next)!==JSON.stringify(expected))return null;
 const e=shop.googleCatalogSync.entries.find(x=>x.productId===expected.productId);e.status="Sending";e.lastAttemptAt=now;e.attemptFingerprint=expected.hash;return {...expected,attemptAt:now};
}
export function finishCatalogSync(shop,attempt,result){
 const c=shop.googleCatalogSync,e=c?.entries.find(x=>x.productId===attempt.productId);
 if(!e||c.connection!==attempt.connection||e.attemptFingerprint!==attempt.hash||e.lastAttemptAt!==attempt.attemptAt||e.status!=="Sending")return;
 e.status=result.status==="Removed"&&attempt.kind==="remove"?"Removed":result.status==="Accepted"&&attempt.kind!=="remove"?"Accepted":"Review";e.lastResult=e.status==="Removed"?"Managed input removed; processed listing may take time to update":e.status==="Accepted"?"Input accepted; listing approval not verified":"Check provider before retrying";
 if(e.status==="Accepted"){e.sentFingerprint=attempt.hash;e.inputName=typeof result.name==="string"?result.name:null;}else if(e.status==="Removed"){e.sentFingerprint=null;e.inputName=null;}
}

export function catalogRemovalValid(shop,a,connection){const c=shop.googleCatalogSync,e=c?.entries.find(x=>x.productId===a.productId),p=shop.products?.find(x=>x.id===a.productId);return !!c?.enabled&&c.autoRemove===true&&c.revision===a.revision&&c.connection===connection&&e?.status==="Sending"&&e.lastAttemptAt===a.attemptAt&&e.inputName===a.name&&e.sentFingerprint===a.hash&&(!p||p.published===false);}
