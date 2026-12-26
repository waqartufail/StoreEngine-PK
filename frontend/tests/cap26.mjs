async function readyCountries(p){
 for(let i=0;i<4;i++){
 await p.locator('select[name="businessCountry"]:enabled option[value="PK"],button:has-text("Retry loading countries")').first().waitFor({state:"attached",timeout:20000});
 const btn=p.getByRole('button',{name:"Retry loading countries"});
 if(!await btn.isVisible())return;
 await p.waitForTimeout(1500*(i+1));if(await btn.isVisible())await btn.click();
 }
 await p.locator('select[name="businessCountry"]:enabled option[value="PK"]').waitFor({state:"attached",timeout:20000});
}
import assert from "node:assert/strict";
import {
    randomBytes
} from "node:crypto";
import {
    mkdir,
    writeFile,
    mkdtemp,
    rm
} from "node:fs/promises";
import {
    tmpdir
} from "node:os";
import {
    join
} from "node:path";
import {
    chromium
} from "playwright-core";
const base = "https://storeengine-qa-web.pages.dev",
    expected = "c4669892eb42274bdefe4d970f9bb2de6a9d1036";
const results = [],
    fixtures = [];
let browser, paid = 0;
const run = process.env.GITHUB_RUN_ID + "-" + process.env.GITHUB_RUN_ATTEMPT;

function report(id, status, detail) {
    results.push({
        id,
        status,
        detail
    });
    console.log("QA07_CANVAS " + JSON.stringify(results.at(-1)));
}
async function check(id, fn) {
    try {
        report(id, "Passed", await fn());
        return true;
    } catch (e) {
        report(id, "Failed", String(e.message).split("\n")[0].slice(0, 200));
        return false;
    }
}
async function api(path, token, method = "GET", body, attempt=0) {
    const r = await fetch(base + "/api" + path, {
        method,
        headers: {
            Origin: base,
            "X-NW-Request": "portal",
            ...(token ? {
                Authorization: "Bearer " + token
            } : {}),
            ...(body ? {
                "Content-Type": "application/json"
            } : {})
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(25000)
    });
    if(method==="GET"&&attempt<2&&[503,409].includes(r.status)){console.log("Read retry",r.status,path.split("?")[0]);await new Promise(r=>setTimeout(r,2000*(attempt+1)));return api(path,token,method,body,attempt+1)}
    assert.equal(r.status, 200, method + " " + path + " HTTP " + r.status + (r.ok ? "" : " " + String((await r.json().catch(() => null))?.message || "").slice(0, 180)));
    return r.json();
}
const response = (p, path, method = "POST") => p.waitForResponse(r => new URL(r.url()).origin === base && new URL(r.url()).pathname === "/api" + path && r.request().method() === method, {
    timeout: 11000
});
import {themes} from "../src/themes.js";import {setup} from "../../cloudflare/canvasFixture.mjs";
import worker from "../../cloudflare/worker.mjs";
import {build} from "esbuild";
import {readFile} from "node:fs/promises";
const bundle=await build({entryPoints:["src/main.jsx"],bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const dbs=new Map(),bySlug=new Map(),mediaOwner=new Map();
async function fetch(url,opts={},x){
 const u=new URL(url);assert.equal(u.origin,base);assert.ok(u.pathname.startsWith("/api/"));
 const headers=new Headers(opts.headers);headers.set("Origin",base);headers.set("X-NW-Request","portal");
 const token=(headers.get("Authorization")||"").replace(/^Bearer /,"");
 const tenant=x||dbs.get(token)||bySlug.get(u.pathname.split('/')[3])||mediaOwner.get(u.pathname)||fixtures[0].x;
 const r=await worker.fetch(new Request("https://storeengine-api.test"+u.pathname+u.search,{...opts,headers}),tenant.env);
 if(u.pathname==="/api/admin/media"&&opts.method==="POST"&&r.ok){const obj=await r.clone().json();if(obj.url)mediaOwner.set(new URL(obj.url).pathname,tenant)}
 return r
}
async function wire(p,x,token){
p.setDefaultTimeout(8800);p.on("pageerror",e=>console.log("Page exception",e.message.slice(0,85)));
await p.context().route("**/*",async route=>{const r=route.request(),u=new URL(r.url());
if(u.origin!==base)return route.abort();
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"text/javascript":"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(u.pathname)).text});
if(u.pathname==="/store-template.html")return route.fulfill({contentType:"text/html",body:await readFile("public/store-template.html")});
if(u.pathname.startsWith("/api/")){
 if(u.pathname.includes("subscription-payments")&&r.method()!=="GET"){paid++;return route.abort()}
 const headers=new Headers(r.headers());if(token)headers.set("Authorization","Bearer "+token);
 const result=await fetch(u.href,{method:r.method(),headers,body:r.postDataBuffer()||undefined},x);
 return route.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:Buffer.from(await result.arrayBuffer())})}
if(!r.isNavigationRequest())return route.abort();
return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})})}
async function sign(x,p){const v=await x.login("a");assert.equal(v.code,200);dbs.set(v.data.token,x);await wire(p,x,v.data.token);return v.data.token}
async function fixture(letter,plan="Apex"){
 const slug="qa07b-ci-"+run+"-"+letter,x=await setup({plan,slug});bySlug.set(slug,x);
 const p=await browser.newPage({viewport:{width:1280,height:900}});const token=await sign(x,p);const f={slug,x,p,token};fixtures.push(f);await p.goto(base+"/admin#dashboard");return f}
