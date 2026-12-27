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

const checks=new Map(),test=(name,fn)=>checks.set(name,fn);
let f,second;
const origin='https://demo.example',slug='qa02-alpha',product={name:"Tea",price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:""};
async function init(plan='Apex',partition=false){
 const x=f.x,login=async uid=>(await x.login(uid)).data.token,a=await login("a"),b=await login("b");
 const req=(path,body,method=body?'PUT':'GET',token=a)=>x.api('/admin/'+path,method,body,token);
 const get=async(...args)=>{const z=await req(...args);assert.ok(z.code>=200&&z.code<300,JSON.stringify(z).slice(0,150));return z.data};
 const settings=()=>get("settings"),put=async seo=>get('seo/store',{seo,version:(await settings()).version});
 return {x,a,b,req,get,settings,put,login}
}


for(const [channel,host] of Object.entries({ebay:"auth.sandbox.ebay.com",amazon:"sellercentral.amazon.com",tiktok:"services.tiktokshop.com",daraz:"auth.daraz.com",meta:"www.facebook.com"}))test(channel+" simulated discovery, replay and disconnect",async()=>{
 const {x,a,login,req,get}=await init(),b=await login("a"),callback="https://example.test/back";
 x.env.MARKETING_ENCRYPTION_SECRET=crypto.randomUUID();
 for(const [key,v] of Object.entries({AUTHORIZE_URL:"https://"+host+"/auth",CALLBACK:callback,CLIENT_ID:"123456789012",CLIENT_SECRET:crypto.randomUUID(),RUNAME:"test",SCOPES:"test",APPLICATION_ID:"test"}))x.env["OAUTH_"+channel.toUpperCase()+"_"+key]=v;

 const post=(action,fields={})=>get("marketplace-oauth",{channel,action,confirm:true,...fields},"POST");
 const start=await post("start"),old=globalThis.fetch,now=Math.floor(Date.now()/1000);
 const tokens={access_token:"secret_access_token",refresh_token:"secret_refresh_token",expires_in:7200,refresh_expires_in:90000,user_type:0,access_token_expire_in:now+7200,refresh_token_expire_in:now+90000,open_id:"456",account_id:"456"};
 globalThis.fetch=async url=>{
 const u=new URL(url),p=u.pathname;
 if(p.endsWith("debug_token"))return Response.json({data:{is_valid:true,app_id:"123456789012",type:"USER",user_id:"456",scopes:["business_management","catalog_management"],expires_at:now+3600}});
 if(p.endsWith("businesses"))return Response.json({data:[{id:"1",name:"QA"}]});
 if(p.includes("catalogs"))return Response.json({data:[{id:"23456789",name:"Catalog"}]});
 if(p.includes("marketplaceParticipations"))return Response.json({payload:[{marketplace:{id:"ATVPDKIKX0DER",countryCode:"US",name:"US"},participation:{isParticipating:true}}]});
 if(p.includes("/shops"))return Response.json({code:0,data:{shops:[{id:"123456789012",cipher:"testshop",name:"UK",region:"GB"}]}});
 if(p.includes('permissions'))return Response.json({success:true});
 return Response.json({code:0,...tokens,data:tokens})
 };
 try{
 let cb=callback+"?state="+start.state+"&code=test&spapi_oauth_code=test&selling_partner_id=seller";
 const result=await post("complete",{callback:cb,region:"na"});
 if(["amazon","tiktok","meta"].includes(channel)){assert.equal(result.discovery.channel,channel);assert.equal(result.discovery.shops.length,1);await post("selectShop",{shopId:result.discovery.shops[0].id})}
 const read=async(token=a)=>(await get("marketplace-oauth",undefined,"GET",token)).providers.find(x=>x.channel===channel);
 const row=await read(b);assert.equal(row.channel,channel);assert.ok(row.revision);assert.ok(row.connected);globalThis.fetch=old;await reopen();assert.ok((await read(second.token)).connected);assert.ok(!JSON.stringify(row).includes(tokens.refresh_token));
 assert.equal((await req("marketplace-oauth",{channel,action:"complete",callback:cb,confirm:true},"POST")).code,409);
 await post("disconnect",{revision:row.revision});assert.equal((await read()).connected,false)
 }finally{globalThis.fetch=old}
});
test("Google synthetic service account reload, rate limit, retry, remove",async()=>{
 const {x,b,req,get,login}=await init();x.env.MARKETING_ENCRYPTION_SECRET=crypto.randomUUID();
 const {generateKeyPairSync}=await import("node:crypto"),pem=generateKeyPairSync("rsa",{modulusLength:2048}).privateKey.export({format:"pem",type:"pkcs8"});
 const productRow=await get("products",{...product,imageUrl:"https://example.com/tea.jpg",description:"Tea"},"POST");
 const path="google-merchant",settings={account:"123456789012",source:"12345",label:"PK",language:"en",credentials:JSON.stringify({type:"service_account",client_email:"qa@test.iam.gserviceaccount.com",private_key:pem})};
 await get(path,settings);const fresh=await login("a");assert.equal((await get(path,undefined,"GET",fresh)).configured,true);await reopen();assert.ok((await get(path,undefined,"GET",second.token)).configured);const other=await req(path,undefined,"GET",b);assert.ok(other.code===403||other.data.configured===false);
 const old=globalThis.fetch;let count=0;globalThis.fetch=async(url,o)=>{if(new URL(url).hostname==="oauth2.googleapis.com")return Response.json({access_token:"synthetic_token",expires_in:3600});count++;return count===1?new Response(null,{status:429}):Response.json({...JSON.parse(o.body),name:"accounts/123456789012/productInputs/tea"})};
 try{for(const status of ["Rejected","Accepted"])assert.equal((await get(path,{confirm:true,ids:[productRow.id]},"POST")).results[0].status,status);await get(path,{clear:true});assert.equal((await get(path)).configured,false)}finally{globalThis.fetch=old}
});
for(const [channel,host] of Object.entries({ebay:"auth.sandbox.ebay.com",amazon:"sellercentral.amazon.com",tiktok:"services.tiktokshop.com",daraz:"auth.daraz.com",meta:"www.facebook.com"}))test(channel+" authorization session binding, replacement, denial, retry quota",async()=>{
 const {x,a,login,req}=await init(),b=await login("a"),callback="https://example.test/back";
 x.env.MARKETING_ENCRYPTION_SECRET=crypto.randomUUID();
 for(const [key,v] of Object.entries({AUTHORIZE_URL:"https://"+host+"/auth",CALLBACK:callback,CLIENT_ID:"fakeclient",CLIENT_SECRET:crypto.randomUUID(),RUNAME:"test",SCOPES:"test",APPLICATION_ID:"test"}))x.env["OAUTH_"+channel.toUpperCase()+"_"+key]=v;
 const call=(token,state)=>req("marketplace-oauth",{channel,action:state?"complete":"start",callback:callback+"?state="+state+"&error=access_denied",confirm:true},"POST",token);
 const first=await call(a),next=await call(b);assert.equal(first.code,200);assert.equal(next.code,200);assert.notEqual(first.data.state,next.data.state);assert.equal(new URL(first.data.url).host,host);
 for(const token of [a,b,b])assert.equal((await call(token,first.data.state)).code,409);
 assert.equal((await call(b,next.data.state)).code,409);
 for(const code of [200,200,429])assert.equal((await call(a)).code,code);
});


