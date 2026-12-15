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
 const initial={...seed(),origin,executive:{email:"unused@example.invalid",identity},executives:[{email:"executive@example.com",status:"Active",permissions:["stores.lifecycle","plans.manage","support.manage","payments.manage","marketplace.review","ai.manage","activity.read"]},{email:"limited@example.com",status:"Active",permissions:[]}],stores:[a,b],nextStore:3,nextProduct:1,nextOrder:1};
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
 users.set("limited",{email:"limited@example.com",emailVerified:true});const owner=await login("exec","owner");assert.equal(owner.code,200);const executive=owner.data.token;assert.equal((await api("/owner/access","GET",undefined,executive)).data.primary,false);
 const rows=async()=>{const x=await api("/owner/stores","GET",undefined,executive);assert.equal(x.code,200);return x.data;};
 const current=async()=> (await rows()).find(x=>x.id===1);
 const update=async(action,plan)=>api("/owner/stores/1","PUT",{action,...(plan?{plan}:{})},executive);
 const remove=async(body={action:"Delete",confirmationName:a.name,confirmationSlug:a.slug})=>api("/owner/stores/1","DELETE",body,executive);
 return {db,api,login,executive,rows,current,update,remove,a,b};
}
function report(id,detail){console.log("QA02_RESULT "+JSON.stringify({id,status:"Passed",scope:"isolated Worker/SQLite",detail}));}

import {requestPasswordReset} from "../frontend/local/passwordRecovery.mjs";
const root="http://127.0.0.1:9099",email="alpha@example.com",password=crypto.randomUUID(),next=crypto.randomUUID();
const auth=(path,body)=>realFetch(root+"/identitytoolkit.googleapis.com/v1/accounts:"+path+"?key=demo",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
const sink=async()=> (await (await realFetch(root+"/emulator/v1/projects/demo-buildzy/oobCodes")).json()).oobCodes||[];
const request=async address=>requestPasswordReset(address,{apiKey:"demo",fetcher:(u,o)=>realFetch(root+"/identitytoolkit.googleapis.com"+new URL(u).pathname+"?key=demo",o)});
const signin=async password=>(await auth("signInWithPassword",{email,password,returnSecureToken:true})).ok;
const x=await setup(),old=(await x.login("a")).data.token,other=(await x.login("b")).data.token;
const handle=globalThis.fetch;
globalThis.fetch=async(u,o)=>String(u).includes("/accounts:resetPassword")?realFetch(root+"/identitytoolkit.googleapis.com"+new URL(u).pathname+"?key=demo",o):handle(u,o);
const reset=(code,p)=>x.api("/auth/password-reset-complete","POST",p?{action:"complete",code,password:p,confirmation:p}:{action:"verify",code});
let link;
test("E2E-R003 A01 existing user and isolated email sink",async()=>{
 assert.ok((await auth("signUp",{email,password,returnSecureToken:true})).ok);
 assert.ok(await signin(password));assert.ok((await request(email)).message);link=(await sink()).find(r=>r.email===email)?.oobCode;assert.ok(link);assert.equal((await reset(link)).code,200);
});
test("E2E-R003 A02 T01 unknown user indistinguishable",async()=>{
 const known=await request(email),unknown=await request("absent@example.com");assert.deepEqual(known,unknown);assert.ok(!(await sink()).some(r=>r.email==="absent@example.com"));link=(await sink()).filter(r=>r.email===email).at(-1)?.oobCode;
});
test("E2E-R003 A04 T02 and EXE-R016 session revocation",async()=>{
 assert.ok(link);const res=await reset(link,next);assert.equal(res.code,200);assert.equal(res.data.complete,true);assert.ok(await signin(next));assert.ok(!await signin(password));
 assert.equal((await x.api("/admin/settings","GET",null,old)).code,401);
 assert.equal((await x.api("/admin/settings","GET",null,other)).code,200);
});
test("E2E-R003 A06 replay denied and password unchanged",async()=>{
 assert.ok(link);assert.equal((await reset(link,crypto.randomUUID())).code,400);assert.ok(await signin(next));
});
test("E2E-R003 X04 concurrent completion once",async()=>{
 await request(email);const code=(await sink()).filter(r=>r.email===email).at(-1)?.oobCode;assert.ok(code);
 const ps=[crypto.randomUUID(),crypto.randomUUID()];const rr=await Promise.all(ps.map(p=>reset(code,p)));assert.equal(rr.filter(r=>r.code===200).length,1);assert.equal((await Promise.all(ps.map(signin))).filter(Boolean).length,1);
});
test("R003 expired provider codes, simulated provider deadline -1, exact, +1 ms, reset quota, credential stability",async()=>{
 const upstream=globalThis.fetch;
 await request(email);const code=(await sink()).filter(r=>r.email===email).at(-1).oobCode;
 assert.equal((await reset(code)).code,200);
 let calls=0;const deadline=Date.now()+10000;let now=deadline-1;
 globalThis.fetch=async(u,o)=>{if(!String(u).includes("accounts:resetPassword")||now<deadline)return upstream(u,o);calls++;return Response.json({error:{message:"EXPIRED_OOB_CODE"}},{status:400})};
 try{
 const before=[await signin(next),...await Promise.all([])];
 assert.equal((await reset(code)).code,200);
 for(let i=3;i<=11;i++){now=deadline+i-3;let result=await reset(code,crypto.randomUUID());assert.equal(result.code,i===11?429:400);if(i<11)assert.match(result.data.message,/invalid or expired/i)}
 assert.equal(calls,8);assert.equal(await signin(next),before[0]);assert.equal((await x.api('/admin/settings','GET',null,other)).code,200);
 }finally{globalThis.fetch=upstream}
});
test.after(()=>{globalThis.fetch=realFetch;});