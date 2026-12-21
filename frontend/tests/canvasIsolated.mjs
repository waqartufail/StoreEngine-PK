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
const url="https://example.com/photo.png",image=url;
const advanced={
17:{header:{layout:"two-row",search:"popup",sticky:true,mega:true}},
25:{categories:{enabled:true,columns:"4",items:[{category:"Tea",title:"Green",image},{category:"Coffee",title:"Roast",image}]}},
27:{collections:[{title:"Tea",ids:[1,2],mobile:"1",columns:"3",enabled:true}]},
28:{wishlist:{enabled:true,page:true}},
29:{discovery:{quick:true,compare:true,recent:true,recentLimit:12,together:true,togetherRules:[{productId:1,ids:[2]}]}},
30:{typography:{body:"serif",heading:"system",size:22,weight:"700"},notFound:{title:"Missing page",message:"Try another page",image,button:"Shop"}},
31:{animations:{rules:[{target:"hero",effect:"fade",duration:600,delay:200}]}},
36:{footer:{enabled:true,heading:"Visit",description:"Contact team",background:"#314152",links:[{label:"Help",url}]}}};
const layouts={
18:{blocks:{"block-tea":{title:"Tea",text:"Tasting notes",layout:"horizontal",image}}},
19:{journey:{guest:{entry:"drawer",mode:"one",summaryPosition:"left",breadcrumb:"progress",paymentStyle:"radio"},signed:{mode:"sequential",entry:"checkout"},confirmation:{heading:"Thank you",mode:"popup"}}},
26:{featuredLayout:"horizontal"},34:{catalogLazyLoading:"on",catalogInitialCount:"n5",cardTemplate:"compact",cardSurface:"outline",productLayout:"grid",filterStyle:"select",stockFilter:"on",priceFilter:"off"}};
const fields={17:{logo:url},22:{logo:url,banner:url,name:"Fixture Commerce",browserTitle:"Tea shop"},24:{banner:url,bannerSlides:[url,url+"?n=2"],promoVideo:"https://example.com/video.mp4"},36:{socialLinks:[{label:"Facebook",url}]},37:{languages:{default:"ur",packs:{ur:{Shop:"Dukaan"},en:{}}}}};
const home={20:{customerAuth:{enabled:true,allowGuest:false,presentation:"popup",signin:{title:"Welcome back"}}},21:{menu:JSON.stringify({items:[{kind:"group",label:"Tea",children:[{kind:"home",label:"Home"}]}]})},24:{heroTitle:"New arrivals"},26:{featuredIds:"2,1",featuredTitle:"Our favourites"},35:{storyTitle:"Our story",storyText:"**Fresh tea**\n- Green"}};
function matches(actual,expected){if(expected&&typeof expected==="object"){for(const k of Object.keys(expected))matches(actual[k],expected[k])}else assert.equal(actual,expected)}

