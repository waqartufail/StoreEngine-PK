// Only versioned, non-financial edits are supported. Never persist credentials.
export const offlineEdit=(path,method,body)=>method==="PUT"&&/^\/admin\/(brand|seo\/(store|\d+))$/.test(path)&&Number.isSafeInteger(body?.version);
export const transient=e=>!e?.tenantMaintenance&&(e?.network===true||[502,503,504].includes(e?.status));
const pendingError=()=>Object.assign(Error("Saved on this device. Changes will sync automatically when the connection returns."),{localPending:true});
const dbName="buildzy-offline-edits-v1";
function open(){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open(dbName,1);
  request.onupgradeneeded=()=>request.result.createObjectStore("edits",{keyPath:"scope"});
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
 });
}
async function transaction(mode,fn){
 const db=await open();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction("edits",mode),store=tx.objectStore("edits");
  let result;const req=fn(store);req.onsuccess=()=>{result=req.result;};
  tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error("Offline storage aborted"));
 });}finally{db.close();}
}
const storage={get:scope=>transaction("readonly",s=>s.get(scope)),add:row=>transaction("readwrite",s=>s.add(row)),put:row=>transaction("readwrite",s=>s.put(row)),remove:scope=>transaction("readwrite",s=>s.delete(scope))};
async function scopeFor(endpoint,token){
 const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(endpoint+"\n"+token));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
}
export function createOfflineSync({endpoint,getToken,send,store=storage,scope=scopeFor,notify=()=>{},now=Date.now,id=()=>crypto.randomUUID()}){
 let busy=false;
 async function current(){const token=getToken();return token?{token,key:await scope(endpoint,token)}:null;}
 async function flush(){
  if(busy)return;busy=true;
  try{
   const auth=await current();if(!auth)return;
   const row=await store.get(auth.key);if(!row||row.blocked)return;
   if(now()-row.createdAt>86400000){await store.put({...row,blocked:"Saved edit expired; review and save again."});notify("review",row);return;}
   if(getToken()!==auth.token)return;
   try{
    await send(row.path,"PUT",row.body,row.id,auth.token);
    await store.remove(auth.key);notify("synced",row);
   }catch(e){
    if(!transient(e)){await store.put({...row,blocked:e.message||"Server rejected this edit."});notify("review",row);}
   }
  }finally{busy=false;}
 }
 async function save(path,method,body){
  const auth=await current();if(!auth||!offlineEdit(path,method,body))return null;
  if(busy)throw Error("A saved edit is being synchronized. Please try again.");
  busy=true;
  try{
   const existing=await store.get(auth.key);
   if(existing){if(existing.blocked)throw Error("A saved edit needs review. Discard it before saving another change.");throw pendingError();}
   const row={scope:auth.key,path,body:structuredClone(body),id:id(),createdAt:now()};
   // Persist BEFORE the request, including ambiguous network failures.
   await store.add(row);
   if(getToken()!==auth.token)throw pendingError();
   try{const result=await send(path,method,body,row.id,auth.token);await store.remove(auth.key);return {result};}
   catch(e){if(transient(e)){notify("pending",row);throw pendingError();}await store.remove(auth.key);throw e;}
  }finally{busy=false;}
 }
 async function status(){const auth=await current();return auth?await store.get(auth.key):null;}
 async function discard(){if(busy)throw Error("Synchronization in progress.");const auth=await current();if(auth){await store.remove(auth.key);notify("discarded");}}
 return {save,flush,status,discard};
}
