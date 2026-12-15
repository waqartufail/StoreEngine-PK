import {chromium} from "playwright-core";
import assert from "node:assert/strict";
import {mkdir,writeFile} from "node:fs/promises";
const ext=process.cwd()+"/zoom";await mkdir(ext,{recursive:true});
await writeFile(ext+"/manifest.json",JSON.stringify({manifest_version:3,name:"Fixture zoom",version:"1.0",permissions:["tabs"],background:{service_worker:"worker.js"}}));await writeFile(ext+"/worker.js","chrome.runtime.onInstalled.addListener(()=>{});");
const browser=await chromium.launchPersistentContext("",{channel:"chromium",headless:false,viewport:null,hasTouch:true,args:["--no-sandbox","--disable-extensions-except="+ext,"--load-extension="+ext,"--window-size=1920,1000"]});
const sw=browser.serviceWorkers()[0]||await browser.waitForEvent("serviceworker",{timeout:15000});
const zoom=async f=>sw.evaluate(async f=>{const tab=(await chrome.tabs.query({})).find(t=>t.url?.startsWith("https://storeengine-dev-web.pages.dev/"));await chrome.tabs.setZoom(tab.id,f);return chrome.tabs.getZoom(tab.id);},f);
const base="https://storeengine-dev-web.pages.dev";
for(const role of ["admin","executive"]){
 const p=await browser.newPage();p.setDefaultTimeout(5000);
 let fault=0,hits=0;const errors=[];p.on("pageerror",e=>errors.push(e.name));
 await p.route("**/*",async r=>{
 const u=new URL(r.request().url());
 if(u.hostname==="identitytoolkit.googleapis.com"){hits++;return fault===1?r.abort():r.fulfill({status:fault||400,json:{error:{message:"INVALID_LOGIN_CREDENTIALS"}}});}
 if(u.pathname==="/api/registration-markets")return r.fulfill({json:[{country:"PK",name:"Pakistan",currency:"PKR"}]});
 if(u.pathname==="/api/connection-health")return r.fulfill({json:{status:"ok",initialized:true,environment:"dev"}});
 if(u.pathname.startsWith("/api/"))return r.abort();
 if(u.origin===base&&r.request().method()==="GET")return r.fulfill({path:process.cwd()+"/github-pages"+u.pathname}).catch(()=>r.abort());
 return r.abort();});
 const open=async()=>{await p.goto(base+"/"+role+".html");await p.waitForTimeout(400);console.log('STATE',role,(await p.locator('body').innerText()).slice(0,95),errors);if(role==="admin")await p.getByRole("button",{name:/New here/}).click();await p.locator('input[name=email]').waitFor();};
 try{
 await open();
 const check=async()=>{const bad=await p.locator("form input:visible,form button:visible,form select:visible").evaluateAll(nodes=>nodes.filter(e=>{const r=e.getBoundingClientRect();return r.left< -1||r.right>innerWidth+2||!r.width||!(e.innerText||e.labels?.length||e.placeholder||e.getAttribute("aria-label")||e.title||e.name)}).map(e=>e.outerHTML.slice(0,55)));assert.deepEqual(bad,[]);};
 const before=await p.evaluate(()=>innerWidth);assert.equal(await zoom(2),2);await p.waitForFunction(w=>innerWidth<w,before);await check();await p.locator('input[name=email]').tap();await p.keyboard.press('Tab');await zoom(1);
 for(const width of [320,360,390,768,1280,1920]){
 await p.setViewportSize({width,height:950});await p.emulateMedia({colorScheme:width<700?"dark":"light"});
 await check();const email=p.locator('input[name=email]');await email.tap();await email.fill('');await check();await email.fill("a".repeat(60)+"@example.test");await p.keyboard.press("Tab");
 await check();assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2&&document.activeElement!==document.body),true,"width "+width);
 }
 await p.evaluate(()=>document.body.style.zoom="2");await p.locator('input[name=email]').tap();await p.evaluate(()=>document.body.style.zoom="1");assert.equal(errors.length,0);
 console.log("LAYOUT",role,"PASS");
 }catch(e){console.log("LAYOUT",role,"FAIL",e.message.slice(0,130));process.exitCode=1;}
 for(fault of [1,409,429,503,0]){
 try{
 await open();const start=hits;
 if(role==="admin"){await p.fill('[name=adminName]',"Fixture");await p.fill('[name=name]',"Fixture store");}
 await p.fill("input[name=email]","sample@example.test");await p.fill("input[name=password]","Temporary-123456!");
 await p.locator('form:has(input[name=email]) button.cta').first().click();await p.waitForTimeout(550);
 assert.equal(hits-start,1);assert.equal(await p.evaluate(()=>Object.keys(sessionStorage).some(k=>k.startsWith("storeengine.session."))),false);
 assert.ok(await p.locator('input[name=email]').isVisible());console.log("FAULT",role,fault,"denied once");
 }catch(e){console.log("FAULT",role,fault,"FAIL",e.message.slice(0,118));process.exitCode=1;}
 }
 await p.close();
}
await browser.close();