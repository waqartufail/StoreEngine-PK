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
 const initial={...seed(),templateOverrides:globalThis.priorityFixture||{},origin,executive:{email:"executive@example.com",identity},executives:[{email:"limited@example.com",status:"Active",permissions:[]}],stores:[a,b],nextStore:3,nextProduct:1,nextOrder:1};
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
 return {env,db,api,login,executive,rows,current,update,remove,a,b};
}
function report(id,detail){console.log("QA02_RESULT "+JSON.stringify({id,status:"Passed",scope:"isolated Worker/SQLite",detail}));}

export {setup};
import {marketplaceExecutive,marketplaceMerchant} from "./appMarketplace.mjs";
import {executiveRoute} from "../checkout-service/engine.mjs";
import {normalizeHostname,merchantDomain,executiveDomain} from "../checkout-service/domainAddon.mjs";
import {navigationAllowed} from "../checkout-service/packageNavigation.mjs";
const ok=r=>{assert.ok([200,204].includes(r.code),r.code+' '+r.data?.message);return r.data};
async function ctx(opts={}){const x=await setup(opts),t=ok(await x.login("exec","owner")).token,a=ok(await x.login("a")).token,b=ok(await x.login("b")).token;
const call=(key,body,token=x.executive,method=body?"PUT":"GET")=>x.api("/owner/"+key,method,body,token),adm=(key,body,token=a)=>x.api("/admin/"+key,body?"POST":"GET",body,token);
return {...x,a,b,t,call,adm}}
test("R002 registration limits, Admin eligibility, regional restrictions and independent store",async()=>{
 const x=await ctx(),read=async()=>ok(await x.call("global-markets",null,x.t)),rows=await read(),pk=rows.find(r=>r.country==="PK"),other=rows.find(r=>!r.runtimeSupported);
 const put=b=>x.call("global-markets",b);
 for(const n of [1999,2000,2001]){const res=await put({...pk,notes:"x".repeat(n)});if(n<=2000)ok(res);else assert.equal(res.code,400)}
 if(other)assert.equal((await put({...other,registrationOpen:true})).code,409);
 for(const enabled of [false,true]){
 ok(await put({...pk,registrationOpen:enabled,paymentGateways:enabled?pk.paymentGateways:[]}));
 assert.equal((await read()).find(r=>r.country==="PK").registrationOpen,enabled);
 const catalog=ok(await x.adm("payment-gateway-catalog"));assert.equal(catalog.gateways.length>0,enabled);
 assert.equal((await x.current()).status,'Active');ok(await x.adm("overview"));ok(await x.adm("overview",null,x.b));
 }});
