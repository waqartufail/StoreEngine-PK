import {setup} from "../cloudflare/delegated.mjs";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const entry=`import React from "react";import {createRoot} from "react-dom/client";import {optimizeDesignImage} from "./src/designImage.js";window.optimize=optimizeDesignImage;import Store from "./src/Store.jsx";import "./src/style.css";import {direction,translator,visibleLanguages} from "./src/storeLocale";window.langTest=()=>[direction("ur"),direction("en"),translator("en",visibleLanguages())("missing","Original")];createRoot(document.getElementById("root")).render(<Store slug="qa02-alpha" productId={location.hash==="#item"?1:null}/>);`;const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"owner-test.js",loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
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
 const homepage={slideSeconds:2,menu:JSON.stringify({enabled:true,placement:"top",style:"pills",appearance:{mode:"gradient",start:"#445566",end:"#775566"},items:[{kind:"catalog",value:"",label:"Browse"},{kind:"group",value:"",label:"Choices",children:[{kind:"category",value:"Green",label:"Green tea"}]}]}),...s.brand.homepage,layout:JSON.stringify(design),heroTitle:"Harvest",storyTitle:"About Tea",storyText:"<!--buildzy-rich-v1--><p><strong>Fresh leaves</strong></p><script>window.storyUnsafe=true</script>",catalogTitle:"Selections",featuredIds:"1,2",featuredVisible:"on",collectionsVisible:"on",advancedStore};
 const result=await admin("brand",{...s.brand,banner:"https://exec-qa02.example/a.gif",bannerSlides:["https://exec-qa02.example/b.gif"],version:s.version,homepage,languages:{default:"en",packs:{ur:{},en:{}}},socialLinks:[{label:"Facebook",url:"https://example.com/social"}]});assert.ok([200,204].includes(result.code));
 const tabs=["hero","header","menu","item","story","shelf"];
