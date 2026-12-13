import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {readFile} from "node:fs/promises";
import worker from "../../cloudflare/worker.mjs";
import {seed,hash,store} from "../../checkout-service/engine.mjs";
import {requestPasswordReset} from "../local/passwordRecovery.mjs";
const root="http://127.0.0.1:9099",project="demo-buildzy-qa",key="demo-buildzy-qa";
const pass=()=> "Qa9!"+randomBytes(24).toString("hex");
const email="reset-fixture@example.test",other="independent-fixture@example.test",unknown="unknown@example.test";
const old=pass(),next=pass(),otherOld=pass(),otherNew=pass();
let failures=0;
function report(id,status,detail){console.log("QA01C_LIFECYCLE "+JSON.stringify({id,status,detail}));if(status==="Failed")failures++;}
async function call(action,body){const r=await fetch(root+"/identitytoolkit.googleapis.com/v1/accounts:"+action+"?key="+key,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});return {status:r.status,data:await r.json()};}
const sign=(email,password)=>call("signInWithPassword",{email,password,returnSecureToken:true});
const create=(email,password)=>call("signUp",{email,password,returnSecureToken:true});
const codeList=async()=>{const r=await fetch(root+"/emulator/v1/projects/"+project+"/oobCodes");assert.equal(r.status,200);return (await r.json()).oobCodes||[];};
const reset=(oobCode,newPassword)=>call("resetPassword",{oobCode,...(newPassword===undefined?{}:{newPassword})});
const reqReset=email=>requestPasswordReset(email,{apiKey:key,fetcher:async(url,options)=>{const u=new URL(url);assert.equal(u.hostname,"identitytoolkit.googleapis.com");return fetch(root+"/identitytoolkit.googleapis.com"+u.pathname+u.search,options);}});
async function test(id,fn){try{const result=await fn();report(id,result?.status||"Passed",result?.detail||result);}catch(e){report(id,"Failed",String(e.message).replace(/\s+/g," ").slice(0,220));}}

// Real Worker with in-memory D1, provider token lookup routed only to the local emulator.
class Stmt{constructor(db,sql,args=[]){this.db=db;this.sql=sql;this.args=args;}bind(...args){return new Stmt(this.db,this.sql,args);}async first(){return this.db.prepare(this.sql).get(...this.args)??null;}async all(){return {results:this.db.prepare(this.sql).all(...this.args)};}async run(){return {meta:this.db.prepare(this.sql).run(...this.args)};}}
class D1{constructor(){this.db=new DatabaseSync(":memory:");}prepare(sql){return new Stmt(this.db,sql);}async batch(stmts){this.db.exec("BEGIN IMMEDIATE");try{const out=stmts.map(s=>/^\s*SELECT\b/i.test(s.sql)?{results:s.db.prepare(s.sql).all(...s.args)}:{meta:s.db.prepare(s.sql).run(...s.args),results:[]});this.db.exec("COMMIT");return out;}catch(e){this.db.exec("ROLLBACK");throw e;}}}
const db=new D1(),origin="https://storeengine-qa-web.pages.dev",workerHost="https://storeengine-api.test",realFetch=globalThis.fetch;
const env={DB:db,PAGES_ORIGIN:origin,BOOTSTRAP_TOKEN:"fixture-only",FIREBASE_PROJECT_ID:project,FIREBASE_API_KEY:key,CUSTOM_DOMAIN_API_HOST:"storeengine-api.test",PORTAL_MFA_ENCRYPTION_SECRET:"fixture-only-32-character-secret",PORTAL_AUDIT_SIGNING_SECRET:"fixture-only-audit-secret-32-chars"};
async function workerCall(path,method="GET",body,token){const headers={Origin:origin,"X-NW-Request":"portal",...(body?{"Content-Type":"application/json"}:{}),...(token?{Authorization:"Bearer "+token}:{})};const res=await worker.fetch(new Request(workerHost+path,{method,headers,body:body?JSON.stringify(body):undefined}),env);return {status:res.status,data:res.status===204?null:await res.json()};}
async function workerSetup(priorToken){db.db.exec(await readFile(new URL("../../cloudflare/schema.sql",import.meta.url),"utf8"));globalThis.fetch=async(url,options)=>{const u=new URL(typeof url==="string"?url:url.url);if(u.hostname==="identitytoolkit.googleapis.com"){const res=await realFetch(root+"/identitytoolkit.googleapis.com"+u.pathname+u.search,options);if(!res.ok)return res;const data=await res.json();for(const user of data.users||[])user.emailVerified=true;return Response.json(data,{status:res.status});}return realFetch(url,options);};
const shop=store(1,"Reset fixture","Fixture","merchant@example.test",await hash("fixture-merchant-password"),"reset-fixture");shop.status="Active";shop.plan="Lifetime";const data={...seed(),origin,executive:{email,identity:await hash("fixture-only-password")},executives:[],stores:[shop],nextStore:2};
const boot=await workerCall("/internal/bootstrap","POST",data,"fixture-only");assert.equal(boot.status,200,"Worker bootstrap HTTP "+boot.status+" "+String(boot.data?.message||""));assert.equal((await workerCall("/health")).data.initialized,true,"Fixture workspace initialization");
const login=await workerCall("/api/auth/owner/login","POST",{firebaseIdToken:priorToken});assert.equal(login.status,200,"Worker initial login HTTP "+login.status+" "+String(login.data?.message||""));assert.ok(login.data.token);assert.equal((await workerCall("/api/owner/access","GET",undefined,login.data.token)).status,200);return login.data.token;}

