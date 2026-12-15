import {setup} from "../../cloudflare/delegated.mjs";
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch(),base="https://storeengine-dev-web.pages.dev";
for(let code of ["cancel","google","password",409,429,503,1,"timeout"]){
let x=await setup(),p=await browser.newPage(),fault=typeof code==="number"||code==="timeout",logins=0,tries=0,errors=[],paths=[];
p.on("pageerror",e=>errors.push(e.name));p.setDefaultTimeout(4500);
await p.addInitScript(cancel=>{window.google={accounts:{id:{},oauth2:{initTokenClient(opts){return {requestAccessToken(){if(cancel){cancel=false;opts.error_callback({type:"popup_closed"})}else opts.callback({access_token:"demo-only"})}}}}}}},code==="cancel");
await p.route("**/*",async r=>{
 const u=new URL(r.request().url()),path=u.pathname,req=r.request();
 if(u.hostname==="identitytoolkit.googleapis.com"){tries++;if(fault){if(code==="timeout"){await new Promise(res=>setTimeout(res,26500));return r.abort().catch(()=>{})}return code===1?r.abort():r.fulfill({status:code,json:{error:{message:"SERVICE_UNAVAILABLE"}}});}return r.fulfill({json:{idToken:"fixture-id",localId:"exec",email:"executive@example.com"}})}
 if(path==="/api/auth/owner/google")return r.fulfill({json:{clientId:"fixture.apps.googleusercontent.com"}});
 if(path==="/api/connection-health")return r.fulfill({json:{status:"ok",initialized:true,environment:"dev"}});
 if(path.startsWith("/api/")){
 paths.push(path);
 if(path==="/api/auth/owner/login"){logins++;if(req.postDataJSON()?.firebaseIdToken!=="fixture-id")return r.abort();return r.fulfill({json:{token:x.executive}})}
 if(req.headers().authorization!=="Bearer "+x.executive)return r.fulfill({status:401,json:{message:"Sign in required"}});
 const out=await x.api(path.slice(4)+u.search,req.method(),undefined,x.executive);return r.fulfill({status:out.code,json:out.data??{}});
 }
 if(u.origin===base&&req.method()==="GET")return r.fulfill({path:process.cwd()+"/github-pages"+path}).catch(()=>r.abort());return r.abort();
});
try{
await p.goto(base+"/executive.html");
const google=p.getByRole("button",{name:"Continue with Google"}),pw=async()=>{await p.fill('[name=email]',"executive@example.com");await p.fill('[name=password]',"Test-123456789");await p.locator('form:has(input[name=email]) button.cta').first().click()};
if(code==='cancel'){await google.click();await p.getByText("Google sign-in was not completed.",{exact:true}).waitFor();assert.equal(tries,0)}
if(fault){await pw();await p.waitForFunction(()=>!document.querySelector("form:has(input[name=email]) button.cta")?.disabled,null,{timeout:30000});await p.waitForTimeout(350);assert.equal(tries,1);fault=false;}
assert.equal(logins,0);assert.equal(await p.evaluate(()=>Object.keys(sessionStorage).some(k=>k.endsWith(".owner"))),false);
if(code==="cancel"||code==="google")await google.click();else await pw();
await p.locator('h1').filter({hasText:"Store approvals"}).first().waitFor();assert.equal(logins,1);assert.equal(errors.length,0);
await p.reload();await p.locator('h1').filter({hasText:"Store approvals"}).first().waitFor();assert.equal(logins,1);console.log("PASS",code,tries,logins)
}catch(e){console.log("FAIL",code,e.message.slice(0,100),tries,logins,paths.slice(-4).join(),(await p.locator('body').innerText()).slice(0,105).replaceAll("\n"," "));process.exitCode=1}finally{await p.close()}
}await browser.close();