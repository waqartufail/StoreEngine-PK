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
