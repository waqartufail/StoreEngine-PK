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

const invalid=r=>assert.ok([400,401,403,404,409].includes(r.code),String(r.code));
test("R007 stock details at boundary and stale duplicate",async()=>{
 const x=await context();let p=ok(await x.create({stock:0}));ok(await x.create({sku:"Other"}));
 const put=patch=>x.call("products/"+p.id,"PUT",{...p,details:"**Story**",disclosures:"Policy",...patch});
 for(let stock of [-1,0.5])invalid(await put({stock}));invalid(await put({sku:"Other"}));for(const stock of [0,1,10,11]){ok(await put({stock}));p=(await x.list()).find(k=>k.id===p.id);assert.equal(p.stock,stock)}
});
test("R010 orders across sessions, bulk transition and rollback",async()=>{
 const x=await context(),p=ok(await x.create({stock:3})),orders=[];
 for(let i=0;i<3;i++)orders.push(ok(await x.api("/stores/qa810-alpha/orders","POST",order(p.id))));
 const ids=orders.map(r=>r.id),bulk=(status,v=ids,t)=>x.call("orders/bulk","POST",{ids:v,status},t);
 invalid(await bulk("Confirmed",[],x.b));invalid(await bulk("Processing",[ids[0],9999]));invalid(await bulk("Processing",ids,x.b));invalid(await bulk("Invalid"));
 ok(await bulk("Processing",ids,x.c));invalid(await bulk("Confirmed"));const rows=ok(await x.call("orders"));assert.ok(rows.every(o=>o.status==="Processing"));assert.equal(rows.length,3);
 for(let id of [ids[0],ids.at(-1)])assert.equal(ok(await x.call("orders/"+id)).status,"Processing");
});
test("R023 stale publication and cross store scope",async()=>{
 const x=await context(),list=ok(await x.call("templates")).rows,s=ok(await x.call("settings"));
 const apply=(id,t)=>x.call("templates","PUT",{id,version:s.version,action:"Apply"},t);const item=list.find(r=>r.canApply);
 invalid(await apply(item.id,x.executive));ok(await apply(item.id,x.c));assert.equal((await apply(item.id)).code,409);
 assert.notEqual(ok(await x.call("templates","GET",undefined,x.b)).last,item.id)
});
test("R032 schedule stale draft and invalid schedule kind",async()=>{
 const x=await context(),post=v=>x.call("design-schedule","POST",{kind:"design",source:"draft",due:new Date(Date.now()+240000).toISOString(),...v});
 invalid(await post({kind:"invalid"}));invalid(await post({}));ok(await x.call("design-recovery","PUT",{revision:0,library:[],draft:{layout:{}}},x.c));
 invalid(await post({expectedDraftRevision:0}));ok(await post({expectedDraftRevision:1}));
});
test("R033 saved layout recovery for empty, single, and populated",async()=>{
 const x=await context();for(let n of [0,1,12]){
 const s=ok(await x.call("settings")),blocks=Object.fromEntries(Array.from({length:n},(_,i)=>["block-"+i,{title:"Section "+i}]));
 const save=layout=>x.call("brand","PUT",{...s.brand,version:s.version,homepage:{layout}});
 invalid(await save("bad"));ok(await save(JSON.stringify({blocks})));invalid(await save("{}"));assert.equal(Object.keys(JSON.parse((await x.live()).brand.homepage.layout).blocks).length,n)}
});
test("R013 quote limits invalid split and concurrent retries",async()=>{
 const x=await context(),p=ok(await x.create()),registerId=crypto.randomUUID(),settings=ok(await x.call("pos")).settings;
 ok(await x.call("pos","PUT",{...settings,enabled:true,taxRate:0,maxDiscount:10,registers:[{id:registerId,name:"Retail counter",warehouseId:"main",enabled:true}],confirm:true}));
 const pos=(b,t)=>x.call("pos","POST",{requestId:crypto.randomUUID(),...b},t);
 const shiftId=ok(await pos({operation:"open",registerId,opening:1000})).id,items=order(p.id).items,q=ok(await pos({operation:"quote",shiftId,items,discount:0}));
 const body={operation:"sale",requestId:crypto.randomUUID(),shiftId,items,discount:0,expectedTotal:q.total/100,quoteKey:q.quoteKey,policyRevision:q.policyRevision,tenders:[{method:"Cash",amount:q.total/100,received:q.total/100}],confirm:true};
 for(const amount of [0,0.01,500.01])invalid(await pos({...body,requestId:crypto.randomUUID(),tenders:[{method:"Cash",amount,received:amount}]}));
 invalid(await pos(body,x.b));const sale=ok(await pos(body));assert.equal(ok(await pos(body)).id,sale.id);assert.equal((await x.list())[0].stock,0);
 const refund=amount=>pos({operation:"return",requestId:crypto.randomUUID(),shiftId,orderId:sale.id,revision:sale.pos.revision,line:0,quantity:1,restock:true,reason:"Return",tenders:[{method:"Cash",amount}],confirm:true});
 for(const amount of [0,0.01,500.01])invalid(await refund(amount));ok(await refund(500));assert.equal((await x.list())[0].stock,1)
});
test("R016 wholesale access, limits, stale policy",async()=>{
 const x=await context(),p=ok(await x.create({stock:12})),get=async t=>ok(await x.call("wholesale","GET",undefined,t)).settings,initial=await get();
 const group=()=>({id:crypto.randomUUID(),name:crypto.randomUUID(),enabled:true,minimumOrder:100,products:[{productId:p.id,minimum:2,pack:2,tiers:[{quantity:2,price:125}]}]});
 const write=(v,t)=>x.call("wholesale","PUT",{...initial,enabled:true,confirm:true,quoteHours:24,groups:[group()],...v},t);
 for(let v of [{groups:Array.from({length:21},group)},{quoteHours:0},{quoteHours:721}])invalid(await write(v));
 ok(await write({groups:Array.from({length:19},group)},x.c));invalid(await write({}));assert.equal((await get()).groups.length,19);assert.equal((await get(x.b)).groups.length,0)
});
