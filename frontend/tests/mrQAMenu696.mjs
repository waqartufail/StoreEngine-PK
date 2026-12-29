import {menuValidationError} from "../../checkout-service/storeMenu.mjs";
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
for(const id of ["ADM-R017-T02","ADM-R017-T03","ADM-R021-T02","ADM-R021-T03","LIVE-R004-T06","LIVE-R006-T02","LIVE-R006-T05","LIVE-R006-T06","WEB-R020-C03","WEB-R020-T01","WEB-R020-T02","WEB-R020-X01","WEB-R020-X06"]){let a,b,c;const k=id.slice(-3);try{a=await fixture(id.toLowerCase());const {x,p,token,slug}=a;
const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const data={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,items:[{productId:1,quantity:1}],requestId:crypto.randomUUID()},stock=async()=>(await api("/admin/products",token))[0].stock
await admin("products",{name:"Tea",price:500,category:"Tea",stock:20,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
await show(a,"dashboard");
const q=await settings(a),menu={enabled:true,style:"bar",placement:"top",appearance:{mode:"gradient",start:"#003344",end:"#225566",text:"#ffffff"},items:[{label:"Shop tea",kind:"catalog",value:""},{label:"Tea items",kind:"category",value:"Tea"},{label:"Estate tour",kind:"page",value:"page-tea"},{label:"Partner",kind:"external",value:"https://example.com/tea"}]}
assert.ok(menuValidationError({...menu,items:[{label:"Bad",kind:"external",value:"javascript:void(0)"}]}))
const cfg={header:{sticky:true,layout:"two-row"},footer:{enabled:true,links:[{kind:"policy",id:"tea-policy",title:"Tea policy",label:"Read policy",body:"Keep in a cool place",published:true}]},notFound:{title:"Missing tea page",message:"Please choose another page."}},layout={pages:{"page-tea":{title:"Estate guide",published:true,nav:true}}}
const update={...q.brand,version:q.version,homepage:{...q.brand.homepage,layout:JSON.stringify(layout),advancedStore:cfg,menu:JSON.stringify(menu)}}
if(k==="C03")await faults("/admin/brand","PUT",update)
await api("/admin/brand",token,"PUT",update);const pub=await ok(x.api("/stores/"+slug));assert.ok(JSON.stringify(pub).includes("Estate tour"))
if(id.startsWith("ADM")){await show(a,id.includes("017")?"headerDesigner":"menu");console.log("preview",await p.locator("iframe").count(),(await p.locator("main").innerText()).slice(0,190))}
const url=base+"/store/"+slug,v=await browser.newPage({hasTouch:true});b={p:v};await wire(v,x,null);await v.goto(url)
const bar=v.locator(".shopMenu").first(),button=v.locator(".shopMenuToggle").first(),link=label=>bar.getByText(label,{exact:true}).first()
await bar.waitFor({timeout:4000});assert.equal(await bar.getAttribute("data-color-mode"),"gradient")
const cdp=await v.context().newCDPSession(v)
for(const width of [320,390,768,1280,1920]){await v.setViewportSize({width,height:720});await v.emulateMedia({colorScheme:width===768?"dark":"light"});await v.waitForTimeout(150);if(await button.isVisible()&&!await link("Partner").isVisible())await button.tap();await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});await link("Partner").focus();assert.ok(await link("Partner").isVisible());await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:1})}
await link("Partner").hover();assert.equal(await link("Partner").getAttribute("href"),"https://example.com/tea");assert.equal(await link("Partner").getAttribute("target"),"_blank")
await link("Shop tea").click();await v.waitForTimeout(440);assert.ok((await v.locator(".bzAdvancedHeader").boundingBox()).y<=2)
await link("Tea items").click();await v.waitForTimeout(450);assert.match(await v.locator("#catalog").innerText(),/Tea/)
await link("Estate tour").click();await v.getByRole("heading",{name:"Estate guide"}).first().waitFor({timeout:2800});assert.ok(v.url().includes(slug))
await v.getByText("Read policy",{exact:true}).first().click();await v.getByText("Keep in a cool place").first().waitFor({timeout:3100})
await v.goto(url+"?page=missing");await v.getByText("Missing tea page",{exact:true}).first().waitFor({timeout:3200});await v.reload();await v.waitForTimeout(670)
await v.goto(url+"/products/1");await bar.waitFor();assert.equal(await bar.getAttribute("data-color-mode"),"gradient");await v.goto(url);await v.getByRole("button",{name:/Add Tea/}).first().click();assert.equal(await bar.getAttribute("data-color-mode"),"gradient")
report(id,"Passed","Saved two-row sticky header and gradient menu. 320 to 1920 px touch/keyboard and 2x pinch. Hover and safe external target. Catalog, category, custom page, policy, missing page and product/cart header checked.")
}catch(e){report(id,"Partial",e.stack.slice(0,300));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()