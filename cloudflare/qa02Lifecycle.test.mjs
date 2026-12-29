// Isolated Worker + SQLite integration. No live store, Firebase or payment mutations.
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {DatabaseSync} from "node:sqlite";
import worker from "./worker.mjs";
import {hash,seed,store,active} from "../checkout-service/engine.mjs";
import {partitionSchema,partitionParts,readPartition,partitionWriteStatements} from "./partition-storage.mjs";
class Statement {
  constructor(db, sql, parameters = []) { this.db = db; this.sql = sql; this.parameters = parameters; }
  bind(...parameters) { return new Statement(this.db, this.sql, parameters); }
  async first() { return this.db.prepare(this.sql).get(...this.parameters) ?? null; }
  async all() { return { results: this.db.prepare(this.sql).all(...this.parameters) }; }
  async run() { return { meta: this.db.prepare(this.sql).run(...this.parameters) }; }
}
class TestD1 {
  constructor() { this.db = new DatabaseSync(":memory:"); }
  prepare(sql) { return new Statement(this.db, sql); }
  async batch(statements) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const results = statements.map((stmt) => {
        const prepared = this.db.prepare(stmt.sql);
        return /^\s*SELECT\b/i.test(stmt.sql)
          ? { results: prepared.all(...stmt.parameters) }
          : { meta: prepared.run(...stmt.parameters), results: [] };
      });
      this.db.exec("COMMIT");
      return results;
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
}

