// Only versioned, non-financial edits are supported. Never persist credentials.
export const offlineEdit=(path,method,body)=>method==="PUT"&&/^\/admin\/(brand|marketing|newsletter-rule|products\/\d+|seo\/(store|\d+))$/.test(path)&&Number.isSafeInteger(body?.version);
export const transient=e=>e?.network===true||[500,502,503,504].includes(e?.status);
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
   const record=await store.get(auth.key);if(!record)return;
   const queue=record.queue||[record];const row=queue[0];if(!row||row.blocked)return;
   const replace=async(items)=>items.length?store.put({scope:auth.key,queue:items}):store.remove(auth.key);
   if(now()-row.createdAt>86400000){await replace([{...row,blocked:"Saved edit expired; review and save again."},...queue.slice(1)]);notify("review",row);return;}
   if(getToken()!==auth.token)return;
   try{
    await send(row.path,"PUT",row.body,row.id,auth.token);
    await replace(queue.slice(1));notify("synced",row);
   }catch(e){
    if(!transient(e)){await replace([{...row,blocked:e.message||"Server rejected this edit."},...queue.slice(1)]);notify("review",row);}
   }
  }finally{busy=false;}
 }
 async function save(path,method,body){
  const auth=await current();if(!auth||!offlineEdit(path,method,body))return null;
  if(busy)throw Error("A saved edit is being synchronized. Please try again.");
  busy=true;
  try{
   const existing=await store.get(auth.key);
   const queue=existing?(existing.queue||[existing]):[];
   if(queue.some(r=>r.blocked))throw Error("A saved edit needs review before adding changes.");
   if(queue.length>=20)throw Error("Offline queue full. Reconnect before saving more changes.");
   const group=p=>/^\/admin\/(brand|marketing|newsletter-rule|seo\/store)$/.test(p)?"store":p.replace("/seo/","/products/");
   if(queue.some(r=>group(r.path)===group(path)))throw Error("An edit for this record is already pending. Wait for sync before editing it again.");
   const row={scope:auth.key,path,body:structuredClone(body),id:id(),createdAt:now()};
   // Persist BEFORE the request, including ambiguous network failures.
   if(existing){await store.put({scope:auth.key,queue:[...queue,row]});notify("pending",row);throw pendingError();}
   await store.add({scope:auth.key,queue:[row]});
   if(getToken()!==auth.token)throw pendingError();
   try{const result=await send(path,method,body,row.id,auth.token);await store.remove(auth.key);return {result};}
   catch(e){if(transient(e)){notify("pending",row);throw pendingError();}await store.remove(auth.key);throw e;}
  }finally{busy=false;}
 }
 async function status(){const auth=await current();if(!auth)return null;const record=await store.get(auth.key);if(!record)return null;const queue=record.queue||[record];return {...queue[0],count:queue.length};}
 async function discard(){if(busy)throw Error("Synchronization in progress.");const auth=await current();if(auth){await store.remove(auth.key);notify("discarded");}}
 return {save,flush,status,discard};
}
