import {ensureSchema} from "./staticCache.mjs";
// Run in scheduled maintenance, not on every request.
export const indexDefinitions=[
 ["auth_sessions_expiry","auth_sessions","expires_at"],
 ["auth_sessions_store_role","auth_sessions","store_id,role"],
 ["admin_presence_store_version","admin_presence","store_id,session_version"],
];
export async function ensureDatabaseIndexes(db){
 return ensureSchema(db,"indexes",async()=>{
  const definitions=[...indexDefinitions];
  const state=await db.prepare("SELECT 1 AS present FROM sqlite_master WHERE type='table' AND name='partition_slugs'").first();
  if(state)definitions.push(["partition_slugs_store","partition_slugs","generation,store_id"]);

  await db.batch([
   db.prepare("CREATE TABLE IF NOT EXISTS admin_presence (token_hash TEXT PRIMARY KEY,store_id INTEGER NOT NULL,session_version INTEGER NOT NULL,last_seen INTEGER NOT NULL,last_logout INTEGER)"),
   ...definitions.map(([name,table,columns])=>db.prepare("CREATE INDEX IF NOT EXISTS "+name+" ON "+table+"("+columns+")"))
  ]);
  const rows=(await db.prepare("SELECT name,tbl_name,sql FROM sqlite_master WHERE type='index' AND name IN ("+definitions.map(()=>"?").join(",")+")").bind(...definitions.map(([name])=>name)).all()).results;
  for(const [name,table,columns] of definitions){
   const row=rows.find(r=>r.name===name);
   if(row?.tbl_name!==table||!row.sql.replace(/\s/g,"").endsWith("("+columns+")"))throw Error("Database index verification failed: "+name);
  }
  return Object.freeze({status:"ok",indexes:Object.freeze(definitions.map(([name])=>name))});
 },{deduplicate:false,ttl:3600000});
}
