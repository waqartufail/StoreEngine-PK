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
