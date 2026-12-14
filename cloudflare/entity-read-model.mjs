import {ensureSchema} from "./staticCache.mjs";
// Optional derived partitions. The guarded workspace remains the write authority.
// Rows are published atomically, only for the exact source revision. No stale data.
import {route} from "../checkout-service/engine.mjs";
const tables={products:"product_read_rows",orders:"order_read_rows",customers:"customer_read_rows"};
export function pageRequest(query){
 if(!query.has("page")&&!query.has("limit"))return null;
 const page=Number(query.get("page")||1),limit=Number(query.get("limit")||50);
 if(!Number.isSafeInteger(page)||page<1||page>100000||!Number.isSafeInteger(limit)||limit<1||limit>100)throw Object.assign(Error("Invalid pagination."),{status:400});
 return {page,limit};
}
export function paginate(rows,p){return {items:rows.slice((p.page-1)*p.limit,p.page*p.limit),total:rows.length,...p};}
export async function readEntityPage(db,storeId,kind,p,authority=null){
 const table=tables[kind];if(!table)return null;
 try{
  const [meta,ready,count,rows,model,mode]=await db.batch([
   db.prepare("SELECT revision FROM workspace_meta WHERE id=1"),
   db.prepare("SELECT revision FROM entity_read_ready WHERE store_id=? AND kind=?").bind(storeId,kind),
   db.prepare("SELECT COUNT(*) AS total FROM "+table+" WHERE store_id=?").bind(storeId),
   db.prepare("SELECT content FROM "+table+" WHERE store_id=? ORDER BY position LIMIT ? OFFSET ?").bind(storeId,p.limit,(p.page-1)*p.limit),
   ...!authority?[]:authority.generation?[
    db.prepare("SELECT summary FROM partition_directory WHERE generation=? AND store_id=?").bind(authority.generation,storeId),
    db.prepare("SELECT generation FROM partition_mode WHERE id=1")
   ]:[db.prepare("SELECT revision,content FROM store_read_model WHERE id=1")]
  ]);
  const revision=meta.results[0]?.revision;
  if(revision==null||ready.results[0]?.revision!==revision)return null;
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
  return {revision,...(authority?{shop}:{}),result:{items:rows.results.map(r=>JSON.parse(r.content)),total:count.results[0].total,...p}};
 }catch{return null;}
}
export async function publishEntityPage(db,revision,state,shop,kind){
 const table=tables[kind];if(!table)return;
 // Bounded optional projection: larger collections keep the legacy fallback.
 const rows=kind==="customers"?route(state,["admin","customers"],new URLSearchParams(),"GET",{},shop):shop[kind];
 if(!Array.isArray(rows)||rows.length>1000)return;
 const encoded=JSON.stringify(rows.map((row,position)=>({position,content:JSON.stringify(row)})));
 if(encoded.length>400000)return;
 try{
  await ensureSchema(db,"entity:"+kind,()=>db.batch([
   db.prepare("CREATE TABLE IF NOT EXISTS entity_read_ready(store_id INTEGER NOT NULL,kind TEXT NOT NULL,revision INTEGER NOT NULL,PRIMARY KEY(store_id,kind))"),
   db.prepare("CREATE TABLE IF NOT EXISTS "+table+"(store_id INTEGER NOT NULL,position INTEGER NOT NULL,content TEXT NOT NULL,PRIMARY KEY(store_id,position))"),
  ]));
  await db.batch([
   db.prepare("DELETE FROM "+table+" WHERE store_id=? AND EXISTS(SELECT 1 FROM workspace_meta WHERE id=1 AND revision=?)").bind(shop.id,revision),
   db.prepare("INSERT INTO "+table+"(store_id,position,content) SELECT ?,json_extract(value,'$.position'),json_extract(value,'$.content') FROM json_each(?) WHERE EXISTS(SELECT 1 FROM workspace_meta WHERE id=1 AND revision=?)").bind(shop.id,encoded,revision),
   db.prepare("INSERT INTO entity_read_ready(store_id,kind,revision) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM workspace_meta WHERE id=1 AND revision=?) ON CONFLICT(store_id,kind) DO UPDATE SET revision=excluded.revision").bind(shop.id,kind,revision,revision)
  ]);
 }catch{/* optional cache: authoritative reads remain available */}
}
