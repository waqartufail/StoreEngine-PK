import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {chromium} from "playwright-core";
const base="https://storeengine-qa-web.pages.dev",suffix=process.env.GITHUB_RUN_ID+"-"+process.env.GITHUB_RUN_ATTEMPT;
let key,browser,disposable,failed=false;
const report=(id,status,detail)=>{console.log("QA_AUTH_RESULT "+JSON.stringify({id,status,detail}));if(status==="Failed")failed=true;};
async function api(path,method="GET",body,token){const r=await fetch(base+"/api"+path,{method,headers:{Origin:base,"X-NW-Request":"portal",...(body?{"Content-Type":"application/json"}:{}),...(token?{Authorization:"Bearer "+token}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(25000)});return {status:r.status,data:await r.json().catch(()=>null)};}
async function fb(action,body){const r=await fetch("https://identitytoolkit.googleapis.com/v1/accounts:"+action+"?key="+encodeURIComponent(key),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(25000)});return {status:r.status,data:await r.json().catch(()=>null)};}
async function test(id,fn){try{report(id,"Passed",await fn());}catch(e){report(id,"Failed",String(e.message).split("\n")[0].slice(0,160));}}
async function login(email,password,provider,fn){const p=await browser.newPage();try{await p.goto(base+"/executive.html");await p.getByRole("heading",{name:"Executive sign in",exact:true}).waitFor();await p.locator('input[name="email"]').fill(email);await p.locator('input[name="password"]').fill(password);const pending=p.waitForResponse(r=>r.request().method()==="POST"&&(provider?new URL(r.url()).pathname.endsWith(":signInWithPassword"):new URL(r.url()).pathname==="/api/auth/owner/login"),{timeout:30000});await p.getByRole("button",{name:"Sign in",exact:true}).click();return await fn(p,await pending);}finally{await p.close();}}
async function denied(p){assert.equal(await p.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith("storeengine.session.")&&k.endsWith(".owner")).length),0);assert.equal((await api("/owner/stores")).status,401);}
try{
const h=await api("/connection-health");assert.equal(h.status,200);assert.equal(h.data.environment,"qa");
const d=await api("/auth/owner/google");assert.equal(d.status,200);key=d.data.firebaseApiKey;
const g=await fb("createAuthUri",{providerId:"google.com",continueUri:"https://buildzy-qa.firebaseapp.com/__/auth/handler"});assert.equal(g.status,200);
const match=new URL(g.data.authUri).searchParams.get("client_id")===d.data.clientId;
report("A01-QA-CONFIG",match?"Passed":"Failed",match?"Live QA OAuth client matches Firebase provider; fresh exchange not verified.":"Live QA still returns stale OAuth client.");
browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
const email="qa-exec-negative-"+suffix+"@example.com",password="Qa9!"+randomBytes(24).toString("hex");
const f=await fb("signUp",{email,password,returnSecureToken:true});assert.equal(f.status,200);disposable=f.data.idToken;assert.ok(disposable);
await test("A05-QA-NEGATIVE",()=>login(email,password+"incorrect",true,async(p,r)=>{assert.equal(r.status(),400);await p.getByText(/Check your email and password in Firebase Authentication/).waitFor();await denied(p);return "Incorrect password HTTP 400, safe browser error, no Executive session; disposable unprivileged QA identity.";}));
await test("A04-QA-ROLE-DENIAL",()=>login(email,password,false,async(p,r)=>{assert.equal(r.status(),401);assert.equal((await r.json()).token,undefined);await denied(p);return "Correct Firebase credentials without Executive grant denied HTTP 401.";}));
const e=process.env.BUILDZY_QA_EXECUTIVE_EMAIL,pw=process.env.BUILDZY_QA_EXECUTIVE_PASSWORD;
if(!e||!pw){report("A04-QA-POSITIVE","Blocked","Approved QA Executive credentials not configured.");report("A05-QA-EXECUTIVE","Blocked","Dedicated approved Executive account unavailable.");}
else {
let token;
try{await login(e,pw,false,async(p,r)=>{assert.equal(r.status(),200);const d=await r.json();if(d.mfaRequired&&!d.token){report("A04-QA-POSITIVE","Blocked","Password accepted; authorized MFA input required.");return;}token=d.token;assert.ok(token);assert.equal((await api("/owner/stores","GET",undefined,token)).status,200);await p.reload();assert.equal((await api("/owner/stores","GET",undefined,token)).status,200);report("A04-QA-POSITIVE","Passed","Approved password login and protected API after reload.");});}catch(e){report("A04-QA-POSITIVE","Failed","Authorized password assertion failed.");}finally{if(token)await api("/auth/owner/logout","POST",undefined,token).catch(()=>{});}
await test("A05-QA-EXECUTIVE",()=>login(e,pw+"incorrect",true,async(p,r)=>{assert.equal(r.status(),400);await p.getByText(/Check your email and password in Firebase Authentication/).waitFor();await denied(p);return "Dedicated Executive wrong password rejected with HTTP 400 and no session.";}));
}
report("A01-QA-FRESH","Blocked","Fresh authorized Google account exchange not available to runner.");
}catch(e){report("SETUP","Failed",String(e.message).split("\n")[0].slice(0,160));}
finally{if(disposable){const d=await fb("delete",{idToken:disposable}).catch(()=>({status:0}));report("CLEANUP",d.status===200?"Passed":"Failed","Disposable Firebase identity delete HTTP "+d.status);}await browser?.close();if(failed)process.exitCode=1;}
