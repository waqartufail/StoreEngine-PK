import {ensureSchema} from "./staticCache.mjs";
// Optional derived partitions. The guarded workspace remains the write authority.
// Rows are published atomically, only for the exact source revision. No stale data.
import {route} from "../checkout-service/engine.mjs";
const blockSize=50;
const readyKey=kind=>"block50:"+kind;
const tables={products:"product_read_rows",orders:"order_read_rows",customers:"customer_read_rows"};
export function pageRequest(query){
 if(!query.has("page")&&!query.has("limit"))return null;
 for(const key of ["page","limit","snapshot"]){
  if(query.getAll(key).length>1 || (query.has(key)&&!(key==="snapshot"?/^[0-9a-f]{64}$/:/^[1-9][0-9]*$/).test(query.get(key))))
   throw Object.assign(Error("Invalid pagination."),{status:400});
 }
 const page=Number(query.get("page")||1),limit=Number(query.get("limit")||50);
 if(!Number.isSafeInteger(page)||page<1||page>100000||!Number.isSafeInteger(limit)||limit<1||limit>100)throw Object.assign(Error("Invalid pagination."),{status:400});
 return {page,limit};
}
// Opaque, session-scoped continuity marker. Authorization is independently
// checked for each page. Never return a global revision or session credential.
export async function consistentPage(result,expected,token,storeId,kind,generation,revision){
 const message=JSON.stringify([token,storeId,kind,result.limit,generation,revision]);
 const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(message));
 const snapshot=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
 if(expected!==null&&expected!==snapshot)throw Object.assign(Error("Collection changed. Reload to continue."),{status:409});
 return {...result,snapshot};
}
export function paginate(rows,p){return {items:rows.slice((p.page-1)*p.limit,p.page*p.limit),total:rows.length,...p};}
export async function readEntityPage(db,storeId,kind,p,authority=null){
 const table=Object.hasOwn(tables,kind)&&tables[kind];if(!table)return null;
 const start=(p.page-1)*p.limit,first=Math.floor(start/blockSize),end=Math.ceil((start+p.limit)/blockSize);
 try{
  const [meta,ready,count,rows,model,mode]=await db.batch([
   db.prepare("SELECT revision FROM workspace_meta WHERE id=1"),
   db.prepare("SELECT revision FROM entity_read_ready WHERE store_id=? AND kind=?").bind(storeId,readyKey(kind)),
   db.prepare("SELECT content FROM "+table+" WHERE store_id=? AND position=-1").bind(storeId),
   db.prepare("SELECT position,content FROM "+table+" WHERE store_id=? AND position>=? AND position<? ORDER BY position").bind(storeId,first,end),
   ...!authority?[]:authority.generation?[
    db.prepare("SELECT summary FROM partition_directory WHERE generation=? AND store_id=?").bind(authority.generation,storeId),
    db.prepare("SELECT generation FROM partition_mode WHERE id=1")
   ]:[db.prepare("SELECT revision,content FROM store_read_model WHERE id=1")]
  ]);
  const revision=meta.results[0]?.revision;
  if(revision==null||ready.results[0]?.revision!==revision)return null;
  const info=JSON.parse(count.results[0].content);
  const total=info.total;
  if(info.storeId!==storeId||info.revision!==revision||!Number.isSafeInteger(total)||total<0||total>1000)return null;
  const items=[];
  for(const [index,row] of rows.results.entries()){
   const block=JSON.parse(row.content);
   if(row.position!==first+index||block.storeId!==storeId||block.revision!==revision||
      !Array.isArray(block.items)||block.items.length!==Math.min(blockSize,total-row.position*blockSize))return null;
   items.push(...block.items);
  }
  const page=items.slice(start%blockSize,start%blockSize+p.limit);
  if(page.length!==Math.max(0,Math.min(p.limit,total-start)))return null;
  let shop;
  if(authority){
   if(authority.generation){
    if(mode.results[0]?.generation!==authority.generation)return null;
    shop=JSON.parse(model.results[0].summary);
   }else{
    const row=model.results[0];
    if(row?.revision!==revision)return null;
    shop=JSON.parse(row.content).stores.find(s=>s.id===storeId);
   }
   // Old projections did not include account suspension. Force authoritative fallback.
   if(shop?.id!==storeId || !shop.adminAccountStatus)return null;
  }
  return {revision,...(authority?{shop}:{}),result:{items:authority&&kind==="products"?page.map(item=>({...item,tags:item.tags||[]})):page,total,...p}};
 }catch{return null;}
}
export async function publishEntityPage(db,revision,state,shop,kind){
 const table=Object.hasOwn(tables,kind)&&tables[kind];if(!table)return;
 // Bounded optional projection: larger collections keep the legacy fallback.
 const rows=kind==="customers"?route(state,["admin","customers"],new URLSearchParams(),"GET",{},shop):shop[kind];
 if(!Array.isArray(rows)||rows.length>1000)return;
 // A versioned ready key prevents older Workers from interpreting blocks
 // as entities. Position -1 holds the exact total for empty/out-of-range pages.
 const pack=(position,value)=>({position,content:JSON.stringify({storeId:shop.id,revision,...value})});
 const blocks=[pack(-1,{total:rows.length})];
 for(let i=0;i<rows.length;i+=blockSize)blocks.push(pack(i/blockSize,{items:rows.slice(i,i+blockSize)}));
 const encoded=JSON.stringify(blocks);
 if(encoded.length>400000)return;
 try{
  await ensureSchema(db,"entity:"+kind,()=>db.batch([
   db.prepare("CREATE TABLE IF NOT EXISTS entity_read_ready(store_id INTEGER NOT NULL,kind TEXT NOT NULL,revision INTEGER NOT NULL,PRIMARY KEY(store_id,kind))"),
   db.prepare("CREATE TABLE IF NOT EXISTS "+table+"(store_id INTEGER NOT NULL,position INTEGER NOT NULL,content TEXT NOT NULL,PRIMARY KEY(store_id,position))"),
  ]));
  await db.batch([
   db.prepare("DELETE FROM entity_read_ready WHERE store_id=? AND kind=? AND EXISTS(SELECT 1 FROM workspace_meta WHERE id=1 AND revision=?)").bind(shop.id,kind,revision),
   db.prepare("DELETE FROM "+table+" WHERE store_id=? AND EXISTS(SELECT 1 FROM workspace_meta WHERE id=1 AND revision=?)").bind(shop.id,revision),
   db.prepare("INSERT INTO "+table+"(store_id,position,content) SELECT ?,json_extract(value,'$.position'),json_extract(value,'$.content') FROM json_each(?) WHERE EXISTS(SELECT 1 FROM workspace_meta WHERE id=1 AND revision=?)").bind(shop.id,encoded,revision),
   db.prepare("INSERT INTO entity_read_ready(store_id,kind,revision) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM workspace_meta WHERE id=1 AND revision=?) ON CONFLICT(store_id,kind) DO UPDATE SET revision=excluded.revision").bind(shop.id,readyKey(kind),revision,revision)
  ]);
 }catch{/* optional cache: authoritative reads remain available */}
}
