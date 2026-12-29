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
import {createPkce,exchangeCode,refreshToken,BuildzyClient,authorizationUrl} from "../../developer-sdk/buildzy.mjs"
for(const key of ["T01","T02","T03","X01","X02","X03","X04","X05","E-T02","E-T03","E-X01","E-X02","E-X03","E-X04","E-X05"]){let a,b,c;const exe=key.startsWith("E-"),k=key.slice(-3),id=(exe?"EXE-R009-":"ADM-R078-")+k;try{a=await fixture(id.toLowerCase());const {x,p,token,slug}=a;
const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
await show(a,"appMarketplace");
const path="/admin/developer-center",post=(data,t=token)=>x.api(path,"POST",{...data,confirm:true},t),policy=(await api("/admin/public-api",token)).policy
await admin("public-api",{operation:"policy",enabled:true,revision:policy.revision,rate:120,confirm:true})
const redirectUri="https://example.com/callback",scopes=["store.read"]
dbs.set(x.executive,x);const mp="/admin/app-marketplace",op="/owner/app-marketplace",send=(body,t=token)=>x.api(mp,"POST",{confirm:true,...body},t),dec=(body,t=x.executive)=>x.api(op,"POST",{confirm:true,...body},t),read=(t=token)=>api(mp,t)
const own=async t=>{dbs.set(t,x);let page=await browser.newPage();await wire(page,x,t);await page.goto(base+"/owner");await page.getByText("Application marketplace",{exact:true}).first().click();return {p:page}}
if(exe)c=await own(x.executive)
const submit={operation:"submit",name:"QA scope app",description:"Store lookup",category:"Analytics",version:"1.0",price:0,scopes,redirectUri}
if(["X02","X03"].includes(k)){for(const bad of [{name:""},{price:-1},{price:1000001},{scopes:[]},{name:"A".repeat(81)},{termDays:30}])assert.equal((await send({...submit,...bad})).code,400)
submit.name="T".repeat(80)}
const review=async(body,status)=>{let {id:listingId}=await ok(send(body));const req={listingId,revision:1,status,reason:"Test decision",operation:"decision"}
assert.ok((await api(op,x.executive)).listings.some(r=>r.id===listingId&&r.status==="Pending"))
if(k==="X05"&&exe)await faults(op,"POST",req)
let t=x.executive;if(k==="X04"&&exe){t=(await ok(x.login("exec","owner"))).token;b=await own(t)}
await ok(dec(req,t));await b?.p.close();for(let i=0;i<2;i++)assert.equal((await dec(req)).code,409);return listingId}
await review({...submit,name:"R"},"Rejected")
const paid=await review({...submit,name:"Paid",price:1000000,termDays:30},"Published")
const install={operation:"install",listingId:paid,revision:2,scopes}
assert.equal((await send(install)).code,409)
install.listingId=await review(submit,"Published")
b=await loginAgain(a);await show(b,"appMarketplace")
assert.ok((await read(b.token)).listings.some(r=>r.id===install.listingId&&r.status==="Published"))
assert.equal((await send({...install,scopes:[]})).code,409);assert.equal((await send({...install,confirm:false})).code,400)
if(k==="X05"&&!exe)await faults(mp,"POST",install)
const {appId:clientId}=await ok(send(install,b.token))
for(let i=0;i<2;i++)assert.equal((await ok(send(install))).appId,clientId)
const installed=(await read()).installs.filter(i=>i.appId===clientId);assert.equal(installed.length,1)
const app=(await api(path,token)).apps.find(item=>item.id===clientId),environment="qa",state=crypto.randomUUID(),{verifier,challenge}=createPkce()
const start=new URL(authorizationUrl({environment,clientId,redirectUri,scopes,state,challenge}));assert.equal(start.origin,base)
const auth={operation:"browserAuthorize",id:clientId,revision:app.revision,scopes,redirectUri,state,challenge,challengeMethod:"S256",responseType:"code"}
const result=await ok(post(auth,b.token)),cb=new URL(result.redirect);assert.equal(cb.searchParams.get("state"),state);assert.equal(cb.origin,"https://example.com")
for(let i=0;i<2;i++)assert.equal((await post(auth)).code,409)
const fetcher=(url,opt)=>{assert.equal(new URL(url).origin,base);return worker.fetch(new Request("https://storeengine-api.test"+new URL(url).pathname,opt),x.env)}
const exchange=()=>exchangeCode({environment,clientId,code:cb.searchParams.get("code"),verifier,redirectUri,fetcher}),grant=await exchange();await assert.rejects(exchange());const client=token=>new BuildzyClient({environment,token,fetcher})
const original=client(grant.access_token);assert.equal((await original.store()).slug,slug);await assert.rejects(original.listProducts())

await ok(send({operation:"uninstall",listingId:install.listingId,revision:installed[0].revision}));await assert.rejects(original.store());await assert.rejects(refreshToken({environment,clientId,refreshToken:grant.refresh_token,fetcher}))
await b.p.close();b=await loginAgain(a);await show(b,"appMarketplace");assert.ok((await read(b.token)).installs.some(r=>r.appId===clientId&&r.status==="Uninstalled"))
if(exe){await c.p.close();c=await own((await ok(x.login("exec","owner"))).token)}
report(id,"Passed","Listing rejection and approval. Repeated decisions 409, 30-day unpaid denied. Exact consent, idempotent install and scoped token. Uninstall revoked read and refresh. "+({X02:"Missing scopes and invalid cost/name rejected.",X03:"Listing controls: 1,80,81 chars, price -1,0,1000000,1000001.",X05:"Transport faults then retry."}[k]||""))
}catch(e){report(id,"Partial",e.stack.slice(0,300));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()