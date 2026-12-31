import {chromium} from "playwright-core"
import assert from "node:assert/strict"
const release=process.env.EXPECT_RELEASE,base="https://storeenginepk.pages.dev",mirror="https://waqartufail.github.io/StoreEngine-PK",api="https://storeengine-api.samar4250.workers.dev"
const checks=[], sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function test(id,fn){try{const detail=await fn();checks.push({id,status:"Passed",detail})}catch(e){const msg=String(e.message).split("\n")[0].slice(0,145);checks.push({id,status:"Failed",detail:msg});process.exitCode=1}console.log("CASE "+JSON.stringify(checks.at(-1)))}
async function get(url,origin){return fetch(url,{headers:origin?{Origin:origin}:{},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(16000)})}
async function releaseCheck(){let last;for(let i=0;i<18;i++){try{const r=await get(base+"/buildzy-release.json?v="+Date.now());last=(await r.json()).commit;if(last===release)return "Cloudflare Pages "+release}catch{last="No release marker"}await sleep(10000)}throw Error("Expected release missing: "+last)}
await test("P01 Release",releaseCheck)
await test("P02 Worker and D1",async()=>{let info;for(let i=0;i<9;i++){try{const r=await get(api+"/health",base),j=await r.json();info=[r.status,j.database,j.initialized,r.headers.get("X-Buildzy-Environment"),r.headers.get("X-Buildzy-Storage")];if(r.ok&&j.initialized&&j.database==="connected"&&j.status==="ok"&&info[3]==="production"&&r.headers.get("Access-Control-Allow-Origin")===base)return info.join(" / ")}catch(e){info=e.name}await sleep(9000)}throw Error("Health: "+JSON.stringify(info))})
await test("P03 Country catalog",async()=>{const r=await get(api+"/api/registration-markets",base);assert.equal(r.status,200,"HTTP "+r.status);const rows=await r.json();assert.ok(rows.some(m=>m.country==="PK"&&m.currency==="PKR"));return rows.length+" markets incl. PK / PKR"})
for(const [name,route] of [["P04 Merchant isolation","admin/settings"],["P05 Executive isolation","owner/stores"]])await test(name,async()=>{const r=await get(api+"/api/"+route,base);assert.ok([401,403].includes(r.status),"Unexpected anonymous HTTP "+r.status);return "Anonymous GET denied with HTTP "+r.status})
await test("P06 Production config",async()=>{for(const site of [base,mirror]){const r=await get(site+"/central-config.js");assert.equal(r.status,200);const t=await r.text();assert.ok(t.includes(api)&&!t.includes("storeengine-api-qa")&&!t.includes("storeengine-api-dev"),"Incorrect production service mapping")}return "Both sites reference the production Worker"})
const browser=await chromium.launch()
let sent=0
async function screen(site,path,width,fn){
const p=await browser.newPage({viewport:{width,height:850},serviceWorkers:"block"});p.setDefaultTimeout(11000)
const errors=[],bad=[];p.on("pageerror",e=>errors.push(e.name));await p.route("**/*",r=>{const req=r.request(),u=new URL(req.url());if(![new URL(site).origin,api].includes(u.origin))return r.abort();if(!["GET","HEAD","OPTIONS"].includes(req.method())){bad.push(req.method());return r.abort()}if(u.origin===api&&!["/api/registration-markets","/api/auth/owner/google","/health"].includes(u.pathname))return r.abort();return r.continue()})
try{const res=await p.goto(site+path,{waitUntil:"domcontentloaded",timeout:25000});assert.ok(res.ok(),"Navigation HTTP "+res.status);let detail=await fn(p);assert.equal(errors.length,0,"Page errors "+errors.join());assert.equal(bad.length,0,"Unexpected write attempt blocked");return detail}finally{await p.close()}}
const home=async p=>{await p.locator('.storeStatus[data-mode=welcome]').waitFor();assert.match(await p.locator("body").innerText(),/link shared by its merchant/i);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));return "Welcome and shared-link instruction visible, no horizontal overflow"}
const login=async(p,title)=>{await p.getByRole("heading",{name:title,exact:true}).waitFor();for(const key of ["email","password"]){const f=p.locator('input[name='+key+']').first();await f.waitFor();assert.equal(await f.inputValue(),"");assert.ok(await f.isEnabled())}return title+" | blank credentials, enabled fields"}
await test("P07 Desktop home",()=>screen(base,"/",1366,home))
await test("P08 Mobile home",()=>screen(base,"/",390,home))
await test("P09 Merchant login",()=>screen(base,"/admin.html",1366,p=>login(p,"Welcome back")))
await test("P10 Executive login",()=>screen(base,"/executive.html",1366,p=>login(p,"Executive sign in")))
await test("P11 Mobile registration",()=>screen(base,"/admin.html",390,async p=>{await p.getByRole("button",{name:/New here.*Create your store/}).click();const sel=p.locator('select[name=businessCountry]:enabled');await sel.waitFor();await sel.selectOption("PK");assert.equal(await sel.inputValue(),"PK");assert.match(await p.locator("body").innerText(),/Verify your email/i);return "PK selected, email verification notice visible. No signup submitted."}))
await test("P12 GitHub Pages",()=>screen(mirror,"/",1280,home))
import {readFile,readdir} from "node:fs/promises"
import {join} from "node:path"
const assetList=["password-reset.html","buildzy-mobile-sw.js","buildzy-mobile-192.png","buildzy-mobile-512.png","buildzy-mobile-maskable.png","developer-sdk/README.md","developer-sdk/buildzy.mjs","developer-sdk/buildzy.py","certificate-art/manifest.json"];
for (const folder of ["certificate-art","certificate-logos/payments"]){const files=await readdir("../_cfsite/"+folder);const sample=files.sort().find(f=>!f.endsWith(".json"));assert.ok(sample);assetList.push(folder+"/"+sample)}
for(const [label,site] of [["Cloudflare",base],["GitHub",mirror]]){
await test(label+" release marker", async()=>{const r=await get(site+"/buildzy-release.json?release="+release);assert.ok(r.ok,"HTTP "+r.status);const obj=await r.json();assert.equal(obj.commit,release,"Wrong commit "+obj.commit);return release})
for(const path of assetList){await test(label+" "+path,async()=>{const res=await fetch(site+"/"+path+"?v="+release,{cache:"no-store",signal:AbortSignal.timeout(18000)});assert.ok(res.ok,"HTTP "+res.status);assert.equal(new URL(res.url).origin,new URL(site).origin);const bytes=Buffer.from(await res.arrayBuffer()),expected=await readFile(join("../_cfsite",path));assert.ok(bytes.equals(expected),"Content mismatch ("+bytes.length+" bytes)");return bytes.length+" bytes matched release build"})}
await test(label+" reset screen",()=>screen(site,"/password-reset.html",390,async p=>{await p.getByRole("heading",{name:"Reset your password"}).waitFor();await p.getByText(/Invalid or expired account action link/).waitFor();assert.equal(await p.locator("input[type=password]:visible").count(),0);return "Missing reset code rejected, form hidden, no email sent"}))
}
await browser.close();console.log("SUMMARY",checks.length,checks.filter(x=>x.status==="Passed").length)