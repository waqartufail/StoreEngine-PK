import assert from "node:assert/strict"
import {generateKeyPairSync,sign as signData} from "node:crypto"
import {chromium} from "playwright-core"
import {build} from "esbuild"
const browser=await chromium.launch()
const b=await build({stdin:{resolveDir:process.cwd(),loader:'jsx',contents:`import React from "react";import {createRoot} from "react-dom/client";import {LoginPage} from "./src/Accounts";import {serviceClient} from "./local/checkoutClient";import "./src/style.css";window.NW_LOCAL.request=serviceClient(location.origin,true);createRoot(document.getElementById('root')).render(<LoginPage role="admin" onLogin={()=>window.success=true}/>)`},bundle:true,write:false,outfile:'app.js',loader:{".png":"dataurl",".svg":"dataurl",".jpg":"dataurl",".webp":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}})

const id="E2E-R001-X01",origin='https://storeengine-qa-web.pages.dev'
const {setup}=await import("../../cloudflare/authFixture26.mjs"),x=await setup({},true)
const existing=await x.rows();const loginName="qa-signup@example.com",pass="Synthetic-1234567890"
const open=async()=>{const p=await browser.newPage();p.setDefaultTimeout(8000)
await p.route("**/*",async route=>{
const req=route.request(),u=new URL(req.url())
if(u.hostname==="identitytoolkit.googleapis.com"){return route.fulfill({json:{idToken:x.mockToken('newuser'),localId:'newuser'},headers:{"access-control-allow-origin":origin}})}
if(u.origin!==origin)return route.abort()
if(u.pathname.startsWith("/api/")){const result=await x.api(u.pathname.slice(4),req.method(),req.method()==='POST'?req.postDataJSON():undefined);console.log("API",u.pathname,result.code);return route.fulfill({status:result.code,json:result.data})}
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(f=>f.path.endsWith(u.pathname)).text})

return route.fulfill({contentType:'text/html',body:'<div id="root"></div><script>window.NATUR_WALA_AUTH_MODE="firebase";window.NW_LOCAL={checkoutOrigin:location.origin};window.google={accounts:{id:{},oauth2:{initTokenClient:c=>({requestAccessToken:()=>c.error_callback({type:"popup_closed"})})}}}</script><script src="/app.js"></script>'})})

await p.goto(origin+"/admin.html");return p}
try{
const page=await open();await page.getByRole("button",{name:/New here/}).click()
for(const [key,value] of Object.entries({name:"New QA Store",adminName:"New merchant",slug:"qa-signup-26",email:loginName,password:pass}))await page.locator("input[name="+key+"]").fill(value)
await page.locator("select[name=businessCountry]").selectOption("PK")
await page.locator("form button.cta").click()
await page.getByText(/Verify your email, then sign in to choose/).first().waitFor()
const row=async()=> (await x.rows()).find(r=>r.slug==='qa-signup-26');assert.equal((await row()).status,"AwaitingVerification")
x.verify();const sign=async p=>{await p.locator("input[name=email]").fill(loginName);await p.locator("input[name=password]").fill(pass);await p.getByRole("button",{name:"Sign in",exact:true}).click();await p.waitForFunction(()=>window.success);return p.evaluate(()=>Object.entries(sessionStorage).find(([k])=>k.endsWith(".admin"))?.[1])}
const t=await sign(page);assert.ok(t);assert.equal((await x.api("/admin/orders","GET",undefined,t)).code,401)
const r=await row();assert.equal(r.planSelectionRequired,true)
assert.equal((await x.api("/owner/stores/"+r.id,"PUT",{action:"Activate",plan:"Launch"},x.executive)).code,204)
await page.close();const fresh=await open(),again=await sign(fresh);assert.ok(again&&again!==t)
assert.equal((await x.api("/admin/orders","GET",undefined,again)).code,200);assert.equal((await row()).plan,"Launch")
assert.equal((await x.api("/stores/qa-signup-26")).code,200)
assert.deepEqual((await x.rows()).filter(r=>r.id!== (existing.length+1)).map(r=>[r.id,r.status,r.plan]),existing.map(r=>[r.id,r.status,r.plan]))
console.log("WB "+JSON.stringify({id,status:"Passed",detail:"Chromium signup and synthetic email verification. Executive status, orders gate, Launch activation, new browser login and public route verified. Other 22 store statuses and plans unchanged."}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.message.slice(0,138)}));process.exitCode=1}
await browser.close()