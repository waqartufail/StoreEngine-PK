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

const denied=r=>assert.ok([400,401,403,404,409,422].includes(r.code),String(r.code));
const buy=async(x,id)=>ok(await x.api("/stores/qa810-alpha/orders","POST",order(id)));
for(const path of ["products","warehouses","orders","draft-orders","fraud","pos","customers","support","wholesale","settings","design-recovery","templates","design-schedule"])test("C02 "+path,async()=>{
 const x=await context();ok(await x.call(path));const other=await x.call(path,"GET",undefined,x.b);if(["design-schedule","design-recovery"].includes(path))assert.equal(other.code,403);else ok(other);
 for(const t of [x.executive,"expired"])assert.ok([401,403].includes((await x.call(path,"GET",undefined,t)).code));
 const a=ok(await x.call("settings")),b=ok(await x.call("settings","GET",undefined,x.b));assert.notEqual(a.brand.slug,b.brand.slug);
});
test("R007 product story and disclosures, version, media and access",async()=>{
 const x=await context(),p=ok(await x.create()),path="products/"+p.id;
 const put=(v,t)=>x.call(path,"PUT",{...p,...v},t);
 denied(await put({version:null}));denied(await put({stock:-1}));denied(await put({},x.b));
 const body={details:"**Tea story**\n- Spring",disclosures:"Return unopened within 7 days",description:"Green tea"};
 ok(await put(body,x.c));denied(await put({details:"Old"}));const row=(await x.live()).products[0];for(let k in body)assert.equal(row[k],body[k]);assert.deepEqual(await x.list(x.b),[])
});
test("R008 limits and stock history",async()=>{
 const x=await context(),p=ok(await x.create({stock:11})),read=async()=>ok(await x.call("warehouses","GET",undefined,x.c)),write=b=>x.call("warehouses","PUT",b);
 for(let n of [0,81])denied(await write({action:"create",name:"a".repeat(n)}));
 for(let n of [79,80])ok(await write({action:"create",name:"a".repeat(n)}));
 let to=(await read()).locations.at(-1).id;
 for(let n of [0,1,10,11,-1,0.5]){let row=(await x.list())[0];const r=await write({action:"transfer",version:row.version,quantity:n,productId:p.id,from:"main",to});if([1,10].includes(n))ok(r);else denied(r)}
 const row=(await read()).products[0].rows[0];assert.equal(row.allocations[to],11);assert.equal(row.stock,11);assert.ok((await x.list())[0].inventoryHistory.length>=2)
});
test("R011 drafts invalid duplicate two editors",async()=>{
 const x=await context(),p=ok(await x.create()),b=order(p.id),post=v=>x.call("draft-orders","POST",v);
 for(const quantity of [0,-1,1.5])denied(await post({...b,items:[{productId:p.id,quantity}]}));
 const d=ok(await post(b));assert.equal(ok(await post(b)).id,d.id);
 const path="draft-orders/"+d.id,edit={...b,version:d.version,customerName:"New Buyer"};
 denied(await x.call(path,"PUT",edit,x.b));ok(await x.call(path,"PUT",edit,x.c));denied(await x.call(path,"PUT",edit));
 assert.equal(ok(await x.call("draft-orders"))[0].input.customerName,edit.customerName);assert.equal((await x.list())[0].stock,1)
});
test("R014 tags, linked orders, scope and stale writes",async()=>{
 const x=await context(),p=ok(await x.create({stock:2})),get=async t=>ok(await x.call("customers","GET",undefined,t));assert.equal((await get()).length,0);
 await buy(x,p.id);await buy(x,p.id);const customer=(await get(x.c))[0];assert.equal(customer.orderCount,2);assert.equal(customer.nonCancelledOrderValue,1400);
 const put=(tags,t,expectedTags=[])=>x.call("customers/tags","PUT",{id:customer.id,tags,expectedTags},t);
 denied(await put(["other"],x.b));denied(await put(["a".repeat(41)]));denied(await put(Array(13).fill("tag")));
 const tags=Array.from({length:12},(_,i)=>"T"+i);ok(await put(tags,x.c));assert.deepEqual((await get())[0].tags,tags);
 assert.equal((await put(["stale"])).code,409);ok(await put(["VIP"],x.c,tags));assert.deepEqual((await get())[0].tags,["VIP"])
});
for(const amount of [0,0.01,700,700.01])test("E2E011 delivery, return and refund "+amount,async()=>{
 const x=await context(),p=ok(await x.create()),o=await buy(x,p.id),path="orders/"+o.id;
 const post=(k,b,m="PATCH")=>x.call(path+"/"+k,m,b),get=async()=>ok(await x.call(path,"GET",undefined,x.c));
 denied(await x.call(path,"GET",undefined,x.b));denied(await post("status",{status:"Unsupported"}));
 for(const status of ["Confirmed","Processing","Shipped","Delivered"]){if(status==="Shipped")ok(await post("tracking",{tracking:"TEST-01"}));ok(await post("status",{status}));assert.equal((await get()).status,status)}
 assert.equal((await get()).tracking,"TEST-01");
 const b={requestId:crypto.randomUUID(),line:0,quantity:1,reason:"Damaged packaging"};ok(await post("returns",b,"POST"));denied(await post("returns",{...b,requestId:crypto.randomUUID()},"POST"));
 for(let status of ["Approved","Received","Received"])ok(await post("returns",{returnId:b.requestId,status,restock:true}));
 assert.equal((await x.list())[0].stock,1);denied(await post("status",{status:"Cancelled"}));
 const refund={requestId:crypto.randomUUID(),amount,confirmed:true,reason:"Return",reference:"synthetic"};
 const r=await post("refunds",refund,"POST");if(amount<=0||amount>700){denied(r);assert.equal((await get()).refunds?.length||0,0)}else{ok(r);ok(await post("refunds",refund,"POST"));const row=await get();assert.equal(row.refunds.length,1);assert.equal(row.refunds[0].amount,amount)}
});
test("R032 schedule bounds, isolation, cancel and due",async()=>{
 const x=await context(),post=(b,t)=>x.call("design-schedule","POST",b,t),read=async()=>ok(await x.call("design-schedule","GET",undefined,x.c)).items;
 const orig=Date.now,now=Date.now();Date.now=()=>now;
 try{
 const job={kind:"banner",url:"https://example.com/new.png",due:new Date(now+60000).toISOString()};
 for(const ms of [59999,366*86400000+1])denied(await post({...job,due:new Date(now+ms).toISOString()}));denied(await post({...job,url:"invalid"}));
 const id=ok(await post(job)).id;assert.equal((await read())[0].due,now+60000);await post({action:"cancel",id},x.b);assert.equal((await read())[0].status,"Pending");ok(await post({action:"cancel",id}));assert.equal((await read())[0].status,"Cancelled");
 const j=ok(await post(job));Date.now=()=>now+60001;const waits=[];await worker.scheduled({cron:"*/5 * * * *"},x.env,{waitUntil:p=>waits.push(p)});await Promise.allSettled(waits);
 assert.equal((await read()).find(r=>r.id===j.id).status,"Published");assert.equal((await x.live()).brand.banner,job.url);
 }finally{Date.now=orig}
});
