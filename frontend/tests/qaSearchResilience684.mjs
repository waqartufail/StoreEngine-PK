import {themes as palettes} from '../src/themes.js';import {executiveThemeStyle} from '../src/executiveTheme.js';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import {build} from 'esbuild';import {setup} from '../../cloudflare/canvasFixture.mjs';import {adminTabLabels} from '../../checkout-service/packageNavigation.mjs';
const bundle=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts";import {AccountPortal} from "./src/Management";import "./src/style.css";import "./src/adminTables.css";createRoot(document.getElementById("root")).render(<AccountPortal role="owner" Dashboard={Owner}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch();const origin="https://fixture.example";

const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};

import {navigationAllowed} from "../../checkout-service/packageNavigation.mjs"
const cases=["X02"].map(k=>["E2E-R020-"+k,"My profile",k]);for(const [id,name,task] of cases){const kind=id.slice(-3),errors=[],ops=[];
const root = await mkdtemp(join(tmpdir(), "buildzy-qa07b-zoom-")),
            ext = join(root, "ext");
        let ctx;
        
        
            await mkdir(ext);
            await writeFile(join(ext, "manifest.json"), JSON.stringify({
                manifest_version: 3,
                name: "Buildzy Canvas local QA zoom",
                version: "1.0.0",
                permissions: ["tabs"],
                background: {
                    service_worker: "worker.js"
                }
            }));
            await writeFile(join(ext, "worker.js"), "chrome.runtime.onInstalled.addListener(()=>{});");
            ctx = await chromium.launchPersistentContext(join(root, "profile"), {
                channel: "chromium",
                headless: true,
                args: ["--no-sandbox", "--disable-extensions-except=" + ext, "--load-extension=" + ext],
                hasTouch:true,viewport: {
                    width: 1280,
                    height: 900
                }
            });
            const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent("serviceworker", {
                    timeout: 9000
                }),
                p = ctx.pages()[0] || await ctx.newPage();


p.setDefaultTimeout(6500);let fault=false,hits=0,writes=0;
try{
const x=await setup();let a=x.executive;const before=await x.current();const vault=new Map();x.env.WORKSPACE_BACKUP_SECRET=crypto.randomUUID()+crypto.randomUUID();x.env.WORKSPACE_BACKUPS={put:async(key,v,opts)=>{const b=Buffer.from(v);vault.set(key,{...opts,size:b.length,arrayBuffer:async()=>Uint8Array.from(b).buffer})},get:async k=>vault.get(k),delete:async k=>vault.delete(k)};
await p.addInitScript(()=>{window.NW_LOCAL={checkoutOrigin:location.origin,request:async(path,method="GET",body)=>{const r=await fetch("/api"+path,{method,body:body?JSON.stringify(body):undefined});const data=r.status===204?null:await r.json();if(!r.ok)throw Object.assign(Error(data?.message||"Unavailable"),{status:r.status});return data}}});
p.on("pageerror",e=>errors.push(e.message.slice(0,90)));
const handler=async route=>{const r=route.request(),u=new URL(r.url());if(u.origin!==origin)return route.abort();
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"text/javascript":"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(u.pathname)).text});

if(u.pathname.startsWith("/api/")){
if(fault&&u.pathname==="/api/owner/stores"){hits++;return route.fulfill({status:503,json:{message:"QA read unavailable"}})}
ops.push(u.pathname.slice(4)+u.search);const v=await x.api(u.pathname.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);return route.fulfill(v.code===204?{status:204}:{status:v.code,json:v.data??{}})}
return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})};await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url());if(u.origin!==origin)return route.abort();
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"text/javascript":"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(u.pathname)).text});

if(u.pathname.startsWith("/api/")){
if(fault&&u.pathname==="/api/owner/stores"){hits++;return route.fulfill({status:503,json:{message:"QA read unavailable"}})}
ops.push(u.pathname.slice(4)+u.search);const v=await x.api(u.pathname.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);return route.fulfill(v.code===204?{status:204}:{status:v.code,json:v.data??{}})}
return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})});

await p.goto(origin+"/owner.html#/owner#stores");await p.locator('.executiveStoreCard').first().waitFor();const title=p.locator('main h1').first(),theme=p.getByRole("button",{name:/^Theme:/}).first();
if(name==="My profile")await p.locator('a[href="#profile"]').first().click();
else if(name==="Themes & Appearance")await theme.click();
else await p.locator(".executiveNavigation").getByRole("button",{name,exact:true}).click();
await p.waitForTimeout(400);const heading=await title.innerText();if(name!=="Stores & approvals"&&name!=="Themes & Appearance")assert.notEqual(heading,"Store approvals");let detail;





