import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const base="https://storeengine-qa-web.pages.dev"
for(let i=0;i<25;i++){const r=await fetch(base+"/buildzy-release.json?t="+Date.now(),{cache:"no-store",signal:AbortSignal.timeout(16000)}).catch(()=>null);if(r?.ok&&(await r.json()).commit===process.env.QA_SHA)break;await new Promise(r=>setTimeout(r,12000))}
const release=await fetch(base+"/buildzy-release.json?retry="+Date.now(),{cache:"no-store",signal:AbortSignal.timeout(18000)});assert.equal(release.status,200);const {commit}=await release.json();assert.equal(commit,process.env.QA_SHA);console.log("QA RELEASE",commit)
const health=await fetch(base+"/api/connection-health",{headers:{Origin:base,'X-NW-Request':'portal'},signal:AbortSignal.timeout(18000)});assert.equal(health.status,200);const data=await health.json();assert.equal(data.environment,"qa");assert.equal(data.initialized,true)
const browser=await chromium.launch()
for(const [status,expected] of [[429,/Too many sign-in attempts/],[503,/temporarily unavailable/],[409,/temporarily unavailable/],[400,/Check your email and password/]]){
 const page=await browser.newPage({serviceWorkers:"block"});page.setDefaultTimeout(12000)
 let calls=0,posts=0
 try{
 await page.route('**/*',async r=>{
 const req=r.request(),url=new URL(req.url())
 if(url.hostname==="identitytoolkit.googleapis.com"&&url.pathname.endsWith(":signInWithPassword")){calls++;return r.fulfill({status,json:{error:{message:"INVALID_LOGIN_CREDENTIALS"}},headers:{"access-control-allow-origin":base}})}
 if(req.method()!=="GET"){posts++;return r.abort()}
 if(url.origin!==base)return r.abort()
 return r.continue()
 })
 await page.goto(base+'/executive.html')
 await page.getByRole("heading",{name:"Executive sign in",exact:true}).waitFor()
 await page.locator('input[name=email]').fill('synthetic-qa@example.com');await page.locator('input[name=password]').fill('Synthetic-Not-A-Credential')
 const btn=page.getByRole("button",{name:"Sign in",exact:true});await btn.click()
 await page.getByText(expected).first().waitFor();assert.equal(calls,1);assert.equal(posts,0);assert.ok(await btn.isEnabled());assert.ok(await page.evaluate(()=>!Object.keys(sessionStorage).some(k=>k.endsWith(".owner"))))
 console.log('LIVE FRONTEND · synthetic Firebase',status,"PASS")
 }catch(e){console.log('LIVE FRONTEND',status,e.message.slice(0,116));process.exitCode=1}finally{await page.close()}
}
await browser.close()