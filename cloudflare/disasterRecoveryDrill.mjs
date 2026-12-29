import {DatabaseSync} from "node:sqlite";
import {mkdtemp,writeFile,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";import {join,resolve} from "node:path";
import {randomBytes,createHash} from "node:crypto";
import {encryptArchive,decryptArchive} from "./d1-disaster-recovery.mjs";
const check=(ok,message)=>{if(!ok)throw Error(message);};
const digest=b=>createHash("sha256").update(b).digest("hex");
export async function runDisasterRecoveryDrill({tamper=false}={}){
 const dir=await mkdtemp(join(tmpdir(),"buildzy-drill-")),start=Date.now(),steps=[],secret=randomBytes(48).toString("hex"),source={environment:"dev",name:"synthetic-drill",id:"isolated-synthetic"};
 let db;
 try{
  const sql="PRAGMA foreign_keys=ON;CREATE TABLE tenants(id INTEGER PRIMARY KEY);INSERT INTO tenants VALUES(1),(2);CREATE TABLE orders(id INTEGER PRIMARY KEY,tenant_id INTEGER NOT NULL REFERENCES tenants(id),total INTEGER NOT NULL);INSERT INTO orders VALUES(1,1,2500),(2,2,9900);CREATE TABLE stock(tenant_id INTEGER PRIMARY KEY REFERENCES tenants(id),quantity INTEGER NOT NULL CHECK(quantity>=0));INSERT INTO stock VALUES(1,3),(2,9);";
  const original=join(dir,"original.sql"),encrypted=join(dir,"archive.enc"),restored=join(dir,"restored.sql");
  await writeFile(original,sql,{mode:0o600});await encryptArchive(original,encrypted,source,secret);steps.push("Encrypted SQL archive created");
  if(tamper){const bytes=await readFile(encrypted);bytes[bytes.length-1]^=1;await writeFile(encrypted,bytes);}
  await decryptArchive(encrypted,restored,source,secret);check(digest(await readFile(original))===digest(await readFile(restored)),"Recovered SQL digest differs");steps.push("Archive authentication and digest verified");
  db=new DatabaseSync(join(dir,"isolated.sqlite"));db.exec(await readFile(restored,"utf8"));steps.push("SQL restored into isolated SQLite");
  check(db.prepare("PRAGMA integrity_check").get().integrity_check==="ok","Database integrity failed");check(db.prepare("PRAGMA foreign_key_check").all().length===0,"Foreign key integrity failed");
  check(db.prepare("SELECT SUM(total) n FROM orders").get().n===12400&&db.prepare("SELECT quantity FROM stock WHERE tenant_id=1").get().quantity===3,"Financial or stock evidence differs");steps.push("Data integrity and financial totals verified");
  db.exec("BEGIN;UPDATE stock SET quantity=0 WHERE tenant_id=1;ROLLBACK;");check(db.prepare("SELECT quantity FROM stock WHERE tenant_id=1").get().quantity===3&&db.prepare("SELECT quantity FROM stock WHERE tenant_id=2").get().quantity===9,"Rollback or tenant isolation failed");steps.push("Rollback and tenant isolation verified");
  return {status:"Passed",scope:"Synthetic isolated SQL rehearsal",steps,durationMs:Date.now()-start,liveTrafficChanged:false};
 }finally{db?.close();await rm(dir,{recursive:true,force:true});}
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(new URL(import.meta.url).pathname))runDisasterRecoveryDrill().then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error("Disaster recovery drill failed:",e.message);process.exitCode=1;});
