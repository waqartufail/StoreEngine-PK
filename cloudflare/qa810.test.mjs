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
 if(!String(url).includes("identitytoolkit.googleapis.com"))throw Error("External network disabled in QA-08/09/10 fixture");
 const u=users.get(authUid);return u?Response.json({users:[{localId:authUid,...u}]}):Response.json({error:{message:"INVALID_ID_TOKEN"}},{status:401});
};
function token(uid){const b=x=>Buffer.from(JSON.stringify(x)).toString("base64url");return [b({alg:"RS256"}),b({aud:"storeengine-test",iss:"https://securetoken.google.com/storeengine-test",exp:Math.floor(Date.now()/1000)+3000,sub:uid,firebase:{sign_in_provider:"password"}}),"test-signature".repeat(12)].join(".");}
const expiry="2099-01-01T00:00:00.000Z";
const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};
const fixture=(id,name,email,slug,overrides={})=>Object.assign(store(id,name,name+" Admin",email,identity,slug),{status:"Active",plan:"Launch",expiresAt:expiry,tierOnboarding:true,tierTrialUsed:true,planSelectionRequired:false},overrides);
async function setup(overrides={},partitioned=false){
 const db=new TestD1();db.db.exec(schema);
 const env={DB:db,PAGES_ORIGIN:origin,BOOTSTRAP_TOKEN:"test-secret",FIREBASE_PROJECT_ID:"storeengine-test",FIREBASE_API_KEY:"public-test-key"};
 const a=fixture(1,"QA810 Alpha","alpha@example.com","qa810-alpha",overrides),b=fixture(2,"QA810 Beta","beta@example.com","qa810-beta");
 const initial={...seed(),origin,executive:{email:"executive@example.com",identity},executives:[{email:"limited@example.com",status:"Active",permissions:[]}],stores:[a,b],nextStore:3,nextProduct:1,nextOrder:1};
 const boot=await worker.fetch(new Request("https://storeengine-api.test/internal/bootstrap",{method:"POST",headers:{Authorization:"Bearer test-secret","Content-Type":"application/json"},body:JSON.stringify(initial)}),env);assert.equal(boot.status,200);
 if(partitioned){
  const gen="qa810-large-partition";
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

const ok=r=>{assert.ok([200,204].includes(r.code),JSON.stringify([r.code,r.data?.message]));return r.data};
const base={name:"Tea",price:500,category:"General",stock:1,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"https://example.com/tea.png"};
async function context(plan="Apex"){
 const x=await setup({plan}),a=ok(await x.login("a")).token,b=ok(await x.login("b")).token,c=ok(await x.login("a")).token;
 const call=(p,m="GET",body,t=a)=>x.api("/admin/"+p,m,body,t);
 const create=(v={})=>call("products","POST",{...base,...v});
 const list=async(t=c)=>ok(await call("products","GET",undefined,t));
 const live=async()=>ok(await x.api("/stores/qa810-alpha"));
 return {...x,a,b,c,call,create,list,live};
}
const order=id=>({customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:id,quantity:1}]});

