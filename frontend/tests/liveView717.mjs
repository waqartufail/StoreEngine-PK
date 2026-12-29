import {chromium} from "playwright-core"
import assert from "node:assert/strict"
const release=process.env.EXPECT_RELEASE,base="https://storeenginepk.pages.dev",mirror="https://waqartufail.github.io/StoreEngine-PK",api="https://storeengine-api.samar4250.workers.dev"
const checks=[], sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function test(id,fn){try{const detail=await fn();checks.push({id,status:"Passed",detail})}catch(e){const msg=String(e.message).split("\n")[0].slice(0,145);checks.push({id,status:"Failed",detail:msg});process.exitCode=1}console.log("CASE "+JSON.stringify(checks.at(-1)))}
async function get(url,origin){return fetch(url,{headers:origin?{Origin:origin}:{},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(16000)})}
async function releaseCheck(){let last;for(let i=0;i<2;i++){try{const r=await get(base+"/buildzy-release.json?v="+Date.now());last=(await r.json()).commit;if(last===release)return "Cloudflare Pages "+release}catch{last="No release marker"}await sleep(10000)}throw Error("Expected release missing: "+last)}
await test("P01 Release",releaseCheck)
const browser=await chromium.launch()
let sent=0
async function screen(site,path,width,fn){
const p=await browser.newPage({viewport:{width,height:850},serviceWorkers:"block"});p.setDefaultTimeout(11000)
const errors=[],bad=[];p.on("pageerror",e=>errors.push(e.name));await p.route("**/*",r=>{const req=r.request(),u=new URL(req.url());if(![new URL(site).origin,api].includes(u.origin))return r.abort();if(!["GET","HEAD","OPTIONS"].includes(req.method())){bad.push(req.method());return r.abort()}if(u.origin===api&&!["/api/registration-markets","/api/auth/owner/google","/health"].includes(u.pathname))return r.abort();return r.continue()})
try{const res=await p.goto(site+path,{waitUntil:"domcontentloaded",timeout:25000});assert.ok(res.ok(),"Navigation HTTP "+res.status);let detail=await fn(p);assert.equal(errors.length,0,"Page errors "+errors.join());assert.equal(bad.length,0,"Unexpected write attempt blocked");return detail}finally{await p.close()}}
const home=async p=>{await p.locator('.storeStatus[data-mode=welcome]').waitFor();assert.match(await p.locator("body").innerText(),/link shared by its merchant/i);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));return "Welcome and shared-link instruction visible, no horizontal overflow"}
const login=async(p,title)=>{await p.getByRole("heading",{name:title,exact:true}).waitFor();for(const key of ["email","password"]){const f=p.locator('input[name='+key+']').first();await f.waitFor();assert.equal(await f.inputValue(),"");assert.ok(await f.isEnabled())}return title+" | blank credentials, enabled fields"}
for(const id of ["E2E-R001-C01","E2E-R002-C01","E2E-R003-C01","WEB-R001-C01"]){
await test(id,()=>screen(base,id.startsWith("WEB")?"/":id.includes("002")?"/executive.html":"/admin.html",1366,async p=>{
if(id.includes("001")&&!id.startsWith("WEB")){await p.getByRole("button",{name:/New here.*Create your/}).click();await p.locator('select[name="businessCountry"]:enabled').waitFor()}
if(id.includes("003"))await p.getByRole("button",{name:/Forgot password/}).click()
if(id.includes("002"))await p.getByRole('heading',{name:"Executive sign in"}).waitFor()
if(id.startsWith("WEB"))await p.locator('.storeStatus[data-mode="welcome"]').waitFor()
const metrics=[];for(const w of [360,768,1280,1920]){await p.setViewportSize({width:w,height:900});await p.emulateMedia({colorScheme:w%3===0?"dark":"light"});await p.waitForTimeout(180);await p.keyboard.press("Tab")
const a=await p.evaluate(()=>{const nodes=[...document.querySelectorAll("main :is(button,input,select,a,textarea)")].filter(e=>e.offsetWidth&&e.offsetHeight);const rects=nodes.map(e=>e.getBoundingClientRect());return {overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),outside:rects.filter(r=>r.left < -2||r.right>innerWidth+2).length,focus:document.activeElement!==document.body,controls:nodes.length,names:nodes.every(e=>e.labels?.length||e.getAttribute("aria-label")||e.innerText?.trim()||e.title||e.placeholder||e.getAttribute("aria-labelledby"))}})
console.log("BOUNDS",id,w,JSON.stringify(a));assert.ok(a.overflow<=2&&a.outside===0);if(!id.startsWith("WEB"))assert.ok(a.controls>0&&a.focus&&a.names);else assert.match(await p.locator("body").innerText(),/link shared/i);metrics.push([w,a.controls])}
return "Read-only PROD · keyboard, control labels and viewport bounds · light/dark · width and controls "+JSON.stringify(metrics)
}))}
await browser.close()