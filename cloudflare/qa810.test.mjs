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
 for(const version of [-1,null,"unknown"])assert.ok([400,409].includes((await put({version})).code));
 assert.equal((await put({homepage:{layout:"{"}})).code,400);
 ok(await put({},x.c));assert.equal((await put({name:"Stale"})).code,409);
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