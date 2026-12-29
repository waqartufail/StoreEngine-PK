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
for(const id of ["ADM-R020-T02","ADM-R020-T03"]){let a,b,c;const k=id.slice(-3);try{a=await fixture(id.toLowerCase());const {x,p,token,slug}=a;
const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const data={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,items:[{productId:1,quantity:1}],requestId:crypto.randomUUID()},stock=async()=>(await api("/admin/products",token))[0].stock
await admin("products",{name:"Tea",price:500,category:"Tea",stock:20,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
await show(a,"dashboard");
const shop="/stores/"+slug,acct=shop+"/customer/account",hist=shop+"/customer/history",addr=shop+"/customer/addresses",email="buyer@example.com",old=globalThis.fetch
const tok=(uid="buyer",ttl=3600)=>{const encode=o=>Buffer.from(JSON.stringify(o)).toString("base64url");return [encode({alg:"RS256"}),encode({aud:"buildzy-qa",iss:"https://securetoken.google.com/buildzy-qa",exp:Math.floor(Date.now()/1000)+ttl,sub:uid,firebase:{sign_in_provider:"password"}}),"synthetic".repeat(14)].join(".")}
let verified=false,used=false,resetCode=crypto.randomUUID(),password=crypto.randomUUID()
const send=(path,body={},uid="buyer",ttl=3600)=>x.api(path,"POST",{...body,firebaseIdToken:tok(uid,ttl)})
const q=await settings(a),h=q.brand.homepage||{},layout=JSON.parse(h.layout||"{}");layout.journey={guest:{entry:"drawer",mode:"one",thumbnail:"small",signIn:true}}
x.env.GOOGLE_CLIENT_ID="fixture.apps.googleusercontent.com"
await api("/admin/brand",token,"PUT",{...q.brand,version:q.version,homepage:{...h,customerAuth:{enabled:true,allowGuest:true,googleEnabled:true},layout:JSON.stringify(layout)}})
c=await loginAgain(a);await show(c,"customerAuth");const w=c.p,heading="Sign in to Tea Club";await w.locator(".bzAuthDesignWorkspace").getByLabel("Heading",{exact:true}).fill(heading);for(const device of ["Mobile","Desktop"]){await w.getByRole("button",{name:device,exact:true}).first().click();await w.locator(".bzAuthPreviewStage").getByText(heading).waitFor()}await w.getByRole("button",{name:/Save Sign In/}).click();await w.waitForTimeout(850);assert.equal((await settings(a)).brand.homepage.customerAuth.signin.title,heading);await w.close()
try{globalThis.fetch=async(url,opt)=>{const u=new URL(url);if(u.hostname!=="identitytoolkit.googleapis.com")throw Error("Unexpected network")
const body=JSON.parse(opt.body)
if(u.pathname.endsWith(":resetPassword")){if(used||body.oobCode!==resetCode)return Response.json({error:{message:"INVALID_OOB_CODE"}},{status:400});if(body.newPassword)used=true;return Response.json({email,requestType:"PASSWORD_RESET"})}
const uid=JSON.parse(Buffer.from(body.idToken.split(".")[1],"base64url")).sub;return Response.json({users:[{localId:uid,email:uid+"@example.com",emailVerified:verified}]})}
assert.equal((await send(acct)).code,403);verified=true
for(const dt of [-1,0,5])assert.equal((await send(acct,{},"probe",dt)).code,dt>0?200:401)
const visit=async()=>{const v=await browser.newPage();await wire(v,x,null);await v.addInitScript(()=>{window.google={accounts:{id:{},oauth2:{initTokenClient(opts){return {requestAccessToken(){if(window.testGoogle==="success")opts.callback({access_token:"synthetic"});else if(window.testGoogle==="cancel")opts.error_callback();else opts.callback({error:"invalid_request"})}}}}}}})
await v.route("https://identitytoolkit.googleapis.com/**",r=>{if(r.request().method()==="OPTIONS")return r.fulfill({status:204,headers:{"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"POST"}});const args=r.request().postDataJSON()||{};return r.fulfill({headers:{"access-control-allow-origin":"*"},status:args.password==="incorrect"?400:200,json:args.password==="incorrect"?{error:{message:"INVALID_LOGIN_CREDENTIALS"}}:{idToken:tok(),email,localId:"buyer"}})})
await v.goto(base+"/store/"+slug);const btn=re=>v.getByRole("button",{name:re}).first();await btn(/Add Tea/).click();await v.waitForTimeout(350);if(!await v.locator('[name="customerName"]').first().isVisible()){if(!await v.getByRole("dialog").isVisible())await btn(/Bag .1/i).click();await v.waitForTimeout(300);if(!await v.locator('[name="customerName"]').first().isVisible())await btn(/Checkout|Continue to Shipping/i).click()}
console.log("AUTH",(await v.locator("body").innerText()).slice(-620));await btn(/Sign in or continue|Sign in to continue/i).click({timeout:2600});return {p:v}}
b=await visit();const v=b.p,dialog=v.locator("dialog.customerAccountDialog"),entry=dialog.locator('input[type=email]'),pass=dialog.locator('input[type=password]'),submit=dialog.locator("form button.cta").first()
await dialog.getByText(heading).first().waitFor();console.log("HEADER1",await v.locator(".bzAdvancedHeader").innerText());await entry.fill("invalid");assert.ok(await entry.evaluate(n=>!n.checkValidity()));await entry.fill(email);await pass.fill("incorrect");await submit.click();await v.waitForTimeout(480);assert.ok(await entry.isVisible())
if(k==="X05")await faults(acct,"POST",{})
if(id==="LIVE-R038-T03"||id==="WEB-R012-T02"){const g=dialog.getByText("Continue with Google");for(const mode of ["cancel","error","success"]){await v.evaluate(m=>window.testGoogle=m,mode);await g.click({timeout:3300});await v.waitForTimeout(460);if(mode!=="success")assert.ok(await entry.isVisible())}}
else{if(id.includes("038-T01")||id.includes("012-T01"))await dialog.locator("form button.secondary").filter({hasNotText:"Forgot"}).first().click();await entry.fill(email);await pass.fill(password);await submit.click()}
await dialog.getByText(email,{exact:true}).first().waitFor({timeout:3200})
console.log("HEADER2",await v.locator(".bzAdvancedHeader").innerText());await ok(send(acct,{},"friend"));assert.deepEqual(await ok(send(hist,{},"friend")),[])
const address={...data,operation:"save",label:"Home"};const first=(await ok(send(addr,address)))[0];assert.equal((await send(addr,{...address,id:first.id},"friend")).code,404)
const edit={...address,id:first.id,city:"Karachi"};await ok(send(addr,edit));assert.equal((await ok(send(addr,{operation:"list"})))[0].city,"Karachi")
if(k==="X03"){for(let i=2;i<=10;i++)assert.equal((await ok(send(addr,{...address,label:"House "+i}))).length,i);assert.equal((await send(addr,address)).code,409)}
const order=await ok(send(shop+"/orders",data));const move=status=>admin("orders/"+order.id+"/status",{status},"PATCH");for(const status of ["Confirmed","Processing","Shipped","Delivered"]){await move(status);assert.equal((await ok(send(hist)))[0].status,status)}
assert.deepEqual(await ok(send(hist,{},"friend")),[]);assert.equal((await send("/stores/"+x.b.slug+"/customer/history")).code,401)
const second=await ok(send(shop+"/orders",{...data,requestId:crypto.randomUUID()}));await admin("orders/"+second.id+"/status",{status:"Cancelled"},"PATCH");assert.ok((await ok(send(hist))).some(o=>o.status==="Cancelled"))
if(id==="LIVE-R040-T03"){const change=(act,body,method="POST")=>x.api("/admin/orders/"+order.id+"/"+act,method,body,token);const rtn={requestId:crypto.randomUUID(),line:0,quantity:1,reason:"QA return"},rec=await ok(change("returns",rtn));assert.equal((await change("returns",{...rtn,requestId:crypto.randomUUID()})).code,409);const move=status=>change("returns",{returnId:rec.id,status,restock:true},"PATCH",b.token);assert.equal((await move("Received")).code,409);await ok(move("Approved"));await ok(move("Received"));await ok(move("Received"));assert.equal(await stock(),20);assert.equal((await change("status",{status:"Cancelled"},"PATCH")).code,409)
const pay=(amount,requestId=crypto.randomUUID())=>change("refunds",{requestId,amount,confirmed:true,reason:"QA received",reference:"QA-"+requestId});for(const val of [0,700.01])assert.equal((await pay(val)).code,409);const key=crypto.randomUUID();await ok(pay(0.01,key));await ok(pay(0.01,key));await ok(pay(699.99));assert.equal((await pay(0.01)).code,409)
}
if(id.includes("038-T05")||id.includes("012-T02")){const reset=body=>x.api("/auth/password-reset-complete","POST",{code:resetCode,...body});assert.equal((await reset({action:"verify",code:"expired"})).code,400);await ok(reset({action:"verify"}));await ok(reset({action:"complete",password,confirmation:password}));assert.equal((await reset({action:"verify"})).code,400)}
c=await visit();for(let i=0;i<2;i++){assert.equal((await send(hist,{},"buyer",-1)).code,401);assert.equal((await ok(send(hist))).length,2)}
report(id,"Passed","Merchant custom heading verified in both device previews and published guest dialog. Isolated Firebase simulator, storefront sign-in and customer APIs. Invalid email/password, unverified, expired and foreign access denied. Address saved/edited, second user rejected. Order history through delivery and cancellation. "+(k==="X03"?"10 addresses accepted, 11 refused.":id==="LIVE-R038-T03"||id==="WEB-R012-T02"?"Google simulator cancel/error/success.":id==="LIVE-R038-T05"?"Mock one-use Firebase password reset.":id==="LIVE-R040-T03"?"Return and refund ledger 0.01 plus remaining balance.":""))
}finally{globalThis.fetch=old}
}catch(e){report(id,"Partial",e.stack.slice(0,300));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()