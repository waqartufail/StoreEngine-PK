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

import {allocations,inventoryRows} from "../frontend/src/merchantCsv.js";
const csv=rows=>rows.map(r=>r.join(",")).join("\n");
test("R008 CSV roundtrip, atomic rejection, allocation history and isolation",async()=>{
 const x=await context(),get=async()=>ok(await x.call("warehouses","GET",undefined,x.c));
 ok(await x.create({stock:10}));ok(await x.create({sku:"B",variants:[{id:"v",sku:"C",label:"Warm",stock:2}]}));
 ok(await x.call("warehouses","PUT",{action:"create",name:"South"}));
 const data=await get(),to=data.locations.at(-1).id;
 const raw=inventoryRows(data.products.flatMap(p=>p.rows.map(r=>({p,r}))),data.locations);
 const rows=allocations(csv(raw),data.locations);const put=(rows,t)=>x.call("warehouses","PUT",{action:"allocate",rows},t);
 assert.equal(ok(await put(rows)).updated,0);
 for(const r of rows){r.allocations.main--;r.allocations[to]++}
 denied(await put(rows,x.b));denied(await put(rows,x.executive));denied(await put([rows[0],rows[0]]));denied(await put([rows[0],{...rows[1],allocations:{main:0,[to]:999}}]));assert.deepEqual(await get(),data);
 assert.equal(ok(await put(rows)).updated,2);denied(await put(rows));const after=await get();for(const p of after.products){assert.equal(p.rows[0].allocations[to],1);assert.equal(p.history.at(-1).reason,"Warehouse CSV allocation");assert.equal(p.rows[0].stock,p.rows[0].allocations.main+1)}
});
test("R014 CRM override revision and order independence",async()=>{
 const x=await context(),p=ok(await x.create()),o=await buy(x,p.id),read=async()=>ok(await x.call("customers","GET",undefined,x.c))[0];
 const contact=await read(),change={id:contact.id,revision:contact.contactRevision,name:"New Buyer",phone:"03009999999",city:"Karachi"},put=(v,t)=>x.call("customers/contact","PUT",{...change,...v},t);
 denied(await put({},x.b));denied(await put({},x.executive));denied(await put({phone:"invalid"}));denied(await put({city:""}));
 ok(await put({}));denied(await put({name:"stale"},x.c));const row=await read();assert.equal(row.name,change.name);assert.equal(row.phone,change.phone);assert.equal(row.city,change.city);assert.equal(row.orders[0].id,o.id);
 const original=ok(await x.call("orders/"+o.id));assert.equal(original.phone,contact.phone);assert.equal(original.customerName,contact.name)
});
test("R015 screenshot privacy and limits",async()=>{
 const x=await context(),policy=ok(await x.call("support")).policy;ok(await x.call("support","PUT",{...policy,enabled:true}));
 const id=crypto.randomUUID(),key="a".repeat(64),pic="data:image/jpeg;base64,"+btoa("\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9"),pub=b=>x.api("/stores/qa810-alpha/support","POST",{id,key,...b}),create=screenshots=>pub({operation:"create",name:"Buyer",email:"buyer@example.com",category:"Delivery",subject:"Sample",text:"Hello",messageId:crypto.randomUUID(),screenshots});
 for(const pics of [[pic,pic,pic],["invalid"],[pic+"Z".repeat(100000)],["data:image/jpeg;base64,/9j/a"]])denied(await create(pics));
 const large="data:image/jpeg;base64,"+btoa("\xff\xd8\xff"+"x".repeat(72000)+"\xff\xd9");
 assert.deepEqual(ok(await create([large,large])).messages[0].screenshots,[large,large]);
 const write=(revision,operation,t)=>x.call("support","POST",{id,revision,operation,messageId:crypto.randomUUID(),text:"Reply",screenshots:[pic,pic]},t);
 denied(await write(1,"reply",x.b));ok(await write(1,"note"));ok(await write(2,"reply"));denied(await pub({operation:"read",key:"b".repeat(64)}));
 const r=ok(await pub({operation:"read"}));assert.equal(r.messages.length,2);assert.equal(r.messages[1].screenshots.length,2)
});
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

