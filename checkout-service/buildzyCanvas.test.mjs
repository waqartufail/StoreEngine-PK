import {cleanCanvasCardBadge,cleanCanvasShelfPromo} from "./buildzyCanvas.mjs";
import {canvasProductBadges} from "./buildzyCanvas.mjs";
import {customerAuthAppearance,cleanCustomerAuth} from "./customerAuthDesign.mjs";
import {exportCsv,prepareProductCsv,productCsvTemplate} from "../frontend/src/inventoryCsv.js";
import {menuAppearanceStyle} from "./storeMenu.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {route,seed} from "./engine.mjs";
import {canvasProductHasTag,canvasCatalogTags,cleanCanvasShelf,canvasShelfPromotion,canvasChildren,canvasCanPlace,reparentCanvasControl,removeCanvasControl,canvasAnnouncementFor,canvasHeaderSearchIcon,cleanBuildzyCanvas,canvasCardForSlot,canvasCardForEditor,canvasPromo,canvasUrl,canvasLink,moveCanvasBlock,recommendCanvasLogo} from "./buildzyCanvas.mjs";

const control=(id,type="text",values={})=>({id:"control-"+id,type,label:"Hello",...values});

test("visual layout sanitizes stored URLs, duplicate controls, geometry and icon settings",()=>{
 const home={layout:"free",color:"#001122",blocks:[
   control("a","hero",{width:60,left:99,top:140,image:"https://public.example/cover.jpg",media:"javascript:bad",href:"#catalog"}),
   control("a"),control("b","products"),control("c","script"),control("d","gallery",{images:[{url:"https://public.example/gallery.jpg",alt:"Tea"},{url:"data:image/png;base64,a"}]})]};
 const c=cleanBuildzyCanvas({version:1,pages:{home,payment:{blocks:[control("e","products")]},unlisted:{blocks:[]}},header:{icons:{bag:"ShoppingCart",wishlist:"does-not-exist"},custom:{bag:"https://public.example/icon.png"}},card:{shape:"circle",share:["whatsapp","whatsapp","invalid"]}});
 assert.deepEqual(Object.keys(c.pages),["home","payment"]);
 assert.equal(c.pages.home.layout,"free");
 assert.deepEqual(c.pages.home.blocks.map(x=>x.id),["control-a","control-b","control-d"]);
 assert.equal(c.pages.home.blocks[0].left,40);
 assert.equal(c.pages.home.blocks[0].top,140);
 assert.equal(c.pages.home.blocks[0].media,"");
 assert.equal(c.pages.home.blocks[0].href,"#catalog");
 assert.equal(c.pages.home.blocks[2].images.length,1);
 assert.equal(c.pages.payment.blocks.length,0);
 assert.equal(c.header.icons.bag,"ShoppingCart");
 assert.equal(c.header.icons.wishlist,"Heart");
 assert.deepEqual(c.card.share,["whatsapp"]);
 assert.equal(canvasUrl('https://safe.example/a")'),"");
 assert.equal(canvasUrl("https://user:pass@safe.example/"),"");
 assert.equal(canvasLink("//bad.example"),"");
});

test("draft and publish use the tenant's existing revision check and leave another tenant untouched",()=>{
 const p=new URLSearchParams(),state=seed(),brand={slug:"canvas-test",name:"Test",browserTitle:"Test",theme:"royal",homepage:{}};
 const shop={slug:"canvas-test",brand,version:1},other={slug:"other",brand:{...brand,slug:"other",homepage:{}},version:1};
 state.stores.push(shop,other);
 const layout={canvas:{version:1,pages:{home:{blocks:[control("hero","hero",{image:"https://public.example/teacup.png"})]}},card:{shape:"circle",hover:"flip"}}};
 const put=(parts,b,s=shop)=>route(state,parts,p,"PUT",b,s);
 const draft=put(["admin","design-recovery"],{revision:0,draft:{layout},library:[]});
 assert.equal(draft.draft.layout.canvas.card.hover,"flip");
 assert.equal(shop.brand.homepage.layout,undefined);
 assert.throws(()=>put(["admin","design-recovery"],{revision:0,draft:{layout},library:[]}),e=>e.status===409);
 const body={...brand,version:1,homepage:{layout:JSON.stringify(layout)}};
 put(["admin","brand"],body);
 assert.equal(JSON.parse(shop.brand.homepage.layout).canvas.pages.home.blocks[0].type,"hero");
 assert.deepEqual(other.brand.homepage,{});
 assert.throws(()=>put(["admin","brand"],body),e=>e.status===409);
});

test("ordered move is non-mutating and logo recommendations use uploaded dimensions",()=>{
 const a=[control("a","text",{width:80,left:0}),control("b","text",{width:60,left:0})];
 assert.deepEqual(moveCanvasBlock(a,"control-a",2,95).map(x=>[x.id,x.left]),[["control-b",0],["control-a",20]]);
 assert.equal(a[0].left,0);
 const wide=recommendCanvasLogo(460,140,{icons:{bag:"ShoppingCart"}});
 assert.equal(wide.desktop,"left");assert.equal(wide.mobile,"center");assert.equal(wide.showName,false);assert.equal(wide.icons.bag,"ShoppingCart");
 assert.equal(recommendCanvasLogo(100,110).showName,true);
});