const profile=async(t=a)=>{const v=await x.api("/owner/profile","GET",undefined,t);assert.equal(v.code,200);return v.data}
const original=await profile(),input=p.getByLabel("User name",{exact:true}).first(),save=p.getByRole("button",{name:"Save user name"});await input.waitFor();assert.equal(await input.inputValue(),original.name)
let current="QA Revised"
if(kind==="X06"){current="QA"+"b".repeat(98);for(const width of [320,390,768,1280,1920])for(const colorScheme of ["light","dark"]){await p.emulateMedia({colorScheme});await p.setViewportSize({width,height:900});const cdp=await ctx.newCDPSession(p);await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});assert.equal(await p.evaluate(()=>visualViewport.scale),2);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:1});await cdp.detach();await input.tap();await input.fill(current);await p.keyboard.press("Tab");assert.ok(await save.isVisible())}}
if(kind==="X02"){for(const body of [{},{name:"   "},{name:5},{name:"X".repeat(101)}])assert.equal((await x.api("/owner/profile","PUT",body,a)).code,400);assert.deepEqual(await profile(),original)}
await input.fill(current)
if(kind==="C02"||kind==="X03"){const merchant=(await x.login("a")).data.token,other=(await x.login("b")).data.token
for(const t of [merchant,other,"expired"]){const denied=await x.api("/owner/profile","PUT",{name:"Denied"},t);assert.ok([401,403,404].includes(denied.code))}
const foreign=await x.api("/owner/stores/1","PUT",{action:"Set plan",plan:"Scale"},other);assert.ok([401,403,404].includes(foreign.code));assert.deepEqual(await profile(),original)}
if(kind==="X03"){for(const n of [0,1,99,100,101]){const v=await x.api("/owner/profile","PUT",{name:"A".repeat(n)},a);assert.equal(v.code,n>0&&n<=100?200:400);console.log(id,n,v.code)}await x.api("/owner/profile","PUT",{name:original.name},a)}
for(const code of ["timedout","internetdisconnected",403,409,429,500,503,401]){let hit=0;await p.route("**/api/owner/profile",async r=>{hit++;await p.waitForTimeout(270);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});await save.click();await p.waitForTimeout(530);assert.equal(hit,1);if(!await save.isVisible()){console.log(id,code,'signed out');assert.ok([401,403].includes(code));a=(await x.login('exec','owner')).data.token;await p.goto(origin+'/owner.html#/owner#stores');await p.reload();await p.locator('.executiveStoreCard').first().waitFor();await p.locator('a[href="#profile"]').first().click();await p.waitForTimeout(1300);await input.fill(current)}assert.ok(await save.isEnabled());if(!(await input.inputValue())){console.log("reset on",code);await input.fill(current)}assert.equal(await input.inputValue(),current);assert.deepEqual(await profile(),original)}
const token=(await x.login("exec","owner")).data.token
if(kind==="X04"){const other=await browser.newPage();await other.route("**/*",async r=>{const req=r.request();if(new URL(req.url()).pathname==="/api/owner/profile"){const v=await x.api("/owner/profile",req.method(),req.postData()?req.postDataJSON():undefined,token);return r.fulfill({status:v.code,json:v.data})}return handler(r)});await other.goto(origin+"/owner.html#/owner#stores");await other.locator(".executiveStoreCard").first().waitFor();await other.locator('a[href="#profile"]').click();await other.getByLabel("User name",{exact:true}).first().fill("Second session");await other.getByRole("button",{name:"Save user name"}).click();await other.getByText("User name updated.").waitFor();await other.close()
for(let i=0;i<2;i++){const waiting=p.waitForResponse(r=>r.url().endsWith("/api/owner/profile")&&r.request().method()==="PUT");await save.click();assert.equal((await waiting).status(),409);assert.equal((await profile()).name,"Second session")};current="Second session"}
else{await save.click();await p.getByText("User name updated.").first().waitFor()}
const fresh=await profile(token);assert.equal(fresh.name,current);assert.equal(fresh.email,original.email)
const next=await browser.newPage();await next.route("**/*",handler);await next.goto(origin+"/owner.html#/owner#stores");await next.locator(".executiveStoreCard").first().waitFor();await next.locator('a[href="#profile"]').click();assert.equal(await next.getByLabel("User name",{exact:true}).first().inputValue(),current);await next.close()
if(kind==="C03"){await p.reload();await p.goBack({timeout:2000}).catch(()=>{});assert.equal((await profile()).name,current)}
detail="Executive profile edit. Timeout, offline, 401/403/409/429/500/503 left saved name intact. Re-authenticated after session loss, re-entered draft where needed. Retry and independent new session read matched. "+({C02:"Two merchant tokens and expired token denied. Foreign store edit refused.",X03:"0,1,99,100,101 characters, expired and merchant tokens. No callback on this screen."}[kind]||"")+({X02:"Missing, blank, non-string and 101 characters refused.",X04:"Concurrent edit preserved, two stale writes returned 409.",X05:"Delayed offline, timeout, 409, 429, 503 retained draft and recovered.",X06:"100 characters, 320–1920px, 200% pinch, dark and light, touch and keyboard."}[kind]||"")
console.log("WB "+JSON.stringify({id,status:"Passed",detail}))}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.stack.slice(0,190)}));process.exitCode=1}finally{await ctx.close();await rm(root,{recursive:true,force:true})}}
await browser.close()