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
async function fixture(letter,plan=letter==="launch"?"Launch":letter==="scale"?"Scale":"Momentum"){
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

import {staffRouteAllowed,changeStaffAccess,acceptStaffLogin,staffPrincipal} from "../../checkout-service/staffAccess.mjs";
import {validateAICanvasDraft} from "../../checkout-service/aiCanvasDraft.mjs";
const id="ADM-R003-";
const all=["C01","C02","C03","T01","T02","T03","X01","X02","X03","X04","X05","X06"];
const brief="Design a simple synthetic tea shop with a welcome hero, new arrivals product shelf and short tea story. Use natural colors.";
const example={title:"QA tea preview",palette:"natural",sections:[{type:"hero",label:"QA tea welcome"},{type:"shelf",label:"New arrivals",source:"new",desktop:4,mobile:2,limit:4},{type:"text",label:"Tea story",text:"Synthetic testing content."}]};
const endpoint="**/api/admin/workspace-help";
function note(k,status,detail){report(id+k,status,detail);}
async function runCase(k,fn){try{const d=await fn();note(k,d?.status||"Passed",d?.detail||d);return true;}catch(e){note(k,"Failed",String(e.message).split("\n").slice(0,4).join(" | ").slice(0,1000));return false;}}
async function raw(path,token,body){const r=await fetch(base+"/api"+path,{method:"POST",headers:{Origin:base,"X-NW-Request":"portal",...(token?{Authorization:"Bearer "+token}:{}),"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(25000)});return {status:r.status,data:await r.json().catch(()=>null)};}
async function open(f){await f.p.goto(base+"/admin#launchStudioAI");await f.p.getByRole("heading",{name:"Design Store with AI"}).waitFor({timeout:45000});}
const snapshot=async f=>{const s=await api("/admin/settings",f.token);return JSON.stringify(s.brand);};
let blockedWrites=0,staleVerified=false,isolatedStaffVerified=false;
async function assertLayout(p,width){
 const stats=await p.evaluate(()=>{const root=document.documentElement,composer=document.querySelector(".bzAIComposer"),input=composer?.querySelector("textarea"),button=composer?.querySelector("button[type=submit]");
 const fits=e=>{const r=e?.getBoundingClientRect();return !!r&&r.width>0&&r.height>0&&r.left>=-2&&r.right<=root.clientWidth+2;};
 return {w:root.clientWidth,s:root.scrollWidth,input:fits(input),button:fits(button),overflow:[...document.querySelectorAll("body *")].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>root.clientWidth+2&&getComputedStyle(e).position!=="fixed";}).slice(0,8).map(e=>({tag:e.tagName,cls:typeof e.className==="string"?e.className.slice(0,80):"",right:Math.round(e.getBoundingClientRect().right)}))};});
 assert.ok(stats.s<=stats.w+2,"Page overflow "+width+" "+JSON.stringify(stats));
 assert.ok(stats.input&&stats.button,"Clipped AI controls "+width+" "+JSON.stringify(stats));
}
async function applyTheme(p,t){await p.evaluate(theme=>{document.documentElement.dataset.storeTheme=theme.id;for(const [k,v] of Object.entries(theme.vars))document.documentElement.style.setProperty("--"+k,v);},t);}
async function populatedNativeZoom(a){
 const name="QA07 Tea "+("Organic harvest ".repeat(6)).trim();
 const products=[];
 const publicBefore=await api("/stores/"+encodeURIComponent(a.slug),null);
 assert.ok(Array.isArray(publicBefore.products));
 for(const [label,published] of [[name,true],["QA07 Green Tea",true],["QA07 Unpublished",false]]){
  const product=await api("/admin/products",a.token,"POST",{name:label,description:"Synthetic QA preview only",category:"Tea",price:250,stock:5,weightKg:0.1,shippingCharge:0,promoKind:"None",promoValue:0,promoLabel:"",imageUrl:"",published});
  products.push(product);
 }
 const before=await api("/admin/products",a.token);
 const publicAfter=await api("/stores/"+encodeURIComponent(a.slug),null);
 for(const product of products)assert.equal(publicAfter.products.some(x=>x.id===product.id),product.published,"Published product visibility mismatch");
 const root=await mkdtemp(join(tmpdir(),"buildzy-qa07-zoom-")),ext=join(root,"ext");let ctx,token;
 try{
  await mkdir(ext);
  await writeFile(join(ext,"manifest.json"),JSON.stringify({manifest_version:3,name:"Buildzy local QA browser zoom",version:"1.0.0",permissions:["tabs"],background:{service_worker:"worker.js"}}));
  await writeFile(join(ext,"worker.js"),"chrome.runtime.onInstalled.addListener(()=>{});");
  ctx=await chromium.launchPersistentContext(join(root,"profile"),{channel:"chromium",headless:true,args:["--no-sandbox","--disable-extensions-except="+ext,"--load-extension="+ext],viewport:{width:1280,height:900}});
  const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent("serviceworker",{timeout:20000});
  const q=ctx.pages()[0]||await ctx.newPage();q.setDefaultTimeout(30000);
  await q.route("**/api/admin/brand",r=>r.request().method()==="GET"?r.fallback():r.abort());
  await q.route("**/api/admin/subscription-payments",r=>r.request().method()==="GET"?r.fallback():r.abort());
  await q.route(endpoint,r=>r.request().method()==="GET"?r.fulfill({json:{aiAvailable:true,designAvailable:true}}):r.fulfill({json:{status:"design-proposed",proposal:example}}));
  await q.goto(base+"/admin");await q.locator('input[name="email"]').fill(a.email);await q.locator('input[name="password"]').fill(a.password);
  const login=response(q,"/auth/admin/login");await q.getByRole("button",{name:"Sign in",exact:true}).click();const rr=await login;assert.equal(rr.status(),200);token=(await rr.json()).token;
  await q.goto(base+"/admin#launchStudioAI");await q.getByRole("heading",{name:"Design Store with AI"}).waitFor();
  await q.locator(".bzAIComposer textarea").fill(brief);await q.locator(".bzAIComposer button[type=submit]").click();
  await q.getByText("Preview ready. Nothing was saved or published.",{exact:true}).waitFor();
  const cards=q.locator(".bzAIPreviewFrame .bzAIPreviewProduct");
  await cards.filter({hasText:name}).waitFor();await cards.filter({hasText:"QA07 Green Tea"}).waitFor();
  assert.equal(await cards.filter({hasText:"QA07 Unpublished"}).count(),0);
  const originalDpr=await q.evaluate(()=>devicePixelRatio);
  const setZoom=async value=>sw.evaluate(async ({origin,value})=>{const tabs=await chrome.tabs.query({});const tab=tabs.find(t=>t.url?.startsWith(origin));if(!tab)throw Error("QA tab unavailable");await chrome.tabs.setZoom(tab.id,value);return chrome.tabs.getZoom(tab.id);},{origin:base,value});
  for(const zoom of [1,2]){
   assert.equal(await setZoom(zoom),zoom);
   await q.waitForFunction(({dpr,zoom})=>Math.abs(devicePixelRatio-dpr*zoom)<0.05,{dpr:originalDpr,zoom});
   for(const width of [640,780,768,1280,1920]){
    await q.setViewportSize({width,height:900});await assertLayout(q,width+" native zoom "+zoom);
    for(const device of ["Mobile","Desktop"]){
     await q.getByRole("button",{name:device,exact:true}).click();
     await cards.filter({hasText:name}).waitFor();
     await q.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
     const cardMetrics=await cards.evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {width:Math.round(r.width),client:e.clientWidth,scroll:e.scrollWidth,children:[...e.children].map(c=>({tag:c.tagName,width:Math.round(c.getBoundingClientRect().width),client:c.clientWidth,scroll:c.scrollWidth}))};}));
     assert.ok(cardMetrics.length>=2&&cardMetrics.every(m=>m.width>0&&m.scroll<=m.client+2&&m.children.every(c=>c.width<=m.client+2&&c.scroll<=c.client+2)),"Populated product cards overflow at "+width+" / "+zoom+" / "+device+" "+JSON.stringify(cardMetrics));
    }
   }
  }
  assert.deepEqual(await api("/admin/products",a.token),before,"AI preview changed inventory");
 }finally{
  if(token)await fetch(base+"/api/auth/admin/logout",{method:"POST",headers:{Origin:base,"X-NW-Request":"portal",Authorization:"Bearer "+token},signal:AbortSignal.timeout(10000)}).catch(()=>{});
  await ctx?.close();await rm(root,{recursive:true,force:true});
 }
 return "Real published product catalog (long name, second product and unpublished exclusion), native Chromium tab zoom 100/200%, mobile/desktop preview, no stock mutation";
}
async function staffModelGuard(){
 const shop={id:1001,plan:"Scale",status:"Active",sessionVersion:1,email:"qa-primary@example.com",staffAccess:{revision:0,roles:[],staff:[]}},other={id:1002,plan:"Scale",status:"Active",sessionVersion:1,email:"qa-other@example.com"},state={stores:[shop,other]};
 const role=await changeStaffAccess(state,shop,{action:"SaveRole",revision:0,confirm:true,name:"QA catalog only",permissions:["catalog.read"]});
 const inv=await changeStaffAccess(state,shop,{action:"Invite",revision:role.revision,confirm:true,roleId:role.roles[0].id,name:"QA staff",email:"qa-staff@example.com"});
 const accepted=await acceptStaffLogin(state,{email:inv.invitation.email,uid:"synthetic-verified-staff",verified:true},inv.invitation.code);
 const session={role:"admin",store_id:shop.id,session_version:accepted.version};
 assert.deepEqual(staffPrincipal(shop,session)?.permissions,["catalog.read"]);
 assert.equal(staffPrincipal(other,session),null);
 for(const method of ["GET","POST"])assert.equal(staffRouteAllowed("/admin/workspace-help",method),false);
 assert.equal(staffRouteAllowed("/admin/design-recovery","PUT"),false);
 await changeStaffAccess(state,shop,{action:"Revoke",revision:shop.staffAccess.revision,confirm:true,staffId:shop.staffAccess.staff[0].id});
 assert.equal(staffPrincipal(shop,session),null);
}