test("promo media accepts direct files and only embeds recognized providers",()=>{
 assert.equal(canvasPromo("https://cdn.example/promo.webm").type,"video");
 assert.equal(canvasPromo("https://cdn.example/promo.gif","gif").type,"gif");
 assert.match(canvasPromo("https://youtu.be/dQw4w9WgXcQ").url,/^https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ\?/);
 assert.match(canvasPromo("https://vimeo.com/123456789/abc123").url,/[&?]h=abc123$/);
 assert.equal(canvasPromo("https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ").type,"video");
 assert.equal(canvasPromo("https://www.youtube.com/watch?v=not-valid"),null);
 assert.equal(canvasPromo("javascript:alert(1)"),null);
});
test("card layout and Canvas menu are validated before reaching the storefront",()=>{
 const good={enabled:true,row:"two-row",items:[{label:"Tea",kind:"category",value:"Tea"}]};
 const design=cleanBuildzyCanvas({version:1,pages:{},card:{desktopColumns:30,mobileColumns:0,backImage:"javascript:alert(1)",sharePlacement:"back",backTitle:true,actionSide:"both"},menu:good});
 assert.equal(design.card.desktopColumns,6);
 assert.equal(design.card.mobileColumns,1);
 assert.equal(design.card.backImage,"");
 assert.equal(design.card.sharePlacement,"back");
 assert.equal(design.card.actionSide,"both");
 assert.equal(design.menu.row,"two-row");
 assert.equal(design.menu.items[0].value,"Tea");
 assert.equal(cleanBuildzyCanvas({version:1,menu:{...good,items:[{label:"Bad",kind:"external",value:"javascript:alert(1)"}]}}).menu,undefined);
});

test("card back presets, Instagram, and independent Add presentation survive persistence",()=>{
 const old=cleanBuildzyCanvas({version:1,card:{action:"plus"}}).card;
 assert.equal(old.addFormat,"plus");
 const card=cleanBuildzyCanvas({version:1,card:{action:"both",backLayout:"split",backColor:"#224466",backBackground:"url(bad)",addFormat:"text",addLabel:"  Buy now  ",share:["instagram","instagram"]}}).card;
 assert.equal(card.action,"both");
 assert.equal(card.backLayout,"split");
 assert.equal(card.backColor,"#224466");
 assert.equal(card.backBackground,"#fff6eb");
 assert.equal(card.addLabel,"Buy now");
 assert.deepEqual(card.share,["instagram"]);
});

test("front image and text settings, expanded effects and legacy sharing are normalized",()=>{
 const card=cleanBuildzyCanvas({version:1,card:{sharePlacement:"below",hover:"flip-vertical",imagePosition:"bottom",frontTitle:false,price:"hidden",frontNameColor:"#ABCDEF",frontPriceColor:"url(bad)",frontContrast:"dark"}}).card;
 assert.equal(card.sharePlacement,"inside");
 assert.equal(card.hover,"flip-vertical");
 assert.equal(card.imagePosition,"bottom");
 assert.equal(card.frontTitle,false);
 assert.equal(card.price,"hidden");
 assert.equal(card.frontNameColor,"#ABCDEF");
 assert.equal(card.frontPriceColor,"#261935");
 assert.equal(card.frontContrast,"dark");
 assert.equal(cleanBuildzyCanvas({version:1,card:{hover:"unknown",sharePlacement:"hidden"}}).card.sharePlacement,"hidden");
});

test("row, column and alternating styles inherit independently and follow responsive slot positions",()=>{
 const c=cleanBuildzyCanvas({version:1,card:{shape:"circle",hover:"flip",rules:{
  odd:{hover:"fade",desktopColumns:1},even:{shape:"rounded",frontPriceColor:"#833344"},
  "column:2":{hover:"wipe",sharePlacement:"hidden",customScript:"bad"},
  "row:2":{shape:"square",hover:"tilt",backImage:"javascript:bad"},"row:3":{hover:"zoom"},
  "row:0":{shape:"square"},"column:9":{shape:"square"}
 }}}).card;
 assert.deepEqual(Object.keys(c.rules),["odd","even","column:2","row:2","row:3"]);
 assert.equal(c.rules.odd.desktopColumns,undefined);
 assert.equal(c.rules["column:2"].customScript,undefined);
 assert.equal(c.rules["row:2"].backImage,"");
 assert.equal(canvasCardForSlot(c,1,3).hover,"wipe");
 assert.equal(canvasCardForSlot(c,4,3).shape,"square");
 assert.equal(canvasCardForSlot(c,4,3).hover,"tilt");
 assert.equal(canvasCardForSlot(c,4,3).sharePlacement,"hidden");
 assert.equal(canvasCardForSlot(c,4,3).frontPriceColor,"#833344");
 assert.equal(canvasCardForSlot(c,4,2).hover,"zoom");
 assert.equal(canvasCardForEditor(c,"row",2).frontPriceColor,"#833344");
 assert.equal(canvasCardForEditor(c,"row",2).sharePlacement,"inside");
});

