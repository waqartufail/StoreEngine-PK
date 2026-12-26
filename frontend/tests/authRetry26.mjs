import assert from "node:assert/strict"
import {generateKeyPairSync,sign as signData} from "node:crypto"
import {chromium} from "playwright-core"
import {build} from "esbuild"
const browser=await chromium.launch()
const b=await build({stdin:{resolveDir:process.cwd(),loader:'jsx',contents:`import React from "react";import {createRoot} from "react-dom/client";import {LoginPage} from "./src/Accounts";import {serviceClient} from "./local/checkoutClient";import "./src/style.css";window.NW_LOCAL.request=serviceClient(location.origin,true);createRoot(document.getElementById('root')).render(<LoginPage role="owner" onLogin={()=>window.success=true}/>)`},bundle:true,write:false,outfile:'app.js',loader:{".png":"dataurl",".svg":"dataurl",".jpg":"dataurl",".webp":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}})
for(const id of ["E2E-R002-C03","E2E-R002-X05"]){
const k=id.slice(-3),{setup}=await import("../../cloudflare/authFixture26.mjs?test="+id)
let p
try{
const x=await setup({},true),orig=global.fetch
let detail=""
if(k==="A07"){const clientId="fixture.apps.googleusercontent.com";x.env.GOOGLE_CLIENT_ID=clientId;
const {privateKey,publicKey}=generateKeyPairSync("rsa",{modulusLength:2048}),key={...publicKey.export({format:"jwk"}),kid:"synthetic"};
const enc=o=>Buffer.from(JSON.stringify(o)).toString('base64url'),mock=(aud,exp)=>{const data=enc({alg:"RS256",kid:key.kid})+"."+enc({email:"limited@example.com",hd:"example.com",email_verified:true,iss:"https://accounts.google.com",aud,exp});return data+"."+signData("RSA-SHA256",Buffer.from(data),privateKey).toString("base64url")};

const login=async()=>x.login("exec","owner");const check=async token=>{const v=await x.api("/owner/access","GET",undefined,token);assert.equal(v.code,200);assert.equal(v.data.primary,true)};
const callback=async()=>{try{global.fetch=async url=>{assert.equal(String(url),"https://www.googleapis.com/oauth2/v3/certs");return Response.json({keys:[key]})};return await x.api("/auth/owner/google","POST",{credential:mock(clientId,Math.floor(Date.now()/1000)+90)})}finally{global.fetch=orig}}

const a=await callback();assert.equal(a.code,403);const r=await x.login("limited","owner");assert.equal(r.code,401);for(const v of [a,r])assert.ok(!v.data.token);await check((await login()).data.token)
detail="Suspended synthetic Executive denied through signed Google and Firebase fallback. Primary synthetic account remained eligible."
}else if(k==="C02"){
const actor=await x.login("a"),beta=await x.login("b");assert.equal(actor.code,200)
const get=(path,t)=>x.api(path,"GET",undefined,t)
assert.equal((await get("/owner/access",x.executive)).code,200)
for(const t of [null,actor.data.token,beta.data.token])assert.ok([401,403].includes((await get("/owner/access",t)).code))
if(id.includes("R001")){
const reg=await x.signup(false);assert.equal(reg.code,200);assert.equal((await x.login("newuser")).code,403);const target=(await x.rows()).find(r=>r.slug===reg.data.slug)
for(const t of [actor.data.token,beta.data.token])assert.ok([401,403].includes((await x.api("/owner/stores/"+target.id,"PUT",{action:"Activate",plan:"Launch"},t)).code))
assert.equal((await x.rows()).find(r=>r.id===target.id).status,"AwaitingVerification")
}else{for(const t of [actor.data.token,beta.data.token])assert.ok([401,403].includes((await get("/owner/stores",t)).code))}
detail="Executive read allowed. Anonymous and two independent merchants denied protected access. "+(id.includes("R001")?"Cross-tenant activation denied and registration state unchanged.":"Store directory protected.")
}else if(k==="X03"){
for(const email of ["","wrong"])assert.equal((await x.signup(false,{email})).code,400)
for(const delta of [-1,0,60]){x.setDelta(delta);const r=await x.signup(false);console.log("EXPIRY",delta,r.code);assert.equal(r.code,delta>0?200:401)}
for(let j=6;j<=13;j++){const r=await x.signup(false);console.log("QUOTA",j,r.code);assert.equal(r.code,j===13?429:409)}
assert.equal((await x.rows()).filter(t=>t.slug==="qa-signup-21").length,1);x.verify();assert.equal((await x.login("newuser")).code,200)
detail="Missing/invalid email, expired and exact-expiry tokens refused. Valid signup then retries at 11/12 returned conflict, 13 throttled. Single record and verified login."
}else{
const origin="https://storeengine-qa-web.pages.dev";let calls=0,posts=0,code=400
p=await browser.newPage();p.setDefaultTimeout(5500)
await p.route("**/*",async route=>{
const req=route.request(),u=new URL(req.url())
if(u.hostname==="identitytoolkit.googleapis.com"){calls++;await new Promise(done=>setTimeout(done,310));if(code===200)return route.fulfill({json:{idToken:x.mockToken("exec"),localId:"exec"},headers:{"access-control-allow-origin":origin}});if(typeof code==="string")return route.abort(code);return route.fulfill({status:code,headers:{"access-control-allow-origin":origin},json:{error:{message:"INVALID_LOGIN_CREDENTIALS"}}})}
if(u.origin!==origin)return route.abort()
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(f=>f.path.endsWith(u.pathname)).text})
if(u.pathname.startsWith('/api/')){if(req.method()==="POST"){posts++;assert.equal(u.pathname,"/api/auth/owner/login");const result=await x.api("/auth/owner/login","POST",req.postDataJSON());return route.fulfill({status:result.code,json:result.data})}return route.fulfill({json:{clientId:"fixture.apps.googleusercontent.com",authOrigin:origin}})}
return route.fulfill({contentType:'text/html',body:'<div id="root"></div><script>window.NATUR_WALA_AUTH_MODE="firebase";window.NW_LOCAL={checkoutOrigin:location.origin};window.google={accounts:{id:{},oauth2:{initTokenClient:c=>({requestAccessToken:()=>c.error_callback({type:"popup_closed"})})}}}</script><script src="/app.js"></script>'})})
await p.goto(origin+"/executive.html");const button=p.getByRole('button',{name:"Sign in",exact:true});await button.waitFor()
if(k==="A03"){const google=p.getByRole("button",{name:/Continue with Google/});await google.click();await p.getByText("Google sign-in was not completed.",{exact:true}).waitFor();assert.ok(await google.isEnabled());assert.equal(calls,0);detail="Synthetic Google popup cancellation returned to login with retry enabled."}
else{
if(k==="C03"){await button.click();assert.equal(calls,0);await p.reload()}
await p.locator("input[name=email]").fill("executive@example.com");await p.locator('input[name=password]').fill("Synthetic-wrong-1234")
for(code of (k==="X05"?["timedout","internetdisconnected",409,429,503,400]:k==="C03"?[503,400]:[400])){const before=calls;await button.click();await p.waitForTimeout(100);assert.ok(await button.isDisabled());await p.waitForTimeout(730);if(code===429)await p.getByText(/Too many sign-in attempts/).waitFor();if([409,503].includes(code))await p.getByText(/temporarily unavailable/i).waitFor();assert.equal(calls,before+1);assert.ok(await button.isEnabled());console.log("NOTICE",k,code,(await p.locator(".feedback").allInnerTexts()).join(" ").slice(0,80));assert.ok(await p.locator('.feedback:visible').count())}
assert.match(await p.locator("body").innerText(),/email and password|invalid credentials/i)
detail="Synthetic identity provider denial, generic error, no privileged request or session, form available for retry."}
assert.equal(posts,0);assert.ok(await p.evaluate(()=>!window.success&&!Object.keys(sessionStorage).some(k=>k.endsWith('.owner'))))
code=200;await p.locator('input[name=password]').fill('Correct-synthetic-1234');await button.click();await p.waitForFunction(()=>window.success);assert.equal(posts,1);const session=await p.evaluate(()=>Object.entries(sessionStorage).find(([k])=>k.endsWith(".owner"))?.[1]);assert.ok(session);assert.equal((await x.api("/owner/access","GET",undefined,session)).code,200);detail+=" On recovery, one Executive login and authorized Worker session."
}
console.log("WB "+JSON.stringify({id,status:"Passed",detail}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.message.slice(0,128)}));process.exitCode=1}finally{await p?.close()}}
await browser.close()