import test from "node:test";
import assert from "node:assert/strict";
import {editPlanCatalog} from "./planCatalog.mjs";
const built=["Trial","Monthly","Yearly","Lifetime"];
test("custom plan CRUD, pricing and description",()=>{
 const s={stores:[]};const apply=(method,b)=>editPlanCatalog(s,method,b,built);
 apply("PUT",{action:"Add",name:"Quarterly",days:90,fee:40000,description:"Quarterly package"});
 assert.equal(s.customPlans[0].days,90);assert.equal(s.planFees[0].fee,40000);
 assert.throws(()=>apply("PUT",{action:"Add",name:"quarterly",days:90}),{status:409});
 apply("PUT",{action:"Edit",name:"Quarterly",days:95,fee:42000,description:"Updated"});
 assert.equal(s.customPlans[0].days,95);assert.equal(s.planDescriptions[0].description,"Updated");
 s.stores=[{plan:"Quarterly"}];assert.throws(()=>apply("DELETE",{name:"Quarterly",confirm:true}),{status:409});
 s.stores=[{requestedPlan:"Quarterly"}];assert.throws(()=>apply("DELETE",{name:"Quarterly",confirm:true}),{status:409});
 s.stores=[];apply("DELETE",{name:"Quarterly",confirm:true});assert.equal(s.customPlans.length,0);assert.equal(s.planFees.length,0);assert.equal(s.planDescriptions.length,0);
});
test("built-in protection and invalid values",()=>{
 const s={stores:[]};const apply=(method,b)=>editPlanCatalog(s,method,b,built);
 apply("PUT",{action:"Edit",name:"Monthly",fee:15000,description:"Monthly plan"});
 assert.equal(s.planFees[0].fee,15000);
 s.stores=[{plan:"Monthly"}];assert.throws(()=>apply("DELETE",{name:"Monthly",confirm:true}),{status:409});s.stores=[];apply("DELETE",{name:"Monthly",confirm:true});assert.ok(s.deletedBuiltInPlans.includes("Monthly"));apply("PUT",{action:"Add",name:"Monthly",days:45,fee:15000});assert.equal(s.customPlans.find(p=>p.name==="Monthly").days,45);assert.ok(!s.deletedBuiltInPlans.includes("Monthly"));
 assert.throws(()=>apply("PUT",{action:"Edit",name:"Trial",fee:1}));
 assert.throws(()=>apply("PUT",{action:"Add",name:"Bad",days:0,fee:1}));
 assert.throws(()=>apply("PUT",{action:"Add",name:"Bad",days:30,fee:-1}));
});

import {startTierTrial,freeDays} from "./planPresentation.mjs";
import {samePlanActive} from "./planPurchaseEligibility.mjs";
test("one-time free tier trial uses configured days and never permits Apex",()=>{const state={stores:[],customPlans:[{name:"Scale",days:30,freeDays:7}]},shop={status:"Active",tierOnboarding:true,planSelectionRequired:true,plan:"",tierTrialUsed:false};const now=Date.UTC(2026,11,13);assert.equal(freeDays(state,"Apex"),0);assert.throws(()=>startTierTrial(state,shop,"Apex",now));assert.equal(startTierTrial(state,shop,"Scale",now).expiresAt,"2026-12-20T00:00:00.000Z");assert.equal(shop.planSelectionRequired,false);assert.equal(samePlanActive(shop,"Scale",now),false);assert.throws(()=>startTierTrial(state,shop,"Launch",now));assert.equal(samePlanActive({...shop,tierTrialActive:false},"Scale",now),true);});
