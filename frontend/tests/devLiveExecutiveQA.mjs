import assert from "node:assert/strict";
import {mkdir,writeFile} from "node:fs/promises";
import {chromium} from "playwright-core";
const base="https://storeengine-dev-web.pages.dev",slug="qa-auth-49133473804-1",email="buildzy-qa-admin-49133473804-1@example.com";
const results=[];let browser,token,failed=false;
function record(id,scenario,status,detail=""){const row={id,scenario,status,detail,environment:"DEV",slug,at:new Date().toISOString()};results.push(row);console.log("QA_RESULT "+JSON.stringify(row));}
async function step(id,scenario,fn){try{await fn();record(id,scenario,"Passed");}catch(e){failed=true;record(id,scenario,"Failed",String(e.message).split("\n")[0].slice(0,250));}}
async function api(path,method="GET",body,auth){const r=await fetch(base+"/api"+path,{method,headers:{Origin:base,"X-NW-Request":"portal",...(body?{"Content-Type":"application/json"}:{}),...(auth?{Authorization:"Bearer "+auth}:{})},body:body?JSON.stringify(body):undefined,redirect:"error",signal:AbortSignal.timeout(30000)});return {status:r.status,data:await r.json().catch(()=>null)};}
try{
 await mkdir("qa-evidence",{recursive:true});
 const h=await api("/connection-health");assert.equal(h.status,200);assert.equal(h.data.environment,"dev");assert.equal(h.data.initialized,true);
 await step("DEV-EXEC-001","Anonymous Executive store directory denied",async()=>assert.equal((await api("/owner/stores")).status,401));
 await step("DEV-EXEC-002","Invalid Executive session denied",async()=>assert.equal((await api("/owner/stores","GET",undefined,"invalid-qa-session")).status,401));
 await step("DEV-EXEC-003","Anonymous store lifecycle mutation denied",async()=>assert.equal((await api("/owner/stores/0","PUT",{action:"Suspend"})).status,401));
 await step("DEV-EXEC-004","Anonymous Admin account status change denied",async()=>assert.equal((await api("/owner/admin-status","PUT",{storeId:0,status:"Suspended",confirm:true})).status,401));
 await step("DEV-EXEC-005","Actual QA store catalog available",async()=>{const r=await api("/stores/"+slug);assert.equal(r.status,200);assert.ok(r.data);});
 const execEmail=process.env.BUILDZY_DEV_QA_EXECUTIVE_EMAIL,execPassword=process.env.BUILDZY_DEV_QA_EXECUTIVE_PASSWORD;
 if(!execEmail||!execPassword){for(const [id,s] of [["006","Executive login and registered stores list"],["007","Open exact QA store details"],["008","Suspend confirmation cancellation"],["009","Active store permanent deletion disabled"],["010","Return to registered stores"]])record("DEV-EXEC-"+id,s,"Blocked","Authorized DEV Executive credentials not configured");}
 else {
 browser=await chromium.launch({headless:true,args:["--no-sandbox"]});const page=await browser.newPage({viewport:{width:1280,height:900}});
 await step("DEV-EXEC-006","Executive login and registered stores list",async()=>{await page.goto(base+"/executive.html");await page.locator('input[name="email"]').fill(execEmail);await page.locator('input[name="password"]').fill(execPassword);const pending=page.waitForResponse(r=>new URL(r.url()).origin===base&&new URL(r.url()).pathname==="/api/auth/owner/login"&&r.request().method()==="POST");await page.getByRole("button",{name:"Sign in",exact:true}).click();const r=await pending;assert.equal(r.status(),200);const d=await r.json();assert.ok(d.token,"MFA or login not completed");token=d.token;await page.getByRole("heading",{name:"Store approvals",exact:true}).waitFor();await page.getByRole("heading",{name:/Registered stores/}).waitFor();});
 if(token){const list=await api("/owner/stores","GET",undefined,token);assert.equal(list.status,200);const fixture=list.data.find(s=>s.slug===slug&&s.email===email);assert.ok(fixture,"Exact QA fixture missing");
 await step("DEV-EXEC-007","Open exact QA store details",async()=>{await page.locator(".executiveStoreCard").filter({hasText:email}).click();await page.getByRole("heading",{name:"Store details"}).waitFor();assert.ok(await page.locator(".executiveStoreDetail").getByText(email,{exact:false}).isVisible());await page.screenshot({path:"qa-evidence/executive-store-details.png"});});
 await step("DEV-EXEC-008","Suspend confirmation cancellation",async()=>{assert.equal(fixture.status,"Active");await page.getByRole("button",{name:"Suspend",exact:true}).click();const dialog=page.getByRole("dialog",{name:"Suspend store?"});await dialog.waitFor();assert.ok((await dialog.textContent()).includes(fixture.name),"Exact store confirmation not observed");await dialog.getByRole("button",{name:"Cancel",exact:true}).click();await dialog.waitFor({state:"detached"});const after=await api("/owner/stores","GET",undefined,token);assert.equal(after.data.find(s=>s.id===fixture.id).status,fixture.status);});
 await step("DEV-EXEC-009","Active store permanent deletion disabled",async()=>assert.ok(await page.getByRole("button",{name:"Delete permanently"}).isDisabled()));
 await step("DEV-EXEC-010","Return to registered stores",async()=>{await page.getByRole("button",{name:/Back to stores/}).click();await page.getByRole("heading",{name:/Registered stores/}).waitFor();});}
 }
}catch(e){failed=true;record("DEV-EXEC-SETUP","Phase setup","Failed",String(e.message).split("\n")[0].slice(0,250));}
finally{if(token)await api("/auth/owner/logout","POST",undefined,token).catch(()=>{});await browser?.close();await mkdir("qa-evidence",{recursive:true});await writeFile("qa-evidence/executive-results.json",JSON.stringify({build:process.env.GITHUB_SHA,environment:"DEV",results},null,2));if(failed)process.exitCode=1;}
