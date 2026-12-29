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
for(const key of ["X01","X02","X03","X05","E-T02","E-X01","E-X02","E-X03","E-X04","E-X05"]){let a,b,c;const exe=key.startsWith("E-"),k=key.slice(-3),id=(exe?"EXE-R003-":"ADM-R086-")+k;try{a=await fixture(id.toLowerCase());const {x,p,token,slug}=a;
const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
await show(a,"platformSupport");
const url="/admin/platform-support",own="/owner/platform-support",owner=x.executive,read=(q="",t=owner)=>ok(x.api(own+"?storeId=1"+q,"GET",undefined,t)),send=(body,t=token)=>x.api(url,"POST",body,t),act=(body,t=owner)=>x.api(own,"POST",{storeId:1,...body},t)
const open=async t=>{const v=await browser.newPage();await wire(v,x,t);await v.goto(base+"/owner");await v.getByText("Merchant support",{exact:true}).first().click({timeout:5500});return {p:v}}
if(exe)b=await open(owner)
const screenshot="data:image/jpeg;base64,"+(await p.screenshot({type:"jpeg",clip:{x:0,y:0,width:200,height:100}})).toString("base64")
const ticket={operation:"create",id:crypto.randomUUID(),messageId:crypto.randomUUID(),name:"Test buyer",key:crypto.randomUUID().replaceAll("-","")+crypto.randomUUID().replaceAll("-",""),subject:"Tea delivery",category:"Product",text:"Confirm dispatch",screenshots:[screenshot],richText:"<!--buildzy-rich-v1--><b>Confirm dispatch</b>"}
assert.equal((await read()).total,0)
if(k==="X02")for(const bad of [{subject:""},{screenshots:["bad"]},{category:"Unknown"}])assert.equal((await send({...ticket,...bad})).code,400)
if(k==="X05"&&!exe)await faults(url,"POST",ticket)
await ok(send(ticket));const find="&id="+ticket.id,opened=(await read(find)).detail;assert.equal(opened.status,"Open");assert.equal(opened.messages[0].screenshots[0],screenshot);assert.equal(opened.messages[0].richText,ticket.richText)
const assign={operation:"assign",assignee:"executive@example.com",id:ticket.id,revision:opened.revision}
if(k==="X03"){for(const len of [159,160,161]){const r=await send({...ticket,id:crypto.randomUUID(),messageId:crypto.randomUUID(),subject:"A".repeat(len),screenshots:Array(len-158).fill(screenshot)});assert.equal(r.code,len===161?400:200)}assert.equal((await read()).total,3)}
if(["X02","X03"].includes(k))for(const bad of [{assignee:"unknown"},{operation:"status",status:"invalid"}])assert.ok([400,409].includes((await act({...assign,...bad})).code))
if(exe&&k==="X05")await faults(own,"POST",{...assign,storeId:1})
let other=owner;if(exe&&k==="X04"){other=(await ok(x.login("exec","owner"))).token;c=await open(other)}
await ok(act(assign,other));for(const r of await Promise.all([act(assign),act(assign)]))assert.equal(r.code,409)
const assigned=(await read(find)).detail;assert.equal(assigned.assignee,assign.assignee)
await ok(act({operation:"reply",id:ticket.id,revision:assigned.revision,messageId:crypto.randomUUID(),text:"Dispatch confirmed"}))
await c?.p.close();c=await loginAgain(a);await show(c,"platformSupport");const list=await ok(send({operation:"list"},c.token));assert.equal(list.find(t=>t.id===ticket.id).messages,undefined);assert.equal((await ok(send({operation:'read',id:ticket.id,key:ticket.key},c.token))).messages[1].text,"Dispatch confirmed")
if(exe){await b.p.close();b=await open((await ok(x.login("exec","owner"))).token)}
const fresh=(await read(find)).detail;assert.equal(fresh.status,"Waiting customer");assert.ok(fresh.history.length>=2)
report(id,"Passed","Merchant and synthetic Executive. JPEG and rich message matched, assignment saved, two stale requests 409, reply and history persisted. "+({X02:"Invalid attachment, status, agent and category rejected.",X03:"0/1/3 tickets. 159/160/161 subject with 1/2/3 screenshots. Invalid status denied.",X05:"Browser transport faults and retry."}[k]||""))
}catch(e){report(id,"Partial",e.stack.slice(0,300));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()