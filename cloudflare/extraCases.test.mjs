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
import {customerSupport,platformSupportModel,platformMerchantIdentity,supportAdminAction} from "../checkout-service/supportDesk.mjs";
test("EXE-R003-T03 merchant close and reopen history",async()=>{
 const s={id:1,email:"user@example.test",name:"A"},m=platformSupportModel(s),u=platformMerchantIdentity(s),id=crypto.randomUUID();
 await customerSupport(m,{operation:"create",id,key:"a".repeat(64),messageId:crypto.randomUUID(),name:"Buyer",email:"user@example.test",subject:"Delivery",category:"Delivery",text:"Please help",orderId:"",trackingCode:""},u);
 const row=m.supportTickets[0];
 for(const status of ["Resolved","Closed","Waiting staff"]){
 supportAdminAction(m,{operation:"status",id,revision:row.revision,status});
 const list=await customerSupport(m,{operation:"list"},u);assert.equal(list[0].status,status);}
});
test("EXE-R007-T02 confirm pending domain license only once",async()=>{
 const x=await setup({domainAddon:{license:{status:"Pending",requestId:"req-123",method:"bank",fee:500,reference:"sample"}}}),url="/owner/custom-domains";
 const put=confirmPayment=>x.api(url,"PUT",{action:"Approve",requestId:"req-123",shopId:1,confirmPayment},x.executive);
 assert.equal((await put(false)).code,400);assert.equal((await put(true)).code,200);assert.equal((await put(true)).code,409);
 const {stores}=(await x.api(url,"GET",undefined,x.executive)).data;
 assert.equal(stores[0].license.status,"Approved");assert.equal(stores.length,1);
});
test("EXE-R008-T04 price and tenant-specific license",async()=>{
 const ref=await setup(),url="/owner/templates",id=(await ref.api(url,"GET",undefined,ref.executive)).data.catalog[0].id;
 const x=await setup({templateLicenses:{[id]:{status:"Pending",requestId:"req-1",fee:500}}});
 const put=b=>x.api(url,"PUT",{id,...b},x.executive);
 assert.equal((await put({action:"Price",fee:500})).code,200);
 assert.equal((await put({action:"Approve",shopId:2,requestId:"req-1"})).code,409);
 assert.equal((await put({action:"Approve",shopId:1,requestId:"req-1"})).code,200);
 for(const uid of ["a","b"]){
 const r=await x.api("/admin/templates","GET",undefined,(await x.login(uid)).data.token);assert.equal(r.code,200);
 const item=Object.values(r.data).find(v=>Array.isArray(v)&&v.some(t=>t.id===id)).find(t=>t.id===id);
 assert.equal(item.status==="Approved",uid==="a");}
});
test("EXE-R008-X03 catalog additions at limit",async()=>{
 const x=await setup(),url="/owner/templates",id=(await x.api(url,"GET",undefined,x.executive)).data.catalog[0].id;
 for(let i=1;i<=101;i++){const r=await x.api(url,"PUT",{action:"Duplicate",id},x.executive);assert.equal(r.code,i<=100?200:400,"copy "+i);}
});
test("EXE-R012 T02 X02 X03 history at 0, 1, 49, 50 and 51",async()=>{
 const x=await setup(),get=q=>x.api("/owner/activity-history?role=staff"+q,"GET",undefined,x.executive);
 await get("");x.db.db.exec("DELETE FROM user_activity_history WHERE role='staff'");
 for(let i=0;i<=51;i++){
 if(i)x.db.db.prepare("INSERT INTO user_activity_history(role,store_id,actor,event,occurred_at) VALUES('staff',1,?,'Login',?)").run("fixture"+i,Date.now());
 if(![0,1,49,50,51].includes(i))continue;
 const r=await get("");assert.equal(r.code,200);assert.equal(r.data.rows.length,Math.min(i,50));assert.ok(r.data.rows.every(t=>t.role==="staff"));
 if(i<51)assert.equal(r.data.next,null);else{const more=await get("&before="+r.data.next);assert.equal(more.data.rows.length,1);assert.equal(new Set([...r.data.rows,...more.data.rows].map(t=>t.id)).size,51);}
 }
 assert.equal((await get("&before=0")).code,400);
});
test("EXE-R005 promo boundary and all four tiers",async()=>{
 const x=await setup();
 for(const name of ["Launch","Momentum","Scale","Apex"]){
 for(const [fee,ok] of [[0,false],[14999.99,true],[15000,false]]){
 const r=await x.api("/owner/plans","PUT",{action:"Edit",name,fee:15000,promotion:{enabled:true,fee,label:"Offer"}},x.executive);
 console.log("PROMO",name,fee,r.code);assert.equal(r.code<300,ok);
 }
 }
});
test("EXE-R013 X02 X03 client ID limits and stale settings",async()=>{
 const x=await setup();for(const n of [1,219,220,221]){const clientId="a".repeat(n)+".apps.googleusercontent.com";const r=await x.api("/owner/google","PUT",{clientId},x.executive);assert.equal(r.code,n<=220?200:400);}
});
test("EXE-R003 X03 merchant open ticket quota",async()=>{
 const s={id:1,email:"user@example.test",name:"A"},m=platformSupportModel(s),u=platformMerchantIdentity(s);
 for(let i=1;i<=11;i++){const create=()=>customerSupport(m,{operation:"create",id:crypto.randomUUID(),key:"a".repeat(64),messageId:crypto.randomUUID(),name:"Buyer",email:"user@example.test",subject:"Delivery",category:"Delivery",text:"Please help",orderId:"",trackingCode:""},u);
 if(i===11)await assert.rejects(create,/Too many open tickets/);else await create();}
 assert.equal(m.supportTickets.length,10);
});
test("EXE-R004 X03 invalid review status cannot change pending request",async()=>{
 const {merchantChannelRequests,executiveChannelRequests}=await import("./channelRequests.mjs");const s={id:1,name:"A"},state={stores:[s]};
 const row=merchantChannelRequests(s,"PUT",{action:"add",name:"Market",website:"https://example.com",mode:"request",capabilities:["inventory"]}).rows[0];
 assert.throws(()=>executiveChannelRequests(state,"PUT",{storeId:1,id:row.id,status:"Unknown"}));assert.equal(merchantChannelRequests(s,"GET").rows[0].status,"Requested");
});