async function run(tab){
const p=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true});p.setDefaultTimeout(5000);
const errors=[],calls=[];p.on("pageerror",e=>errors.push(e.message.slice(0,70)));
await p.addInitScript(s=>window.initial=s,initial);
 await p.route("**/*",async route=>{
 const r=route.request(),u=new URL(r.url()),path=u.pathname;
 if(u.origin!=="https://exec-qa02.example")return route.abort();
 if(path.endsWith(".gif"))return route.fulfill({contentType:"image/gif",body:Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==","base64")});if(path==="/bundle.js")return route.fulfill({contentType:"application/javascript",body:js});
 if(path==="/bundle.css")return route.fulfill({contentType:"text/css",body:css});
 if(path.startsWith("/api/")){

 const out=await x.api(path.slice(4)+u.search,r.method(),r.postData()?r.postDataJSON():undefined,a);
 if(out.code>=400)calls.push(path+"="+out.code);return route.fulfill({status:out.code,json:out.data??{}});

 }
 if(path.startsWith("/store/"))return route.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>'});
 return route.fulfill({status:404,body:""});
 });
 try{

 await p.emulateMedia({reducedMotion:tab==="animation"?"no-preference":"reduce"});await p.goto("https://exec-qa02.example/store/qa02-alpha"+(["item","buy"].includes(tab)?"#item":""));await p.waitForTimeout(1100);


 const q=s=>p.locator(s).first(),body=()=>q("body").innerText();
 if(tab==="buy"){
 await p.getByRole("button",{name:"Add to bag",exact:true}).first().tap();await p.waitForTimeout(470);
 if(!await p.locator("input[name=customerName]:visible").count())await p.getByRole("button",{name:/Bag.*1/i}).first().tap();
 await p.waitForTimeout(400);console.log("CHECKOUT",(await body()).slice(-370).replaceAll("\n"," "));
 for(const [k,v] of Object.entries({customerName:"QA Buyer",phone:"03001234567",city:"Lahore",address:"Fixture address"}))await q("input[name="+k+"]:visible").fill(v);
 const place=p.getByRole("button",{name:"Place order",exact:true}).first();await place.tap();await p.waitForTimeout(1200);console.log("RECEIPT",(await body()).slice(-340).replaceAll("\n"," "));assert.equal((await x.api("/admin/orders","GET",undefined,a)).data.length,1)}
 if(tab==="shelf"){assert.equal(await p.locator('.bzAdvancedCategories a').count(),2);assert.ok(!(await body()).includes('No items'));assert.ok(!(await body()).includes("Tea 14"));const search=q(".bzCatalogSearch input");await search.fill("Tea 2");await search.press("Enter");await p.waitForTimeout(400);const card=q("#catalog article.product");console.log("OUTSTOCK",(await card.innerText()).replaceAll("\n"," "));assert.match(await card.innerText(),/out of stock|0 available|sold out/i)}
 if(tab==="hero"){assert.equal(await q('a.cta[href="#catalog"]').getAttribute("href"),"#catalog");const target=q(".bannerStage"),pic=q(".bannerStage img");await target.hover();const old=await pic.getAttribute("src");await p.waitForTimeout(2250);assert.equal(await pic.getAttribute("src"),old);await p.getByRole("button",{name:"Next banner"}).first().click();assert.notEqual(await pic.getAttribute("src"),old);await p.setViewportSize({width:360,height:840});await p.waitForTimeout(300);assert.match(await pic.getAttribute("src"),/c.gif/);assert.ok(await pic.evaluate(el=>el.getBoundingClientRect().right<=innerWidth+2))}
 if(tab==="header"||tab==="menu"){const nav=q(".shopMenu");assert.equal(await nav.getAttribute("data-color-mode"),"gradient");await q(".shopMenu a").hover();await p.setViewportSize({width:360,height:840});await p.waitForTimeout(350);const toggle=q(".shopMenuToggle");await toggle.tap();assert.equal(await toggle.getAttribute("aria-expanded"),"true");await q(".shopMenu summary").tap();await q(".shopMenuDropdown a").tap();assert.equal(await q(".bzAdvancedHeader").getAttribute("data-sticky"),"true")}
 if(tab==="item"){const txt=await body();console.log("ITEM",txt.slice(0,320).replaceAll("\n"," "));assert.ok(txt.includes("Fresh"));assert.ok(!await p.evaluate(()=>window.itemUnsafe));assert.ok(txt.includes("Return policy"))}
 if(tab==="quick"){await p.locator("#catalog").getByText("Quick view",{exact:true}).first().click();await p.waitForTimeout(360);console.log("QUICK",(await body()).slice(-265).replaceAll("\n"," "));assert.ok(await p.locator('[role=dialog]:visible,dialog[open]').count())}
 if(tab==="featured"){const t=await q('[data-section=featured]').innerText();assert.match(t,/Tea 1/);assert.match(t,/Tea 0/);assert.ok(!(await body()).includes("Tea 14"))}
 if(tab==="animation"||tab==="reduce"){const hero=q('[data-section="hero"]');assert.equal(await hero.getAttribute("data-bz-animate"),tab==="reduce"?null:"fade");if(tab==="animation")assert.equal(await hero.getAttribute("data-bz-animate-visible"),"true")}
 if(tab==="story"){assert.match(await q('[data-section=story]').innerText(),/Fresh leaves/);assert.ok(!await p.evaluate(()=>window.storyUnsafe));assert.equal(await p.locator('[data-section=story] script').count(),0);assert.ok(await p.locator('a[href^="https://example.com/social"]').count())}
 if(tab==="media"){const values=await p.evaluate(async()=>{let c=document.createElement('canvas'),blob=await new Promise(done=>c.toBlob(done)),res=[];for(let n of [-1,0,1]){const file=new File([blob,new Uint8Array(16*1024*1024-blob.size+n)],"f.png",{type:"image/png"});try{await window.optimize(file);res.push(1)}catch(e){res.push(0)}}return res});assert.deepEqual(values,[1,1,0])}
 assert.equal(errors.length,0);console.log("OK",tab)
 }catch(e){console.log("FAIL",tab,e.message.slice(0,150).replaceAll("\n"," "),errors.slice(0,2),calls.slice(0,4));failures++}finally{await p.close()}
}
for(let i=0;i<tabs.length;i+=3)await Promise.all(tabs.slice(i,i+3).map(run));
await browser.close();process.exitCode=failures?1:0;