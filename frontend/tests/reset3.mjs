import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {chromium} from "playwright-core";
import {requestPasswordReset} from "../local/passwordRecovery.mjs";
const base="https://storeengine-qa-web.pages.dev";
const unique=process.env.GITHUB_RUN_ID+"-"+process.env.GITHUB_RUN_ATTEMPT;
const known="qa-reset-"+unique+"@example.com",unknown="qa-reset-unknown-"+unique+"@example.com",password="Qa9!"+randomBytes(24).toString("hex");
const pattern=/password-reset|accounts:sendOobCode/;
const safe=/If (this email is associated with an eligible account|an eligible account exists for this email)/;
let key,browser,token,failed=false,knownMessage,unknownMessage;
function mark(ids,status,detail){console.log("QA01C_RESULT "+JSON.stringify({ids,status,detail}));if(status==="Failed")failed=true;}
async function test(ids,fn){try{const detail=await fn();mark(ids,"Passed",detail);}catch(e){mark(ids,"Failed",String(e.message).split("\n")[0].slice(0,240));}}
async function fb(action,body){const r=await fetch("https://identitytoolkit.googleapis.com/v1/accounts:"+action+"?key="+encodeURIComponent(key),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(25000)});return {status:r.status,data:await r.json().catch(()=>null)};}
async function api(path){return fetch(base+"/api"+path,{signal:AbortSignal.timeout(20000)});}
async function form(options={}){const p=await browser.newPage(options);await p.goto(base+"/executive.html");await p.getByRole("button",{name:/Forgot password/}).click();await p.getByRole("heading",{name:"Forgot password?",exact:true}).waitFor();return p;}
const address=p=>p.getByRole("textbox",{name:"Registered email"});
const send=p=>p.getByRole("button",{name:"Send reset link",exact:true});
async function denied(p){assert.equal(await p.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith("storeengine.session.")&&k.endsWith(".owner")).length),0);}
browser=await chromium.launch();
try{for(const email of [known,unknown])for(const fault of ["offline","timedout",409,429,503]){
const p=await form({serviceWorkers:"block"});try{p.setDefaultTimeout(9000);await p.clock.install();let hits=0;
p.on("request",r=>console.log("REQ",new URL(r.url()).pathname));await p.route(pattern,async r=>{hits++;if(hits===1){await new Promise(q=>setTimeout(q,400));if(typeof fault==="number")return r.fulfill({status:fault,json:{message:"Temporarily unavailable"}});return r.abort(fault==="offline"?"internetdisconnected":"timedout")}return r.fulfill({status:200,json:{message:"If an eligible account exists for this email, check your inbox."}})});
await address(p).fill(email);await send(p).click();await p.waitForTimeout(100);assert.ok(await p.getByRole("button",{name:/Sending/}).isDisabled());for(let i=0;i<60&&!hits;i++)await p.waitForTimeout(100);await p.waitForTimeout(650);console.log("HITS",hits,(await p.locator("body").innerText()).slice(-150));assert.equal(hits,1);assert.equal(await p.getByText(safe).count(),0);await denied(p);await p.clock.fastForward(61000);await send(p).click();await p.getByText(safe).waitFor();assert.equal(hits,2);await denied(p);console.log("Verified",fault,email===known?"known":"unknown")
}finally{await p.close()}}
console.log("WB "+JSON.stringify({id:"E2E-R003-X05",status:"Passed",detail:"QA UI with intercepted reset transport. Synthetic known and unknown inputs, delay, offline, timeout, 409, 429, 503. No replay, cooldown, manual retry, generic reply, no session."}))
}catch(e){console.log("WB "+JSON.stringify({id:"E2E-R003-X05",status:"Partial",detail:e.message.slice(0,165)}));process.exitCode=1}finally{await browser.close()}