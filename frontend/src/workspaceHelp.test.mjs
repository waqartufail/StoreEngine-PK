import {test} from "node:test";
import assert from "node:assert/strict";
import {pagePermissions} from "./adminModules.js";
import {isPrivateHelpQuestion,matchWorkspaceGuide,workspaceGuides} from "./workspaceHelp.mjs";

test("every regular Admin tab has a verified task guide and IDs do not collide",()=>{
 const docs=workspaceGuides();
 for(const screen of Object.keys(pagePermissions))assert.ok(docs.some(d=>d.screen===screen),screen);
 assert.equal(new Set(docs.map(d=>d.id)).size,docs.length);
 assert.ok(docs.every(d=>d.en.length>0));
});
test("matches frequent English and Roman Urdu questions and uses context without guessing",()=>{
 const docs=workspaceGuides();
 for(const [q,id] of [
  ["CSV se bulk upload kaise karun?","csv"],["How do I set up payments?","payments"],
  ["Card template save karna hai","card"],["Most Selling section kaise banau?","tagShelf"],
  ["Alternative text ki warning aa rahi he","warnings"],["Preview rendering failed invalid URL","preview"],
  ["Search textbox placeholder change","header"],["Is screen ki help","canvas"],
 ])assert.equal(matchWorkspaceGuide(q,"canvas",docs)?.id,id,q);
 for(const q of ["How do I knit socks?","?","How do I change it?","kaise karna hai","help"]){
  assert.equal(matchWorkspaceGuide(q,"missing",docs),null,q);
 }
});
test("staff guides are restricted to granted screens and Executive guides do not link to merchant tabs",()=>{
 const staff=workspaceGuides("staff",["inventory","security","pos","fake"]);
 assert.deepEqual(staff.map(d=>d.screen),["inventory","security","pos"]);
 assert.equal(matchWorkspaceGuide("upload product CSV","inventory",staff),null);
 const owner=workspaceGuides("owner");
 assert.ok(owner.some(d=>d.screen==="Global Markets"));
 assert.ok(owner.every(d=>!Object.hasOwn(pagePermissions,d.screen)));
});
test("guards common sensitive inputs without blocking general setup questions",()=>{
 for(const q of ["email cashier@example.test","phone +92 300 1234567","API key: test-secret","OTP: 123456","Bearer abc-123-456","sk-proj-abcdef0123456789"]){
  assert.equal(isPrivateHelpQuestion(q),true,q);
 }
 assert.equal(isPrivateHelpQuestion("Where should I configure a payment gateway API key?"),false);
});


test("design links produce a Canvas plan instead of generic store branding and unknown links are not claimed inspected",async()=>{
 const {localDesignPlan,referenceForProvider}=await import("./workspaceReferences.mjs");
 const entered=String.raw`I want to make my store like this https\://www\.sephora.com/`;
 const plan=localDesignPlan(entered,"en");
 assert.match(plan.title,/Sephora/);
 for(const feature of ["Buildzy Canvas","Search","Announcement bar","Shopping tiles","Product Shelf","Quick Look","Product-card badges","Publish design"]){
  assert.ok(plan.steps.some(step=>step.includes(feature)),feature);
 }
 assert.equal(matchWorkspaceGuide(entered,"store",workspaceGuides()),null);
 assert.equal(plan.links[0].url,"https://www.sephora.com/");
 assert.match(localDesignPlan(entered.replace("www\\.sephora.com","example.org"),"en").intro,/haven’t inspected/);
 assert.equal(referenceForProvider("see https://www.sephora.com/private?token=secret"),"see [reference: www.sephora.com]");
 assert.equal(referenceForProvider("see http://127.0.0.1/private?token=secret"),"see [reference omitted]");
});

test("Roman Urdu design intent is recognized for both researched and unknown public references",async()=>{
 const {helpReference,localDesignPlan,hasActionableReferenceSteps}=await import("./workspaceReferences.mjs");
 const exact=String.raw`Mujhe is jesa Store bnana he https\://www\.ulta.com/ kse bnao`;
 const unknown=exact.replace("ulta","unknown-store");
 assert.equal(helpReference(exact).known?.id,"ulta");
 assert.equal(helpReference(unknown).design,true);
 for(const locale of ["en","roman"])for(const q of [exact,unknown]){
  const plan=localDesignPlan(q,locale);
  assert.ok(hasActionableReferenceSteps(plan));
  assert.ok(plan.steps.some(step=>step.includes("Shopping tiles")));
  assert.ok(plan.steps.some(step=>step.includes("Product Shelf")));
  assert.ok(plan.steps.some(step=>step.includes("Publish design")));
 }
 const plan=localDesignPlan(exact,"roman");
 assert.match(plan.title,/Ulta/);
 assert.ok(plan.steps.some(step=>step.includes("Shop deals")&&step.includes("row")));
 assert.equal(plan.links[0].url,"https://www.ulta.com/");
 assert.equal(localDesignPlan("How do I update shipping https://unknown-store.com/","en"),null);
 assert.equal(hasActionableReferenceSteps({steps:[]}),false);
 assert.equal(hasActionableReferenceSteps({steps:["Choose a store layout.","Review the products.","Check the design.","Refine the store."]}),false);
});
