import test from "node:test";import assert from "node:assert/strict";import {safepayRecoveryBalance,stripeRecoveryBalance,observeGatewayRecovery,observeGatewayDiscovery,gatewayDiscoveryTasks} from "./recoveryGateway.mjs";
const p={id:"payment-1",providerId:"provider",adapterId:"safepay",environment:"live",transactionId:"track_1",captureId:"cap_1",amount:10000,currency:"PKR",orderId:1,status:"paid"},provider={id:"provider",adapterId:"safepay",environment:"live",credentialVault:{cipher:"test"},requestedEnabled:true},shop={id:1,paymentProviders:[provider],sandboxPayments:[p],orders:[{id:1,total:100,paymentVerified:true,gatewayPayment:{providerId:"provider",tracker:"track_1",captureId:"cap_1",environment:"live"},refunds:[{id:"refund",providerVerified:true,amount:20}]}]},tracker={token:"track_1",client:"merchant",environment:"production",mode:"payment",metadata:{order_id:p.id},purchase_totals:{quote_amount:{amount:10000,currency:"PKR"}},charge:{capture:{token:"cap_1",kind:"CAPTURE",tracker:"track_1",totals:{amount:10000,currency:"PKR"}},balance:{amount:8000,currency:"PKR"}},state:"TRACKER_PARTIAL_REFUND"};
test("live Safepay verifies exact capture and refund balance without writes",async()=>{const d={openPaymentCredentials:async()=>({apiKey:"merchant"}),safepayClient:()=>({fetchPayment:async()=>tracker})};assert.equal((await observeGatewayRecovery({},shop,shop,p,d)).status,"Review");assert.equal((await observeGatewayRecovery({},shop,shop,p,{...d,requireRefundIdentities:false})).status,"Match");assert.throws(()=>safepayRecoveryBalance(p,{...tracker,environment:"sandbox"},"merchant"));assert.throws(()=>safepayRecoveryBalance(p,tracker,"other"));assert.equal((await observeGatewayRecovery({},shop,{...shop,paymentProviders:[]},p,d)).status,"Review");});
const sp={...p,adapterId:"stripe",transactionId:"pi_abc",captureId:"ch_abc",currency:"USD"},creds={apiKey:"acct_abc",secretKey:"rk_live_test"},intent={id:sp.transactionId,object:"payment_intent",livemode:true,status:"succeeded",metadata:{buildzy_payment_id:sp.id},amount:10000,amount_received:10000,currency:"usd",latest_charge:sp.captureId},charge={id:sp.captureId,object:"charge",payment_intent:sp.transactionId,livemode:true,status:"succeeded",paid:true,captured:true,disputed:false,amount:10000,amount_captured:10000,currency:"usd",amount_refunded:2000};
test("Stripe read-only account, intent and charge identity",async()=>{const f=async(u,o)=>{assert.equal(o.method,"GET");assert.equal(o.redirect,"manual");return Response.json(u.endsWith("/account")?{id:"acct_abc"}:u.includes("/payment_intents/")?intent:charge);};assert.equal(await stripeRecoveryBalance(sp,creds,f),8000);await assert.rejects(()=>stripeRecoveryBalance(sp,{...creds,apiKey:"acct_wrong"},f));await assert.rejects(()=>stripeRecoveryBalance(sp,{...creds,secretKey:"rk_test_test"},f));});
test("Stripe account discovery resumes and blocks missing payments",async()=>{const s={id:1,paymentProviders:[{...provider,adapterId:"stripe"}],sandboxPayments:[sp]},t=gatewayDiscoveryTasks(s,s,Date.now())[0],d={openPaymentCredentials:async()=>creds,fetcher:async(u,o)=>Response.json(u.endsWith("/account")?{id:"acct_abc"}:{object:"list",has_more:!u.includes("starting_after"),data:u.includes("starting_after")?[]:[intent]})};const a=await observeGatewayDiscovery({},s,s,t,null,d);assert.equal(a.status,"Continue");assert.equal((await observeGatewayDiscovery({},s,s,t,a.continuation,d)).status,"Match");assert.equal((await observeGatewayDiscovery({},{...s,sandboxPayments:[]},s,t,null,d)).status,"Review");});

