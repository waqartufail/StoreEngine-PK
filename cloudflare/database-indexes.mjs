// Run in scheduled maintenance, not on every request.
export const indexDefinitions=[
 ["auth_sessions_expiry","auth_sessions","expires_at"],
 ["auth_sessions_store_role","auth_sessions","store_id,role"],
 ["admin_presence_store_version","admin_presence","store_id,session_version"],
];
export async function ensureDatabaseIndexes(db){
 await db.batch([
  db.prepare("CREATE TABLE IF NOT EXISTS admin_presence (token_hash TEXT PRIMARY KEY,store_id INTEGER NOT NULL,session_version INTEGER NOT NULL,last_seen INTEGER NOT NULL,last_logout INTEGER)"),
  ...indexDefinitions.map(([name,table,columns])=>db.prepare("CREATE INDEX IF NOT EXISTS "+name+" ON "+table+"("+columns+")"))
 ]);
 const rows=(await db.prepare("SELECT name FROM sqlite_master WHERE type='index' AND name IN ('auth_sessions_expiry','auth_sessions_store_role','admin_presence_store_version')").all()).results;
 const names=new Set(rows.map(r=>r.name));
 if(indexDefinitions.some(([name])=>!names.has(name)))throw Error("Database index verification failed");
 return {status:"ok",indexes:indexDefinitions.map(([name])=>name)};
}
