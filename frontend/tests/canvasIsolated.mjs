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
import {setup} from "../../cloudflare/canvasFixture.mjs";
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
p.setDefaultTimeout(6500);p.on("pageerror",e=>console.log("Page exception",e.message.slice(0,85)));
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
 const slug="qa07b-ci-"+run+"-"+letter,x=await setup({plan:"Scale",slug});bySlug.set(slug,x);
 const p=await browser.newPage({viewport:{width:1280,height:900}});const token=await sign(x,p);const f={slug,x,p,token};fixtures.push(f);await p.goto(base+"/admin#dashboard");return f}
async function loginAgain(f){const p=await browser.newPage();const token=await sign(f.x,p);await p.goto(base+"/admin#dashboard");return {...f,p,token}}
async function activate(f,plan){assert.equal((await settings(f)).brand.slug,f.slug)}
import {themes} from "../src/themes.js";
import {staffRouteAllowed,changeStaffAccess,acceptStaffLogin,staffPrincipal} from "../../checkout-service/staffAccess.mjs";
import {validateAICanvasDraft} from "../../checkout-service/aiCanvasDraft.mjs";
const id="ADM-R003-";
const all=["C01","C02","C03","T01","T02","T03","X01","X02","X03","X04","X05","X06"];
const brief="Design a simple synthetic tea shop with a welcome hero, new arrivals product shelf and short tea story. Use natural colors.";
const example={title:"QA tea preview",palette:"natural",sections:[{type:"hero",label:"QA tea welcome"},{type:"shelf",label:"New arrivals",source:"new",desktop:4,mobile:2,limit:4},{type:"text",label:"Tea story",text:"Synthetic testing content."}]};
const endpoint="**/api/admin/workspace-help";
function note(k,status,detail){report(id+k,status,"Isolated Worker, synthetic AI binding. "+detail);}
async function runCase(k,fn){try{const d=await fn();note(k,d?.status||"Passed",d?.detail||d);return true;}catch(e){note(k,"Failed",String(e.message).split("\n").slice(0,4).join(" | ").slice(0,1000));return false;}}
async function raw(path,token,body){const r=await fetch(base+"/api"+path,{method:"POST",headers:{Origin:base,"X-NW-Request":"portal",...(token?{Authorization:"Bearer "+token}:{}),"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(25000)});return {status:r.status,data:await r.json().catch(()=>null)};}
async function open(f){await f.p.locator(".merchantShell").waitFor({state:"attached"});await f.p.waitForTimeout(350);await f.p.evaluate(()=>location.hash="launchStudioAI");await f.p.getByRole("heading",{name:"Design Store with AI"}).waitFor({timeout:11000});}
const snapshot=async f=>{const s=await api("/admin/settings",f.token);return JSON.stringify(s.brand);};
let blockedWrites=0,staleVerified=false,isolatedStaffVerified=false;

const settings=f=>api('/admin/settings',f.token);browser=await chromium.launch();try{
let posts=0,lag=false;const a=await fixture("scale");await activate(a,"Scale");const p=a.p;
 await p.route("**/api/admin/brand",r=>{if(r.request().method()!=="GET"){blockedWrites++;return r.abort();}return r.fallback();});
 Object.assign(a.x.env,{WORKSPACE_HELP_AI_ENABLED:'true',WORKSPACE_HELP_AI_MODEL:'@cf/test/model',AI:{async run(model,{messages}){posts++;if(lag)await new Promise(r=>setTimeout(r,1700));assert.ok(messages.at(-1).content);return {response:JSON.stringify(example)}}}});await open(a);const initial=await snapshot(a);
 const input=p.locator(".bzAIComposer textarea"),generate=p.locator(".bzAIComposer button[type=submit]");
 const feedback=p.locator(".bzAIFeedback[role=status]");
 const status=await api("/admin/workspace-help",a.token);
 console.log("QA07_AI_PROVIDER "+JSON.stringify({available:(status.designAvailable??status.aiAvailable)===true,providerCount:status.designProviders?.length??null,referenceImageAvailable:status.referenceImageAvailable===true}));
let liveProposal;await runCase("T01",async()=>{await input.fill(brief);const pending=response(p,"/admin/workspace-help");await generate.click();const r=await pending;const data=await r.json().catch(()=>null);if(!r.ok()||data?.status!=="design-proposed"){return {status:"Blocked",detail:"Simulated provider did not return design: HTTP "+r.status()+" / "+String(data?.status||"unknown").slice(0,100)};}liveProposal=validateAICanvasDraft(data.proposal);assert.ok(liveProposal);await p.getByText("Preview ready. Nothing was saved or published.",{exact:true}).waitFor();await p.getByText(/AI-generated design|AI-generated ·/).waitFor();assert.equal(await snapshot(a),initial);return "Simulated AI proposal validated and rendered; persisted brand unchanged";});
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
    return "Simulated provider proposal transferred only after explicit Open in Canvas and any replacement confirmation; no saved or published changes";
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
      const token=await sign(a.x,second);assert.notEqual(token,a.token);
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
    return "Fixture-generated Home saved, independently authenticated session reloaded same persisted draft and resumed it; live brand unchanged";
  });
 }
 
const repeat=await loginAgain(a);await open(repeat);lag=true;await runCase("X04",async()=>{const p=repeat.p,input=p.locator(".bzAIComposer textarea"),generate=p.locator(".bzAIComposer button[type=submit]");await input.fill(brief);const before=posts;const pending=response(p,"/admin/workspace-help");await generate.click();await p.waitForFunction(()=>document.querySelector(".bzAIComposer button[type=submit]")?.disabled);for(let i=0;i<3;i++)await input.press("Control+Enter");assert.equal((await pending).status(),200);await p.waitForTimeout(300);assert.equal(posts,before+1);assert.ok(staleVerified,"Two-session persisted stale draft conflict not verified");return "One in-flight request, duplicate shortcut suppressed; independent session stale draft write rejected 409, published brand unchanged"});
}finally{await browser.close();if(results.length!==4||results.some(r=>r.status!=="Passed")||blockedWrites)process.exitCode=1}