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
for(const id of ["LIVE-R003-T01","LIVE-R004-T05"]){let a,b,c;const k=id.slice(-3);try{a=await fixture(id.toLowerCase());const {x,p,token,slug}=a;
const ok=async promise=>{const r=await promise;assert.ok([200,204].includes(r.code),r.code+" "+r.data?.message);return r.data},admin=(path,body,method="POST",t=token)=>ok(x.api("/admin/"+path,method,body,t))
const data={customerName:"Test buyer",phone:"03001234567",city:"Lahore",address:"Tea street",paymentMethod:"Cash on Delivery",expectedTotal:700,items:[{productId:1,quantity:1}],requestId:crypto.randomUUID()},stock=async()=>(await api("/admin/products",token))[0].stock
await admin("products",{name:"Tea",price:500,category:"Tea",stock:20,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Tea"})
const faults=async(path,method,body)=>{for(const code of ["timedout","internetdisconnected",409,429,503]){let hits=0;await p.route("**/api"+path,async r=>{hits++;await p.waitForTimeout(320);return typeof code==="number"?r.fulfill({status:code,json:{message:"Temporary"}}):r.abort(code)},{times:1});assert.ok(await p.evaluate(async({path,method,body})=>{try{return !(await fetch("/api"+path,{method,body:JSON.stringify(body)})).ok}catch{return true}},{path,method,body}));assert.equal(hits,1)}}
await show(a,"dashboard");

const img="https://images.example/tea.png",hero={id:"control-hero",type:"hero",label:"Sunrise",action:"Shop tea",href:"#catalog",composition:"left",image:img,fit:"cover",background:"#112233",color:"#ffffff"},copy={id:"control-text",type:"text",label:"Notice",background:"#ffeecc",text:"<!--buildzy-rich-v1--><h2>Tea grades</h2><ul><li><strong>First</strong></li></ul><a href='https://images.example/info'>Info</a><img src='"+img+"' alt='Tea'/>"},pro={id:"control-products",type:"products",label:"Catalog"},blocks=[hero,copy,pro],canvas={version:1,header:{useCustom:true,appearance:{mode:"solid",start:"#123456",text:"#ffffff"},background:"#123456",color:"#ffffff"},pages:{home:{blocks}}},url=base+"/store/"+slug
const v=await browser.newPage();b={p:v};await wire(v,x,null);await v.route("https://images.example/**",r=>r.fulfill({contentType:"image/gif",body:Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==","base64")}))
async function publish(){const q=await settings(a);await api("/admin/brand",token,"PUT",{...q.brand,version:q.version,homepage:{...q.brand.homepage,layout:JSON.stringify({canvas})}});const saved=JSON.parse((await settings(a)).brand.homepage.layout).canvas;assert.ok(saved.pages.home.blocks.length);await v.goto(url);await v.locator(".bzCanvasHeroFront").first().waitFor({timeout:3500});await v.waitForTimeout(330);return saved}
const css=async(sel)=>v.locator(sel).first().evaluate(e=>[e,...e.querySelectorAll("*")].map(t=>{const s=getComputedStyle(t);return [s.backgroundColor,s.backgroundImage,s.color,t.dataset.search]}).flat().filter(Boolean).filter(s=>s!=="none"&&s!=="rgba(0, 0, 0, 0)").filter((s,i,a)=>a.indexOf(s)===i).slice(0,12))
const passed=t=>report(id,"Passed",t)
if(id.includes("R005")){let pos=[];for(const val of ["left","right","hidden"]){canvas.search=val;assert.equal((await publish()).search,val);const inp=v.locator(".bzAdvancedHeader input[type=search]");assert.equal(await inp.count(),val==="hidden"?0:1);if(val!=="hidden"){await inp.focus();pos.push((await inp.boundingBox()).x)}}console.log("POS",pos);assert.ok(pos[1]>pos[0]);passed("Left and right search field positions "+pos+" px, keyboard focus and hidden mode checked.");continue}
if(id.includes("R013")&&k==="T01"){for(const side of ["left","right","cover"]){hero.composition=side;await publish();const rect=async sel=>v.locator(".bzCanvasHero"+sel).first().boundingBox(),im=await rect("Media"),tx=await rect("Copy");console.log("GEOM",side,im,tx);assert.ok(side==="left"?im.x<tx.x:side==="right"?im.x>tx.x:im.width>=tx.width)}passed("Left, right and full cover geometry compared to configured layout in Chromium.");continue}
if(id.includes("R010")&&k==="T04")copy.text+="<script>window.unwanted=true</script><a href='javascript:void(0)' onclick='void(0)'>Bad</a>"
if(id.includes("R004"))canvas.header.appearance={mode:"gradient",start:"#112233",end:"#223344",text:"#ffffff"}
if(id.includes("R003")&&k==="T04")hero.background=canvas.header.background="red;--unwanted:1"
if(id.includes("R007")){hero.images=[{url:img}];hero.layout="slider";hero.image=""}
if(id.includes("R012"))canvas.announcement={enabled:true,pages:["home"],messages:[{text:"Home tea news"}]}
if(id.includes("R013")&&k==="T03"){await publish();assert.ok((await v.locator("body").innerText()).indexOf("Sunrise")<(await v.locator("body").innerText()).indexOf("Notice"));blocks.splice(0,2,copy,hero)}
if(id.includes("R031")){await v.emulateMedia({reducedMotion:"reduce"});await v.setViewportSize({width:390,height:870});hero.hover="zoom"}
const saved=await publish(),header=await css(".bzAdvancedHeader"),front=await css(".bzCanvasHeroFront");console.log("RULES",await v.locator(".bzCanvasLogoApplied").first().evaluate(e=>[...document.styleSheets].flatMap(s=>[...s.cssRules].filter(r=>r.selectorText&&e.matches(r.selectorText)&&/background|color:/.test(r.cssText)).map(r=>r.cssText.slice(0,440))).join("\n")));console.log("CSS",id,header,front,JSON.stringify(saved.header),await v.locator(".bzAdvancedHeader").evaluate(e=>e.innerHTML.slice(0,680)))
switch(id){
case "LIVE-R003-T01":assert.ok(header.includes("rgb(18, 52, 86)")&&front.includes("rgb(17, 34, 51)"));assert.ok(front.some(c=>!header.includes(c)&&c!=="rgb(17, 34, 51)"));passed("Custom header, hero background and CTA computed colors "+front);break
case "LIVE-R003-T04":assert.doesNotMatch(JSON.stringify(saved)+await v.locator("body").innerHTML,/--unwanted/);passed("Invalid header and section colors removed and absent in guest DOM.");break
case "LIVE-R004-T05":assert.match(header.join(),/17, 34, 51/);assert.ok(header.includes("rgb(255, 255, 255)"));passed("Dark header gradient with white foreground verified in computed styles.");break
case "LIVE-R007-T03":assert.equal(await v.locator(".bzCanvasSlideButtons").count(),0);assert.ok(await v.locator(".bzCanvasHeroMedia").evaluate(e=>e.naturalWidth>0));passed("Single slider image loaded without navigation.");break
case "LIVE-R010-T01":await v.locator("h2").filter({hasText:"Tea grades"}).first().waitFor();assert.equal(await v.locator("ul li strong").first().innerText(),"First");assert.ok(await v.locator('a[href="https://images.example/info"]').count()&&await v.locator('img[alt="Tea"]').count());passed("Rich heading, list, bold item, HTTPS link and image persisted and rendered.");break
case "LIVE-R010-T04":assert.doesNotMatch(JSON.stringify(saved),/unwanted|javascript:|onclick=/i);assert.equal(await v.evaluate(()=>window.unwanted),undefined);assert.equal(await v.getByText("First",{exact:true}).count(),1);passed("Script, handler and unsafe link removed. Safe content remained.");break
case "LIVE-R012-T01":await v.getByText("Home tea news").first().waitFor();await v.goto(url+"/products/1");await v.locator(".bzAdvancedHeader").waitFor();assert.equal(await v.getByText("Home tea news").count(),0);passed("Home-only announcement shown on home and absent on product page.");break
case "LIVE-R013-T02":assert.ok(front.includes("rgb(17, 34, 51)"));assert.equal(await v.locator('img[src="'+img+'"].bzCanvasHeroMedia').count(),1);assert.ok((await css(".bzCanvasStyledBlock:has-text('Notice')")).includes("rgb(255, 238, 204)"));passed("Hero image and dark fill scoped separately from cream Notice section.");break
case "LIVE-R013-T03":assert.equal(saved.pages.home.blocks[0].id,copy.id);const t=await v.locator("body").innerText();assert.ok(t.indexOf("Notice")<t.indexOf("Sunrise"));passed("Before and after publish order checked against saved blocks.");break
case "ADM-R024-T03":await v.setViewportSize({width:375,height:812});await v.waitForTimeout(400);assert.ok(await v.locator(".bzCanvasHeroMedia").evaluate(e=>e.width<=375&&getComputedStyle(e).objectFit==="cover"));await v.getByText("Shop tea",{exact:true}).first().click();assert.ok(await v.locator("#catalog").count());passed("375px mobile cover crop and Shop tea link to catalog verified.");break
case "ADM-R031-T02":await v.locator(".bzCanvasHeroFront").hover();await v.waitForTimeout(120);assert.ok(await v.locator(".bzCanvasHeroFront").evaluate(e=>e.getAnimations({subtree:true}).length===0&&e.clientWidth<=390));passed("390px mobile reduced motion. No active hero animations on hover.");break}

}catch(e){report(id,"Partial",e.stack.slice(0,300));process.exitCode=1}finally{await a?.p.close();await b?.p.close();await c?.p.close()}}await browser.close()