async function loginAgain(f){const p=await browser.newPage();const token=await sign(f.x,p);await p.goto(base+"/admin#dashboard");return {...f,p,token}}
async function activate(f,plan){assert.equal((await settings(f)).brand.slug,f.slug)}

async function request(path, token, method = "GET", body) {
    return fetch(base + "/api" + path, {
        method,
        headers: {
            Origin: base,
            "X-NW-Request": "portal",
            ...(token ? {
                Authorization: "Bearer " + token
            } : {}),
            ...(body ? {
                "Content-Type": "application/json"
            } : {})
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(25000)
    });
}
const recovery = f => api("/admin/design-recovery", f.token);
const settings = f => api("/admin/settings", f.token);

browser=await chromium.launch();

import {adminTabLabels as labels} from '../../checkout-service/packageNavigation.mjs';
async function show(f,tab){const p=f.p;await p.waitForTimeout(950);await p.evaluate(t=>location.hash=t,tab);await p.waitForTimeout(490);const title=await p.locator('main h1').first().innerText();console.log("TAB",tab,title);assert.equal(title,tab==="dashboard"?"Admin dashboard":labels[tab]);return p}

import {seoHead} from "../../checkout-service/seoPublic.mjs";

import {buildChannelFeed} from "../../checkout-service/channelFeed.mjs"
for(const num of [94,95])for(const k of ["X03"]){
const id="ADM-R0"+num+"-"+k,slug=id.toLowerCase();let f,b
try{
f=await fixture(slug);const {p,token,x}=f,errors=[];p.on("pageerror",e=>errors.push(e.message))
const path="/admin/channel-requests",list=async(t=token)=>(await api(path,t)).rows
const payload={action:"add",name:"QA Market",website:"https://fixtures.example",mode:"request",capabilities:["product feed"]}
const mutate=(d,t=token)=>request(path,t,"PUT",d)
const showAdd=async f=>{await show(f,"commerceChannels");const page=f.p;const add=page.locator(".bzChannelDirectory").getByRole("button",{name:"Add Channel"});await add.click();await page.getByRole("button",{name:/Other . custom channel/}).click();await page.getByLabel("Channel name").fill(payload.name);await page.getByLabel("Official website").fill(payload.website)}
await showAdd(f);const submit=p.getByRole("button",{name:"Submit integration request"});await submit.waitFor()
assert.deepEqual(await list(),[])
if(k==="T03"){for(const plan of ["Launch","Momentum","Scale"]){const low=await fixture(slug+plan.toLowerCase(),plan);assert.equal((await mutate(payload,low.token)).status,403);await low.p.close()}}
if(k==="X02"){for(const patch of [{name:""},{mode:"none"},{website:"bad"},{capabilities:[]}]){assert.equal((await mutate({...payload,...patch})).status,400);assert.deepEqual(await list(),[])}}
if(k==="X04"){b=await loginAgain(f);assert.equal((await mutate(payload,b.token)).status,200);for(let i=0;i<2;i++)assert.equal((await mutate(payload)).status,409);assert.deepEqual(await list(),await list(b.token))}
else{
if(["C03","X05"].includes(k)){for(const code of ["internetdisconnected","timedout",409,429,503]){
await p.route("**/api"+path,async r=>{await new Promise(done=>setTimeout(done,400));return typeof code==="string"?r.abort(code):r.fulfill({status:code,json:{message:"Test rejection"}})},{times:1})
await submit.click();await p.waitForTimeout(90);assert.ok(await submit.isDisabled());await p.waitForTimeout(690);assert.equal(await submit.isDisabled(),false);assert.deepEqual(await list(),[]);assert.equal(await p.getByText("Integration request submitted.",{exact:true}).count(),0)}}
const wait=response(p,path,"PUT");await submit.click();assert.equal((await wait).status(),200)
}
const rows=await list();assert.equal(rows.length,1);assert.equal(rows[0].status,"Requested");assert.equal(rows[0].name,payload.name)
if(k==="T02"){const review=status=>x.api("/owner/channel-requests","PUT",{storeId:1,id:rows[0].id,status},x.executive);for(const s of ["Under review","Planned","Declined"]){assert.equal((await review(s)).code,200);assert.equal((await list())[0].status,s)}}
if(k==="X03"){
for(let j=2;j<=12;j++)assert.equal((await mutate({...payload,name:"Market "+j})).status,200);assert.equal((await mutate({...payload,name:"Market 13"})).status,429);const seeded=await setup({plan:"Apex",channelRequests:Array.from({length:29},(_,i)=>({...payload,id:crypto.randomUUID(),status:"Requested",name:"Fixture "+i}))});const st=(await seeded.login("a")).data.token;dbs.set(st,seeded);assert.equal((await list(st)).length,29);assert.equal((await mutate(payload,st)).status,200)
assert.equal((await list(st)).length,30);assert.equal((await mutate({...payload,name:"Market 31"},st)).status,409)
assert.equal((await mutate(payload,"expired")).status,401)
const feed=buildChannelFeed([0,1,10].map((stock,id)=>({id:id+1,name:"Leaf",description:"Tea",imageUrl:"https://images.example/leaf.png",stock,salePrice:150})),"https://fixture.example/")
assert.deepEqual(feed.rows.map(r=>r.availability),["out_of_stock","in_stock","in_stock"])
}
if(k==="C01"){for(const width of [360,768,1280,1920])for(const colorScheme of ["light","dark"]){await p.setViewportSize({width,height:860});await p.emulateMedia({colorScheme});await p.keyboard.press("Tab");assert.ok(await p.evaluate(()=>document.activeElement!==document.body&&document.documentElement.scrollWidth<=innerWidth+2))}}
if(!b)b=await loginAgain(f)
await show(b,"commerceChannels");assert.deepEqual(await list(),await list(b.token))
await b.p.locator('.merchantNavGroup[data-module="channels"] button').filter({hasText:payload.name}).first().waitFor({state:'attached'})
assert.deepEqual(errors,[])
const extra=({X03:"0/1/30 accepted, 31 denied, independent 12-request throttle checked, invalid session refused, stock 0/1/10 feed.",X04:"Stale repeat twice rejected 409.",X02:"Invalid name, website, mode and capabilities refused.",T02:"Executive Under review, Planned, Declined reflected in merchant API. Planned is the available equivalent.",T03:"Three lower tiers denied.",C01:"Four widths, dark/light and keyboard focus.",X05:"Offline, timeout and 409/429/503 disabled form then retried without duplicates.",C03:"Initial empty list, simulated failures and successful retry."})[k]||""
report(id,"Passed","Channel request persisted once. Verified menu and API from second session. "+extra)
}catch(e){report(id,"Partial",e.message.slice(0,165));process.exitCode=1}finally{await f?.p.close();await b?.p.close()}}
await browser.close()