const origin="https://waqartufail.github.io",schema=await readFile(new URL("./schema.sql",import.meta.url),"utf8");
const identity=await hash("fixture-password-12345");
const realFetch=globalThis.fetch;
let authUid=null;
const users=new Map([["exec",{email:"executive@example.com",emailVerified:true}],["a",{email:"alpha@example.com",emailVerified:true}],["b",{email:"beta@example.com",emailVerified:true}]]);
globalThis.fetch=async url=>{
 if(!String(url).includes("identitytoolkit.googleapis.com"))throw Error("External network disabled in QA-02 fixture");
 const u=users.get(authUid);return u?Response.json({users:[{localId:authUid,...u}]}):Response.json({error:{message:"INVALID_ID_TOKEN"}},{status:401});
};
function token(uid){const b=x=>Buffer.from(JSON.stringify(x)).toString("base64url");return [b({alg:"RS256"}),b({aud:"storeengine-test",iss:"https://securetoken.google.com/storeengine-test",exp:Math.floor(Date.now()/1000)+3000,sub:uid,firebase:{sign_in_provider:"password"}}),"test-signature".repeat(12)].join(".");}
const expiry="2099-01-01T00:00:00.000Z";
const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};
const fixture=(id,name,email,slug,overrides={})=>Object.assign(store(id,name,name+" Admin",email,identity,slug),{status:"Active",plan:"Launch",expiresAt:expiry,tierOnboarding:true,tierTrialUsed:true,planSelectionRequired:false},overrides);
async function setup(overrides={},partitioned=false){
 const db=new TestD1();db.db.exec(schema);
 const env={DB:db,PAGES_ORIGIN:origin,BOOTSTRAP_TOKEN:"test-secret",FIREBASE_PROJECT_ID:"storeengine-test",FIREBASE_API_KEY:"public-test-key"};
 const a=fixture(1,"QA02 Alpha","alpha@example.com","qa02-alpha",overrides),b=fixture(2,"QA02 Beta","beta@example.com","qa02-beta");
 const initial={...seed(),origin,executive:{email:"executive@example.com",identity},stores:[a,b],nextStore:3,nextProduct:1,nextOrder:1};
 const boot=await worker.fetch(new Request("https://storeengine-api.test/internal/bootstrap",{method:"POST",headers:{Authorization:"Bearer test-secret","Content-Type":"application/json"},body:JSON.stringify(initial)}),env);assert.equal(boot.status,200);
 if(partitioned){
  const gen="qa02-large-partition";
  const more=Array.from({length:20},(_,i)=>fixture(i+3,"QA tenant "+(i+3),"tenant"+(i+3)+"@example.com","qa-tenant-"+(i+3),{products:[{id:i+1,name:"Fixture product "+i,stock:2,price:10,salePrice:10}],orders:[]}));
  const source={...initial,stores:[a,b,...more],nextStore:23,nextProduct:21};
  for(const sql of partitionSchema)await db.prepare(sql).run();
  for(const part of partitionParts(source,v=>[JSON.stringify(v)])){
   for(let i=0;i<part.chunks.length;i++)await db.prepare("INSERT INTO partition_chunks VALUES(?,?,?,?)").bind(gen,part.scope,i,part.chunks[i]).run();
   if(part.summary){
    await db.prepare("INSERT INTO partition_directory VALUES(?,?,?)").bind(gen,part.summary.id,JSON.stringify(part.summary)).run();
    for(const slug of [part.summary.slug,...(part.summary.slugAliases||[])])await db.prepare("INSERT INTO partition_slugs VALUES(?,?,?)").bind(gen,slug,part.summary.id).run();
   }
  }
  await db.prepare("INSERT INTO partition_mode VALUES(1,?)").bind(gen).run();
 }
 const api=async(path,method="GET",body,auth)=>{
  const headers={Origin:origin,"X-NW-Request":"portal",...(body?{"Content-Type":"application/json"}:{}),...(auth?{Authorization:"Bearer "+auth}:{})};
  const response=await worker.fetch(new Request("https://storeengine-api.test/api"+path,{method,headers,body:body?JSON.stringify(body):undefined}),env);
  return {code:response.status,data:response.status===204?null:await response.json()};
 };
 const login=async(uid,role="admin")=>{authUid=uid;try{return await api("/auth/"+role+"/login","POST",{firebaseIdToken:token(uid)});}finally{authUid=null;}};
 const owner=await login("exec","owner");assert.equal(owner.code,200);const executive=owner.data.token;
 const rows=async()=>{const x=await api("/owner/stores","GET",undefined,executive);assert.equal(x.code,200);return x.data;};
 const current=async()=> (await rows()).find(x=>x.id===1);
 const update=async(action,plan)=>api("/owner/stores/1","PUT",{action,...(plan?{plan}:{})},executive);
 const remove=async(body={action:"Delete",confirmationName:a.name,confirmationSlug:a.slug})=>api("/owner/stores/1","DELETE",body,executive);
 return {db,api,login,executive,rows,current,update,remove,a,b};
}
function report(id,detail){console.log("QA02_RESULT "+JSON.stringify({id,status:"Passed",scope:"isolated Worker/SQLite",detail}));}
test("T02 eligible activation and unverified activation denial",async()=>{
 const x=await setup({status:"Pending",plan:"",expiresAt:null,tierOnboarding:false,tierTrialUsed:false,planSelectionRequired:true});
 try{
  assert.equal((await x.api("/stores/qa02-alpha")).code,404);
  assert.equal((await x.update("Activate","invalid")).code,400);assert.equal((await x.current()).status,"Pending");
  assert.equal((await x.update("Activate","Launch")).code,204);
  const row=await x.current();assert.equal(row.status,"Active");assert.equal(row.plan,"Launch");assert.ok(Date.parse(row.expiresAt)>Date.now());
  assert.equal((await x.api("/stores/qa02-alpha")).code,200);assert.equal((await x.login("a")).code,200);
  assert.equal((await x.rows()).find(s=>s.id===2).expiresAt,expiry);
  const y=await setup({status:"AwaitingVerification",plan:"",expiresAt:null});
  try{assert.equal((await y.update("Activate","Launch")).code,409);assert.equal((await y.current()).status,"AwaitingVerification");}finally{y.db.db.close();}
  report("T02","eligible activation persists, invalid plan and unverified approval denied; storefront and Admin accessible");
 }finally{x.db.db.close();}
});
test("T03 suspend, revoke old session, resume without changing plan or expiry",async()=>{
 const x=await setup();
 try{
  const a=await x.login("a"),b=await x.login("b");assert.equal(a.code,200);assert.equal(b.code,200);
  assert.equal((await x.api("/admin/settings","GET",undefined,a.data.token)).code,200);
  assert.equal((await x.update("Suspend")).code,204);assert.equal((await x.current()).status,"Inactive");
  assert.equal((await x.api("/stores/qa02-alpha")).code,404);
  assert.equal((await x.api("/admin/products","GET",undefined,a.data.token)).code,401);
  assert.equal((await x.update("Suspend")).code,409);
  assert.equal((await x.api("/stores/qa02-beta")).code,200);assert.equal((await x.api("/admin/settings","GET",undefined,b.data.token)).code,200);
  assert.equal((await x.update("Resume")).code,204);const row=await x.current();assert.equal(row.status,"Active");assert.equal(row.plan,"Launch");assert.equal(row.expiresAt,expiry);
  assert.equal((await x.api("/stores/qa02-alpha")).code,200);assert.equal((await x.api("/admin/products","GET",undefined,a.data.token)).code,401);
  assert.equal((await x.login("a")).code,200);assert.equal((await x.update("Resume")).code,409);
  report("T03","suspend/resume persisted; storefront lock; stale session invalidated; unchanged plan/expiry and independent tenant");
 }finally{x.db.db.close();}
});
test("T04 new plan expiry, invalid plan atomicity and historical payment retention",async()=>{
 const x=await setup({subscriptionPayments:[paid]});
 try{
  const before=await x.current(),history=await x.api("/owner/payment-history","GET",undefined,x.executive);assert.equal(history.code,200);
  assert.ok(history.data.some(p=>p.id===paid.id&&p.reference===paid.transactionId));
  assert.equal((await x.update("Set plan","unknown")).code,400);const invalid=await x.current();assert.equal(invalid.plan,before.plan);assert.equal(invalid.expiresAt,before.expiresAt);
  const start=Date.now();assert.equal((await x.update("Set plan","Momentum")).code,204);
  const row=await x.current();assert.equal(row.plan,"Momentum");assert.equal(row.status,"Active");assert.ok(Math.abs(Date.parse(row.expiresAt)-(start+30*86400000))<60000);
  const after=await x.api("/owner/payment-history","GET",undefined,x.executive);assert.equal(after.code,200);
  assert.deepEqual(after.data.find(p=>p.id===paid.id),history.data.find(p=>p.id===paid.id));
  assert.equal((await x.rows()).find(s=>s.id===2).expiresAt,expiry);
  report("T04","configured term applied, invalid plan atomic, previous verified payment evidence unchanged, unrelated tenant unchanged");
 }finally{x.db.db.close();}
});
test("T05 exact confirmation, active/pending payment guards and deletion isolation",async()=>{
 const x=await setup();
 try{
  const a=await x.login("a"),b=await x.login("b");assert.equal(a.code,200);assert.equal(b.code,200);
  assert.equal((await x.remove()).code,409);assert.equal((await x.update("Suspend")).code,204);
  assert.equal((await x.remove({action:"Delete",confirmationName:"wrong",confirmationSlug:"qa02-alpha"})).code,409);
  assert.equal((await x.remove({action:"Delete",confirmationName:"QA02 Alpha",confirmationSlug:"qa02-beta"})).code,409);
  assert.ok(await x.current());const other=(await x.rows()).find(s=>s.id===2);
  const deleted=await x.remove();assert.equal(deleted.code,200);assert.equal(deleted.data.deletedStoreId,1);assert.equal(await x.current(),undefined);
  assert.equal((await x.api("/stores/qa02-alpha")).code,404);assert.equal((await x.api("/admin/settings","GET",undefined,a.data.token)).code,401);
  const remaining=(await x.rows()).find(s=>s.id===2);for(const k of ["id","name","slug","status","plan","expiresAt"])assert.equal(remaining[k],other[k]);
  assert.equal((await x.api("/stores/qa02-beta")).code,200);assert.equal((await x.api("/admin/settings","GET",undefined,b.data.token)).code,200);
  assert.equal((await x.remove()).code,404);
  for(const status of ["creating","pending","review"]){
   const y=await setup({status:"Inactive",subscriptionPayments:[{...paid,status}]});
   try{assert.equal((await y.remove()).code,409);assert.equal((await y.current()).status,"Inactive");}finally{y.db.db.close();}
  }
  report("T05","exact name/slug, active-store and unresolved subscription guards, isolated delete, old token denied, other tenant unaffected");
 }finally{x.db.db.close();}
});

