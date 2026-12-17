import test from "node:test";
import assert from "node:assert/strict";
import {createHmac} from "node:crypto";
import {paymentProviders,openPaymentCredentials} from "./paymentFoundation.mjs";
import {renewalConfig,reviewRenewalMapping,saveRenewalMapping,reserveRenewal,renewalView,setRenewalPreference,renewalAdapter,applyRenewalEvent} from "./subscriptionRenewal.mjs";
const env={PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev",FIREBASE_PROJECT_ID:"buildzy-dev",PAYMENT_ENCRYPTION_SECRET:crypto.randomUUID()};
const credentials={apiKey:crypto.randomUUID(),secretKey:crypto.randomUUID(),webhookSecret:crypto.randomUUID()};
for(const plan of ["Launch","Momentum","Scale","Apex"])test("EXE-R006-T05 simulated Safepay "+plan,async()=>{
 const now=Math.floor(Date.now()/1000)*1000,shop={id:15,status:"Active",tierOnboarding:true,plan,businessCountry:"PK",expiresAt:new Date(now-1000).toISOString()};
 const state={stores:[shop],planFees:[{name:plan,fee:1000}]};
 await paymentProviders(state,null,"PUT",{action:"save",name:"Example gateway",environment:"sandbox",auth:"Bearer Token",requestedEnabled:true,createUrl:"https://gateway.example.com/create",verifyUrl:"https://gateway.example.com/status",refundUrl:"",mapping:{transactionId:"data.id",status:"data.status"},adapterId:"safepay",credentials},env);
 const p=state.paymentProviders[0];p.connectionVerifiedAt=new Date(now).toISOString();
 state.planPaymentMethods=[{kind:"custom-"+p.id,enabled:true,type:"api"}];
 const b={plan,providerId:p.id,providerPlanId:"plan_12345678",confirm:true,fee:1000};
 assert.ok(renewalConfig(state,env).plans.some(x=>x.name===plan));
 await assert.rejects(reviewRenewalMapping(state,{...b,confirm:false},env));
 const mapping=await reviewRenewalMapping(state,b,env);
 saveRenewalMapping(state,mapping,env);
 assert.throws(()=>reserveRenewal(state,shop,b,env,now));
 setRenewalPreference(shop,true);
 const reload=()=>JSON.parse(JSON.stringify(state));
 assert.equal(renewalView(shop,reload(),env).automaticChargeAvailable,true);
 for(const change of [s=>s.planFees[0].fee++,s=>s.paymentProviders[0].connectionVerifiedAt=null,s=>s.platformRenewalPlans[0].currency="USD",s=>s.customPlans=[{name:plan,days:60}],s=>s.paymentProviders[0].updatedAt="changed"]){
  const other=reload();change(other);assert.throws(()=>reserveRenewal(other,other.stores[0],b,env,now));
 }
 for(const extra of [{businessCountry:"US"},{tierTrialActive:true},{plan:"Trial"},{expiresAt:"bad"},{expiresAt:new Date(now+10000).toISOString()}])assert.throws(()=>reserveRenewal(state,{...shop,...extra},b,env,now));
 assert.throws(()=>reserveRenewal(state,shop,b,{...env,FIREBASE_PROJECT_ID:"prod"},now));
 const c=reserveRenewal(state,shop,b,env,now);
 assert.throws(()=>reserveRenewal(state,shop,b,env,now));
 const adapter=renewalAdapter(p,await openPaymentCredentials(null,p,env),env,async(url,opts)=>{
  assert.equal(new URL(url).origin,"https://sandbox.api.getsafepay.com");assert.equal(opts.method,"POST");
  return Response.json({data:String(url).endsWith("/cancel")?{id:"sub_12345678",status:"CANCELED"}:"passport_test"});
 });
 const url=new URL(await adapter.checkout(c));assert.equal(url.searchParams.get("reference"),c.reference);assert.equal(url.searchParams.get("plan_id"),b.providerPlanId);
 shop.subscriptionRenewal.contract.status="Checkout issued";
 const current=reload().stores[0],end=now+30*86400000;
 const signed=async(type,extra={})=>{
  const raw=JSON.stringify({type:"subscription."+type,token:"evt_"+crypto.randomUUID(),version:"2.0.0",merchant_api_key:credentials.apiKey,created_at:{seconds:now/1000},data:{reference:c.reference,id:"sub_12345678",plan_id:b.providerPlanId,amount:100000,currency:"PKR",status:"ACTIVE",transaction_status:"COMPLETE",transaction_id:"txn_12345678",current_billing_cycle:1,current_period_start_date:{seconds:now/1000},current_period_end_date:{seconds:end/1000},...extra}});
  const sig=createHmac("sha512",credentials.webhookSecret).update(raw).digest("hex");
  await assert.rejects(adapter.evidence(raw+" ",sig));return adapter.evidence(raw,sig);
 };
 applyRenewalEvent(current,await signed("created"),now);assert.equal(current.expiresAt,shop.expiresAt);
 for(const invalid of [{amount:1},{reference:"other"},{current_period_end_date:{seconds:end/1000+86400}}]){
  const e=await signed("payment.succeeded",invalid);assert.throws(()=>applyRenewalEvent(current,e,now));
 }
 const paid=await signed("payment.succeeded");applyRenewalEvent(current,paid,now);assert.ok(applyRenewalEvent(current,paid,now).duplicate);
 const late=await signed("created");applyRenewalEvent(current,late,now);assert.equal(current.subscriptionRenewal.contract.status,"Active");
 assert.ok(await adapter.cancel(current.subscriptionRenewal.contract));applyRenewalEvent(current,await signed("canceled"),now);
 assert.equal(applyRenewalEvent(current,paid,now).ignored,true);
 assert.equal(renewalView(structuredClone(current),state,env).status,"Cancelled");assert.equal(current.expiresAt,new Date(end).toISOString());assert.equal(current.subscriptionRenewal.requested,false);
});