import {stripeRefundIdentities} from "./recoveryGateway.mjs";
test("Stripe refund list matches exact provider refund IDs, amount and charge",async()=>{const o={refunds:[{id:"local",providerRefundId:"re_abc",amount:20,providerVerified:true}]},refund={id:"re_abc",charge:sp.captureId,payment_intent:sp.transactionId,currency:"usd",amount:2000,status:"succeeded"};const f=async(url,options)=>{assert.equal(options.method,"GET");assert.ok(url.includes("/refunds?"));return Response.json({object:"list",has_more:false,data:[refund]});};assert.equal(await stripeRefundIdentities(sp,o,creds,f),true);await assert.rejects(()=>stripeRefundIdentities(sp,{refunds:[{...o.refunds[0],providerRefundId:"re_other"}]},creds,f));await assert.rejects(()=>stripeRefundIdentities(sp,o,creds,async()=>Response.json({object:"list",has_more:false,data:[{...refund,amount:1999}]})));});
test("configuration-only drafts are not executable discovery obligations, but historical captures remain obligations even when disabled",()=>{
 const p={id:"draft",adapterId:"jazzcash",environment:"sandbox",credentialVault:{},requestedEnabled:true},s={id:1,paymentProviders:[p],orders:[]};
 assert.deepEqual(gatewayDiscoveryTasks(s,s,Date.now()),[]);
 const historical={...s,orders:[{gatewayPayment:{providerId:p.id}}],paymentProviders:[{...p,requestedEnabled:false}]};
 assert.equal(gatewayDiscoveryTasks(historical,historical,Date.now())[0].kind,"GatewayDiscovery");
 const missing={...historical,paymentProviders:[{...p,credentialVault:null}]};
 assert.equal(gatewayDiscoveryTasks(missing,missing,Date.now())[0].kind,"Review");
});

import {safepayDiscovery} from "./recoveryGateway.mjs";
test("Safepay v2 merchant search uses PIT pagination and checks paid records in both directions",async()=>{
 const t={after:1767225600,before:1767312000},q={...p,environment:"sandbox",createdAt:"2026-01-01T12:00:00Z"},cfg={...provider,environment:"sandbox"},c={apiKey:"merchant",secretKey:"secret"};
 const target={...shop,paymentProviders:[cfg],sandboxPayments:[q],orders:[{...shop.orders[0],gatewayPayment:{...shop.orders[0].gatewayPayment,environment:"sandbox"}}]};
 const row={token:q.transactionId,client:{api_key:"merchant"},environment:"sandbox",mode:"payment",state:"TRACKER_ENDED",currency:"PKR",display_amount:"100.00",metadata:{order_id:q.id},created_at:{seconds:t.after+43200},charge:{token:"ch_distinct_from_capture"}};
 const fillers=Array.from({length:49},(_,i)=>({...row,token:"track_test-"+i,state:"TRACKER_STARTED",created_at:{seconds:t.before+100-i},charge:null}));
 const older={...row,token:"track_old",created_at:{seconds:t.after-1}};
 const fetcher=(second=[older],count=51,first=[...fillers,row])=>async(url,opt)=>{
  const u=new URL(url),page=Number(u.searchParams.get("page"));assert.equal(u.origin,"https://sandbox.api.getsafepay.com");assert.equal(u.pathname,"/reporter/api/v2/payments");assert.equal(opt.method,"GET");assert.equal(opt.redirect,"manual");assert.equal(opt.headers["X-SFPY-MERCHANT-SECRET"],"secret");assert.equal(u.searchParams.get("direction"),"DESC");assert.equal(u.searchParams.get("limit"),"50");
  assert.equal(u.searchParams.get("pit_id"),page===1?null:"snapshot1");
  return Response.json({ok:true,data:{count,list:page===1?first:second,meta:{page,limit:50,offset:(page-1)*50,sort_by:"created_at",direction:"DESC",pit_id:"snapshot"+page}}});
 };
 const first=await safepayDiscovery(cfg,c,t,target,null,fetcher());assert.equal(first.status,"Continue");
 assert.equal((await safepayDiscovery(cfg,c,t,target,first.continuation,fetcher())).status,"Match");
 assert.equal((await observeGatewayDiscovery({},target,target,{...t,reference:cfg.id},null,{openPaymentCredentials:async()=>c,fetcher:fetcher()})).status,"Continue");
 await assert.rejects(()=>safepayDiscovery(cfg,c,t,{...target,sandboxPayments:[]},null,fetcher()));
 await assert.rejects(()=>safepayDiscovery(cfg,c,t,target,first.continuation,fetcher([row])));
 await assert.rejects(()=>safepayDiscovery(cfg,c,t,target,first.continuation,fetcher([older],52)));
 await assert.rejects(()=>safepayDiscovery(cfg,c,t,target,null,fetcher([older],51,[...fillers,{...row,client:{api_key:"wrong"}}])));
 await assert.rejects(()=>safepayDiscovery(cfg,c,t,target,null,fetcher([older],51,[...fillers,{...row,display_amount:"99.99"}])));
 await assert.rejects(()=>safepayDiscovery(cfg,c,t,target,null,fetcher([],0,[])));
});