test("X01 independent expected store records and new Executive session",async()=>{
 const x=await setup();
 try{
  const expected=[{id:1,name:"QA02 Alpha",slug:"qa02-alpha",status:"Active",plan:"Launch",expiresAt:expiry},{id:2,name:"QA02 Beta",slug:"qa02-beta",status:"Active",plan:"Launch",expiresAt:expiry}];
  const project=rows=>rows.map(({id,name,slug,status,plan,expiresAt})=>({id,name,slug,status,plan,expiresAt})).sort((a,b)=>a.id-b.id);
  assert.deepEqual(project(await x.rows()),expected);
  const next=await x.login("exec","owner");assert.equal(next.code,200);assert.notEqual(next.data.token,x.executive);
  const fresh=await x.api("/owner/stores","GET",undefined,next.data.token);assert.equal(fresh.code,200);assert.deepEqual(project(fresh.data),expected);
  report("X01","independently seeded store fields matched in two authenticated fixture sessions");
 }finally{x.db.db.close();}
});
test("X02 missing and invalid credentials, IDs and mutations do not change stores",async()=>{
 const x=await setup();try{
  const snapshot=await x.rows();
  for(const t of [undefined,"invalid-token"]){assert.equal((await x.api("/owner/stores","GET",undefined,t)).code,401);assert.equal((await x.api("/owner/stores/1","PUT",{action:"Suspend"},t)).code,401);}
  const merchant=await x.login("a");assert.equal(merchant.code,200);
  assert.equal((await x.api("/owner/stores","GET",undefined,merchant.data.token)).code,401);
  assert.equal((await x.api("/owner/stores/2","PUT",{action:"Suspend"},merchant.data.token)).code,401);
  for(const [id,expected] of [["0",400],["99999",404],["-1",404],["abc",404],["1.2",404],["9007199254740992",400]]){
   const response=await x.api("/owner/stores/"+id,"PUT",{action:"Suspend"},x.executive);assert.equal(response.code,expected,id);
  }
  for(const body of [{},{action:"Unknown"},{action:"Set plan"},{action:"Set plan",plan:"bad"}]){
   const response=await x.api("/owner/stores/1","PUT",body,x.executive);assert.equal(response.code,400);
  }
  const row=await x.current(),before=snapshot.find(s=>s.id===1);for(const k of ["status","plan","expiresAt"])assert.equal(row[k],before[k]);
  const other=(await x.rows()).find(s=>s.id===2);assert.equal(other.status,"Active");
  assert.equal((await x.update("Suspend")).code,204);assert.equal((await x.update("Resume")).code,204);
  report("X02","invalid identifiers, malformed actions, anonymous/merchant access denied; valid retry succeeded");
 }finally{x.db.db.close();}
});
test("X03 exact expiry boundary and ID limits",async()=>{
 const fixed=Date.UTC(2030,0,1),original=Date.now;
 try{Date.now=()=>fixed;for(const delta of [-1,0,1])assert.equal(active({status:"Active",planSelectionRequired:false,expiresAt:new Date(fixed+delta).toISOString()}),delta>0);assert.equal(active({status:"Inactive",expiresAt:null}),false);assert.equal(active({status:"Active",planSelectionRequired:true,expiresAt:null}),false);}finally{Date.now=original;}
 const x=await setup();try{
  assert.equal((await x.api("/owner/stores/0","PUT",{action:"Suspend"},x.executive)).code,400);
  assert.equal((await x.api("/owner/stores/9007199254740991","PUT",{action:"Suspend"},x.executive)).code,404);
  assert.equal((await x.current()).status,"Active");
  report("X03","exact expiry -1/0/+1ms and zero/max-safe unknown ID denied");
 }finally{x.db.db.close();}
});
test("X04 two Executive sessions concurrent suspend and resume",async()=>{
 const x=await setup();try{
  const next=await x.login("exec","owner");assert.equal(next.code,200);const second=next.data.token;
  const change=(action,t)=>x.api("/owner/stores/1","PUT",{action},t);
  const race=async action=>{const results=await Promise.all([change(action,x.executive),change(action,second)]);const codes=results.map(v=>v.code);assert.equal(codes.filter(c=>c===204).length,1,action+" "+codes);assert.ok(codes.every(c=>[204,409,503].includes(c)),action+" "+codes);};
  await race("Suspend");assert.equal((await x.current()).status,"Inactive");assert.equal((await x.api("/stores/qa02-alpha")).code,404);
  await race("Resume");const row=await x.current();assert.equal(row.status,"Active");assert.equal(row.expiresAt,expiry);assert.equal(row.plan,"Launch");
  const reread=await x.api("/owner/stores","GET",undefined,second);assert.equal(reread.code,200);assert.equal(reread.data.find(s=>s.id===1).status,"Active");assert.equal(reread.data.find(s=>s.id===2).expiresAt,expiry);
  report("X04","concurrent duplicate suspend/resume each applied only once, both sessions converge, other store unchanged");
 }finally{x.db.db.close();}
});
test("T03-PARTITION 22-store Executive lifecycle survives original full-write guard",async()=>{
 const x=await setup({},true),gen="qa02-large-partition";
 try{
  const before=await readPartition(x.db,gen);
  assert.equal(before.data.stores.length,22);
  assert.throws(()=>partitionWriteStatements(x.db,gen,before.revision,before.data,v=>[JSON.stringify(v)]),e=>e.status===413);
  const otherChunks=()=>x.db.db.prepare("SELECT scope,chunk_no,content FROM partition_chunks WHERE generation=? AND scope LIKE 'store:%' AND scope<>'store:1' ORDER BY scope,chunk_no").all(gen);
  const otherDirectory=()=>x.db.db.prepare("SELECT store_id,summary FROM partition_directory WHERE generation=? AND store_id<>1 ORDER BY store_id").all(gen);
  const others=otherChunks(),dir=otherDirectory();
  const old=await x.login("a"),other=await x.login("b");assert.equal(old.code,200);assert.equal(other.code,200);
  assert.equal((await x.api("/owner/stores/1","PUT",{action:"Suspend"},other.data.token)).code,401);
  const suspended=await x.update("Suspend");assert.equal(suspended.code,204,JSON.stringify(suspended.data));
  assert.equal((await x.current()).status,"Inactive");assert.equal((await x.api("/stores/qa02-alpha")).code,404);
  assert.equal((await x.api("/admin/products","GET",undefined,old.data.token)).code,401);
  assert.equal((await x.api("/stores/qa02-beta")).code,200);
  assert.deepEqual(otherChunks(),others);assert.deepEqual(otherDirectory(),dir);
  const resumed=await x.update("Resume");assert.equal(resumed.code,204,JSON.stringify(resumed.data));
  const row=await x.current();assert.equal(row.status,"Active");assert.equal(row.plan,"Launch");assert.equal(row.expiresAt,expiry);
  assert.equal((await x.api("/stores/qa02-alpha")).code,200);
  assert.equal((await x.api("/admin/products","GET",undefined,old.data.token)).code,401);
  assert.equal((await x.login("a")).code,200);assert.equal((await x.api("/admin/settings","GET",undefined,other.data.token)).code,200);
  assert.equal((await x.rows()).length,22);assert.deepEqual(otherChunks(),others);assert.deepEqual(otherDirectory(),dir);
  const final=await readPartition(x.db,gen);
  const saved=final.data.stores.find(s=>s.id===1),prior=before.data.stores.find(s=>s.id===1);
  assert.equal(saved.sessionVersion,prior.sessionVersion+2);
  assert.deepEqual({...saved,sessionVersion:prior.sessionVersion},prior);
  report("T03-PARTITION","22 stores; original full write exceeds 40 statements; scoped suspend/resume succeeds, other tenant chunks and directories byte-for-byte unchanged, sessions and public catalog enforced");
 }finally{x.db.db.close();}
});
test("T02/T04/T05-PARTITION single-tenant activation, plan and deletion in 22-store workspace",async()=>{
 const x=await setup({status:"Pending",plan:"",expiresAt:null,tierOnboarding:false,tierTrialUsed:false,planSelectionRequired:true},true),gen="qa02-large-partition";
 try{
  const otherRows=()=>["partition_chunks","partition_directory","partition_slugs"].map(table=>x.db.db.prepare("SELECT * FROM "+table+" WHERE generation=? AND "+(table==="partition_chunks"?"scope LIKE 'store:%' AND scope<>'store:1'":"store_id<>1")+" ORDER BY "+(table==="partition_chunks"?"scope,chunk_no":table==="partition_slugs"?"slug":"store_id")).all(gen));
  const before=otherRows();
  assert.equal((await x.api("/stores/qa02-alpha")).code,404);
  assert.equal((await x.update("Activate","Launch")).code,204);assert.equal((await x.current()).status,"Active");assert.equal((await x.current()).plan,"Launch");
  const admin=await x.login("a");assert.equal(admin.code,200);assert.equal((await x.api("/stores/qa02-alpha")).code,200);
  const changed=await x.update("Set plan","Momentum");assert.equal(changed.code,204,JSON.stringify(changed.data));const row=await x.current();assert.equal(row.plan,"Momentum");assert.ok(Math.abs(Date.parse(row.expiresAt)-(Date.now()+30*86400000))<60000);
  assert.equal((await x.remove()).code,409);assert.equal((await x.update("Suspend")).code,204);
  assert.equal((await x.remove({action:"Delete",confirmationName:x.a.name,confirmationSlug:"wrong"})).code,409);
  assert.deepEqual(otherRows(),before);
  const deleted=await x.remove();assert.equal(deleted.code,200,JSON.stringify(deleted.data));assert.equal(deleted.data.deletedStoreId,1);
  assert.equal((await x.rows()).length,21);assert.equal((await x.api("/stores/qa02-alpha")).code,404);assert.equal((await x.api("/admin/settings","GET",undefined,admin.data.token)).code,401);
  assert.equal((await x.api("/stores/qa02-beta")).code,200);assert.deepEqual(otherRows(),before);
  assert.equal((await readPartition(x.db,gen)).data.stores.some(s=>s.id===1),false);
  report("T02/T04/T05-PARTITION","22-store activation, plan assignment, exact confirmation and scoped deletion succeeded; other partition content, directory and slug rows unchanged");
 }finally{x.db.db.close();}
});
test("T02-ONBOARDING verified registration gate is exposed and activation clears it",async()=>{
 const x=await setup({status:"Active",plan:"",expiresAt:new Date(0).toISOString(),tierOnboarding:true,tierTrialUsed:false,planSelectionRequired:true},true);
 try{
  const row=await x.current();assert.equal(row.planSelectionRequired,true);assert.equal(row.plan,"");assert.equal((await x.api("/stores/qa02-alpha")).code,404);
  // Older summaries and cached projections omit the explicit flag. Keep the exact onboarding sentinel recognizable without rewriting tenants.
  x.db.db.prepare("UPDATE partition_directory SET summary=json_remove(summary,\'$.planSelectionRequired\') WHERE store_id=1").run();
  x.db.db.prepare("DELETE FROM store_read_model").run();
  assert.equal((await x.current()).planSelectionRequired,true);
  assert.equal((await x.update("Activate","Launch")).code,204);
  const after=await x.current();assert.equal(after.planSelectionRequired,false);assert.equal(after.plan,"Launch");assert.equal(after.status,"Active");assert.ok(Date.parse(after.expiresAt)>Date.now());assert.equal((await x.api("/stores/qa02-alpha")).code,200);
  report("T02-ONBOARDING","new verified store gate exposed, activation clears gate, storefront opens");
 }finally{x.db.db.close();}
});
test.after(()=>{globalThis.fetch=realFetch;});

