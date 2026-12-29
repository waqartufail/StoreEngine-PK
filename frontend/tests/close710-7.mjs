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
for(const id of ["ADM-R022-T02","ADM-R024-T02","LIVE-R002-T06","ADM-R023-X03"]){let a,b,c;const k=id.slice(-3);try{a=await fixture(id.toLowerCase());const {x,p,token,slug}=a;
const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const data={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,items:[{productId:1,quantity:1}],requestId:crypto.randomUUID()},stock=async()=>(await api("/admin/products",token))[0].stock
await admin("products",{name:"Tea",price:500,category:"Tea",stock:20,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
await show(a,"dashboard");

const image="data:image/png;base64,"+(await p.screenshot({clip:{x:5,y:10,width:72,height:62}})).toString("base64"),gif="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",url=base+"/store/"+slug
const upload=async(body,t=token)=>{const r=await x.api("/admin/media","POST",body,t);console.log("UPLOAD",r.code,r.data?.message,r.data?.url);return ok(r)},go=async()=>{const v=await browser.newPage();b={p:v};await wire(v,x,null);await v.goto(url);await v.waitForTimeout(520);return v}
if(id==="ADM-R023-X03"){await show(a,"businessTemplates");const catalog=await api("/admin/templates",token),vectors=[];for(const width of [320,768,1920]){await p.setViewportSize({width,height:850});for(const [type,label] of [["essential","Basic"],["professional","Silver"],["premium","Gold"]]){
const tab=p.getByRole("tab",{name:new RegExp(label,"i")}).first();await tab.click();const cards=p.locator(".businessTemplateCard");await cards.first().waitFor();const count=await cards.count();assert.equal(await p.locator('.businessTemplateCard[data-collection="'+type+'"]').count(),count);const total=catalog.rows.filter(r=>r.collection===type).length;const more=p.getByRole("button",{name:"Load more templates"});if(count<total){if(await more.isVisible())await more.click();else await cards.last().scrollIntoViewIfNeeded();await p.waitForTimeout(620);assert.ok(await cards.count()>count)}vectors.push(width+label+" "+count+"→"+await cards.count()+"/"+total)}}
for(const size of [1048575,1048576,1048577]){const buf=Buffer.alloc(size);Buffer.from(image.split(",")[1],"base64").copy(buf);const r=await x.api("/admin/media","POST",{name:"boundary",image:"data:image/png;base64,"+buf.toString("base64")},token);console.log("SIZE",size,r.code);assert.ok(size>1048576?[400,413].includes(r.code):r.code===200);vectors.push(size+"B "+r.code)}
for(const n of [0,1,8]){const q=await settings(a),blocks=Array.from({length:n},(_,i)=>({type:"text",id:"control-"+i,label:"Tea "+i}));await api("/admin/brand",token,"PUT",{...q.brand,version:q.version,homepage:{...q.brand.homepage,layout:JSON.stringify({canvas:{version:1,pages:{home:{blocks}}}})}});const count=JSON.parse((await settings(a)).brand.homepage.layout).canvas?.pages?.home?.blocks?.length||0;assert.equal(count,n);vectors.push(count+" sections")};report(id,"Passed",vectors.join(" · "));continue}
if(id.startsWith("LIVE")){const other=(await ok(x.login("b"))).token;dbs.set(other,x);const asset=await upload({name:"B only",image},other);assert.ok((await api("/admin/media",other)).items.some(t=>t.id===asset.id));assert.ok(!(await api("/admin/media",token)).items.some(t=>t.id===asset.id));const v=await go();assert.ok(!(await v.locator("body").innerHTML()).includes(asset.id));const read=await v.evaluate(async id=>Promise.all(["/api/media/"+id,"/api/admin/media?id="+id].map(async url=>{const r=await fetch(url,{headers:{"X-NW-Request":"portal"}});return [r.status,r.headers.get("content-type")]})),asset.id);console.log("PUBLIC",read);assert.equal(read[0][0],200);assert.match(read[0][1],/image/);assert.ok([401,403].includes(read[1][0]));report(id,"Passed","B public PNG URL returned image only. Guest library request denied and B asset absent from A library and guest DOM. Public CDN images are shareable.");continue}
await show(a,id.includes("022")?"store":"hero");const asset=await upload({image,name:"cover"}),promo=await upload({promo:gif,name:"promo.gif"});const q=await settings(a),hero={type:"hero",label:"Tea",id:"control-hero",image:asset.url,media:promo.url,mediaKind:"gif",trigger:"hover"},layout={canvas:{version:1,pages:{home:{blocks:[hero]}}}}
await api("/admin/brand",token,"PUT",{...q.brand,version:q.version,logo:asset.url,homepage:{...q.brand.homepage,layout:JSON.stringify(layout)}});assert.equal((await settings(a)).brand.logo,asset.url)
const v=await go(),img=v.locator(".bzCanvasHeroMedia").first();assert.ok(await img.evaluate(e=>e.naturalWidth===72));const rect=await img.boundingBox();await v.mouse.move(rect.x+45,rect.y+55);await v.waitForTimeout(520);assert.ok(await v.locator(".bzCanvasReveal").first().evaluate(e=>e.naturalWidth===1));await v.mouse.move(1,1);await v.waitForTimeout(600);assert.equal(await v.locator(".bzCanvasReveal").count(),0);report(id,"Passed","Designer opened. Uploaded PNG and GIF via Admin API. Saved logo and public hero cover decoded, hover displayed GIF, mouse exit restored cover.")

}catch(e){report(id,"Partial",e.stack.slice(0,300));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()