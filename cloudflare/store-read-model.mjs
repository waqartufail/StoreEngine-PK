import {ensureSchema} from "./staticCache.mjs";
// Derived read model only. The existing atomic workspace remains authoritative.
// A stale or missing projection is never served.
export async function readStoreModel(db){
 try{
  const [meta,model]=await db.batch([db.prepare("SELECT revision FROM workspace_meta WHERE id=1"),db.prepare("SELECT revision,content FROM store_read_model WHERE id=1")]);
  const m=meta.results[0],p=model.results[0];
  if(!m||!p||m.revision!==p.revision)return null;
  const value=JSON.parse(p.content);
  return Array.isArray(value.stores)?value:null;
 }catch{return null;}
}
export async function publishStoreModel(db,revision,state){
 const stores=state.stores.map(s=>({adminAccountStatus:s.adminAccountStatus||"Active",...Object.fromEntries(["id","name","email","adminName","businessCountry","slug","status","plan","expiresAt","planSelectionRequired","requestedPlan","requestedFee","requestedPayment","sessionVersion"].map(k=>[k,s[k]]))}));
 const content=JSON.stringify({stores,customPlans:state.customPlans||[]});
 // Do not exceed the D1 row limit. Fall back to authoritative reads.
 if(content.length>400000)return;
 try{
  await ensureSchema(db,"store-read-model",()=>db.prepare("CREATE TABLE IF NOT EXISTS store_read_model (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, content TEXT NOT NULL)").run());
  await db.prepare("INSERT INTO store_read_model(id,revision,content) SELECT 1,?,? WHERE EXISTS(SELECT 1 FROM workspace_meta WHERE id=1 AND revision=?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,content=excluded.content WHERE excluded.revision>=store_read_model.revision").bind(revision,content,revision).run();
 }catch{/* Optional projection must never prevent an authoritative transaction. */}
}