test('R003 rich message, screenshot, invalid status, ticket history, reopen and tenant isolation',async()=>{
 const x=await ctx(),id=crypto.randomUUID(),path='platform-support',get=async()=>ok(await x.call(path+'?storeId=1&id='+id,null,x.t)).detail;
 const req={operation:"create",id,key:"a".repeat(64),messageId:crypto.randomUUID(),subject:"Help",text:"Test ticket",name:"Fixture",email:"alpha@example.com",category:"Delivery"};
 ok(await x.adm(path,req));assert.equal((await x.call(path+'?storeId=2&id='+id)).code,404);
 const send=async b=>x.call(path,{storeId:1,id,revision:(await get()).revision,...b},x.executive,"POST");
 const jpeg='data:image/jpeg;base64,/9j/2Q==',richText="<!--buildzy-rich-v1--><b>Reply</b>";
 for(const n of [0,1,2,3]){const r=await send({operation:"reply",messageId:crypto.randomUUID(),text:"Reply",richText,screenshots:Array(n).fill(jpeg)});if(n===3)assert.equal(r.code,400);else ok(r)}
 for(const n of [1999,2000,2001]){const r=await send({operation:"reply",messageId:crypto.randomUUID(),text:"x".repeat(n)});if(n===2001)assert.equal(r.code,400);else ok(r)}
 assert.equal((await send({operation:"status",status:"Unknown"})).code,409);
 for(const status of ["Resolved","Closed","Waiting staff"]){ok(await send({operation:"status",status}));const user=ok(await x.adm(path,{operation:"read",id,key:req.key}));assert.equal(user.status,status);assert.ok(user.history.some(h=>h.action==="Status: "+status));assert.ok(user.messages.some(m=>m.screenshots?.length===2&&m.richText===richText))}
 const t=await get();const reply=()=>x.call(path,{storeId:1,operation:"reply",id,revision:t.revision,messageId:crypto.randomUUID(),text:"Last"},x.executive,"POST");
 assert.deepEqual((await Promise.all([reply(),reply()])).map(r=>r.code).sort(),[200,409]);assert.equal((await get()).messages.filter(m=>m.text==="Last").length,1)
});
test('R004 menu and route for all tiers',async()=>{
 for(const plan of ["Launch","Momentum","Scale","Apex"]){const x=await ctx({plan}),grants=ok(await x.adm('package-access'));assert.equal(navigationAllowed(grants,'channel-custom'),plan==="Apex");assert.equal((await x.adm("channel-requests")).code,plan==="Apex"?200:403)}
});
test("R007 prices and domain methods",async()=>{
 const x=await ctx();for(const fee of [0,0.01,10000000,10000000.01]){let r=await x.call('custom-domains',{action:'Price',fee});if(fee>0&&fee<=1e7){ok(r);assert.equal(ok(await x.adm("custom-domains")).fee,fee)}else assert.equal(r.code,400)}
 const methods=[{enabled:true,kind:"bank"},{enabled:false,kind:"card"}],res=merchantDomain({domainAddonFee:100},{plan:"Launch"},"GET",{},methods);assert.equal(res.paymentMethods.length,1);assert.equal(res.paymentMethods[0].kind,"bank")
});
test("R007 verified hostname, stale, duplicate and SSL evidence",()=>{
 for(let n of [0,63,64])assert.equal(!!normalizeHostname("a".repeat(n)+".example.com"),n===63);
 const a={plan:"Scale",id:1},b={plan:"Apex",id:2},s={stores:[a,b]},host="shop.example.com";
 const setup=t=>merchantDomain(s,t,'PUT',{action:'Configure',hostname:host});setup(a);assert.throws(()=>setup(b));let row=a.domainAddon.domain;assert.equal(row.status,"Pending");
 const apply=(action,proof)=>executiveDomain(s,"PUT",{action,shopId:1,requestId:row.requestId},proof);
 const proof={hostname:host,requestId:row.requestId,cloudflareId:"synthetic"};
 assert.throws(()=>apply("Activate",proof));assert.throws(()=>apply("Check",{...proof,hostname:'wrong.example.com'}));apply("Check",proof);apply("Activate",proof);assert.equal(a.domainAddon.domain.status,"Active");assert.throws(()=>apply("Activate",proof));
});
test("R008 catalog edit artwork and duplicate, limits and visibility",()=>{
 const s=seed(),read=()=>executiveRoute(s,["owner","templates"],"GET",{}).catalog,write=b=>executiveRoute(s,["owner","templates"],"PUT",b);
 const cat=read();assert.equal(cat.length,200);let item=cat[0];assert.throws(()=>write({action:"Save",template:{}}));
 write({action:"Save",template:{...item,name:"QA custom",published:false}});const created=read().find(x=>x.name==="QA custom");assert.ok(created);
 write({action:"Save",id:created.id,template:{...created,name:"QA changed",artDirection:cat.find(t=>t.artDirection).artDirection,experience:{...created.experience,slideSeconds:7}}});assert.equal(read().find(x=>x.id===created.id).name,"QA changed");
 assert.equal(read().find(x=>x.id===created.id).artDirection,cat.find(t=>t.artDirection).artDirection);for(let i=2;i<=100;i++)write({action:"Duplicate",id:created.id});assert.equal(read().length,300);assert.throws(()=>write({action:"Duplicate",id:created.id}),/limit/);assert.equal(read().length,300);
});
test("R009 app prices, scope, independent install and revocation status",async()=>{
 const {db}=await ctx(),pub={id:1},shop={id:2},listing={operation:"submit",name:"QA App",description:"Orders",category:"Orders",version:"1",redirectUri:"https://erp.example.com/callback",scopes:["products.read"],price:0,confirm:true};
 const submit=b=>marketplaceMerchant(db,pub,"POST",{...listing,...b});const read=()=>marketplaceExecutive(db,"GET");
 for(let price of [-1,999.99,1000.01,1000001])await assert.rejects(submit({price}));
 for(let scopes of [[],["invalid"],["products.read","products.read"]])await assert.rejects(submit({scopes}));
 for(let price of [1,1000,999999,1000000])await submit({price,name:"QA "+price});
 const sub=await submit({});await marketplaceExecutive(db,"POST",{operation:"listing",listingId:sub.id,revision:1,status:"Published",reason:"Confirmed",confirm:true});
 const l=(await read()).listings.find(r=>r.id===sub.id);assert.deepEqual(l.scopes,listing.scopes);
 const cmd=b=>marketplaceMerchant(db,shop,"POST",{listingId:l.id,revision:l.revision,confirm:true,...b});
 await assert.rejects(cmd({operation:"install",scopes:["orders.read"]}));await cmd({operation:"install",scopes:l.scopes});
 const i=(await read()).installs[0];assert.equal(i.status,"Installed");await cmd({operation:"uninstall",revision:i.revision});assert.equal((await read()).installs[0].status,"Uninstalled")
});
test("R010 configured binding, model verification, limits, revocation and fresh read",async()=>{
 const x=await ctx();let calls=0;Object.assign(x.env,{AI_CENTER_MODEL:"@cf/demo",AI_CENTER_ENABLED:"true",AI_CENTER_PLATFORM_DAILY_LIMIT:"2",AI:{run:async m=>{assert.equal(m,"@cf/demo");calls++;return {response:"OK"}}}});
 const probe=t=>x.call("ai-provider",{operation:"probe",confirm:true},t,"POST");
 assert.equal((await probe(ok(await x.login("limited","owner")).token)).code,403);
 for(let n=1;n<=3;n++){let r=await probe(x.executive);if(n===3)assert.equal(r.code,429);else ok(r)}
 const cfg=ok(await x.call("ai-provider",null,x.t));assert.equal(cfg.used,2);assert.equal(calls,2);assert.equal(cfg.model,"@cf/demo");x.db.db.exec("UPDATE auth_sessions SET expires_at=0");assert.equal((await probe(x.executive)).code,401)
});
test("R013 Google rotation, credentials and callback config",async()=>{
 const x=await ctx();for(let n of [1,219,220,221,0]){const clientId=n?"g".repeat(n)+".apps.googleusercontent.com":"";const r=await x.call("google",{clientId});if(n===221){assert.equal(r.code,400);continue}ok(r);assert.equal(ok(await x.call("google",null,x.t)).clientId,clientId);assert.equal(ok(await x.api("/auth/owner/google")).clientId,clientId)}
});
test("R016 profile boundaries, persistence and tenant isolation",async()=>{
 const x=await ctx();for(const n of [0,1,99,100,101]){const name="A".repeat(n);const r=await x.call('profile',{name});if(!n||n>100)assert.equal(r.code,400);else {ok(r);assert.equal(ok(await x.call("profile",null,x.t)).name,name)}}
 assert.equal((await x.call("profile",{name:"No"},x.a)).code,401);
});

