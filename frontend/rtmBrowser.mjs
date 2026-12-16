import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {optimizeDesignImage} from "./src/designImage.js";window.optimize=optimizeDesignImage;import StoreAccountMenu from "./src/StoreAccountMenu.jsx";import {themes} from "./src/themes";window.names=themes.map(t=>t.id);import Store from "./src/Store.jsx";import "./src/style.css";import {direction,translator,visibleLanguages} from "./src/storeLocale";window.langTest=()=>[direction("ur"),direction("en"),translator("en",visibleLanguages())("missing","Original")];createRoot(document.getElementById("root")).render(location.hash==="#signed"?<StoreAccountMenu account={{email:"buyer@example.com"}} onMode={()=>{}} onSignOut={()=>{}} t={x=>x}/>:<Store slug="qa02-alpha" productId={location.hash==="#item"?1:null}/>);`;const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});

const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;

import {adminModules,adminTabLabels} from "../checkout-service/packageNavigation.mjs";
let failures=0;
const x=await setup({plan:"Apex"}),a=(await x.login("a")).data.token;
const initial=(await x.api("/admin/settings","GET",undefined,a)).data;

 const admin=(path,body,m="PUT")=>x.api("/admin/"+path,m,body,a);
 for(let i=0;i<15;i++){const r=await admin("products",{name:"Tea "+i,stock:i===2?0:10,sku:"S"+i,category:i%2?"Green":"Black",price:500,weightKg:1,shippingCharge:0,promoKind:"None",promoValue:0,published:i!==14,imageUrl:"",details:"<!--buildzy-rich-v1--><p><b>Fresh</b></p><script>window.itemUnsafe=true</script>",disclosures:"Return policy"},"POST");assert.equal(r.code,200)}
 const s=(await x.api("/admin/settings","GET",undefined,a)).data;
 const design={journey:{guest:{entry:"checkout",mode:"one",confirmation:{heading:"Thank you"}}},productLayout:"grid",catalogLazyLoading:"on",catalogInitialCount:"n5",stockFilter:"on",priceFilter:"on",cardTemplate:"compact",searchPosition:"catalog",featuredLayout:"horizontal"};
 const advancedStore={banners:{mobile:["https://exec-qa02.example/c.gif"]},header:{layout:"two-row",sticky:true,mega:true},categories:{enabled:true,items:[{category:"Green",title:"Green category"},{category:"Empty",title:"No items"}]},collections:[{title:"Tea set",ids:[1,2],enabled:true}],wishlist:{enabled:true,page:true},discovery:{quick:true,recent:true,together:true,recentLimit:4,togetherRules:[{productId:1,ids:[2]}]},typography:{body:"serif",size:18},notFound:{title:"Custom missing"},animations:{rules:[{target:"hero",effect:"fade",duration:400}]},footer:{enabled:true,heading:"Company",links:[{label:"Help",url:"https://example.com/help"}],background:"#224466"}};
 const homepage={customerAuth:{enabled:true,allowGuest:true,signin:{title:"Welcome to Tea"}},templatePhoto:{story:"https://exec-qa02.example/a.gif"},slideSeconds:2,menu:JSON.stringify({enabled:true,placement:"top",style:"pills",appearance:{mode:"gradient",start:"#445566",end:"#775566"},items:[{kind:"catalog",value:"",label:"Browse"},{kind:"group",value:"",label:"Choices",children:[{kind:"category",value:"Green",label:"Green tea"}]}]}),...s.brand.homepage,layout:JSON.stringify(design),heroTitle:"Harvest",storyTitle:"About Tea",storyText:"<!--buildzy-rich-v1--><p><strong>Fresh leaves</strong></p><script>window.storyUnsafe=true</script>",catalogTitle:"Selections",featuredIds:"1,2",featuredVisible:"on",collectionsVisible:"on",advancedStore};
 const result=await admin("brand",{...s.brand,banner:"https://exec-qa02.example/a.gif",bannerSlides:["https://exec-qa02.example/b.gif"],version:s.version,homepage,languages:{default:"en",packs:{ur:{},en:{}}},socialLinks:[{label:"Facebook",url:"https://example.com/social"}]});assert.ok([200,204].includes(result.code));
 const tabs=["item","signed","guest","long","story"];
async function run(tab){
const p=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true});p.setDefaultTimeout(5000);
const errors=[],calls=[];p.on("pageerror",e=>errors.push(e.message.slice(0,70)));
await p.addInitScript(s=>{window.initial=s;window.NATUR_WALA_FIREBASE_API_KEY="isolated-placeholder"},initial);
 await p.route("**/*",async route=>{
 const r=route.request(),u=new URL(r.url()),path=u.pathname;
 if(u.origin!=="https://exec-qa02.example")return route.abort();
 if(path.endsWith(".gif"))return route.fulfill({contentType:"image/gif",body:Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==","base64")});if(path==="/bundle.js")return route.fulfill({contentType:"application/javascript",body:js});
 if(path==="/bundle.css")return route.fulfill({contentType:"text/css",body:css});
 if(path.startsWith("/api/")){

 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);
 if(tab==="long"&&out.data?.brand)out.data.brand.theme=new URL(p.url()).searchParams.get("theme")||out.data.brand.theme;if(out.code>=400)calls.push(path+"="+out.code);return route.fulfill({status:out.code,json:out.data??{}});

 }
 if(path.startsWith("/store/"))return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 return route.fulfill({status:404,body:""});
 });
 try{

 await p.emulateMedia({reducedMotion:tab==="animation"?"no-preference":"reduce"});await p.goto("https://exec-qa02.example/store/qa02-alpha"+(tab==="item"?"#item":tab==="signed"?"#signed":""));await p.waitForTimeout(1100);


 const q=s=>p.locator(s).first(),body=()=>q("body").innerText();

 if(tab==="item"){assert.match(await body(),/Frequently bought together/);const cards=p.locator(".bzTogetherGrid article");assert.equal(await cards.count(),2);assert.ok((await cards.nth(1).innerText()).includes("Tea 1"))}
 if(tab==="signed"){await p.getByRole("button",{name:"My Account"}).first().tap();await p.getByText("My Orders",{exact:true}).waitFor()}
 if(tab==="guest"){await p.getByRole("button",{name:"Sign In",exact:true}).first().tap();await p.getByText("Welcome to Tea",{exact:true}).first().waitFor()}
 if(tab==="story"){await q('[data-section=story] img').scrollIntoViewIfNeeded();await p.waitForTimeout(320);assert.ok(await q('[data-section=story] img').evaluate(e=>e.naturalWidth>0))}
 if(tab==="long"){const themes=await p.evaluate(()=>window.names);for(const [i,theme] of themes.entries()){
 const width=[320,390,768,1280,1920][i%5];await p.setViewportSize({width,height:930});
 await p.goto("https://exec-qa02.example/store/qa02-alpha?theme="+theme+"#item");await p.reload();const add=p.getByRole("button",{name:"Add to bag",exact:true}).first();await add.waitFor();await add.focus();await p.keyboard.press("Shift+Tab");assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),theme+" "+width);await add.tap({trial:true})}
 const session=await p.context().newCDPSession(p);await session.send("Emulation.setPageScaleFactor",{pageScaleFactor:2});assert.equal(await p.evaluate(()=>window.visualViewport.scale),2);console.log("OK THEMES",themes.length)}
 assert.equal(errors.length,0);console.log("OK PORTAL",tab);
 }catch(e){console.log("FAIL",tab,e.message.slice(0,150).replaceAll("\n"," "),(await p.locator("body").innerText()).slice(0,450).replaceAll("\n"," "),errors.slice(0,2),calls.slice(0,4));failures++}finally{await p.close()}
}
for(let i=0;i<tabs.length;i+=3)await Promise.all(tabs.slice(i,i+3).map(run));
await browser.close();process.exitCode=failures?1:0;