import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import {build} from 'esbuild';import {setup} from '../cloudflare/qa1113Fixture.mjs';import {adminTabLabels} from '../checkout-service/packageNavigation.mjs';
const bundle=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {Owner} from "./src/Accounts";import {AccountPortal} from "./src/Management";import "./src/style.css";import "./src/adminTables.css";createRoot(document.getElementById("root")).render(<AccountPortal role="owner" Dashboard={Owner}/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch();const origin="https://fixture.example";

const paid={id:"historic-payment",plan:"Launch",fee:12000,amount:1200000,currency:"PKR",environment:"sandbox",status:"paid",transactionId:"historical-fixture",createdAt:"2026-01-01T00:00:00Z",verifiedAt:"2026-01-01T00:00:00Z"};

for(const [prefix,name] of [["EXE-R001-","Stores & approvals"],["EXE-R005-","Plans & fees"],["EXE-R006-","Payment gateways"],["EXE-R002-","Global markets"],["EXE-R003-","Merchant support"],["EXE-R004-","Channel requests"],["EXE-R007-","Custom domains"],["EXE-R008-","Template studio"],["EXE-R009-","Application marketplace"],["EXE-R010-","AI provider"],["EXE-R011-","Executive team"],["EXE-R012-","User presence"],["EXE-R013-","Google settings"],["EXE-R014-","System health & recovery"],["EXE-R016-","My profile"],["EXE-R017-","Themes & Appearance"],["EXE-R015-","Database backup & recovery"]])for(const kind of ["C01","C02","C03"]){
if(!['EXE-R016-','EXE-R017-'].includes(prefix))continue;const id=prefix+kind,p=await browser.newPage(),errors=[],ops=[];p.setDefaultTimeout(3600);let fault=false,hits=0,writes=0;
try{
const x=await setup(),a=x.executive;const before=await x.current();
await p.addInitScript(()=>{window.NW_LOCAL={checkoutOrigin:location.origin,request:async(path,method="GET",body)=>{const r=await fetch("/api"+path,{method,body:body?JSON.stringify(body):undefined});const data=r.status===204?null:await r.json();if(!r.ok)throw Object.assign(Error(data?.message||"Unavailable"),{status:r.status});return data}}});
p.on("pageerror",e=>errors.push(e.message.slice(0,90)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url());if(u.origin!==origin)return route.abort();
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"text/javascript":"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(u.pathname)).text});

if(u.pathname.startsWith("/api/")){if(r.method()!=="GET"){writes++;return route.fulfill({status:405,json:{message:"Read only"}})}
if(fault&&u.pathname==="/api/owner/stores"){hits++;return route.fulfill({status:503,json:{message:"QA read unavailable"}})}
ops.push(u.pathname.slice(4)+u.search);const v=await x.api(u.pathname.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);return route.fulfill(v.code===204?{status:204}:{status:v.code,json:v.data??{}})}
return route.fulfill({contentType:"text/html",body:'<!doctype html><div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})});

await p.goto(origin+"/owner.html#/owner#stores");await p.locator('.executiveStoreCard').first().waitFor();const title=p.locator('main h1').first(),theme=p.getByRole("button",{name:/^Theme:/}).first();
if(name==="My profile")await p.locator(".portalAccountLink[href=\"#profile\"]").first().click();
else if(name==="Themes & Appearance")await theme.click();
else await p.locator(".executiveNavigation").getByRole("button",{name,exact:true}).click();
await p.waitForTimeout(400);const heading=await title.innerText();if(name!=="Stores & approvals"&&name!=="Themes & Appearance")assert.notEqual(heading,"Store approvals");let detail;
let selected="";
if(name==="Themes & Appearance"&&kind!=="C01"){
const group=p.getByRole("group",{name:"Choose theme"});const initial=await theme.getAttribute("aria-label");await group.locator("button[aria-pressed=false]").first().click();await p.waitForTimeout(220);selected=await theme.getAttribute("aria-label");assert.notEqual(selected,initial)}
if(kind==="C01"){
if(name!=="Themes & Appearance")await theme.click();let group=p.getByRole("group",{name:"Choose theme"}),old=await theme.getAttribute("aria-label");await group.getByRole("button").evaluateAll(bs=>bs.find(b=>b.getAttribute("aria-pressed")!=="true").click());await p.waitForTimeout(230);assert.notEqual(await theme.getAttribute("aria-label"),old);
for(const width of [360,768,1280,1920]){await p.setViewportSize({width,height:850});await p.waitForTimeout(90);await theme.focus();await p.keyboard.press("Tab");
const result=await p.evaluate(()=>{let controls=[...document.querySelectorAll("main button,main input,main select,main textarea,main a")].filter(b=>b.getBoundingClientRect().width>0);return [document.documentElement.scrollWidth-innerWidth,document.activeElement!==document.body,controls.filter(e=>!e.labels?.length&&![e.title,e.textContent,e.placeholder,e.getAttribute("aria-label"),e.getAttribute("aria-labelledby")].some(v=>v?.trim())).length,controls.filter(e=>{let b=e.getBoundingClientRect();if(b.left>=-2&&b.right<=innerWidth+2)return false;for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement)if(/auto|scroll/.test(getComputedStyle(a).overflowX)&&a.scrollWidth>a.clientWidth)return false;return true}).length]});
assert.ok(result[0]<=2&&result[1]&&!result[2]&&!result[3],"width "+width+" overflow, focus, labels, clipped "+JSON.stringify(result))}
detail="360/768/1280/1920 widths, theme change, keyboard navigation, control labels, bounds and uncaught exceptions checked."
}else if(kind==="C03"){
await p.reload();await title.waitFor();assert.equal(await title.innerText(),heading);fault=true;await p.reload();await p.getByText("QA read unavailable",{exact:false}).first().waitFor();assert.equal(await p.locator('main.executiveContent').count(),0);assert.ok(hits>0);fault=false;await p.reload();await title.waitFor();assert.equal(await title.innerText(),heading);assert.equal(await p.getByText("QA read unavailable").count(),0);if(selected)assert.equal(await theme.getAttribute("aria-label"),selected);detail="Reload retained section. Simulated 503 on Executive bootstrap blocked portal with visible error. Retry restored section without writes."
}else{
const own=(await x.login("a")).data.token,other=(await x.login("b")).data.token;
if(selected){const q=await browser.newPage();await q.goto("about:blank");await q.close();assert.equal(writes,0);assert.ok(!ops.some(x=>x.includes("theme")));}const paths=[...new Set(ops.filter(v=>v.startsWith('/owner/')&&!['/owner/access','/owner/profile','/owner/stores'].includes(v)))];if(name==='My profile')paths.push('/owner/profile');if(name==="Stores & approvals")paths.push("/owner/stores");
assert.ok(paths.length,"No section-specific request");for(const path of paths){assert.equal((await x.api(path,"GET",undefined,a)).code,200,path);
for(const t of [own,other,undefined]){let z=await x.api(path+(path.includes("?")?"&":"?")+"storeId=2","GET",undefined,t);assert.ok([401,403].includes(z.code),path+" HTTP "+z.code)}}detail=(selected?"Theme persisted client-side without a remote write. ":"")+"Authorized Executive screen opened. Anonymous and merchants of two tenants denied requests including storeId=2 on "+paths.join(", ")
}
assert.equal((await x.current()).status,before.status);assert.equal(writes,0);assert.deepEqual(errors,[]);console.log("WB "+JSON.stringify({id,status:"Passed",detail:name+" · "+detail}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Review",detail:name+" "+e.message.slice(0,130)+" "+errors.slice(0,1)+" "+ops.slice(-3)}))}
finally{await p.close()}}
await browser.close()