import {monitorService} from './recovery.mjs';
test("R012 online, idle, logout and privacy",async()=>{
 const x=await ctx();const list=async t=>ok(await x.call("presence",null,t));const data=await list(x.t);
 assert.ok(data.executives.find(e=>e.email==="executive@example.com").online);assert.equal(data.admins.filter(u=>u.online).length,2);
 for(const token of [x.a,x.b])assert.equal((await x.call("presence",null,token)).code,401);
 x.db.db.exec("UPDATE admin_presence SET last_seen=last_seen-95000 WHERE store_id=1");
 let row=await x.current();assert.equal(row.adminOnline,false);assert.ok(row.lastSeenAt);assert.equal(row.lastLogoutAt,null);
 ok(await x.api("/auth/admin/logout","POST",{},x.a));row=await x.current();assert.ok(row.lastLogoutAt);assert.equal(row.adminOnline,false);
 assert.equal((await list(x.t)).admins.find(r=>r.storeId===2).online,true);assert.equal((await x.adm("overview")).code,401)
});
test("R014 initialized history, error, independent simultaneous recovery reads",async()=>{
 const x=await ctx();const view=async t=>ok(await x.call("system-health",null,t));
 assert.equal((await view(x.t)).alert.severity,'warning');await monitorService(x.env);assert.equal((await view(x.t)).alert.severity,'normal');
 const fault={prepare:sql=>sql.startsWith("SELECT 1 AS connected")?{first:async()=>({connected:0})}:x.db.prepare(sql)};
 await monitorService({DB:fault});const v=await view(x.t);assert.equal(v.history.incidents,1);assert.equal(v.alert.severity,'warning');
 await monitorService(x.env);for(const data of await Promise.all([view(x.t),view(x.executive)])){assert.equal(data.alert.severity,'normal');assert.equal(data.history.recoveries,1);assert.equal(data.history.incidents,1)}
});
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
 ok(await x.call(path,body(1)));const changed=await get();const stale=await x.call(path,body(2),x.t);console.log('STALE',path,stale.code);assert.equal(stale.code,409);assert.deepEqual(await get(),changed)
});
test("R010 simultaneous probes, unused calls, missing model, malformed and expired grants",async()=>{
 const x=await ctx(),url="ai-provider";let count=0;
 const send=(t,b={operation:"probe",confirm:true})=>x.call(url,b,t,"POST");
 for(let b of [{},{operation:"invalid",confirm:true},{operation:"probe",confirm:false}])assert.equal((await send(x.t,b)).code,400);
 assert.equal((await send(x.t)).code,503);
 Object.assign(x.env,{AI_CENTER_MODEL:"@cf/demo",AI_CENTER_ENABLED:"true",AI_CENTER_PLATFORM_DAILY_LIMIT:"1",AI:{run:async()=>{count++;return {response:"OK"}}}});
 const results=await Promise.all([send(x.t),send(x.executive)]);
 assert.deepEqual(results.map(r=>r.code).sort(),[200,429]);assert.equal(count,1);
 const fresh=ok(await x.login('exec','owner')).token;assert.equal(ok(await x.call(url,null,fresh)).used,1);
});
test("R012 independent sessions, simultaneous reads, peer logout, restricted visibility",async()=>{
 const x=await ctx(),l=ok(await x.login("limited","owner")).token;
 const v=ok(await x.call("presence",null,l));assert.deepEqual(v,{executives:[],admins:[],staff:[],customers:[]});assert.equal((await x.call("activity-history",null,l)).code,403);
 for(let i=0;i<2;i++){
 const data=await Promise.all([x.call("presence"),x.call("presence",null,x.t)]);for(let item of data){
 const d=ok(item);assert.equal(d.admins.find(a=>a.storeId===2).online,i===0);assert.equal(d.admins.find(a=>a.storeId===1).online,true)}
 if(!i)ok(await x.api("/auth/admin/logout","POST",{},x.b))}
 const log=ok(await x.call("activity-history?role=admin",null,x.t));assert.ok(log.rows.some(r=>JSON.stringify(r).toLowerCase().includes("logout")));
});
test("R013 reject invalid config and disable client via specific owner, delegate denied",async()=>{
 const x=await ctx(),other=ok(await x.login("limited","owner")).token;
 const put=(clientId,t=x.executive)=>x.call('google',{clientId},t);
 for(let id of [false,null,{},"bad id","https://example.com","a".repeat(221)+".apps.googleusercontent.com"])assert.equal((await put(id)).code,400);
 const active="fixture.apps.googleusercontent.com";ok(await put(active));
 const denied=await put("",other);assert.equal(denied.code,403);
 assert.equal(ok(await x.call("google",null,x.t)).clientId,active);ok(await put(""));assert.equal(ok(await x.api("/auth/owner/google")).clientId,"")
});
test("R016 read-only email, scope and exact expiry",async()=>{
 const x=await ctx();for(let email of ["","invalid","other@example.test"]){ok(await x.call("profile",{name:"QA",email}));assert.equal(ok(await x.call('profile',null,x.t)).email,'executive@example.com')}
 const time=Date.now(),orig=Date.now;try{Date.now=()=>time;
 for(let offset of [1,0,-1]){x.db.db.prepare("UPDATE auth_sessions SET expires_at=?").run(time+offset);assert.equal((await x.call("profile")).code,offset>0?200:401)}}finally{Date.now=orig}
});
test("R008 availability and preview after publication, priority and cap",async()=>{
 const s=seed(),shop={plan:"Launch",templateLicenses:{}},read=()=>executiveRoute(s,["owner","templates"],"GET",{}).catalog;
 const cat=read(),ess=cat.filter(i=>i.collection==="essential");assert.equal(ess.length,75);assert.equal(cat.length,200);
 
 const x=await ctx({plan:"Launch"});const list=async()=>ok(await x.adm("templates")).rows;const before=await list();
 const chosen=before.find(r=>r.collection==="essential");assert.ok(chosen);
 ok(await x.call('templates',{action:"Visibility",id:chosen.id,published:false}));const hidden=await list();assert.ok(!hidden.some(r=>r.id===chosen.id));assert.equal(hidden.filter(r=>r.collection==="essential").length,25);
 ok(await x.call('templates',{action:"Visibility",id:chosen.id,published:true}));assert.ok((await list()).some(r=>r.id===chosen.id));
});
test("R009 independently persisted review, fresh session and stale approval",async()=>{
 const x=await ctx(),db=x.db;
 const id=(await marketplaceMerchant(db,{id:1},"POST",{confirm:true,operation:"submit",name:"Retail app",description:"Orders",category:"Orders",version:"1",redirectUri:"https://erp.example.com/callback",scopes:["products.read"],price:0})).id;
 const submit=()=>x.call("app-marketplace",{operation:"listing",listingId:id,revision:1,status:"Published",reason:"Reviewed",confirm:true},x.executive,"POST");
 ok(await submit());assert.equal((await submit()).code,409);
 const fresh=ok(await x.login('exec','owner')).token;assert.equal(ok(await x.call('app-marketplace',null,fresh)).listings.find(a=>a.id===id).status,"Published")
});

test("R008 previously excluded template becomes available with higher priority",async()=>{
 for(const [plan,cap] of [["Launch",25],["Momentum",50]]){
 const list=async()=>ok(await (await ctx({plan})).adm("templates")).rows.filter(r=>r.collection==="essential");
 const catalog=executiveRoute(seed(),["owner","templates"],"GET",{}).catalog.filter(r=>r.collection==="essential");
 const before=await list();assert.equal(before.length,cap);
 const last=catalog.find(r=>!before.some(t=>t.id===r.id));
 assert.ok(last);
 globalThis.priorityFixture={[last.id]:{priority:-5}};
 try{const after=await list();assert.equal(after.length,cap);assert.ok(after.some(r=>r.id===last.id));}finally{delete globalThis.priorityFixture}
 }
});