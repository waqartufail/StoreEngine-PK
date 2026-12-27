import {themes as palettes} from '../src/themes.js';import {executiveThemeStyle} from '../src/executiveTheme.js';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import {build} from 'esbuild';import {setup} from '../../cloudflare/canvasFixture.mjs';import {adminTabLabels} from '../../checkout-service/packageNavigation.mjs';
const bundle=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts";import {AccountPortal} from "./src/Management";import "./src/style.css";import "./src/adminTables.css";createRoot(document.getElementById("root")).render(<AccountPortal role="owner" Dashboard={Owner}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch();const origin="https://fixture.example";

const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};

import {navigationAllowed} from "../../checkout-service/packageNavigation.mjs"
const cases=["C01","C02","X06"].map(k=>["E2E-R016-"+k,"Database backup & recovery",k]);for(const [id,name,task] of cases){const kind=id.slice(-3),errors=[],ops=[];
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
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url());if(u.origin!==origin)return route.abort();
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



const path="/owner/backups",call=(body,method=body?"POST":"GET",t=a)=>x.api(path,method,body,t),view=async()=>{const v=await call();assert.equal(v.code,200);return v.data}
const initial=await view();assert.equal(initial.history.length,0);assert.ok(initial.configured)
const rootEl=p.locator(".bzBackupWorkspace"),box=p.getByLabel("Enable scheduled workspace backups"),button=p.getByRole("button",{name:"Save schedule",exact:true});await button.waitFor();p.on("dialog",d=>d.accept())

const manual=rootEl.locator('h3:has-text("Manual backup") + div'),scope=manual.locator('select'),create=p.getByRole("button",{name:"Create backup",exact:true}),verify=p.getByRole("button",{name:"Verify / preview",exact:true})
await scope.selectOption("store");const field=manual.locator("input");await field.fill("1")
async function widths(has){for(const width of kind==="X06"?[320,390,768,1280,1920]:[360,768,1280,1920])for(const colorScheme of ["light","dark"]){
await p.emulateMedia({colorScheme});await p.setViewportSize({width,height:935});const cdp=await ctx.newCDPSession(p);await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});assert.equal(await p.evaluate(()=>visualViewport.scale),2);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:1});await cdp.detach();await field.tap();await p.keyboard.press("Tab");assert.ok(await create.evaluate(e=>e===document.activeElement));if(has){await verify.focus();assert.ok(await verify.evaluate(e=>e===document.activeElement));assert.equal(await verify.locator("xpath=ancestor::tr").locator("td").count(),await verify.locator("xpath=ancestor::table").locator("thead th").count())}}}
if(kind!=="C02")await widths(false);await create.click();await verify.waitFor();const first=(await view()).history[0];assert.equal(first.status,"Verified");assert.equal(first.store_id,1)
if(kind==="C02"){const tokens=[(await x.login("b")).data.token,(await x.login("a")).data.token,(await x.login("limited","owner")).data.token];for(const token of tokens){assert.ok(token);for(const body of [{action:"verify",id:first.id},{action:"planRestore",id:first.id}]){const v=await call(body,"POST",token);assert.ok([401,403,404].includes(v.code),"restricted "+v.code)}}}
else await widths(true)
await verify.click();await p.getByText("Verified recovery preview",{exact:true}).waitFor();const now=await x.current();assert.deepEqual({...now,presenceCheckedAt:0},{...before,presenceCheckedAt:0})
detail="Disposable store 1 only. Encrypted store backup and verified recovery preview. No restore commit. "+(kind==="C02"?"Cross-tenant, merchant and limited Executive verification and plan requests refused.":"Empty and populated history, light/dark, 200% pinch zoom, keyboard focus and touch. Table column alignment checked.")
console.log("WB "+JSON.stringify({id,status:"Passed",detail}))}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.stack.slice(0,190)}));process.exitCode=1}finally{await ctx.close();await rm(root,{recursive:true,force:true})}}
await browser.close()