test("Canvas persists validated menu colors and gradient direction",()=>{
 const menu={enabled:true,appearance:{mode:"gradient",start:"#172045",end:"url(https://invalid.example/a)",direction:"diagonal",text:"#f8f1ff"}};
 const clean=cleanBuildzyCanvas({version:1,menu}).menu;
 assert.deepEqual(clean.appearance,{mode:"gradient",start:"#172045",end:"#ac3977",direction:"diagonal",text:"#f8f1ff"});
 assert.match(menuAppearanceStyle(clean.appearance)["--bz-menu-fill"],/^linear-gradient\(135deg, #172045, #ac3977\)$/);
 assert.deepEqual(menuAppearanceStyle({mode:"header"},{background:"#993044",color:"#fefefe"}),{"--bz-menu-fill":"#993044","--bz-menu-ink":"#fefefe"});
 assert.equal(menuAppearanceStyle({mode:"theme"}),undefined);
});

test("the common effect and color formats persist across blocks, header, menu, cards and cart",()=>{
 const gradient={mode:"gradient",start:"#000011",end:"#1e1630",direction:"down",text:"#ffffff"};
 const controls=["hero","gallery","image","text","button","products","section","footer"];
 const layout=cleanBuildzyCanvas({version:1, pages:{home:{appearance:gradient,blocks:controls.map((type,i)=>({id:"control-"+i,type,hover:"bounce",appearance:gradient}))}},
   header:{appearance:gradient,hover:"bounce"},menu:{appearance:gradient,effect:"bounce"},
   card:{appearance:gradient,hover:"bounce",rules:{"row:2":{backAppearance:gradient}}},
   cart:{appearance:gradient,hover:"bounce",layout:"right-drawer",summary:"left",rows:["tax","quantity","__proto__","tax","total","shipping"],showAmount:false}});
 assert.deepEqual(layout.pages.home.appearance,gradient);
 assert.deepEqual(layout.pages.home.blocks.map(b=>[b.type,b.hover,b.appearance]),controls.map(k=>[k,"bounce",gradient]));
 assert.deepEqual(layout.header.appearance,gradient);
 assert.equal(layout.menu.effect,"bounce");
 assert.deepEqual(layout.card.rules["row:2"].backAppearance,gradient);
 assert.deepEqual(layout.cart.rows,["tax","quantity","shipping"]);
 assert.equal(layout.cart.showAmount,false);
 assert.deepEqual(cleanBuildzyCanvas(layout),layout);
 const invalid=cleanBuildzyCanvas({version:1,cart:{layout:"javascript:",hover:"<svg>",appearance:{mode:"gradient",start:"red",text:"url()"}}});
 assert.equal(invalid.cart.layout,"default");assert.equal(invalid.cart.hover,"none");assert.equal(invalid.cart.appearance.text,"");
 assert.equal(invalid.cart.appearance.start,"#6528bd");
 assert.equal(cleanBuildzyCanvas({version:1}).cart,undefined);
 assert.equal(cleanBuildzyCanvas({version:1,cart:{rows:[]}}).cart.rows.length,0);
 assert.match(menuAppearanceStyle({mode:"header"},{appearance:gradient})["--bz-menu-fill"],/linear-gradient/);
});

test("Canvas template publishing respects prices, licenses, retirement and tenant isolation",()=>{
 const p=new URLSearchParams(),state=seed(),brand={name:"Test",browserTitle:"Test",theme:"royal",homepage:{}};
 const shop={slug:"first",brand:{...brand},version:1},other={slug:"other",brand:{...brand},version:1};
 state.stores.push(shop,other);
 state.templateLaunchPrices={jewel:1200};
 const put=(tenant,templateId)=>route(state,["admin","brand"],p,"PUT",{...tenant.brand,version:tenant.version,homepage:{layout:JSON.stringify({canvas:{version:1,pages:{home:{blocks:[control("hero","hero",{composition:"left"})]}},templateId}})}},tenant);
 assert.throws(()=>put(shop,"missing-id"),/Unknown template/);
 assert.throws(()=>put(shop,"jewel"),e=>e.status===409&&/Executive approval/.test(e.message));
 assert.equal(shop.brand.homepage.layout,undefined);
 put(shop,"pantry");
 assert.equal(shop.templateLicenses.pantry.grantedFree,true);
 assert.equal(JSON.parse(shop.brand.homepage.layout).canvas.pages.home.blocks[0].composition,"left");
 shop.templateLicenses.jewel={status:"Approved",fee:1200};
 put(shop,"jewel");
 assert.equal(JSON.parse(shop.brand.homepage.layout).canvas.templateId,"jewel");
 assert.throws(()=>put(other,"jewel"),e=>e.status===409);
 assert.equal(other.brand.homepage.layout,undefined);
 state.templateOverrides={corner:{published:false}};
 assert.throws(()=>put(other,"corner"),e=>e.status===409);
 assert.equal(cleanBuildzyCanvas({version:1,templateId:"javascript:foo"}).templateId,undefined);
});

test("every Canvas section keeps a responsive composition and sanitizes rich text",()=>{
 const types=["hero","text","image","button","gallery","products","section","footer"];
 const rich='<!--buildzy-rich-v1--><p onclick="bad()">Fresh <strong>tea</strong></p><script>bad()</script><ul><li>Assam</li></ul><a href="javascript:bad()">Bad link</a>';
 const home={blocks:types.map((type,i)=>control("composition-"+i,type,{composition:i%2?"left":"right",text:rich,
   image:"https://public.example/section.jpg",backgroundImage:"https://public.example/bg.jpg"}))};
 const config=cleanBuildzyCanvas({version:1,pages:{home}});
 for(const [i,b] of config.pages.home.blocks.entries()){
   assert.equal(b.composition,i%2?"left":"right");
   assert.match(b.text,/<strong>tea<\/strong>/);
   assert.match(b.text,/<ul><li>Assam<\/li><\/ul>/);
   assert.doesNotMatch(b.text,/onclick|javascript|script/);
   assert.equal(b.backgroundImage,"https://public.example/bg.jpg");
 }
 assert.deepEqual(cleanBuildzyCanvas(config),config);
 const legacy=cleanBuildzyCanvas({version:1,pages:{home:{blocks:[control("legacy","section",{text:"Plain text",image:"https://public.example/old.jpg",composition:"unknown",backgroundImage:"javascript:bad"})]}}}).pages.home.blocks[0];
 assert.equal(legacy.composition,undefined);assert.equal(legacy.backgroundImage,undefined);assert.equal(legacy.text,"Plain text");
});

test("Canvas announcement visibility is page-specific and search slots are sanitized",()=>{
 const layout=cleanBuildzyCanvas({version:1,search:"right",announcement:{enabled:true,motion:"scroll",
  pages:["home","payment","page:about","policy:returns","home","constructor","broken/path"],
  messages:[{text:"Hello",url:"javascript:alert(1)"},{text:"Shop",url:"https://example.com/shop"},{}]}});
 assert.equal(layout.search,"right");
 assert.deepEqual(layout.announcement.pages,["home","payment","page:about","policy:returns"]);
 assert.equal(layout.announcement.messages.length,2);
 assert.equal(layout.announcement.messages[0].url,"");
 assert.equal(canvasAnnouncementFor(layout,"home"),layout.announcement);
 assert.equal(canvasAnnouncementFor(layout,"page:about"),layout.announcement);
 assert.equal(canvasAnnouncementFor(layout,"bag"),null);
 assert.equal(canvasAnnouncementFor(null,"home","legacy"),"legacy");
 assert.equal(canvasAnnouncementFor(null,"receipt","legacy"),null);
 assert.equal(cleanBuildzyCanvas({version:1,search:"constructor"}).search,undefined);
});

test("header buttons and independent search controls preserve valid choices",()=>{
 const layout=cleanBuildzyCanvas({version:1,search:"center",searchPlaceholder:"Discover your favorites",searchIcon:false,headerActions:[
  {id:"action-advice",label:"Beauty advice",subtitle:"Chat with us",icon:"Sparkles",href:"https://example.com/advice",side:"before"},
  {id:"action-advice",label:"Duplicate"},
  {id:"action-abuse",label:"Unsafe",href:"javascript:alert(1)",icon:"Unrecognized",side:"invalid"},
  {id:"invalid",label:"Invalid"},
  {id:"action-shop",label:"Shop",href:"#catalog",style:"button"}
 ]});
 assert.deepEqual(layout.headerActions,[
  {id:"action-advice",label:"Beauty advice",subtitle:"Chat with us",icon:"Sparkles",href:"https://example.com/advice",side:"before",style:"plain"},
  {id:"action-abuse",label:"Unsafe",subtitle:"",icon:"",href:"",side:"after",style:"plain"},
  {id:"action-shop",label:"Shop",subtitle:"",icon:"",href:"#catalog",side:"after",style:"button"}
 ]);
 assert.equal(layout.searchPlaceholder,"Discover your favorites");
 assert.equal(canvasHeaderSearchIcon(layout,"popup"),false);
 assert.equal(canvasHeaderSearchIcon({search:"center"},"popup"),false);
 assert.equal(canvasHeaderSearchIcon(undefined,"popup"),true);
 assert.equal(canvasHeaderSearchIcon({search:"center",searchIcon:true},"hidden"),true);
 assert.equal(cleanBuildzyCanvas({version:1,search:"hidden",searchPlaceholder:"x".repeat(90)}).search,"hidden");
 assert.equal(cleanBuildzyCanvas({version:1,searchPlaceholder:"x".repeat(90)}).searchPlaceholder.length,80);
});

test("header dropdowns preserve menu settings and reject unsafe entries",()=>{
 const base={id:"action-shop",label:"Shop & Delivery",behavior:"dropdown",menu:{
  layout:"grid",align:"end",trigger:"hover",appearance:{mode:"solid",start:"#234567"},items:[
   {id:"item-heading",kind:"heading",label:"Shop by category"},
   {id:"item-category",label:"Tea",target:"category",value:"Tea",icon:"Store"},
   {id:"item-category",label:"Duplicate"},
   {id:"item-unsafe",label:"Unsafe",target:["page"],icon:["Store"],href:"javascript:alert(1)"},
   {id:"<bad>",label:"Bad id"}
  ]}};
 const menu=cleanBuildzyCanvas({version:1,headerActions:[base]}).headerActions[0].menu;
 assert.deepEqual(menu.items.map(x=>x.label),["Shop by category","Tea","Unsafe"]);
 assert.equal(menu.layout,"grid");
 assert.equal(menu.align,"end");
 assert.equal(menu.trigger,"hover");
 assert.equal(menu.appearance.start,"#234567");
 assert.equal(menu.items[1].target,"category");
 assert.equal(menu.items[1].value,"Tea");
 assert.equal(menu.items[2].target,"link");
 assert.equal(menu.items[2].href,"");
 assert.equal(menu.items[2].icon,"");
 const overflow=structuredClone(base);overflow.menu.items=Array.from({length:20},(_,i)=>({id:"item-"+i,target:"catalog",label:"Item "+i}));
 assert.equal(cleanBuildzyCanvas({version:1,headerActions:[overflow]}).headerActions[0].menu.items.length,12);
});

const csvBase={name:"Lipstick",category:"Cosmetics",price:140,stock:8,sku:"LIP-001",weightKg:0.1,shippingCharge:0,published:false};
const prepareCsvFixture=(v)=>prepareProductCsv(exportCsv([{...csvBase,...v}]));
const csvFixtureStore=()=>({slug:"csv-fixture",products:[],orders:[],brand:{slug:"csv-fixture"},config:{}});

test("simple variant names allocate stock exactly, normalize SKUs, and create products with piece quantities",()=>{
 const parsed=prepareCsvFixture({variants:"Ruby Red, Nude Pink, Coral",variantOptionName:"Shade",netQuantity:12,netUnit:"pcs"});
 assert.deepEqual(parsed.rows[0].variants.map(v=>[v.label,v.sku,v.stock]),[
  ["Ruby Red","LIP-001-V1",3],["Nude Pink","LIP-001-V2",3],["Coral","LIP-001-V3",2],
 ]);
 const state=seed(),shop=csvFixtureStore(),other=csvFixtureStore();
 state.stores.push(shop,other);
 const [p]=route(state,["admin","products","bulk"],new URLSearchParams(),"POST",{mode:"create",rows:parsed.rows},shop);
 assert.equal(p.stock,8);assert.equal(p.netQuantity,12);assert.equal(p.netUnit,"pcs");assert.equal(p.published,false);
 assert.equal(other.products.length,0);
 assert.equal(parsed.allocations.length,1);
 assert.equal(prepareProductCsv(productCsvTemplate()).rows[0].published,false);
 const fractional=prepareCsvFixture({sku:"PIECES",netQuantity:1.5,netUnit:"pcs"});
 assert.throws(()=>route(state,["admin","products","bulk"],new URLSearchParams(),"POST",{mode:"create",rows:fractional.rows},shop),/whole pieces/);
});

test("exported variant JSON keeps explicit stocks and blank stock is not silently assigned",()=>{
 const variants=[{id:"blue",label:"Blue",sku:"MY-BLUE",stock:0},{id:"green",label:"Green",sku:"MY-GREEN",stock:8}];
 assert.deepEqual(prepareCsvFixture({variants}).rows[0].variants,variants);
 assert.deepEqual(prepareCsvFixture({variants}).allocations,[]);
 assert.deepEqual(prepareCsvFixture({variants:"Red, Blue",stock:0}).rows[0].variants.map(v=>v.stock),[0,0]);
 assert.throws(()=>prepareCsvFixture({variants:"Red, Blue",stock:""}),/CSV row 2, variants: stock/);
 assert.throws(()=>prepareCsvFixture({variants:"Red, red"}),/CSV row 2, variants: enter up to 100 unique/);
 assert.throws(()=>prepareCsvFixture({variants:"[{broken]"}),/CSV row 2, variants: invalid JSON/);
 assert.throws(()=>prepareCsvFixture({variants:[{label:"Bad",sku:false}]}),/CSV row 2, variants: each variant needs/);
 const noSku=prepareCsvFixture({variants:"Red",sku:""}).rows[0].variants[0].sku;
 assert.match(noSku,/^CSV-[A-Z0-9-]+-V1$/);
});

test("retail blocks keep independent sources and safe, configurable shopping tiles",()=>{
 const shelf=control("shelf","shelf",{shelf:{view:"rail",desktop:99,mobile:2,source:"manual",products:[9,3,9,-1,"2"],limit:30,quickView:true}});
 const tile=control("tiles","tiles",{tiles:{style:"compact",items:[
  {id:"tile-1",label:"Tea",category:"Tea",href:"javascript:alert(1)",image:"https://public.example/tea.png",secondaryHref:"#catalog",badge:"New",code:" TAKE10 ",appearance:{mode:"solid",start:"#553342"}},
  {id:"tile-1",label:"Duplicate"},{id:"bad",label:"Invalid"}
 ]}});
 const c=cleanBuildzyCanvas({version:1,pages:{home:{blocks:[shelf,tile]},payment:{blocks:[shelf,tile]}}});
 assert.deepEqual(c.pages.home.blocks[0].shelf,{desktop:8,mobile:2,view:"rail",source:"manual",category:"",products:[9,3],limit:24,quickView:true});
 const tiles=c.pages.home.blocks[1].tiles;assert.equal(tiles.items.length,1);
 assert.equal(tiles.style,"compact");assert.equal(tiles.items[0].href,"");assert.equal(tiles.items[0].secondaryHref,"#catalog");
 assert.equal(tiles.items[0].code,"TAKE10");assert.equal(tiles.items[0].appearance.start,"#553342");
 assert.equal(c.pages.payment.blocks.length,0);
});

test("announcement placement and built-in button destinations are saved without accepting arbitrary actions",()=>{
 const c=cleanBuildzyCanvas({version:1,announcement:{enabled:true,pages:["home"],layout:"reverse"},headerActions:[
  {id:"action-track",label:"Track order",zone:"announcement",behavior:"store",storeAction:"tracking"},
  {id:"action-bad",label:"Bad",zone:"other",behavior:"store",storeAction:"admin"}
 ]});
 assert.equal(c.announcement.layout,"reverse");
 assert.equal(c.headerActions[0].zone,"announcement");
 assert.equal(c.headerActions[0].behavior,"store");
 assert.equal(c.headerActions[0].storeAction,"tracking");
 assert.equal(c.headerActions[1].zone,undefined);
 assert.equal(c.headerActions[1].behavior,undefined);
 assert.equal(canvasAnnouncementFor(c,"bag"),null);
});

test("Canvas account designs preserve separate presentation and never replace existing auth policy",()=>{
 const canvas=cleanBuildzyCanvas({version:1,accountAppearance:{enabled:false,allowGuest:true,googleEnabled:false,
  signin:{title:"Returning clients",presentation:"page",layout:"split",background:"#aa4455",surface:"solid",image:"javascript:alert(1)",enabled:false,googleEnabled:true},
  signup:{title:"New clients",button:"",presentation:"popup"}}});
 const existing={enabled:true,allowGuest:false,googleEnabled:true,presentation:"page",signup:{title:"Original signup"}};
 assert.deepEqual(Object.keys(canvas.accountAppearance),["signin","signup"]);
 assert.equal(canvas.accountAppearance.signin.image,"");
 assert.equal(canvas.accountAppearance.signin.enabled,undefined);
 assert.equal(customerAuthAppearance(existing,canvas.accountAppearance,"signin").presentation,"page");
 assert.equal(customerAuthAppearance(existing,canvas.accountAppearance,"signup").presentation,"popup");
 assert.equal(customerAuthAppearance(existing,canvas.accountAppearance,"signup").button,"Create account");
 assert.equal(customerAuthAppearance(existing,null,"signup").title,"Original signup");
 assert.equal(cleanCustomerAuth(existing).allowGuest,false);
 assert.deepEqual(cleanBuildzyCanvas(canvas),canvas);
});

test("welcome popup is opt-in, sanitizes artwork/links, and scopes campaign delivery to browsing pages",()=>{
 const base={version:1,pages:{}};
 assert.equal(cleanBuildzyCanvas(base).welcome,undefined);
 const result=cleanBuildzyCanvas({...base,welcome:{enabled:true,pages:["home","home","checkout","payment","page:promo","policy:returns","invented"],
  layout:"right",frequency:"campaign",delay:99,campaign:" May Preview 2026 ",title:"May preview",image:"https://cdn.example/art.png",href:"javascript:bad()",appearance:{mode:"solid",start:"#aabbcc"}}});
 assert.deepEqual(result.welcome.pages,["home","page:promo","policy:returns"]);
 assert.equal(result.welcome.campaign,"may-preview-2026");assert.equal(result.welcome.href,"");
 assert.equal(result.welcome.delay,30);assert.equal(result.welcome.image,"https://cdn.example/art.png");
 assert.equal(result.welcome.appearance.start,"#aabbcc");assert.equal(result.welcome.frequency,"campaign");
 assert.deepEqual(cleanBuildzyCanvas(result),result);
});

test("panel nesting combines sibling order with safe container moves, deletion promotion and round-trip",()=>{
 const blocks=[
   control("outer","panel",{panel:{mode:"row",columns:3,gap:24}}),
   control("a","button",{parent:"control-outer",button:{style:"dropdown",menu:{items:[{id:"item-a",label:"Shop",target:"catalog"},{id:"item-b",label:"Unsafe",href:"javascript:alert(1)"}]}}}),
   control("inner","panel",{parent:"control-outer",panel:{mode:"free",padding:16}}),
   control("t","text",{parent:"control-inner"}),
   control("fake","text",{parent:"control-a"}),
 ];
 const config=cleanBuildzyCanvas({version:1,pages:{home:{blocks}}});
 const list=config.pages.home.blocks;
 assert.deepEqual(canvasChildren(list).map(x=>x.id),["control-outer","control-fake"]);
 assert.deepEqual(canvasChildren(list,"control-outer").map(x=>x.id),["control-a","control-inner"]);
 assert.equal(list[1].button.style,"dropdown");assert.equal(list[1].button.menu.items[1].href,"");
 assert.equal(canvasCanPlace(list,"control-outer","control-inner"),false);
 assert.equal(reparentCanvasControl(list,"control-outer","control-inner"),list);
 assert.equal(reparentCanvasControl(list,"control-t","control-fake"),list);
 const updated=reparentCanvasControl(list,"control-t","control-outer",1,{top:30,left:40});
 assert.deepEqual(canvasChildren(updated,"control-outer").map(x=>x.id),["control-t","control-a","control-inner"]);
 assert.equal(updated.find(x=>x.id==="control-t").top,30);
 const afterDelete=removeCanvasControl(list,"control-outer");
 assert.deepEqual(canvasChildren(afterDelete).map(x=>x.id),["control-a","control-inner","control-fake"]);
 assert.equal(canvasChildren(afterDelete,"control-inner")[0].id,"control-t");
 assert.deepEqual(cleanBuildzyCanvas(config),config);
});
test("invalid and overly deep panel relationships are repaired without dropping controls",()=>{
 const blocks=Array.from({length:7},(_,i)=>control("p"+i,"panel",{parent:i?"control-p"+(i-1):undefined}));
 blocks.push(control("cycle-a","panel",{parent:"control-cycle-b"}),control("cycle-b","panel",{parent:"control-cycle-a"}));
 const page=cleanBuildzyCanvas({version:1,pages:{home:{blocks}}}).pages.home;
 assert.equal(page.blocks.length,9);
 assert.deepEqual(canvasChildren(page.blocks).map(x=>x.id),["control-p0","control-p5","control-p6","control-cycle-a","control-cycle-b"]);
 assert.equal(canvasCanPlace(page.blocks,"","control-p4"),false);
});

test("tagged shelves use exact case-insensitive tag keys and independent promo styles",()=>{
 const products=[{tags:[" Most Selling"],price:100,salePrice:75,promoLabel:"Spring Sale"},{tags:["most   selling","In Demand"],price:100,salePrice:100},{tags:["Most Selling Plus"]},{tags:"Most Selling"}];
 assert.deepEqual(canvasCatalogTags(products),["In Demand","Most Selling","Most Selling Plus"]);
 assert.deepEqual(products.map(p=>canvasProductHasTag(p,"MOST  SELLING")),[true,true,false,false]);
 assert.equal(canvasProductHasTag(products[0],""),false);
 const shelf=cleanCanvasShelf({source:"tag",tag:"  Most  Selling ",limit:10,promo:{style:"ribbon",position:"top-start",label:"percent",compare:true,appearance:{mode:"gradient",start:"#123456"}}});
 assert.equal(shelf.tag,"Most Selling");assert.equal(shelf.limit,10);assert.equal(shelf.promo.style,"ribbon");
 assert.deepEqual(canvasShelfPromotion(products[0],shelf.promo,n=>"PKR "+n),{text:"25% OFF",was:"PKR 100"});
 assert.equal(canvasShelfPromotion(products[1],shelf.promo,n=>"PKR "+n),null);
 assert.deepEqual(canvasShelfPromotion(products[1],{...shelf.promo,label:"custom",text:"Featured"},n=>"PKR "+n),{text:"Featured",was:""});
 assert.equal(canvasShelfPromotion(products[1],{...shelf.promo,label:"custom",text:"Featured",show:"sale"},n=>"PKR "+n),null);
 assert.equal(cleanCanvasShelf({source:"constructor",promo:{style:"__proto__",position:[],label:"unknown"}}).promo.style,"none");
});

test("Quick Look design persists on card styles, row overrides and individual shelves",()=>{
 const c=cleanBuildzyCanvas({version:1,card:{quickLook:{visibility:"hover",style:"glass",placement:"image",label:"Peek inside"},
   rules:{even:{quickLook:{visibility:"off",style:"unknown",placement:"unknown",label:"x".repeat(50)}}}},
   pages:{home:{blocks:[{id:"control-quick-shelf",type:"shelf",shelf:{quickView:true,quickLook:{visibility:"always",placement:"top",style:"solid"}}}]}}});
 assert.deepEqual(c.card.quickLook,{visibility:"hover",style:"glass",placement:"image",label:"Peek inside"});
 assert.deepEqual(c.card.rules.even.quickLook,{visibility:"off",style:"outline",placement:"below",label:"x".repeat(28)});
 assert.deepEqual(c.pages.home.blocks[0].shelf.quickLook,{visibility:"always",style:"solid",placement:"top",label:""});
});

test("two independent product badges match exact tags and inherit or override by row",()=>{
 const card=cleanBuildzyCanvas({version:1,card:{
   badgeOne:{enabled:true,label:" Limited Edition ",tag:" LIMITED   Edition ",background:"url(bad)"},
   badgeTwo:{enabled:true,label:"Staff Pick",audience:"all",shape:"outline",background:"#224466"},
   rules:{"row:2":{badgeOne:{enabled:false}}}
 }}).card;
 assert.deepEqual(canvasProductBadges(card,{tags:["LIMITED EDITION"]}).map(x=>x.label),["Limited Edition","Staff Pick"]);
 assert.deepEqual(canvasProductBadges(card,{tags:["Limited Edition Plus"]}).map(x=>x.label),["Staff Pick"]);
 assert.deepEqual(canvasProductBadges(canvasCardForSlot(card,4,4),{tags:["Limited Edition"]}).map(x=>x.label),["Staff Pick"]);
 assert.equal(card.badgeOne.background,"#4a2264");
 assert.equal(card.badgeTwo.shape,"outline");
 assert.deepEqual(cleanBuildzyCanvas({version:1,card}).card,card);
});

test("named product card templates are sanitized, reusable, and applied as the default across slots",()=>{
 const id="card-test";
 const first=cleanBuildzyCanvas({version:1,card:{shape:"square"},cardTemplateId:id,cardTemplates:[
  {id,name:"Round teal",card:{shape:"circle",hover:"flip",quickLook:{visibility:"hover",style:"glass",placement:"image"},badgeOne:{enabled:true,label:"Limited Edition",tag:"Limited Edition"},share:["whatsapp","nonsense"],backImage:"javascript:alert(1)",rules:{odd:{shape:"square"}}}},
  {id:"card-duplicate-name",name:"round teal",card:{shape:"square"}},{id:"bad-id",name:"Discard",card:{}},
 ]});
 assert.equal(first.cardTemplates.length,1);
 assert.equal(first.cardTemplateId,id);
 assert.deepEqual(first.card,first.cardTemplates[0].card);
 assert.equal(first.card.shape,"circle");
 assert.equal(first.card.quickLook.style,"glass");
 assert.equal(first.card.badgeOne.label,"Limited Edition");
 assert.equal(first.card.rules,undefined);
 assert.equal(first.card.backImage,"");
 assert.deepEqual(first.card.share,["whatsapp"]);
 assert.equal(cleanBuildzyCanvas({...first,cardTemplateId:"card-missing"}).cardTemplateId,undefined);
 assert.deepEqual(cleanBuildzyCanvas(first),first);
});

test("lookbook pins preserve safe product pointers and clamp visual coordinates",()=>{
 const lookbook={image:"https://example.com/look.webp",layout:"stack",pins:[
  {label:"Blush",product:17,x:110,y:-1,href:"javascript:alert(1)"},
  {label:"Set",product:7.3,href:"#catalog",action:"View set"}
 ]};
 const home={blocks:[{id:"control-lookbook",type:"lookbook",lookbook}]};
 const result=cleanBuildzyCanvas({version:1,pages:{home,bag:home}});
 assert.equal(result.pages.bag.blocks.length,0);
 const clean=result.pages.home.blocks[0].lookbook;
 assert.equal(clean.image,lookbook.image);assert.equal(clean.layout,"stack");
 assert.deepEqual(clean.pins.map(p=>[p.product,p.x,p.y,p.href]),[[17,95,5,""],[0,50,50,"#catalog"]]);
 assert.deepEqual(cleanBuildzyCanvas(result),result);
});

test("new Canvas badge silhouettes are preserved in card and shelf settings",()=>{
 for(const value of ["tilt","wrapped","stamp","cut","ribbon","ticket"]){
   assert.equal(cleanCanvasCardBadge({shape:value}).shape,value);
   assert.equal(cleanCanvasShelfPromo({style:value}).style,value);
 }
 assert.equal(cleanCanvasCardBadge({shape:"url(bad)"}).shape,"pill");
 assert.equal(cleanCanvasShelfPromo({style:"url(bad)"}).style,"none");
});

test("routine persists ordered steps, bounds scope, and sanitizes links and artwork",()=>{
 const routine={id:"control-routine",type:"routine",routine:{layout:"accordion",steps:[
  {id:"step-a",label:"Prep",target:"product",value:"42",image:"javascript:alert(1)"},
  {id:"step-a",label:"Duplicate"}, {id:"step-b",label:"Protect",target:"link",href:"https://store.example/more"},
  {id:"step-c",label:"Finish",target:"link",href:"javascript:alert(1)"},
 ]}};
 const cleaned=cleanBuildzyCanvas({version:1,pages:{home:{blocks:[routine]},payment:{blocks:[routine]}}});
 assert.equal(cleaned.pages.payment.blocks.length,0);
 assert.equal(cleaned.pages.home.blocks[0].routine.layout,"accordion");
 const steps=cleaned.pages.home.blocks[0].routine.steps;
 assert.deepEqual(steps.map(s=>s.label),["Prep","Protect","Finish"]);
 assert.equal(steps[0].image,"");assert.equal(steps[0].value,"42");
 assert.equal(steps[1].href,"https://store.example/more");assert.equal(steps[2].href,"");
});

test("Product Finder preserves merchant choices and sanitizes recommendation destinations",()=>{
 const finder={id:"control-finder",type:"finder",finder:{question:"What do you prefer?",answers:[
   {id:"answer-one",label:"Fresh",title:"Our fresh blends",target:"product",productId:1,href:"https://unrelated.example"},
   {id:"answer-one",label:"Duplicate",target:"shelf",shelfId:"control-destination"},
   {id:"answer-three",label:"Mellow",target:"shelf",shelfId:"control-destination"},
   {id:"answer-four",label:"Invalid",target:"link",href:"javascript:alert(1)"},
 ]}};
 const layout=cleanBuildzyCanvas({version:1,pages:{home:{blocks:[finder]},checkout:{blocks:[finder]}}});
 const config=layout.pages.home.blocks[0].finder;
 assert.equal(config.answers.length,3);
 assert.equal(config.answers[0].productId,1);
 assert.equal(config.answers[0].href,"");
 assert.equal(config.answers[1].shelfId,"control-destination");
 assert.equal(config.answers[2].href,"");
 assert.deepEqual(layout.pages.checkout.blocks,[]);
 assert.deepEqual(cleanBuildzyCanvas(layout),layout);
});
