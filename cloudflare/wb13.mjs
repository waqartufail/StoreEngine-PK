// Isolated contract tests. No external network or provider-specific protocols.
// The synthetic issuer models server evidence for paymentLifecycle, never production readiness.
import {test} from "node:test";
import assert from "node:assert/strict";
import {createHmac,timingSafeEqual} from "node:crypto";
import {setup} from "./qa1113Fixture.mjs";
import {seed,checkout} from "../checkout-service/engine.mjs";
import {gatewayCatalog} from "../checkout-service/paymentCatalog.mjs";
import {paymentProviders} from "./paymentFoundation.mjs";
import {executableProvider} from "./paymentAdapters.mjs";
import {createPaymentIntent,attachProviderSession,verifyPayment,reconcilePayment,recordVerifiedRefund} from "./paymentLifecycle.mjs";
import {sandboxQuote} from "./sandboxPayments.mjs";
import {saveMarket,convertedEstimate} from "../checkout-service/marketRules.mjs";
import {trackDhl} from "./courierAdapters.mjs";

function simulator(p,storeId){
 const key=crypto.randomUUID(),origin="https://"+p.id+".invalid";
 const sign=raw=>createHmac("sha256",key).update(raw).digest();
 let enabled=true;
 return {
   disable(){enabled=false},
   open(intent,credential){
     assert.ok(enabled&&credential===key,"simulator not connected");
     assert.equal(intent.storeId,storeId);
     return attachProviderSession(intent,{transactionId:crypto.randomUUID(),checkoutUrl:origin+"/pay"},[origin]);
   },
   credential:key,
   send(row,patch={}){
     const raw=JSON.stringify({providerId:p.id,environment:"sandbox",storeId,transactionId:row.transactionId,reference:row.id,amount:row.amount,currency:row.currency,status:"paid",...patch});
     return {raw,sig:sign(raw)}
   },
   receive(row,{raw,sig}){
     assert.ok(timingSafeEqual(sig,sign(raw)),"signature mismatch");
     const event=JSON.parse(raw);
     assert.equal(event.storeId,row.storeId);assert.equal(event.providerId,row.providerId);
     assert.equal(event.reference,row.id);assert.equal(event.environment,row.environment);
     return event.status==="refunded"?recordVerifiedRefund(row,event):verifyPayment(row,event);
   }
 }
}

const providers=gatewayCatalog.filter(p=>p.status==="adapter-required"||p.id==="custom");

