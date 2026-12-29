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
for(const k of ["T01","T02","T03","X01","X02","X03","X04","X05"]){let a,b,c;const id="ADM-R084-"+k;try{a=await fixture(id.toLowerCase());const {x,p,token,slug}=a;
const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
await show(a,"profile");
const path="/admin/profile",original=await api(path,token),put=(name,t=token)=>x.api(path,"PUT",{name},t)
const input=p.getByLabel("User name",{exact:true}).first();await input.waitFor({timeout:3200});assert.equal(await input.inputValue(),original.name)
if(k==="T03"){const cert=await ok(x.api("/admin/certification-status","GET",undefined,token));console.log("cert",Object.keys(cert));assert.equal(original.certificateAccess,true);assert.match(await p.locator("main").innerText(),/certificat/i);assert.ok(!JSON.stringify(cert).includes("beta@example.com"));report(id,"Passed","Eligible active Apex profile, certificates UI and certification status endpoint, no B identity.");continue}
b=await loginAgain(a);await show(b,"profile")
if(k==="X05")await faults(path,"PUT",{name:"New merchant"})
for(const bad of ["","A".repeat(101),null])assert.equal((await put(bad)).code,400)
assert.equal((await put("Rejected","expired")).code,401)
await ok(put("A"));await ok(put("B".repeat(100)))
await input.fill("New merchant");await p.getByRole("button",{name:"Save user name"}).click({timeout:2800});await p.waitForTimeout(600)
assert.equal((await api(path,token)).name,"New merchant")
const time=Date.now;let offset=0;Date.now=()=>time()+offset;const oldFetch=globalThis.fetch;const yes=ok
try{
x.env.PORTAL_MFA_ENCRYPTION_SECRET=crypto.randomUUID()+crypto.randomUUID()
const {totp}=await import("../../cloudflare/portalSecurity.mjs")
const sec=b=>yes(x.api("/admin/security","POST",b,token)),m=await sec({action:"begin"})
const secret=Uint8Array.from(m.secret.split("").map(c=>"ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5,"0")).join("").match(/.{8}/g),v=>parseInt(v,2))
const otp=async()=>{offset+=31000;return totp(secret,Math.floor(Date.now()/30000))}
await sec({action:"enable",code:await otp(),revision:m.revision})
const auth=async()=>{const ch=await yes(x.login("a"));assert.ok(ch.challenge);return (await yes(x.api("/auth/admin/mfa","POST",{challenge:ch.challenge,code:await otp()}))).token}

const one=await auth(), second=await auth()
const code=crypto.randomUUID(),password=crypto.randomUUID()
let consumed=false,mail=0
await p.route("**/api/auth/password-reset",async r=>{mail++;assert.equal(r.request().postDataJSON().email,original.email);return r.fulfill({json:{message:"QA simulated mailbox"}})})
await p.getByRole("button",{name:"Send password update link"}).click({timeout:3200});await p.waitForTimeout(480);assert.equal(mail,1)
globalThis.fetch=async(url,o)=>{assert.equal(new URL(url).pathname,"/v1/accounts:resetPassword");const body=JSON.parse(o.body);if(body.oobCode!==code||consumed)return Response.json({error:{message:"INVALID_OOB_CODE"}},{status:400});if(body.newPassword){assert.equal(body.newPassword,password);consumed=true}return Response.json({email:original.email,requestType:"PASSWORD_RESET"})}
const reset=body=>x.api("/auth/password-reset-complete","POST",{code,...body})
assert.equal((await reset({action:"verify",code:"invalid"})).code,400);assert.ok((await yes(reset({action:"verify"}))).valid);assert.ok((await yes(reset({action:"complete",password,confirmation:password}))).complete);assert.ok(consumed);assert.equal((await reset({action:"verify"})).code,400);globalThis.fetch=oldFetch

for(const t of [one,second,b.token])assert.ok([401,403].includes((await x.api(path,"GET",undefined,t)).code))
for(let j=0;j<2;j++)assert.equal((await put("stale",b.token)).code,401)
const active=await auth();assert.equal((await ok(x.api(path,"GET",undefined,active))).name,"New merchant");assert.ok((await ok(x.api("/admin/security","GET",undefined,active))).enabled)
assert.equal((await x.api("/owner/access","GET",undefined,x.executive)).code,200)
report(id,"Passed","Merchant username UI save, 1/100 valid, blank/101 denied. MFA enrollment, mock mailbox and Firebase one-use password reset. Stale sessions rejected twice. Fresh MFA retained profile. "+(k==="X05"?"Browser faults then retry.":""))
}finally{Date.now=time;globalThis.fetch=oldFetch}
}catch(e){report(id,"Partial",e.stack.slice(0,300));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()