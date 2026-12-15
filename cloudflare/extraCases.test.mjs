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
 const initial={...seed(),origin,executive:{email:"executive@example.com",identity},executives:[{email:"limited@example.com",status:"Active",permissions:[]}],stores:[a,b],nextStore:3,nextProduct:1,nextOrder:1};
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
async function team(){
 const x=await setup(),email="newmember@example.com";
 users.set("newmember",{email,emailVerified:true});authUid="newmember";
 const call=(p,m,b,t=x.executive)=>x.api("/owner/"+p,m,b,t);
 const add=(v=email,t)=>call("executives","POST",{email:v,firebaseIdToken:token("newmember")},t);
 const list=async()=> (await call("executive-directory","GET")).data;
 return {...x,add,list,email,call};
}
test("EXE-R011 T01 X01 X02 assign only requested permission and verify in second session",async()=>{
 const x=await team();const initial=await x.list();
 for(const email of ["","wrong","other@example.com"])assert.ok([400,403].includes((await x.add(email)).code));
 assert.deepEqual(await x.list(),initial);assert.equal((await x.add()).code,200);
 assert.equal((await x.call("executive-permissions","PUT",{email:x.email,permissions:["plans.manage"],confirm:true})).code,200);
 const session=(await x.login("newmember","owner")).data.token;
 const grants=(await x.call("access","GET",null,session)).data;
 assert.equal(grants.primary,false);assert.deepEqual(grants.permissions,["plans.manage"]);
 const fresh=(await x.login("exec","owner")).data.token;
 const list=(await x.call("executive-directory","GET",null,fresh)).data;assert.equal(list.length,initial.length+1);assert.deepEqual(list.find(r=>r.email===x.email).permissions,["plans.manage"]);
});
test("EXE-R011 C02 T02 restricted role and suspension",async()=>{
 const x=await team();await x.add();const t=(await x.login("newmember","owner")).data.token;
 for(const path of ["executive-directory","backups","regional-custom-domains","payment-methods"])assert.equal((await x.call(path,"GET",null,t)).code,403);
 assert.equal((await x.call("executive-directory","GET",null,(await x.login("a")).data.token)).code,401);
 assert.equal((await x.call("executive-status","PUT",{email:x.email,status:"Suspended",confirm:true})).code,200);
 assert.equal((await x.call("access","GET",null,t)).code,401);assert.equal((await x.login("newmember","owner")).code,401);
});
test("EXE-R011 X04 T03 concurrent duplicate membership and audit",async()=>{
 const x=await team(),t=(await x.login("exec","owner")).data.token;authUid="newmember";
 const out=await Promise.all([x.add(),x.add(x.email,t)]);console.log("DUPLICATE",out.map(o=>o.code));assert.equal((await x.list()).filter(r=>r.email===x.email).length,1);assert.equal(out.filter(o=>o.code===200).length,1);
 const audit=await x.call("audit","GET");console.log("AUDIT",audit.code,Object.keys(audit.data));assert.equal(audit.code,200);assert.ok(audit.data.rows.some(r=>r.action.includes("executives")&&r.outcome==="Rejected"));
});
test("EXE-R007 T04 regional domain list and cleanup confirmation",async()=>{
 const x=await setup();const path="/owner/regional-custom-domains";
 assert.equal((await x.api(path,"GET",null,x.executive)).code,200);assert.equal((await x.api(path,"PUT",{action:"RegionalCleanup",shopId:1,requestId:"missing",confirmCleanup:false},x.executive)).code,409);
});

import {securitySettings,totp} from "./portalSecurity.mjs";function decode(s){const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";let a=0,n=0,out=[];for(const c of s){a=(a<<5)|alphabet.indexOf(c);n+=5;if(n>=8){n-=8;out.push((a>>n)&255);}}return Uint8Array.from(out);}
async function enroll(env,s){const setup=await securitySettings(env,s,{action:"begin"},"POST","");const secret=decode(setup.secret),step=Math.floor(Date.now()/30000),code=await totp(secret,step);const r=await securitySettings(env,s,{action:"enable",revision:setup.revision,code},"POST","");assert.equal(r.recoveryCodes.length,10);return {secret,step,codes:r.recoveryCodes};}

test("EXE-R011 T02 secondary MFA followed by revocation",async()=>{
 const x=await team();x.env.PORTAL_MFA_ENCRYPTION_SECRET=crypto.randomUUID();await x.add();
 const t=(await x.login("newmember","owner")).data.token;assert.ok(t);
 const {secret,step}=await enroll(x.env,{role:"executive",store_id:null,session_version:x.email});
 const q=await x.login("newmember","owner");assert.ok(q.data.mfaRequired&&!q.data.token);
 const done=await x.api("/auth/owner/mfa","POST",{challenge:q.data.challenge,code:await totp(secret,step+1)});
 assert.equal(done.code,200);const user=done.data.token;
 assert.equal((await x.call("payment-methods","GET",null,user)).code,403);
 assert.equal((await x.call("executive-status","PUT",{email:x.email,status:"Suspended",confirm:true})).code,200);
 assert.equal((await x.call("access","GET",null,user)).code,401);assert.equal((await x.login("newmember","owner")).code,401);
});
for(const [id,url] of Object.entries({"002":"global-markets","003":"platform-support","004":"channel-requests","005":"fees","006":"payment-gateway","007":"custom-domains","008":"templates","009":"app-marketplace","010":"ai-provider","012":"presence","014":"system-health","016":"profile","001":"stores","013":"google"})){
 test("EXE-R"+id+" C02 X01 X04 separate Executive session and tenant access",async()=>{
 const x=await team(),t=(await x.login("exec","owner")).data.token,get=token=>x.api("/owner/"+url,"GET",null,token);
 const results=await Promise.all([get(x.executive),get(t),get(t)]);assert.ok(results.every(r=>r.code===200));
 for(const uid of ["a","b"]){const admin=(await x.login(uid)).data.token;assert.ok(admin);assert.equal((await get(admin)).code,401);}
 const denied=await get(undefined);assert.equal(denied.code,401);assert.equal((await get(x.executive)).code,200);
 });
}
for(const key of ["profile","google","custom-domains","fees","global-markets","templates"]){
 test("Reopen after competing writes "+key,async()=>{
 const x=await team(),session=(await x.login("exec","owner")).data.token,req=(t,b)=>x.call(key,b?"PUT":"GET",b,t),initial=(await req(x.executive)).data;
 const body=n=>key==="profile"?{name:"Name "+n}:key==="google"?{clientId:"client"+n+".apps.googleusercontent.com"}:key==="custom-domains"?{action:"Price",fee:n}:key==="fees"?{name:"Launch",fee:1000+n}:key==="global-markets"?{...initial.find(r=>r.country==="PK"),registrationOpen:false}:{action:"Price",id:initial.catalog[0].id,fee:n};
 const rr=await Promise.all([req(session,body(42)),req(x.executive,body(42))]);assert.ok(rr.some(r=>r.code===200));assert.ok(rr.every(r=>[200,409].includes(r.code)));
 const after=(await req(session)).data;assert.notDeepEqual(after,initial);assert.deepEqual((await req(x.executive)).data,after);
 });
}