const bad=r=>assert.ok([400,401,403,404,409].includes(r.code),String(r.code));
test("R028 verified customer and guest separation",async()=>{
 const x=await context(),p=ok(await x.create());
 const call=async(uid,path,b={})=>{authUid=uid;try{return await x.api("/stores/qa810-alpha/customer/"+path,"POST",{...b,firebaseIdToken:token(uid)})}finally{authUid=null}};
 for(let uid of ["a","b"])ok(await call(uid,"account"));
 const wish=(operation,uid="a",id=p.id)=>call(uid,"wishlist",{operation,id});bad(await wish("add","a",9999));
 for(let op of ["add","add","list"])assert.deepEqual(ok(await wish(op)).ids,[p.id]);assert.deepEqual(ok(await wish("list","b")).ids,[]);assert.deepEqual(ok(await wish("remove")).ids,[])
});
test("R023 fee, retirement, paid license after downgrade",async()=>{
 const x=await context(),gallery=async t=>ok(await x.call("templates","GET",undefined,t)).rows;
 const list=await gallery(),silver=list.filter(r=>r.collection==="professional"),gold=list.filter(r=>r.collection==="luxury"||!["professional","essential"].includes(r.collection));assert.equal(silver.length,50);assert.ok(silver.every(r=>r.canApply));assert.equal(gold.length,75);
 const id="bz-coffee-signature",owner=(v,m="PUT")=>x.api("/owner/templates",m,v,x.executive);
 const apply=async(id,t)=>x.call("templates","PUT",{action:"Apply",id,version:ok(await x.call("settings","GET",undefined,t)).version},t);
 ok(await owner({id,action:"Price",fee:0}));bad(await apply(id));ok(await owner({id,action:"Price",fee:1000}));bad(await apply(id));
 ok(await x.call("templates","PUT",{action:"Request",id,fee:1000}));const req=ok(await owner(undefined,"GET")).requests.find(r=>r.id===id);ok(await owner({action:"Approve",shopId:1,id,requestId:req.requestId}));ok(await apply(id));
 ok(await x.update("Set plan","Launch"));const token=ok(await x.login("a")).token;assert.ok((await gallery(token)).find(r=>r.id===id).canApply);ok(await apply(id,token));
 bad(await apply(id,x.b));let other=silver[0].id;ok(await owner({id:other,action:"Visibility",published:false}));bad(await apply(other,token));bad(await apply("unknown",token));
});
test("R012 fraud evidence, decision audit and conflicts",async()=>{
 const x=await context(),p=ok(await x.create()),o=order(p.id),policy=ok(await x.call("fraud")).policy;
 ok(await x.call("fraud","PUT",{...policy,enabled:true,mode:"hold",blockPhones:[o.phone],denyBlocked:false}));
 const placed=ok(await x.api("/stores/qa810-alpha/orders","POST",o)),path="orders/"+placed.id,get=async()=>ok(await x.call(path,"GET",undefined,x.c)).fraudRisk;
 const risk=await get();assert.equal(risk.status,"Held");assert.equal(placed.fraudRisk,undefined);
 const decision={action:"Approve",reason:"T".repeat(500),confirm:true,orderId:placed.id,revision:risk.revision},send=(v,t)=>x.call("fraud","POST",{...decision,...v},t);
 for(let v of [{reason:""},{reason:"T".repeat(501)},{action:"Unsupported"},{orderId:-1}])bad(await send(v));
 bad(await send({},x.b));ok(await send({},x.c));bad(await send({action:"Reject"}));const after=await get();assert.equal(after.status,"Approved");assert.equal(after.history.at(-1).reason,decision.reason)
});
test("R015 status, conflict, privacy, guest readback and limits",async()=>{
 const x=await context(),get=async()=>ok(await x.call("support"));ok(await x.call("support","PUT",{...(await get()).policy,enabled:true}));
 const id=crypto.randomUUID(),key="a".repeat(64),pub=b=>x.api("/stores/qa810-alpha/support","POST",{id,key,...b}),create=text=>pub({operation:"create",name:"Buyer",email:"buyer@example.com",category:"Delivery",subject:"Sample",text,messageId:crypto.randomUUID()});
 for(let s of ["","x".repeat(2001)])bad(await create(s));ok(await create("x".repeat(2000)));
 const put=(revision,operation,v,t)=>x.call("support","POST",{id,revision,operation,messageId:crypto.randomUUID(),...v},t);
 bad(await put(1,"reply",{text:"No"},x.b));bad(await put(1,"status",{status:"invalid"}));ok(await put(1,"note",{text:"Internal"}));bad(await put(1,"reply",{text:"stale"}));ok(await put(2,"reply",{text:"Public"},x.c));ok(await put(3,"status",{status:"Resolved"}));
 const data=ok(await pub({operation:"read"}));assert.equal(data.status,"Resolved");assert.equal(data.messages.length,2);assert.ok(!JSON.stringify(data).includes("Internal"));assert.equal(data.messages.at(-1).text,"Public")
});
test("R016 wholesale access, limits, stale policy",async()=>{
 const x=await context(),p=ok(await x.create({stock:12})),get=async t=>ok(await x.call("wholesale","GET",undefined,t)).settings,initial=await get();
 const group=()=>({id:crypto.randomUUID(),name:crypto.randomUUID(),enabled:true,minimumOrder:100,products:[{productId:p.id,minimum:2,pack:2,tiers:[{quantity:2,price:125}]}]});
 const write=(v,t)=>x.call("wholesale","PUT",{...initial,enabled:true,confirm:true,quoteHours:24,groups:[group()],...v},t);
 for(let v of [{groups:Array.from({length:21},group)},{quoteHours:0},{quoteHours:721}])bad(await write(v));
 ok(await write({groups:Array.from({length:20},group)},x.c));bad(await write({}));assert.equal((await get()).groups.length,20);assert.equal((await get(x.b)).groups.length,0)
});
test("R032 time and job limits",async()=>{
 const x=await context(),t=Date.now(),post=b=>x.call("design-schedule","POST",b);
 for(let i=1;i<=21;i++){const r=await post({kind:"banner",url:"https://example.com/a.png",due:new Date(t+120000+i*1000).toISOString()});if(i<=20)ok(r);else bad(r)}
 assert.equal(ok(await x.call("design-schedule")).items.length,20)
});
