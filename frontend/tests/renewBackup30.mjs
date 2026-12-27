import {themes as palettes} from '../src/themes.js';import {executiveThemeStyle} from '../src/executiveTheme.js';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import {build} from 'esbuild';import {setup} from '../../cloudflare/canvasFixture.mjs';import {adminTabLabels} from '../../checkout-service/packageNavigation.mjs';
const bundle=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts";import {AccountPortal} from "./src/Management";import "./src/style.css";import "./src/adminTables.css";createRoot(document.getElementById("root")).render(<AccountPortal role="owner" Dashboard={Owner}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch();const origin="https://fixture.example";

const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};

import {navigationAllowed} from "../../checkout-service/packageNavigation.mjs"
const cases=["X01","X02","X05","X06"].map(k=>["EXE-R015-"+k,"Database backup & recovery",k]);for(const [id,name,task] of cases){const kind=id.slice(-3),errors=[],ops=[];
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
async function widths(){for(const width of [320,390,768,1280,1920])for(const colorScheme of ["light","dark"]){await p.emulateMedia({colorScheme});await p.setViewportSize({width,height:950});const cdp=await ctx.newCDPSession(p);await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});assert.equal(await p.evaluate(()=>visualViewport.scale),2);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:1});await cdp.detach();await box.tap();await box.focus();await p.keyboard.press("Space");assert.ok(await button.isVisible())}}
if(kind==="X06")await widths()
if(kind==="X02"){for(const id of [null,"bad",crypto.randomUUID()]){const bad=await call({action:"verify",id});assert.ok([400,404,409].includes(bad.code))}assert.equal((await view()).history.length,0);assert.deepEqual((await view()).policy,initial.policy)}
await box.check();await rootEl.locator("label").filter({hasText:/^Frequency/}).locator("select").first().selectOption("6");await rootEl.locator("label").filter({hasText:/^Retention period/}).locator("select").first().selectOption("14")
if(kind==="X05"){for(const code of ["internetdisconnected","timedout",409,429,503]){let hit=0;await p.route("**/api/owner/backups",async r=>{hit++;await p.waitForTimeout(240);return typeof code==="number"?r.fulfill({status:code,json:{message:"QA failure"}}):r.abort(code)},{times:1});await button.click();await p.waitForTimeout(740);assert.equal(hit,1);assert.deepEqual((await view()).policy,initial.policy)}}
await button.click();await p.waitForTimeout(640);const saved=await view();assert.ok(saved.policy.enabled);assert.equal(saved.policy.intervalHours,6);assert.equal(saved.policy.retentionDays,14)
const made=await call({action:"create",scope:"store",storeId:1,confirm:true});assert.ok(made.code<300,JSON.stringify(made).slice(0,115));const history=(await view()).history;assert.equal(history.length,1);assert.equal(history[0].status,"Verified");assert.equal((await call({action:"verify",id:history[0].id})).code,200)
await rootEl.locator('h3:has-text("Backup history") + button').click();await p.waitForTimeout(420);assert.match(await rootEl.innerText(),/Verified/);if(kind==="X06")await widths()
const newToken=(await x.login("exec","owner")).data.token;const next=await browser.newPage();await next.route("**/*",async route=>{const r=route.request(),u=new URL(r.url());if(u.origin!==origin)return route.abort();if(u.pathname==="/api/owner/backups"){const v=await call(undefined,"GET",newToken);return route.fulfill({status:v.code,json:v.data})}return route.fulfill({body:"QA"})});await next.goto(origin);const data=await next.evaluate(()=>fetch("/api/owner/backups").then(r=>r.json()));assert.deepEqual(data.policy,saved.policy);assert.equal(data.history[0].id,history[0].id);await next.close();const current=await x.current(),changed=Object.keys(current).filter(k=>JSON.stringify(current[k])!==JSON.stringify(before[k]));console.log("changed",changed);assert.deepEqual(changed.filter(k=>!/presence|seen|online|lastActive|lastLogin|activity/i.test(k)),[])
let passed=true;detail="Isolated synthetic Executive and in-memory bucket. Scheduled every 6 hours with 14-day retention. Empty list to one verified encrypted store backup and fresh browser read. "+({X02:"Invalid and unknown snapshot references refused.",X05:"Offline, timeout and delayed 409/429/503 did not change schedule. Retry succeeded.",X06:"Light and dark, 320–1920, 200% pinch zoom, keyboard and touch."}[kind]||"")
console.log("WB "+JSON.stringify({id,status:"Passed",detail}))}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.stack.slice(0,190)}));process.exitCode=1}finally{await ctx.close();await rm(root,{recursive:true,force:true})}}
await browser.close()