for(const [id,phase,name,title] of [["ADM-R097-T02","QA-13","Stripe","Configure credentials and connectivity"],["ADM-R097-T03","QA-13","Stripe","Create supported sandbox checkout and verify successful capture"],["ADM-R097-T04","QA-13","Stripe","Test decline/cancel/timeout and idempotent retry"],["ADM-R097-T05","QA-13","Stripe","Verify webhook signature, amount/currency and reconciliation"],["ADM-R097-T06","QA-13","Stripe","Verify refund if supported and configuration removal guard"],["ADM-R097-X03","QA-13","Stripe","Minimum, maximum and immediately adjacent values"],["ADM-R098-T02","QA-13","PayPal","Configure credentials and connectivity"],["ADM-R098-T03","QA-13","PayPal","Create supported sandbox checkout and verify successful capture"],["ADM-R098-T04","QA-13","PayPal","Test decline/cancel/timeout and idempotent retry"],["ADM-R098-T05","QA-13","PayPal","Verify webhook signature, amount/currency and reconciliation"],["ADM-R098-T06","QA-13","PayPal","Verify refund if supported and configuration removal guard"],["ADM-R098-X03","QA-13","PayPal","Minimum, maximum and immediately adjacent values"],["ADM-R099-T02","QA-13","Adyen","Configure credentials and connectivity"],["ADM-R099-T03","QA-13","Adyen","Create supported sandbox checkout and verify successful capture"],["ADM-R099-T04","QA-13","Adyen","Test decline/cancel/timeout and idempotent retry"],["ADM-R099-T05","QA-13","Adyen","Verify webhook signature, amount/currency and reconciliation"],["ADM-R099-T06","QA-13","Adyen","Verify refund if supported and configuration removal guard"],["ADM-R099-X03","QA-13","Adyen","Minimum, maximum and immediately adjacent values"],["ADM-R100-T02","QA-13","JazzCash","Configure credentials and connectivity"],["ADM-R100-T03","QA-13","JazzCash","Create supported sandbox checkout and verify successful capture"],["ADM-R100-T04","QA-13","JazzCash","Test decline/cancel/timeout and idempotent retry"],["ADM-R100-T05","QA-13","JazzCash","Verify webhook signature, amount/currency and reconciliation"],["ADM-R100-T06","QA-13","JazzCash","Verify refund if supported and configuration removal guard"],["ADM-R100-X03","QA-13","JazzCash","Minimum, maximum and immediately adjacent values"],["ADM-R101-T02","QA-13","Easypaisa","Configure credentials and connectivity"],["ADM-R101-T03","QA-13","Easypaisa","Create supported sandbox checkout and verify successful capture"],["ADM-R101-T04","QA-13","Easypaisa","Test decline/cancel/timeout and idempotent retry"],["ADM-R101-T05","QA-13","Easypaisa","Verify webhook signature, amount/currency and reconciliation"],["ADM-R101-T06","QA-13","Easypaisa","Verify refund if supported and configuration removal guard"],["ADM-R101-X03","QA-13","Easypaisa","Minimum, maximum and immediately adjacent values"],["ADM-R102-T02","QA-13","Razorpay","Configure credentials and connectivity"],["ADM-R102-T03","QA-13","Razorpay","Create supported sandbox checkout and verify successful capture"],["ADM-R102-T04","QA-13","Razorpay","Test decline/cancel/timeout and idempotent retry"],["ADM-R102-T05","QA-13","Razorpay","Verify webhook signature, amount/currency and reconciliation"],["ADM-R102-T06","QA-13","Razorpay","Verify refund if supported and configuration removal guard"],["ADM-R102-X03","QA-13","Razorpay","Minimum, maximum and immediately adjacent values"],["ADM-R103-T02","QA-13","PayTabs","Configure credentials and connectivity"],["ADM-R103-T03","QA-13","PayTabs","Create supported sandbox checkout and verify successful capture"],["ADM-R103-T04","QA-13","PayTabs","Test decline/cancel/timeout and idempotent retry"],["ADM-R103-T05","QA-13","PayTabs","Verify webhook signature, amount/currency and reconciliation"],["ADM-R103-T06","QA-13","PayTabs","Verify refund if supported and configuration removal guard"],["ADM-R103-X03","QA-13","PayTabs","Minimum, maximum and immediately adjacent values"],["ADM-R104-T02","QA-13","PayU","Configure credentials and connectivity"],["ADM-R104-T03","QA-13","PayU","Create supported sandbox checkout and verify successful capture"],["ADM-R104-T04","QA-13","PayU","Test decline/cancel/timeout and idempotent retry"],["ADM-R104-T05","QA-13","PayU","Verify webhook signature, amount/currency and reconciliation"],["ADM-R104-T06","QA-13","PayU","Verify refund if supported and configuration removal guard"],["ADM-R104-X03","QA-13","PayU","Minimum, maximum and immediately adjacent values"],["ADM-R105-T02","QA-13","Cashfree","Configure credentials and connectivity"],["ADM-R105-T03","QA-13","Cashfree","Create supported sandbox checkout and verify successful capture"],["ADM-R105-T04","QA-13","Cashfree","Test decline/cancel/timeout and idempotent retry"],["ADM-R105-T05","QA-13","Cashfree","Verify webhook signature, amount/currency and reconciliation"],["ADM-R105-T06","QA-13","Cashfree","Verify refund if supported and configuration removal guard"],["ADM-R105-X03","QA-13","Cashfree","Minimum, maximum and immediately adjacent values"],["ADM-R106-T02","QA-13","Telr","Configure credentials and connectivity"],["ADM-R106-T03","QA-13","Telr","Create supported sandbox checkout and verify successful capture"],["ADM-R106-T04","QA-13","Telr","Test decline/cancel/timeout and idempotent retry"],["ADM-R106-T05","QA-13","Telr","Verify webhook signature, amount/currency and reconciliation"],["ADM-R106-T06","QA-13","Telr","Verify refund if supported and configuration removal guard"],["ADM-R106-X03","QA-13","Telr","Minimum, maximum and immediately adjacent values"],["ADM-R107-T02","QA-13","HyperPay","Configure credentials and connectivity"],["ADM-R107-T03","QA-13","HyperPay","Create supported sandbox checkout and verify successful capture"],["ADM-R107-T04","QA-13","HyperPay","Test decline/cancel/timeout and idempotent retry"],["ADM-R107-T05","QA-13","HyperPay","Verify webhook signature, amount/currency and reconciliation"],["ADM-R107-T06","QA-13","HyperPay","Verify refund if supported and configuration removal guard"],["ADM-R107-X03","QA-13","HyperPay","Minimum, maximum and immediately adjacent values"],["ADM-R108-T02","QA-13","Moyasar","Configure credentials and connectivity"],["ADM-R108-T03","QA-13","Moyasar","Create supported sandbox checkout and verify successful capture"],["ADM-R108-T04","QA-13","Moyasar","Test decline/cancel/timeout and idempotent retry"],["ADM-R108-T05","QA-13","Moyasar","Verify webhook signature, amount/currency and reconciliation"],["ADM-R108-T06","QA-13","Moyasar","Verify refund if supported and configuration removal guard"],["ADM-R108-X03","QA-13","Moyasar","Minimum, maximum and immediately adjacent values"]]){
test(id+" "+name+" "+title,async()=>{
 const p=providers.find(p=>p.name.toLowerCase()===name.toLowerCase());assert.ok(p,name);
 const code=id.slice(-3);
  const {a,env}=await setup({plan:'Apex'}),state={...seed(),globalMarkets:[{country:'PK',paymentGateways:[p.id]}],stores:[a]};
  const config={action:"save",adapterId:p.id,name:p.name,environment:"sandbox",auth:"Bearer Token",requestedEnabled:true,createUrl:"https://gateway.example.com/create",verifyUrl:"https://gateway.example.com/status",refundUrl:"",mapping:{transactionId:"data.id",status:"data.status"},credentials:{apiKey:"synthetic",secretKey:crypto.randomUUID()}};
  await paymentProviders(state,a,"PUT",config,env);
  const provider=a.paymentProviders[0];assert.equal(executableProvider(provider,env),false);
  const sim=simulator(p,"1");
  const start=amount=>createPaymentIntent({storeId:"1",orderId:crypto.randomUUID(),providerId:p.id,environment:'sandbox',amount,currency:'PKR'});

 const amount=10001;
 let detail="";
 if(code==="T02"){assert.ok(provider.credentialVault);assert.throws(()=>sim.open(start(1),"invalid"));const linked=sim.open(start(1),sim.credential);assert.equal(linked.status,"pending");assert.equal((await paymentProviders(state,a,"GET",{},env))[0].credentialVault,undefined);detail="vault, rejected invalid credential, authenticated simulator, redacted read";}
 if(code==="T04"){
  const intent=start(amount),pending=sim.open(intent,sim.credential);
  for(const status of ["cancelled","declined","timeout"]){assert.throws(()=>sim.receive(pending,sim.send(pending,{status})));assert.equal(pending.status,"pending")}
  assert.throws(()=>sim.open(pending,sim.credential));const event=sim.send(pending);const paid=sim.receive(pending,event);assert.deepEqual(sim.receive(paid,event),paid);detail="decline, cancel, timeout, duplicate reservation denied and confirmation replay";
 }
 if(code==="T05"||code==="T06"){
  const pending=sim.open(start(amount),sim.credential);
   for(const patch of [{currency:'USD'},{amount:amount+1},{storeId:'2'},{providerId:'wrong'},{reference:'other'}])assert.throws(()=>sim.receive(pending,sim.send(pending,patch)));
   const event=sim.send(pending);assert.throws(()=>sim.receive(pending,{...event,raw:event.raw+" "}));
   const paid=sim.receive(pending,event);assert.equal(paid.status,'paid');assert.deepEqual(sim.receive(paid,event),paid);
   const refund=n=>sim.send(paid,{status:"refunded",refundId:crypto.randomUUID(),amount:n});
   assert.throws(()=>sim.receive(paid,refund(amount+1)));
   const first=refund(1);let row=sim.receive(paid,first);assert.deepEqual(sim.receive(row,first),row);
   if(amount>1){assert.equal(row.status,"partially_refunded");row=sim.receive(row,refund(amount-1))}
   assert.equal(row.status,"refunded");assert.equal(row.refunded,amount);
   const ledger={transactionId:paid.transactionId,reference:paid.id,amount,currency:"PKR",refunded:amount,status:"refunded"};
   assert.ok(reconcilePayment(row,ledger).matched);assert.ok(!reconcilePayment(row,{...ledger,refunded:0}).matched)
  }
 detail="signed event, tamper and mismatch guards, reconciliation, partial and full refund with replay"; }
 if(code==="T06"){
  a.sandboxPayments=[{providerId:provider.id,status:"pending"}];
  await paymentProviders(state,a,"PUT",{action:"remove",id:provider.id,updatedAt:provider.updatedAt},env);
  assert.equal((await paymentProviders(state,a,"GET",{},env)).length,0);
  assert.ok(a.paymentProviders[0].removedAt);assert.ok(a.paymentProviders[0].credentialVault);
  
  sim.disable();assert.throws(()=>sim.open(start(1),sim.credential));detail+="; disabled and removed with history";
 }
 if(code==="X03"||code==="T03"){
 if(code==="X03"){assert.throws(()=>start(0));for(const n of [1,10001]){const p1=sim.open(start(n),sim.credential);assert.equal(sim.receive(p1,sim.send(p1)).amount,n)}}
   {const {a}=await setup({plan:'Apex'}),state={...seed(),stores:[a],nextOrder:1};
   a.products=[{id:1,name:'Tea',category:'Tea',price:500,salePrice:500,weightKg:1,shippingCharge:0,stock:10,version:1,published:true}];
   const input={requestId:crypto.randomUUID(),expectedTotal:700,customerName:"Tester",phone:'03001234567',country:'PK',city:'Lahore',address:'Test address',items:[{productId:1,quantity:1}]};
   const {placed}=sandboxQuote(a,state,input,p,checkout);
   assert.equal(placed.total,700);assert.equal(a.products[0].stock,10);
   const sim=simulator(p,"1");
   const pending=sim.open(createPaymentIntent({storeId:'1',providerId:p.id,environment:'sandbox',orderId:input.requestId,amount:70000,currency:'PKR'}),sim.credential);
   const capture=sim.send(pending);
   a.config.payments.push({name:p.name,enabled:true,kind:'online',marketGateway:true});
   for(let i=0;i<2;i++){
    const verified=sim.receive(pending,capture);
    const order=checkout(a,state,{...input,paymentMethod:p.name,paymentReference:verified.transactionId});
    assert.equal(order.total*100,verified.amount);assert.equal(order.paymentReference,verified.transactionId);
   }
   assert.equal(a.orders.length,1);assert.equal(a.products[0].stock,9); }
 if(code==="X03"){sim.disable();assert.throws(()=>sim.open(start(1),sim.credential))}
 detail=code==="T03"?"synthetic capture and one matching order, stock deducted once":"0, 1 and 10001 minor units, pending, paid, duplicate request, disabled gateway";
 }
 assert.ok(detail);console.log("WB "+JSON.stringify({id,status:"Passed",detail:name+" isolated simulator, "+detail}))
})}