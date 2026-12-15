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
function token(uid,provider="password"){const b=x=>Buffer.from(JSON.stringify(x)).toString("base64url");return [b({alg:"RS256"}),b({aud:"storeengine-test",iss:"https://securetoken.google.com/storeengine-test",exp:Math.floor(Date.now()/1000)+3000,sub:uid,firebase:{sign_in_provider:provider}}),"test-signature".repeat(12)].join(".");}
const expiry="2099-01-01T00:00:00.000Z";
const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};
const fixture=(id,name,email,slug,overrides={})=>Object.assign(store(id,name,name+" Admin",email,identity,slug),{status:"Active",plan:"Launch",expiresAt:expiry,tierOnboarding:true,tierTrialUsed:true,planSelectionRequired:false},overrides);
async function setup(overrides={},partitioned=false){
 const db=new TestD1();db.db.exec(schema);
 const env={DB:db,PAGES_ORIGIN:origin,BOOTSTRAP_TOKEN:"test-secret",FIREBASE_PROJECT_ID:"storeengine-test",FIREBASE_API_KEY:"public-test-key"};
 const a=fixture(1,"QA02 Alpha","alpha@example.com","qa02-alpha",overrides),b=fixture(2,"QA02 Beta","beta@example.com","qa02-beta");
 const initial={...seed(),origin,executive:{email:"unused@example.invalid",identity},executives:[{email:"revoked@example.com",status:"Suspended"},{email:"executive@example.com",status:"Active",permissions:["stores.lifecycle","plans.manage","support.manage","payments.manage","marketplace.review","ai.manage","activity.read"]},{email:"limited@example.com",status:"Active",permissions:[]}],stores:[a,b],nextStore:3,nextProduct:1,nextOrder:1};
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
 users.set("revoked",{email:"revoked@example.com",emailVerified:true});users.set("limited",{email:"limited@example.com",emailVerified:true});const owner=await login("exec","owner");assert.equal(owner.code,200);const executive=owner.data.token;assert.equal((await api("/owner/access","GET",undefined,executive)).data.primary,false);
 const rows=async()=>{const x=await api("/owner/stores","GET",undefined,executive);assert.equal(x.code,200);return x.data;};
 const current=async()=> (await rows()).find(x=>x.id===1);
 const update=async(action,plan)=>api("/owner/stores/1","PUT",{action,...(plan?{plan}:{})},executive);
 const remove=async(body={action:"Delete",confirmationName:a.name,confirmationSlug:a.slug})=>api("/owner/stores/1","DELETE",body,executive);
 return {db,api,login,executive,rows,current,update,remove,a,b};
}
function report(id,detail){console.log("QA02_RESULT "+JSON.stringify({id,status:"Passed",scope:"isolated Worker/SQLite",detail}));}
test("T02 eligible activation and unverified activation denial",async()=>{
 const x=await setup({status:"Pending",plan:"",expiresAt:null,tierOnboarding:false,tierTrialUsed:false,planSelectionRequired:true});
 try{
  assert.equal((await x.api("/stores/qa02-alpha")).code,404);
  assert.equal((await x.update("Activate","invalid")).code,400);assert.equal((await x.current()).status,"Pending");
  assert.equal((await x.update("Activate","Launch")).code,204);
  const row=await x.current();assert.equal(row.status,"Active");assert.equal(row.plan,"Launch");assert.ok(Date.parse(row.expiresAt)>Date.now());
  assert.equal((await x.api("/stores/qa02-alpha")).code,200);assert.equal((await x.login("a")).code,200);
  assert.equal((await x.rows()).find(s=>s.id===2).expiresAt,expiry);
  const y=await setup({status:"AwaitingVerification",plan:"",expiresAt:null});
  try{assert.equal((await y.update("Activate","Launch")).code,409);assert.equal((await y.current()).status,"AwaitingVerification");}finally{y.db.db.close();}
  report("T02","eligible activation persists, invalid plan and unverified approval denied; storefront and Admin accessible");
 }finally{x.db.db.close();}
});
test("T03 suspend, revoke old session, resume without changing plan or expiry",async()=>{
 const x=await setup();
 try{
  const a=await x.login("a"),b=await x.login("b");assert.equal(a.code,200);assert.equal(b.code,200);
  assert.equal((await x.api("/admin/settings","GET",undefined,a.data.token)).code,200);
  assert.equal((await x.update("Suspend")).code,204);assert.equal((await x.current()).status,"Inactive");
  assert.equal((await x.api("/stores/qa02-alpha")).code,404);
  assert.equal((await x.api("/admin/products","GET",undefined,a.data.token)).code,401);
  assert.equal((await x.update("Suspend")).code,409);
  assert.equal((await x.api("/stores/qa02-beta")).code,200);assert.equal((await x.api("/admin/settings","GET",undefined,b.data.token)).code,200);
  assert.equal((await x.update("Resume")).code,204);const row=await x.current();assert.equal(row.status,"Active");assert.equal(row.plan,"Launch");assert.equal(row.expiresAt,expiry);
  assert.equal((await x.api("/stores/qa02-alpha")).code,200);assert.equal((await x.api("/admin/products","GET",undefined,a.data.token)).code,401);
  assert.equal((await x.login("a")).code,200);assert.equal((await x.update("Resume")).code,409);
  report("T03","suspend/resume persisted; storefront lock; stale session invalidated; unchanged plan/expiry and independent tenant");
 }finally{x.db.db.close();}
});
test("T04 new plan expiry, invalid plan atomicity and historical payment retention",async()=>{
 const x=await setup({subscriptionPayments:[paid]});
 try{
  const before=await x.current(),history=await x.api("/owner/payment-history","GET",undefined,x.executive);assert.equal(history.code,200);
  assert.ok(history.data.some(p=>p.id===paid.id&&p.reference===paid.transactionId));
  assert.equal((await x.update("Set plan","unknown")).code,400);const invalid=await x.current();assert.equal(invalid.plan,before.plan);assert.equal(invalid.expiresAt,before.expiresAt);
  const start=Date.now();assert.equal((await x.update("Set plan","Momentum")).code,204);
  const row=await x.current();assert.equal(row.plan,"Momentum");assert.equal(row.status,"Active");assert.ok(Math.abs(Date.parse(row.expiresAt)-(start+30*86400000))<60000);
  const after=await x.api("/owner/payment-history","GET",undefined,x.executive);assert.equal(after.code,200);
  assert.deepEqual(after.data.find(p=>p.id===paid.id),history.data.find(p=>p.id===paid.id));
  assert.equal((await x.rows()).find(s=>s.id===2).expiresAt,expiry);
  report("T04","configured term applied, invalid plan atomic, previous verified payment evidence unchanged, unrelated tenant unchanged");
 }finally{x.db.db.close();}
});
test("X01 independent expected store records and new Executive session",async()=>{
 const x=await setup();
 try{
  const expected=[{id:1,name:"QA02 Alpha",slug:"qa02-alpha",status:"Active",plan:"Launch",expiresAt:expiry},{id:2,name:"QA02 Beta",slug:"qa02-beta",status:"Active",plan:"Launch",expiresAt:expiry}];
  const project=rows=>rows.map(({id,name,slug,status,plan,expiresAt})=>({id,name,slug,status,plan,expiresAt})).sort((a,b)=>a.id-b.id);
  assert.deepEqual(project(await x.rows()),expected);
  const next=await x.login("exec","owner");assert.equal(next.code,200);assert.notEqual(next.data.token,x.executive);
  const fresh=await x.api("/owner/stores","GET",undefined,next.data.token);assert.equal(fresh.code,200);assert.deepEqual(project(fresh.data),expected);
  report("X01","independently seeded store fields matched in two authenticated fixture sessions");
 }finally{x.db.db.close();}
});
test("X02 missing and invalid credentials, IDs and mutations do not change stores",async()=>{
 const x=await setup();try{
  const snapshot=await x.rows();
  for(const t of [undefined,"invalid-token"]){assert.equal((await x.api("/owner/stores","GET",undefined,t)).code,401);assert.equal((await x.api("/owner/stores/1","PUT",{action:"Suspend"},t)).code,401);}
  const merchant=await x.login("a");assert.equal(merchant.code,200);
  assert.equal((await x.api("/owner/stores","GET",undefined,merchant.data.token)).code,401);
  assert.equal((await x.api("/owner/stores/2","PUT",{action:"Suspend"},merchant.data.token)).code,401);
  for(const [id,expected] of [["0",400],["99999",404],["-1",404],["abc",404],["1.2",404],["9007199254740992",400]]){
   const response=await x.api("/owner/stores/"+id,"PUT",{action:"Suspend"},x.executive);assert.equal(response.code,expected,id);
  }
  for(const body of [{},{action:"Unknown"},{action:"Set plan"},{action:"Set plan",plan:"bad"}]){
   const response=await x.api("/owner/stores/1","PUT",body,x.executive);assert.equal(response.code,400);
  }
  const row=await x.current(),before=snapshot.find(s=>s.id===1);for(const k of ["status","plan","expiresAt"])assert.equal(row[k],before[k]);
  const other=(await x.rows()).find(s=>s.id===2);assert.equal(other.status,"Active");
  assert.equal((await x.update("Suspend")).code,204);assert.equal((await x.update("Resume")).code,204);
  report("X02","invalid identifiers, malformed actions, anonymous/merchant access denied; valid retry succeeded");
 }finally{x.db.db.close();}
});
test("X03 exact expiry boundary and ID limits",async()=>{
 const fixed=Date.UTC(2030,0,1),original=Date.now;
 try{Date.now=()=>fixed;for(const delta of [-1,0,1])assert.equal(active({status:"Active",planSelectionRequired:false,expiresAt:new Date(fixed+delta).toISOString()}),delta>0);assert.equal(active({status:"Inactive",expiresAt:null}),false);assert.equal(active({status:"Active",planSelectionRequired:true,expiresAt:null}),false);}finally{Date.now=original;}
 const x=await setup();try{
  assert.equal((await x.api("/owner/stores/0","PUT",{action:"Suspend"},x.executive)).code,400);
  assert.equal((await x.api("/owner/stores/9007199254740991","PUT",{action:"Suspend"},x.executive)).code,404);
  assert.equal((await x.current()).status,"Active");
  report("X03","exact expiry -1/0/+1ms and zero/max-safe unknown ID denied");
 }finally{x.db.db.close();}
});
test("X04 two Executive sessions concurrent suspend and resume",async()=>{
 const x=await setup();try{
  const next=await x.login("exec","owner");assert.equal(next.code,200);const second=next.data.token;
  const change=(action,t)=>x.api("/owner/stores/1","PUT",{action},t);
  const race=async action=>{const results=await Promise.all([change(action,x.executive),change(action,second)]);const codes=results.map(v=>v.code);assert.equal(codes.filter(c=>c===204).length,1,action+" "+codes);assert.ok(codes.every(c=>[204,409,503].includes(c)),action+" "+codes);};
  await race("Suspend");assert.equal((await x.current()).status,"Inactive");assert.equal((await x.api("/stores/qa02-alpha")).code,404);
  await race("Resume");const row=await x.current();assert.equal(row.status,"Active");assert.equal(row.expiresAt,expiry);assert.equal(row.plan,"Launch");
  const reread=await x.api("/owner/stores","GET",undefined,second);assert.equal(reread.code,200);assert.equal(reread.data.find(s=>s.id===1).status,"Active");assert.equal(reread.data.find(s=>s.id===2).expiresAt,expiry);
  report("X04","concurrent duplicate suspend/resume each applied only once, both sessions converge, other store unchanged");
 }finally{x.db.db.close();}
});
for(const [id,route] of Object.entries({"002":"global-markets","003":"platform-support","004":"channel-requests","005":"fees","006":"payment-gateway","007":"custom-domains","008":"templates","009":"app-marketplace","010":"ai-provider","012":"presence","014":"system-health","016":"profile","001":"stores"})){
 test("EXE-R"+id+"-C02 authorized and restricted reads",async()=>{
 const x=await setup(),a=(await x.login("a")).data.token,l=(await x.login("limited","owner")).data.token;
 const get=t=>x.api("/owner/"+route,"GET",undefined,t);
 const yes=await get(x.executive),no=await get(a),limited=await get(l);
 console.log("AUTH",id,yes.code,no.code,limited.code);
 assert.equal(yes.code,200);assert.ok([401,403].includes(no.code));if(["003","006","009","010"].includes(id))assert.equal(limited.code,403);
 });
}
for(const from of ["Launch","Momentum","Scale","Apex"])for(const to of ["Launch","Momentum","Scale","Apex"])if(from!==to)
 test("E2E-R006-T01 "+from+" to "+to,async()=>{
 const x=await setup({plan:from});assert.equal((await x.current()).plan,from);const before=(await x.rows())[1];
 assert.equal((await x.update("Set plan",to)).code,204);assert.equal((await x.current()).plan,to);const after=(await x.rows())[1];delete after.presenceCheckedAt;delete before.presenceCheckedAt;assert.deepEqual(after,before);
 });
