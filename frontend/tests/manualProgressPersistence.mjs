// Execute production persistence SQL against real SQLite with the D1 method shape.
// CI uses Node 24. This does not replace authenticated deployed D1 tests.
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {readManualProgress,updateManualProgress,manualProgressResponse} from "../../cloudflare/manualProgress.mjs";
const dir=mkdtempSync(join(tmpdir(),"buildzy-progress-"));
const file=join(dir,"progress.sqlite");
function connection(){
 const sqlite=new DatabaseSync(file);
 const prepare=(sql,args=[])=>({
  bind:(...values)=>prepare(sql,values),
  run:async()=>sqlite.prepare(sql).run(...args),
  all:async()=>({results:sqlite.prepare(sql).all(...args)}),
  execute:()=>/^SELECT\b/i.test(sql)?{results:sqlite.prepare(sql).all(...args)}:sqlite.prepare(sql).run(...args)
 });
 return {sqlite,prepare,async batch(statements){
  sqlite.exec("BEGIN IMMEDIATE");
  try{const result=statements.map(s=>s.execute());sqlite.exec("COMMIT");return result;}
  catch(e){sqlite.exec("ROLLBACK");throw e;}
 }};
}
const a={id:101,businessCountry:"PK"},b={id:202,businessCountry:"PK"};
let db=connection();
const write=(shop,key,completed,extra={})=>updateManualProgress(db,shop,{key,completed,...extra});
try{
 assert.deepEqual(await readManualProgress(db,a),{});
 assert.deepEqual(await readManualProgress(db,b),{});
 assert.deepEqual(await write(a,"dashboard:0",true,{expectedStoreId:101}),{"dashboard:0":true});
 assert.deepEqual(await readManualProgress(db,b),{});
 await write(b,"dashboard:0",true);
 await write(b,"plan:0",true);
 assert.deepEqual(await write(a,"dashboard:0",true),{"dashboard:0":true});
 await assert.rejects(write(a,"plan:0",true,{expectedStoreId:202}),{status:409});
 await assert.rejects(write(a,"plan:0",true,{storeId:202}),{status:400});
 await assert.rejects(write(a,"invalid key",true),{status:400});
 await assert.rejects(write(a,"plan:0","true"),{status:400});
 await assert.rejects(readManualProgress(db,{id:0}),{status:403});
 assert.deepEqual(await write(a,"dashboard:0",false),{});
 assert.deepEqual(await write(a,"dashboard:0",false),{});
 assert.deepEqual(await readManualProgress(db,b),{"dashboard:0":true,"plan:0":true});
 await write(a,"cert09-v1-products:10",true);
 // Restart the connection: completed marks are durable, not in process memory.
 db.sqlite.close();db=connection();
 assert.deepEqual(await readManualProgress(db,a),{"cert09-v1-products:10":true});
 assert.deepEqual(manualProgressResponse(b,await readManualProgress(db,b)),{storeId:202,country:"PK",steps:{"dashboard:0":true,"plan:0":true}});
 const insert=db.sqlite.prepare("INSERT INTO manual_guide_progress(store_id,step_key) VALUES (?,?)");
 for(let i=0;i<999;i++)insert.run(a.id,"legacy"+i+":0");
 assert.equal(Object.keys(await readManualProgress(db,a)).length,1000);
 await write(a,"cert09-v1-products:10",true); // idempotent at capacity
 await assert.rejects(write(a,"plan:0",true),{status:409});
 await write(a,"legacy0:0",false);
 await write(a,"plan:0",true);
 assert.equal(Object.keys(await readManualProgress(db,a)).length,1000);
 assert.equal(Object.keys(await readManualProgress(db,b)).length,2);
 console.log("CERT-09-E: SQLite tenant isolation, durable reopen, idempotent completion/removal, stale tenant rejection and atomic capacity checks passed.");
}finally{db.sqlite.close();rmSync(dir,{recursive:true,force:true});}
