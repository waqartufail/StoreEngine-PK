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
test("ADM-R006-T01 T04 X01 product visibility and tenant isolation",async()=>{
 const {create,call,list,b,live}=await context();let p=ok(await create());
 for(const [k,v] of Object.entries(base))assert.equal((await list())[0][k],v);
 for(const published of [false,true]){
 ok(await call("products/"+p.id,"PUT",{...p,published,name:"Tea new"}));p=(await list())[0];assert.equal(p.published,published);
 assert.equal((await live()).products.some(r=>r.id===p.id&&r.name==="Tea new"),published)}
 assert.deepEqual(await list(b),[]);assert.equal((await call("products/"+p.id,"PUT",p,b)).code,404);
});
test("ADM-R006-T03 X02 X03 invalid entries and duplicate",async()=>{
 const {create,list}=await context();for(const v of [{name:""},{price:0},{price:-1},{stock:-1},{stock:0.5},{stock:null},{sku:{}},{sku:"z".repeat(81)}])assert.equal((await create(v)).code,400);
 for(let stock of [0,1,10,11])ok(await create({stock,sku:"P"+stock}));
 assert.equal((await create({sku:" p1 "})).code,409);assert.equal((await list()).length,4);
});
for(const v of [{stock:Number.MAX_SAFE_INTEGER+1},{weightKg:"4"},{weightKg:true}])test("ADM-R006 reject "+JSON.stringify(v),async()=>{
 const {create,list}=await context();assert.equal((await create(v)).code,400);assert.deepEqual(await list(),[]);
});
test("ADM-R006-X04 concurrent duplicate SKU and stale product",async()=>{
 const {create,list,call,c}=await context();
 assert.deepEqual((await Promise.all([create(),call("products","POST",base,c)])).map(r=>r.code).sort(),[200,409]);
 const p=(await list())[0];ok(await call("products/"+p.id,"PUT",{...p,stock:10},c));assert.equal((await call("products/"+p.id,"PUT",{...p,stock:5})).code,409);assert.equal((await list())[0].stock,10)
});
test("ADM-R007-T02 variants, category, barcode, media, stale variant",async()=>{
 const {create,list,call,c}=await context(),variants=[{id:"red",label:"Red",sku:"RED",stock:2},{id:"blue",label:"Blue",sku:"BLUE",stock:3}];
 let p=ok(await create({variants,variantOptionName:"Color"}));assert.equal(p.stock,5);
 const edit={...p,barcode:"ABC-123",category:"Tea",imageUrl:"https://example.com/red.png"};
 ok(await call("products/"+p.id,"PUT",edit,c));assert.equal((await call("products/"+p.id,"PUT",p)).code,409);
 p=(await list())[0];assert.deepEqual(p.variants,variants.map(v=>({...v,warehouseStock:{main:v.stock}})));for(const k of ["barcode","category","imageUrl"])assert.equal(p[k],edit[k]);
 assert.equal((await create({sku:"red"})).code,409)
});
test("ADM-R008-T01 T02 T03 X02 X04 warehouse movement and stale version",async()=>{
 const {create,list,call,c}=await context();let p=ok(await create({stock:10}));
 const put=(body,t)=>call("warehouses","PUT",body,t),read=async()=>ok(await call("warehouses","GET",undefined,c));
 ok(await put({action:"create",name:"Lahore"}));const to=(await read()).locations.find(l=>l.name==="Lahore").id;
 const move={action:"transfer",productId:p.id,version:p.version,from:"main",to,quantity:3};
 for(const quantity of [-1,0,1.5,11])assert.ok([400,409].includes((await put({...move,quantity})).code));
 ok(await put(move,c));assert.equal((await put(move)).code,409);const row=(await read()).products[0].rows[0];assert.equal(row.allocations.main,7);assert.equal(row.allocations[to],3);assert.equal(row.stock,10);assert.equal((await list())[0].stock,10)
});
const order=id=>({customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:id,quantity:1}]});
test("ADM-R011-T01 T02 T04 draft edit and finalize exactly once",async()=>{
 const {call,list,create}=await context(),p=ok(await create()),o=order(p.id);
 const d=ok(await call("draft-orders","POST",o)),path="draft-orders/"+d.id;
 assert.equal((await list())[0].stock,1);const e=ok(await call(path,"PUT",{...o,version:d.version,customerName:"Buyer changed"}));
 const finish=()=>call(path+"/finalize","POST",{version:e.version,expectedTotal:700});const one=ok(await finish());assert.equal(ok(await finish()).id,one.id);assert.equal((await list())[0].stock,0);assert.equal(ok(await call("orders")).length,1);
 const d2=ok(await call("draft-orders","POST",order(p.id)));assert.equal((await call("draft-orders/"+d2.id+"/finalize","POST",{version:d2.version,expectedTotal:700})).code,409)
});

test("E2E-R010 competing customers and POS on one unit",async()=>{
 const {api,create,call,list}=await context();const p=ok(await create()),registerId=crypto.randomUUID();
 const settings=ok(await call("pos")).settings;
 ok(await call("pos","PUT",{...settings,enabled:true,taxRate:0,maxDiscount:10,registers:[{id:registerId,name:"Retail counter",warehouseId:"main",enabled:true}],confirm:true}));
 const pos=b=>call("pos","POST",{requestId:crypto.randomUUID(),...b});
 const shiftId=ok(await pos({operation:"open",registerId,opening:1000})).id,items=order(p.id).items,q=ok(await pos({operation:"quote",shiftId,items,discount:0}));
 const body={operation:"sale",requestId:crypto.randomUUID(),shiftId,items,discount:0,expectedTotal:q.total/100,quoteKey:q.quoteKey,policyRevision:q.policyRevision,tenders:[{method:"Cash",amount:q.total/100,received:q.total/100}],confirm:true};
 const buy=()=>api("/stores/qa810-alpha/orders","POST",order(p.id));
 const results=await Promise.all([buy(),buy(),pos(body)]);
 assert.deepEqual(results.map(r=>r.code).sort(),[200,409,409]);assert.equal((await list())[0].stock,0);assert.equal(ok(await call("orders")).length,1);assert.equal(ok(await call("warehouses")).products[0].rows[0].stock,0);
});
test("ADM-R022 T01 T03 X02 X04 brand, version, links and isolation",async()=>{
 const {call,c,b,live}=await context();const get=async t=>ok(await call("settings","GET",undefined,t));const s=await get(),other=await get(b);
 const brand={...s.brand,version:s.version,name:"Demo Tea",browserTitle:"Tea Shop",logo:"https://example.com/logo.png",banner:"https://example.com/banner.png"};
 const save=(v,t)=>call("brand","PUT",{...brand,...v},t);
 for(const v of [{name:""},{browserTitle:"x".repeat(121)},{socialLinks:[{label:"Demo",url:"invalid"}]}])assert.equal((await save(v)).code,400);
 ok(await save({},c));assert.equal((await save({name:"Stale"})).code,409);
 const a=await get(),pub=await live();for(const k of ["name","browserTitle","logo","banner"]){assert.equal(a.brand[k],brand[k],k);assert.equal(pub.brand[k],brand[k],k)}
 assert.equal((await get(b)).brand.name,other.brand.name);
});
test("ADM-R023-T02 tier matrix",async()=>{
 for(const [plan,cap] of [["Launch",25],["Momentum",50],["Scale",75],["Apex",75]]){const {call}=await context(plan);const rows=ok(await call("templates")).rows;assert.equal(rows.filter(r=>r.collection==="essential").length,cap)}
});