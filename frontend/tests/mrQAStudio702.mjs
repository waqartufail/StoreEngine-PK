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

const ids=["ADM-R018-T02","ADM-R018-T03"]
for(const id of ids){
let a,b,v
try{
a=await fixture(id.toLowerCase());let {x,p,token,slug}=a
const url=base+"/store/"+slug,path="/stores/"+slug
const lay={canvas:{version:1,pages:{home:{blocks:[{id:"control-hero",type:"hero",label:"OLD Sunrise",text:"Summer tea",action:"Shop tea",href:"#catalog",composition:"text"},{id:"control-products",type:"products",label:"Catalog"}]}}}}
const q=await settings(a)
await api("/admin/brand",token,"PUT",{...q.brand,version:q.version,homepage:{...q.brand.homepage,layout:JSON.stringify(lay)}})
async function guest(label){
await v?.close();v=await browser.newPage();v.setDefaultTimeout(4100);await wire(v,x,null);await v.goto(url);await v.getByText(label,{exact:true}).first().waitFor();assert.doesNotMatch(await v.locator("body").innerText(),label==="OLD Sunrise"?/NEW Sunset/:/OLD Sunrise/)
const r=await x.api(path);assert.equal(r.code,200);assert.ok(JSON.stringify(r.data).includes(label));assert.ok((await settings(a)).brand.homepage.layout.includes(label));console.log(id,label,await v.locator("body").innerText().then(t=>t.slice(0,115)))}
await guest("OLD Sunrise")
if(id==="LIVE-R007-T01"){const c=v.getByText("Shop tea",{exact:true}).first();await c.click();await v.waitForTimeout(380);assert.ok(await v.locator("#catalog").count());report(id,"Passed","Static hero published via brand API. Public heading, CTA activation, catalog target and merchant state checked.");continue}
const old=a;a=await loginAgain(old);await old.p.close();p=a.p;async function stage(f){const w=f.p;w.setDefaultTimeout(4500);w.on("dialog",d=>d.accept());await w.waitForTimeout(1020);await w.evaluate(()=>location.hash="launchStudio");await w.waitForTimeout(720);console.log(id,"Heading",(await w.locator("main").first().innerText()).slice(0,125));await w.locator("main button.cta").filter({hasText:"Launch Studio"}).first().click()
await w.waitForTimeout(650);console.log("controls",await w.locator("[data-control-id]").count());return w.getByRole("region",{name:"Page canvas"}).locator('[data-control-id="control-hero"]')}
const hero=await stage(a)
async function edit(w,h,value){await h.locator('[data-bz-inline-copy="label"]').first().dblclick();const dialog=w.getByRole('dialog',{name:'Edit text on canvas'});await dialog.getByRole("textbox",{name:"Title",exact:true}).fill(value);await dialog.getByRole("button",{name:"Apply text"}).click();await h.getByText(value,{exact:true}).waitFor()}
if(id.endsWith("T05")&&id.includes("R017")){b=await loginAgain(a);const hb=await stage(b);await edit(b.p,hb,"NEW Sunset");await b.p.getByRole("button",{name:"Publish design",exact:true}).click();await b.p.waitForTimeout(1100);await guest("NEW Sunset");await edit(p,hero,"Conflict");const conflict=p.waitForResponse(r=>r.status()===409);await p.getByRole("button",{name:"Publish design",exact:true}).click();await conflict;await guest("NEW Sunset");report(id,"Passed","Two actual editors. Stale publish rejected 409, fresh guest and saved data preserved second edit.");continue}
if(id.includes("R003")){const f=await settings(a);const unsaved={...f.brand,theme:"royal"};if(unsaved.theme===f.brand.theme)unsaved.theme="neon";await guest("OLD Sunrise");assert.equal((await settings(a)).brand.theme,f.brand.theme);report(id,"Partial","Published theme retained; local variable edit only. Theme picker still required.");continue}
await edit(p,hero,"NEW Sunset")
if(true){const tools=p.getByRole("group",{name:"Studio tools"});for(const [name,label] of [["Undo","OLD Sunrise"],["Redo","NEW Sunset"]]){await tools.getByRole("button",{name,exact:true}).click();await hero.getByText(label,{exact:true}).waitFor()}}
if(id==="LIVE-R001-T05"){await guest("OLD Sunrise");report(id,"Passed","Inline editor changed hero, unsaved value absent in clean guest DOM, public API and merchant settings.");continue}
if(ktemp()){const widths=[];for(const name of ["Mobile","Desktop"]){await p.getByRole("button",{name,exact:true}).first().click();await p.waitForTimeout(390);widths.push((await hero.boundingBox()).width);await hero.getByText("NEW Sunset",{exact:true}).waitFor()}console.log("WIDTHS",widths);assert.ok(widths[0]<widths[1])}function ktemp(){return id.endsWith("T02")}
if(!id.endsWith("T01")){await p.getByRole("button",{name:"Save draft",exact:true}).click();await p.waitForTimeout(980);assert.ok(JSON.stringify((await recovery(a)).draft).includes("NEW Sunset"));await guest("OLD Sunrise")}
const publish=!["LIVE-R017-A01","LIVE-R017-T02"].includes(id)
if(publish){await p.getByRole("button",{name:"Publish design",exact:true}).click();await p.waitForTimeout(1150);await guest("NEW Sunset")}
const recoveryState=await recovery(a);console.log("REC",Object.keys(recoveryState),recoveryState.versions?.length);if(id.endsWith("T03"))assert.ok(JSON.stringify(recoveryState.versions).includes("OLD Sunrise"));report(id,"Passed",(id.endsWith("T03")?"Original version retained in server recovery. ":"Mobile and desktop canvas widths and heading verified. ")+"Canvas inline edit OLD Sunrise to NEW Sunset. "+(id.endsWith("T04")?"Undo/redo checked. ":"")+(publish?"After publish new heading present and old absent in clean guest DOM, public response and merchant state.":"Saved draft retained new text, original remained public in fresh customer browser."))
}catch(e){report(id,"Partial",e.stack.slice(0,255));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await v?.close()}}
await browser.close()