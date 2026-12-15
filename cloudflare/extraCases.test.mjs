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
 const initial={...seed(),origin,executive:{email:"executive@example.com",identity},executives:[{email:"limited@example.com",status:"Active",permissions:[]}],stores:[a,b],nextStore:3,nextProduct:1,nextOrder:1};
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
 users.set("limited",{email:"limited@example.com",emailVerified:true});const owner=await login("exec","owner");assert.equal(owner.code,200);const executive=owner.data.token;assert.equal((await api("/owner/access","GET",undefined,executive)).data.primary,true);
 const rows=async()=>{const x=await api("/owner/stores","GET",undefined,executive);assert.equal(x.code,200);return x.data;};
 const current=async()=> (await rows()).find(x=>x.id===1);
 const update=async(action,plan)=>api("/owner/stores/1","PUT",{action,...(plan?{plan}:{})},executive);
 const remove=async(body={action:"Delete",confirmationName:a.name,confirmationSlug:a.slug})=>api("/owner/stores/1","DELETE",body,executive);
 return {env,db,api,login,executive,rows,current,update,remove,a,b};
}
function report(id,detail){console.log("QA02_RESULT "+JSON.stringify({id,status:"Passed",scope:"isolated Worker/SQLite",detail}));}
async function team(){
 const x=await setup(),email="newmember@example.com";
 users.set("newmember",{email,emailVerified:true});authUid="newmember";
 const call=(p,m,b,t=x.executive)=>x.api("/owner/"+p,m,b,t);
 const add=(v=email,t)=>call("executives","POST",{email:v,firebaseIdToken:token("newmember")},t);
 const list=async()=> (await call("executive-directory","GET")).data;
 return {...x,add,list,email,call};
}
test("EXE-R011 T01 X01 X02 assign only requested permission and verify in second session",async()=>{
 const x=await team();const initial=await x.list();
 for(const email of ["","wrong","other@example.com"])assert.ok([400,403].includes((await x.add(email)).code));
 assert.deepEqual(await x.list(),initial);assert.equal((await x.add()).code,200);
 assert.equal((await x.call("executive-permissions","PUT",{email:x.email,permissions:["plans.manage"],confirm:true})).code,200);
 const session=(await x.login("newmember","owner")).data.token;
 const grants=(await x.call("access","GET",null,session)).data;
 assert.equal(grants.primary,false);assert.deepEqual(grants.permissions,["plans.manage"]);
 const fresh=(await x.login("exec","owner")).data.token;
 const list=(await x.call("executive-directory","GET",null,fresh)).data;assert.equal(list.length,initial.length+1);assert.deepEqual(list.find(r=>r.email===x.email).permissions,["plans.manage"]);
});
test("EXE-R011 C02 T02 restricted role and suspension",async()=>{
 const x=await team();await x.add();const t=(await x.login("newmember","owner")).data.token;
 for(const path of ["executive-directory","backups","regional-custom-domains","payment-methods"])assert.equal((await x.call(path,"GET",null,t)).code,403);
 assert.equal((await x.call("executive-directory","GET",null,(await x.login("a")).data.token)).code,401);
 assert.equal((await x.call("executive-status","PUT",{email:x.email,status:"Suspended",confirm:true})).code,200);
 assert.equal((await x.call("access","GET",null,t)).code,401);assert.equal((await x.login("newmember","owner")).code,401);
});
test("EXE-R011 X04 T03 concurrent duplicate membership and audit",async()=>{
 const x=await team(),t=(await x.login("exec","owner")).data.token;authUid="newmember";
 const out=await Promise.all([x.add(),x.add(x.email,t)]);console.log("DUPLICATE",out.map(o=>o.code));assert.equal((await x.list()).filter(r=>r.email===x.email).length,1);assert.equal(out.filter(o=>o.code===200).length,1);
 const audit=await x.call("audit","GET");console.log("AUDIT",audit.code,Object.keys(audit.data));assert.equal(audit.code,200);assert.ok(audit.data.rows.some(r=>r.action.includes("executives")&&r.outcome==="Rejected"));
});
test("EXE-R007 T04 regional domain list and cleanup confirmation",async()=>{
 const x=await setup();const path="/owner/regional-custom-domains";
 assert.equal((await x.api(path,"GET",null,x.executive)).code,200);assert.equal((await x.api(path,"PUT",{action:"RegionalCleanup",shopId:1,requestId:"missing",confirmCleanup:false},x.executive)).code,409);
});