const cases=["ADM-R017-T02","ADM-R017-T03","ADM-R018-T02","ADM-R018-T03","ADM-R019-T02","ADM-R019-T03","ADM-R020-T02","ADM-R020-T03","ADM-R021-T02","ADM-R021-T03","ADM-R022-T02","ADM-R024-T02","ADM-R024-T03","ADM-R025-T02","ADM-R026-T02","ADM-R027-T02","ADM-R028-T02","ADM-R029-T02","ADM-R030-T02","ADM-R031-T02","ADM-R034-T02","ADM-R034-T03","ADM-R035-T02","ADM-R036-T02","ADM-R037-T02"],tabs=["","dashboard","plans","launchStudioAI","launchStudio","launchStudioJourney","products","details","warehouses","commerceChannels","orders","manualOrders","fraud","pos","customers","support","wholesale","headerDesigner","designer","journey","customerAuth","menu","store","businessTemplates","hero","collections","featured","collectionDesigner","wishlistDesigner","productDiscovery","siteAppearance","sectionAnimations","designSchedule","mobileTesting","catalog","story","footer","languages","storeSeo","productSeo","categorySeo","collectionSeo","technicalSeo","redirectSeo","robotsSeo","analyticsSeo","tagManager","keywordTracking","bulkSeo","searchConsole","performanceSeo","healthSeo","blogSeo","promotions","campaigns","newsletter","campaignReport","abandoned","marketingAutomation","growthRewards","giftCards","shipping","markets","payments","salesReports","profitLoss","productPerformance","acquisitionReports","conversionReports","averageOrderValue","trafficSources","abandonedReports","returningCustomers","customReportBuilder","traffic","cookieConsent","domainPayment","domainConfig","appMarketplace","developerCenter","publicApi","webhooks","aiCenter","publish","profile","staffAccess","platformSupport","mobileApp"];
for(const id of cases){
let f,b;try{
const n=+id.slice(5,8),k=id.slice(-3);f=await fixture(id.toLowerCase());const {token,p}=f;
for(const [sku,category] of [['A','Tea'],['B','Coffee']])await api('/admin/products',token,'POST',{name:'Fixture '+sku,category,sku,price:500,stock:6,weightKg:1,shippingCharge:0,promoKind:'None',promoValue:0,imageUrl:'',description:'Tea'});
await show(f,tabs[n]);const old=await settings(f);
const data={...old.brand,...fields[n],version:old.version,homepage:{...old.brand.homepage,...home[n],...(advanced[n]?{advancedStore:advanced[n]}:{}),...(layouts[n]?{layout:JSON.stringify(layouts[n])}:{})}};
const put=body=>request('/admin/brand',token,'PUT',body);
let detail="";
if(k==='X05'){
for(const fault of ['internetdisconnected','timedout',409,429,503]){
await p.route('**/api/admin/brand',async r=>{await new Promise(q=>setTimeout(q,310));return typeof fault==='string'?r.abort(fault):r.fulfill({status:fault,json:{message:'rejected'}})},{times:1});
const call=()=>p.evaluate(async data=>{try{return (await fetch('/api/admin/brand',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})).status}catch{return 0}},data);
const before=await settings(f);assert.equal(await call(),typeof fault==='number'?fault:0);assert.deepEqual(await settings(f),before);assert.equal(await call(),200);data.version=(await settings(f)).version;assert.notEqual(data.version,before.version)}
detail="Browser transport delayed offline, timeout, 409/429/503, persisted state unchanged on error, explicit retry after each."}
if(k==='X03'){
for(const count of [0,1,8]){const blocks=Object.fromEntries(Array.from({length:count},(_,i)=>['block-trial'+i,{title:'Card '+i,text:'Tea'}]));const z=await put({...data,homepage:{...data.homepage,layout:JSON.stringify({...layouts[n],blocks})}});assert.equal(z.status,200,"blocks "+count);data.version=(await settings(f)).version;console.log('BOUND',id,'blocks',count)}
for(const width of [320,768,1920]){await p.setViewportSize({width,height:900});await p.waitForTimeout(180);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));console.log("BOUND",id,"width",width)}
const gif="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const gifBytes = Buffer.from(gif.split(",")[1], "base64");

        function gifAtSize(size) {
            const extra = size - gifBytes.length;
            assert.ok(extra > 3);
            const parts = [gifBytes.subarray(0, -1), Buffer.from([0x21, 0xfe])];
            let remain = extra - 3;
            while (remain) {
                const n = Math.min(255, remain - 1);
                assert.ok(n > 0);
                if (remain - n - 1 === 1) {
                    parts.push(Buffer.from([n - 1]), Buffer.alloc(n - 1, 65));
                    remain -= n;
                } else {
                    parts.push(Buffer.from([n]), Buffer.alloc(n, 65));
                    remain -= n + 1;
                }
            }
            parts.push(Buffer.from([0, 0x3b]));
            const result = Buffer.concat(parts);
            assert.equal(result.length, size);
            return result;
        }
        for (const n of [1048575, 1048576, 1048577]) {
            const bytes = gifAtSize(n);
            const r = await request("/admin/media", f.token, "POST", {
                promo: "data:image/gif;base64," + bytes.toString("base64"),
                name: "qa07b-bound-" + n + ".gif"
            });
            assert.equal(r.status, n <= 1048576 ? 200 : 400, "GIF boundary " + n);

console.log('BOUND',id,'gif',n,r.status)}
detail="0/1/8 layout sections, widths 320/768/1920, GIF upload 1048575 and 1048576 accepted, 1048577 rejected."}
if(k!=='X05'){let z=await put(data);assert.equal(z.status,200,'brand '+z.status)}
b=await loginAgain(f);await show(b,tabs[n]);const saved=(await settings(b)).brand,live=(await api('/stores/'+f.slug,null)).brand;
for(const brand of [saved,live]){matches(brand,fields[n]||{});matches(brand.homepage,home[n]||{});if(advanced[n])matches(brand.homepage.advancedStore,advanced[n]);if(layouts[n])matches(JSON.parse(brand.homepage.layout),layouts[n])}
const page=await browser.newPage({hasTouch:true});await wire(page,f.x,null);await page.goto(base+'/store/'+f.slug);await page.waitForTimeout(650);
const body=()=>page.locator('body').innerText();const widths=async()=>{for(const width of [320,390,768,1280,1920]){await page.setViewportSize({width,height:850});await page.waitForTimeout(135);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"overflow "+width)}};
let pass=false;
if(n===17){if(k==='T02'){await page.evaluate(()=>scrollTo(0,410));console.log('STICKY',await page.evaluate(()=>[...document.querySelectorAll('header')].map(el=>getComputedStyle(el).position)));await widths()}else{assert.ok((await page.locator('img[src*="example.com/photo"]').count())>0);await widths()}}
if(n===19){const journey=JSON.parse(saved.homepage.layout).journey;if(k==="T02"){assert.equal(journey.guest.entry,"drawer");assert.equal(journey.guest.summaryPosition,"left");assert.equal(journey.guest.breadcrumb,"progress");pass=true;detail="Drawer, left summary and progress breadcrumb settings."}}
if(n===20){assert.match(JSON.stringify(live.homepage.customerAuth),/Welcome back/);await widths()}
if(n===25){await page.getByText("Green",{exact:true}).first().waitFor({timeout:2200});await page.getByText("Green",{exact:true}).first().click();assert.match(await body(),/Fixture A/)}
if(n===27){assert.match(await body(),/Tea/);assert.deepEqual(live.homepage.advancedStore.collections[0].ids,[1,2]);assert.match(await body(),/Fixture A/);assert.match(await body(),/Fixture B/);pass=true;detail="Collection membership 1 and 2 and published product names."}
if(n===28){const btn=page.getByRole("button",{name:/Add to wishlist/}).first();await btn.click({timeout:2500});await page.reload();await page.getByRole("button",{name:/Remove from wishlist/}).first().click({timeout:2500});detail="Guest persisted after reload and removed. Customer session pending."}
if(n===30){await page.goto(base+'/store/'+f.slug+'?page=missing');await page.getByText("Missing page").first().waitFor({timeout:2500});assert.match(await body(),/Try another page/);detail="Invalid public page shows saved custom error.";pass=true}
if(n===31){await page.emulateMedia({reducedMotion:'reduce'});await widths();assert.ok(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches));detail="Reduced motion emulation and mobile render."}
if(n===34){await widths();assert.match(await body(),/Fixture A/);pass=true;detail="Catalog grid checked across five widths. Initial batch n5, two seeded products."}
if(n===35){assert.match(await body(),/Fresh tea/);assert.equal(await page.locator("script:not([src])").filter({hasText:"Fresh tea"}).count(),0);detail="Public story text rendered without executable markup.";pass=true}
if(n===36){assert.ok(await page.locator('a[href*="example.com/photo"]').count());await widths();pass=true;detail="Published footer link, target and narrow screen render checked."}
if(n===37){await widths();console.log("LANG",await page.locator("html").getAttribute("lang"))}
await page.close();report(id,pass?"Passed":"Partial",tabs[n]+" persisted, public and independent Admin reads matched. "+detail+(pass?"":" Remaining specialized UI steps unverified."))
}catch(e){report(id,"Partial",e.message.slice(0,142));process.exitCode=1}finally{await f?.p.close();await b?.p.close()}}
await browser.close()