// Local-only authenticated archive rehearsal. Never accesses remote D1.
import {DatabaseSync,constants} from "node:sqlite";
import {stat,readFile} from "node:fs/promises";
import {validateWorkspaceIdentities} from "./recoveryIdentity.mjs";
const fail=m=>{throw Error(m);};
const decode=rows=>{if(!rows.length||rows.some((r,i)=>r.chunk_no!==i||typeof r.content!=="string"))fail("Workspace chunks incomplete");return JSON.parse(rows.map(r=>r.content).join(""));};
export async function rehearseAuthenticatedSql(sqlPath,sqlitePath){
 if((await stat(sqlPath)).size>128*1024*1024)fail("SQL exceeds isolated rehearsal limit; operator isolated D1 drill required");
 const db=new DatabaseSync(sqlitePath,{allowExtension:false});
 try{
  db.setAuthorizer((action,arg1,arg2)=>{
   if([constants.SQLITE_ATTACH,constants.SQLITE_DETACH].includes(action))return constants.SQLITE_DENY;
   if(action===constants.SQLITE_FUNCTION&&["load_extension","writefile","readfile"].includes(String(arg2||arg1).toLowerCase()))return constants.SQLITE_DENY;
   if(action===constants.SQLITE_PRAGMA&&!["foreign_keys","defer_foreign_keys","user_version","application_id","encoding","legacy_alter_table"].includes(String(arg1).toLowerCase()))return constants.SQLITE_DENY;
   return constants.SQLITE_OK;
  });
  try{db.exec(await readFile(sqlPath,"utf8"));}catch{fail("Authenticated SQL could not be imported into isolated SQLite");}
  db.setAuthorizer(null);
  if(db.prepare("PRAGMA integrity_check").all().some(r=>r.integrity_check!=="ok"))fail("SQLite integrity check failed");
  if(db.prepare("PRAGMA foreign_key_check").all().length)fail("SQLite foreign key check failed");
  const meta=db.prepare("SELECT revision,chunk_count FROM workspace_meta WHERE id=1").get();if(!Number.isSafeInteger(meta?.revision)||meta.revision<1)fail("Workspace revision missing");
  const exists=n=>!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(n);
  const mode=exists("partition_mode")?db.prepare("SELECT generation FROM partition_mode WHERE id=1").get():null;
  let data;
  if(mode?.generation){
   const chunks=db.prepare("SELECT scope,chunk_no,content FROM partition_chunks WHERE generation=? ORDER BY scope,chunk_no").all(mode.generation),global=decode(chunks.filter(x=>x.scope==="global"));
   const ids=db.prepare("SELECT store_id FROM partition_directory WHERE generation=? ORDER BY store_id").all(mode.generation).map(x=>x.store_id);
   const stores=ids.map(id=>{const s=decode(chunks.filter(x=>x.scope==="store:"+id));if(s.id!==id)fail("Partition tenant identity differs");return s;});
   if(new Set(chunks.map(x=>x.scope)).size!==ids.length+1)fail("Partition scope mismatch");data={...global,stores};
  }else{
   const rows=db.prepare("SELECT chunk_no,content FROM workspace_chunks ORDER BY chunk_no").all();if(rows.length!==meta.chunk_count)fail("Workspace chunk count differs");data=decode(rows);
  }
  if(typeof data.executive?.email!=="string"||!data.executive.email)fail("Primary Executive missing");
  validateWorkspaceIdentities(data);
  db.exec("BEGIN;UPDATE workspace_meta SET revision=revision+1 WHERE id=1;ROLLBACK;");
  if(db.prepare("SELECT revision FROM workspace_meta WHERE id=1").get().revision!==meta.revision)fail("Isolated rollback failed");
  return {status:"Passed",scope:"Authenticated SQL archive restored locally",revision:meta.revision,stores:data.stores.length,partitioned:!!mode?.generation,integrity:true,liveTrafficChanged:false};
 }finally{db.close();}
}
