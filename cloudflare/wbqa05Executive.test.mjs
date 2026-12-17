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
 if(!String(url).includes("identitytoolkit.googleapis.com"))throw Error("External network disabled in QA-05 fixture");
 const u=users.get(authUid);return u?Response.json({users:[{localId:authUid,...u}]}):Response.json({error:{message:"INVALID_ID_TOKEN"}},{status:401});
};
function token(uid){const b=x=>Buffer.from(JSON.stringify(x)).toString("base64url");return [b({alg:"RS256"}),b({aud:"storeengine-test",iss:"https://securetoken.google.com/storeengine-test",exp:Math.floor(Date.now()/1000)+3000,sub:uid,firebase:{sign_in_provider:"password"}}),"test-signature".repeat(12)].join(".");}
const expiry="2099-01-01T00:00:00.000Z";
const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};
const fixture=(id,name,email,slug,overrides={})=>Object.assign(store(id,name,name+" Admin",email,identity,slug),{status:"Active",plan:"Launch",expiresAt:expiry,tierOnboarding:true,tierTrialUsed:true,planSelectionRequired:false},overrides);
async function setup(overrides={},partitioned=false){
 const db=new TestD1();db.db.exec(schema);
 const env={DB:db,PAGES_ORIGIN:origin,BOOTSTRAP_TOKEN:"test-secret",FIREBASE_PROJECT_ID:"storeengine-test",FIREBASE_API_KEY:"public-test-key"};
 const a=fixture(1,"QA05 Alpha","alpha@example.com","qa05-alpha",overrides),b=fixture(2,"QA05 Beta","beta@example.com","qa05-beta");
 const initial={...seed(),origin,executive:{email:"executive@example.com",identity},executives:[{email:"limited@example.com",status:"Active",permissions:[]}],stores:[a,b],nextStore:3,nextProduct:1,nextOrder:1};
 const boot=await worker.fetch(new Request("https://storeengine-api.test/internal/bootstrap",{method:"POST",headers:{Authorization:"Bearer test-secret","Content-Type":"application/json"},body:JSON.stringify(initial)}),env);assert.equal(boot.status,200);
 if(partitioned){
  const gen="qa05-large-partition";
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







const ok=r=>{assert.ok([200,204].includes(r.code),r.code+' '+r.data?.message);return r.data};
async function ctx(opts={}){const x=await setup(opts),t=ok(await x.login("exec","owner")).token,a=ok(await x.login("a")).token,b=ok(await x.login("b")).token;
const call=(key,body,token=x.executive,method=body?"PUT":"GET")=>x.api("/owner/"+key,method,body,token),adm=(key,body,token=a)=>x.api("/admin/"+key,body?"POST":"GET",body,token);
return {...x,a,b,t,call,adm}}
test("R003 assign eligible Executive with private history and stale role guards",async()=>{
 const x=await ctx(),id=crypto.randomUUID(),path='platform-support',key="a".repeat(64);
 ok(await x.adm(path,{operation:"create",id,key,messageId:crypto.randomUUID(),subject:"Request",text:"Question",name:"User",email:"alpha@example.com",category:"Delivery"}));
 const view=async()=>ok(await x.call(path+"?storeId=1&id="+id,null,x.t));
 const state=await view();assert.equal(state.canAssign,true);assert.equal(state.agents.length,1);
 const assign=(assignee,t=x.executive)=>x.call(path,{operation:"assign",storeId:1,id,revision:state.detail.revision,assignee},t,"POST");
 assert.equal((await assign("limited@example.com")).code,400);ok(await assign(state.agents[0].id));assert.equal((await assign(null)).code,409);
 const after=await view();assert.equal(after.detail.assignee,state.agents[0].id);assert.ok(after.detail.history.some(h=>h.action==="assign"));
 const user=ok(await x.adm(path,{operation:"read",id,key}));assert.ok(!JSON.stringify(user).includes("executive@example.com"));assert.ok(!user.history.some(h=>h.action==="assign"));
});
for(const path of ["global-markets","custom-domains","templates","google","profile"])test("stale writes "+path,async()=>{
 const x=await ctx(),get=async()=>ok(await x.call(path,null,x.t)),before=await get(),pk=path==="global-markets"&&before.find(m=>m.country==="PK");
 const body=n=>path==="profile"?{name:"QA"+n,expectedName:before.name}:path==="google"?{clientId:"app"+n+".apps.googleusercontent.com",expectedClientId:before.clientId}:path==="custom-domains"?{action:"Price",fee:1234+n,expectedFee:before.fee??null}:path==="templates"?{action:"Price",id:before.catalog[0].id,fee:120+n,expectedFee:before.fees[before.catalog[0].id]??null}:{...pk,notes:"changed "+n,expectedMarket:pk};
 ok(await x.call(path,body(1)));const changed=await get();const stale=await x.call(path,body(2),x.t);assert.equal(stale.code,409);assert.deepEqual(await get(),changed)
});
test("R013 reject invalid config and disable client via specific owner, delegate denied",async()=>{
 const x=await ctx(),other=ok(await x.login("limited","owner")).token;
 const put=(clientId,t=x.executive)=>x.call('google',{clientId},t);
 for(let id of [false,null,{},"bad id","https://example.com","a".repeat(221)+".apps.googleusercontent.com"])assert.equal((await put(id)).code,400);
 const active="fixture.apps.googleusercontent.com";ok(await put(active));
 const denied=await put("",other);assert.equal(denied.code,403);
 assert.equal(ok(await x.call("google",null,x.t)).clientId,active);ok(await put(""));assert.equal(ok(await x.api("/auth/owner/google")).clientId,"")
});
