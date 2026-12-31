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
  prepare(sql) { globalThis.statements=(globalThis.statements||0)+1;return new Statement(this.db, sql); }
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

const origin="https://storeenginepk.pages.dev",schema=await readFile(new URL("./schema.sql",import.meta.url),"utf8");
const identity=await hash("fixture-password-12345");
const realFetch=globalThis.fetch;
let authUid=null;
const users=new Map([["exec",{email:"executive@example.com",emailVerified:true}],["a",{email:"alpha@example.com",emailVerified:true}],["b",{email:"beta@example.com",emailVerified:true}]]);
globalThis.fetch=async (url,opt)=>{
 if(!String(url).includes("identitytoolkit.googleapis.com"))throw Error("External network disabled in QA-02 fixture");
 const authUid=JSON.parse(Buffer.from(JSON.parse(opt.body).idToken.split(".")[1],"base64url")).sub;const u=users.get(authUid);return u?Response.json({users:[{localId:authUid,...u}]}):Response.json({error:{message:"INVALID_ID_TOKEN"}},{status:401});
};
function token(uid){const b=x=>Buffer.from(JSON.stringify(x)).toString("base64url");return [b({alg:"RS256"}),b({aud:"storeengine-cb895",iss:"https://securetoken.google.com/storeengine-cb895",exp:Math.floor(Date.now()/1000)+3000,sub:uid,firebase:{sign_in_provider:"password"}}),"test-signature".repeat(12)].join(".");}
const expiry="2099-01-01T00:00:00.000Z";
const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};
const fixture=(id,name,email,slug,overrides={})=>Object.assign(store(id,name,name+" Admin",email,identity,overrides.slug||slug),{status:"Active",plan:"Launch",expiresAt:expiry,tierOnboarding:true,tierTrialUsed:true,planSelectionRequired:false},overrides);
async function setup(overrides={},partitioned=false){
 const db=new TestD1();db.db.exec(schema);
 const env={PAYMENT_ENCRYPTION_SECRET:crypto.randomUUID(),DB:db,PAGES_ORIGIN:origin,BOOTSTRAP_TOKEN:"test-secret",FIREBASE_PROJECT_ID:"storeengine-cb895",FIREBASE_API_KEY:"public-test-key"};
 const a=fixture(1,"QA02 Alpha","alpha@example.com","qa02-alpha",overrides),b=fixture(2,"QA02 Beta","beta@example.com","qa02-beta",{plan:"Momentum"});
 const initial={...seed(),globalMarkets:[{country:"PK",paymentGateways:["safepay","stripe","paypal","adyen","jazzcash","easypaisa","razorpay","paytabs","payu","cashfree","telr","hyperpay","moyasar","custom"]}],origin,executive:{email:"executive@example.com",identity},executives:[{email:"limited@example.com",status:"Active",permissions:[]}],stores:[a,b],nextStore:3,nextProduct:5001,nextOrder:5001};
 for(let i=3;i<=6;i++){let shop=fixture(i,"QA tenant "+i,"tenant"+i+"@example.com","qa-tenant-"+i,{plan:'Apex',products:structuredClone(a.products),orders:[],storefrontPublished:true});shop.products[0].name='Tenant '+i;initial.stores.push(shop)}
 b.plan="Apex";b.products=structuredClone(a.products);b.orders=[];b.storefrontPublished=true;initial.nextStore=7;globalThis.tenants=initial.stores
 const boot=await worker.fetch(new Request("https://storeengine-api.test/internal/bootstrap",{method:"POST",headers:{Authorization:"Bearer test-secret","Content-Type":"application/json"},body:JSON.stringify(initial)}),env);assert.equal(boot.status,200);
 if(partitioned){
  const gen="qa02-large-partition";
  const more=Array.from({length:globalThis.merchants-2},(_,i)=>fixture(i+3,"QA tenant "+(i+3),"tenant"+(i+3)+"@example.com","qa-tenant-"+(i+3),{products:[{id:i+1,name:"Fixture product "+i,stock:2,price:10,salePrice:10}],orders:[]}));
  for(const x of more){users.set("m"+x.id,{email:x.email,emailVerified:true});x.plan="Apex";x.products=structuredClone(a.products);x.products[0].name="Tenant "+x.id;x.orders=[];x.storefrontPublished=true} b.plan="Apex";b.products=structuredClone(a.products);b.products[0].name="Tenant 2";b.orders=[];b.storefrontPublished=true;const source={...initial,stores:[a,b,...more],nextStore:globalThis.merchants+1,nextProduct:101};
  globalThis.tenants=source.stores;for(const sql of partitionSchema)await db.prepare(sql).run();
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
  const response=await worker.fetch(new Request("https://buildzy-lab.workers.dev/api"+path,{method,headers,body:body?JSON.stringify(body):undefined}),env);
  return {code:response.status,data:response.status===204?null:await response.json()};
 };
 users.set("member",{email:"member@example.com",emailVerified:true});const login=async(uid,role="admin",inviteCode="")=>{authUid=uid;try{return await api("/auth/"+role+"/login","POST",{firebaseIdToken:token(uid),inviteCode});}finally{authUid=null;}};
 users.set("limited",{email:"limited@example.com",emailVerified:true});const owner=await login("exec","owner");assert.equal(owner.code,200);const executive=owner.data.token;assert.equal((await api("/owner/access","GET",undefined,executive)).data.primary,true);
 const rows=async()=>{const x=await api("/owner/stores","GET",undefined,executive);assert.equal(x.code,200);return x.data;};
 const current=async()=> (await rows()).find(x=>x.id===1);
 const update=async(action,plan)=>api("/owner/stores/1","PUT",{action,...(plan?{plan}:{})},executive);
 const remove=async(body={action:"Delete",confirmationName:a.name,confirmationSlug:a.slug})=>api("/owner/stores/1","DELETE",body,executive);
 const buyer=async(path,body={},uid="buyer")=>{users.set(uid,{email:uid+"@example.com",emailVerified:true});authUid=uid;try{return await api(path,"POST",{...body,firebaseIdToken:token(uid)})}finally{authUid=null}};
 return {initial,buyer,env,db,api,login,executive,rows,current,update,remove,a,b};
}
function report(id,detail){console.log("QA02_RESULT "+JSON.stringify({id,status:"Passed",scope:"isolated Worker/SQLite",detail}));}

export {setup};