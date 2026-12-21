import {themes as palettes} from '../src/themes.js';import {executiveThemeStyle} from '../src/executiveTheme.js';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import {build} from 'esbuild';import {setup} from '../../cloudflare/qa1113Fixture.mjs';import {adminTabLabels} from '../../checkout-service/packageNavigation.mjs';
const bundle=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts";import {AccountPortal} from "./src/Management";import "./src/style.css";import "./src/adminTables.css";createRoot(document.getElementById("root")).render(<AccountPortal role="owner" Dashboard={Owner}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch();const origin="https://fixture.example";

const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};

for(const kind of ["T01","X05","X06"]){const id="EXE-R001-"+kind,errors=[],ops=[];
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

p.setDefaultTimeout(6000);let fault=false,hits=0,writes=0;
try{
const x=await setup(),a=x.executive;const before=await x.current();
await p.addInitScript(()=>{window.NW_LOCAL={checkoutOrigin:location.origin,request:async(path,method="GET",body)=>{const r=await fetch("/api"+path,{method,body:body?JSON.stringify(body):undefined});const data=r.status===204?null:await r.json();if(!r.ok)throw Object.assign(Error(data?.message||"Unavailable"),{status:r.status});return data}}});
p.on("pageerror",e=>errors.push(e.message.slice(0,90)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url());if(u.origin!==origin)return route.abort();
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"text/javascript":"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(u.pathname)).text});

if(u.pathname.startsWith("/api/")){
if(fault&&u.pathname==="/api/owner/stores"){hits++;await new Promise(r=>setTimeout(r,380));if(typeof fault==="string")return route.abort(fault);return route.fulfill({status:fault,json:{message:"QA read unavailable"}})}
ops.push(u.pathname.slice(4)+u.search);const v=await x.api(u.pathname.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);return route.fulfill(v.code===204?{status:204}:{status:v.code,json:v.data??{}})}
return route.fulfill({contentType:"text/html",body:'<!doctype html><div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})});

await p.goto(origin+"/owner.html#/owner#stores");await p.locator('.executiveStoreCard').first().waitFor();
const field=p.getByLabel("Search stores"),card=p.locator('.executiveStoreCard');const active=async()=>{await field.fill("Alpha");await p.getByLabel('Store status').selectOption('Active');assert.equal(await card.count(),1);await card.click();await p.waitForTimeout(200);assert.match(await p.locator('main').innerText(),/Alpha/)};let detail;
if(kind==="X05"){for(const code of ["internetdisconnected","timedout",409,429,503]){await active();const old=hits;fault=code;await p.reload();await p.waitForTimeout(700);assert.ok(hits>old);assert.equal(await card.count(),0);assert.match(await p.locator("body").innerText(),/unavailable|error|failed|network|retry|fetch|reach/i);fault=false;await p.reload();await p.locator(".executiveNavigation").getByRole("button",{name:"Stores & approvals",exact:true,includeHidden:true}).evaluate(e=>e.click());await card.first().waitFor()}await active();detail="Delayed offline, timeout, 409, 429 and 503 on store list, no stale rows exposed, retry, search, filter and detail verified."}
else if(kind==="T01"){await active();await p.reload();await p.waitForTimeout(480);assert.match(await p.locator('main').innerText(),/Alpha/);assert.equal((await x.current()).name,before.name);detail="Filtered two active stores, opened matching store and verified after reload and API readback."}
else{const btn=p.locator(".executiveNavigation").getByRole("button",{name:"Stores & approvals",exact:true});const themes=palettes.map(t=>[t.id,executiveThemeStyle(t.id)]);const setZoom = async value => sw.evaluate(async ({
                origin,
                value
            }) => {
                const tabs = await chrome.tabs.query({});
                const tab = tabs.find(t => t.url?.startsWith(origin));
                if (!tab) throw Error("QA tab unavailable");
                await chrome.tabs.setZoom(tab.id, value);
                return chrome.tabs.getZoom(tab.id);
            }, {
                origin,
                value
            });
            const dpr=await p.evaluate(()=>devicePixelRatio);for(const z of [1,2]){assert.equal(await setZoom(z),z);await p.waitForFunction(v=>Math.abs(devicePixelRatio-v)<0.05,dpr*z);for(const width of [320,390,768,1280,1920]){await p.setViewportSize({width:width*z,height:900*z});assert.equal(await p.evaluate(()=>innerWidth),width);
const checkLayout=async()=>{const problem=await p.evaluate(themes=>{const el=document.querySelector('[data-executive-theme]');for(const [id,style] of themes){el.dataset.executiveTheme=id;for(const [k,v] of Object.entries(style))el.style.setProperty(k,v);if(document.documentElement.scrollWidth>innerWidth+2)return id}return null},themes);assert.equal(problem,null,"overflow "+width+" "+z+" "+problem)};await field.fill("not present");await p.getByText("No matching stores.").waitFor();await checkLayout();await field.fill("Alpha");await field.focus();await p.keyboard.press("Tab");assert.ok(await p.evaluate(()=>document.activeElement!==document.body));await checkLayout();await card.tap();await p.waitForTimeout(100);assert.match(await p.locator('main').innerText(),/Alpha/);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"overflow "+width+" "+z);await p.reload();await p.locator(".executiveNavigation").getByRole("button",{name:"Stores & approvals",exact:true,includeHidden:true}).evaluate(e=>e.click());await card.first().waitFor()}}detail="Empty search and populated result at five widths, keyboard, touch, native 100/200% zoom. All theme sets."}
assert.deepEqual(errors,[]);console.log("WB "+JSON.stringify({id,status:"Passed",detail}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.message.slice(0,130)}));process.exitCode=1}finally{await ctx.close();await rm(root,{recursive:true,force:true})}}
await browser.close()