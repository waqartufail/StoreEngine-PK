// Isolated Worker + SQLite integration. No live store, Firebase or payment mutations.
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {DatabaseSync} from "node:sqlite";
import worker from "./worker.mjs";
import {hash,seed,store} from "../checkout-service/engine.mjs";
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
async function setup(overrides={}){
 const db=new TestD1();db.db.exec(schema);
 const env={DB:db,PAGES_ORIGIN:origin,BOOTSTRAP_TOKEN:"test-secret",FIREBASE_PROJECT_ID:"storeengine-test",FIREBASE_API_KEY:"public-test-key"};
 const a=fixture(1,"QA02 Alpha","alpha@example.com","qa02-alpha",overrides),b=fixture(2,"QA02 Beta","beta@example.com","qa02-beta");
 const initial={...seed(),origin,executive:{email:"executive@example.com",identity},stores:[a,b],nextStore:3,nextProduct:1,nextOrder:1};
 const boot=await worker.fetch(new Request("https://storeengine-api.test/internal/bootstrap",{method:"POST",headers:{Authorization:"Bearer test-secret","Content-Type":"application/json"},body:JSON.stringify(initial)}),env);assert.equal(boot.status,200);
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
test.after(()=>{globalThis.fetch=realFetch;});
