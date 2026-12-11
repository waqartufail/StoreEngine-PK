import test from "node:test";
import assert from "node:assert/strict";
import {aiCanvasSteps,compileAICanvasDraft,reviewedBeautyDraft,validateAICanvasDraft} from "./aiCanvasDraft.mjs";

test("proposal compiles into editable Home blocks and leaves other layouts alone",()=>{
 const recipe=reviewedBeautyDraft("ulta"),payment={layout:"flow",blocks:[{id:"control-payment"}]};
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
 const recipe=reviewedBeautyDraft("sephora");
 assert.equal(validateAICanvasDraft({...recipe,palette:"__proto__"}),null);
 assert.equal(validateAICanvasDraft({...recipe,sections:[{type:"payment",label:"Register gateway"},...recipe.sections.slice(1)]}),null);
 assert.equal(validateAICanvasDraft({...recipe,sections:[{...recipe.sections[0],label:"https://invalid.example"},...recipe.sections.slice(1)]}),null);
 assert.equal(reviewedBeautyDraft("unreviewed"),null);
 assert.throws(()=>compileAICanvasDraft({pages:{product:{blocks:Array(18)},shipping:{blocks:Array(18)},bag:{blocks:Array(12)}}},{},recipe,()=>""),/not enough room/);
});
