import {themes as palettes} from '../src/themes.js';import {executiveThemeStyle} from '../src/executiveTheme.js';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import {build} from 'esbuild';import {setup} from '../../cloudflare/canvasFixture.mjs';import {adminTabLabels} from '../../checkout-service/packageNavigation.mjs';
const bundle=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts";import {AccountPortal} from "./src/Management";import "./src/style.css";import "./src/adminTables.css";createRoot(document.getElementById("root")).render(<AccountPortal role="owner" Dashboard={Owner}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch();const origin="https://fixture.example";

const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};

import {navigationAllowed} from "../../checkout-service/packageNavigation.mjs"
const cases=[["EXE-R005-T05","Plans & fees","tier"],["EXE-R005-T06","Plans & fees","tier"],["EXE-R005-X01","Plans & fees","tier"]];for(const [id,name,task] of cases){const kind=id.slice(-3),errors=[],ops=[];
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
const x=await setup(),a=x.executive;const before=await x.current();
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


const main=p.locator('main').last();let passed=false;const num=+id.slice(5,8);const old=await x.current();const path=ops.filter(o=>o.startsWith("/owner/")&&!["/owner/profile","/owner/access","/owner/plans","/owner/stores","/owner/fees"].includes(o)).at(-1)||({5:"/owner/plans",16:"/owner/profile"})[num];
if(path)assert.equal((await x.api(path,"GET",undefined,a)).code,200,path);
detail="Opened "+name+", verified heading and "+(path||"workspace")+" in isolated Executive portal. Remaining action "+task;


const pane=main.locator(".bzExecutivePlans"),btn=label=>pane.getByRole("button",{name:label,exact:true}),field=label=>pane.getByLabel(label,{exact:true}),get=async path=>{const r=await x.api("/owner/"+path,"GET",undefined,a);assert.equal(r.code,200);return r.data}
const tiers=["Launch","Momentum","Scale","Apex"]
if(["T04","T05","T06"].includes(kind)){
const tree=()=>get("package-features"),original=await tree()
const count=()=>pane.locator('input[type="checkbox"]:visible').count(),initial=await count()
await btn("Expand all").click();assert.ok(await count()>initial);await btn("Collapse all").click();assert.equal(await count(),initial)
const search=p.getByPlaceholder("Search menus or permissions");await search.fill("Products");await p.waitForTimeout(380)
const choose=pane.locator('input[type=checkbox][aria-label^="Launch Products"]').first()
console.log("PERMS",await pane.locator("input[type=checkbox]:visible").evaluateAll(es=>es.slice(0,12).map(e=>e.ariaLabel)))
await choose.uncheck();if(await choose.evaluate(x=>x.indeterminate)){await choose.click();await choose.uncheck()}
if(kind==="T05"){await p.route("**/api/owner/package-features",r=>r.fulfill({status:503,json:{message:"Retry permission change"}}),{times:1});await btn("Save Permissions").click();await p.waitForTimeout(640);assert.deepEqual(await tree(),original);assert.equal(await choose.isChecked(),false);assert.ok(await btn("Save Permissions").isEnabled())}
await btn("Save Permissions").click();await p.getByText("Permissions saved successfully.").waitFor();const changed=await tree();assert.notDeepEqual(changed,original)
const token=(await x.login("a")).data.token
console.log("GRANTS",Object.entries(changed.plans.find(t=>t.name==="Launch").features).filter(([key,v])=>v!==original.plans.find(t=>t.name==="Launch").features[key]))
const denied=await x.api("/admin/products","GET",undefined,token);assert.equal(denied.code,403)
const menu=async()=>navigationAllowed((await x.api("/admin/package-access","GET",undefined,token)).data,"products")
assert.equal(await menu(),false)
await choose.click();await btn("Save Permissions").click();await p.waitForTimeout(550);assert.equal(await menu(),true)
const launch=(await get("fees")).find(r=>r.name==="Launch");assert.equal(launch.limits.staff,0);assert.equal(launch.limits.gateways,1);assert.equal(launch.limits.channels,1)
const gateway={name:"One",action:"save",adapterId:"custom",environment:"sandbox",auth:"Bearer Token",checkoutMode:"hosted",requestedEnabled:false}
const install=body=>x.api("/admin/payment-providers","PUT",body,token)
assert.equal((await install(gateway)).code,200);assert.equal((await install({...gateway,name:"Two"})).code,409)
assert.equal((await x.api("/admin/products","GET",undefined,token)).code,200)
detail="Permission tree expanded/collapsed, Products search, Launch product grant revoked and saved. Same merchant session returned 403, then 200 on restore.";passed=true;detail+=" Navigation grants changed and restored. Launch still restricted to one provider after grant changes."+(kind==="T05"?" Rejected save preserved draft.":"")
}else{
for(const [i,tier] of tiers.entries()){
const edit=pane.locator("table.bzTierTable tr").filter({hasText:tier}).getByRole("button",{name:"Edit",exact:true});await edit.click()
await field("Regular plan fee (PKR)").fill("1000")
if(i!==3)await field("Free trial days").fill(String(i+3))
await field("Promotional pricing").check();await field("Discounted price (PKR)").fill("899.99");await field("Offer name").fill("Spring "+tier)
if(kind==="T02"){for(const width of [360,768,1280,1920]){await p.setViewportSize({width,height:920});await p.waitForTimeout(170);assert.ok(await pane.evaluate(el=>{const boxes=[...el.querySelectorAll("form input:enabled")].filter(x=>x.offsetWidth>0).map(x=>x.getBoundingClientRect());return document.documentElement.scrollWidth<=innerWidth+2&&!boxes.some((b,i)=>boxes.slice(i+1).some(a=>a.right>b.left+1&&a.left<b.right-1&&a.bottom>b.top+1&&a.top<b.bottom-1))}));await field("Offer name").focus();await p.keyboard.press("Tab")}}
const save=btn("Save changes")
if(kind==="X05"&&!i)for(const code of ["timedout","internetdisconnected",409,429,503]){
const pre=await get("fees");await p.route("**/api/owner/plans",async r=>{await p.waitForTimeout(360);return typeof code==="number"?r.fulfill({status:code,json:{message:"Unavailable"}}):r.abort(code)},{times:1})
await save.click();await p.waitForTimeout(115);assert.ok(await save.isDisabled());await p.waitForTimeout(770);assert.ok(await save.isEnabled());assert.equal(await field("Offer name").inputValue(),"Spring "+tier);assert.deepEqual(await get("fees"),pre)}
const wait=p.waitForResponse(r=>r.url().endsWith("/owner/plans")&&r.request().method()==="PUT");await save.click();assert.ok((await wait).ok());await p.waitForTimeout(560)
const info=(await get("fees")).find(r=>r.name===tier)
assert.equal(info.fee,899.99);assert.equal(info.freeDays,i===3?0:i+3);assert.equal(info.promotionLabel,"Spring "+tier);assert.equal(info.limits.channels,[1,3,6,6][i]);assert.equal(info.limits.staff,[0,3,10,null][i])
}
const fresh=(await x.login("a")).data.token;const merchant=await x.api("/admin/plans","GET",undefined,fresh);assert.equal(merchant.code,200)
await p.reload();await p.locator(".executiveNavigation").waitFor();await p.locator(".executiveNavigation").getByRole("button",{name,exact:true}).click();await pane.getByText("Spring Apex",{exact:true}).first().waitFor();for(const tier of tiers)assert.ok((await pane.innerText()).includes("Spring "+tier))
assert.equal((await x.current()).expiresAt,old.expiresAt);assert.deepEqual(errors,[])
detail="Synthetic Executive saved four offers at PKR 899.99 of 1000. Trial 3/4/5/0, staff and channel limits checked. Existing expiry unchanged. Merchant plan read and Executive reload verified."+(kind==="X05"?" Delayed timeout/offline/409/429/503 preserved inputs and fees.":kind==="T02"?" No field overlap or page overflow at 360/768/1280/1920.":"");const next=await browser.newPage();try{await next.addInitScript(()=>{window.NW_LOCAL={checkoutOrigin:location.origin,request:async(path,method="GET",body)=>{const r=await fetch("/api"+path,{method,body:body?JSON.stringify(body):undefined});const data=r.status===204?null:await r.json();if(!r.ok)throw Object.assign(Error(data?.message||"Unavailable"),{status:r.status});return data}}});
next.on("pageerror",e=>errors.push(e.message.slice(0,90)));
await next.route("**/*",async route=>{const r=route.request(),u=new URL(r.url());if(u.origin!==origin)return route.abort();
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"text/javascript":"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(u.pathname)).text});

if(u.pathname.startsWith("/api/")){
if(fault&&u.pathname==="/api/owner/stores"){hits++;return route.fulfill({status:503,json:{message:"QA read unavailable"}})}
ops.push(u.pathname.slice(4)+u.search);const v=await x.api(u.pathname.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);return route.fulfill(v.code===204?{status:204}:{status:v.code,json:v.data??{}})}
return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})});


await next.goto(origin+"/owner.html#/owner#stores");await next.locator(".executiveStoreCard").first().waitFor();await next.locator(".executiveNavigation").getByRole("button",{name,exact:true}).click()
await next.getByText("Spring Apex",{exact:true}).first().waitFor();for(const tier of tiers){assert.ok((await next.locator(".bzExecutivePlans").innerText()).includes("Spring "+tier));assert.equal(merchant.data.plans.find(z=>z.name===tier).fee,899.99)}
detail+=" Independent Executive browser confirmed all offers and merchant price list.";passed=true}finally{await next.close()}}
console.log("WB "+JSON.stringify({id,status:passed?"Passed":"Partial",detail}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.stack.slice(0,190)}));process.exitCode=1}finally{await ctx.close();await rm(root,{recursive:true,force:true})}}
await browser.close()