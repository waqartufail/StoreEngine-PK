import {mkdtemp,mkdir,writeFile} from "node:fs/promises";import {join} from "node:path";import {tmpdir} from "node:os";const dir=await mkdtemp(join(tmpdir(),"qa01d-zoom-")),ext=join(dir,"ext");await mkdir(ext);
  await writeFile(join(ext,"manifest.json"),JSON.stringify({manifest_version:3,name:"QA browser zoom",version:"1.0",permissions:["tabs"],background:{service_worker:"worker.js"}}));await writeFile(join(ext,"worker.js"),"chrome.runtime.onInstalled.addListener(()=>{});");
  const ctx=await chromium.launchPersistentContext(join(dir,"profile"),{channel:"chromium",headless:false,hasTouch:true,viewport:{width:1920,height:940},args:["--no-sandbox","--disable-extensions-except="+ext,"--load-extension="+ext,"--window-size=1920,1000"]});const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent("serviceworker",{timeout:15000});
import {themes} from "../src/themes.js";
import {staff} from "../../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;
for(const [i,tab] of ["Catalog","Inventory","Orders","Customers","Reports","Financial summary","Marketing","Customer support","Point of Sale","My security"].entries())for(const kind of ["X06"]){
const id="STF-R"+String(i+1).padStart(3,"0")+"-"+kind;let details=[];
try{
for(const empty of (kind==="X05"?[false]:[true,false])){
const {x,p:product,member,admin,ok}=await staff(empty);
const p=await ctx.newPage();p.setDefaultTimeout(4000);let errors=[],bad=0,hits=0,requests=[];p.on("pageerror",e=>errors.push(e.message.slice(0,105)));
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad&&r.method()==="GET"){hits++;await new Promise(res=>setTimeout(res,70));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})});

try{
await p.goto(origin+"/admin");
const btn=p.locator("nav").getByRole("button",{name:tab,exact:true});
await btn.click();await p.waitForTimeout(200);assert.equal(await btn.getAttribute("aria-pressed"),"true");
if(kind==="C01"||kind==="X06"){
for(const [j,width] of (kind==="C01"?[360,768,1280,1920]:[320,390,768,1280,1920]).entries()){
await p.setViewportSize({width,height:840});
await p.evaluate(t=>{for(let [k,v] of Object.entries(t.vars))document.documentElement.style.setProperty("--"+k,v);document.documentElement.dataset.storeTheme=t.id},themes[j]);
if(kind==="X06"){await btn.tap();await p.waitForTimeout(50)}
await p.waitForTimeout(90);await btn.focus();await p.keyboard.press("Tab");
let r=await p.evaluate(()=>{let all=[...document.querySelectorAll("input,select,button,textarea,a[href]")].filter(e=>e.getBoundingClientRect().width>0);
return [document.documentElement.scrollWidth-innerWidth,document.activeElement!==document.body,all.filter(e=>!e.labels?.length&&![e.title,e.textContent,e.placeholder,e.getAttribute("aria-label"),e.getAttribute("aria-labelledby")].some(v=>v?.trim())).length,all.filter(e=>{let b=e.getBoundingClientRect();if(b.left>=-2&&b.right<=innerWidth+2)return false;for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement)if(/auto|scroll/.test(getComputedStyle(a).overflowX)&&a.scrollWidth>a.clientWidth)return false;return true}).length]});
assert.ok(r[0]<=2&&r[1]&&!r[2]&&!r[3],width+" overflow,focus,unnamed,clipped="+JSON.stringify(r))
}
if(!empty&&[0,1,2,3,4,5].includes(i)){
const verify=async()=>{const content=await p.locator("body").innerText();assert.match(content,[/Tea Long/,/Main warehouse: (?:10|12)/,/Buyer/,/Buyer/,/orders: 1/,/gross: 700/][i]);assert.doesNotMatch(content,/costPrice|gatewayPayment|accessHash|firebaseIdToken/)};await verify();
const refresh=p.getByRole("button",{name:"Refresh",exact:true}).first();await refresh.focus();await p.keyboard.press("Enter");await p.waitForTimeout(250);await verify();await refresh.tap();await p.waitForTimeout(250);await verify();
if(i===1){await p.getByRole("button",{name:"Adjust stock"}).first().tap();const field=p.locator("input[name=stock]");assert.equal(await field.inputValue(),"10");await field.fill("12");await field.press("Enter");await p.getByText("Saved.",{exact:true}).waitFor();assert.equal((await x.api("/admin/staff-workspace?view=inventory","GET",undefined,member)).data.rows[0].rows[0].stock,12)}
details.push("Keyboard and touch reads verified with seeded order"+(i===1?", adjusted stock 10→12":""))}
const before=await p.evaluate(()=>({dpr:devicePixelRatio,width:innerWidth}));const zoom=async factor=>sw.evaluate(async({factor,base})=>{const tab=(await chrome.tabs.query({})).find(t=>t.url?.startsWith(base+"/admin"));if(!tab)throw Error("Executive tab missing");await chrome.tabs.setZoom(tab.id,factor);return chrome.tabs.getZoom(tab.id);},{factor,base:origin});
  assert.equal(await zoom(2),2);await p.waitForFunction(dpr=>devicePixelRatio>=dpr*1.99,before.dpr);const after=await p.evaluate(()=>({w:innerWidth,s:document.documentElement.scrollWidth}));assert.ok(after.w<before.width);assert.ok(after.s<=after.w+2,"200% zoom overflow");
  await btn.focus();await p.keyboard.press("Tab");await btn.tap();await zoom(1);details.push("bounds, keyboard, labels and themes "+(empty?"empty":"populated"))
}else{
if(kind==="C03"){await p.reload();await btn.click();await p.waitForTimeout(150)}
const refresh=p.getByRole("button",{name:"Refresh",exact:true}).first();
await refresh.waitFor({timeout:900});
for(const code of kind==="X05"?[1,409,429,503]:[503]){
bad=code;let start=hits;await refresh.click();await p.waitForTimeout(300);assert.ok(hits>start,"failed read not observed");
assert.match(await p.locator("body").innerText(),/failed|error|offline|unavailable|retry|network|unable|connection|try again/i,"No visible request error");
bad=0;const count=requests.length;await refresh.click();await p.waitForTimeout(380);assert.ok(requests.slice(count).some(x=>x.endsWith(" 200")),"No successful read");assert.equal(await btn.getAttribute('aria-pressed'),'true');assert.doesNotMatch(await p.locator("body").innerText(),/Temporary request error/);details.push("recovered "+code+(empty?" empty":" populated"))
}
}
assert.deepEqual(errors,[])
}finally{await p.close()}
}
console.log("CASE "+JSON.stringify({id,status:![0,1,2,3,4,5].includes(i)?"Partial":"Passed",detail:tab+" "+details.join(", ")+(kind==="X06"?" 320/390/768/1280/1920, native 200% zoom, long product name, seeded buyer and order; "+(i>5?"additional action outstanding":"verified")+"":kind==="X05"?" Refresh only, task action outstanding":"")}))
}catch(e){console.log("CASE "+JSON.stringify({id,status:"Partial",detail:tab+" "+details.join(", ")+" "+e.message.split("\n")[0].slice(0,160)}));failures++}
}
await ctx.close();await browser.close();if(failures)process.exitCode=1