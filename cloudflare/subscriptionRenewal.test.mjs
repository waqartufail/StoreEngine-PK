import test from "node:test";import assert from "node:assert/strict";import {renewalView,setRenewalPreference,applyRenewalEvent,renewalStoreId,hasRenewalContract} from "./subscriptionRenewal.mjs";
test("renewal preference alone is not authorization",()=>{const s={plan:"Monthly",expiresAt:"2027-01-01"};assert.equal(renewalView(s).requested,false);assert.equal(setRenewalPreference(s,true).status,"Authorization required");assert.equal(renewalView(s).automaticChargeAvailable,false);assert.equal(s.expiresAt,"2027-01-01");assert.equal(setRenewalPreference(s,false).status,"Off");assert.throws(()=>setRenewalPreference(s,"true"));});
test("only verified matching paid cycles extend access; cancellation preserves paid term",()=>{const start=Date.parse("2026-12-13T00:00:00Z"),end=Date.parse("2027-01-13T00:00:00Z"),reference="bz-renew-dev-5-12345678-1234-1234-1234-123456789012",s={status:"Active",plan:"Trial",subscriptionRenewal:{requested:true,contract:{reference,providerPlanId:"plan_12345678",plan:"Monthly",amount:1500000,currency:"PKR",interval:"MONTH",status:"Checkout issued",createdAt:start}}};assert.equal(renewalStoreId(reference),5);assert.equal(hasRenewalContract(s),true);const e={token:"evt_12345678",type:"subscription.payment.succeeded",created_at:{seconds:start/1000},data:{reference,id:"sub_12345678",plan_id:"plan_12345678",amount:1500000,currency:"PKR",status:"ACTIVE",transaction_status:"COMPLETE",transaction_id:"txn_12345678",current_billing_cycle:1,current_period_start_date:{seconds:start/1000},current_period_end_date:{seconds:end/1000}}};assert.throws(()=>applyRenewalEvent(s,{...e,data:{...e.data,amount:1}},start));assert.equal(applyRenewalEvent(s,e,start).ok,true);assert.equal(s.plan,"Monthly");assert.equal(s.expiresAt,new Date(end).toISOString());assert.equal(applyRenewalEvent(s,e,start).duplicate,true);assert.throws(()=>setRenewalPreference(s,false));applyRenewalEvent(s,{...e,token:"evt_cancel123",type:"subscription.canceled"},start);assert.equal(s.subscriptionRenewal.requested,false);assert.equal(s.expiresAt,new Date(end).toISOString());assert.equal(hasRenewalContract(s),false);});

test("unlinked webhook cannot use only a provider subscription ID",()=>{const s={status:"Active",plan:"Trial",subscriptionRenewal:{contract:{reference:"bz-renew-dev-1-12345678-1234-1234-1234-123456789012",providerPlanId:"plan_12345678",amount:1500000,currency:"PKR",status:"Checkout issued"}}};assert.throws(()=>applyRenewalEvent(s,{type:"subscription.created",data:{id:"sub_12345678",plan_id:"plan_12345678",amount:1500000,currency:"PKR"}}));});

import {active} from "../checkout-service/engine.mjs";
import {tierNames,startTierTrial,markTierPaid} from "../checkout-service/planPresentation.mjs";
import {samePlanActive,assertPlanPurchaseAllowed} from "../checkout-service/planPurchaseEligibility.mjs";
import {reserveRenewal,renewalConfig,renewalOptions} from "./subscriptionRenewal.mjs";
for(const plan of tierNames){
 test("E2E-R007 "+plan+" paid expiry boundary and repeat purchase guard",()=>{
  const now=Date.now(),shop={status:"Active",plan,expiresAt:new Date(now+60000).toISOString(),tierOnboarding:true};
  const end=Date.parse(shop.expiresAt);
  assert.equal(samePlanActive(shop,plan,end-1),true);
  assert.throws(()=>assertPlanPurchaseAllowed(shop,plan,end-1),{status:409});
  for(const t of [end,end+1]){assert.equal(samePlanActive(shop,plan,t),false);assert.doesNotThrow(()=>assertPlanPurchaseAllowed(shop,plan,t));}
  assert.equal(active(shop),true);shop.expiresAt=new Date(now-60000).toISOString();assert.equal(active(shop),false);
  shop.expiresAt=new Date(now+60000).toISOString();shop.status="Inactive";assert.equal(active(shop),false);
 });
 test("E2E-R007 "+plan+" renewal preference never authorizes an unsupported recurring mandate",()=>{
  const shop={status:"Active",plan,tierOnboarding:true,expiresAt:"2027-01-01"};
  assert.equal(setRenewalPreference(shop,true).status,"Authorization required");
  assert.equal(renewalView(shop).automaticChargeAvailable,false);
  assert.throws(()=>reserveRenewal({},shop,{plan,confirm:true},{},Date.now()),/tier-specific mandate/);
  assert.equal(shop.subscriptionRenewal.contract,undefined);
  assert.equal(shop.expiresAt,"2027-01-01");
  assert.equal(setRenewalPreference(shop,false).status,"Off");
 });
 test("E2E-R007 "+plan+" free trial eligibility and paid transition",()=>{
  const now=Date.now(),shop={status:"Active",plan:"",tierOnboarding:true,planSelectionRequired:true};
  const state={customPlans:[{name:plan,freeDays:5}]};
  if(plan==="Apex"){assert.throws(()=>startTierTrial(state,shop,plan,now),{status:409});assert.equal(shop.plan,"");return;}
  startTierTrial(state,shop,plan,now);assert.equal(shop.expiresAt,new Date(now+5*86400000).toISOString());
  assert.equal(shop.tierTrialActive,true);assert.equal(samePlanActive(shop,plan,now),false);
  assert.throws(()=>startTierTrial(state,shop,plan,now),{status:409});
  markTierPaid(shop);assert.equal(shop.tierTrialActive,false);assert.equal(shop.tierTrialUsed,true);assert.equal(samePlanActive(shop,plan,now),true);
 });
}