for(const id of ["A01","A02","A03","A04","A05","A06","A08","A09"]){
 test("E2E-R001-"+id+" signup",async()=>{
 const x=await setup(),email="sample@example.com";authUid="new";users.set("new",{email,emailVerified:id!=="A08"});
 const send=()=>x.api("/auth/signup","POST",{email:id==="A02"?"":id==="A03"?"bad":email,name:"Testing",adminName:"Sample",firebaseIdToken:token("new")});
 const responses=id==="A05"?await Promise.all([send(),send()]):[await send()];
 if(id==="A04"||id==="A09")responses.push(await send());
 const rows=(await x.rows()).filter(s=>s.email===email);console.log("SIGNUP",id,responses.map(r=>r.code),rows.length,rows[0]?.status);
 if(["A02","A03"].includes(id)){assert.equal(responses[0].code,400);assert.equal(rows.length,0);return;}
 assert.equal(rows.length,1);assert.equal(responses.filter(r=>r.code===200).length,1);
 if(responses.length>1)assert.ok(responses.some(r=>r.code===409));
 if(id==="A08")assert.equal(responses[0].data.verificationRequired,true);
 if(id==="A06")assert.equal((await x.api("/stores/"+rows[0].slug)).code,404);
 if(id==="A01"){assert.equal((await x.api("/owner/stores/"+rows[0].id,"PUT",{action:"Activate",plan:"Launch"},x.executive)).code,204);assert.equal((await x.login("new")).code,200);}
 });
}
for(const id of ["A01","A03","A04","A05","X02","X04"]){
 test("E2E-R004-"+id+" delegated session",async()=>{
 const x=await setup(),t=x.executive,get=v=>x.api("/owner/stores","GET",undefined,v);
 if(id==="A04"||id==="X02"){for(const v of [undefined,"invalid","a".repeat(63),"b".repeat(65)])assert.equal((await get(v)).code,401);return;}
 if(id==="A05"){assert.equal((await get((await x.login("a")).data.token)).code,401);assert.equal((await x.api("/admin/settings","GET",undefined,t)).code,401);return;}
 const t2=(await x.login("exec","owner")).data.token;
 if(id==="A03")x.db.db.exec("UPDATE auth_sessions SET expires_at=0");else await x.api("/auth/owner/logout","POST",{},t);
 assert.equal((await get(t)).code,401);if(id!=="A03")assert.equal((await get(t2)).code,200);
 });
}
test.after(()=>{globalThis.fetch=realFetch;});for(const [id,key,payload] of [
 ["016","profile",{name:"Review account"}],["005","fees",{name:"Launch",fee:2500}],["013","google",{clientId:"isolated-test.apps.googleusercontent.com"}],["002","global-markets",{}]
]){
 test("EXE-R"+id+" persisted write and fresh session",async()=>{
 const x=await setup(),url="/owner/"+key,request=(v,t=x.executive)=>x.api(url,v?"PUT":"GET",v,t);
 const before=await request();assert.equal(before.code,200);
 if(id==="002")Object.assign(payload,before.data.find(m=>m.country==="PK"),{registrationOpen:false});
 const bad=await request(id==="016"?{name:" "}:id==="005"?{name:"Bad",fee:-1}:id==="013"?{clientId:"invalid"}:{country:"ZZ"});
 assert.ok([400,404,409].includes(bad.code),String(bad.code));
 const written=await request(payload);assert.ok([200,204].includes(written.code),"write "+written.code);
 const second=(await x.login("exec","owner")).data.token;const after=(await request(undefined,second)).data;
 if(id==="016"){assert.equal(after.name,payload.name);for(const n of [1,99,100,101])assert.equal((await request({name:"a".repeat(n)})).code,n<=100?200:400);}
 if(id==="005"){assert.equal(after.find(p=>p.name==="Launch").fee,2500);for(const name of ["Momentum","Scale","Apex"])assert.equal((await request({name,fee:3000})).code,200);}
 if(id==="013"){assert.equal(after.clientId,payload.clientId);assert.equal((await request({clientId:""})).code,200);assert.equal((await request()).data.clientId,"");}
 if(id==="002"){assert.equal(after.find(m=>m.country==="PK").registrationOpen,false);assert.equal((await x.current()).status,"Active");assert.equal((await request({...payload,registrationOpen:true})).code,200);assert.equal((await request()).data.find(m=>m.country==="PK").registrationOpen,true);}
 });
}
for(const id of ["A01","A02","A04","A05","A06","A07"]){
 test("E2E-R002-"+id+" isolated identity",async()=>{
 const x=await setup();let uid=id==="A02"?"a":id==="A05"?"absent":id==="A07"?"revoked":"exec";
 authUid=uid;
 const res=await x.api("/auth/owner/login","POST",id==="A06"?{}:{firebaseIdToken:token(uid,["A01","A02"].includes(id)?"google.com":"password")});
 if(["A01","A04"].includes(id)){assert.equal(res.code,200);assert.equal((await x.api("/owner/access","GET",undefined,res.data.token)).data.primary,false);}
 else {assert.ok([400,401,403].includes(res.code),String(res.code));assert.equal(res.data.token,undefined);}
 });
}
test("EXE-R010 missing provider credentials",async()=>{const x=await setup();const r=await x.api("/owner/ai-provider","POST",{},x.executive);console.log("AIPROBE",r.code,Object.keys(r.data));assert.ok(r.code>=400||r.data.configured===false);});
test("EXE-R012 activity filter and logout",async()=>{const x=await setup();const t=(await x.login("exec","owner")).data.token;await x.api("/auth/owner/logout","POST",{},t);const r=await x.api("/owner/activity-history?role=executive","GET",undefined,x.executive);assert.equal(r.code,200);assert.ok(r.data.rows.some(row=>JSON.stringify(row).includes("Logout")));});
test("EXE-R008 template catalog",async()=>{const x=await setup();const r=await x.api("/owner/templates","GET",undefined,x.executive);assert.equal(r.code,200);console.log("TEMPLATES",Object.entries(r.data).map(([k,v])=>[k,v?.length]).slice(0,10));});
test("EXE-R006-T02 regional manual gateway configuration persisted",async()=>{
 const x=await setup(),url="/owner/payment-methods",get=()=>x.api(url,"GET",undefined,x.executive),methods=(await get()).data;
 const item=methods.find(m=>m.kind==="bank");assert.ok(item);
 Object.assign(item,{enabled:true,country:"PK",accountName:"Fixture",accountNumber:"000000"});
 const r=await x.api(url,"PUT",{methods},x.executive);assert.equal(r.code,200);
 assert.equal((await get()).data.find(m=>m.kind===item.kind).enabled,true);
});
test("EXE-R007-T01 X02 X03 price precision and range",async()=>{
 const x=await setup(),url="/owner/custom-domains";
 for(const fee of [0,0.01,10000000,10000000.01,1.005]){
 const r=await x.api(url,"PUT",{action:"Price",fee},x.executive);
 assert.equal(r.code,[0.01,10000000].includes(fee)?200:400);
 if(r.code===200)assert.equal((await x.api(url,"GET",undefined,x.executive)).data.fee,fee);
 }
});
test("EXE-R008-T01 T02 T03 duplicate publish retire",async()=>{
 const x=await setup(),url="/owner/templates",get=async()=>(await x.api(url,"GET",undefined,x.executive)).data.catalog,put=b=>x.api(url,"PUT",b,x.executive);
 const rows=await get();assert.equal(rows.length,200);assert.equal(new Set(rows.map(t=>t.id)).size,200);
 assert.equal((await put({action:"Duplicate",id:rows[0].id})).code,200);
 const dup=(await get()).find(t=>!rows.some(r=>r.id===t.id));assert.equal(dup.published,false);
 for(const published of [true,false]){assert.equal((await put({action:"Visibility",id:dup.id,published})).code,200);assert.equal((await get()).find(t=>t.id===dup.id).published,published);}
});
test("EXE-R014-T01 diagnostics and tenant denial",async()=>{
 const x=await setup();const h=await x.api("/owner/system-health","GET",undefined,x.executive);assert.equal(h.code,200);assert.ok(h.data.live&&h.data.quota&&h.data.checkedAt);assert.equal(h.data.history,null);
 x.db.db.exec("CREATE TABLE IF NOT EXISTS service_health(id INTEGER PRIMARY KEY,status TEXT,reason TEXT,checked_at TEXT,incidents INTEGER,recoveries INTEGER);INSERT INTO service_health(id,status,reason,checked_at,incidents,recoveries) VALUES(1,'ok','fixture','2026-12-14',2,1)");
 const next=await x.api("/owner/system-health","GET",undefined,x.executive);assert.equal(next.data.history.incidents,2);assert.equal(next.data.history.recoveries,1);
});
test("E2E-R004-A06 delegated revocation at account boundary",async()=>{
 const x=await setup();assert.equal((await x.login("revoked","owner")).code,401);
 const t=(await x.login("exec","owner")).data.token;await x.api("/auth/owner/logout","POST",{},t);
 assert.equal((await x.api("/owner/access","GET",undefined,t)).code,401);
});

for(const [id,route] of Object.entries({"002":"global-markets","003":"platform-support","004":"channel-requests","005":"fees","006":"payment-gateway","007":"custom-domains","008":"templates","009":"app-marketplace","010":"ai-provider","012":"presence","014":"system-health","016":"profile","001":"stores","013":"google"})){
 test("EXE-R"+id+" independent concurrent reads and reauthentication",async()=>{
 const x=await setup(),url="/owner/"+route;
 const other=(await x.login("exec","owner")).data.token;
 const get=t=>x.api(url,"GET",undefined,t);
 const responses=await Promise.all([get(x.executive),get(other),get(x.executive)]);
 for(const r of responses)assert.equal(r.code,200);
 for(const t of [undefined,"wrong", "x".repeat(65)])assert.equal((await get(t)).code,401);
 await x.api("/auth/owner/logout","POST",{},other);assert.equal((await get(other)).code,401);
 assert.equal((await get(x.executive)).code,200);
 });
}
