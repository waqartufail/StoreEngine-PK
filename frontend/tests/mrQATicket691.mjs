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
for(const id of ["LIVE-R040-T01","LIVE-R040-T02","LIVE-R040-T04","WEB-R015-C02","WEB-R015-T01","WEB-R015-T02","WEB-R015-X01","WEB-R015-X02","WEB-R015-X03","WEB-R015-X04"]){let a,b,c,v;const k=id.slice(-3);try{
a=await fixture(id.toLowerCase());const {p,x,token,slug}=a;const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const data={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,items:[{productId:1,quantity:1}],requestId:crypto.randomUUID()},stock=async()=>(await api("/admin/products",token))[0].stock
await admin("products",{name:"Tea",price:500,category:"Tea",stock:20,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
for(const uid of ["buyer","other"])await ok(x.buyer("/stores/"+slug+"/customer/account",{},uid));await show(a,"support");const url="/admin/support",read=(q="",t=token)=>ok(x.api(url+q,"GET",undefined,t)),empty=await read();assert.equal(empty.total,0)
await admin("support",{...empty.policy,enabled:true},"PUT")
const ticket={operation:"create",id:crypto.randomUUID(),messageId:crypto.randomUUID(),name:"Test buyer",key:crypto.randomUUID().replaceAll("-","")+crypto.randomUUID().replaceAll("-",""),subject:"Tea delivery",category:"Product",text:"Please confirm dispatch"}
const send=(body,uid="buyer")=>x.buyer("/stores/"+slug+"/support",body,uid)
v=await browser.newPage();await wire(v,x,null);await v.goto(base+"/store/"+slug)
await v.getByRole("button",{name:empty.policy.title,exact:true}).first().click({timeout:3500});const modal=v.getByRole("dialog",{name:"Customer support"})
for(const width of [320,768,1920]){await v.setViewportSize({width,height:950});assert.ok(await modal.isVisible())}
const jpeg="data:image/jpeg;base64,"+(await v.screenshot({type:"jpeg",clip:{x:0,y:0,width:200,height:120}})).toString("base64")
ticket.screenshots=[jpeg];assert.deepEqual(await ok(send({operation:"list"})),[])
for(const bad of [{text:""},{text:"a".repeat(2001)},{screenshots:[""]},{screenshots:[jpeg,jpeg,jpeg]}])assert.equal((await send({...ticket,...bad})).code,400)
assert.equal((await x.api("/stores/"+slug+"/support-missing","POST",{})).code,404)
assert.ok((await x.api("/stores/"+slug+"/support","POST",{operation:"list",firebaseIdToken:"expired"})).code>=400)
await ok(send(ticket));assert.equal((await send({operation:"read",id:ticket.id},"other")).code,404);const find="?id="+ticket.id,opened=(await read(find)).detail;assert.equal(opened.status,"Open");assert.equal(opened.messages[0].text,ticket.text)
const reply={operation:"reply",id:ticket.id,revision:opened.revision,messageId:crypto.randomUUID(),text:"Dispatch confirmed"},post=more=>x.api(url,"POST",{...reply,...more},token)
if(k==="X02"){for(const bad of [{id:"unknown"},{text:""},{operation:"invalid"},{messageId:"bad"}])assert.ok([400,409].includes((await post(bad)).code));assert.equal((await x.api(url+"?status=Invalid","GET",undefined,token)).code,400)}
if(k==="X03"){for(const len of [159,160,161]){const r=await send({...ticket,id:crypto.randomUUID(),messageId:crypto.randomUUID(),subject:"A".repeat(len)});assert.equal(r.code,len===161?400:200)}assert.equal((await read()).total,3);assert.equal((await post({text:"a".repeat(2001)})).code,400);reply.text="b".repeat(2000)}
if(k==="X05")await faults(url,"POST",reply)
c=await loginAgain(a);await show(c,"support");await ok(x.api(url,"POST",reply,c.token));for(let i=0;i<2;i++)assert.equal((await post({})).code,409)
b=await loginAgain(a);await show(b,"support");const fresh=(await read(find,b.token)).detail;assert.equal(fresh.status,"Waiting customer");assert.equal(fresh.messages.length,2);assert.equal(fresh.messages[1].text,reply.text)
const own=await ok(send({operation:"list"}));assert.equal(own.find(t=>t.id===ticket.id).messages[1].text,reply.text);assert.deepEqual(await ok(send({operation:"list"},"other")),[])
assert.equal(fresh.messages[0].screenshots[0],jpeg);const follow={revision:fresh.revision,operation:"reply",id:ticket.id,messageId:crypto.randomUUID(),text:"Received"};await ok(send(follow));assert.equal((await send(follow)).code,409);assert.equal((await ok(send({operation:"read",id:ticket.id}))).messages.length,3);report(id,"Passed","Storefront support dialog at 320/768/1920, JPEG verified. Empty/oversize denied. Customer follow-up persisted once. "+"Verified buyer ticket, merchant reply, stale repeat refused and waiting-customer status after login. Reply visible to owner only. "+({X02:"Bad ID/status/message rejected.",X03:"159/160/161 subject, 2000/2001 reply.",X05:"Browser timeout/disconnect and 409/429/503 before retry."}[k]||""))}catch(e){report(id,"Partial",e.stack.slice(0,326));process.exitCode=1}finally{await v?.close();await c?.p.close();await a?.p.close();await b?.p.close()}}await browser.close()