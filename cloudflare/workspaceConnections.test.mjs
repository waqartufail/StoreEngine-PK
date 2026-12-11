import test from "node:test";
import assert from "node:assert/strict";
import {gatewayCatalog} from "../checkout-service/paymentCatalog.mjs";
import {regionalCourierCatalog} from "../checkout-service/globalMarkets.mjs";
import {commerceChannels,channelTab} from "../frontend/src/commerceNavigation.mjs";
import {pagePermissions} from "../frontend/src/adminModules.js";
import {connectionKnowledge,verifiedWorkspaceGuide,workspaceGuides} from "../frontend/src/workspaceHelp.mjs";

const admin=workspaceGuides(),owner=workspaceGuides("owner");
const find=(question,previous,docs=admin)=>verifiedWorkspaceGuide(question,docs,previous)?.id;

test("Help covers every built-in channel, gateway and regional courier with bilingual guides and valid destinations",()=>{
 for(const c of commerceChannels){
  const d=admin.find(d=>d.screen===channelTab(c.id));
  assert.ok(d,c.name);assert.ok(d.roman.length>=3,c.name);
 }
 for(const [catalog,prefix,screen] of [[gatewayCatalog,"pay-","payments"],[regionalCourierCatalog,"courier-","shipping"]]){
  for(const provider of catalog){
   assert.equal(find("How do I connect "+provider.name+"?"),"connect:"+prefix+provider.id);
   const d=admin.find(d=>d.id==="connect:"+prefix+provider.id);
   assert.equal(d.screen,screen);
   assert.equal(d.en.length,d.roman.length);
  }
 }
 for(const d of admin.filter(d=>d.integration)){
  assert.ok(Object.hasOwn(pagePermissions,d.screen)||commerceChannels.some(c=>channelTab(c.id)===d.screen),d.screen);
  assert.equal(d.en.length,d.roman.length);assert.ok(d.en.length>=2,d.id);
 }
 assert.equal(new Set(admin.map(d=>d.id)).size,admin.length);
});

test("actual setup queries choose the right workflow, honor roles and follow context",()=>{
 const cases=[
  ["Step by step btao me apni application se Google Merchent kese connect karu","googleMerchantFeed"],
  ["Google Merchant Center automatic sync kaise karun?","googleMerchantApi"],
  ["Meta Ads setup","connect:ads"],
  ["Facebook catalog connect karna hai","connect:meta"],
  ["Amazon Seller Central connect","connect:amazon"],
  ["Tik Tok Shop integrate","connect:tiktok"],
  ["Daraz authorize seller account","connect:oauth"],
  ["PostEx token","connect:courier-postex"],
  ["DHL connect","connect:courier-dhl"],
  ["connect Google Search Console","connect:search-console"],
  ["connect GA4","connect:analytics"],
  ["setup Google Tag Manager","connect:tag-manager"],
  ["Vonage SMS provider kaise set karun?","connect:sms"],
  ["Resend email connect","connect:email"],
  ["bank API connect","connect:bank"],
  ["bank transfer at checkout","connect:manual-payments"],
  ["supplier API connect","connect:supplier"],
  ["custom domain CNAME","connect:domain"],
  ["webhook endpoint","connect:webhooks"],
  ["public API connect","connect:api"],
  ["how to connect a made-up provider","undefined"],
 ];
 for(const [q,id] of cases)assert.equal(find(q),id==="undefined"?undefined:id,q);
 assert.equal(find("API se?", "Google Merchent kese connect karu"),"googleMerchantApi");
 assert.equal(find("Stripe API kese?", "Google Merchent kese connect karu"),"connect:pay-stripe");
 assert.equal(find("kahan?", "PostEx token kaise save karu"),"connect:courier-postex");
 assert.equal(find("Google sign in",undefined,owner),"connect:google-signin");
 assert.equal(find("Google sign in"),"connect:customer-google");
 assert.equal(find("OpenAI API connect"),undefined);
 assert.equal(find("OpenAI API connect",undefined,owner),"connect:ai-owner");
 assert.equal(find("PostEx token",undefined,workspaceGuides("staff",["inventory"])),undefined);
});

test("AI receives relevant integration facts for troubleshooting, not unrelated provider setup",()=>{
 const query="Safepay test failed HTTP 403";
 assert.equal(find(query),undefined);
 const relevant=connectionKnowledge(query,null,"payments",admin);
 assert.equal(relevant[0].id,"connect:pay-safepay");
 assert.ok(relevant[0].en.join(" ").includes("Test saved connection"));
 assert.ok(relevant.length<=5);
 const stripe=admin.find(d=>d.id==="connect:pay-stripe");
 assert.match(stripe.en.join(" "),/does not enable automatic checkout/);
 const dhl=admin.find(d=>d.id==="connect:courier-dhl");
 assert.match(dhl.en.join(" "),/cannot book/);
});
