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

const list=[["ADM-R087-C01","Mobile App"]],wait=ms=>new Promise(r=>setTimeout(r,ms));
try{const a=await fixture("layout"),p=a.p;await p.waitForTimeout(1300);const errors=[];p.on("pageerror",e=>errors.push(e.name));p.setDefaultTimeout(5000);
for(const [id,screen] of list){
 const tab=Object.keys(labels).find(k=>labels[k]===screen);
 const sizes=[],ax=[],cdp=await p.context().newCDPSession(p);await cdp.send("Accessibility.enable");errors.length=0;
 try{
 assert.ok(tab,"No route for "+screen);
 await p.setViewportSize({width:1280,height:880});
 await p.evaluate(k=>location.hash=window.NW_LOCAL?"/admin#"+k:k,tab);
 await p.waitForFunction(k=>[...document.querySelectorAll("main h1")].some(h=>h.textContent.trim()===k),tab==="dashboard"?"Admin dashboard":screen,{timeout:5000});
 await wait(850);
 for(const width of [360,768,1280,1920]){
 await p.setViewportSize({width,height:880});
 const t=themes[sizes.length];await p.evaluate(t=>{for(let [k,v] of Object.entries(t.vars))document.documentElement.style.setProperty("--"+k,v);document.documentElement.dataset.storeTheme=t.id},t);
 await wait(110);
 const el=p.locator("main :is(button,a[href],input,select,textarea):visible:not([disabled])").first();await el.focus({timeout:1500});await p.keyboard.press("Tab");
 for(const label of ["Theme color","Background color"]){
 const h=p.getByLabel(label+" hex value",{exact:true}),c=p.getByLabel(label+" picker",{exact:true});
 const orig=await c.inputValue();await h.fill("#2468ac");assert.equal(await c.inputValue(),"#2468ac");
 await h.focus();await p.keyboard.press("Tab");assert.ok(await c.evaluate(e=>e===document.activeElement));
 await c.fill("#46789a");assert.equal(await h.inputValue(),"#46789a");await h.fill(orig)}
 const r=await p.evaluate(()=>{
 const m=document.querySelector("main"),visible=el=>el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0;
 const all=[...m.querySelectorAll("button,input,textarea,select,a[href]")].filter(visible);
 const clipped=all.filter(el=>{const b=el.getBoundingClientRect();if(b.left>=-2&&b.right<=innerWidth+2)return false;for(let a=el.parentElement;a&&a!==document.body;a=a.parentElement){if(/auto|scroll/.test(getComputedStyle(a).overflowX)&&a.scrollWidth>a.clientWidth)return false}return true});
 const bad=all.filter(e=>!e.labels?.length&&![e.textContent,e.getAttribute("aria-label"),e.getAttribute("aria-labelledby"),e.title,e.placeholder,e.querySelector("img")?.alt].some(x=>x?.trim()));
 return [document.documentElement.scrollWidth-innerWidth,all.length,clipped.length,bad.length,!!document.activeElement&&document.activeElement!==document.body,m.innerText.length,!!m.innerText.match(/Access denied|failed to load|Upgrade required|not included in your plan/i)]});
 const {nodes}=await cdp.send("Accessibility.getFullAXTree");let colors=nodes.filter(n=>!n.ignored&&n.role?.value==="ColorWell");assert.deepEqual(colors.map(n=>n.name.value).sort(),["Background color picker","Theme color picker"]);ax.push([width,colors.length,colors.filter(n=>!n.name?.value?.trim()).length]);sizes.push([width,...r])
 }
 const detail=JSON.stringify(sizes);
 if(ax.length===4&&ax.every(([w,c,n])=>n===2))report(id,"Failed","Mobile App. Chromium accessibility tree shows two unnamed color pickers at each width. [width, color controls, unnamed] "+JSON.stringify(ax));else if(errors.length||sizes.some(([,overflow,count,clip,bad,focus,len,locked])=>overflow>2||count<1||clip||bad||!focus||len<60||locked))report(id,"Review",detail+" "+errors.join(","));else report(id,"Passed",screen+" widths 360/768/1280/1920, 4 themes, keyboard, exact AX labels, two-way hex/picker sync, bounds, no uncaught errors "+detail)
 }catch(e){report(id,"Blocked",screen+" "+await p.locator("main h1").first().innerText({timeout:500}).catch(()=>"none")+" "+e.message.split("\n")[0].slice(0,100))}
}
}finally{await browser.close()}

assert.equal(results.length,1);assert.equal(results[0].status,"Passed",results[0].detail)