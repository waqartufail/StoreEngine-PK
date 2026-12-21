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
const base = "https://fixture.example",
    expected = "0367463c588bc7df55e6289a5548f35308232d0f";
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
    console.log("WB " + JSON.stringify(results.at(-1)));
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
import {setup} from "../../cloudflare/qa1113Fixture.mjs";import {build} from "esbuild";
const bundle=await build({entryPoints:["src/main.jsx"],bundle:true,write:false,outfile:"app.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl",".woff2":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});

const x=await setup({plan:"Apex",marketplaceExecutionHistory:[{id:"isolated-failure",channel:"amazon",type:"Order synchronization",operationId:"synthetic-order",at:"2026-11-10T00:00:00.000Z",status:"Review",error:"Provider response or identity requires review",verified:false,reference:"demo-ref"}]});async function request(path,t,m="GET",b){let r=await x.api(path,m,b,t);return Response.json(r.data??{},{status:r.code})}
async function api(...args){let r=await request(...args);assert.ok(r.ok,args[0]+" HTTP "+r.status);return r.json()}
async function fixture(letter){
const token=(await x.login("a")).data.token,p=await browser.newPage({viewport:{width:1280,height:900}});p.setDefaultTimeout(11000);
const f={p,token,slug:x.a.slug};fixtures.push(f);
await p.addInitScript(()=>{window.NW_LOCAL={checkoutOrigin:location.origin,request:async(path,method="GET",body)=>{const r=await fetch("/api"+path,{method,body:body?JSON.stringify(body):undefined});const data=await r.json();if(!r.ok)throw Object.assign(Error(data?.message||"Unavailable"),{status:r.status});return data}}});
await p.route("**/*",async route=>{
const r=route.request(),u=new URL(r.url());if(u.origin!==base)return route.abort();
if(u.pathname.startsWith('/api/')){let path=u.pathname.slice(4)+u.search;if(path.includes('subscription-payments')&&r.method()!=="GET"){paid++;return route.abort()}
let v=await x.api(path,r.method(),r.postData()?r.postDataJSON():undefined,token);return route.fulfill({status:v.code,json:v.data??{}})}
if(u.pathname==="/app.js"||u.pathname==="/app.css")return route.fulfill({contentType:u.pathname.endsWith("js")?"text/javascript":"text/css",body:bundle.outputFiles.find(f=>f.path.endsWith(u.pathname)).text});

return route.fulfill({contentType:"text/html",body:'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><link rel="stylesheet" href="/app.css"><script src="/app.js"></script>'})});
p.on("pageerror",e=>console.log("UI error",e.message.slice(0,95)));return f}


browser=await chromium.launch();const a=await fixture("A"),b=await fixture("B"),c=(await x.login("b")).data.token;
const url=base+"/admin.html#/admin#commerceChannels",btn=p=>p.getByRole("button",{name:"Download product feed",exact:true});
const open=async p=>{await p.goto(url);await btn(p).waitFor();await p.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(t=>t.innerText==='Download product feed'&&!t.disabled))};
const download=async p=>{const pending=p.waitForEvent('download');await btn(p).click();const d=await pending;const chunks=[];for await(const part of await d.createReadStream())chunks.push(part);return Buffer.concat(chunks).toString().trim().split('\n').slice(1)};

const p=a.p,token=a.token,root="/admin/marketplace-oauth",view=async(t=token)=>(await api(root,t)).providers.find(r=>r.channel==="ebay");
try{
await open(p);await p.getByRole('button',{name:'Operations & recovery',exact:true}).click();const path="/admin/marketplace-operations-review";const before=await api(path,token);assert.equal(before.executionHistory.length,1);const row=before.executionHistory[0];assert.equal(row.status,"Review");assert.equal(row.verified,false);
await p.getByText(row.error,{exact:true}).first().waitFor();await p.getByRole("button",{name:"Refresh operations",exact:true}).click();await p.getByText(row.error,{exact:true}).first().waitFor();assert.deepEqual((await api(path,b.token)).executionHistory,before.executionHistory);assert.equal((await api(path,c)).executionHistory.length,0);
report("ADM-R009-T04","Passed","Persisted synthetic Amazon sync failure. Browser rendered saved error, operations refresh, second session matched persisted record and tenant B had no history.")
}catch(e){report("ADM-R009-T04","Review",e.message.slice(0,165));process.exitCode=1}
try{
Object.assign(x.env,{OAUTH_EBAY_CLIENT_ID:"isolated-merchant",OAUTH_EBAY_CLIENT_SECRET:crypto.randomUUID(),OAUTH_EBAY_CALLBACK:base+"/return",OAUTH_EBAY_AUTHORIZE_URL:"https://auth.sandbox.ebay.com/oauth2/authorize",OAUTH_EBAY_RUNAME:"merchant-sandbox",OAUTH_EBAY_SCOPES:"https://api.ebay.com/oauth/api_scope/sell.fulfillment"});
let exchanges=[],revokes=0;
globalThis.fetch=async (url,o)=>{const u=new URL(url);if(u.hostname==="api.sandbox.ebay.com"&&o.method==="POST"){
if(u.pathname==="/identity/v1/oauth2/token"){exchanges.push(o.body.get("grant_type"));return Response.json({access_token:"test-access",refresh_token:"test-refresh",expires_in:7200})}
if(u.pathname.endsWith("/token/revoke")){revokes++;return new Response(null,{status:200})}}
throw Error("External network disabled")};
const post=async(action,extra={})=>{const z=await x.api(root,"POST",{channel:"ebay",confirm:true,action,...extra},token);assert.equal(z.code,200,action+" "+z.code+" "+z.data.message);return z.data};
assert.ok(!(await view()).connected);const auth=await post('start');assert.equal(new URL(auth.url).hostname,"auth.sandbox.ebay.com");await post("complete",{callback:auth.callback+"?state="+auth.state+"&code=example-code"});assert.deepEqual(exchanges,["authorization_code","refresh_token"]);const linked=await view(b.token);assert.ok(linked.connected&&linked.revision);
await p.reload();const oauth=p.locator("details").filter({has:p.getByText("Marketplace OAuth authorization",{exact:true})}).first();await oauth.locator("summary").click();await p.waitForFunction(()=>Array.from(document.querySelectorAll("option")).some(e=>e.value==="ebay"&&e.innerText.includes("· Configured")));
await post("disconnect",{revision:linked.revision});assert.ok(revokes>0);const after=await view(b.token);assert.equal(after.connected,false);assert.equal(after.revocation.status,"Provider tokens revoked");assert.equal((await view(c)).connected,false);
report("ADM-R009-T03","Passed","Isolated synthetic eBay consent, token exchange and revocation simulator. UI connection, new session, persisted disconnect and tenant isolation verified. Real seller not tested.")
}catch(e){report("ADM-R009-T03","Review",e.stack.slice(0,310));process.exitCode=1}await browser.close()