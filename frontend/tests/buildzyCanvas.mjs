import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import {cleanBuildzyCanvas,promoVideoMaxBytes} from "../../checkout-service/buildzyCanvas.mjs";

const entry=String.raw`
import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {serviceClient} from "./local/checkoutClient.js";
import {Admin} from "./src/Management.jsx";
import Store from "./src/Store.jsx";
import {api} from "./src/ui.jsx";
window.__uploadThroughPortal=(bytes)=> {
  const origin=location.origin;
  sessionStorage.setItem("storeengine.session./."+origin+".admin","canvas-test-token");
  return serviceClient(origin,true)("/admin/media?name=transport.webm","POST",new Blob([bytes],{type:"video/webm"}));
};
import "./src/style.css";
function Fixture(){
  const [settings,setSettings]=useState({brand:window.__canvasFixtureBrand||{slug:"canvas-test",name:"Canvas Test",theme:"royal",homepage:{}},config:{},version:1});
  return <Admin settings={settings} refresh={async()=>setSettings(await api("/admin/settings"))} logout={()=>{}}/>;
}
createRoot(document.querySelector("#root")).render(location.pathname.startsWith("/store/")?<Store slug="canvas-test" productId={new URLSearchParams(location.search).get("fixtureProduct")}/>:<Fixture/>);
`;
const bundle=await build({stdin:{contents:entry,loader:"jsx",resolveDir:process.cwd()},bundle:true,write:false,outfile:"canvas.js",
  loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"}});
const js=bundle.outputFiles.find(x=>x.path.endsWith(".js")).text,css=bundle.outputFiles.find(x=>x.path.endsWith(".css")).text;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
const promoVideo=Buffer.from("GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAALREU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggK77AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAj0AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WIHU54PElvm9OcgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QF9eEA4JCwgSC6gSCagQJVsIRVuYEBElTDZ/tzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYxLjcuMTAzc3PWY8CLY8WIHU54PElvm9NnyKFFo4dFTkNPREVSRIeUTGF2YzYxLjE5LjEwMSBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAxLjAwMDAwMDAwMAAfQ7Z1QRLngQCjvoEAAIAQAwCdASogACAAAEcIhYWIhYSIAgICdaoD+AP6AghZDL0A/v1u8//jmTcwxP+Obf/xYTwOKMj/8VEAo5WBAGQAsQEABRCsABgAGFgv9AAIcACjlYEAyACxAQAFEKwAGAAYWC/0AAhwAKOVgQEsALEBAAUQrAAYABhYL/QACHAAo5WBAZAAsQEABRCsABgAGFgv9AAIcACjlYEB9ACxAQAFEKwAGAAYWC/0AAhwAKOVgQJYALEBAAUQrAAYABhYL/QACHAAo5WBArwAsQEABRAQFGAAYWC/0AAhwACjlYEDIACxAQAFEKwAGAAYWC/0AAhwAKOVgQOEALEBAAUQrAAYABhYL/QACHAAHFO7a5G7j7OBALeK94EB8YIBo/CBAw==","base64");
const largePromo=Buffer.alloc(promoVideoMaxBytes);promoVideo.copy(largePromo);
const html='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div>';
function canonical(layout){return {...layout,canvas:cleanBuildzyCanvas(layout.canvas)};}
try{
  for(const width of [1360,390]){
    const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:width>600?"no-preference":"reduce",hasTouch:width<600});
    const page=await ctx.newPage(),errors=[];
    page.setDefaultTimeout(8500);
    page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
    const brand={slug:"canvas-test",name:"Canvas Test",browserTitle:"Canvas Test",theme:"royal",homepage:{},socialLinks:[]};
    let recovery={revision:0,draft:null,library:[],versions:[]};
    let throwSave=true,publishes=0,uploads=0,templateRequested=false,csvImports=0;
    const galleryRows=[
      {id:"pantry",name:"Pantry Market",industry:"Grocery",collection:"essential",theme:"meadow",free:true,fee:0,layout:{heroStyle:"left",heroAlign:"left"},experience:{style:"slider"}},
      {id:"jewel",name:"Velvet Vault",industry:"Jewellery",collection:"premium",theme:"copper",free:false,fee:1200,layout:{heroStyle:"cover"},experience:{style:"classic"}},
    ];
    const storedPath="/api/media/"+"b".repeat(64);
    await ctx.route("https://canvas.example/**",async route=>{
      const {pathname}=new URL(route.request().url()),method=route.request().method();
      if(pathname==="/admin"||pathname==="/store/canvas-test")return route.fulfill({contentType:"text/html",body:html});
      if(pathname==="/api/admin/media"&&method==="POST"){
        if(width>600){
          const name=new URL(route.request().url()).searchParams.get("name");
          assert.ok(name==="promo.webm"||name==="transport.webm");
          assert.equal(route.request().headers()["content-type"],"video/webm");
          if(name==="transport.webm")assert.equal(route.request().headers().authorization,"Bearer canvas-test-token");
          assert.deepEqual(route.request().postDataBuffer(),largePromo);
        }else{
          const {promo,name}=route.request().postDataJSON();
          assert.equal(name,"promo.webm");
          assert.equal(promo,"data:video/webm;base64,"+promoVideo.toString("base64"));
        }
        uploads++;
        return route.fulfill({json:{url:"https://canvas.example"+storedPath}});
      }
      if(pathname===storedPath||pathname==="/assets/promo.webm")return route.fulfill({contentType:"video/webm",body:promoVideo});
      if(pathname==="/assets/cover.svg"||pathname==="/assets/promo.gif")return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="80"><rect width="200" height="80" fill="brown"/></svg>'});
      if(pathname==="/api/admin/products/bulk"&&method==="POST"){
        const {mode,rows}=route.request().postDataJSON();assert.equal(mode,"create");assert.equal(rows[0].name,csvImports===0?"Imported Assam":"Imported lipstick");
        assert.deepEqual(rows[0].variants.map(v=>[v.label,v.stock]),[["Ruby Red",3],["Nude Pink",3],["Coral",2]]);
        if(csvImports===1){assert.equal(rows[0].netQuantity,12);assert.equal(rows[0].netUnit,"pcs");}
        csvImports++;
        return route.fulfill({json:rows});
      }
      if(pathname==="/api/stores/canvas-test")return route.fulfill({json:{brand,shipping:{includedWeight:5,baseCharge:150,extraPerKg:50},payments:[{name:"Cash on Delivery",kind:"cod",enabled:true}],products:Array.from({length:9+csvImports},(_,i)=>({id:i+1,name:i===9?"Imported Assam":i?"Tea "+i:"Karak Chai Blend",category:"Tea",tags:i===0?["Most Selling","Limited Edition"]:i===5?["Most Selling"]:i===1?[" most   selling "]:i===2?["In Demand"]:i===3?["Most Selling Plus"]:[],salePrice:i===2?600:850,price:850,description:"Sample blend",weightKg:.2,stock:10,imageUrl:"https://canvas.example/assets/cover.svg",variantOptionName:"Size",variants:i?[]:[{id:"small",label:"Small",stock:0},{id:"large",label:"Large",stock:5}],gallery:[]}))}});
      if(pathname==="/api/admin/templates"){
        if(method==="PUT"){
          assert.deepEqual(route.request().postDataJSON(),{id:"jewel",action:"Request",fee:1200});templateRequested=true;
        }
        return route.fulfill({json:{last:"",rows:galleryRows.map(x=>({...x,...(templateRequested&&x.id==="jewel"?{status:"Pending"}:{})}))}});
      }
      if(pathname==="/api/admin/design-recovery"){
        if(method==="PUT"){
          if(throwSave){throwSave=false;return route.fulfill({status:503,json:{message:"Simulated save failure"}});}
          const req=route.request().postDataJSON();assert.equal(req.revision,recovery.revision);
          recovery={...recovery,draft:{layout:canonical(req.draft.layout)},library:req.library,revision:recovery.revision+1};
        }
        return route.fulfill({json:recovery});
      }
      if(pathname==="/api/admin/brand"&&method==="PUT"){
        const req=route.request().postDataJSON(),layout=canonical(JSON.parse(req.homepage.layout));
        const finder=layout.canvas.pages.home?.blocks.find(b=>b.type==="finder");
        if(finder){
          assert.equal(finder.finder.question,"What kind of tea do you want?");
          assert.deepEqual(finder.finder.answers.map(a=>[a.label,a.target]),[["A specific tea","product"],["Browse a range","shelf"]]);
          brand.homepage={...req.homepage,layout:JSON.stringify(layout)};publishes++;
          return route.fulfill({json:{}});
        }
        if(publishes===5){
          const selected=layout.canvas.cardTemplates.find(x=>x.id===layout.canvas.cardTemplateId);
          assert.equal(selected?.name,"Round tea cards");
          assert.equal(layout.canvas.card.shape,"circle");
          assert.equal(layout.canvas.card.rules,undefined);
          brand.homepage={...req.homepage,layout:JSON.stringify(layout)};publishes++;
          return route.fulfill({json:{}});
        }
        if(publishes===4){
          const home=layout.canvas.pages.home;
          assert.equal(home.layout,"free");
          assert.equal(home.blocks.find(b=>b.id==="control-size-shelf").shelf.limit,8);
          assert.equal(home.blocks.find(b=>b.id==="control-size-gallery").top,100,"Auto layout must not rewrite authored positions");
          brand.homepage={...req.homepage,layout:JSON.stringify(layout)};publishes++;
          return route.fulfill({json:{}});
        }
        if(publishes===3){
          const controls=layout.canvas.pages.home.blocks,outer=controls.find(b=>b.type==="panel"&&b.label==="Feature panel"),inner=controls.find(b=>b.type==="panel"&&b.label==="Inner panel");
          assert.ok(outer&&inner);
          assert.equal(inner.parent,outer.id);
          assert.equal(controls.find(b=>b.label==="Nested text").parent,inner.id);
          const button=controls.find(b=>b.label==="Browse picks control");
          assert.equal(button.parent,outer.id);
          assert.equal(button.button.style,"dropdown");
          assert.equal(button.button.menu.items[0].href,"#catalog");
          const tagged=controls.find(b=>b.type==="shelf"&&b.label==="Most Selling"),demand=controls.find(b=>b.type==="shelf"&&b.label==="In Demand");
          assert.equal(tagged.parent,outer.id);assert.equal(tagged.shelf.source,"tag");assert.equal(tagged.shelf.tag,"Most Selling");assert.equal(tagged.shelf.limit,2);
          assert.equal(tagged.shelf.promo.style,"ribbon");assert.equal(tagged.shelf.promo.text,"Customer favourite");
          assert.equal(demand.shelf.tag,"In Demand");assert.equal(demand.shelf.promo.style,"stamp");assert.equal(demand.shelf.promo.label,"percent");

          brand.homepage={...req.homepage,layout:JSON.stringify(layout)};publishes++;
          return route.fulfill({json:{}});
        }
        if(publishes===2){
          const [shelf,tiles]=layout.canvas.pages.home.blocks.filter(b=>["shelf","tiles"].includes(b.type));
          assert.equal(shelf.shelf.source,"category");assert.equal(shelf.shelf.category,"Tea");assert.equal(shelf.shelf.limit,5);assert.equal(shelf.shelf.quickView,true);
          assert.deepEqual(shelf.shelf.quickLook,{visibility:"hover",style:"glass",placement:"image",label:"Peek inside"});
          assert.equal(tiles.tiles.items[0].category,"Tea");assert.equal(tiles.tiles.items[0].code,"TEA10");
          assert.equal(layout.canvas.menu.mega,true);
          assert.equal(layout.canvas.accountAppearance.signin.presentation,"page");
          assert.equal(layout.canvas.accountAppearance.signup.presentation,"popup");
          assert.equal(req.homepage.customerAuth,undefined);
          brand.homepage={...req.homepage,layout:JSON.stringify(layout)};publishes++;
          return route.fulfill({json:{}});
        }
        if(publishes===1){
          assert.equal(req.version,2);
          assert.equal(layout.canvas.templateId,"pantry");
          assert.deepEqual(layout.canvas.pages.home.blocks.map(b=>b.type),["hero","products","section","footer"]);
          assert.equal(layout.canvas.pages.home.blocks[0].label,"Handpicked for your pantry");
          assert.equal(layout.canvas.pages.home.blocks[0].composition,"left");
          assert.equal(layout.canvas.pages.home.blocks[0].images.length,3);
          assert.equal(layout.canvas.pages.bag.blocks[0].hover,"wipe");
          assert.equal(layout.canvas.card.shape,"circle");
          assert.equal(layout.journey.guest.mode,"sequential");
          brand.homepage={...req.homepage,layout:JSON.stringify(layout)};publishes++;
          return route.fulfill({json:{}});
        }
        assert.equal(req.version,1);
        assert.equal(layout.canvas.search,"center");
        assert.equal(layout.canvas.searchPlaceholder,"Search our tea");
        assert.equal(layout.canvas.searchIcon,false);
        assert.deepEqual(layout.canvas.headerActions.filter(a=>!a.zone).map(a=>[a.label,a.side]),[["Tea advice","before"],["Shop & Delivery","after"]]);
        assert.deepEqual(layout.canvas.headerActions.filter(a=>a.zone==="announcement").map(a=>[a.label,a.storeAction||a.href]),[["Track an order","tracking"],["Gift guide","#catalog"]]);
        const drop=layout.canvas.headerActions[1];assert.equal(drop.behavior,"dropdown");assert.equal(drop.icon,"StoreColor");
        assert.equal(drop.menu.layout,"grid");
        assert.equal(drop.menu.trigger,"hover");
        assert.deepEqual(drop.menu.items.map(i=>i.label),["Explore the store","Tea","Shop all","Delivery options","Unlinked placeholder"]);
        assert.deepEqual(layout.canvas.announcement.pages,["home","shipping"]);
        assert.equal(layout.canvas.announcement.messages[0].text,"Free shipping on tea");
        assert.deepEqual(layout.canvas.pages.home.blocks.map(b=>b.type),["hero","products"]);
        assert.equal(layout.canvas.pages.home.blocks[0].mediaKind,"video");
        assert.equal(layout.canvas.pages.home.blocks[0].composition,"left");
        assert.equal(layout.canvas.pages.bag.blocks[0].composition,"right");
        assert.match(layout.canvas.pages.bag.blocks[0].text,/<(?:b|strong)>Small batch tea<\/(?:b|strong)>/);
        assert.equal(layout.canvas.pages.home.blocks[0].media,"https://canvas.example"+storedPath);
        assert.equal(layout.canvas.card.sharePlacement,width>600?"inside":"back");
        assert.equal(layout.canvas.card.hover,"flip-vertical");
        assert.equal(layout.canvas.card.frontNameColor,"#142a46");
        assert.equal(layout.canvas.card.frontPriceColor,"#a92845");
        assert.equal(layout.canvas.card.backLayout,"split");
        assert.equal(layout.canvas.card.addFormat,width>600?"plus":"text");
        assert.ok(layout.canvas.card.share.includes("instagram"));
        assert.equal(layout.canvas.menu.items[0].label,"Browse teas");
        assert.deepEqual(layout.canvas.menu.appearance,{mode:"gradient",start:"#212455",end:"#61274a",direction:"diagonal",text:"#f0e8ff"});
        assert.equal(layout.canvas.header.icons.bag,"ShoppingCart");
        assert.equal(layout.canvas.card.shape,"circle");
        assert.equal(layout.canvas.card.rules["row:2"].shape,"square");
        assert.equal(layout.canvas.card.rules["row:3"].hover,"flip-vertical");
        assert.equal(layout.canvas.card.rules["column:2"].hover,"wipe");
        assert.equal(layout.canvas.card.rules.even.shape,"rounded");
        assert.equal(layout.journey.guest.mode,"sequential");
        assert.equal(layout.canvas.cart.layout,width>600?"right-drawer":"left-drawer");
        assert.deepEqual(layout.canvas.cart.rows,["tax","subtotal","shipping","quantity"]);
        assert.equal(layout.canvas.cart.showAmount,false);
        assert.equal(layout.canvas.pages.bag.blocks[0].hover,"wipe");
        brand.homepage={...req.homepage,layout:JSON.stringify(layout)};
        publishes++;
        return route.fulfill({json:{}});
      }
      if(pathname==="/api/admin/settings")return route.fulfill({json:{brand,config:{},version:2}});
      if(pathname==="/api/admin/launch-studio")return route.fulfill({status:503,json:{message:"The guided wizard is intentionally unavailable in this fixture."}});
      return route.fulfill({json:[]});
    });
    async function load(p,path){await p.goto("https://canvas.example"+path);await p.addStyleTag({content:css});await p.addScriptTag({content:js});}
    await load(page,"/admin#launchStudio");
    const shell=page.locator(".merchantShell"),launcher=page.locator(".bzCanvasLaunchCard").getByRole("button",{name:"Launch Studio",exact:true});
    const canvas=page.getByRole("main",{name:"Buildzy Canvas"}),toolbox=canvas.getByRole("complementary",{name:"Toolbox",exact:true});
    const props=canvas.getByRole("complementary",{name:"Properties"}),stage=canvas.getByRole("region",{name:"Page canvas"});
    const controlsBar=canvas.getByRole("navigation",{name:"Controls on this page",exact:true});
    const exit=canvas.getByRole("button",{name:"Exit Studio",exact:true});
    await launcher.click();
    await canvas.getByText("Start with a blank page").waitFor();
    assert.equal(await canvas.locator(".bzDesignerStack").count(),0);
    assert.ok(await shell.isHidden());
    assert.equal(await canvas.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),true);
    assert.equal(await exit.evaluate(el=>document.activeElement===el),true);
    await canvas.getByLabel("Page",{exact:true}).selectOption("checkout");
    await props.getByRole("combobox",{name:"Checkout mode",exact:true}).waitFor();
    await exit.click();await launcher.waitFor();
    await page.waitForFunction(()=>document.activeElement===document.querySelector('section[aria-labelledby="bz-canvas-launch-title"] button'));
    assert.ok(await shell.isVisible());
    await launcher.click();
    await canvas.waitFor();
    assert.equal(await canvas.count(),1,"Reopening Canvas must mount exactly one workspace");
    assert.equal(await toolbox.locator('.bzVisualTools button[data-canvas-block-type="hero"]').count(),1,"Hero toolbox control must not duplicate on reopen");
    if(width>600){
      const transfer=await page.evaluateHandle(()=>new DataTransfer());
      await toolbox.locator('.bzVisualTools button[data-canvas-block-type="hero"]').dispatchEvent("dragstart",{dataTransfer:transfer});
      await stage.locator(".bzVisualEmpty").dispatchEvent("drop",{dataTransfer:transfer,clientX:240});
      await transfer.dispose();
    }else await toolbox.locator('.bzVisualTools button[data-canvas-block-type="hero"]').click();
    await props.getByRole("heading",{name:"Hero banner",exact:true}).waitFor();
    await props.getByLabel("Title",{exact:true}).fill("Canvas test hero");
    await props.getByRole("button",{name:"Image left · Text right",exact:true}).click();
    const cover=props.getByLabel("Cover photo",{exact:true});await cover.fill("https://canvas.example/assets/cover.svg");await cover.press("Tab");
    await props.getByRole("button",{name:"Style",exact:true}).click();
    const handle=stage.getByRole("button",{name:"Resize control",exact:true});
    if(width>600){
      await handle.scrollIntoViewIfNeeded();const b=await handle.boundingBox();assert.ok(b);
      await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x-80,b.y-60,{steps:4});await page.mouse.up();
      assert.ok(Number(await props.getByLabel("Width (%)",{exact:true}).inputValue())<100);
    }
    await props.getByRole("button",{name:"Interaction",exact:true}).click();
    const heroEffect=props.getByLabel("Effect",{exact:true});
    const effectOptions=await heroEffect.locator("option").evaluateAll(options=>options.map(x=>x.value));
    assert.equal(effectOptions.length,11);
    await heroEffect.selectOption("flip-vertical");

    const media=props.getByLabel("Promo media HTTPS URL",{exact:true});await media.fill("https://canvas.example/assets/promo.webm");await media.press("Tab");
    await props.getByText(/MP4 or WebM video up to 15 MB/).waitFor();
    const picker=props.getByLabel("Upload video",{exact:true});
    if(width>600){
      await picker.setInputFiles({name:"too-large.webm",mimeType:"video/webm",buffer:Buffer.alloc(promoVideoMaxBytes+1)});
      await canvas.getByText("Choose an MP4 or WebM up to 15 MB.",{exact:true}).first().waitFor();
      assert.equal(uploads,0);
    }
    await picker.setInputFiles({name:"promo.webm",mimeType:"video/webm",buffer:width>600?largePromo:promoVideo});
    await canvas.getByText("Promo uploaded. Preview it before publishing.",{exact:true}).first().waitFor();
    assert.equal(uploads,1);
    assert.equal(await media.inputValue(),"https://canvas.example"+storedPath);
    if(width>600){
      const result=await page.evaluate(({head,size})=>{
        const bytes=new Uint8Array(size);bytes.set(Uint8Array.fromBase64(head));return window.__uploadThroughPortal(bytes);
      },{head:promoVideo.toString("base64"),size:promoVideoMaxBytes});
      assert.equal(result.url,"https://canvas.example"+storedPath);
      assert.equal(uploads,2);
    }
    await toolbox.getByRole("button",{name:"Products",exact:true}).click();
    await toolbox.getByRole("button",{name:"Product card",exact:true}).click();await props.getByLabel("Shape",{exact:true}).selectOption("circle");
    assert.deepEqual(await props.getByLabel("Hover effect",{exact:true}).locator("option").evaluateAll(options=>options.map(x=>x.value)),effectOptions);
    await props.getByLabel("Hover effect",{exact:true}).selectOption("flip-vertical");await props.getByRole("button",{name:"WhatsApp",exact:true}).click();
    const previewFaces=stage.locator(".bzVisualCards .bzCanvasCardFaceScroll");
    await previewFaces.first().waitFor({state:"attached"});
    assert.ok(await previewFaces.evaluateAll(faces=>faces.length>0&&faces.every(el=>getComputedStyle(el).scrollbarWidth==="none")));
    await props.getByLabel("Show badge 1",{exact:true}).check();
    await props.getByLabel("Badge 1 shape",{exact:true}).selectOption("wrapped");
    await props.getByLabel("Show badge 2",{exact:true}).check();
    const badgeLabel=props.getByLabel("Badge 2 label",{exact:true});
    await badgeLabel.pressSequentially("Staff Pick");
    assert.equal(await badgeLabel.inputValue(),"Staff Pick");
    await props.getByLabel("Badge 2 shows on",{exact:true}).selectOption("all");
    await props.getByLabel("Badge 2 shape",{exact:true}).selectOption("tilt");
    await props.getByLabel("Cards per row · Desktop").selectOption("3");
    await props.getByLabel("Cards per row · Mobile").selectOption("2");
    await props.getByLabel("Add button format").selectOption(width>600?"plus":"text");
    if(width<600){
      const label=props.getByLabel("Add button text");
      await label.fill("");
      await label.pressSequentially("Buy this tea");
      assert.equal(await label.inputValue(),"Buy this tea");
    }
    await props.getByLabel("Back layout").selectOption("split");
    await props.getByRole("button",{name:"Instagram",exact:true}).click();
    await props.getByLabel("Back image",{exact:true}).selectOption("custom");
    const rear=props.getByLabel("Card back image",{exact:true});await rear.fill("https://canvas.example/assets/cover.svg");await rear.press("Tab");
    await props.getByLabel("Show product name on back").check();
    await props.getByLabel("Share button placement").selectOption(width>600?"inside":"back");
    await props.getByLabel("Front name color",{exact:true}).fill("#142a46");
    await props.getByLabel("Front price color",{exact:true}).fill("#a92845");
    await props.getByLabel("Image crop focus",{exact:true}).selectOption("top");
    const target=props.getByLabel("Style applies to");
    const shape=props.getByLabel("Shape",{exact:true}),effect=props.getByLabel("Hover effect",{exact:true});
    await target.selectOption("odd");await props.getByLabel("Text backdrop").selectOption("dark");
    await target.selectOption("even");await shape.selectOption("rounded");
    await target.selectOption("column");await props.getByLabel("Column number").selectOption("2");await effect.selectOption("wipe");
    await target.selectOption("row");await props.getByLabel("Row number").fill("1");
    await effect.selectOption("flip");
    await props.getByLabel("Row number").fill("2");await shape.selectOption("square");await effect.selectOption("tilt");
    await props.getByLabel("Row number").fill("3");await shape.selectOption("circle");await effect.selectOption("flip-vertical");
    await props.getByLabel("Row number").fill("4");await shape.selectOption("square");
    await props.getByRole("button",{name:"Remove this style override"}).click();
    assert.equal(await shape.inputValue(),"rounded");
    await props.getByLabel("Jump to a saved style").selectOption("row:2");
    assert.equal(await shape.inputValue(),"square");
    const sampleRow=stage.locator(".bzCanvasCardGrid [data-style-target=true] article").first();
    assert.equal(await sampleRow.getAttribute("data-shape"),"square");
    await target.selectOption("default");
    await toolbox.getByRole("button",{name:"Store menu",exact:true}).click();
    await props.getByLabel("Show menu on storefront").check();
    await props.getByLabel("Display name").nth(1).fill("Browse teas");
    await props.getByRole("button",{name:"Move menu item up"}).nth(1).click();
    await props.getByLabel("Menu design").selectOption("pills");
    const menuSelect=props.getByLabel("Menu background",{exact:true});
    const previewNav=stage.getByRole("navigation",{name:"Store navigation"});
    await menuSelect.selectOption("header");
    assert.equal(await previewNav.getAttribute("data-color-mode"),"header");
    assert.equal(await previewNav.evaluate(el=>getComputedStyle(el).backgroundColor),"rgba(0, 0, 0, 0)");
    await menuSelect.selectOption("solid");
    await props.getByLabel("Menu background color",{exact:true}).fill("#212455");
    assert.equal(await previewNav.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(33, 36, 85)");
    await menuSelect.selectOption("theme");
    assert.equal(await previewNav.getAttribute("data-color-mode"),"theme");
    await menuSelect.selectOption("gradient");
    await props.getByLabel("Gradient end color",{exact:true}).fill("#61274a");
    await props.getByLabel("Gradient direction").selectOption("diagonal");
    await props.getByLabel("Menu text color",{exact:true}).fill("#f0e8ff");
    assert.match(await previewNav.evaluate(el=>getComputedStyle(el).backgroundImage),/linear-gradient\(135deg, rgb\(33, 36, 85\), rgb\(97, 39, 74\)\)/);
    assert.ok(await props.locator(".menuEditorRow").first().evaluate(row=>{
      const fields=row.querySelector(".menuEditorFields"),children=[...fields.children].map(el=>el.getBoundingClientRect());
      return getComputedStyle(fields).gridTemplateColumns.split(" ").length===1&&children.every((box,i)=>i===0||box.top>=children[i-1].bottom);
    }));
    if(width>900){
      const innerViewportHeight=await page.evaluate(()=>window.innerHeight);
      await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
      const stageTop=(await stage.boundingBox()).y;
      const initialPanels=await Promise.all([toolbox.boundingBox(),props.boundingBox()]);
      assert.ok(initialPanels.every(p=>p.y+p.height>=innerViewportHeight-25),"Both desktop panels extend to the bottom even when the Toolbox is short");
      assert.ok(Math.abs(initialPanels[0].height-initialPanels[1].height)<2,"Toolbox and Properties share the same height");
      await page.evaluate(()=>window.scrollTo({top:420,behavior:"instant"}));
      assert.ok((await stage.boundingBox()).y<stageTop-100);
      const bar=await canvas.locator(".bzCanvasToolbar").boundingBox(),row=await controlsBar.boundingBox(),left=await toolbox.boundingBox(),right=await props.boundingBox();
      assert.ok(row.y>=bar.y+bar.height&&row.y<bar.y+bar.height+16,"Controls bar sticks below the Studio toolbar");
      assert.ok(Math.abs(left.y-right.y)<2&&left.y>=row.y+row.height&&right.y<row.y+row.height+16);
      assert.ok(Math.abs(left.y+left.height-right.y-right.height)<2&&left.y+left.height>=innerViewportHeight-25,"Sticky panels remain aligned to the bottom when the canvas scrolls");
      const workspaceScroll=await page.evaluate(()=>window.scrollY);
      assert.ok(await props.evaluate(el=>{el.scrollTop=100;return el.scrollTop>0&&el.scrollHeight>el.clientHeight;}));
      assert.equal(await page.evaluate(()=>window.scrollY),workspaceScroll);
    }else{
      await page.evaluate(()=>window.scrollTo({top:550,behavior:"instant"}));
      const row=await controlsBar.boundingBox();
      assert.ok(row.y>=-1&&row.y<2,"Controls bar stays at the top on mobile");
      const dock=canvas.getByRole("group",{name:"Editing panels"});
      const before=await page.evaluate(()=>scrollY);
      await dock.getByRole("button",{name:"Properties",exact:true}).click();
      assert.equal(await props.evaluate(el=>getComputedStyle(el).position),"fixed");
      assert.ok(await props.evaluate(el=>{const box=el.getBoundingClientRect();const controls=document.querySelector(".bzVisualControlsBar").getBoundingClientRect();return box.top>=controls.bottom&&box.height>innerHeight*.65&&box.bottom<=innerHeight-38;}),"Long mobile inspector fills most of the screen, leaving the control bar and dock visible");
      assert.equal(await page.evaluate(()=>scrollY),before);
      await dock.getByRole("button",{name:"Close Properties",exact:true}).click();
      await dock.getByRole("button",{name:"Toolbox",exact:true}).click();
      assert.equal(await toolbox.evaluate(el=>getComputedStyle(el).position),"fixed");
      await dock.getByRole("button",{name:"Close Toolbox",exact:true}).click();
    }

    if(width<600){
      await canvas.getByRole("button",{name:"Mobile",exact:true}).click();
      await stage.getByRole("navigation",{name:"Store navigation"}).getByRole("button",{name:"Menu"}).click();
    }
    await stage.getByRole("link",{name:"Browse teas"}).waitFor();
    await stage.getByRole("button",{name:"Edit bag icon",exact:true}).click();
    await canvas.getByRole("complementary",{name:"Icon library"}).getByRole("button",{name:"ShoppingCart",exact:true}).click();
    const logo=props.getByLabel("Store logo",{exact:true});await logo.fill("https://canvas.example/assets/cover.svg");await logo.press("Tab");
    await props.getByRole("button",{name:"Apply recommendation",exact:true}).click();
    await canvas.getByRole("button",{name:"Preview",exact:true}).click();
    const previewHero=stage.locator(".bzCanvasHeroBlock");
    if(width>600)await previewHero.hover();else await previewHero.tap({position:{x:10,y:12}});
    await stage.locator("video").evaluate(video=>new Promise((resolve,reject)=>{if(video.readyState>=2)return resolve();video.addEventListener("loadeddata",resolve,{once:true});setTimeout(()=>reject(Error("Studio promo did not load")),5000);}));
    await canvas.getByRole("button",{name:"Back to editing",exact:true}).click();
    await canvas.getByRole("button",{name:"Back to toolbox",exact:true}).click();
    await toolbox.getByRole("button",{name:"Announcement Bar",exact:true}).click();
    await props.getByLabel("Show Announcement Bar",{exact:true}).check();
    await props.getByRole("button",{name:"Clear all",exact:true}).click();
    await props.getByLabel("Home",{exact:true}).check();
    await props.getByLabel("Shipping",{exact:true}).check();
    await props.getByRole("button",{name:"Add announcement",exact:true}).click();
    await props.getByLabel("Announcement message 1",{exact:true}).fill("Free shipping on tea");
    await stage.getByRole("region",{name:"Announcement",exact:true}).getByText("Free shipping on tea").waitFor();
    const searchHandle=stage.getByRole("button",{name:"Move search bar"});
    await searchHandle.scrollIntoViewIfNeeded();
    const sr=await searchHandle.boundingBox(),hr=await stage.locator(".bzVisualHeader").boundingBox();
    await page.mouse.move(sr.x+15,sr.y+sr.height/2);await page.mouse.down();
    await page.mouse.move(hr.x+hr.width*.95,sr.y+sr.height/2,{steps:8});await page.mouse.up();
    assert.equal(await props.getByLabel("Search bar position").inputValue(),"right");
    await props.getByLabel("Search bar position").selectOption("center");
    await props.getByLabel("Search placeholder").fill("Search our tea");
    await props.getByLabel("Show separate search icon on the right").check();
    await stage.getByRole("button",{name:"Edit right-side search"}).waitFor();
    await props.getByLabel("Show separate search icon on the right").uncheck();
    assert.equal(await stage.getByRole("button",{name:"Edit right-side search"}).count(),0);
    await props.getByRole("button",{name:"Edit buttons beside search"}).click();
    await props.getByRole("button",{name:"Add header button"}).click();
    await props.getByLabel("Button label").fill("Shop & Delivery");
    await props.getByLabel("Button subtitle").fill("Find your tea");
    await props.getByRole("button",{name:"Button icon",exact:true}).click();
    await props.getByRole("button",{name:"Colorful",exact:true}).click();
    await props.getByRole("button",{name:"StoreColor",exact:true}).click();
    await props.getByLabel("Button behavior").selectOption("dropdown");
    await props.getByLabel("Dropdown layout").selectOption("grid");
    await props.getByLabel("Dropdown opens on").selectOption("hover");
    await props.getByLabel("Dropdown alignment").selectOption("end");
    await props.getByLabel("Add starter items").selectOption("shop");
    await props.getByRole("button",{name:"Move Menu item 3 up",exact:true}).click();
    await props.getByRole("button",{name:"Add menu link",exact:true}).click();
    await props.getByLabel("Menu item 4 label").fill("Delivery options");
    await props.getByLabel("Menu item 4 subtitle").fill("Shipping and pickup");
    await props.getByLabel("Menu item 4 URL").fill("https://example.com/delivery");
    await props.getByLabel("Menu item 4 URL").blur();
    await props.getByRole("button",{name:"Add menu link",exact:true}).click();
    await props.getByLabel("Menu item 5 label").fill("Unlinked placeholder");
    await canvas.getByRole("button",{name:"Preview",exact:true}).click();
    await stage.getByRole("button",{name:/Shop & Delivery/}).click();
    await stage.locator(".bzCanvasDropdownPanel").getByText("Unlinked placeholder",{exact:true}).waitFor();
    await page.keyboard.press("Escape");
    await canvas.getByRole("button",{name:"Back to editing",exact:true}).click();

    await props.getByRole("button",{name:"Add header button"}).click();
    await props.getByLabel("Button label").fill("Tea advice");
    await props.getByLabel("Button destination (HTTPS or #section)").fill("https://example.com/advice");
    await props.getByLabel("Button destination (HTTPS or #section)").blur();
    const actionHandle=stage.getByRole("button",{name:"Move Tea advice"});
    await actionHandle.scrollIntoViewIfNeeded();
    const ar=await actionHandle.boundingBox(),pr=await searchHandle.boundingBox();
    await page.mouse.move(ar.x+ar.width/2,ar.y+ar.height/2);await page.mouse.down();
    await page.mouse.move(pr.x+3,pr.y+pr.height/2,{steps:8});await page.mouse.up();
    assert.equal(await props.getByLabel("Position beside search").inputValue(),"before");
    await props.getByRole("button",{name:"Add header button",exact:true}).click();
    await props.getByLabel("Button label").fill("Track an order");
    await props.getByLabel("Button behavior").selectOption("store");
    await props.getByLabel("Store action",{exact:true}).selectOption("tracking");
    const trackingControl=stage.getByRole("button",{name:"Move Track an order",exact:true});
    const topBar=stage.locator(".bzVisualAnnouncement");
    await trackingControl.scrollIntoViewIfNeeded();
    const origin=await trackingControl.boundingBox(),targetBar=await topBar.boundingBox();
    await page.mouse.move(origin.x+origin.width/2,origin.y+origin.height/2);await page.mouse.down();
    await page.mouse.move(targetBar.x+targetBar.width/2,targetBar.y+targetBar.height/2,{steps:8});await page.mouse.up();
    assert.equal(await props.getByLabel("Button placement",{exact:true}).inputValue(),"announcement");
    await topBar.getByRole("button",{name:"Move Track an order",exact:true}).waitFor();
    // The ordinary Toolbox Button control can be dropped directly into the bar.
    const transferToBar=await page.evaluateHandle(()=>new DataTransfer());
    await toolbox.getByRole("button",{name:"Button",exact:true}).dispatchEvent("dragstart",{dataTransfer:transferToBar});
    await topBar.dispatchEvent("dragover",{dataTransfer:transferToBar});
    await topBar.dispatchEvent("drop",{dataTransfer:transferToBar});
    await props.getByLabel("Button label").fill("Gift guide");
    await props.getByLabel("Button destination (HTTPS or #section)").fill("#catalog");
    await props.getByLabel("Button destination (HTTPS or #section)").blur();
    assert.equal(await props.getByLabel("Button placement",{exact:true}).inputValue(),"announcement");


    await canvas.getByLabel("Page",{exact:true}).selectOption("checkout");
    await props.getByLabel("Checkout mode",{exact:true}).selectOption("sequential");
    await canvas.getByLabel("Page",{exact:true}).selectOption("bag");
    await toolbox.getByRole("button",{name:"Text",exact:true}).click();
    await props.getByLabel("Title",{exact:true}).fill("Your tea order");
    await toolbox.getByRole("button",{name:"Free placement",exact:true}).click();
    await props.getByRole("button",{name:"Style",exact:true}).click();
    await props.getByLabel("Width (%)",{exact:true}).fill("75");
    const move=stage.getByRole("button",{name:"Move Your tea order",exact:true});
    await move.scrollIntoViewIfNeeded();
    const mr=await move.boundingBox();await page.mouse.move(mr.x+8,mr.y+mr.height/2);await page.mouse.down();
    await page.mouse.move(mr.x+44,mr.y+mr.height/2+48,{steps:8});await page.mouse.up();
    assert.ok(Number(await props.getByLabel("Left position (%)",{exact:true}).inputValue())>0);
    assert.ok(Number(await props.getByLabel("Top position (px)",{exact:true}).inputValue())>0);
    await canvas.getByRole("button",{name:"Undo",exact:true}).click();
    await props.getByLabel("Width (%)",{exact:true}).fill("100");
    await toolbox.getByRole("button",{name:"Free placement",exact:true}).click();
    await props.getByRole("button",{name:"Content",exact:true}).click();

    await props.getByRole("button",{name:"Text left · Image right",exact:true}).click();
    const sectionPhoto=props.getByLabel("Section image",{exact:true});
    await sectionPhoto.fill("https://canvas.example/assets/cover.svg");await sectionPhoto.press("Tab");
    const sectionText=props.getByRole("textbox",{name:"Section text",exact:true});
    await sectionText.fill("Small batch tea");await sectionText.press("Control+a");
    await props.getByRole("button",{name:"B",exact:true}).click();
    await stage.getByText("Small batch tea",{exact:true}).waitFor();
    assert.equal(await stage.locator(".bzCanvasSectionComposition").getAttribute("data-composition"),"right");
    await props.getByRole("button",{name:"Full image only",exact:true}).click();
    assert.equal(await stage.getByText("Small batch tea",{exact:true}).count(),0);
    await props.getByRole("button",{name:"Text left · Image right",exact:true}).click();
    await stage.getByText("Small batch tea",{exact:true}).waitFor();
    await props.getByRole("button",{name:"Interaction",exact:true}).click();
    assert.deepEqual(await props.getByLabel("Effect",{exact:true}).locator("option").evaluateAll(options=>options.map(x=>x.value)),effectOptions);
    await props.getByLabel("Effect",{exact:true}).selectOption("wipe");
    await props.getByRole("button",{name:"Style",exact:true}).click();
    await props.getByLabel("Background style",{exact:true}).selectOption("gradient");
    await props.getByLabel("Gradient start color hex",{exact:true}).fill("#213355");
    await props.getByLabel("Gradient start color hex",{exact:true}).press("Enter");
    await stage.getByRole("button",{name:"Edit cart layout & summary"}).click();
    await props.getByLabel("Cart display",{exact:true}).selectOption(width>600?"right-drawer":"left-drawer");
    await props.getByLabel("Cart heading",{exact:true}).fill("Tea basket");
    await props.getByLabel("Summary heading",{exact:true}).fill("What you’ll pay");
    await props.getByLabel("Show item amount",{exact:true}).uncheck();
    await props.getByLabel("Show discounts in summary",{exact:true}).uncheck();
    await props.getByLabel("Show item quantity in summary",{exact:true}).check();
    await props.getByRole("button",{name:"Move Tax up",exact:true}).click();
    await props.getByRole("button",{name:"Move Tax up",exact:true}).click();
    await props.getByLabel("Background style",{exact:true}).selectOption("gradient");
    await props.getByLabel("Gradient end color",{exact:true}).fill("#30243b");
    await props.getByLabel("Effect",{exact:true}).selectOption("bounce");
    assert.deepEqual(await stage.locator("[data-summary-row]").evaluateAll(els=>els.map(el=>el.dataset.summaryRow)),["tax","subtotal","shipping","quantity","total"]);

    await canvas.getByLabel("Page",{exact:true}).selectOption("home");
    await exit.click();
    const prompt=page.getByRole("dialog",{name:"Exit with unsaved edits?"});await prompt.getByRole("button",{name:"Stay in Studio"}).click();
    await exit.click();const save=prompt.getByRole("button",{name:"Save draft and exit"});
    await save.click();await prompt.getByText("Simulated save failure",{exact:true}).waitFor();
    assert.equal(recovery.draft,null);await save.click();await launcher.waitFor();
    assert.equal(recovery.revision,1);assert.equal(publishes,0);
    await launcher.click();await canvas.getByRole("button",{name:"Resume draft"}).click();
    await canvas.getByText("Draft saved",{exact:true}).waitFor();
    assert.equal(await canvas.getByRole("button",{name:"Resume draft",exact:true}).isDisabled(),true,"Do not reload a draft that is already open");
    await canvas.getByRole("button",{name:"Publish design"}).click();
    await canvas.getByText("Store design published.",{exact:true}).waitFor();assert.equal(publishes,1);
    const shop=await ctx.newPage();shop.setDefaultTimeout(8500);shop.on("pageerror",e=>errors.push(e.message));
    await load(shop,"/store/canvas-test");
    const limitedCard=shop.getByRole("article",{name:"Karak Chai Blend",exact:true}).first();
    const otherCard=shop.getByRole("article",{name:"Tea 1",exact:true}).first();
    await limitedCard.getByText("Limited Edition",{exact:true}).waitFor();
    await limitedCard.getByText("Staff Pick",{exact:true}).waitFor();
    const wrap=await limitedCard.getByText("Limited Edition",{exact:true}).evaluate(el=>({shape:el.dataset.shape,clip:getComputedStyle(el).clipPath}));
    assert.equal(wrap.shape,"wrapped");assert.match(wrap.clip,/^polygon/);
    const angle=await limitedCard.getByText("Staff Pick",{exact:true}).evaluate(el=>getComputedStyle(el).rotate);
    assert.equal(angle,"-7deg");
    await otherCard.getByText("Staff Pick",{exact:true}).waitFor();
    assert.equal(await otherCard.getByText("Limited Edition",{exact:true}).count(),0);

    await shop.getByRole("heading",{name:"Canvas test hero"}).waitFor();
    await shop.getByRole("region",{name:"Announcement",exact:true}).waitFor();
    const publishedTop=shop.getByRole("region",{name:"Announcement",exact:true});
    await publishedTop.getByRole("link",{name:"Gift guide",exact:true}).waitFor();
    assert.equal(await publishedTop.getByRole("link",{name:"Gift guide",exact:true}).getAttribute("href"),"#catalog");
    if(width>600){
      const message=await publishedTop.getByText("Free shipping on tea",{exact:true}).boundingBox();
      const button=await publishedTop.getByRole("button",{name:"Track an order",exact:true}).boundingBox();
      assert.ok(message.x<button.x&&Math.abs(message.y+message.height/2-button.y-button.height/2)<3);
    }
    await publishedTop.getByRole("button",{name:"Track an order",exact:true}).click();
    const trackOrder=shop.getByRole("dialog",{name:"Track order",exact:true});
    await trackOrder.getByRole("heading",{name:"Track your order",exact:true}).waitFor();
    await trackOrder.getByRole("button",{name:"Close",exact:true}).click();
    const searchBar=shop.locator(".bzCanvasSearchHeader[data-search-slot=center]");
    const query=searchBar.getByRole("searchbox",{name:"Search products",exact:true});
    assert.equal(await query.getAttribute("placeholder"),"Search our tea");
    assert.equal(await searchBar.getByRole("button",{name:"Open search",exact:true}).count(),0);
    const headerGroup=searchBar.locator(".bzCanvasHeaderSearch");
    assert.deepEqual(await headerGroup.locator(":scope > *").evaluateAll(nodes=>nodes.map(x=>x.hasAttribute("data-header-search-field")?"search":x.querySelector("strong").textContent)),["Tea advice","search","Shop & Delivery"]);
    const dropdown=headerGroup.getByRole("button",{name:/Shop & Delivery/});
    assert.equal(await dropdown.locator("svg[data-icon-style]").getAttribute("data-icon-style"),"color");
    const menuPanel=headerGroup.locator(".bzCanvasDropdownPanel");
    assert.equal(await dropdown.getAttribute("aria-expanded"),"false");
    if(width>600)await dropdown.hover();else await dropdown.tap();
    await menuPanel.getByText("Explore the store",{exact:true}).waitFor();
    assert.deepEqual(await menuPanel.getByRole("link").evaluateAll(nodes=>nodes.map(x=>x.querySelector("strong").textContent)),["Tea","Shop all","Delivery options"]);
    assert.equal(new URL(await menuPanel.getByRole("link",{name:"Tea",exact:true}).getAttribute("href")).searchParams.get("category"),"Tea");
    assert.equal(await menuPanel.getByRole("link",{name:"Shop all",exact:true}).getAttribute("href"),"#catalog");
    assert.equal(await menuPanel.getByRole("link",{name:/Delivery options/}).getAttribute("href"),"https://example.com/delivery");
    assert.equal(await menuPanel.getByText("Unlinked placeholder",{exact:true}).count(),0);
    assert.equal(await menuPanel.locator("ul").evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length),width>600?2:1);
    const bounds=await menuPanel.boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width);
    await shop.keyboard.press("Escape");
    await menuPanel.waitFor({state:"hidden"});
    await dropdown.focus();
    await dropdown.press("ArrowDown");
    await menuPanel.getByRole("link",{name:"Tea",exact:true}).waitFor();
    await shop.waitForFunction(()=>document.activeElement.matches(".bzCanvasDropdownPanel a")&&document.activeElement.querySelector("strong")?.textContent==="Tea");
    await shop.keyboard.press("Escape");
    await menuPanel.waitFor({state:"hidden"});
    assert.equal(await dropdown.evaluate(el=>document.activeElement===el),true);
    await dropdown.click();
    await menuPanel.waitFor();
    await searchBar.locator(".brand").click();
    await menuPanel.waitFor({state:"hidden"});
    if(width>600){
      const row=await headerGroup.locator(":scope > *").evaluateAll(nodes=>nodes.map(x=>{const r=x.getBoundingClientRect();return r.y+r.height/2;}));
      assert.ok(Math.max(...row)-Math.min(...row)<=2,"Header actions and search share a desktop row");
    }
    await query.fill("Karak Chai Blend");
    await shop.waitForFunction(()=>document.querySelectorAll(".bzCanvasCardGrid article").length===1);
    await query.fill("");
    await shop.waitForFunction(()=>document.querySelectorAll(".bzCanvasCardGrid article").length===9);

    const hero=shop.locator(".bzCanvasHeroBlock");
    if(width>600)await hero.hover();else await hero.tap({position:{x:10,y:12}});
    await shop.waitForFunction(()=>{const video=document.querySelector(".bzCanvasHeroBack video");return video?.videoWidth===32&&video.currentTime>0;});
    assert.equal(await hero.getAttribute("data-reveal"),"true");
    assert.equal(await hero.getByRole("button",{name:/promo|cover/i}).count(),0);
    if(width<600){await hero.tap({position:{x:10,y:12}});assert.equal(await hero.getAttribute("data-reveal"),"false");}
    const nav=shop.getByRole("navigation",{name:"Store navigation"});
    if(width<850)await nav.getByRole("button",{name:"Menu"}).click();
    await nav.getByRole("link",{name:"Browse teas"}).waitFor();
    const menuBg=width<850?nav.locator(".shopMenuLinks"):nav;
    assert.match(await menuBg.evaluate(el=>getComputedStyle(el).backgroundImage),/linear-gradient\(135deg, rgb\(33, 36, 85\), rgb\(97, 39, 74\)\)/);
    assert.equal(await nav.getByRole("link",{name:"Browse teas"}).evaluate(el=>getComputedStyle(el).color),"rgb(240, 232, 255)");
    await nav.getByRole("link",{name:"Browse teas"}).click();
    const grid=shop.locator(".bzCanvasCardGrid");
    assert.equal(await grid.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length),width>600?3:2);
    assert.equal(await shop.locator(".bzCanvasLogoApplied").count(),1);
    const cardStyles=()=>grid.locator("article").evaluateAll(cards=>cards.map(el=>[
      el.dataset.shape,el.querySelector(".bzCanvasCardFace").dataset.motion,el.querySelector(".bzCanvasCardFront").dataset.contrast
    ]));
    const checkStyles=async cols=>{
      const styles=await cardStyles();
      assert.equal(styles.length,9);
      assert.deepEqual(styles[0],["circle","flip","dark"]);
      assert.deepEqual(styles[1],["circle","flip","dark"]);
      assert.deepEqual(styles[cols],["square","tilt","soft"]);
      assert.deepEqual(styles[2*cols],["circle","flip-vertical","dark"]);
      if(cols===2){assert.deepEqual(styles[6],["rounded","flip-vertical","soft"]);assert.deepEqual(styles[7],["rounded","wipe","soft"]);}
    };
    await checkStyles(width>600?3:2);
    if(width>600){
      await shop.setViewportSize({width:620,height:900});
      await shop.waitForFunction(()=>document.querySelectorAll(".bzCanvasCardGrid article")[2]?.dataset.shape==="square");
      await checkStyles(2);
      await shop.setViewportSize({width,height:900});
      await shop.waitForFunction(()=>document.querySelectorAll(".bzCanvasCardGrid article")[2]?.dataset.shape==="circle");
    }
    const first=grid.getByRole("article",{name:"Karak Chai Blend"});
    assert.deepEqual(await first.locator(".bzCanvasCardFaceScroll").evaluateAll(faces=>faces.map(el=>({
      scrollbar:getComputedStyle(el).scrollbarWidth,scrollable:getComputedStyle(el).overflowY==="auto",
    }))),[{scrollbar:"none",scrollable:true},{scrollbar:"none",scrollable:true}]);
    assert.equal(await first.locator(".bzCanvasCardFront").getByRole("button",{name:"Share",exact:true}).count(),width>600?1:0);
    const front=await first.evaluate(card=>{
      const face=card.querySelector(".bzCanvasCardFace"),image=face.querySelector(".bzCanvasCardFrontPhoto");
      const area=face.getBoundingClientRect(),photo=image.getBoundingClientRect();
      return {fills:area.width===photo.width&&area.height===photo.height&&area.x===photo.x&&area.y===photo.y,
        clip:getComputedStyle(face).borderRadius, fit:getComputedStyle(image).objectFit, crop:getComputedStyle(image).objectPosition,
        color:getComputedStyle(face.querySelector(".bzCanvasCardFrontText h3 a")).color,price:getComputedStyle(face.querySelector(".bzCanvasCardFrontPrice")).color};
    });
    assert.deepEqual(front,{fills:true,clip:"50%",fit:"cover",crop:"50% 0%",color:"rgb(20, 42, 70)",price:"rgb(169, 40, 69)"});
    assert.equal(await first.getByRole("combobox").count(),0);
    if(width>600)await first.hover();else await first.tap({position:{x:16,y:16}});
    assert.equal(await first.getAttribute("data-back"),"true");
    assert.equal(await first.locator(".bzCanvasCardBack").evaluate(el=>getComputedStyle(el).animationName),width>600?"bzCanvasFlipVertical":"none");
    assert.equal(await first.getByRole("button",{name:/show options|show product/i}).count(),0);
    const variant=first.getByRole("combobox",{name:"Size — Karak Chai Blend"});
    const add=first.getByRole("button",{name:"Add Karak Chai Blend to bag"});
    assert.ok(await add.isDisabled());
    assert.equal(await variant.locator('option[value="small"]').evaluate(o=>o.disabled),true);
    await variant.focus();
    await variant.selectOption("large");
    if(width>600){
      await shop.mouse.move(0,0);
      await shop.waitForFunction(()=>document.querySelector(".bzCanvasCardGrid article").dataset.back==="false");
      assert.equal(await first.getByRole("combobox").count(),0);
      await first.hover();
      assert.equal(await variant.inputValue(),"large");
      await first.locator(".bzCanvasCardBack").evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
      const space=await first.evaluate(el=>{
        const select=el.querySelector(".bzCanvasCardBack select").getBoundingClientRect();
        const add=el.querySelector(".bzCanvasCardBack .bzCanvasCardActions button").getBoundingClientRect();
        return add.top-select.bottom;
      });
      assert.ok(space>=6);
    }
    assert.equal(await add.textContent(),width>600?"+":"Buy this tea");
    await first.getByRole("link",{name:"View details",exact:true}).waitFor();
    const backFace=first.locator(".bzCanvasCardBack");
    const share=backFace.getByRole("button",{name:"Share",exact:true});
    const details=backFace.getByRole("link",{name:"View details",exact:true});
    for(const el of [variant,add,details,share]){
      await el.scrollIntoViewIfNeeded();
      assert.equal(await el.evaluate(el=>{
        const face=el.closest(".bzCanvasCardFace"),back=el.closest(".bzCanvasCardBack");
        const viewport=el.closest(".bzCanvasCardFaceScroll")||el.closest(".bzCanvasCardFrame");
        const frame=viewport.getBoundingClientRect(),circle=face.getBoundingClientRect(),r=circle.width/2;
        const {left,top,right,bottom}=el.getBoundingClientRect();
        return !!back&&Math.abs(circle.width-circle.height)<1&&top>=frame.top-1&&bottom<=frame.bottom+1&&
          [left,right].every(x=>[top,bottom].every(y=>Math.hypot(x-circle.left-r,y-circle.top-r)<=r+1));
      }),true);
    }
    assert.equal(await first.locator(":scope > .bzCanvasShare").count(),0);
    assert.equal(await first.locator(".bzCanvasCardBack").getAttribute("data-photo"),"true");
    if(width>600)await share.hover();else await share.tap();
    await first.getByRole("link",{name:"WhatsApp",exact:true}).waitFor();
    const shareLayout=await first.locator(".bzCanvasShareMenu").evaluate(el=>({
      scrollbar:getComputedStyle(el).scrollbarWidth,
      transparent:getComputedStyle(el).backgroundColor,
      below:el.getBoundingClientRect().top>=el.previousElementSibling.getBoundingClientRect().bottom,
      whatsapp:getComputedStyle(el.querySelector('[data-channel="whatsapp"] svg')).fill,
      instagram:el.querySelector('[data-channel="instagram"] linearGradient')?.children.length,
    }));
    assert.deepEqual(shareLayout,{scrollbar:"none",transparent:"rgba(0, 0, 0, 0)",below:true,whatsapp:"rgb(37, 211, 102)",instagram:4});
    await ctx.grantPermissions(["clipboard-read","clipboard-write"],{origin:"https://canvas.example"});
    await first.getByRole("button",{name:"Instagram",exact:true}).click();
    await first.getByRole("status").getByText("Link copied. Paste it in Instagram.").waitFor();
    assert.match(await shop.evaluate(()=>navigator.clipboard.readText()),/products\/1/);
    await add.click();
    await shop.getByRole("button",{name:"Bag (1)",exact:true}).waitFor();
    await shop.getByRole("button",{name:"Bag (1)",exact:true}).click();
    const cart=shop.getByRole("dialog",{name:"Shopping bag"});
    await cart.getByRole("heading",{name:"Tea basket (1)"}).waitFor();
    assert.equal(await cart.getAttribute("data-mode"),"bag");
    assert.equal(await cart.getByRole("region",{name:"Announcement",exact:true}).count(),0);
    assert.equal(await cart.evaluate(el=>el.parentElement.dataset.cartDisplay),width>600?"right-drawer":"left-drawer");
    if(width>600){const rect=await cart.boundingBox();assert.ok(Math.abs(rect.x+rect.width-width)<2&&rect.x>0);}
    assert.match(await cart.locator(".bzCanvasStyledBlock").evaluate(el=>getComputedStyle(el).backgroundImage),/rgb\(33, 51, 85\)/);
    assert.equal(await cart.locator(".bzCanvasStyledBlock").getAttribute("data-canvas-hover"),"wipe");
    const region=cart.locator(".bzCanvasSectionComposition");
    assert.equal(await region.getAttribute("data-composition"),"right");
    assert.equal(await region.locator(".bzRichContent :is(b,strong)").textContent(),"Small batch tea");
    const photo=await region.locator(".bzCanvasSectionPhoto").boundingBox(),copy=await region.locator(".bzCanvasSectionCopy").boundingBox();
    if(width>600)assert.ok(photo.x>=copy.x+copy.width);
    else assert.ok(copy.y>=photo.y+photo.height);
    assert.equal(await cart.getByText("Amount",{exact:true}).count(),0);
    const cartSummary=cart.locator(".bzCanvasCartSummary"),qty=cartSummary.locator("[data-summary-row=quantity] dd");
    assert.match(await cartSummary.evaluate(el=>getComputedStyle(el).backgroundImage),/rgb\(48, 36, 59\)/);
    assert.deepEqual(await cartSummary.locator("[data-summary-row]").evaluateAll(els=>els.map(el=>el.dataset.summaryRow)),["tax","subtotal","shipping","quantity","total"]);
    assert.equal(await qty.textContent(),"1");
    const amount=await cartSummary.locator("[data-summary-row=total] dd").textContent();
    await cart.getByRole("button",{name:"Increase quantity",exact:true}).click();
    assert.equal(await qty.textContent(),"2");
    assert.notEqual(await cartSummary.locator("[data-summary-row=total] dd").textContent(),amount);
    await cart.getByRole("button",{name:/^(checkout|continue to shipping)$/i}).click();
    await shop.getByRole("dialog",{name:"Checkout",exact:true}).getByRole("region",{name:"Announcement",exact:true}).waitFor();
    assert.equal(await shop.locator(".bzCanvasCartSummary").count(),0);

    const fullPageLayout=JSON.parse(brand.homepage.layout);
    fullPageLayout.canvas.cart.layout="page";fullPageLayout.canvas.cart.summary="right";fullPageLayout.canvas.cart.sticky=true;
    brand.homepage.layout=JSON.stringify(fullPageLayout);
    const full=await ctx.newPage();full.on("pageerror",e=>errors.push(e.message));
    await load(full,"/store/canvas-test");
    await full.getByRole("button",{name:/^Bag \(/}).click();
    const fullCart=full.getByRole("dialog",{name:"Shopping bag"});
    await fullCart.waitFor();
    assert.equal(await fullCart.getAttribute("data-summary"),"right");
    const fullItem=await fullCart.locator(".bzCheckoutMain").boundingBox(),fullSummary=await fullCart.locator(".bzCanvasCartSummary").boundingBox();
    if(width>600)assert.ok(fullSummary.x>fullItem.x+fullItem.width);
    else assert.ok(fullSummary.y>=fullItem.y+fullItem.height);
    await full.close();

    await exit.click();await launcher.waitFor();
    await launcher.click();await toolbox.getByRole("button",{name:"Text",exact:true}).click();await exit.click();
    await prompt.getByRole("button",{name:"Discard edits"}).click();await launcher.waitFor();
    await launcher.click();
    const templates=canvas.getByRole("button",{name:"Business Templates",exact:true});
    const gallery=canvas.getByRole("dialog",{name:"Business Templates",exact:true});
    await templates.click();
    await gallery.getByRole("combobox",{name:"Category"}).selectOption("Grocery");
    await gallery.getByRole("tab",{name:/^Gold/}).click();
    const paid=gallery.locator("article").filter({hasText:"Velvet Vault"});
    assert.equal(await paid.getByRole("button",{name:"Use in Canvas"}).count(),0);
    await paid.getByRole("button",{name:/Request/}).click();
    await paid.getByRole("button",{name:"Request pending"}).waitFor();
    await gallery.getByRole("tab",{name:/^Basic/}).click();
    const free=gallery.locator("article").filter({hasText:"Pantry Market"}).getByRole("button",{name:"Use in Canvas"});
    await free.click();
    await gallery.waitFor({state:"hidden"});
    assert.equal(publishes,1,"choosing a template must not write the live store");
    const draftHero=stage.locator(".bzCanvasHeroBlock");
    await draftHero.waitFor();
    assert.equal(await draftHero.locator(".bzCanvasHeroFront").getAttribute("data-composition"),"left");
    await canvas.getByRole("button",{name:"Undo",exact:true}).click();
    await stage.getByRole("heading",{name:"Canvas test hero"}).waitFor();
    await templates.click();await free.click();
    await draftHero.click();
    await props.getByLabel("Title",{exact:true}).fill("Handpicked for your pantry");
    await canvas.getByRole("button",{name:"Publish design",exact:true}).click();
    await canvas.getByText("Store design published.",{exact:true}).waitFor();
    assert.equal(publishes,2);
    const themed=await ctx.newPage();themed.on("pageerror",e=>errors.push(e.message));
    await load(themed,"/store/canvas-test");
    await themed.getByRole("heading",{name:"Handpicked for your pantry"}).waitFor();
    assert.equal(await themed.locator(".bzCanvasHeroFront").getAttribute("data-composition"),"left");
    assert.equal(await themed.locator(".bzCanvasCardGrid article").count(),9,"template uses the real catalog only");
    assert.equal(await themed.locator(".bzCanvasHeroFront").evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length),width>600?2:1);
    await themed.close();
    await stage.getByRole("heading",{name:"Shop the collection",exact:true}).click();
    const csv=props.getByLabel("Choose product CSV",{exact:true});
    const uploadCsv=props.getByRole("button",{name:"Upload CSV",exact:true});
    assert.equal(await uploadCsv.isDisabled(),true);
    const csvHeader="name,category,price,stock,weightKg,shippingCharge,sku,variants,netQuantity,netUnit,published";
    const file=(name,data)=>({name,mimeType:"text/csv",buffer:Buffer.from(csvHeader+"\n"+data+"\n")});
    await csv.setInputFiles(file("products.csv",'Imported Assam,Tea,900,8,0.2,0,ASSAM,"Ruby Red, Nude Pink, Coral",,,true'));
    await props.getByText("1 product ready: Imported Assam",{exact:true}).waitFor();
    await props.getByText("Review stock split for 1 product",{exact:true}).click();
    await props.getByText(/Ruby Red \(3\).*Nude Pink \(3\).*Coral \(2\)/).waitFor();
    assert.equal(csvImports,0);
    await uploadCsv.click();await props.getByText("1 product imported.",{exact:true}).waitFor();
    await stage.getByRole("article",{name:"Imported Assam",exact:true}).waitFor();
    assert.equal(csvImports,1);

    const productPage=await ctx.newPage();productPage.on("pageerror",e=>errors.push(e.message));
    await load(productPage,"/admin#products");
    await productPage.getByRole("heading",{name:"Add a product",exact:true}).waitFor();
    const productImport=productPage.getByRole("group",{name:"Bulk product import",exact:true});
    const productCsv=productImport.getByLabel("Choose product CSV",{exact:true});
    const productUpload=productImport.getByRole("button",{name:"Upload CSV",exact:true});
    await productCsv.setInputFiles(file("bad.csv",'Imported lipstick,Cosmetics,300,8,0.05,0,LIP,[broken,12,pcs,false'));
    await productImport.getByRole("alert").getByText(/CSV row 2, variants: invalid JSON/).waitFor();
    assert.equal(await productUpload.isDisabled(),true);
    assert.equal(csvImports,1);
    await productCsv.setInputFiles(file("good.csv",'Imported lipstick,Cosmetics,300,8,0.05,0,LIP,"Ruby Red, Nude Pink, Coral",12,pcs,false'));
    await productImport.getByText("1 product ready: Imported lipstick",{exact:true}).waitFor();
    await productUpload.click();
    await productImport.getByText("1 product imported.",{exact:true}).waitFor();
    assert.equal(csvImports,2);
    await productPage.close();

    await toolbox.getByRole("button",{name:"Product shelf",exact:true}).click();
    await props.getByLabel("Title",{exact:true}).fill("Featured teas");
    assert.equal(await props.getByLabel("Display",{exact:true}).inputValue(),"grid","New shelves expand as grids by default");
    await props.getByLabel("Display",{exact:true}).selectOption("rail");
    await props.getByLabel("Products to show",{exact:true}).selectOption("category");
    await props.getByLabel("Shelf category",{exact:true}).selectOption("Tea");
    await props.getByLabel("Desktop columns",{exact:true}).fill("3");
    await props.getByLabel("Maximum products",{exact:true}).fill("5");
    await props.getByLabel("Quick look button on product cards",{exact:true}).check();
    await props.getByLabel("Customize Quick Look for this shelf",{exact:true}).check();
    await props.getByLabel("Shelf Quick Look visibility",{exact:true}).selectOption("hover");
    await props.getByLabel("Shelf Quick Look style",{exact:true}).selectOption("glass");
    await props.getByLabel("Shelf Quick Look placement",{exact:true}).selectOption("image");
    await props.getByLabel("Shelf Quick Look button text",{exact:true}).pressSequentially("Peek inside");
    const shelf=stage.getByRole("region",{name:"Featured teas",exact:true});
    await shelf.getByRole("article").first().waitFor();assert.equal(await shelf.getByRole("article").count(),5);
    await toolbox.getByRole("button",{name:"Shopping tiles",exact:true}).click();
    await props.getByLabel("Add starter tiles",{exact:true}).selectOption("category");
    await props.locator("summary").getByText("Tea",{exact:true}).click();
    await props.getByLabel("Coupon code to show",{exact:true}).fill("TEA10");
    await props.getByLabel("Tile description",{exact:true}).fill("Explore our tea collection");
    await stage.getByRole("heading",{name:"Shop by category",exact:true}).waitFor();
    await toolbox.getByRole("button",{name:"Store menu",exact:true}).click();
    await props.getByLabel("Category dropdown layout",{exact:true}).selectOption("wide");
    await props.getByRole("button",{name:"+ Add dropdown",exact:true}).click();
    const group=props.locator("fieldset.menuEditorRow").filter({has:page.locator(".menuEditorChildren")}).last();
    await group.getByLabel("Display name").first().fill("Discover");
    await group.getByRole("button",{name:"+ Add submenu link",exact:true}).click();
    const sub=group.locator("fieldset.menuEditorRow");
    await sub.getByLabel("Display name").fill("Browse tea category");
    await sub.getByLabel("Opens",{exact:true}).selectOption("category");
    await sub.locator("select").nth(1).selectOption("Tea");

    await canvas.getByRole("button",{name:"Preview",exact:true}).click();
    const previewQuick=shelf.getByRole("button",{name:/^Peek inside at /}).first();
    if(width>650)await shelf.getByRole("article").first().hover();
    await previewQuick.click();
    const pq=canvas.getByRole("dialog");
    await pq.getByText("Preview only. No product is added to a real cart.").waitFor();
    await pq.getByRole("button",{name:"Close",exact:true}).click();
    await canvas.getByRole("button",{name:"Back to editing",exact:true}).click();
    await toolbox.getByRole("button",{name:"Sign In / Sign Up",exact:true}).click();
    await props.getByLabel("Presentation",{exact:true}).selectOption("page");
    await props.getByLabel("Heading",{exact:true}).fill("Welcome to Tea Club");
    const accountScreen=stage.getByRole("region",{name:"Sign In design preview"});
    await accountScreen.getByRole("heading",{name:"Welcome to Tea Club"}).waitFor();
    assert.equal(await accountScreen.getAttribute("data-presentation"),"page");
    assert.equal(await accountScreen.getByLabel("Email",{exact:true}).isDisabled(),true);
    await props.getByRole("button",{name:"Sign Up",exact:true}).click();
    await props.getByLabel("Heading",{exact:true}).fill("Join Tea Club");
    const signUpPreview=stage.getByRole("region",{name:"Sign Up design preview"});
    await signUpPreview.getByRole("heading",{name:"Join Tea Club"}).waitFor();
    assert.equal(await signUpPreview.getAttribute("data-presentation"),"popup");
    await canvas.getByRole("button",{name:"Publish design",exact:true}).click();
    await page.waitForFunction(()=>document.body.textContent.includes("Store design published."));
    assert.equal(publishes,3);
    const retail=await ctx.newPage();retail.on("pageerror",e=>errors.push(e.message));
    await load(retail,"/store/canvas-test");
    const rail=retail.getByRole("region",{name:"Featured teas",exact:true});
    assert.equal(await rail.evaluate(el=>getComputedStyle(el).scrollbarWidth),"none");
    await rail.getByRole("article").first().waitFor();assert.equal(await rail.getByRole("article").count(),5);
    await retail.getByRole("button",{name:"Next in Featured teas",exact:true}).click();
    await rail.evaluate(el=>new Promise((resolve,reject)=>{const wait=()=>{if(el.scrollLeft>1)resolve();else requestAnimationFrame(wait);};wait();setTimeout(()=>reject(Error("Rail did not scroll")),3500);}));
    const styledQuick=rail.getByRole("button",{name:/^Peek inside at /}).nth(2);
    const styledCard=rail.getByRole("article").nth(2);
    assert.equal(await styledQuick.evaluate(el=>getComputedStyle(el).opacity),width>650?"0":"1");
    if(width>650){
      await styledCard.hover();
      assert.equal(await styledQuick.evaluate(el=>getComputedStyle(el).opacity),"1");
      await retail.mouse.move(0,0);
      await styledQuick.focus();
      assert.equal(await styledQuick.evaluate(el=>getComputedStyle(el).opacity),"1");
      await styledCard.hover();
    }
    assert.match(await styledQuick.evaluate(el=>getComputedStyle(el).backdropFilter),/blur\(9px\)/);
    assert.equal(await styledQuick.getAttribute("data-placement"),"image");
    await styledQuick.click();
    const quick=retail.getByRole("dialog");
    await quick.getByRole("button",{name:"Close",exact:true}).click();
    const tile=retail.locator(".bzCanvasRetailTile").filter({has:retail.getByRole("heading",{name:"Tea",exact:true})});
    assert.equal(await tile.getByText("TEA10",{exact:true}).count(),1);
    assert.equal(new URL(await tile.getByRole("link",{name:"Explore",exact:true}).getAttribute("href")).searchParams.get("category"),"Tea");
    const rnav=retail.getByRole("navigation",{name:"Store navigation"});
    const toggle=rnav.getByRole("button",{name:"Menu"});
    if(await toggle.isVisible())await toggle.click();
    await rnav.locator("summary").filter({hasText:"Discover"}).click();
    const mega=rnav.locator(".shopMenuDropdown[data-mega=true]");
    await mega.getByRole("link",{name:"Browse tea category",exact:true}).waitFor();
    await retail.waitForFunction(()=>{
      const el=document.querySelector(".shopMenuGroup[open] .shopMenuDropdown[data-mega=true]");
      if(!el)return false;
      const b=el.getBoundingClientRect();return b.x>=-1&&b.right<=innerWidth+1;
    });
    await retail.close();
    await toolbox.getByRole("button",{name:"Panel",exact:true}).click();
    await props.getByLabel("Title",{exact:true}).fill("Feature panel");
    await props.getByLabel("Panel layout",{exact:true}).selectOption("row");
    const panel=stage.getByRole("region",{name:"Feature panel",exact:true});
    if(width>600){
      const source=toolbox.getByRole("button",{name:"Button",exact:true});
      const target=panel.getByRole("button",{name:"Add a control inside Feature panel",exact:true});
      await target.scrollIntoViewIfNeeded();await source.dragTo(target);
    }else{
      await panel.getByRole("button",{name:"Add a control inside Feature panel",exact:true}).click();
      await toolbox.getByRole("button",{name:"Button",exact:true}).click();
    }
    await props.getByLabel("Title",{exact:true}).fill("Browse picks control");
    await props.getByRole("button",{name:"Plain",exact:true}).click();
    await props.getByLabel("Button text",{exact:true}).fill("Browse picks");
    await panel.locator('[data-variant="plain"]').getByText("Browse picks",{exact:true}).waitFor();
    await props.getByRole("button",{name:"Dropdown",exact:true}).click();
    await props.getByRole("button",{name:"Add menu link",exact:true}).click();
    await props.getByLabel("Menu item 1 label",{exact:true}).fill("Shop all teas");
    await props.getByLabel("Menu item 1 URL",{exact:true}).fill("#catalog");
    await props.getByLabel("Menu item 1 URL",{exact:true}).blur();
    await controlsBar.getByRole("button",{name:"Panel · Feature panel",exact:true}).click();
    if(width<900) await canvas.getByRole("button",{name:"Close Properties",exact:true}).click();
    await toolbox.getByRole("button",{name:"Panel",exact:true}).click();
    await props.getByLabel("Title",{exact:true}).fill("Inner panel");
    await toolbox.getByRole("button",{name:"Text",exact:true}).click();
    await props.getByLabel("Title",{exact:true}).fill("Nested text");
    const placement=props.getByLabel("Place control inside",{exact:true});
    await placement.selectOption("");
    assert.equal(await panel.getByRole("heading",{name:"Nested text",exact:true}).count(),0);
    await placement.selectOption({label:"Inner panel"});
    await panel.getByRole("region",{name:"Inner panel",exact:true}).getByRole("heading",{name:"Nested text",exact:true}).waitFor();
    const controlGroup=controlsBar.locator("li").filter({has:page.getByRole("button",{name:"Panel · Feature panel",exact:true})}).first();
    const innerGroup=controlGroup.locator("ul li").filter({has:page.getByRole("button",{name:"Panel · Inner panel",exact:true})}).first();
    const nestedControl=innerGroup.locator("ul").getByRole("button",{name:"Text · Nested text",exact:true});
    await controlsBar.getByRole("button",{name:"Panel · Feature panel",exact:true}).click();
    await nestedControl.click();
    assert.equal(await nestedControl.getAttribute("aria-pressed"),"true");
    assert.equal(await props.getByLabel("Title",{exact:true}).inputValue(),"Nested text");
    if(width<900){
      assert.equal(await props.getAttribute("data-docked"),"true","Choosing a control on mobile opens Properties");
      await canvas.getByRole("button",{name:"Close Properties",exact:true}).click();
    }
    const chooseFeaturePanel=async()=>{
      await controlsBar.getByRole("button",{name:"Panel · Feature panel",exact:true}).click();
      if(width<900)await canvas.getByRole("button",{name:"Close Properties",exact:true}).click();
    };
    await chooseFeaturePanel();
    await toolbox.getByRole("button",{name:"Product shelf",exact:true}).click();
    await props.getByLabel("Title",{exact:true}).fill("Most Selling");
    await props.getByLabel("Products to show",{exact:true}).selectOption("tag");
    await props.getByLabel("Product tag",{exact:true}).selectOption({label:"Most Selling"});
    await props.getByLabel("Maximum products",{exact:true}).fill("2");
    await props.getByRole("button",{name:"Ribbon",exact:true}).click();
    await props.getByLabel("Badge text for this section",{exact:true}).fill("Customer favourite");
    await props.getByLabel("Promotion position",{exact:true}).selectOption("top-start");
    await props.getByText("3 matching products · showing 2",{exact:true}).waitFor();
    const taggedDraft=panel.getByRole("region",{name:"Most Selling",exact:true});
    assert.equal(await taggedDraft.locator(".bzCanvasShelfBadge[data-badge-style=ribbon]").count(),2);
    await chooseFeaturePanel();
    await toolbox.getByRole("button",{name:"Product shelf",exact:true}).click();
    await props.getByLabel("Title",{exact:true}).fill("In Demand");
    await props.getByLabel("Products to show",{exact:true}).selectOption("tag");
    await props.getByLabel("Product tag",{exact:true}).selectOption({label:"In Demand"});
    await props.getByRole("button",{name:"Stamp",exact:true}).click();
    await props.getByLabel("Promotion content",{exact:true}).selectOption("percent");
    await props.getByLabel("Promotion position",{exact:true}).selectOption("below");
    await panel.getByRole("region",{name:"In Demand",exact:true}).getByText("29% OFF",{exact:true}).waitFor();

    await canvas.getByRole("button",{name:"Publish design",exact:true}).click();
    await page.waitForFunction(()=>document.body.textContent.includes("Store design published."));
    assert.equal(publishes,4);
    const controls=await ctx.newPage();controls.on("pageerror",e=>errors.push(e.message));
    await load(controls,"/store/canvas-test");
    const livePanel=controls.getByRole("region",{name:"Feature panel",exact:true});
    await livePanel.getByRole("region",{name:"Inner panel",exact:true}).getByRole("heading",{name:"Nested text",exact:true}).waitFor();
    const taggedLive=livePanel.getByRole("region",{name:"Most Selling",exact:true});
    const demandLive=livePanel.getByRole("region",{name:"In Demand",exact:true});
    assert.deepEqual(await taggedLive.getByRole("article").evaluateAll(els=>els.map(el=>el.getAttribute("aria-label"))),["Tea 5","Tea 1"]);
    assert.deepEqual(await taggedLive.locator(".bzCanvasShelfBadge").evaluateAll(els=>els.map(el=>[el.dataset.badgeStyle,el.dataset.badgePosition,el.textContent.trim()])),[["ribbon","top-start","Customer favourite"],["ribbon","top-start","Customer favourite"]]);
    assert.equal(await demandLive.getByRole("article",{name:"Tea 2",exact:true}).count(),1);
    await demandLive.locator('.bzCanvasShelfBadge[data-badge-style="stamp"][data-badge-position="below"]').getByText("29% OFF",{exact:true}).waitFor();
    assert.equal(await demandLive.locator(".bzCanvasShelfBadge").evaluate(el=>getComputedStyle(el).borderTopStyle),"dotted");

    const children=livePanel.locator(".bzCanvasPanelChildren").first();
    assert.equal(await children.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length),width>650?2:1);
    const button=livePanel.getByRole("button",{name:"Browse picks",exact:true});
    await button.click();
    assert.equal(await livePanel.getByRole("link",{name:"Shop all teas",exact:true}).getAttribute("href"),"#catalog");
    await controls.keyboard.press("Escape");
    await controls.close();

    const authStore=await ctx.newPage();authStore.on("pageerror",e=>errors.push(e.message));
    await authStore.addInitScript(()=>{window.NATUR_WALA_FIREBASE_API_KEY="synthetic-ui-key";});
    await load(authStore,"/store/canvas-test");
    const signIn=authStore.getByRole("button",{name:"Sign In",exact:true});
    await signIn.click();
    const signInScreen=authStore.getByRole("dialog",{name:"Sign in",exact:true});
    await signInScreen.getByRole("heading",{name:"Welcome to Tea Club"}).waitFor();
    assert.equal(Math.round((await signInScreen.boundingBox()).width),width);
    assert.equal(await signInScreen.getByLabel("Password",{exact:true}).getAttribute("autocomplete"),"current-password");
    await signInScreen.getByRole("button",{name:"Create customer account"}).click();
    const signup=authStore.getByRole("dialog",{name:"Sign up",exact:true});
    await signup.getByRole("heading",{name:"Join Tea Club"}).waitFor();
    assert.ok((await signup.boundingBox()).width<width);
    assert.equal(await signup.getByLabel("Password",{exact:true}).getAttribute("minlength"),"12");
    await signup.getByRole("button",{name:"Close popup"}).click();
    assert.equal(await authStore.getByRole("dialog").count(),0);
    await authStore.close();


    // Load a saved free-placement design that previously scrolled within a
    // short slot. Edit a real shelf, then check both Studio and storefront.
    const sizeLayout=JSON.parse(brand.homepage.layout);
    sizeLayout.canvas.pages.home={layout:"free",blocks:[
      {id:"control-size-panel",type:"panel",label:"Auto-size panel",left:0,width:100,top:0,height:24,panel:{mode:"free"}},
      {id:"control-size-shelf",type:"shelf",label:"Auto-size shelf",parent:"control-size-panel",left:0,width:60,top:0,height:24,shelf:{view:"grid",source:"all",desktop:2,mobile:1,limit:1}},
      {id:"control-size-aside",type:"text",label:"Beside shelf",parent:"control-size-panel",left:60,width:40,top:0,height:24,text:"Side-by-side controls stay in place."},
      {id:"control-size-gallery",type:"gallery",label:"Gallery below shelf",parent:"control-size-panel",left:0,width:100,top:100,height:24,images:Array.from({length:6},()=>({url:"https://canvas.example/assets/cover.svg",alt:"Tea photo"}))},
      {id:"control-size-footer",type:"text",label:"Text after panel",left:0,width:100,top:125,height:24,text:"This follows the full panel height."},
    ]};
    brand.homepage.layout=JSON.stringify(canonical(sizeLayout));
    const sizeEditor=await ctx.newPage();sizeEditor.setDefaultTimeout(8500);sizeEditor.on("pageerror",e=>errors.push(e.message));sizeEditor.on("dialog",d=>d.accept());
    await sizeEditor.addInitScript(data=>{window.__canvasFixtureBrand=data;},brand);
    await load(sizeEditor,"/admin#launchStudio");
    await sizeEditor.locator(".bzCanvasLaunchCard").getByRole("button",{name:"Launch Studio",exact:true}).click();
    const sizeStudio=sizeEditor.getByRole("main",{name:"Buildzy Canvas"});
    if(width<650)await sizeStudio.getByRole("button",{name:"Mobile",exact:true}).click();
    const sizeStage=sizeStudio.getByRole("region",{name:"Page canvas"});
    const shelfBlock=sizeStage.locator('[data-control-id="control-size-shelf"]');
    await shelfBlock.getByRole("article").first().waitFor();
    const beforeHeight=(await shelfBlock.boundingBox()).height;
    const beforeGallery=await sizeStage.locator('[data-control-id="control-size-gallery"]').evaluate(e=>e.offsetTop);
    await sizeStudio.getByRole("button",{name:"Product shelf · Auto-size shelf",exact:true}).click();
    const limit=sizeStudio.getByLabel("Maximum products",{exact:true});
    await limit.fill("8");
    await shelfBlock.getByRole("article").nth(7).waitFor();
    assert.ok((await shelfBlock.boundingBox()).height>beforeHeight+100);
    if(width>650)await sizeEditor.waitForFunction(old=>document.querySelector('[data-control-id="control-size-gallery"]').offsetTop>old+100,beforeGallery);
    const verifySizing=async(root,isDesktop)=>{
      await root.getByRole("heading",{name:"Text after panel",exact:true}).waitFor();
      const layout=await root.evaluate(el=>{
        const byTitle=t=>Array.from(el.querySelectorAll("h2")).find(h=>h.textContent===t)?.closest("[data-canvas-slot]");
        const shelf=byTitle("Auto-size shelf"),side=byTitle("Beside shelf"),gallery=byTitle("Gallery below shelf"),panel=byTitle("Auto-size panel"),text=byTitle("Text after panel");
        const r=x=>x.getBoundingClientRect();
        const boxes=[shelf,gallery,panel,text];
        return {
          fits:boxes.every(x=>getComputedStyle(x).overflowY==="visible"&&x.scrollHeight<=x.clientHeight+1),
          shelfIncludesLast:r(shelf).bottom>=r(shelf.querySelector(".bzCanvasRetailTrack").lastElementChild).bottom,
          galleryBelow:r(gallery).top>=Math.max(r(shelf).bottom,r(side).bottom),
          panelIncludesGallery:r(panel).bottom>=r(gallery).bottom,
          textBelow:r(text).top>=r(panel).bottom,
          asideAtSameTop:Math.abs(r(shelf).top-r(side).top)<1,
          galleryImages:gallery.querySelectorAll("img").length,
        };
      });
      assert.deepEqual(layout,{fits:true,shelfIncludesLast:true,galleryBelow:true,panelIncludesGallery:true,textBelow:true,asideAtSameTop:isDesktop,galleryImages:6});
    };
    await verifySizing(sizeStage,width>650);
    await limit.fill("1");
    await sizeEditor.waitForFunction(h=>document.querySelector('[data-control-id="control-size-shelf"]').offsetHeight<=h+1,beforeHeight);
    await limit.fill("8");
    if(width<650)await sizeStudio.getByRole("button",{name:"Close Properties",exact:true}).click();
    await sizeStudio.getByRole("button",{name:"Publish design",exact:true}).click();
    await sizeEditor.waitForFunction(()=>document.body.textContent.includes("Store design published."));
    assert.equal(publishes,5);
    await sizeEditor.close();
    const sizeLive=await ctx.newPage();sizeLive.setDefaultTimeout(8500);sizeLive.on("pageerror",e=>errors.push(e.message));
    await load(sizeLive,"/store/canvas-test");
    const livePage=sizeLive.locator(".bzCanvasPublishedPage").first();
    await livePage.getByRole("region",{name:"Auto-size shelf"}).getByRole("article").nth(7).waitFor();
    await verifySizing(livePage,width>650);
    if(width>650){
      await sizeLive.setViewportSize({width:620,height:900});
      await verifySizing(livePage,false);
      await sizeLive.setViewportSize({width,height:900});
      await sizeLive.waitForFunction(()=>parseInt(document.querySelector(".bzCanvasPublishedPage").style.getPropertyValue("--bz-canvas-content-height"))>125);
      await verifySizing(livePage,true);
    }
    await sizeLive.close();

    // Save a named card snapshot, change the editor, then apply the original
    // snapshot from the Toolbox and verify storefront-wide card rendering.
    brand.homepage.advancedStore={...brand.homepage.advancedStore,wishlist:{enabled:true,page:true}};
    const cardEditor=await ctx.newPage();cardEditor.setDefaultTimeout(8500);cardEditor.on("pageerror",e=>errors.push(e.message));cardEditor.on("dialog",d=>d.accept());
    await cardEditor.addInitScript(data=>{window.__canvasFixtureBrand=data;},brand);
    await load(cardEditor,"/admin#launchStudio");
    await cardEditor.locator(".bzCanvasLaunchCard").getByRole("button",{name:"Launch Studio",exact:true}).click();
    const cardStudio=cardEditor.getByRole("main",{name:"Buildzy Canvas"});
    const savedToolbox=cardStudio.getByRole("complementary",{name:"Toolbox",exact:true}),cardProps=cardStudio.getByRole("complementary",{name:"Properties"});
    await savedToolbox.getByRole("button",{name:"Product card",exact:true}).click();
    await cardProps.getByLabel("Shape",{exact:true}).selectOption("circle");
    await cardProps.getByLabel("Card template name",{exact:true}).fill("Round tea cards");
    await cardProps.getByRole("button",{name:"Save card template",exact:true}).click();
    const savedCard=savedToolbox.getByRole("button",{name:"Apply Round tea cards to all product cards",exact:true});
    await savedCard.waitFor();
    await cardProps.getByLabel("Shape",{exact:true}).selectOption("square");
    await savedCard.click();
    assert.equal(await cardProps.getByLabel("Shape",{exact:true}).inputValue(),"circle");
    assert.equal(await savedCard.getAttribute("aria-pressed"),"true");
    await cardStudio.getByRole("button",{name:"Publish design",exact:true}).click();
    await cardEditor.waitForFunction(()=>document.body.textContent.includes("Store design published."));
    assert.equal(publishes,6);
    await cardEditor.close();
    const templateLive=await ctx.newPage();templateLive.setDefaultTimeout(8500);templateLive.on("pageerror",e=>errors.push(e.message));
    await templateLive.addInitScript(()=>{localStorage.setItem("buildzy.wishlist."+location.origin+".canvas-test","[1]");});
    await load(templateLive,"/store/canvas-test");
    const storeCards=templateLive.getByRole("region",{name:"Auto-size shelf"}).getByRole("article");
    await storeCards.first().waitFor();
    assert.ok((await storeCards.evaluateAll(cards=>cards.map(c=>c.dataset.shape))).every(s=>s==="circle"));
    await load(templateLive,"/store/canvas-test?fixtureProduct=1");
    await templateLive.getByRole("region",{name:"Suggested products"}).locator("article[data-shape=circle]").first().waitFor();
    await load(templateLive,"/store/canvas-test?wishlist=1");
    await templateLive.getByRole("heading",{name:"My wishlist",exact:true}).waitFor();
    await templateLive.getByRole("article",{name:"Karak Chai Blend",exact:true}).waitFor();
    assert.equal(await templateLive.getByRole("article",{name:"Karak Chai Blend",exact:true}).getAttribute("data-shape"),"circle");
    await templateLive.close();

    const finderEditor=await ctx.newPage();finderEditor.setDefaultTimeout(8500);finderEditor.on("pageerror",e=>errors.push(e.message));finderEditor.on("dialog",d=>d.accept());
    await finderEditor.addInitScript(data=>{window.__canvasFixtureBrand=data;},brand);
    await load(finderEditor,"/admin#launchStudio");
    await finderEditor.locator(".bzCanvasLaunchCard").getByRole("button",{name:"Launch Studio",exact:true}).click();
    const finderStudio=finderEditor.getByRole("main",{name:"Buildzy Canvas"}),finderToolbox=finderStudio.getByRole("complementary",{name:"Toolbox",exact:true});
    await finderToolbox.getByRole("button",{name:"Product Finder",exact:true}).click();
    const finderProps=finderStudio.getByRole("complementary",{name:"Properties"});
    await finderProps.getByLabel("Finder question",{exact:true}).fill("What kind of tea do you want?");
    const addAnswer=finderProps.getByRole("button",{name:"Add finder answer",exact:true});
    await addAnswer.click();
    await finderProps.getByLabel("Answer 1 label",{exact:true}).fill("A specific tea");
    await finderProps.getByLabel("Answer 1 destination",{exact:true}).selectOption("product");
    await finderProps.getByLabel("Answer 1 product",{exact:true}).selectOption("1");
    await finderProps.getByLabel("Answer 1 link text",{exact:true}).fill("See this tea");
    await addAnswer.click();
    await finderProps.getByLabel("Answer 2 label",{exact:true}).fill("Browse a range");
    await finderProps.getByLabel("Answer 2 destination",{exact:true}).selectOption("shelf");
    await finderProps.getByLabel("Answer 2 shelf",{exact:true}).selectOption("control-size-shelf");
    await finderProps.getByLabel("Answer 2 recommendation title",{exact:true}).fill("Explore the tea shelf");
    await finderStudio.getByRole("button",{name:"Preview",exact:true}).click();
    await finderStudio.getByRole("button",{name:"A specific tea",exact:true}).click();
    await finderStudio.getByRole("link",{name:"See this tea",exact:true}).waitFor();
    await finderStudio.getByRole("button",{name:"Back to editing",exact:true}).click();
    const priorPublishes=publishes;
    await finderStudio.getByRole("button",{name:"Publish design",exact:true}).click();
    await finderEditor.waitForFunction(()=>document.body.textContent.includes("Store design published."));
    assert.equal(publishes,priorPublishes+1);
    await finderEditor.close();
    const finderLive=await ctx.newPage();finderLive.setDefaultTimeout(8500);finderLive.on("pageerror",e=>errors.push(e.message));
    await load(finderLive,"/store/canvas-test");
    const finder=finderLive.getByRole("region",{name:"Find the right product",exact:true});
    await finder.getByRole("heading",{name:"What kind of tea do you want?",exact:true}).waitFor();
    const specific=finder.getByRole("button",{name:"A specific tea",exact:true});
    if(width>600)await specific.press("Enter");else await specific.tap();
    assert.match(await finder.getByRole("link",{name:"See this tea",exact:true}).getAttribute("href"),/\/products\/1$/);
    await finder.getByRole("button",{name:"Start over",exact:true}).click();
    assert.equal(await specific.getAttribute("aria-pressed"),"false");
    await finder.getByRole("button",{name:"Browse a range",exact:true}).click();
    await finder.getByRole("heading",{name:"Explore the tea shelf",exact:true}).waitFor();
    const destination=await finder.getByRole("link",{name:"View recommendation",exact:true}).getAttribute("href");
    assert.equal(await finderLive.locator(destination).count(),1);
    assert.ok(await finder.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await finderLive.close();
    // Compare the installed footer with the one shown in Canvas, without generating or adding a Footer block.
    brand.homepage={...brand.homepage,footerText:"Local blends, made for slow mornings."};
    const openFooterCanvas=async()=>{
      const editor=await ctx.newPage();editor.setDefaultTimeout(8500);editor.on("pageerror",e=>errors.push(e.message));
      await editor.addInitScript(data=>{window.__canvasFixtureBrand=data;},brand);
      await load(editor,"/admin#launchStudio");
      await editor.locator(".bzCanvasLaunchCard").filter({has:editor.getByRole("heading",{name:"Buildzy Canvas",exact:true})}).getByRole("button",{name:"Launch Studio",exact:true}).click();
      const canvas=editor.getByRole("main",{name:"Buildzy Canvas"});
      return [editor,canvas,canvas.locator(".bzVisualStoreFooter")];
    };
    const [legacyEditor,legacyCanvas,legacyFooter]=await openFooterCanvas();
    await legacyFooter.getByText(brand.homepage.footerText,{exact:true}).waitFor();
    await legacyFooter.getByRole("button",{name:"Select store footer",exact:true}).click();
    await legacyCanvas.getByRole("complementary",{name:"Properties"}).getByText(/Footer Designer/).waitFor();
    await legacyCanvas.getByLabel("Page",{exact:true}).selectOption("product");
    await legacyFooter.getByText(brand.homepage.footerText,{exact:true}).waitFor();
    await legacyCanvas.getByLabel("Page",{exact:true}).selectOption("checkout");
    assert.equal(await legacyFooter.count(),0,"Checkout respects its separate Footer toggle");
    await legacyEditor.close();

    brand.homepage.advancedStore={...brand.homepage.advancedStore,footer:{
      enabled:true,columns:3,heading:"Canvas Test footer",description:"Independent tea blends",email:"shop@example.test",phone:"(021) 555-0142",
      background:"#123456",color:"#ffffff",copyright:"Tea shop copyright",track:true,newsletter:true,newsletterTitle:"The tea letter",
      links:[{kind:"link",label:"Brewing notes",url:"https://example.test/notes"},
        {kind:"policy",id:"shipping-policy",label:"Shipping policy",title:"Shipping policy",body:"Local rates",published:true},
        {kind:"policy",id:"draft-policy",label:"Draft policy",title:"Draft policy",body:"Draft",published:false}]
    }};
    const [advancedEditor,advancedCanvas,advancedFooter]=await openFooterCanvas();
    assert.equal(await advancedFooter.locator("footer.bzAdvancedFooter").count(),1);
    await advancedCanvas.getByRole("button",{name:"Mobile",exact:true}).click();
    await advancedFooter.getByRole("heading",{name:"Canvas Test footer",exact:true}).waitFor();
    await advancedFooter.getByText("Shipping policy",{exact:true}).waitFor();
    assert.equal(await advancedFooter.getByText("Draft policy",{exact:true}).count(),0);
    assert.equal(await advancedFooter.locator("a[href]").count(),0,"Preview cannot navigate away");
    assert.equal(await advancedFooter.getByRole("button",{name:"Subscribe",exact:true}).isDisabled(),true);
    assert.equal(await advancedFooter.getByRole("button",{name:"Track order",exact:true}).isDisabled(),true);
    assert.equal(await advancedFooter.locator(".bzFooterColumns").evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length),2);
    await advancedCanvas.getByRole("button",{name:"Preview",exact:true}).click();
    await advancedFooter.getByText("Tea shop copyright",{exact:true}).waitFor();
    assert.equal(await advancedFooter.getByRole("button",{name:"Select store footer",exact:true}).count(),0);
    const footerLive=await ctx.newPage();
    await load(footerLive,"/store/canvas-test");
    const liveFooter=footerLive.locator("footer.bzAdvancedFooter");
    await liveFooter.getByRole("heading",{name:"Canvas Test footer",exact:true}).waitFor();
    assert.equal(await liveFooter.getByRole("link",{name:"Brewing notes",exact:true}).getAttribute("href"),"https://example.test/notes");
    assert.equal(await liveFooter.getByRole("button",{name:"Subscribe",exact:true}).isEnabled(),true);
    assert.equal(await liveFooter.evaluate(el=>getComputedStyle(el).backgroundColor),await advancedFooter.locator("footer").evaluate(el=>getComputedStyle(el).backgroundColor));
    await footerLive.close();await advancedEditor.close();


    assert.deepEqual(errors,[]);
    console.log("Canvas toolbox, properties, header icons, draft and published storefront verified at "+width+"px");
    await ctx.close();
  }
}finally{await browser.close();}
