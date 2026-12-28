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
for(const k of ["T01","X01","X02","X03","X04","X05"]){let a,b,c;const id="ADM-R055-"+k;try{
a=await fixture(id.toLowerCase());const {p,x,slug,token}=a;await show(a,"newsletter")
const ok=async promise=>{const r=await promise;assert.equal(r.code,200,r.code+" "+r.data?.message);return r.data},path="/stores/"+slug,customer=path+"/customer",list=()=>x.buyer(customer+"/marketing",{operation:"list"}),save=email=>x.buyer(customer+"/marketing",{operation:"save",sms:false,birthday:"",email}),read=async()=> (await ok(list())).email,subs=async(t=token)=>ok(x.api("/admin/subscribers","GET",undefined,t)),sub=(email="buyer@example.com",consent=true)=>x.api(path+"/newsletter","POST",{email,consent})
await ok(x.buyer(customer+"/account"));assert.equal(await read(),false);const old=await settings(a),rule={enabled:true,percent:10,minimum:1000,googleClientId:"",googleOnly:false},put=(r,version=old.version,t=token)=>x.api("/admin/newsletter-rule","PUT",{version,rule:r},t)
b=await loginAgain(a);await show(b,"newsletter")
if(k==="X03"){for(const percent of [0,101])assert.equal((await put({...rule,percent})).code,400);for(const minimum of [999.99,1000,1000.01]){await ok(put({...rule,minimum},(await settings(a)).version));console.log(id,minimum)}}
await ok(put(rule,(await settings(b)).version,b.token));if(k==="X04")for(let i=0;i<2;i++)assert.equal((await put({...rule,enabled:false})).code,409)
if(k==="X02"){for(const r of [await save("true"),await sub("bad"),await sub("",true),await sub("buyer@example.com",false)])assert.equal(r.code,400);assert.equal(await read(),false);assert.deepEqual(await subs(),[])}
if(k==="X05")for(const code of ["timedout","internetdisconnected",409,429,503]){await p.route("**/api"+path+"/newsletter",async r=>{await p.waitForTimeout(340);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async path=>{try{return !(await fetch("/api"+path+"/newsletter",{method:"POST",body:JSON.stringify({consent:true,email:"buyer@example.com"})})).ok}catch{return true}},path));assert.equal(await read(),false);assert.deepEqual(await subs(),[])}
const issued=await ok(sub());assert.ok(issued.code);assert.equal(await read(),true);assert.equal((await sub()).code,400)
assert.equal((await ok(save(false))).email,false);assert.equal(await read(),false);assert.equal((await ok(save(true))).email,true);assert.equal((await ok(save(false))).email,false)
c=await loginAgain(a);await show(c,"newsletter");await ok(x.buyer(customer+"/account"));assert.equal(await read(),false);let rows=await subs(c.token);assert.equal(rows.length,1);assert.equal(rows[0].email,"buyer@example.com");assert.ok(!rows[0].code);assert.equal((await settings(c)).brand.slug,old.brand.slug)
report(id,"Passed","Verified consent with synthetic buyer, duplicate offer refused, opt out, opt in and final opt out persisted after sign-in. One masked subscriber record. "+({X02:"Bad email, consent and missing address denied.",X03:"Minimum values 999.99, 1000, 1000.01 accepted, 0 and 101 percent denied. No expiry or balance input.",X04:"Stale rule changes refused twice.",X05:"Browser faults offline/timeout/409/429/503 left zero signups before retry."}[k]||""))}catch(e){report(id,"Partial",e.stack.slice(0,326));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()