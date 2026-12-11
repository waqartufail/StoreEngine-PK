import test from "node:test";
import assert from "node:assert/strict";
import {applyAICanvasBrief,aiCanvasSteps,compileAICanvasDraft,reviewedReferenceDraft,validateAICanvasDraft} from "./aiCanvasDraft.mjs";

test("proposal compiles into editable Home blocks and leaves other layouts alone",()=>{
 const recipe=reviewedReferenceDraft("ulta"),payment={layout:"flow",blocks:[{id:"control-payment"}]};
 const c={version:1,header:{useCustom:true},card:{shape:"circle"},pages:{home:{blocks:[{id:"control-existing"}]},payment}};
 let n=0;
 const result=compileAICanvasDraft(c,{banner:"https://real.example/hero.jpg"},recipe,()=>"control-test-"+(++n));
 assert.notEqual(result,c);
 assert.equal(result.pages.payment,payment);
 assert.equal(result.header,c.header);
 assert.equal(result.card,c.card);
 assert.equal(c.pages.home.blocks[0].id,"control-existing");
 assert.deepEqual(result.pages.home.blocks.map(x=>x.type),["hero","tiles","shelf","shelf"]);
 assert.equal(result.pages.home.blocks[0].image,"https://real.example/hero.jpg");
 assert.equal(result.pages.home.blocks[0].href,"#catalog");
 assert.equal(result.pages.home.blocks[1].tiles.items[0].category,"Makeup");
 assert.equal(result.pages.home.blocks[2].shelf.quickView,true);
 assert.equal(result.pages.home.blocks[3].shelf.source,"offers");
 assert.match(aiCanvasSteps(recipe,false).at(-1),/Publish design only when ready/);
 assert.match(aiCanvasSteps(recipe,true)[3],/Product shelf/);
});

test("invalid sections and text cannot drive Canvas, and global capacity cannot truncate other pages",()=>{
 const recipe=reviewedReferenceDraft("sephora");
 assert.equal(validateAICanvasDraft({...recipe,palette:"__proto__"}),null);
 assert.equal(validateAICanvasDraft({...recipe,sections:[{type:"payment",label:"Register gateway"},...recipe.sections.slice(1)]}),null);
 assert.equal(validateAICanvasDraft({...recipe,sections:[{...recipe.sections[0],label:"https://invalid.example"},...recipe.sections.slice(1)]}),null);
 assert.equal(reviewedReferenceDraft("unreviewed"),null);
 assert.throws(()=>compileAICanvasDraft({pages:{product:{blocks:Array(18)},shipping:{blocks:Array(18)},bag:{blocks:Array(12)}}},{},recipe,()=>""),/not enough room/);
});

test("fashion brief keeps literal category names and shelf columns instead of generic defaults",()=>{
 const brief=`Create an original fashion store inspired by https://www.junaidjamshed.com/.
DESIGN: White background, black typography and a cream accent.
HERO: Full-width fashion campaign slider with my own banners.
CATEGORIES: Six portrait image tiles for Ready to Wear, Unstitched, Formals, Men, Fragrances and Kids.
PRODUCTS: Trending, New Arrivals, Best Sellers and Sale sections. Four columns on desktop, two on mobile. Quick Add when available.`;
 const generic=reviewedReferenceDraft("ulta");
 const draft=applyAICanvasBrief(generic,brief);
 assert.equal(draft.palette,"editorial");
 assert.equal(draft.sections[0].slider,true);
 assert.deepEqual(draft.sections[1].tiles,["Ready to Wear","Unstitched","Formals","Men","Fragrances","Kids"]);
 assert.equal(draft.sections[1].portrait,true);
 assert.equal(draft.sections[1].desktop,6);
 const shelves=draft.sections.filter(r=>r.type==="shelf");
 assert.deepEqual(shelves.map(r=>[r.label,r.desktop,r.mobile,r.source]),[
   ["Trending",4,2,"tag"],["New Arrivals",4,2,"new"],["Best Sellers",4,2,"tag"],["Sale",4,2,"offers"]
 ]);
 assert.deepEqual(applyAICanvasBrief(draft,brief),draft);
 let n=0;
 const canvas=compileAICanvasDraft({version:1,pages:{}},{banner:"https://example.net/banner.jpg",bannerSlides:["https://example.net/second.jpg"],homepage:{advancedStore:{categories:{items:[{category:"Ready to Wear",image:"https://example.net/ready.jpg"}]}}}},draft,()=>"control-fashion-"+(++n));
 assert.equal(canvas.pages.home.blocks[0].layout,"slider");
 assert.equal(canvas.pages.home.blocks[0].images.length,2);
 assert.equal(canvas.pages.home.blocks[1].tiles.style,"portrait");
 assert.equal(canvas.pages.home.blocks[1].tiles.items[0].image,"https://example.net/ready.jpg");
 assert.equal(canvas.pages.home.blocks[1].tiles.items[1].image,"");
 assert.equal(reviewedReferenceDraft("junaidjamshed").sections.filter(x=>x.type==="shelf").length,4);
});

test("unknown-store brief produces scoped header, catalog, product and footer changes without legacy links",()=>{
 const brief=`Redesign my shop based on a reference at https://unlisted-store.example/.
DESIGN: White background and black text.
HEADER: Sticky header. Announcement: "Explore our winter collection".
MEGA MENU: Outerwear, Shoes. Multi-column links.
CATEGORIES: Two portrait tiles for Outerwear and Shoes.
CATALOG: Four columns.
PRODUCT DETAILS: Gallery and size choices.
FOOTER: Our own policy links only.`;
 const baseline={version:1,header:{logo:"https://legacy.example/logo"},headerActions:[{id:"action-old",href:"https://legacy.example/"}],
   welcome:{enabled:true},menu:{items:[{label:"Old",kind:"external",value:"https://legacy.example"}]},
   cart:{placement:"right"},pages:{payment:{blocks:[]},product:{blocks:[{id:"control-detail"}]}}};
 const draft={...applyAICanvasBrief(reviewedReferenceDraft("ulta"),brief),freshMedia:true,hideWelcome:true};
 let n=0;
 const products=[{id:22,category:"Outerwear, Coats",tags:["Featured"]},{id:23,category:"Shoes",published:false}];
 const result=compileAICanvasDraft(baseline,{banner:"https://legacy.example/hero",logo:"https://legacy.example/logo"},draft,()=>"control-new-"+(++n),products);
 assert.equal(result.header.textOnly,true);
 assert.equal(result.header.sticky,true);
 assert.equal(result.menu.fullCatalog,true);
 assert.equal(result.menu.mega,true);
 assert.deepEqual(result.menu.items.map(x=>x.label),["Home","Outerwear","Shop all"]);
 assert.deepEqual(result.headerActions,[]);
 assert.equal(result.announcement.messages[0].text,"Explore our winter collection");
 assert.equal(result.welcome.enabled,false);
 assert.equal(result.pages.home.blocks[0].image,"");
 assert.equal(result.pages.home.blocks[1].tiles.items[1].category,"");
 assert.equal(result.footerAppearance.mode,"solid");
 assert.equal(result.pages.product.blocks,baseline.pages.product.blocks);
 assert.equal(result.pages.product.appearance.start,"#ffffff");
 assert.equal(result.pages.payment,baseline.pages.payment);
 assert.equal(result.cart,baseline.cart);
 assert.doesNotMatch(JSON.stringify(result),/legacy\.example|unlisted-store\.example/);
 assert.equal(baseline.welcome.enabled,true);
});
