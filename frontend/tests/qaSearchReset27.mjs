import {themes as palettes} from '../src/themes.js';import {executiveThemeStyle} from '../src/executiveTheme.js';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import {build} from 'esbuild';import {setup} from '../../cloudflare/canvasFixture.mjs';import {adminTabLabels} from '../../checkout-service/packageNavigation.mjs';
const bundle=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts";import {AccountPortal} from "./src/Management";import "./src/style.css";import "./src/adminTables.css";createRoot(document.getElementById("root")).render(<AccountPortal role="owner" Dashboard={Owner}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch();const origin="https://fixture.example";

const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};

import {navigationAllowed} from "../../checkout-service/packageNavigation.mjs"
const cases=["T02","T03"].map(k=>["EXE-R016-"+k,"My profile",k]);for(const [id,name,task] of cases){const kind=id.slice(-3),errors=[],ops=[];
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

const time=Date.now;let offset=0;Date.now=()=>time()+offset;const oldFetch=globalThis.fetch
try{const yes=async promise=>{const {code,data}=await promise;assert.ok(code>=200&&code<300,code+" "+String(data?.message||"").slice(0,64));return data}
const merchant=(await x.login("a")).data.token
x.env.PORTAL_MFA_ENCRYPTION_SECRET=crypto.randomUUID()+crypto.randomUUID()
const {totp}=await import("../../cloudflare/portalSecurity.mjs")
const sec=b=>yes(x.api("/owner/security","POST",b,a)),m=await sec({action:"begin"})
const secret=Uint8Array.from(m.secret.split("").map(c=>"ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5,"0")).join("").match(/.{8}/g),v=>parseInt(v,2))
const otp=async()=>{offset+=31000;return totp(secret,Math.floor(Date.now()/30000))}
await sec({action:"enable",code:await otp(),revision:m.revision})
const auth=async()=>{const ch=await yes(x.login("exec","owner"));assert.ok(ch.challenge);return (await yes(x.api("/auth/owner/mfa","POST",{challenge:ch.challenge,code:await otp()}))).token}
a=await auth()

const second=await auth()
const code=crypto.randomUUID(),password=crypto.randomUUID()
let consumed=false,mail=0
await p.route("**/api/auth/password-reset",async r=>{mail++;assert.equal(r.request().postDataJSON().email,original.email);return r.fulfill({json:{message:"QA simulated mailbox"}})})
await p.getByRole("button",{name:"Send password update link"}).click();await p.waitForTimeout(480);assert.equal(mail,1)
globalThis.fetch=async(url,o)=>{assert.equal(new URL(url).pathname,"/v1/accounts:resetPassword");const body=JSON.parse(o.body);if(body.oobCode!==code||consumed)return Response.json({error:{message:"INVALID_OOB_CODE"}},{status:400});if(body.newPassword){assert.equal(body.newPassword,password);consumed=true}return Response.json({email:original.email,requestType:"PASSWORD_RESET"})}
const reset=body=>x.api("/auth/password-reset-complete","POST",{code,...body})
assert.ok((await yes(reset({action:"verify"}))).valid);assert.ok((await yes(reset({action:"complete",password,confirmation:password}))).complete);assert.ok(consumed);assert.equal((await reset({action:"verify"})).code,400);globalThis.fetch=oldFetch
for(const token of [a,second])assert.ok([401,403].includes((await x.api("/owner/profile","GET",undefined,token)).code))
assert.equal((await x.api("/admin/settings","GET",undefined,merchant)).code,200);a=await auth();assert.equal((await profile()).email,original.email);assert.ok((await yes(x.api("/owner/security","GET",undefined,a))).enabled)
detail="Executive profile password reset via isolated mailbox and Firebase simulators. One-use reset, two sessions revoked, unrelated merchant still active. Fresh sign-in required MFA and retained profile."
}finally{Date.now=time;globalThis.fetch=oldFetch}
console.log("WB "+JSON.stringify({id,status:"Passed",detail}))}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.stack.slice(0,190)}));process.exitCode=1}finally{await ctx.close();await rm(root,{recursive:true,force:true})}}
await browser.close()