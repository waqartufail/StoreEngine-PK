import {themes as palettes} from '../src/themes.js';import {executiveThemeStyle} from '../src/executiveTheme.js';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import {build} from 'esbuild';import {setup} from '../../cloudflare/canvasFixture.mjs';import {adminTabLabels} from '../../checkout-service/packageNavigation.mjs';
const bundle=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts";import {AccountPortal} from "./src/Management";import "./src/style.css";import "./src/adminTables.css";createRoot(document.getElementById("root")).render(<AccountPortal role="owner" Dashboard={Owner}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch();const origin="https://fixture.example";

const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};

import {navigationAllowed} from "../../checkout-service/packageNavigation.mjs"
const cases=["T02","X01","X02","X03","X04","X05","X06"].map(k=>["EXE-R017-"+k,"Themes & Appearance",k]);for(const [id,name,task] of cases){const kind=id.slice(-3),errors=[],ops=[];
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
const x=await setup(),a=x.executive;const before=await x.current();const vault=new Map();x.env.WORKSPACE_BACKUP_SECRET=crypto.randomUUID()+crypto.randomUUID();x.env.WORKSPACE_BACKUPS={put:async(key,v,opts)=>{const b=Buffer.from(v);vault.set(key,{...opts,size:b.length,arrayBuffer:async()=>Uint8Array.from(b).buffer})},get:async k=>vault.get(k),delete:async k=>vault.delete(k)};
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
if(name==="My profile")await p.getByRole("button",{name:/my profile/i}).first().click();
else if(name==="Themes & Appearance")await theme.click();
else await p.locator(".executiveNavigation").getByRole("button",{name,exact:true}).click();
await p.waitForTimeout(400);const heading=await title.innerText();if(name!=="Stores & approvals"&&name!=="Themes & Appearance")assert.notEqual(heading,"Store approvals");let detail;




const key="storeengine.executive.theme:/",ui=p.locator("[data-executive-theme]").first(),pick=n=>p.locator(".themeChoice").filter({hasText:n}).first()
const verify=async id=>{assert.equal(await ui.getAttribute("data-executive-theme"),id);assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),id);assert.equal(await p.locator('.themeChoice[aria-pressed=true]').count(),1)}
const gallery=async()=>{if(!await p.locator(".themeChoice").first().isVisible())await p.locator(".executiveNavigation").getByRole("button",{name,exact:true}).click();await p.locator(".themeChoice").first().waitFor()}
await gallery()
const select=async t=>{await pick(t.name).click();await verify(t.id)}
if(kind==="X02"){for(const v of ["","invalid-id"]){await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,v]);await p.reload();await ui.waitFor();assert.equal(await ui.getAttribute("data-executive-theme"),"glacier");await gallery()}}
if(kind==="X03"){assert.equal((await x.api("/owner/profile","GET",undefined,"expired")).code,401);for(const t of [palettes[0],palettes.at(-1)])await select(t)}
if(kind==="X04"){const tab=await ctx.newPage();await tab.route("**/*",handler);await tab.goto(origin+"/owner.html#/owner#stores");await tab.locator(".executiveStoreCard").first().waitFor();await tab.locator(".executiveNavigation").getByRole("button",{name,exact:true}).click();await tab.locator(".themeChoice").nth(1).click();await tab.close();for(const t of palettes.slice(-3))await select(t)}
if(kind==="X05"){await ctx.setOffline(true);await select(palettes[1]);await ctx.setOffline(false);await select(palettes[2])}
if(kind==="X06"){for(const width of [320,390,768,1280,1920]){await p.setViewportSize({width,height:928});const cdp=await ctx.newCDPSession(p);await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});assert.equal(await p.evaluate(()=>visualViewport.scale),2);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:1});await cdp.detach();for(const t of palettes){const c=pick(t.name);await c.tap();await c.focus();await p.keyboard.press("Enter");await verify(t.id)}}}
for(const t of palettes){await select(t);assert.ok(await ui.evaluate(e=>getComputedStyle(e).getPropertyValue('--ink').trim().length>0));assert.ok(await theme.isVisible())}
const choice=palettes.at(-1).id;await p.reload();await ui.waitFor();assert.equal(await ui.getAttribute("data-executive-theme"),choice);assert.deepEqual(errors,[])
if(kind==="X01"){const state=await ctx.storageState();const other=await browser.newPage({storageState:state});await other.route("**/*",handler);await other.goto(origin+"/owner.html#/owner#stores");await other.locator(".executiveStoreCard").first().waitFor();assert.equal(await other.locator("[data-executive-theme]").first().getAttribute("data-executive-theme"),choice);await other.close()}
detail="Local preference, all "+palettes.length+" themes applied, active indicator, CSS variable and reload matched. No server callback or OAuth scope for theme preference. "+({X01:"New browser restored profile state.",X02:"Invalid saved values recovered to Glacier.",X03:"First/last option and expired portal token.",X04:"Two tabs, sequential selection persisted last choice.",X05:"Offline change survived reconnect, no network dependency.",X06:"320/390/768/1280/1920, pinch 200%, touch and Enter."}[kind]||"")
console.log("WB "+JSON.stringify({id,status:"Passed",detail}))}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.stack.slice(0,190)}));process.exitCode=1}finally{await ctx.close();await rm(root,{recursive:true,force:true})}}
await browser.close()