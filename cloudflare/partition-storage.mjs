import {enabledRegionalMarkets} from "../checkout-service/regionalDomains.mjs";
// Store partitions preserve the existing atomic commerce transaction semantics.
// Migration stages all data before activating; the old workspace is retained.
export const partitionSchema=[
 "CREATE TABLE IF NOT EXISTS partition_mode(id INTEGER PRIMARY KEY CHECK(id=1),generation TEXT NOT NULL)",
 "CREATE TABLE IF NOT EXISTS partition_chunks(generation TEXT NOT NULL,scope TEXT NOT NULL,chunk_no INTEGER NOT NULL,content TEXT NOT NULL,PRIMARY KEY(generation,scope,chunk_no))",
 "CREATE TABLE IF NOT EXISTS partition_directory(generation TEXT NOT NULL,store_id INTEGER NOT NULL,summary TEXT NOT NULL,PRIMARY KEY(generation,store_id))",
 "CREATE TABLE IF NOT EXISTS partition_slugs(generation TEXT NOT NULL,slug TEXT NOT NULL,store_id INTEGER NOT NULL,PRIMARY KEY(generation,slug))",
 "CREATE INDEX IF NOT EXISTS partition_slugs_store ON partition_slugs(generation,store_id)",
 "CREATE TRIGGER IF NOT EXISTS partition_legacy_delete BEFORE DELETE ON workspace_chunks WHEN EXISTS(SELECT 1 FROM partition_mode WHERE id=1) BEGIN SELECT RAISE(ABORT,'partition_active'); END",
 "CREATE TRIGGER IF NOT EXISTS partition_legacy_insert BEFORE INSERT ON workspace_chunks WHEN EXISTS(SELECT 1 FROM partition_mode WHERE id=1) BEGIN SELECT RAISE(ABORT,'partition_active'); END",
 "CREATE TRIGGER IF NOT EXISTS partition_legacy_update BEFORE UPDATE ON workspace_chunks WHEN EXISTS(SELECT 1 FROM partition_mode WHERE id=1) BEGIN SELECT RAISE(ABORT,'partition_active'); END"
];
export function partitionSummary(s){
 return {adminAccountStatus:s.adminAccountStatus||"Active",...Object.fromEntries(["id","name","email","adminName","businessCountry","slug","slugAliases","status","plan","expiresAt","planSelectionRequired","storefrontPublished","requestedPlan","requestedFee","requestedPayment","sessionVersion","domainAddon","templateLicenses","version","staffAccess"].map(k=>[k,s[k]])),regionalMarketCountries:enabledRegionalMarkets(s)};
}
export function partitionParts(state,split){
 const {stores,...global}=state;
 return [{scope:"global",chunks:split(global)},...stores.map(s=>({scope:"store:"+s.id,chunks:split(s),summary:partitionSummary(s)}))];
}
export async function activeGeneration(db){
 try{return (await db.prepare("SELECT generation FROM partition_mode WHERE id=1").first())?.generation||null;}
 catch(e){if(/no such table:\s*partition_mode\b/i.test(String(e)))return null;throw e;}
}
function decode(groups,scope){
 const selected=groups.get(scope)||[];
 if(!selected.length||selected.some((r,i)=>r.chunk_no!==i))throw Object.assign(Error("Partition incomplete."),{status:503});
 return JSON.parse(selected.map(r=>r.content).join(""));
}
export async function readPartition(db,generation,selector=null){
 // Resolve store aliases in SQL; all statements see one D1 snapshot.
 const header=selector?.headerOnly===true;
 if(header&&(!selector.tenantOnly||selector.id==null||selector.slug))throw Error("Invalid header selector.");
 const where=header?"scope='global'":selector?.slug?"scope IN ('global','store:'||(SELECT store_id FROM partition_slugs WHERE generation=? AND slug=?))":selector?.id!=null?"scope IN ('global',?)":selector?.summaryOnly?"scope='global'":"1=1";
 const args=header?[]:selector?.slug?[generation,selector.slug]:selector?.id!=null?["store:"+selector.id]:[];
 // Narrow reads are explicit. Never use their data as a complete write snapshot.
 const globalOnly=selector?.globalOnly===true, narrow=selector?.tenantOnly===true;
 if(globalOnly && !selector.summaryOnly || narrow && !selector.slug && selector.id==null)
  throw Error("Invalid partition selector.");
 const singleStoreEdit=selector?.singleStoreEdit===true;
 if(singleStoreEdit && (selector.slug || !Number.isSafeInteger(selector.id) || selector.id<1 ||
    selector.summaryOnly || header || narrow || globalOnly))throw Error("Invalid single-store edit scope.");
 const single=narrow||singleStoreEdit;
 const filter=!single?"":selector.slug
   ?" AND store_id=(SELECT store_id FROM partition_slugs WHERE generation=? AND slug=?)"
   :" AND store_id=?";
 const directoryArgs=!single?[]:selector.slug?[generation,selector.slug]:[selector.id];
 const [meta,mode,chunks,directory]=await db.batch([
  db.prepare("SELECT revision FROM workspace_meta WHERE id=1"),
  db.prepare("SELECT generation FROM partition_mode WHERE id=1"),
  db.prepare("SELECT scope,chunk_no,content FROM partition_chunks WHERE generation=? AND ("+where+") ORDER BY scope,chunk_no").bind(generation,...args),
  ...globalOnly?[]:[db.prepare("SELECT store_id,summary FROM partition_directory WHERE generation=?"+filter+" ORDER BY store_id").bind(generation,...directoryArgs)]
 ]);
 if(mode.results[0]?.generation!==generation||!meta.results[0])throw Object.assign(Error("Storage generation changed."),{status:409});
 // Group once so full backups do not rescan every chunk for every tenant.
 const groups=new Map();
 for(const row of chunks.results){
  if(!groups.has(row.scope))groups.set(row.scope,[]);
  groups.get(row.scope).push(row);
 }
 const global=decode(groups,"global"),loadedIds=[];
 const invalid=()=>{throw Object.assign(Error("Store partition identity mismatch."),{status:503});};
 const stores=(directory?.results||[]).map(({store_id,summary})=>{
  const entry=JSON.parse(summary);
  if(entry?.id!==store_id)invalid();
  const scope="store:"+store_id;
  if(header)return entry;
  const wanted=!selector || (selector.slug
   ? entry.slug===selector.slug || (entry.slugAliases||[]).includes(selector.slug)
   : selector.id!=null && String(selector.id)===String(store_id));
  if(!groups.has(scope)){
   if(wanted)throw Object.assign(Error("Store partition missing."),{status:503});
   return entry;
  }
  if(!wanted)invalid();
  const store=decode(groups,scope);
  if(store?.id!==store_id)invalid();
  if(selector?.slug && store.slug!==selector.slug && !(store.slugAliases||[]).includes(selector.slug))invalid();
  loadedIds.push(store_id);
  return store;
 });
 if(groups.size!==loadedIds.length+1)invalid();
 if(singleStoreEdit && loadedIds.length && (loadedIds.length!==1 || loadedIds[0]!==selector.id))invalid();
 return {data:{...global,stores},readOnly:narrow||globalOnly||(singleStoreEdit&&!loadedIds.length),...(singleStoreEdit?{scoped:true}:{}),revision:meta.results[0].revision,generation,loadedIds};
}
export function partitionWriteStatements(db,generation,revision,state,split,loadedIds=null){
 const token=crypto.randomUUID();
 const parts=partitionParts({...state,stores:loadedIds===null?state.stores:state.stores.filter(s=>loadedIds.includes(s.id))},split);
 const statements=[
  db.prepare("UPDATE workspace_meta SET revision=revision+1,write_token=? WHERE id=1 AND revision=? AND EXISTS(SELECT 1 FROM partition_mode WHERE id=1 AND generation=?)").bind(token,revision,generation),
  db.prepare("INSERT INTO workspace_guard(id,write_token) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET write_token=excluded.write_token").bind(token)
 ];
 if(loadedIds===null){
  for(const table of ["partition_chunks","partition_directory","partition_slugs"])statements.push(db.prepare("DELETE FROM "+table+" WHERE generation=?").bind(generation));
 }else{
  statements.push(db.prepare("DELETE FROM partition_chunks WHERE generation=? AND scope='global'").bind(generation));
  for(const id of loadedIds){
   statements.push(db.prepare("DELETE FROM partition_chunks WHERE generation=? AND scope=?").bind(generation,"store:"+id));
   statements.push(db.prepare("DELETE FROM partition_directory WHERE generation=? AND store_id=?").bind(generation,id));
   statements.push(db.prepare("DELETE FROM partition_slugs WHERE generation=? AND store_id=?").bind(generation,id));
  }
 }
 for(const p of parts){
  for(let i=0;i<p.chunks.length;i++)statements.push(db.prepare("INSERT INTO partition_chunks(generation,scope,chunk_no,content) VALUES(?,?,?,?)").bind(generation,p.scope,i,p.chunks[i]));
  if(p.summary){
   const s=p.summary;
   statements.push(db.prepare("INSERT INTO partition_directory(generation,store_id,summary) VALUES(?,?,?)").bind(generation,s.id,JSON.stringify(s)));
   for(const slug of new Set([s.slug,...(s.slugAliases||[])]))statements.push(db.prepare("INSERT INTO partition_slugs(generation,slug,store_id) VALUES(?,?,?)").bind(generation,slug,s.id));
  }
 }
 // Stay below free-tier D1 query budget; fail before making any changes.
 if(statements.length>40)throw Object.assign(Error("Partition write too large; move embedded media to URLs."),{status:413});
 return statements;
}
export async function writePartition(db,snapshot,state,split,extra=[]){
 if(snapshot.readOnly)throw Object.assign(Error("Incomplete write scope."),{status:409});
 const statements=[...partitionWriteStatements(db,snapshot.generation,snapshot.revision,state,split,snapshot.scoped?snapshot.loadedIds:null),...extra];
 if(statements.length>40)throw Object.assign(Error("Partition write too large."),{status:413});
 try{await db.batch(statements);}
 catch(e){if(/workspace_conflict/.test(String(e)))throw Object.assign(Error("The workspace changed concurrently."),{status:409});throw e;}
}

// Registration only appends one tenant. Keep the revision guard and global counter
// atomic with its new partition; never delete/rewrite other tenant partitions.
export async function appendPartitionStore(db,snapshot,state,split,previousIds){
 const before=new Set(previousIds),added=state.stores.filter(s=>!before.has(s.id));
 if(!snapshot.generation||snapshot.loadedIds.length!==0||before.size!==previousIds.length||state.stores.length!==before.size+1||added.length!==1||previousIds.some(id=>!state.stores.some(s=>s.id===id))||!Number.isSafeInteger(added[0].id)||state.nextStore!==added[0].id+1)throw Object.assign(Error("Invalid registration append scope."),{status:409});
 await writePartition(db,{...snapshot,scoped:true,loadedIds:[added[0].id]},state,split);
}