// DB-01..06 use the same real Worker and D1-compatible SQLite fixture as lifecycle QA.
import {ensurePackagePolicy} from "./packagePolicy.mjs";
import {ensureSchema,staticConfig,invalidateStatic} from "./staticCache.mjs";
import {instrumentBindings,routeLabel} from "./d1Metrics.mjs";
import {ensureDatabaseIndexes} from "./database-indexes.mjs";
import {writePartition} from "./partition-storage.mjs";
const counters=()=>({queries:0,measured:0,sqlMs:0,rowsRead:0,rowsWritten:0,failedCalls:0});

test("targeted access, pagination, stale projections and immediate package revocation",async()=>{
 for(const partitioned of [false,true]){
  const x=await setup({},partitioned);
  try{
   const session=(await x.login("a")).data.token;
   const get=path=>x.api("/admin/"+path,"GET",undefined,session);
   assert.equal((await get("access")).code,204);
   const heartbeat=await x.api("/owner/presence?heartbeat=1","GET",undefined,x.executive);
   assert.equal(heartbeat.code,200);
   assert.deepEqual(heartbeat.data.customers,[]);
   assert.equal((await get("custom-domains")).code,200);
   const sql=x.db.db;
   const policy=enabled=>sql.prepare("INSERT OR REPLACE INTO package_feature_policy VALUES('Launch','products.products',?)").run(enabled);
   policy(0);
   const page=()=>get("products?page=1&limit=2");
   assert.equal((await page()).code,403);
   policy(1);
   const fresh=await page();
   assert.equal(fresh.code,200);
   assert.deepEqual((await page()).data,fresh.data);
   policy(0);
   assert.equal((await page()).code,403);
   sql.exec("UPDATE workspace_meta SET revision=revision+1");
   assert.equal((await page()).code,403);
   policy(1);
   assert.equal((await page()).code,200);
   if(partitioned){
    const generation="qa02-large-partition";
    const snap=await readPartition(x.db,generation,{slug:"qa02-alpha",tenantOnly:true});
    assert.deepEqual(snap.data.stores.map(s=>s.id),[1]);
    await assert.rejects(()=>writePartition(x.db,snap,snap.data,JSON.stringify),{status:409});
    const header=await readPartition(x.db,generation,{id:1,tenantOnly:true,headerOnly:true});
    assert.equal(header.data.stores.length,1);
    assert.equal(header.data.stores[0].products,undefined);
    assert.equal((await readPartition(x.db,generation,{summaryOnly:true,globalOnly:true})).data.stores.length,0);
    sql.exec("UPDATE partition_directory SET summary=json_remove(summary,'$.adminAccountStatus') WHERE store_id=1");
    assert.equal((await get("access")).code,204);
    const full=await readPartition(x.db,generation,{id:1});
    full.scoped=true;
    full.data.stores[0].adminAccountStatus="Suspended";
    await writePartition(x.db,full,full.data,v=>[JSON.stringify(v)]);
    assert.equal((await get("access")).code,401);
    assert.equal((await page()).code,401);
   }
  }finally{x.db.db.close();}
 }
});