let code,prior,completed=false,buildzyPrior;
try{
 const seed=await create(email,old),second=await create(other,otherOld);
 assert.equal(seed.status,200);assert.equal(second.status,200);
 prior=await sign(email,old);assert.equal(prior.status,200);
 buildzyPrior=await workerSetup(prior.data.idToken);
 await test("T01",async()=>{const a=await reqReset(email),b=await reqReset(unknown);assert.deepEqual(a,b);const codes=await codeList();const row=codes.find(c=>c.email===email&&c.requestType==="PASSWORD_RESET");assert.ok(row);assert.ok(!codes.some(c=>c.email===unknown));code=row.oobCode;assert.ok(code);return "Actual isolated emulator: same generic response; eligible identity receives generated reset code and unknown identity does not. Email delivery intentionally disabled.";});
 await test("A04",async()=>{assert.ok(code);const check=await reset(code);assert.equal(check.status,200);assert.equal(check.data.email,email);await new Promise(r=>setTimeout(r,1200));assert.equal((await reset(code,next)).status,200);assert.equal((await sign(email,old)).status,400);assert.equal((await sign(email,next)).status,200);completed=true;return "Real emulator reset code verified and consumed; old password rejected and new password accepted.";});
 await test("A06",async()=>{assert.ok(completed);const r=await reset(code,pass());assert.equal(r.status,400);assert.match(r.data.error.message,/INVALID_OOB_CODE|EXPIRED_OOB_CODE/);assert.equal((await sign(email,next)).status,200);return "Consumed reset code rejected on replay; successful new password unchanged.";});
 await test("X01",async()=>{await reqReset(other);const row=(await codeList()).find(c=>c.email===other&&c.requestType==="PASSWORD_RESET");assert.ok(row);assert.equal((await reset(row.oobCode,otherNew)).status,200);assert.equal((await sign(other,otherOld)).status,400);assert.equal((await sign(other,otherNew)).status,200);assert.equal((await sign(email,next)).status,200);assert.equal((await sign(email,otherNew)).status,400);return "Independent second account reset persists in fresh requests, old password denied, first account unaffected.";});
 await test("A05",async()=>{const r=await reset("invalid-fixture-code",pass());assert.equal(r.status,400);assert.match(r.data.error.message,/INVALID_OOB_CODE|EXPIRED_OOB_CODE/);return {status:"Partial",detail:"Invalid code rejected; official emulator does not model elapsed OOB expiry. Real time-expired code not tested."};});
 await test("A07",async()=>{await reqReset(other);const row=(await codeList()).find(c=>c.email===other&&c.requestType==="PASSWORD_RESET");assert.ok(row);const weak=await reset(row.oobCode,"x");assert.equal(weak.status,400);assert.match(weak.data.error.message,/WEAK_PASSWORD/);assert.equal((await sign(other,otherNew)).status,200);return {status:"Blocked",detail:"Weak password rejected and current password retained, but provider-hosted confirmation form not available in emulator; mismatched confirmation not tested."};});
 await test("T02",async()=>{assert.ok(completed);const r=await call("lookup",{idToken:prior.data.idToken});assert.equal(r.status,400);const fresh=await sign(email,next);assert.equal(fresh.status,200);const staleLogin=await workerCall("/api/auth/owner/login","POST",{firebaseIdToken:prior.data.idToken});assert.equal(staleLogin.status,401);const after=await workerCall("/api/owner/access","GET",undefined,buildzyPrior);const newLogin=await workerCall("/api/auth/owner/login","POST",{firebaseIdToken:fresh.data.idToken});assert.equal(newLogin.status,200);assert.ok(newLogin.data.token);assert.equal((await workerCall("/api/owner/access","GET",undefined,newLogin.data.token)).status,200);if(after.status!==401)return {status:"Failed",detail:"Security regression: previous Buildzy session remains authorized after actual emulator password reset and Firebase token revocation (HTTP "+after.status+"). Fresh password works; stale Firebase login denied."};return {status:"Partial",detail:"Previous Buildzy session denied after reset; fresh login passed; elapsed provider OOB expiry remains unverified."};});
}catch(e){report("SETUP","Failed",String(e.message).split("\n")[0].slice(0,180));}
finally{globalThis.fetch=realFetch;db.db.close();if(failures)process.exitCode=1;}