import {paymentProviders,testPaymentProvider} from "./paymentFoundation.mjs";
test("EXE-R006 T01 T03 X01 X02 X04 synthetic configuration and checkout mode",async()=>{
 const state={stores:[]},env={PAYMENT_ENCRYPTION_SECRET:"x".repeat(32),PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev",FIREBASE_PROJECT_ID:"buildzy-dev"};
 const secretKey=crypto.randomUUID(),body={name:"Sandbox",action:"save",auth:"API Key",adapterId:"safepay",environment:"sandbox",requestedEnabled:true,credentials:{apiKey:"fixture",secretKey}};
 const put=b=>paymentProviders(state,null,"PUT",b,env);
 await assert.rejects(put({...body,credentials:{}}));assert.equal(state.paymentProviders,undefined);
 const list=await put(body);assert.ok(!JSON.stringify(list).includes(secretKey));const id=list[0].id;assert.equal(list[0].checkoutMode,"hosted");
 const r=await testPaymentProvider(state,null,{id},env,async url=>{assert.equal(new URL(url).hostname,"sandbox.api.getsafepay.com");return Response.json({data:"passport"});});assert.equal(r.authenticated,true);
 const updated=await put({...body,id,checkoutMode:"embedded"});assert.equal(updated[0].checkoutMode,"embedded");
 state.stores.push({subscriptionPayments:[{providerId:id,status:"pending"}]});await assert.rejects(put({...body,id}),e=>e.status===409);
 assert.equal((await paymentProviders(state,null,"GET",{},env))[0].checkoutMode,"embedded");
});
test("EXE-R010 T01 T02 T03 isolated provider and redaction",async()=>{
 const x=await setup(),secret=crypto.randomUUID(),call=()=>x.api("/owner/ai-provider","POST",{operation:"probe",confirm:true},x.executive);
 Object.assign(x.env,{AI_CENTER_ENABLED:"true",AI_CENTER_MODEL:"@cf/test/model",AI:{run:async()=>{throw Error(secret)}}});
 const bad=await call();assert.equal(bad.code,503);assert.ok(!JSON.stringify(bad.data).includes(secret));
 x.env.AI.run=async model=>({response:model==="@cf/test/model"?"OK":"NO"});
 const ok=await call();assert.equal(ok.code,200);assert.equal(ok.data.probe,"Passed");
});
test("EXE-R011 X03 missing and adjacent permission limits",async()=>{
 const x=await team();await x.add();const keys=["stores.lifecycle","plans.manage","support.manage","payments.manage","marketplace.review","ai.manage","activity.read","invalid"];
 for(const n of [0,1,6,7,8]){const q=await x.call("executive-permissions","PUT",{email:x.email,confirm:true,permissions:keys.slice(0,n)});assert.equal(q.code,n===8?400:200);}
 assert.equal((await x.list()).find(t=>t.email===x.email).permissions.length,7);
});
test("EXE-R003 merchant reply and history, stale rejection and tenant isolation",async()=>{
 const x=await setup(),id=crypto.randomUUID(),a=(await x.login("a")).data.token;
 const r=await x.api("/admin/platform-support","POST",{operation:"create",id,key:"a".repeat(64),messageId:crypto.randomUUID(),subject:"Help",text:"Test ticket",name:"Fixture",email:"alpha@example.com",category:"Delivery",trackingCode:"",orderId:""},a);
 assert.equal(r.code,200);
 const read=async n=>x.api("/owner/platform-support?storeId="+n+"&id="+id,"GET",null,x.executive);
 assert.equal((await read(2)).code,404);
 const t=(await read(1)).data.detail;
 const reply=()=>x.api("/owner/platform-support","POST",{storeId:1,operation:"reply",id,revision:t.revision,messageId:crypto.randomUUID(),text:"Synthetic reply"},x.executive);
 assert.equal((await reply()).code,200);assert.equal((await reply()).code,409);const after=(await read(1)).data.detail;
 assert.equal(after.messages.filter(m=>m.text==="Synthetic reply").length,1);assert.equal(after.status,"Waiting customer");
});