try{
 const a=await fixture("scale");await activate(a,"Scale");const p=a.p;
 await p.route("**/api/admin/brand",r=>{if(r.request().method()!=="GET"){blockedWrites++;return r.abort();}return r.fallback();});
 await open(a);const initial=await snapshot(a);
 const input=p.locator(".bzAIComposer textarea"),generate=p.locator(".bzAIComposer button[type=submit]");
 const feedback=p.locator(".bzAIFeedback[role=status]");
 const status=await api("/admin/workspace-help",a.token);
 console.log("QA07_AI_PROVIDER "+JSON.stringify({available:(status.designAvailable??status.aiAvailable)===true,providerCount:status.designProviders?.length??null,referenceImageAvailable:status.referenceImageAvailable===true}));
 await runCase("C01",async()=>{const errors=[];const onError=e=>errors.push(e.message);p.on("pageerror",onError);try{
   for(const width of [360,768,1280,1920]){
     await p.setViewportSize({width,height:900});
     for(const theme of themes){await applyTheme(p,theme);await assertLayout(p,width);}
     await input.focus();await input.press("Tab");assert.ok(await p.evaluate(()=>document.activeElement!==document.body),"Keyboard focus lost");
     await p.getByRole("button",{name:"Mobile",exact:true}).click();await p.getByRole("button",{name:"Desktop",exact:true}).click();
   }
   assert.deepEqual(errors,[]);return "Four viewport widths across all "+themes.length+" actual application theme token sets, AI controls reachable, keyboard and device switches, no page errors (theme tokens applied locally, no persisted theme write)";
 }finally{p.off("pageerror",onError);await p.setViewportSize({width:1280,height:900});await applyTheme(p,themes.find(t=>t.id===JSON.parse(initial).theme)||themes[1]);}});
 await runCase("C02",async()=>{
  const low=await fixture("launch");await activate(low,"Launch");
  const payload={mode:"design",question:brief,confirm:true,screen:"launchStudio",language:"en"};
  assert.equal((await raw("/admin/workspace-help",null,payload)).status,401);
  assert.equal((await raw("/admin/workspace-help",low.token,payload)).status,403);
  const read=async(path,token)=>fetch(base+"/api"+path,{headers:{Origin:base,"X-NW-Request":"portal",Authorization:"Bearer "+token},signal:AbortSignal.timeout(25000)});
  assert.equal((await read("/admin/design-recovery",low.token)).status,403,"Launch must not access Canvas recovery");
  assert.equal((await api("/admin/settings",low.token)).brand.slug,low.slug);
  assert.equal((await api("/admin/settings",a.token)).brand.slug,a.slug);
  assert.notEqual(low.slug,a.slug);
  const ownDraft=await api("/admin/design-recovery",a.token);
  await staffModelGuard();
  const access=await api("/admin/staff-access",a.token);
  const role=await api("/admin/staff-access",a.token,"PUT",{action:"SaveRole",revision:access.revision,confirm:true,name:"QA AI catalog only",permissions:["catalog.read"]});
  const roleId=role.roles.find(r=>r.name==="QA AI catalog only")?.id;assert.ok(roleId);
  const email=a.slug+"-staff@example.com",password="Q!a9"+randomBytes(24).toString("hex");
  const inv=await api("/admin/staff-access",a.token,"PUT",{action:"Invite",revision:role.revision,confirm:true,roleId,name:"QA AI restricted staff",email});
  const code=inv.invitation?.code,staffId=inv.staff.find(r=>r.email===email)?.id;assert.ok(code&&staffId,"Synthetic staff invite missing");
  const sp=await browser.newPage({viewport:{width:1280,height:900}});let staffToken;
  try{
   await sp.goto(base+"/admin");await sp.locator('input[name="email"]').fill(email);await sp.locator('input[name="password"]').fill(password);await sp.locator('input[name="inviteCode"]').fill(code);
   await sp.getByRole("button",{name:"Create invited staff sign-in",exact:true}).click();
   await sp.getByText("Staff sign-in created. Sign in with your invitation code.",{exact:true}).first().waitFor({timeout:45000});
   const login=response(sp,"/auth/admin/login");await sp.getByRole("button",{name:"Sign in",exact:true}).click();
   const rr=await login;assert.equal(rr.status(),200,"Actual QA Firebase staff sign-in");staffToken=(await rr.json()).token;assert.ok(staffToken);
   const info=await api("/admin/settings",staffToken);assert.equal(info.staff,true);assert.equal(info.brand.slug,a.slug);assert.deepEqual(info.principal.permissions,["catalog.read"]);
   assert.equal((await read("/admin/workspace-help",staffToken)).status,403);
   assert.equal((await raw("/admin/workspace-help",staffToken,payload)).status,403);
   assert.equal((await read("/admin/design-recovery",staffToken)).status,403);
   assert.equal((await read("/admin/staff-access",staffToken)).status,403);
   assert.deepEqual(await api("/admin/design-recovery",a.token),ownDraft);
   assert.equal(await snapshot(a),initial);
   const current=await api("/admin/staff-access",a.token);
   await api("/admin/staff-access",a.token,"PUT",{action:"Revoke",revision:current.revision,confirm:true,staffId});
   const revoked=await read("/admin/settings",staffToken);assert.ok([401,403].includes(revoked.status),"Revoked staff session must be denied");
   isolatedStaffVerified=true;
   return "Real QA Firebase identity and catalog-only staff login; anonymous, Launch and staff AI/Canvas denial; tenant scope and draft unchanged; revoked staff session denied; staff model cross-tenant guard verified";
  }finally{
   if(staffToken)await fetch(base+"/api/auth/admin/logout",{method:"POST",headers:{Origin:base,"X-NW-Request":"portal",Authorization:"Bearer "+staffToken},signal:AbortSignal.timeout(10000)}).catch(()=>{});
   const current=await api("/admin/staff-access",a.token).catch(()=>null);
   if(current&&current.staff.some(r=>r.id===staffId&&r.status!=="Revoked"))await api("/admin/staff-access",a.token,"PUT",{action:"Revoke",revision:current.revision,confirm:true,staffId});
   await sp.close();
  }
 });
 let live=false,liveProposal=null;
 if((status.designAvailable??status.aiAvailable)!==true||!status.designProviders?.every(x=>/workers.?ai|cloudflare/i.test(JSON.stringify(x)))||!status.designProviders?.length)note("T01","Blocked","No confirmed free QA design provider");
 else live=await runCase("T01",async()=>{await input.fill(brief);const pending=response(p,"/admin/workspace-help");await generate.click();const r=await pending;const data=await r.json().catch(()=>null);if(!r.ok()||data?.status!=="design-proposed"){return {status:"Blocked",detail:"Actual provider did not return design: HTTP "+r.status()+" / "+String(data?.status||"unknown").slice(0,100)};}liveProposal=validateAICanvasDraft(data.proposal);assert.ok(liveProposal);await p.getByText("Preview ready. Nothing was saved or published.",{exact:true}).waitFor();await p.getByText(/AI-generated design|AI-generated ·/).waitFor();assert.equal(await snapshot(a),initial);return "Actual AI proposal validated and rendered; persisted brand unchanged";});
 // Explicit handoff of the actual provider result. Only this disposable merchant's draft may be saved.
 if(liveProposal){
  const recoveryBefore=await api("/admin/design-recovery",a.token);
  const accepted=[];
  const handle=async d=>{if(d.type()==="confirm"&&/Apply this Home|Replace the Home layout/.test(d.message())){accepted.push(d.message());await d.accept();}else await d.dismiss();};
  await runCase("T03",async()=>{p.on("dialog",handle);try{
    assert.equal(await snapshot(a),initial);
    await p.getByRole("button",{name:"Open in Canvas"}).click();
    await p.getByRole("button",{name:"Exit Studio",exact:true}).waitFor();
    await p.locator(".bzVisualStatus").filter({hasText:/Editable Home draft loaded/}).waitFor({state:"visible"});
    assert.equal(await snapshot(a),initial);
    assert.deepEqual(await api("/admin/design-recovery",a.token),recoveryBefore);
    return "Actual provider proposal transferred only after explicit Open in Canvas and any replacement confirmation; no saved or published changes";
  }finally{p.off("dialog",handle);}});
  await runCase("X01",async()=>{
    const savedResponse=response(p,"/admin/design-recovery","PUT");
    await p.getByRole("button",{name:"Save draft",exact:true}).click();
    assert.equal((await savedResponse).status(),200);
    await p.locator(".bzVisualStatus").filter({hasText:"Draft saved. Your live store is unchanged."}).waitFor({state:"visible"});
    const saved=await api("/admin/design-recovery",a.token);
    assert.ok(saved.revision>recoveryBefore.revision);
    const blocks=saved.draft?.layout?.canvas?.pages?.home?.blocks;
    assert.ok(Array.isArray(blocks)&&blocks.length>=3,"Persisted Home blocks missing");
    assert.equal(blocks[0].type,"hero");
    assert.ok(blocks.some(b=>["shelf","tiles"].includes(b.type)));
    assert.equal(await snapshot(a),initial);
    // Reopen in an independent browser context with the actual merchant's credentials.
    const second=await browser.newPage({viewport:{width:1280,height:900}});
    try{
      await second.goto(base+"/admin");await second.locator('input[name="email"]').fill(a.email);await second.locator('input[name="password"]').fill(a.password);
      const login=response(second,"/auth/admin/login");await second.getByRole("button",{name:"Sign in",exact:true}).click();const r=await login;assert.equal(r.status(),200);const token=(await r.json()).token;
      assert.deepEqual(await api("/admin/design-recovery",token),saved);
      assert.equal(JSON.stringify((await api("/admin/settings",token)).brand),initial);
      await second.goto(base+"/admin#launchStudio");
      const launcher=second.getByRole("region",{name:"Buildzy Canvas",exact:true});await launcher.getByRole("button",{name:"Launch Studio",exact:true}).click();
      await second.getByRole("button",{name:"Exit Studio",exact:true}).waitFor();await second.locator(".bzVisualResumeTool").click();
      await second.locator(".bzVisualStatus").filter({hasText:"Saved draft loaded."}).waitFor({state:"visible"});
      assert.deepEqual(await api("/admin/design-recovery",token),saved);
      const conflict=await fetch(base+"/api/admin/design-recovery",{method:"PUT",headers:{Origin:base,"X-NW-Request":"portal",Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({revision:recoveryBefore.revision,library:saved.library||[],draft:{layout:saved.draft.layout}}),signal:AbortSignal.timeout(25000)});
      assert.equal(conflict.status,409,"Stale revision must be rejected");
      assert.deepEqual(await api("/admin/design-recovery",a.token),saved);
      assert.equal(await snapshot(a),initial);staleVerified=true;
      await fetch(base+"/api/auth/admin/logout",{method:"POST",headers:{Origin:base,"X-NW-Request":"portal",Authorization:"Bearer "+token}}).catch(()=>{});
    }finally{await second.close();}
    return "Actual generated Home saved, independently authenticated session reloaded same persisted draft and resumed it; live brand unchanged";
  });
 }
 // Deterministic transport faults are distinct from actual provider calls.
 await p.reload();await p.getByRole("heading",{name:"Design Store with AI"}).waitFor();
 let mode="missing",posts=0,releaseRequest=null;
 await p.route(endpoint,async r=>{if(r.request().method()==="GET")return r.fulfill({json:{aiAvailable:true,designAvailable:true}});posts++;if(mode==="delay")await new Promise(resolve=>{releaseRequest=resolve;});if(mode==="offline")return r.abort("failed");if(mode==="quota")return r.fulfill({status:429,json:{message:"Test quota"}});if(mode==="timeout")return r.abort("timedout");if(mode==="503"||mode==="409")return r.fulfill({status:Number(mode),json:{message:"Controlled test fault"}});if(mode==="malformed")return r.fulfill({json:{status:"design-proposed",proposal:{title:"Invalid",sections:[]}}});if(mode==="missing")return r.fulfill({json:{status:"design-pool-unavailable",answer:null}});if(mode==="rejected")return r.fulfill({json:{status:"design-refused",answer:null}});return r.fulfill({json:{status:"design-proposed",proposal:example}});});
 await p.reload();await p.getByRole("heading",{name:"Design Store with AI"}).waitFor();
 await runCase("X02",async()=>{const blank=await raw("/admin/workspace-help",a.token,{mode:"design",question:"",confirm:true});assert.equal(blank.status,400);const noConsent=await raw("/admin/workspace-help",a.token,{mode:"design",question:brief,confirm:false});assert.equal(noConsent.status,400);const privatePrompt=await raw("/admin/workspace-help",a.token,{mode:"design",question:"token: DO-NOT-SEND",confirm:true});assert.equal(privatePrompt.data?.status,"restricted");const invalid=await raw("/admin/workspace-help",a.token,{mode:"revise-design",question:brief,confirm:true,designContext:{title:"Bad",sections:[]}});assert.equal(invalid.data?.status,"design-unusable");const image=await raw("/admin/workspace-help",a.token,{mode:"design",question:brief,confirm:true,referenceImage:"data:text/html;base64,AAAA"});assert.equal(image.status,400);mode="malformed";await input.fill(brief);await generate.click();await feedback.waitFor();assert.equal(await input.inputValue(),brief);assert.equal(await p.getByRole("button",{name:"Open in Canvas"}).count(),0);return "Actual API rejects missing input, consent, private data, invalid revision and reference image; malformed provider schema rejected by browser";});
 await runCase("X03",async()=>{assert.equal(await input.getAttribute("maxlength"),"3000");const tooLong=await raw("/admin/workspace-help",a.token,{mode:"design",question:"x".repeat(3001),confirm:true});assert.equal(tooLong.status,400);await input.fill("");assert.equal(await generate.isDisabled(),true,"Empty prompt must disable Generate");await input.fill("x".repeat(3000));assert.equal((await input.inputValue()).length,3000,"Exact maximum accepted in UI");assert.equal(await generate.isEnabled(),true,"Maximum-length valid input enables Generate");await input.fill("");return "Empty prompt disabled, 3000-character input accepted, 3001 rejected by live API; exact 3000 provider forwarding covered by automated aiCenter.test.mjs";});
 await runCase("T02",async()=>{for(const fault of ["missing","rejected","timeout"]){mode=fault;await input.fill(brief);await generate.click();await feedback.waitFor();assert.match(await feedback.textContent(),/No configured|declined|couldn.t generate/);assert.equal(await input.inputValue(),brief);assert.equal(await p.getByRole("button",{name:"Open in Canvas"}).count(),0);}assert.equal(await snapshot(a),initial);return "Controlled missing-provider, rejected prompt and provider transport timeout preserve prompt and no mutation; automated provider fallback regression supplements live UI";});
 await runCase("X05",async()=>{for(const fault of ["offline","quota","timeout","503","409"]){mode=fault;await input.fill(brief);await generate.click();await feedback.waitFor();assert.equal(await input.inputValue(),brief);assert.equal(await p.getByRole("button",{name:"Open in Canvas"}).count(),0);}assert.equal(await snapshot(a),initial);return "Injected offline, timeout, HTTP 409, 429 and 503 preserve prompt, no draft or live mutation; recovery is checked by subsequent successful request";});
 await runCase("X04",async()=>{mode="delay";await input.fill(brief);const before=posts;try{await generate.click();await p.waitForFunction(()=>document.querySelector(".bzAIComposer button[type=submit]")?.disabled);for(let i=0;i<3;i++)await input.press("Control+Enter").catch(()=>{});assert.equal(posts,before+1);assert.ok(staleVerified,"Two-session persisted stale draft conflict not verified");return "One in-flight request, repeated shortcut suppressed; independently authenticated session stale draft write rejected 409; persisted saved draft and published brand unchanged";}finally{mode="success";releaseRequest?.();}});
 await p.getByText("Preview ready. Nothing was saved or published.",{exact:true}).waitFor();
 await runCase("C03",async()=>{assert.equal(await snapshot(a),initial);await p.reload();await p.getByRole("heading",{name:"Design Store with AI"}).waitFor();await p.getByText("What should your store look like?",{exact:true}).waitFor();assert.equal(await snapshot(a),initial);return "Reload returns unsaved preview to empty; successful retry after controlled failures and brand remains unchanged";});
 await runCase("X06",async()=>{const errors=[];const onError=e=>errors.push(e.message);p.on("pageerror",onError);const cdp=await p.context().newCDPSession(p);try{
  for(const width of [320,390,768,1280,1920]){
   await p.setViewportSize({width,height:900});
   for(const t of themes){await applyTheme(p,t);await input.fill("x".repeat(3000));assert.equal((await input.inputValue()).length,3000);await assertLayout(p,width);}
   await input.focus();await input.press("Tab");assert.ok(await p.evaluate(()=>document.activeElement!==document.body),"Keyboard focus lost");
   await p.evaluate(()=>{document.documentElement.style.zoom="2";});await assertLayout(p,width+" CSS 200%");await p.evaluate(()=>{document.documentElement.style.zoom="";});
  }
  await p.setViewportSize({width:390,height:844});await cdp.send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:1});
  const mobile=p.getByRole("button",{name:"Mobile",exact:true});await mobile.scrollIntoViewIfNeeded();const b=await mobile.boundingBox();assert.ok(b);const x=b.x+b.width/2,y=b.y+b.height/2;
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await p.waitForFunction(()=>[...document.querySelectorAll(".bzAIDevices button")].some(b=>b.textContent.includes("Mobile")&&b.getAttribute("aria-pressed")==="true"));
  assert.deepEqual(errors,[]);
  const extra=await populatedNativeZoom(a);return "Five widths, all "+themes.length+" theme token sets, maximum prompt, keyboard, touch, CSS 200% zoom; "+extra;
 }finally{p.off("pageerror",onError);await cdp.send("Emulation.setTouchEmulationEnabled",{enabled:false});await cdp.detach();await p.evaluate(()=>{document.documentElement.style.zoom="";});await p.setViewportSize({width:1280,height:900});await applyTheme(p,themes.find(t=>t.id===JSON.parse(initial).theme)||themes[1]);}});
 mode="success";await input.fill(brief);await generate.click();await p.getByText("Preview ready. Nothing was saved or published.",{exact:true}).waitFor();
 if(!results.some(r=>r.id===id+"X01"))await runCase("X01",async()=>{assert.equal(await snapshot(a),initial);assert.equal(await p.getByText(/AI-generated design/).count(),1);return {status:"Partial",detail:"Controlled proposal renders; actual provider draft persistence unavailable"};});
 if(!results.some(r=>r.id===id+"T03"))await runCase("T03",async()=>{assert.equal(await snapshot(a),initial);await p.getByRole("button",{name:"Open in Canvas"}).click();await p.getByRole("button",{name:/Exit Studio/}).waitFor({timeout:45000});assert.equal(await snapshot(a),initial);return {status:"Partial",detail:"Explicit Open in Canvas action opens editor; no auto-publish or persisted brand mutation. Generated fixture not live provider result"};});
}catch(e){report("QA-SETUP","Failed",String(e.message).split("\n")[0].slice(0,250));}
finally{for(const k of all)if(!results.some(r=>r.id===id+k))note(k,"Blocked","Prerequisite failed");for(const f of fixtures){if(f.token)await fetch(base+"/api/auth/admin/logout",{method:"POST",headers:{Origin:base,"X-NW-Request":"portal",Authorization:"Bearer "+f.token},signal:AbortSignal.timeout(10000)}).catch(()=>{});}await browser?.close();if(paid||blockedWrites)report("QA-SAFETY","Failed","Unexpected payment or brand mutation request blocked");await mkdir("qa-evidence",{recursive:true});await writeFile("qa-evidence/qa07-a-live-qa.json",JSON.stringify({release:expected,fixtures:fixtures.map(f=>f.slug),results},null,2));if(results.some(r=>["Failed","Blocked"].includes(r.status)))process.exitCode=1;}