test("D1 query plans use complete scope keys on a populated directory",async()=>{
 const x=await setup({},true),sql=x.db.db;
 try{
  const gen="qa02-large-partition";
  sql.exec("DROP INDEX partition_slugs_store");
  const deletion="DELETE FROM partition_slugs WHERE generation=? AND store_id=?";
  const plan=(q,...args)=>sql.prepare("EXPLAIN QUERY PLAN "+q).all(...args).map(r=>r.detail).join(" | ");
  const before=plan(deletion,gen,1);
  assert.doesNotMatch(before,/store_id=\?/);
  await ensureDatabaseIndexes(x.db);
  const evidence={before,after:plan(deletion,gen,1)};
  assert.match(evidence.after,/partition_slugs_store .*generation=\? AND store_id=\?/);
  const batch=x.db.batch.bind(x.db);
  x.db.batch=async statements=>{
   for(const stmt of statements.filter(s=>/FROM partition_(directory|chunks)/.test(s.sql))){
    const detail=plan(stmt.sql,...stmt.parameters);
    assert.match(detail,stmt.sql.includes("partition_directory")?/generation=\? AND store_id=\?/:/generation=\? AND scope=\?/);
    assert.doesNotMatch(detail,/SCAN partition_/);
    if(stmt.sql.includes("partition_slugs"))assert.match(detail,/generation=\? AND slug=\?/);
    evidence[stmt.sql]=detail;
   }
   return batch(statements);
  };
  await readPartition(x.db,gen,{slug:"qa02-alpha",tenantOnly:true});
  await readPartition(x.db,gen,{id:2,tenantOnly:true});
  console.log("DB_PLAN",JSON.stringify(evidence));
  sql.exec("DROP INDEX partition_slugs_store; CREATE INDEX partition_slugs_store ON partition_slugs(slug)");
  invalidateStatic(x.db);
  await assert.rejects(()=>ensureDatabaseIndexes(x.db),/verification failed/);
 }finally{sql.close();}
});

