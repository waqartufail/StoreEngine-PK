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
const users=new Map([["exec",{email:"executive@example.com",emailVerified:true}],["a",{email:"alpha@example.com",emailVerified:true}],["b",{email:"peer42@example.test",emailVerified:true}]]);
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
 const a=fixture(1,"QA02 Alpha","alpha@example.com","qa02-alpha",overrides),b=fixture(2,"QA02 Beta","peer42@example.test","qa02-beta");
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

const root="http://127.0.0.1:9099",pw=crypto.randomUUID();
const auth=async(path,body)=>{const res=await realFetch(root+"/identitytoolkit.googleapis.com/v1/accounts:"+path+"?key=demo",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const data=await res.json();if(!res.ok)console.log("STAGE",path,res.status,String(data.error?.message).split(" ")[0].slice(0,48));return data;};
const x=await setup();x.env.FIREBASE_PROJECT_ID="demo-buildzy";
globalThis.fetch=async(u,o)=>{assert.equal(new URL(u).hostname,"identitytoolkit.googleapis.com");return realFetch(root+"/identitytoolkit.googleapis.com"+new URL(u).pathname+"?key=demo",o);};
const sink=async()=> (await (await realFetch(root+"/emulator/v1/projects/demo-buildzy/oobCodes")).json()).oobCodes||[];
async function verify(email,idToken){await auth("sendOobCode",{requestType:"VERIFY_EMAIL",idToken});const code=(await sink()).find(r=>r.email===email)?.oobCode;assert.ok(code);const z=await auth("update",{oobCode:code});assert.ok(z.email);}
async function signin(email,password=pw){return (await auth("signInWithPassword",{email,password,returnSecureToken:true})).idToken;}
const login=(firebaseIdToken,role="owner")=>x.api("/auth/"+role+"/login","POST",{firebaseIdToken});
const reg=(email,firebaseIdToken)=>x.api("/auth/signup","POST",{name:"Alpha test",adminName:"Alex",email,firebaseIdToken,businessCountry:"PK"});
test("R001 A01 A06 T01 mailbox verify activation and administrator sign in",async()=>{
 const email="fresh@example.test",r=await auth("signUp",{email,password:pw,returnSecureToken:true});assert.ok(r.idToken);
 assert.equal((await reg(email,r.idToken)).code,200);const before=(await x.rows()).filter(t=>t.email===email);assert.equal(before.length,1);assert.equal(before[0].status,"AwaitingVerification");
 assert.equal((await x.api("/stores/"+before[0].slug)).code,404);
 const denied=await login(r.idToken,"admin");console.log("BEFORE",denied.code);assert.ok(!denied.data.token);
 await verify(email,r.idToken);const fresh=await signin(email);const after=await login(fresh,"admin");assert.equal(after.code,200);const at=after.data.token;const check=async path=>(await x.api(path,"GET",null,at)).code;
const dashboard=await check("/admin/overview");console.log("STAGE dashboard",dashboard);assert.ok([401,403,404,409].includes(dashboard));assert.equal(await check("/admin/plans"),200);assert.equal(await check("/admin/overview"),401);
 const checks=await Promise.all(["/owner/stores","/admin/products","/admin/orders","/admin/plans","/admin/settings","/stores/"+before[0].slug].map(check));console.log("POSTVERIFY checks",checks.join());
assert.equal(checks[0],401);assert.ok([401,403,404].includes(checks[5]));assert.ok([401,403,404,409].includes(checks[1]));assert.ok([401,403,404,409].includes(checks[2]));
 const tenantB=await auth("signUp",{email:"peer42@example.test",password:pw,returnSecureToken:true});await verify("peer42@example.test",tenantB.idToken);const bt=await login(await signin("peer42@example.test"),"admin");
 console.log("STAGE peer",bt.code);assert.equal(bt.code,200);const blocked=await x.api("/owner/stores/"+before[0].id,"PUT",{action:"Activate",plan:"Launch"},bt.data.token);console.log('STAGE denied',blocked.code);assert.ok([401,403].includes(blocked.code));
 const row=(await x.rows()).find(t=>t.email===email);assert.equal((await x.api("/owner/stores/"+row.id,"PUT",{action:"Activate",plan:"Launch"},x.executive)).code,204);
 const adm=await login(fresh,"admin");const settings=await x.api("/admin/settings","GET",null,adm.data.token);console.log("STAGE final",adm.code,settings.code,await Promise.all(["/admin/overview","/admin/orders"].map(async path=>(await x.api(path,"GET",null,adm.data.token)).code)));assert.ok(!JSON.stringify(settings.data).includes("qa02-beta"));assert.equal((await x.api("/admin/overview","GET",null,adm.data.token)).code,200);assert.equal((await x.api("/admin/orders","GET",null,adm.data.token)).code,200);assert.equal(adm.code,200);assert.equal((await x.api("/admin/settings","GET",null,adm.data.token)).code,200);
});
test("R001 A05 A09 concurrent signups and response loss",async()=>{
 const email="race@example.test",pair=await Promise.all([1,2].map(()=>auth("signUp",{email,password:pw,returnSecureToken:true})));assert.equal(pair.filter(r=>r.idToken).length,1);
 const t=pair.find(r=>r.idToken).idToken;const rr=await Promise.all([reg(email,t),reg(email,t)]);assert.equal(rr.filter(r=>r.code===200).length,1);
 assert.equal((await reg(email,t)).code,409);assert.equal((await x.rows()).filter(r=>r.email===email).length,1);
});
test("R002 A04 A05 password fallback and EXE-R016 reset",async()=>{
 const email="executive@example.com";const user=await auth("signUp",{email,password:pw,returnSecureToken:true});await verify(email,user.idToken);
 assert.ok(!await signin(email,crypto.randomUUID()));const id=await signin(email);const s=await login(id);assert.equal(s.code,200);assert.equal((await x.api("/owner/access","GET",null,s.data.token)).data.primary,true);
 await auth("sendOobCode",{requestType:"PASSWORD_RESET",email});const code=(await sink()).find(r=>r.email===email&&r.requestType==="PASSWORD_RESET")?.oobCode;assert.ok(code);const password=crypto.randomUUID();
 assert.equal((await x.api("/auth/password-reset-complete","POST",{action:"complete",code,password,confirmation:password})).code,200);
 assert.equal((await x.api("/owner/access","GET",null,s.data.token)).code,401);assert.ok(await signin(email,password));assert.ok(!await signin(email));
});
for(const [id,email,allowed] of [["A01","limited@example.com",true],["A02","stranger@example.com",false]]){
 test("R002 Google emulator "+id,async()=>{
 const postBody=new URLSearchParams({providerId:"google.com",id_token:JSON.stringify({sub:id,email,email_verified:true})}).toString();
 const r=await auth("signInWithIdp",{postBody,requestUri:"http://localhost",returnSecureToken:true});assert.ok(r.idToken);
 const s=await login(r.idToken);assert.equal(s.code,allowed?200:401);
 if(allowed)assert.equal((await x.api("/owner/access","GET",null,s.data.token)).data.primary,false);else assert.ok(!s.data.token);
 });
}
