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
async function fixture(letter){
 const slug="qa07b-ci-"+run+"-"+letter,x=await setup({plan:"Apex",slug});bySlug.set(slug,x);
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
async function show(f,tab){const p=f.p;await p.waitForTimeout(950);await p.evaluate(t=>location.hash=t,tab);await p.waitForTimeout(490);const title=await p.locator('main h1').first().innerText();console.log("TAB",tab,title);assert.equal(title,labels[tab]);return p}
import {seoHead,catalogSitemap} from '../../checkout-service/seoPublic.mjs';
for(const [num,tab] of [[41,'collectionSeo'],[42,'technicalSeo'],[47,'keywordTracking'],[49,'searchConsole']]){
const id='ADM-R0'+num+'-T01';const orig=global.fetch;try{
const f=await fixture('seo'+num),{slug,token}=f,origin=base,{env}=f.x;const path='/admin/search-console';let detail;
if(num>=47){const t=(await f.x.login("b")).data.token;dbs.set(t,f.x);Object.assign(env,{GSC_CLIENT_ID:"abc",GSC_CLIENT_SECRET:"synthetic",GSC_ENCRYPTION_SECRET:crypto.randomUUID()});
 const orig=global.fetch;let mode=0,tokens=0;const property='https://example.test/';
 global.fetch=async url=>{if(url.endsWith('/token')){tokens++;return Response.json({refresh_token:"refresh",access_token:"test",expires_in:tokens===1?-1:3600,scope:"https://www.googleapis.com/auth/webmasters.readonly"})}if(url.endsWith('/sites'))return Response.json({siteEntry:[{siteUrl:property,permissionLevel:'siteOwner'}]});if(mode===2)throw Error('offline');return Response.json(mode?{}:{rows:[{clicks:3}]})};
 
await show(f,tab);
const post=(action,opts={})=>api(path,token,'POST',{action,property,keywords:['tea'],...opts});await post("connect",{code:"test"});await post("test");assert.ok(tokens>=2);
await post('keywordSettings',{save:true});assert.equal((await post("keywordSettings")).property,property);
assert.equal((await post(num===47?'keywords':'report')).rows[0].clicks,3);if(num===47)assert.deepEqual((await post('keywordSettings')).keywords,['tea']);assert.equal((await api(path,t)).connected,false);assert.equal((await request(path,token,'POST',{action:"report",property:"other"})).status,403);
detail="Simulated Google OAuth, authorized property selection, token refresh and readback, 3 clicks, unrelated property denied and second tenant disconnected. No live Google account."}
else{
await show(f,tab);const seo=num===41?{contentSeo:{collection:{one:{title:"Teas",canonical:origin+"/one"}}}}:{sitemapExcluded:["store"]};
await api('/admin/seo/store',token,'PUT',{version:(await settings(f)).version,seo});const brand=(await settings(f)).brand;
if(num===41){const record=brand.seo.contentSeo.collection.one;const head=seoHead({origin,slug,brand,kind:"collection",recordId:"one",record:{name:"one",seo:record}});assert.match(head,/Teas/);assert.ok(head.includes(origin+"/one"));detail="Collection title and canonical persisted, generated public head verified."}
else{assert.deepEqual(catalogSitemap(origin,slug,{brand,products:[]}),[]);const localized={...brand,languages:{default:"en",packs:{en:{},ur:{}}}},head=seoHead({origin,slug,brand:localized,language:'ur'});for(const part of ['rel="canonical"','hreflang="ur"','hreflang="x-default"','lang=ur'])assert.ok(head.includes(part),part);assert.match(seoHead({origin,slug,brand,privatePage:true}),/noindex/);detail="Store sitemap exclusion persisted. Bilingual fixture canonical, hreflang, x-default and private noindex checked."}}
report(id,"Passed",detail)
}catch(e){report(id,"Partial",e.message.slice(0,140));process.exitCode=1}finally{global.fetch=orig}}
await browser.close()