import {buildChannelFeed} from "../checkout-service/channelFeed.mjs";
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const fingerprint=row=>JSON.stringify(row);
const config=shop=>shop.googleCatalogSync??={enabled:false,revision:0,connection:"",entries:[]};
export function catalogSyncView(shop,connection,storeUrl){
 const c=shop.googleCatalogSync||{enabled:false,revision:0,entries:[]};let rows=[];try{rows=buildChannelFeed(shop.products||[],storeUrl).rows;}catch{}
 const byId=new Map(rows.map(r=>[Number(r.id),r]));
 return {enabled:c.enabled,revision:c.revision,connected:!!connection,reconnect:c.enabled&&c.connection!==connection,entries:c.entries.map(({sentFingerprint,attemptFingerprint,...e})=>({...e,eligible:byId.has(e.productId),changed:byId.has(e.productId)&&sentFingerprint!==fingerprint(byId.get(e.productId))})),eligible:rows.map(r=>({id:Number(r.id),name:r.title,price:r.price,availability:r.availability}))};
}
export function configureCatalogSync(shop,b,connection,storeUrl){
 const c=config(shop);if(b.revision!==c.revision)fail("Sync settings changed. Refresh.",409);
 if(typeof b.enabled!=="boolean"||!Array.isArray(b.ids)||b.ids.length>100||!b.ids.every(Number.isSafeInteger)||new Set(b.ids).size!==b.ids.length)fail("Select up to 100 unique products.");
 if(b.enabled&&(!connection||b.confirm!==true||!b.ids.length))fail("Connect Google and confirm automatic product updates.",409);
 const eligible=new Set(buildChannelFeed(shop.products||[],storeUrl).rows.map(r=>Number(r.id)));
 if(b.enabled&&b.ids.some(id=>!eligible.has(id)))fail("Select eligible published physical products.",409);
 const old=c.connection===connection?new Map(c.entries.map(e=>[e.productId,e])):new Map();
 c.entries=b.ids.map(id=>{const prior=old.get(id);return prior?{...prior,status:b.retryReview&&prior.status==="Review"?"Pending":prior.status,...(b.retryReview&&prior.status==="Review"?{lastAttemptAt:null}:{})}:{productId:id,status:"Pending",sentFingerprint:null,lastAttemptAt:null};});
 c.enabled=b.enabled;c.connection=connection||"";c.revision++;return catalogSyncView(shop,connection,storeUrl);
}
export function nextCatalogSync(shop,connection,storeUrl,now=Date.now()){
 const c=shop.googleCatalogSync;if(!c?.enabled||!connection||c.connection!==connection)return null;
 let rows;try{rows=buildChannelFeed(shop.products||[],storeUrl).rows;}catch{return null;}
 const byId=new Map(rows.map(r=>[Number(r.id),r]));
 for(const e of [...c.entries].sort((a,b)=>String(a.lastAttemptAt||"").localeCompare(String(b.lastAttemptAt||"")))){
  const row=byId.get(e.productId);if(!row||e.status==="Review"||e.status==="Sending"||e.lastAttemptAt&&now-Date.parse(e.lastAttemptAt)<3600000)continue;
  const hash=fingerprint(row);if(e.sentFingerprint===hash)continue;
  return {productId:e.productId,hash,revision:c.revision,connection};
 }return null;
}
export function reserveCatalogSync(shop,expected,connection,storeUrl,now=new Date().toISOString()){
 const next=nextCatalogSync(shop,connection,storeUrl,Date.parse(now));if(!next||JSON.stringify(next)!==JSON.stringify(expected))return null;
 const e=shop.googleCatalogSync.entries.find(x=>x.productId===expected.productId);e.status="Sending";e.lastAttemptAt=now;e.attemptFingerprint=expected.hash;return {...expected,attemptAt:now};
}
export function finishCatalogSync(shop,attempt,result){
 const c=shop.googleCatalogSync,e=c?.entries.find(x=>x.productId===attempt.productId);
 if(!e||c.connection!==attempt.connection||e.attemptFingerprint!==attempt.hash||e.lastAttemptAt!==attempt.attemptAt||e.status!=="Sending")return;
 e.status=result.status==="Accepted"?"Accepted":"Review";e.lastResult=result.status==="Accepted"?"Input accepted; listing approval not verified":"Check provider before retrying";
 if(e.status==="Accepted")e.sentFingerprint=attempt.hash;
}