test("schema initialization deduplicates, expires and retries without caching permissions",async t=>{
 const db=new TestD1(),dev={PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev",FIREBASE_PROJECT_ID:"buildzy-dev"};
 try{
  t.mock.timers.enable({apis:["Date"],now:1000});
  const stats=counters(),wrapped=instrumentBindings({DB:db,...dev},stats).DB;
  await Promise.all([ensurePackagePolicy(wrapped,dev),ensurePackagePolicy(wrapped,dev)]);
  assert.equal(stats.queries,5);
  db.db.exec("INSERT INTO package_feature_policy VALUES('Trial','products',0)");
  await ensurePackagePolicy(instrumentBindings({DB:db,...dev},stats).DB,dev);
  assert.equal(stats.queries,5);
  await ensurePackagePolicy(wrapped,{...dev,FIREBASE_PROJECT_ID:"buildzy-qa"});
  assert.equal(stats.queries,6);
  t.mock.timers.tick(300001);
  await ensurePackagePolicy(wrapped,dev);
  assert.equal(stats.queries,9);
  assert.equal(db.db.prepare("SELECT enabled FROM package_feature_policy").get().enabled,0);
  const a=staticConfig(wrapped,"public",()=>["dev"]);
  assert.ok(Object.isFrozen(a));
  assert.equal(staticConfig(wrapped,"public",()=>[]),a);
  assert.notEqual(staticConfig(instrumentBindings({DB:db},stats).DB,"public",()=>[]),a);
  assert.notEqual(staticConfig({},"public",()=>[]),a);
  invalidateStatic(db);
  assert.notEqual(staticConfig(wrapped,"public",()=>[]),a);
  let calls=0;
  await assert.rejects(()=>ensureSchema(wrapped,"retry",()=>{calls++;throw Error("DDL failed");}));
  await ensureSchema(wrapped,"retry",()=>{calls++;});
  assert.equal(calls,2);
  let release;
  const old=ensureSchema(wrapped,"pending",()=>new Promise(resolve=>{release=resolve;}));
  await Promise.resolve();
  invalidateStatic(db);
  release();await old;
  await ensureSchema(wrapped,"pending",()=>{calls++;});
  assert.equal(calls,3);
 }finally{db.db.close();}
});

test("metrics preserve native receivers, distinguish absent metadata and mask dynamic routes",async()=>{
 const meta={rows_read:4,rows_written:1,duration:2};
 class Stmt{
  #value=1;
  bind(){assert.equal(this.#value,1);return new Stmt();}
  first(){return {meta};}
  raw(){return [[this.#value]];}
  all(){return {meta,results:[this.#value]};}
  run(){return {meta};}
 }
 const db={prepare(){assert.equal(this,db);return new Stmt();},batch(items){return items.map(s=>s.all());}};
 const m=counters(),env=instrumentBindings({DB:db},m),s=env.DB.prepare("test").bind(1);
 assert.deepEqual(await s.first(),{meta});
 assert.deepEqual(await s.raw(),[[1]]);
 await s.run();await s.all();await env.DB.batch([s,s]);
 assert.deepEqual(m,{queries:6,measured:4,rowsRead:16,rowsWritten:4,sqlMs:8,failedCalls:0});
 db.batch=()=>{throw Error("batch failed");};
 await assert.rejects(()=>env.DB.batch([s,s]),/batch failed/);
 assert.equal(m.failedCalls,1);assert.equal(m.queries,8);assert.equal(m.measured,4);
 assert.equal(routeLabel("/api/stores/shop-private/payment-status/secret"),"/api/stores/:store/payment-status");
 assert.equal(routeLabel("/api/admin/orders/secret"),"/api/admin/orders");
 assert.equal(routeLabel("/api/owner/private@example.com"),"/api/owner/:operation");
});

test("quota exhaustion is non-cacheable, with bounded retry and no provider details",async()=>{
 const DB={prepare(){throw Error("D1_ERROR: Your account has exceeded D1's free tier daily row read limit. secret");}};
 const response=await worker.fetch(new Request("https://test.invalid/api/admin/access"),{DB,PAGES_ORIGIN:origin});
 assert.equal(response.status,503);
 assert.equal(response.headers.get("Cache-Control"),"no-store");
 assert.ok(Number(response.headers.get("Retry-After"))>=1&&Number(response.headers.get("Retry-After"))<=86400);
 assert.doesNotMatch(await response.text(),/secret/);
});

import {allocation,auditUsage,budget,databases,quotaError,retrySeconds,summarize} from "./d1Budget.mjs";
import {observe,usageView} from "./d1Observations.mjs";
import {readAllPages} from "../frontend/src/pagedRead.js";
import {recoverRead} from "./recovery.mjs";

test("DB-07 product, customer and order pages remain consistent across refresh, revocation and equal-size edits",async()=>{
 for(const partitioned of [false,true]){
  const products=Array.from({length:55},(_,i)=>({id:i+1,name:"Product "+i,price:10,stock:20,version:1}));
  const orders=Array.from({length:55},(_,i)=>({id:1000+i,phone:"0300"+String(i).padStart(7,"0"),total:i,createdAt:"2026-01-01",status:"Pending"}));
  const x=await setup({products,orders},partitioned);
  try{
   const token=(await x.login("a")).data.token,other=(await x.login("b")).data.token;
   for(const kind of ["products","orders","customers"]){
    const get=(page,snapshot="",session=token)=>x.api("/admin/"+kind+"?page="+page+"&limit=50"+(snapshot?"&snapshot="+snapshot:""),"GET",undefined,session);
    const first=await get(1);
    assert.equal(first.code,200,kind);assert.equal(first.data.total,55);
    assert.equal(first.data.items.length,50);
    assert.deepEqual((await get(1)).data,first.data);
    const across=await x.api("/admin/"+kind+"?page=2&limit=32","GET",undefined,token);
    assert.equal(across.data.items.length,23);
    assert.deepEqual(across.data.items.slice(0,18),first.data.items.slice(32));
    const last=await get(2,first.data.snapshot);
    assert.equal(last.code,200);assert.equal(last.data.items.length,5);
    assert.equal(new Set([...first.data.items,...last.data.items].map(r=>r.id)).size,55);
    assert.equal((await get(2,first.data.snapshot,other)).code,409);
    if(kind==="products"){
     const count=x.db.db.prepare("SELECT COUNT(*) AS n FROM product_read_rows WHERE store_id=1").get().n;
     assert.equal(count,3);
     x.db.db.exec("UPDATE product_read_rows SET content=json_set(content,'$.storeId',2) WHERE store_id=1 AND position=0");
     assert.deepEqual((await get(1)).data,first.data);
    }
    assert.equal((await get(2,"bad")).code,400);
    assert.equal((await get("1&page=2")).code,400);
    assert.equal((await get(0)).code,400);
    x.db.db.exec("UPDATE workspace_meta SET revision=revision+1");
    assert.equal((await get(2,first.data.snapshot)).code,409);
   }
   assert.equal((await x.api("/owner/system-health","GET",undefined,token)).code,401);
   x.db.db.exec("DELETE FROM auth_sessions WHERE store_id=1");
   assert.equal((await x.api("/admin/products?page=1","GET",undefined,token)).code,401);
  }finally{x.db.db.close();}
 }
});

test("DB-07 browser restarts stale collections once and rejects partial responses",async()=>{
 const saved=[globalThis.NW_LOCAL,globalThis.location];
 try{
  globalThis.NW_LOCAL={checkoutOrigin:"fixture"};globalThis.location={hostname:"storeengine-dev-web.pages.dev"};
  let calls=0;
  const path="/admin/orders";
  const get=async url=>{
   const n=++calls,query=new URL(url,"https://example.test").searchParams;
   if(n===2){assert.equal(query.get("snapshot"),"a".repeat(64));throw Object.assign(Error("changed"),{status:409});}
   const page=Number(query.get("page"));
   return {items:Array(page===1?50:2).fill(n),total:52,page,limit:50,snapshot:(n===1?"a":"b").repeat(64)};
  };
  assert.deepEqual(await readAllPages(get,path),[...Array(50).fill(3),4,4]);
  assert.equal(calls,4);
  await assert.rejects(()=>readAllPages(async()=>({items:[],page:1,limit:50,total:8}),path),/Invalid/);
  let attempts=0;
  await assert.rejects(()=>readAllPages(async()=>{attempts++;throw Object.assign(Error("denied"),{status:403});},path),/denied/);
  assert.equal(attempts,1);
 }finally{[globalThis.NW_LOCAL,globalThis.location]=saved;}
});

test("DB-08 live QA requires explicit dispatch while isolated coverage stays automatic",async()=>{
 const workflow=name=>readFile(new URL("../.github/workflows/"+name+".yml",import.meta.url),"utf8");
 for(const name of ["dev-live-auth-qa","dev-live-executive-qa","qa-executive-password-retest","qa-executive-playwright","qa-google-provider-diagnostic","qa01a-closure","qa01b-auth","qa01c-hosted-reset","qa01c-password-reset","qa02-live-qa"]){
  const text=await workflow(name);
  assert.doesNotMatch(text,/^  (push|schedule|pull_request):/m);
  assert.match(text,/inputs\.use_live_quota/);
  assert.match(text,/workflow_dispatch:/);
 }
 const manual=await workflow("dev-live-health");
 assert.doesNotMatch(manual,/^  (push|schedule):/m);
 assert.match(manual,/verify-dev-release\.mjs/);
 for(const name of ["storeengine-ci","qa02-targeted-regression","qa01b-worker","qa01d-session-lifecycle"])assert.match(await workflow(name),/^  push:/m);
});

const at=Date.parse("2026-12-15T18:00:00Z");
const usage=(databaseId,rowsRead,rowsWritten)=>({dimensions:{databaseId,date:"2026-12-15"},sum:{rowsRead,rowsWritten,readQueries:8,writeQueries:1}});
const groups=[usage(databases.dev,1000000,3000),usage(databases.qa,4000,9000),usage("other",3600000,70000)];
const analytics={BUILDZY_D1_ACCOUNT_ID:"a".repeat(32),BUILDZY_D1_ANALYTICS_TOKEN:"fixture-only"};
test("DB-09/12 account and environment budgets reconcile, warn and isolate analytics failures",async()=>{
 for(const name of ["dev","qa","production"]){
  const wrangler=await readFile(new URL("./wrangler."+name+".jsonc",import.meta.url),"utf8");
  assert.ok(wrangler.includes(databases[name]));
 }
 const result=summarize(groups,at);
 assert.equal(result.dev.level,"warning");assert.equal(result.qa.level,"critical");
 assert.equal(result.account.level,"critical");
 for(const key of ["rowsRead","rowsWritten","readQueries","writeQueries"])assert.equal(result.account[key],result.dev[key]+result.qa[key]+result.reserve[key]);
 assert.equal(budget({rowsRead:0,rowsWritten:100000}).level,"exhausted");
 assert.equal(budget({rowsRead:3750000,rowsWritten:0}).level,"warning");
 assert.throws(()=>allocation({BUILDZY_D1_QA_PERCENT:80}));
 assert.throws(()=>summarize([],at));assert.throws(()=>summarize([usage("dev",-1,1)],at));
 const db={prepare(){throw Error("No SQL expected");}},env={DB:db,...analytics};
 let calls=0;
 const fetcher=async(url,options)=>{
  calls++;assert.equal(url,"https://api.cloudflare.com/client/v4/graphql");
  assert.equal(JSON.parse(options.body).variables.date,"2026-12-15");
  assert.equal(options.redirect,"error");
  return Response.json({data:{viewer:{accounts:[{d1AnalyticsAdaptiveGroups:groups}]}}});
 };
 observe(env,"dev",{queries:5,measured:2,rowsRead:120,rowsWritten:4},true,at);
 const view=await usageView(env,"dev",at,fetcher);
 assert.equal(view.source,"analytics");assert.equal(view.environment.rowsRead,1000000);
 assert.equal(view.observed.queries,5);assert.equal(view.quotaHit,true);
 assert.doesNotMatch(JSON.stringify(view),/fixture-only|databaseId|2807c03b/);
 await usageView(env,"dev",at+1000,fetcher);assert.equal(calls,1);
 const failed=async()=>Response.json({errors:[{message:"secret"}]});
 assert.equal((await usageView(env,"dev",at+301000,failed)).source,"stale");
 const qa=await usageView(env,"qa",at,failed);assert.equal(qa.source,"unavailable");assert.equal(qa.observed.queries,0);
 const next=await usageView(env,"dev",at+86400000,failed);assert.equal(next.quotaHit,false);assert.equal(next.account,null);
 assert.equal((await usageView({DB:db},"qa",at)).source,"unconfigured");
 await assert.rejects(()=>auditUsage(analytics,at,failed),/rejected/);
});

test("DB-10 read/write quota responses preserve reset time and prevent retry storms",async()=>{
 assert.equal(retrySeconds(Date.parse("2026-12-15T23:59:59.900Z")),1);
 assert.equal(retrySeconds(Date.parse("2026-12-16T00:00:00Z")),86400);
 assert.equal(quotaError(Error("D1_ERROR: database temporarily unavailable")),false);
 for(const kind of ["read","write"]){
  const cause=Error("D1_ERROR: Your account has exceeded D1's free tier daily row "+kind+" limit. sensitive");
  const DB={prepare(){return {first(){throw Error("wrapped",{cause});}}}};
  let calls=0;
  const response=await recoverRead(()=>{calls++;return worker.fetch(new Request("https://test.invalid/api/owner/system-health"),{DB,PAGES_ORIGIN:origin});});
  assert.equal(calls,1);assert.equal(response.status,503);
  assert.equal(response.headers.get("Cache-Control"),"no-store");
  assert.equal((await response.json()).code,"D1_DAILY_QUOTA");
 }
});

test("First verified login updates only the registering merchant in a large partition",async()=>{
 const x=await setup({status:"AwaitingVerification",trialOnVerification:true,businessCountry:"PK",tierOnboarding:true,tierTrialUsed:false,plan:"",planSelectionRequired:false},true);
 try{
  const unrelated=()=>x.db.db.prepare("SELECT scope,chunk_no,content FROM partition_chunks WHERE scope LIKE 'store:%' AND scope <> 'store:1' ORDER BY scope,chunk_no").all();
  const before=unrelated();
  assert.ok(before.length>=21);
  for(let i=0;i<2;i++){
   const result=await x.login("a");
   assert.equal(result.code,200,result.data.message);
   const row=await x.current();
   assert.equal(row.status,"Active");
   assert.equal(row.planSelectionRequired,true);
   assert.equal((await x.api("/stores/qa02-alpha")).code,404);
   assert.deepEqual(unrelated(),before);
  }
 }finally{x.db.db.close();}
});
