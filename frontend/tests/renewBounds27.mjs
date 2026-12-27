import {themes as palettes} from '../src/themes.js';import {executiveThemeStyle} from '../src/executiveTheme.js';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import {build} from 'esbuild';import {setup} from '../../cloudflare/canvasFixture.mjs';import {adminTabLabels} from '../../checkout-service/packageNavigation.mjs';
const bundle=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts";import {AccountPortal} from "./src/Management";import "./src/style.css";import "./src/adminTables.css";createRoot(document.getElementById("root")).render(<AccountPortal role="owner" Dashboard={Owner}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch();const origin="https://fixture.example";

const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};

import {navigationAllowed} from "../../checkout-service/packageNavigation.mjs"
const cases=["E2E-R016-X03","EXE-R015-X03"].map(id=>[id,"Database backup & recovery","X03"]);for(const [id,name,task] of cases){const kind=id.slice(-3),errors=[],ops=[];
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

const time=Date.now,start=time();let offset=0;Date.now=()=>time()+offset
try{
console.log(id,"empty list",initial.history.length)
await yesPolicy()
async function yesPolicy(){const b={...initial.policy,enabled:true,intervalHours:6,retentionDays:7,confirm:true};const saved=await call(b,"PUT");assert.ok(saved.code<300);assert.equal((await call(b,"PUT")).code,409);assert.equal((await view()).policy.intervalHours,6);console.log(id,"stale policy refused")}
const member=(await x.login("a")).data.token,beta=(await x.login("b")).data.token
const yes=async promise=>{const {code,data}=await promise;assert.ok(code>=200&&code<300,code+" "+String(data?.message||"").slice(0,85));return data}
const settings=(t=member)=>yes(x.api("/admin/settings","GET",undefined,t)),other=await settings(beta),original=await settings()
const backup=await yes(call({action:"create",scope:"store",storeId:1,confirm:true}));const backupId=(await view()).history[0].id
assert.equal((await view()).history.length,1);console.log(id,"one verified backup")
const key=[...vault.keys()][0],obj=vault.get(key);assert.ok(obj)
const bytes=new Uint8Array(await obj.arrayBuffer());bytes[0]^=1
vault.set(key,{...obj,arrayBuffer:async()=>bytes.buffer});const corrupt=await call({action:"verify",id:backupId});assert.ok(corrupt.code>=400);console.log(id,"corrupt",corrupt.code)
vault.set(key,obj);assert.equal((await yes(call({action:"verify",id:backupId}))).integrity,"Verified");console.log(id,"current OK")
await yes(x.api("/admin/brand","PUT",{...original.brand,name:"Recovery QA",version:original.version},member));assert.equal((await settings()).brand.name,"Recovery QA")
x.env.PORTAL_MFA_ENCRYPTION_SECRET=crypto.randomUUID()+crypto.randomUUID()
const {totp}=await import("../../cloudflare/portalSecurity.mjs")
const sec=b=>yes(x.api("/owner/security","POST",b,a)),m=await sec({action:"begin"})
const secret=Uint8Array.from(m.secret.split("").map(c=>"ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5,"0")).join("").match(/.{8}/g),v=>parseInt(v,2))
const otp=async()=>{offset+=31000;return totp(secret,Math.floor(Date.now()/30000))}
await sec({action:"enable",code:await otp(),revision:m.revision})
const auth=async()=>{const ch=await yes(x.login("exec","owner"));assert.ok(ch.challenge);return (await yes(x.api("/auth/owner/mfa","POST",{challenge:ch.challenge,code:await otp()}))).token}
a=await auth()
if(kind==="X02"){for(const id of ["",null,crypto.randomUUID()])assert.ok([400,404,409].includes((await call({action:"planRestore",id})).code))}
const maintenance=async(action,revision)=>yes(x.api("/owner/tenant-maintenance","POST",{action,storeId:1,confirmation:(action==="enable"?"MAINTAIN-":"RESUME-")+"1",reason:"Isolated workbook test",revision,code:await otp()},a))
await maintenance("enable",0)
const stale=await yes(call({action:"planRestore",id:backupId}));offset+=360000;assert.equal((await call({action:"restorePresentation",id:stale.id,confirmation:stale.confirmation,code:await otp()})).code,409);assert.equal((await view()).history.length,1);console.log(id,"expired preview refused")
const plan=await yes(call({action:"planRestore",id:backupId}));assert.equal(plan.storeId,1)
const body={action:"restorePresentation",id:plan.id,confirmation:plan.confirmation,code:await otp()}
if(kind==="X03")for(const status of kind==="C03"?[503]:["timedout","internetdisconnected",409,429,503]){
await p.route("**/api/owner/backups",async r=>{await p.waitForTimeout(350);return typeof status==="number"?r.fulfill({status,json:{message:"Interrupted"}}):r.abort(status)},{times:1})
const code=await p.evaluate(async body=>{try{return (await fetch("/api/owner/backups",{method:"POST",body:JSON.stringify(body)})).status}catch{return 0}},body);assert.equal(code,typeof status==="number"?status:0)
assert.equal((await view()).history.length,1)}
const result=await yes(call(body));assert.equal(result.status,"Restored");assert.ok(result.preBackup);assert.equal((await view()).history.length,2);assert.ok([404,409].includes((await call(body)).code))
await maintenance("resume",1);const fresh=(await x.login("a")).data.token;assert.equal((await settings(fresh)).brand.name,original.brand.name);assert.deepEqual((await settings(beta)).brand,other.brand)
const newExec=await auth();const second=await browser.newPage();await second.route("**/*",async r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(u.pathname==="/api/owner/backups")return r.fulfill({json:await yes(call(undefined,"GET",newExec))});return r.fulfill({body:"test"})});await second.goto(origin);assert.equal(await second.evaluate(async()=> (await (await fetch("/api/owner/backups")).json()).history.length),2);await second.reload();await second.goBack({timeout:1300}).catch(()=>{});await second.close()
console.log(id,"interrupted attempts retained one archive. Two verified snapshots after retry.")
detail="Empty, one and two snapshots. Six-hour policy and stale revision, corrupt object, current snapshot, expired preview, interruption, retry. Store presentation only. Disposable tenant, MFA and maintenance, name changed then restored. Pre-restore snapshot verified, replay denied, fresh login, second tenant unchanged. "+({X02:"Invalid snapshot IDs denied.",C03:"503 then retry.",X05:"Timeout, offline, 409/429/503, one successful commit."}[kind]||"")
}finally{Date.now=time}
console.log("WB "+JSON.stringify({id,status:"Passed",detail}))}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.stack.slice(0,190)}));process.exitCode=1}finally{await ctx.close();await rm(root,{recursive:true,force:true})}}
await browser.close()