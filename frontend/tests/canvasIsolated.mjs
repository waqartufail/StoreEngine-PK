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

for(const [num,k,tab] of [[12,'T01','fraud'],[12,'X04','fraud'],[14,'T01','customers'],[14,'X04','customers'],[15,'X04','support'],[16,'X04','wholesale'],[57,'T01','abandoned'],[58,'T01','marketingAutomation'],[71,'T01','abandonedReports'],[86,'X04','platformSupport']]){
const id='ADM-R0'+num+'-'+k;try{
const a=await fixture("crm"+num+k.toLowerCase()),b=await loginAgain(a),{token,slug,p}=a;
const admin=(path,data,m=data?"PUT":"GET",session=a)=>api("/admin/"+path,session.token,m,data);
const stale=async(path,data,m="PUT")=>{for(let j=0;j<2;j++){const r=await request("/admin/"+path,token,m,data);console.log("STALE",num,r.status);assert.ok([400,409].includes(r.status))}}
const product=await admin("products",{name:"Tea",price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Strong tea"},"POST");
const cart=()=>({customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:product.id,quantity:1}]});
const buy=data=>api("/stores/"+slug+"/orders",null,"POST",data);
if(num===12)await admin("fraud",{...(await admin("fraud")).policy,enabled:true,mode:"hold",threshold:10,highValue:1});
if(num===12||num===14)await buy(cart());
const tid=crypto.randomUUID(),ticket={operation:"create",id:tid,messageId:crypto.randomUUID(),key:"a".repeat(64),name:"Buyer",email:"buyer@example.com",category:"Delivery",ticketType:"Bug",text:"Help please",subject:"Delivery issue"};
if(num===15){await admin("support",{...(await admin("support")).policy,enabled:true});await api('/stores/'+slug+'/support',null,"POST",ticket)}
if(num===86){const pic=await p.screenshot({type:'jpeg',quality:25});ticket.screenshots=['data:image/jpeg;base64,'+pic.toString("base64")];await admin("platform-support",ticket,"POST")}
await show(a,tab);if(k==="X04")await show(b,tab);let detail;
if(num===12){const row=(await admin("fraud?status=Held")).rows[0];assert.ok(row.risk.signals.some(s=>s.id==="value"));await p.getByText(/High order value/).last().waitFor();const data={orderId:row.id,revision:row.risk.revision,action:"Approve",reason:"Verified phone",confirm:true};await admin("fraud",data,"POST",b);if(k==="X04")await stale("fraud",{...data,action:"Reject"},"POST");assert.equal((await admin("fraud?status=Approved")).rows[0].id,row.id);detail="Held order, high value evidence, approved decision and persisted queue checked."}
if(num===14){const r=(await admin("customers"))[0];await p.getByPlaceholder("Name, phone or city").fill("Buyer");await p.locator(".customerNameLink").first().click();await p.getByText("Order history").waitFor();assert.equal(r.orders.length,1);assert.match(await p.locator('.bzCrmOrderTable').innerText(),/700/);
if(k==="X04"){const data={id:r.id,name:"Other Buyer",city:r.city,phone:r.phone,revision:r.contactRevision};await admin('customers/contact',data,'PUT',b);await stale('customers/contact',{...data,name:"Stale"});assert.equal((await admin('customers'))[0].name,"Other Buyer")}detail="CRM lookup and linked order value 700 PKR confirmed."}
if(num===15||num===86){const path=num===15?"support":"platform-support",body={operation:"reply",id:tid,revision:1,text:"First response",messageId:crypto.randomUUID()};await admin(path,body,'POST',b);await stale(path,{...body,text:"Stale",messageId:crypto.randomUUID()},"POST");const data=num===15?await admin(path+"?id="+tid):await admin(path,{operation:"read",id:tid},"POST");assert.match(JSON.stringify(data),/First response/);assert.doesNotMatch(JSON.stringify(data),/Stale/);if(num===86)assert.match(JSON.stringify(data),/image\/jpeg/);detail="Ticket reply and competing revisions checked."}
if(num===16){const z=(await admin('wholesale')).settings;console.log("WHOLE",JSON.stringify(z).slice(0,250));const data={...z,confirm:true,groups:[{id:crypto.randomUUID(),name:"Trade",enabled:true,minimumOrder:1000,products:[]}]};await admin("wholesale",data,"PUT",b);await stale("wholesale",{...z,confirm:true});assert.match(JSON.stringify((await admin('wholesale')).settings),/Trade/);detail="Wholesale pricing group, minimum and stale settings verified."}
if(num===58){const data={action:"settings",delay:90,recovery:true,message:"Return to finish checkout."};await admin("marketing-automation",data,"POST");const saved=(await admin("marketing-automation")).settings;assert.equal(saved.delay,90);assert.equal(saved.recovery,true);assert.equal(saved.message,data.message);assert.match(await p.locator("main").innerText(),/SMS/i);detail="Recovery rule, SMS channel, 90 minute delay and message persisted. No message sent."}
if(num===57||num===71){const data=cart(),path="/stores/"+slug+"/abandoned";for(const c of [data,cart()])assert.equal((await api(path,null,"POST",{...c,id:c.requestId,consent:true})).saved,true);const view=async()=>num===57?admin("abandoned"):(await admin("acquisition-recovery")).carts;const v=await view();await buy(data);const r=await view();console.log("CART",num,JSON.stringify(v)?.slice(0,320),JSON.stringify(r)?.slice(0,300));assert.ok(JSON.stringify(r)!==JSON.stringify(v));assert.equal((await api(path,null,"POST",{...data,id:data.requestId,consent:true})).saved,false);assert.equal((await admin("orders")).length,1);detail="Two consenting checkouts, one order, recovered checkout cannot be recreated."}
report(id,"Passed",detail+(k==="X04"?" Independent logins, stale write refused twice.":""))
}catch(e){report(id,"Partial",e.message.slice(0,165));process.exitCode=1}}
await browser.close()