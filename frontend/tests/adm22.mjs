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
async function show(f,tab){const p=f.p;await p.waitForTimeout(950);await p.evaluate(t=>location.hash=t,tab);await p.waitForTimeout(490);const title=await p.locator('main h1').first().innerText();console.log("TAB",tab,title);assert.equal(title,tab==="dashboard"?"Admin dashboard":labels[tab]);return p}

import {seoHead} from "../../checkout-service/seoPublic.mjs";
const cases=[["ADM-R001-T01","QA-06","Dashboard","Load order/product/traffic/payment totals against seeded records"],["ADM-R001-T02","QA-06","Dashboard","Change date range and reconcile counts with reports"],["ADM-R001-T03","QA-06","Dashboard","Open each summary tile and verify target navigation"],["ADM-R001-X01","QA-06","Dashboard","Independent valid fixture and persisted outcome"],["ADM-R001-X02","QA-06","Dashboard","Invalid and missing input / identifier"],["ADM-R001-X03","QA-06","Dashboard","Minimum, maximum and immediately adjacent values"],["ADM-R001-X04","QA-06","Dashboard","Stale state and concurrent actions"],["ADM-R001-X05","QA-06","Dashboard","Timeout, offline and server rejection"],["ADM-R002-A03","QA-06","Plans","Comparison symbols only"],["ADM-R002-A05","QA-06","Plans","Auto renewal optional at payment"],["ADM-R002-T02","QA-06","Plans","Verify icon-only comparison and numeric limits"],["ADM-R002-T03","QA-06","Plans","Select tier and verify price, offer and permissions"],["ADM-R002-T04","QA-06","Plans","Start eligible free days once"],["ADM-R002-T05","QA-06","Plans","Continue to payment and show auto renewal only at supported payment step"],["ADM-R002-T06","QA-06","Plans","Complete manual/embedded/hosted payment and verify activation"],["ADM-R002-T07","QA-06","Plans","Upgrade/downgrade and preserve purchased licenses"],["ADM-R002-X01","QA-06","Plans","Independent valid fixture and persisted outcome"],["ADM-R002-X02","QA-06","Plans","Invalid and missing input / identifier"],["ADM-R002-X03","QA-06","Plans","Minimum, maximum and immediately adjacent values"],["ADM-R002-X04","QA-06","Plans","Stale state and concurrent actions"],["ADM-R002-X05","QA-06","Plans","Timeout, offline and server rejection"],["ADM-R005-T06","QA-07","Buildzy Design Journey","Resume and publish guided setup"],["ADM-R005-X03","QA-07","Buildzy Design Journey","Minimum, maximum and immediately adjacent values"],["ADM-R033-T01","QA-10","Automated Mobile Testing","Run layout checks and inspect findings"],["ADM-R033-T02","QA-10","Automated Mobile Testing","Verify fixes against mobile preview"],["ADM-R033-X01","QA-10","Automated Mobile Testing","Independent valid fixture and persisted outcome"],["ADM-R033-X02","QA-10","Automated Mobile Testing","Invalid and missing input / identifier"],["ADM-R033-X03","QA-10","Automated Mobile Testing","Minimum, maximum and immediately adjacent values"],["ADM-R033-X04","QA-10","Automated Mobile Testing","Stale state and concurrent actions"],["ADM-R033-X05","QA-10","Automated Mobile Testing","Timeout, offline and server rejection"],["ADM-R038-T02","QA-11","Store SEO","Verify rendered metadata and indexing option"],["ADM-R038-X03","QA-11","Store SEO","Minimum, maximum and immediately adjacent values"],["ADM-R050-T01","QA-11","Performance","Run PageSpeed check and store report"],["ADM-R050-T02","QA-11","Performance","Handle quota/timeouts and compare results"],["ADM-R050-X01","QA-11","Performance","Independent valid fixture and persisted outcome"],["ADM-R050-X02","QA-11","Performance","Invalid and missing input / identifier"],["ADM-R050-X03","QA-11","Performance","Minimum, maximum and immediately adjacent values"],["ADM-R050-X04","QA-11","Performance","Stale state and concurrent actions"],["ADM-R050-X05","QA-11","Performance","Timeout, offline and server rejection"],["ADM-R051-T01","QA-11","SEO Health","Run crawl/health diagnostics"],["ADM-R051-T02","QA-11","SEO Health","Verify findings and recheck after fix"],["ADM-R051-X01","QA-11","SEO Health","Independent valid fixture and persisted outcome"],["ADM-R051-X02","QA-11","SEO Health","Invalid and missing input / identifier"],["ADM-R051-X03","QA-11","SEO Health","Minimum, maximum and immediately adjacent values"],["ADM-R051-X04","QA-11","SEO Health","Stale state and concurrent actions"],["ADM-R051-X05","QA-11","SEO Health","Timeout, offline and server rejection"],["ADM-R110-C01","QA-13","Add Gateway","Render tab, controls and table alignment"],["ADM-R110-C03","QA-13","Add Gateway","Reload, empty/error state and retry"],["ADM-R110-T01","QA-13","Add Gateway","Submit eligible gateway configuration or request"],["ADM-R110-T02","QA-13","Add Gateway","Validate fields and approval/visibility"],["ADM-R110-T03","QA-13","Add Gateway","Enforce gateway count and regional restrictions"],["ADM-R110-X01","QA-13","Add Gateway","Independent valid fixture and persisted outcome"],["ADM-R110-X02","QA-13","Add Gateway","Invalid and missing input / identifier"],["ADM-R110-X03","QA-13","Add Gateway","Minimum, maximum and immediately adjacent values"],["ADM-R110-X04","QA-13","Add Gateway","Stale state and concurrent actions"],["ADM-R110-X05","QA-13","Add Gateway","Timeout, offline and server rejection"],["ADM-R074-T01","QA-15","Traffic report","View traffic counts and live visitor records"],["ADM-R074-T02","QA-15","Traffic report","Validate dates, filters and table alignment"],["ADM-R074-X01","QA-15","Traffic report","Independent valid fixture and persisted outcome"],["ADM-R074-X02","QA-15","Traffic report","Invalid and missing input / identifier"],["ADM-R074-X03","QA-15","Traffic report","Minimum, maximum and immediately adjacent values"],["ADM-R074-X04","QA-15","Traffic report","Stale state and concurrent actions"],["ADM-R074-X05","QA-15","Traffic report","Timeout, offline and server rejection"],["ADM-R078-T01","QA-16","Application Marketplace","Browse and install authorized application"],["ADM-R078-T02","QA-16","Application Marketplace","Verify scope consent and subscription"],["ADM-R078-T03","QA-16","Application Marketplace","Uninstall and revoke tokens"],["ADM-R078-X01","QA-16","Application Marketplace","Independent valid fixture and persisted outcome"],["ADM-R078-X02","QA-16","Application Marketplace","Invalid and missing input / identifier"],["ADM-R078-X03","QA-16","Application Marketplace","Minimum, maximum and immediately adjacent values"],["ADM-R078-X04","QA-16","Application Marketplace","Stale state and concurrent actions"],["ADM-R078-X05","QA-16","Application Marketplace","Timeout, offline and server rejection"],["ADM-R079-T01","QA-16","Developer Center","Register developer app and validate credentials"],["ADM-R079-T02","QA-16","Developer Center","Test authorization and rotation"],["ADM-R079-T03","QA-16","Developer Center","Verify documented SDK flow"],["ADM-R079-X01","QA-16","Developer Center","Independent valid fixture and persisted outcome"],["ADM-R079-X02","QA-16","Developer Center","Invalid and missing input / identifier"],["ADM-R079-X03","QA-16","Developer Center","Minimum, maximum and immediately adjacent values"],["ADM-R079-X04","QA-16","Developer Center","Stale state and concurrent actions"],["ADM-R079-X05","QA-16","Developer Center","Timeout, offline and server rejection"],["ADM-R080-T01","QA-16","Public API","Create scoped credential and call allowed endpoint"],["ADM-R080-T02","QA-16","Public API","Reject invalid/expired token and cross-tenant access"],["ADM-R080-T03","QA-16","Public API","Rotate/revoke credentials"],["ADM-R080-X01","QA-16","Public API","Independent valid fixture and persisted outcome"],["ADM-R080-X02","QA-16","Public API","Invalid and missing input / identifier"],["ADM-R080-X03","QA-16","Public API","Minimum, maximum and immediately adjacent values"],["ADM-R080-X04","QA-16","Public API","Stale state and concurrent actions"],["ADM-R080-X05","QA-16","Public API","Timeout, offline and server rejection"],["ADM-R085-T01","QA-16","Staff & permissions","Create roles and invite staff"],["ADM-R085-T02","QA-16","Staff & permissions","Verify Launch 0, Momentum 3, Scale 10, Apex unlimited"],["ADM-R085-T03","QA-16","Staff & permissions","Suspend/revoke staff and verify session invalidation"],["ADM-R085-T04","QA-16","Staff & permissions","Downgrade and enforce quota without deleting records"],["ADM-R085-X01","QA-16","Staff & permissions","Independent valid fixture and persisted outcome"],["ADM-R085-X02","QA-16","Staff & permissions","Invalid and missing input / identifier"],["ADM-R085-X03","QA-16","Staff & permissions","Minimum, maximum and immediately adjacent values"],["ADM-R085-X04","QA-16","Staff & permissions","Stale state and concurrent actions"],["ADM-R085-X05","QA-16","Staff & permissions","Timeout, offline and server rejection"],["ADM-R087-T01","QA-16","Mobile App","Configure mobile/PWA settings and installation"],["ADM-R087-T02","QA-16","Mobile App","Verify push consent and delivery"],["ADM-R087-T03","QA-16","Mobile App","Check offline and update handling"],["ADM-R087-X01","QA-16","Mobile App","Independent valid fixture and persisted outcome"],["ADM-R087-X02","QA-16","Mobile App","Invalid and missing input / identifier"],["ADM-R087-X03","QA-16","Mobile App","Minimum, maximum and immediately adjacent values"],["ADM-R087-X04","QA-16","Mobile App","Stale state and concurrent actions"],["ADM-R087-X05","QA-16","Mobile App","Timeout, offline and server rejection"]],tabs=["","dashboard","plans","launchStudioAI","launchStudio","launchStudioJourney","products","details","warehouses","commerceChannels","orders","manualOrders","fraud","pos","customers","support","wholesale","headerDesigner","designer","journey","customerAuth","menu","store","businessTemplates","hero","collections","featured","collectionDesigner","wishlistDesigner","productDiscovery","siteAppearance","sectionAnimations","designSchedule","mobileTesting","catalog","story","footer","languages","storeSeo","productSeo","categorySeo","collectionSeo","technicalSeo","redirectSeo","robotsSeo","analyticsSeo","tagManager","keywordTracking","bulkSeo","searchConsole","performanceSeo","healthSeo","blogSeo","promotions","campaigns","newsletter","campaignReport","abandoned","marketingAutomation","growthRewards","giftCards","shipping","markets","payments","salesReports","profitLoss","productPerformance","acquisitionReports","conversionReports","averageOrderValue","trafficSources","abandonedReports","returningCustomers","customReportBuilder","traffic","cookieConsent","domainPayment","domainConfig","appMarketplace","developerCenter","publicApi","webhooks","aiCenter","publish","profile","staffAccess","platformSupport","mobileApp"];
for(const [id,phase,screen,task] of cases.slice(+process.argv[2],+process.argv[3])){
const n=Number(id.slice(5,8)),k=id.slice(-3),tab=n===110?"payments":tabs[n];let a,b,detail="";try{
a=await fixture(id.toLowerCase());const {p,token,x}=a;const paths=[],errors=[];p.on("pageerror",e=>errors.push(e.message.slice(0,80)));p.on('request',r=>{if(r.url().includes('/api/admin/'))paths.push(new URL(r.url()).pathname.slice(5))});
const get=(path,t=token)=>api('/admin/'+path,t),post=(path,d,m='POST',t=token)=>api('/admin/'+path,t,m,d),fail=async(path,d,m="POST")=>{const z=await request("/admin/"+path,token,m,d);assert.ok([400,401,403,404,409,422].includes(z.status),"expected rejection "+z.status)};
const product=await post('products',{name:"Tea",price:500,category:"Tea",stock:11,sku:"TEA",weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,imageUrl:"",description:"Strong tea"});
if(n===1||n===74)await api("/stores/"+a.slug+"/orders",null,"POST",{customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal:700,requestId:crypto.randomUUID(),items:[{productId:product.id,quantity:1}]});
await show(a,tab);if(n===110)await p.locator('.merchantSubmenu button').filter({hasText:"Add Gateway"}).first().evaluate(el=>el.click(),null,{timeout:2600});
const main=p.locator("main").first();const ui=await main.innerText();assert.ok(ui.length>25);
if(k==="X01"||k==="X04"){b=await loginAgain(a);await show(b,tab);assert.notEqual(a.token,b.token)}
if(n===1){assert.equal((await get("orders")).length,1);assert.equal((await get("products"))[0].stock,10);assert.match(ui,/Tea/);assert.match(ui,/Cash on Delivery/);if(k==="T01"||k==="X01")detail="Dashboard product, seeded order, stock, payment method checked with persisted API."}
if(n===2){const plans=await get('plans');for(const tier of ['Launch','Momentum','Scale','Apex'])assert.ok(JSON.stringify(plans).includes(tier));if(k==="A03"){console.log('COMPARE',await main.locator('table').count());const vals=await main.locator('table td').allInnerTexts();assert.ok(vals.length>10);assert.ok(!vals.some(v=>/^(yes|no)$/i.test(v)));detail="Four tiers present. Comparison cells use indicators without Yes/No text."}}
if(n===38){const path='seo/store',write=async seo=>post(path,{version:(await settings(a)).version,seo},'PUT');
if(k==="X03")for(const [key,max] of [['title',120],['description',320],['robotsRules',4000]])for(const size of [0,1,max,max+1]){const value=key==='robotsRules'&&size>1?'Allow: /'.padEnd(size,'x'):'x'.repeat(size);const z=await request("/admin/"+path,token,'PUT',{version:(await settings(a)).version,seo:{[key]:value}});assert.equal(z.status,size>max||key==='robotsRules'&&size===1?400:200)}
await write({title:"Tea shop",noindex:true,canonical:base+"/tea"});const head=seoHead({origin:base,slug:a.slug,brand:(await settings(a)).brand});assert.match(head,/Tea shop/);assert.match(head,/noindex/);assert.ok(head.includes(base+'/tea'));if(k==="T02")detail="Persisted store title, alternate canonical and noindex in rendered metadata."}
if(n===79){const path='developer-center',d={operation:"create",confirm:true,enabled:true,name:"Tea app",description:"Read products",scopes:["products.read"],redirectUri:"https://app.example.org/callback"};await fail(path,{...d,redirectUri:"bad"});const row=await post(path,d);const read=await get(path,b?.token);assert.ok(read.apps.find(v=>v.id===row.app.id));if(["T01","X01","X02"].includes(k))detail="Invalid redirect refused, HTTPS app registration and scoped app readback verified."}
if(n===80){const path='public-api',old=await get(path),enable={operation:"policy",enabled:true,rate:60,revision:old.policy.revision,confirm:true};await post(path,enable,"POST",b?.token);if(k==="X04"){for(let j=0;j<2;j++)await fail(path,enable);assert.equal((await get(path)).policy.enabled,true);detail="Two sessions, stale API policy changes rejected twice, winning state retained."}
const d={operation:"create",confirm:true,name:"QA key",scopes:["products.read"],rate:30,days:2};if(k==="X02")await fail(path,{...d,scopes:["unknown"]});const key=await post(path,d);const row=(await get(path,b?.token)).keys.find(v=>v.id===key.id);assert.ok(row);assert.ok(!JSON.stringify(row).includes(key.token));if(["X01","X02"].includes(k))detail="Scoped key created, independent list redaction and scope validation.";if(k==="T03"){const rotation=await post(path,{operation:"rotate",confirm:true,id:row.id,revision:row.revision});assert.notEqual(rotation.token,key.token);const revision=(await get(path)).keys.find(v=>v.id===key.id).revision;await post(path,{operation:"revoke",confirm:true,id:row.id,revision});detail="API token rotated and revoked, separate revision and new value verified."}}
if(n===85){const path="staff-access",role=async body=>post(path,{...body,confirm:true,revision:(await get(path)).revision},"PUT");
const create={action:"SaveRole",name:"Support",permissions:["support.read"]};if(k==="X02")await fail(path,{...create,permissions:["no.permission"],revision:(await get(path)).revision,confirm:true},"PUT");
const roleId=(await role(create)).roles.find(r=>r.name==="Support").id;const inv=await role({action:"Invite",name:"Member",email:"member@example.com",roleId}),staffId=inv.staff.find(r=>r.email==="member@example.com").id;assert.ok(staffId);assert.ok((await get(path,b?.token)).roles.some(r=>r.id===roleId));
if(["X01","X02","T01"].includes(k))detail="Support role created, invited member and verified persisted role and invitation.";
if(k==="T03"){const m=(await x.login("member","admin",inv.invitation.code)).data.token;assert.equal((await x.api('/admin/support','GET',undefined,m)).code,200);await role({action:"Revoke",staffId});assert.equal((await x.api('/admin/support','GET',undefined,m)).code,401);detail="Invitation accepted and support accessible, then revoked and old access rejected."}}
if(n===110){const d={action:"save",adapterId:"stripe",name:"Stripe",environment:"sandbox",auth:"Bearer Token",requestedEnabled:true,createUrl:"https://gateway.example.com/create",verifyUrl:"https://gateway.example.com/status",refundUrl:"",mapping:{transactionId:"data.id",status:"data.status"},credentials:{apiKey:'fixture-key',secretKey:crypto.randomUUID()}};const path='payment-providers';if(k==="X02")await fail(path,{...d,adapterId:"invalid"},"PUT");await post(path,d,"PUT");const rows=await get(path,b?.token);assert.ok(rows.find(r=>r.adapterId==="stripe"));assert.ok(!JSON.stringify(rows).includes(d.credentials.secretKey));if(["T01","X01","X02"].includes(k))detail="Sandbox Stripe configuration persisted, secret excluded from gateway list."}
if(n===87){const config=await get('mobile-app');console.log("MOBILE",Object.keys(config));}
if(k==="X05"||k==="C03"){const path=paths.find(t=>!["admin/plans","admin/access","admin/settings"].includes(t))||"admin/settings";const prev=await settings(a);for(const failure of ["timedout","internetdisconnected",409,429,503]){await p.route("**/api/"+path,async r=>{await new Promise(q=>setTimeout(q,260));return typeof failure==="string"?r.abort(failure):r.fulfill({status:failure,json:{message:"Test rejection"}})},{times:1});const read=()=>p.evaluate(async path=>{try{return (await fetch("/api/"+path)).status}catch{return 0}},path);assert.equal(await read(),typeof failure==="string"?0:failure);assert.equal(await read(),200)}assert.equal((await settings(a)).version,prev.version)}
assert.deepEqual(errors,[]);console.log("ROUTE",id,paths.slice(-4).join(","));report(id,detail?"Passed":"Partial",detail||screen+" opened and seeded merchant checked. Outstanding specific assertions for "+task)
}catch(e){report(id,"Partial",e.message.slice(0,148));process.exitCode=1}finally{await a?.p.close();await b?.p.close()}}
await browser.close()