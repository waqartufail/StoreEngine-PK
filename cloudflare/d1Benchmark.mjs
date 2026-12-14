// Node 24. Pass trusted checkout roots in chronological order.
// Identical seed and workload, one fresh SQLite database per checkout.
import {DatabaseSync} from "node:sqlite";
import {readFile} from "node:fs/promises";
import {resolve,basename} from "node:path";
import {pathToFileURL} from "node:url";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {seed,store} from "../checkout-service/engine.mjs";
const token="1".repeat(64),origin="https://storeengine-dev-web.pages.dev";
class Statement {
 constructor(db,sql,args=[]){Object.assign(this,{db,sql,args});}
 bind(...args){return new Statement(this.db,this.sql,args);}
 execute(op){
  this.db.queries++;
  const result=this.db.sqlite.prepare(this.sql)[op](...this.args);
  if(op==="get")this.db.returned+=Number(result!==undefined);
  if(op==="all")this.db.returned+=result.length;
  return result;
 }
 first(){return this.execute("get")??null;}
 all(){return {results:this.execute("all")};}
 run(){return {meta:this.execute("run")};}
}
class Fixture {
 sqlite=new DatabaseSync(":memory:");
 queries=0;returned=0;
 prepare(sql){return new Statement(this,sql);}
 batch(statements){
  this.sqlite.exec("BEGIN IMMEDIATE");
  try{
   const results=statements.map(s=>/^\s*SELECT/i.test(s.sql)?s.all():s.run());
   this.sqlite.exec("COMMIT");return results;
  }catch(error){this.sqlite.exec("ROLLBACK");throw error;}
 }
 changes(){return this.sqlite.prepare("SELECT total_changes() AS n").get().n;}
}
const makeState=()=>({...seed(),origin,nextStore:23,nextProduct:241,stores:Array.from({length:22},(_,i)=>{
 const id=i+1;
 return {...store(id,"Fixture "+id,"Admin","test"+id+"@example.invalid","unused","fixture-"+id),
  status:"Active",plan:"Launch",sessionVersion:1,expiresAt:"2099-01-01T00:00:00Z",planSelectionRequired:false,
  products:Array.from({length:id===1?240:1},(_,j)=>({id:j+1,name:"Fixture "+j,tags:[],version:1,price:10,stock:10}))};
})});
async function benchmark(root){
 const url=file=>pathToFileURL(resolve(root,"cloudflare",file));
 const {default:worker}=await import(url("worker.mjs"));
 const {partitionSchema,partitionParts}=await import(url("partition-storage.mjs"));
 const DB=new Fixture(),sql=DB.sqlite,gen="benchmark",env={DB,PAGES_ORIGIN:origin,FIREBASE_PROJECT_ID:"buildzy-dev"};
 try{
  sql.exec(await readFile(url("schema.sql"),"utf8"));
  sql.exec("INSERT INTO workspace_meta VALUES(1,1,1,'fixture')");
  for(const ddl of partitionSchema)sql.exec(ddl);
  sql.prepare("INSERT INTO partition_mode VALUES(1,?)").run(gen);
  for(const part of partitionParts(makeState(),value=>[JSON.stringify(value)])){
   sql.prepare("INSERT INTO partition_chunks VALUES(?,?,0,?)").run(gen,part.scope,part.chunks[0]);
   if(part.summary){
    sql.prepare("INSERT INTO partition_directory VALUES(?,?,?)").run(gen,part.summary.id,JSON.stringify(part.summary));
    sql.prepare("INSERT INTO partition_slugs VALUES(?,?,?)").run(gen,part.summary.slug,part.summary.id);
   }
  }
  sql.prepare("INSERT INTO auth_sessions VALUES(?,'admin',1,1,?)").run(createHash("sha256").update(token).digest("hex"),Date.now()+600000);
  const result={};
  for(const path of ["access","package-access","products?page=4&limit=50"]){
   const samples=[];
   for(let i=0;i<33;i++){
    const changes=DB.changes();DB.queries=DB.returned=0;
    const request=new Request(origin+"/api/admin/"+path,{headers:{Origin:origin,Authorization:"Bearer "+token}});
    const start=performance.now(),response=await worker.fetch(request,env);
    const ms=performance.now()-start;
    assert.equal(response.status,path==="access"?204:200,path);
    if(path.startsWith("products")){
     const data=await response.json();
     assert.equal(data.total,240);assert.equal(data.items[0].id,151);assert.equal(data.items.length,50);
    }
    samples.push({queries:DB.queries,returned:DB.returned,changed:DB.changes()-changes,ms});
   }
   const warm=samples.slice(3);
   const quantile=(key,q)=>+warm.map(s=>s[key]).sort((a,b)=>a-b)[Math.ceil(warm.length*q)-1].toFixed(3);
   result[path]={first:samples[0],warm:{queries:quantile("queries",0.5),returned:quantile("returned",0.5),changed:quantile("changed",0.5),medianMs:quantile("ms",0.5),p95Ms:quantile("ms",0.95)}};
  }
  return {checkout:basename(resolve(root)),routes:result};
 }finally{sql.close();}
}
const roots=process.argv.slice(2);
if(!roots.length)roots.push(".");
const originalLog=console.log;
globalThis.fetch=async()=>{throw Error("Benchmark network disabled");};
const results=[];
try{
 console.log=()=>{};
 for(const root of roots)results.push(await benchmark(root));
}finally{console.log=originalLog;}
console.log(JSON.stringify({tenants:22,products:240,warmSamples:30,units:"Per request. Returned rows and SQLite changes exclude index costs and do not measure D1 billing.",results},null,2));
