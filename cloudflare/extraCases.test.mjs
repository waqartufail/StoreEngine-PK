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
 return {db,api,login,executive,rows,current,update,remove,a,b};
}
function report(id,detail){console.log("QA02_RESULT "+JSON.stringify({id,status:"Passed",scope:"isolated Worker/SQLite",detail}));}

import {marketplaceExecutive,marketplaceMerchant} from "./appMarketplace.mjs";
import {renewalConfig,renewalOptions} from "./subscriptionRenewal.mjs";
import {merchantChannelRequests} from "./channelRequests.mjs";
test("EXE-R006 T05 isolated DEV sandbox rejects unsupported tiers without charging",async()=>{
 const {reserveRenewal,renewalView}=await import("./subscriptionRenewal.mjs");
 const env={PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev",FIREBASE_PROJECT_ID:"buildzy-dev",PAYMENT_ENCRYPTION_SECRET:"x".repeat(32)};
 const state=seed(),cfg=renewalConfig(state,env);console.log("SANDBOX",cfg.available,cfg.plans.length);
 for(const plan of ["Launch","Momentum","Scale","Apex"]){
 const store={plan,tierOnboarding:true,status:"Active",businessCountry:"PK"};
 assert.equal(renewalView(store,state,env).automaticChargeAvailable,false);
 assert.throws(()=>reserveRenewal(state,store,{plan,confirm:true},env),/tier-specific mandate/);assert.ok(!store.subscriptionRenewal);
 }
});
test("EXE-R002 T02 T03 country payment and marketplace switches",async()=>{
 const x=await setup();const url="/owner/global-markets",get=async t=>(await x.api(url,"GET",null,t)).data.find(m=>m.country==="PK");
 const pk=await get(x.executive);assert.ok(pk.marketplaces.length>0);
 const t=(await x.login("exec","owner")).data.token;
 for(const r of [{...pk,marketplaces:[],paymentGateways:[]},pk]){
 const res=await x.api(url,"PUT",r,x.executive);assert.equal(res.code,200);
 const fresh=await get(t);assert.deepEqual(fresh.marketplaces,r.marketplaces);assert.deepEqual(fresh.paymentGateways,r.paymentGateways);assert.equal((await x.current()).status,"Active");}
});
test("EXE-R004 T01 X01 X02 X03 two tenants and decisions",async()=>{
 const x=await setup({plan:"Apex"});const t=(await x.login("a")).data.token;
 const u="/owner/channel-requests",q=await x.api("/admin/channel-requests","PUT",{action:"add",name:"Fixture",website:"https://example.com",mode:"request",capabilities:["inventory"]},t);
 assert.equal(q.code,200,q.data?.message);
 const id=q.data.rows[0].id,put=(status,storeId)=>x.api(u,"PUT",{id,status,storeId},x.executive);
 assert.equal((await put("Planned",2)).code,409);assert.equal((await put("Bad",1)).code,409);
 for(const status of ["Under review","Planned","Declined"]){
 assert.equal((await put(status,1)).code,200);
 const merchant=await x.api("/admin/channel-requests","GET",null,t);assert.equal(merchant.data.rows[0].status,status);
 const second=await x.login("exec","owner");assert.equal((await x.api(u,"GET",null,second.data.token)).data.rows[0].status,status);
 }
});
test("EXE-R004 X03 29,30,31 channel requests",()=>{
 const shop={};for(let i=1;i<=31;i++){const add=()=>merchantChannelRequests(shop,"PUT",{action:"add",name:"Partner "+i,website:"https://example.com",mode:"request",capabilities:["inventory"]});if(i===31)assert.throws(add,/limit/);else assert.equal(add().rows.length,i);}
});
test("EXE-R009 T01 T02 X01 X02 X04 approval rejection and obsolete version",async()=>{
 const x=await setup(),db=x.db;const exec=async b=>marketplaceExecutive(db,"POST",{...b,confirm:true});
 const read=()=>marketplaceExecutive(db,"GET");const merchant={id:2};
 for(const [name,status] of [["ERP","Published"],["Mail","Rejected"]]){
 const sub=await marketplaceMerchant(db,merchant,"POST",{confirm:true,operation:"submit",name,description:"Orders",category:"Orders",version:"1",redirectUri:"https://erp.example.com/callback",scopes:["products.read"],price:500});
 const b={operation:"listing",listingId:sub.id,revision:1,status,reason:"Reviewed"};
 await assert.rejects(()=>exec({...b,listingId:"invalid"}));await exec(b);await assert.rejects(()=>exec(b));
 const entries=(await read()).listings;assert.equal(entries.find(l=>l.id===sub.id).status,status);
 }
});
