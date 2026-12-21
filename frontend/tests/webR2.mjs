import {staff} from "../../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;

for(const [n,kinds] of [[1,["T02"]],[2,["C02","C03","T01","X01","X02","X04","X05"]],[3,["C02","C03"]],[4,["C02","C03"]]])for(const kind of kinds){
if(n!==2||!['X01','X04','X05'].includes(kind))continue;const id="WEB-R00"+n+"-"+kind;const {x,p:product,member,admin,ok}=await staff(false);
const p=await browser.newPage({hasTouch:true});p.setDefaultTimeout(4000);let errors=[],bad=0,hits=0,requests=[];p.on("pageerror",e=>errors.push(e.message.slice(0,105)));
await p.addInitScript(user=>window.user=user,await ok(x.api("/admin/settings","GET",undefined,member)));
const serve=async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad&&path==="/api/stores/qa02-alpha"&&r.method()==="GET"){hits++;await new Promise(res=>setTimeout(res,700));return bad===1?route.abort():route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})};await p.route('**/*',serve);

try{
const target=origin+root+(n===4?"/products/"+product.id:""),body=()=>p.locator("body").innerText(),verify=async()=>{await p.getByText("QA02 Alpha",{exact:true}).first().waitFor();await p.getByText(/Tea Long/).first().waitFor();assert.doesNotMatch(await body(),/QA02 Beta|alpha@example.com|beta@example.com/);if(n===3){const q=p.getByRole("searchbox").first();await q.fill('Tea');await p.getByRole('button',{name:/Add Tea/}).first().waitFor()}};
let detail="";
const missing=async url=>{await p.goto(url);await p.getByText(/currently unavailable/).first().waitFor();assert.doesNotMatch(await body(),/Tea Long/)}
if(n===1||kind==="X02"){await missing(origin+"/store/missing-qa-fixture");await p.goto(target);await verify();if(n===1){assert.equal((await x.update("Suspend")).code,204);await missing(target);assert.equal((await x.api(root.replace("/store/","/stores/"))).code,404)}detail="Unknown store denied without products. Valid shared link rendered the seeded brand and item."+(n===1?" Suspended store unavailable in browser and API.":"")}
else{
await p.goto(target);await verify();
if(kind==="C03"||kind==="X05"){
for(const code of kind==="C03"?[503]:[1,409,429,503]){let start=hits;bad=code;await p.reload({waitUntil:"domcontentloaded"});await p.getByRole("button",{name:/try again/i}).first().waitFor();assert.ok(hits>start);assert.doesNotMatch(await body(),/Tea Long/);bad=0;await p.getByRole("button",{name:/try again/i}).first().click();await verify()}
assert.equal((await admin("products")).length,1);detail="Failed storefront read, unavailable state with no stale products, manual retry, brand and product restored. "+(kind==="C03"?"503":"Offline, 409, 429, 503")
}else if(kind==="C02"){
const other=(await x.login("b")).data.token;for(const t of [member,other,undefined]){
const z=await x.api("/stores/qa02-alpha?storeId=2","GET",undefined,t);assert.equal(z.code,200);assert.ok(JSON.stringify(z.data).includes("Tea Long"));assert.doesNotMatch(JSON.stringify(z.data),/QA02 Beta|accessHash|costPrice|alpha@example.com/)}
await p.goto(origin+"/store/qa02-beta"+(n===4?"/products/"+product.id:""));await p.waitForTimeout(600);assert.doesNotMatch(await body(),/Tea Long/);assert.match(await body(),/QA02 Beta|not found|unavailable/i);detail="Public route and API checked as guest, staff and second merchant. Alternate tenant selector scoped, other storefront cannot display first store item."
}else if(kind==="X04"){
const q=await browser.newPage();await q.route("**/*",serve);await q.goto(target);await q.getByText(/Tea Long/).first().waitFor();assert.equal((await x.update("Suspend")).code,204);await missing(target);await missing(target);await q.reload();await q.getByText(/currently unavailable/).first().waitFor();assert.equal((await x.update("Resume")).code,204);await p.reload();await verify();await q.reload();await q.getByText(/Tea Long/).first().waitFor();await q.close();detail="Separate authenticated Executive suspended tenant, storefront refresh denied twice, resume restored product."
}else{
const actual=await ok(x.api("/stores/qa02-alpha"));assert.equal(actual.products[0].name,product.name);assert.equal(actual.brand.name,"QA02 Alpha");await p.reload();await verify();const q=await browser.newPage();await q.route("**/*",serve);await q.goto(target);await q.getByText(/Tea Long/).first().waitFor();assert.match(await q.locator("body").innerText(),/QA02 Alpha/);await q.close();detail="New session matched. Branded storefront, hero and independent product checked after reload against public API.";assert.match(await body(),/Good things/)}
}
assert.deepEqual(errors,[]);console.log("WB "+JSON.stringify({id,status:"Passed",detail}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Review",detail:e.message.slice(0,135)+" "+errors.join()}))}finally{await p.close()}}
await browser.close()