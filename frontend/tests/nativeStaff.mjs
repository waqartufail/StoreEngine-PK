import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {themes} from "../src/themes.js";
import {staff} from "../../cloudflare/qaStaffFixture.mjs";import assert from "node:assert/strict";import {build} from "esbuild";import {chromium} from "playwright-core";
const b=await build({stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import Staff from "./src/StaffWorkspace";import Store,{Directory} from "./src/Store";import "./src/style.css";import "./src/adminTables.css";const m=location.pathname.split("/");createRoot(document.getElementById("root")).render(m[1]==="admin"?<Staff session={window.user} logout={()=>{}}/>:m[1]==="store"?<Store slug={m[2]} productId={m[4]}/>:<Directory/>);`,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"qa.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({args:["--no-sandbox"]}),origin="https://fixture.example",root="/store/qa02-alpha";let failures=0;


for(const [id,v] of [["STF-R007-X06","marketing"],["STF-R008-X06","support"],["STF-R009-X06","pos"],["STF-R010-X06","security"]]){
try{for(const empty of [true,false]){

const root = await mkdtemp(join(tmpdir(), "buildzy-qa07b-zoom-")),
            ext = join(root, "ext");
        let ctx;
        
        
            await mkdir(ext);
            await writeFile(join(ext, "manifest.json"), JSON.stringify({
                manifest_version: 3,
                name: "Buildzy Canvas local QA zoom",
                version: "1.0.0",
                permissions: ["tabs"],
                background: {
                    service_worker: "worker.js"
                }
            }));
            await writeFile(join(ext, "worker.js"), "chrome.runtime.onInstalled.addListener(()=>{});");
            ctx = await chromium.launchPersistentContext(join(root, "profile"), {
                channel: "chromium",
                headless: true,
                args: ["--no-sandbox", "--disable-extensions-except=" + ext, "--load-extension=" + ext],
                hasTouch:true,viewport: {
                    width: 1280,
                    height: 900
                }
            });
            const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent("serviceworker", {
                    timeout: 9000
                }),
                p = ctx.pages()[0] || await ctx.newPage();
p.setDefaultTimeout(5200);let bad=0,hits=0,requests=[],errors=[];
try{
const {x,admin,view,read,member,ok,staffId,p:product}=await staff(empty);if(!empty&&v==="marketing"){const popup={enabled:true,title:"Sale",message:"Limited offer",image:"",button:"Shop now",coupon:"SAVE10",pages:["home","product"],frequency:"session",designId:17,designMood:"Luxury",designMode:"auto"};
const order=(productId,expectedTotal,extra={})=>({customerName:"Buyer",phone:"03001234567",city:"Lahore",address:"Test address",paymentMethod:"Cash on Delivery",expectedTotal,requestId:crypto.randomUUID(),items:[{productId,quantity:1}],...extra});
const coupon={code:'SAVE10',enabled:true,kind:'Percent',value:10,minimum:1000,expires:'',scope:'product',targetProduct:1,usageLimit:1};

await admin("marketing",{version:(await admin("settings")).version,coupons:[{...coupon,targetProduct:product.id}],popup},"PUT");}
const ticket=crypto.randomUUID();if(!empty&&v==="support"){const policy=(await admin("support")).policy;await admin("support",{...policy,enabled:true},"PUT");await ok(x.api("/stores/qa02-alpha/support","POST",{operation:"create",id:ticket,messageId:crypto.randomUUID(),key:"a".repeat(64),name:"Buyer",email:"buyer@example.com",category:"Delivery",text:"Help please",subject:"Delivery "+"Long ".repeat(20)}));await admin("support",{operation:"assign",id:ticket,revision:1,assignee:staffId})}
if(v==="pos"&&!empty){const cfg=(await admin("pos")).settings,registerId=crypto.randomUUID();await admin("pos",{...cfg,enabled:true,taxRate:0,maxDiscount:10,registers:[{id:registerId,name:"Shop",warehouseId:"main",enabled:true}],confirm:true},"PUT");await ok(x.api("/admin/pos","POST",{operation:"open",requestId:crypto.randomUUID(),registerId,opening:1000},member))}
await p.addInitScript(user=>{user.brand.name="QA "+"Merchant ".repeat(8);window.user=user},await ok(x.api("/admin/settings","GET",undefined,member)));
await p.route("**/*",async route=>{const r=route.request(),u=new URL(r.url()),path=u.pathname;if(u.origin!==origin)return route.abort();
 if(path==="/qa.js"||path==="/qa.css")return route.fulfill({contentType:path.endsWith("js")?"application/javascript":"text/css",body:b.outputFiles.find(z=>z.path.endsWith(path)).text});
 if(path.startsWith("/api/")){if(bad&&r.method()==="GET"){hits++;await new Promise(res=>setTimeout(res,380));return bad===2?route.abort("timedout"):bad===1?route.abort("internetdisconnected"):route.fulfill({status:bad,json:{message:"Temporary request error"}})}
 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,path.startsWith("/api/admin/")?member:undefined);requests.push(path+" "+out.code);return route.fulfill({status:out.code,json:out.data??{}})}
 return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"><div id="root"></div><script src="/qa.js"></script>'})});


await p.goto(origin+"/admin");
const title={marketing:"Marketing",reports:"Reports",finance:"Financial summary",support:"Customer support",security:"My security",pos:"Point of Sale"}[v];const btn=p.locator("nav").getByRole("button",{name:title,exact:true});await btn.click();await p.waitForTimeout(380);

p.on("pageerror",e=>errors.push(e.message));await btn.tap();await btn.focus();await p.keyboard.press("Enter");assert.equal(await btn.getAttribute("aria-pressed"),"true");
const setZoom = async value => sw.evaluate(async ({
                origin,
                value
            }) => {
                const tabs = await chrome.tabs.query({});
                const tab = tabs.find(t => t.url?.startsWith(origin));
                if (!tab) throw Error("QA tab unavailable");
                await chrome.tabs.setZoom(tab.id, value);
                return chrome.tabs.getZoom(tab.id);
            }, {
                origin,
                value
            });
            const dpr=await p.evaluate(()=>devicePixelRatio);for(const z of [1,2]){assert.equal(await setZoom(z),z);await p.waitForFunction(v=>Math.abs(devicePixelRatio-v)<0.05,dpr*z);for(const width of [320,390,768,1280,1920]){await p.setViewportSize({width:width*z,height:900*z});assert.equal(await p.evaluate(()=>innerWidth),width);await btn.tap();await p.keyboard.press("Tab");const issue=await p.evaluate(themes=>{for(const zoom of [1])for(const t of themes){const root=document.documentElement;root.style.zoom=zoom;root.dataset.storeTheme=t.id;for(const [k,v] of Object.entries(t.vars))root.style.setProperty("--"+k,v);const excess=root.scrollWidth-root.clientWidth;if(excess>2)return [zoom,t.id,excess,root.scrollWidth,root.clientWidth]}document.documentElement.style.zoom=1;return null},themes);assert.ok(!issue,"width "+width+" overflow "+JSON.stringify(issue))}
}assert.deepEqual(errors,[]);assert.ok(requests.some(x=>x.endsWith(' 200')));console.log("VIEWPORT",v,empty,themes.length)
}finally{await ctx.close();await rm(root,{recursive:true,force:true})}}
console.log("WB "+JSON.stringify({id,status:"Passed",detail:"Staff screen baseline and seeded workspace, long merchant name, 320/390/768/1280/1920, effective CSS pixels at native 100/200%, "+themes.length+" theme sets, touch and keyboard navigation."}))
}catch(e){console.log("WB "+JSON.stringify({id,status:"Partial",detail:e.message.slice(0,147)}));process.exitCode=1}}
await browser.close()