const url="https://example.com/photo.png",image=url;
const advanced={
17:{header:{layout:"two-row",search:"popup",sticky:true,mega:true}},
25:{categories:{enabled:true,columns:"4",items:[{category:"Tea",title:"Green",image},{category:"Coffee",title:"Roast",image}]}},
27:{collections:[{title:"Tea",ids:[1,2],mobile:"1",columns:"3",enabled:true}]},
28:{wishlist:{enabled:true,page:true}},
29:{discovery:{quick:true,compare:true,recent:true,recentLimit:12,together:true,togetherRules:[{productId:1,ids:[2]}]}},
30:{typography:{body:"serif",heading:"system",size:22,weight:"700"},notFound:{title:"Missing page",message:"Try another page",image,button:"Shop"}},
31:{animations:{rules:[{target:"hero",effect:"fade",duration:600,delay:200}]}},
36:{footer:{enabled:true,heading:"Visit",description:"Contact team",background:"#314152",links:[{label:"Help",url}]}}};
const layouts={
18:{blocks:{"block-tea":{title:"Tea",text:"Tasting notes",layout:"horizontal",image}}},
19:{journey:{guest:{entry:"drawer",mode:"one",summaryPosition:"left",breadcrumb:"progress",paymentStyle:"radio"},signed:{mode:"sequential",entry:"checkout"},confirmation:{heading:"Thank you",mode:"popup"}}},
26:{featuredLayout:"horizontal"},34:{catalogLazyLoading:"on",catalogInitialCount:"n5",cardTemplate:"compact",cardSurface:"outline",productLayout:"grid",filterStyle:"select",stockFilter:"on",priceFilter:"off"}};
const fields={17:{logo:url},22:{logo:url,banner:url,name:"Fixture Commerce",browserTitle:"Tea shop"},24:{banner:url,bannerSlides:[url,url+"?n=2"],promoVideo:"https://example.com/video.mp4"},36:{socialLinks:[{label:"Facebook",url}]},37:{languages:{default:"ur",packs:{ur:{Shop:"Dukaan"},en:{}}}}};
const home={20:{customerAuth:{enabled:true,allowGuest:false,presentation:"popup",signin:{title:"Welcome back"}}},21:{menu:JSON.stringify({items:[{kind:"group",label:"Tea",children:[{kind:"home",label:"Home"}]}]})},24:{heroTitle:"New arrivals"},26:{featuredIds:"2,1",featuredTitle:"Our favourites"},35:{storyTitle:"Our story",storyText:"**Fresh tea**\n- Green"}};
function matches(actual,expected){if(expected&&typeof expected==="object"){for(const k of Object.keys(expected))matches(actual[k],expected[k])}else assert.equal(actual,expected)}
for(const n of [17,18,19,20,21,22,24,25,26,27,28,29,30,31,34,35,36,37])test("R0"+n+" public read, stale, invalid, role, isolation",async()=>{
 const x=await context(),read=async t=>ok(await x.call("settings","GET",undefined,t));
 for(const sku of ["A","B"])ok(await x.create({sku,name:sku,category:sku==="A"?"Tea":"Coffee"}));
 const old=await read(),other=await read(x.b);
 const data={...old.brand,...fields[n],version:old.version,homepage:{...old.brand.homepage,...home[n],...(advanced[n]?{advancedStore:advanced[n]}:{}),...(layouts[n]?{layout:JSON.stringify(layouts[n])}:{})}};
 const put=(patch,t)=>x.call("brand","PUT",{...data,...patch},t);
 assert.equal((await put({},x.executive)).code,401);
 const scoped=ok(await x.call("settings?store=qa810-beta","GET",undefined,x.a));assert.equal(scoped.brand.slug,old.brand.slug);assert.notEqual(scoped.brand.slug,other.brand.slug);
 assert.equal((await read(x.c)).version,old.version);
 for(const version of [-1,null,"unknown"])assert.ok([400,409].includes((await put({version})).code));
 assert.equal((await put({homepage:{layout:"{"}})).code,400);
 assert.deepEqual((await read()).brand,old.brand);ok(await put({},x.c));
 const winner=await read(x.c);
 for(const result of await Promise.all([put({name:"Stale"}),put({name:"Stale"})]))assert.equal(result.code,409);
 assert.equal((await read()).version,winner.version);assert.deepEqual((await read()).brand,winner.brand);
 const saved=(await read(ok(await x.login("a")).token)).brand;const live=(await x.live()).brand;
 for(const brand of [saved,live]){matches(brand,fields[n]||{});matches(brand.homepage,home[n]||{});if(advanced[n])matches(brand.homepage.advancedStore,advanced[n]);if(layouts[n])matches(JSON.parse(brand.homepage.layout),layouts[n])}
 assert.deepEqual((await read(x.b)).brand,other.brand)
});
test("R018 recovery and limits",async()=>{
 const x=await context(),read=async()=>ok(await x.call("design-recovery","GET",undefined,x.c)),old=await read(),draft={layout:{blocks:{"block-tea":{title:"Before",text:"Saved"}}}};
 const put=b=>x.call("design-recovery","PUT",{...old,...b});
 assert.equal((await put({library:Array(21).fill({})})).code,400);ok(await put({draft}));assert.equal((await put({draft:null})).code,409);assert.equal((await read()).draft.layout.blocks["block-tea"].title,"Before");
});
for(let count of [0,1,7,8,9])test("R024 R027 limits "+count,async()=>{
 const x=await context(),s=ok(await x.call("settings")),collections=Array.from({length:count},(_,i)=>({title:"Item "+i})),mobile=collections.map((_,i)=>url+"?n="+i);
 ok(await x.call("brand","PUT",{...s.brand,version:s.version,homepage:{advancedStore:{collections,banners:{mobile}}}}));const v=(await x.live()).brand.homepage.advancedStore;assert.equal(v.collections.length,Math.min(count,8));assert.equal(v.banners.mobile.length,Math.min(count,8))
});
for(let len of [47999,48000,48001])test("design payload "+len,async()=>{
 const x=await context(),s=ok(await x.call("settings")),layout="{}"+" ".repeat(len-2);
 assert.equal((await x.call("brand","PUT",{...s.brand,version:s.version,homepage:{layout}})).code,len>48000?400:200)
});
test("R032 design snapshot and versions",async()=>{
 const x=await context(),s=ok(await x.call("settings")),now=Date.now(),orig=Date.now;
 const put=(v,title)=>x.call("brand","PUT",{...s.brand,version:v,homepage:{layout:JSON.stringify({blocks:{"block-tea":{title}}})}});
 ok(await put(s.version,"A"));const due=new Date(now+75000).toISOString();
 ok(await x.call("design-schedule","POST",{kind:"design",due,source:"current"}));ok(await put(ok(await x.call("settings")).version,"B"));
 try{Date.now=()=>now+76000;const jobs=[];await worker.scheduled({cron:"*/5 * * * *"},x.env,{waitUntil:p=>jobs.push(p)});await Promise.allSettled(jobs);
 assert.equal(JSON.parse((await x.live()).brand.homepage.layout).blocks["block-tea"].title,"A");assert.equal(ok(await x.call("design-recovery")).versions[0].layout.blocks["block-tea"].title,"B")
 }finally{Date.now=orig}
});
test("R032 two sessions scheduling same snapshot and cancellation",async()=>{
 const x=await context(),post=(b,t)=>x.call("design-schedule","POST",b,t),get=async()=>ok(await x.call("design-schedule")).items;
 const body={kind:"design",source:"current",due:new Date(Date.now()+144000).toISOString()};
 const [one,two]=await Promise.all([post(body,x.a),post(body,x.c)]);assert.equal(ok(one).id,ok(two).id);assert.equal((await get()).length,1);
 const cancel={action:"cancel",id:one.data.id};ok(await post(cancel));assert.equal((await post(cancel,x.c)).code,409);assert.equal((await get())[0].status,"Cancelled")
});
test("R032 decline stale scheduled layout",async()=>{
 const x=await context(),s=ok(await x.call("settings"));ok(await x.call("brand","PUT",{...s.brand,browserTitle:"revised",version:s.version},x.c));
 const r=await x.call("design-schedule","POST",{kind:"design",source:"current",expectedVersion:s.version,due:new Date(Date.now()+160000).toISOString()});
 assert.equal(r.code,409)
});