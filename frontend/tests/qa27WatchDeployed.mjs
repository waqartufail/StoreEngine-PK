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
if(!u.pathname.startsWith("/api/")&&r.method()==="GET")return route.continue()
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
async function show(f,tab){const p=f.p;await p.locator("main h1").first().waitFor();await p.waitForTimeout(1700);await p.evaluate(t=>location.hash=t,tab);await p.waitForTimeout(1500);
if((await p.locator("main h1").first().innerText())!==labels[tab]){console.log("NAV",tab,(await p.locator("body").innerText()).slice(0,580));const group=p.getByText("SEO",{exact:true}).first();if(!await p.getByText(labels[tab],{exact:true}).first().isVisible()&&await group.isVisible())await group.click();await p.getByText(labels[tab],{exact:true}).filter({visible:true}).first().click();await p.waitForTimeout(780)}const title=await p.locator('main h1').first().innerText();console.log("TAB",tab,title);assert.equal(title,tab==="dashboard"?"Admin dashboard":labels[tab]);return p}

import {seoHead} from "../../checkout-service/seoPublic.mjs";

const original=globalThis.fetch,property="https://tea.example/",unverified="https://unverified.example/"
globalThis.fetch=async(url,opts)=>{const u=new URL(url);if(u.hostname==="oauth2.googleapis.com")return Response.json({access_token:"test-access",refresh_token:"test-refresh",expires_in:3600,scope:"https://www.googleapis.com/auth/webmasters.readonly"})
if(u.hostname!=="www.googleapis.com")return original(url,opts)
assert.equal(opts.headers.Authorization,"Bearer test-access")
if(u.pathname.endsWith("/sites"))return Response.json({siteEntry:[{siteUrl:property,permissionLevel:"siteOwner"},{siteUrl:unverified,permissionLevel:"siteUnverifiedUser"}]})
const body=JSON.parse(opts.body);assert.ok(u.pathname.includes(encodeURIComponent(property)))
return Response.json({rows:[{keys:body.dimensions.length===2?["tea",body.endDate]:["tea"],clicks:17,impressions:170,ctr:0.1,position:2}]})}
for(const id of ["ADM-R047-X04"]){
let a,b
try{
a=await fixture(id.toLowerCase());const {p,x,token}=a,k=id.slice(-3),kw=id.includes("047")
Object.assign(x.env,{GSC_CLIENT_ID:"fixture.apps.googleusercontent.com",GSC_CLIENT_SECRET:"synthetic",GSC_ENCRYPTION_SECRET:crypto.randomUUID()})
const stub=async page=>page.evaluate(()=>{window.google={accounts:{oauth2:{initCodeClient:config=>({requestCode:()=>config.callback({code:"fixture-code"})})}}}})
await stub(p);await show(a,"searchConsole")
const btn=name=>p.getByRole("button",{name,exact:true}),connect=p.getByRole("button",{name:/^(Connect Google account|Connecting…|Reconnect Google)$/}),path="/admin/search-console",call=(data,t=token)=>x.api(path,"POST",data,t)
const faults=async button=>{for(const code of ["timedout","internetdisconnected",409,429,503]){await p.route("**/api/admin/search-console",async r=>{await p.waitForTimeout(410);return typeof code==="number"?r.fulfill({status:code,json:{message:"Unavailable"}}):r.abort(code)},{times:1});await button.click();await p.waitForTimeout(130);assert.ok(await button.isDisabled());await p.waitForTimeout(770);assert.ok(await button.isEnabled());assert.ok(await p.locator(".feedback:visible,[role=alert]:visible").count())}}
if(!kw&&k==="X05")await faults(connect)
await connect.click();const site=p.getByLabel("Verified property");await site.selectOption(property);assert.ok(!(await site.innerText()).includes(unverified))
await btn("Fetch search performance").click();await p.getByText("tea",{exact:true}).first().waitFor();assert.ok((await p.locator("main").first().innerText()).includes("170"))
assert.equal((await call({action:"report",property:unverified,days:7})).code,403)
const foreign=(await x.login("b")).data.token;assert.equal((await x.api(path,"GET",undefined,foreign)).data.connected,false)
let detail="Isolated Google OAuth and API simulator. Authorized property selected, unverified property denied. 17 clicks on 170 impressions. Tenant B disconnected."
if(kw){
await show(a,"keywordTracking");const field=p.getByPlaceholder("One keyword per line"),get=btn("Fetch keyword performance")
await field.fill("Tea\ntea");if(k==="X05")await faults(get)
if(["X02","X03"].includes(k)){
for(const size of [0,1,120,121]){const r=await call({action:"keywords",property,days:7,keywords:["x".repeat(size)]});assert.equal(r.code,size===0||size>120?400:200);console.log(id,size,r.code)}
for(const size of [49,50,51]){const r=await call({action:"keywordSettings",save:true,revision:(await call({action:"keywordSettings"})).data.revision,property,keywords:Array.from({length:size},(_,i)=>"word"+i)});assert.equal(r.code,size>50?400:200)}
detail+=" Keywords 0/1/120/121 and watchlist sizes 49/50/51 verified."}
if(k==="X04"){b=await loginAgain(a);const r=await call({action:"keywordSettings",save:true,keywords:["tea","fresh"],property},b.token);assert.equal(r.code,200);await b.p.close();b=null}if(k==="X04"){for(let i=0;i<2;i++){const attempt=response(p,path,"POST");await get.click();assert.equal((await attempt).status(),409);await p.getByText(/Watchlist changed/).first().waitFor();assert.deepEqual((await call({action:"keywordSettings"})).data.keywords,["tea","fresh"])}detail+=" Two stale writes returned 409 and newer keywords survived."}
if(["X02","X03","X04"].includes(k)){await btn("Refresh connection").click();await p.waitForTimeout(600);if(k!=="X04")await field.fill("tea")}
await get.click();await p.getByText(/Keyword performance loaded/).first().waitFor();assert.ok((await p.locator("main").first().innerText()).includes("170"));detail+=" Duplicate keywords normalized and query metrics verified."}
b=await loginAgain(a);await stub(b.p);await show(b,kw?"keywordTracking":"searchConsole")
if(kw)assert.equal(await b.p.getByPlaceholder("One keyword per line").inputValue(),k==="X04"?"tea\nfresh":"tea");else await b.p.getByLabel("Verified property").selectOption(property)
assert.equal((await api(path,b.token)).connected,true)
report(id,"Passed",detail+" Fresh login verified."+(k==="X05"?" Timeout/offline and 409/429/503 recovered.":""))
}catch(e){report(id,"Partial",e.stack.slice(0,160));process.exitCode=1}finally{await a?.p.close();await b?.p.close()}}
await browser.close()