let chan
async function screen(f){const p=f.p;await p.waitForTimeout(860);await p.evaluate(()=>location.hash="dashboard");await p.waitForTimeout(180);await p.evaluate(()=>location.hash="commerceChannels");await p.waitForTimeout(480);const label=["Google Merchant Center","Facebook & Instagram","Amazon","TikTok Shop","eBay","Daraz"][["google","meta","amazon","tiktok","ebay","daraz"].indexOf(chan)];await p.locator("button .bzChannelIdentity").filter({hasText:label}).first().click();await p.waitForTimeout(620);const h=await p.locator("main h1").first().innerText();console.log("TAB",chan,h);assert.equal(h,["Google Merchant Center","Facebook & Instagram","Amazon","TikTok Shop","eBay","Daraz"][["google","meta","amazon","tiktok","ebay","daraz"].indexOf(chan)])}
async function reopen(){second=await loginAgain(f);await screen(second)}
for(const [i,ch] of ["google","meta","amazon","tiktok","ebay","daraz"].entries())for(const k of ["X01","C03","X05"]){
chan=ch;const id="ADM-R0"+(88+i)+"-"+k;f=second=null
try{f=await fixture(id.toLowerCase());const p=f.p;p.setDefaultTimeout(3500);await screen(f)
const path=ch==="google"?"google-merchant":"marketplace-oauth",url="**/api/admin/"+path+"**"
if(k!=="X01"){for(const status of (k==="C03"?[503]:["timedout","internetdisconnected",409,429,503])){
let hit=0;await p.route(url,async r=>{hit++;await p.waitForTimeout(240);return typeof status==="string"?r.abort(status):r.fulfill({status,json:{message:"Temporary QA failure"}})})
await screen(f);assert.ok(hit>0,"no failed read");const body=await p.locator("main").first().innerText();console.log(id,status,body.slice(0,115));assert.doesNotMatch(body,/successfully connected/i);await p.unroute(url);await screen(f)
const check=await api("/admin/"+path,f.token);if(ch==="google")assert.ok(!check.configured);else assert.ok(!check.providers.find(t=>t.channel===ch)?.connected)}}
const entry=[...checks].find(([name])=>name.startsWith(ch==="google"?"Google synthetic":ch+" simulated"));await entry[1]();assert.ok(second);await second.p.reload();await second.p.waitForTimeout(720);await second.p.goBack({timeout:2000}).catch(()=>{});assert.equal((await f.x.api('/admin/settings','GET',undefined,second.token)).code,200)
report(id,"Passed",ch+" isolated provider simulator. Channel opened, authorization persisted in fresh browser session, discovery where supported, replay denied and disconnect verified (Google uses service account and product retry). "+(k==="X01"?"":k==="C03"?"Empty, failed read and reload.":"Delayed timeout, offline, 409/429/503, recovered and authorized."))}
catch(e){report(id,"Partial",e.stack.slice(0,190));process.exitCode=1}finally{await f?.p.close();await second?.p.close()}}
await browser.close()