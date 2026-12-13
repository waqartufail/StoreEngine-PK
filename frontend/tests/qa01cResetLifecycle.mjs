import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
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
async function test(id,fn){try{const result=await fn();report(id,result?.status||"Passed",result?.detail||result);}catch(e){report(id,"Failed",String(e.message).split("\n")[0].slice(0,180));}}
let code,prior,completed=false;
try{
 const seed=await create(email,old),second=await create(other,otherOld);
 assert.equal(seed.status,200);assert.equal(second.status,200);
 prior=await sign(email,old);assert.equal(prior.status,200);
 await test("T01",async()=>{const a=await reqReset(email),b=await reqReset(unknown);assert.deepEqual(a,b);const codes=await codeList();const row=codes.find(c=>c.email===email&&c.requestType==="PASSWORD_RESET");assert.ok(row);assert.ok(!codes.some(c=>c.email===unknown));code=row.oobCode;assert.ok(code);return "Actual isolated emulator: same generic response; eligible identity receives generated reset code and unknown identity does not. Email delivery intentionally disabled.";});
 await test("A04",async()=>{assert.ok(code);const check=await reset(code);assert.equal(check.status,200);assert.equal(check.data.email,email);await new Promise(r=>setTimeout(r,1200));assert.equal((await reset(code,next)).status,200);assert.equal((await sign(email,old)).status,400);assert.equal((await sign(email,next)).status,200);completed=true;return "Real emulator reset code verified and consumed; old password rejected and new password accepted.";});
 await test("A06",async()=>{assert.ok(completed);const r=await reset(code,pass());assert.equal(r.status,400);assert.match(r.data.error.message,/INVALID_OOB_CODE|EXPIRED_OOB_CODE/);assert.equal((await sign(email,next)).status,200);return "Consumed reset code rejected on replay; successful new password unchanged.";});
 await test("X01",async()=>{await reqReset(other);const row=(await codeList()).find(c=>c.email===other&&c.requestType==="PASSWORD_RESET");assert.ok(row);assert.equal((await reset(row.oobCode,otherNew)).status,200);assert.equal((await sign(other,otherOld)).status,400);assert.equal((await sign(other,otherNew)).status,200);assert.equal((await sign(email,next)).status,200);assert.equal((await sign(email,otherNew)).status,400);return "Independent second account reset persists in fresh requests, old password denied, first account unaffected.";});
 await test("A05",async()=>{const r=await reset("invalid-fixture-code",pass());assert.equal(r.status,400);assert.match(r.data.error.message,/INVALID_OOB_CODE|EXPIRED_OOB_CODE/);return {status:"Partial",detail:"Invalid code rejected; official emulator does not model elapsed OOB expiry. Real time-expired code not tested."};});
 await test("A07",async()=>{await reqReset(other);const row=(await codeList()).find(c=>c.email===other&&c.requestType==="PASSWORD_RESET");assert.ok(row);const weak=await reset(row.oobCode,"x");assert.equal(weak.status,400);assert.match(weak.data.error.message,/WEAK_PASSWORD/);assert.equal((await sign(other,otherNew)).status,200);return {status:"Blocked",detail:"Weak password rejected and current password retained, but provider-hosted confirmation form not available in emulator; mismatched confirmation not tested."};});
 await test("T02",async()=>{assert.ok(completed);const r=await call("lookup",{idToken:prior.data.idToken});const fresh=await sign(email,next);assert.equal(fresh.status,200);return {status:"Partial",detail:"Valid and consumed code assertions verified. Prior emulator ID-token lookup HTTP "+r.status+"; elapsed code expiry and live Buildzy session behavior remain unverified."};});
}catch(e){report("SETUP","Failed",String(e.message).split("\n")[0].slice(0,180));}
finally{if(failures)process.exitCode=1;}
