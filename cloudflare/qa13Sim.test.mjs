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
for(const p of providers){
 test(p.name+" X03 T02-T06 isolated connection, callbacks, refund and removal",async()=>{
  const {a,env}=await setup({plan:'Apex'}),state={...seed(),globalMarkets:[{country:'PK',paymentGateways:[p.id]}],stores:[a]};
  const config={action:"save",adapterId:p.id,name:p.name,environment:"sandbox",auth:"Bearer Token",requestedEnabled:true,createUrl:"https://gateway.example.com/create",verifyUrl:"https://gateway.example.com/status",refundUrl:"",mapping:{transactionId:"data.id",status:"data.status"},credentials:{apiKey:"synthetic",secretKey:crypto.randomUUID()}};
  await paymentProviders(state,a,"PUT",config,env);
  const provider=a.paymentProviders[0];assert.equal(executableProvider(provider,env),false);
  const sim=simulator(p,"1");
  const start=amount=>createPaymentIntent({storeId:"1",orderId:crypto.randomUUID(),providerId:p.id,environment:'sandbox',amount,currency:'PKR'});
  assert.throws(()=>start(0));assert.throws(()=>sim.open(start(1),"wrong"));
  for(const amount of [1,10001]){
   let intent=start(amount),pending=sim.open(intent,sim.credential);
   assert.throws(()=>sim.open(pending,sim.credential));assert.equal(pending.status,"pending");
   for(const status of ["cancelled","declined","timeout"]){
     assert.throws(()=>sim.receive(pending,sim.send(pending,{status})));assert.equal(pending.status,"pending")
   }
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
  a.sandboxPayments=[{providerId:provider.id,status:"pending"}];
  await paymentProviders(state,a,"PUT",{action:"remove",id:provider.id,updatedAt:provider.updatedAt},env);
  assert.equal((await paymentProviders(state,a,"GET",{},env)).length,0);
  assert.ok(a.paymentProviders[0].removedAt);assert.ok(a.paymentProviders[0].credentialVault);
  sim.disable();assert.throws(()=>sim.open(start(1),sim.credential))
 });
 test(p.name+" integrated simulated checkout and duplicate order",async()=>{
   const {a}=await setup({plan:'Apex'}),state={...seed(),stores:[a],nextOrder:1};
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
   assert.equal(a.orders.length,1);assert.equal(a.products[0].stock,9);
 })
}
for(const cents of [0,1,62500,62501])test("E2E13 UAE charge, shipment and refund "+cents,async()=>{
 const {a}=await setup({plan:"Apex"}),state={...seed(),stores:[a],nextOrder:1},p=providers.find(x=>x.id==="stripe");
 a.products=[{id:1,name:'Tea',category:'Tea',price:500,salePrice:500,weightKg:1,shippingCharge:0,stock:10,version:1,published:true}];
 const [rule]=saveMarket(a,{country:"AE",name:"UAE",enabled:true,shippingEnabled:true,pickup:false,pickupAddress:"",base:100,extraKg:50,includedKg:5,freeShipping:false,freeMinimum:0,taxRate:5,taxShipping:false,maxKg:10,weightTiers:[{upToKg:2,fee:100},{upToKg:5,fee:250}],displayCurrency:"AED",exchangeRate:.013});
 const input={requestId:crypto.randomUUID(),expectedTotal:625,customerName:"Tester",phone:'+971500000000',country:'AE',city:'Dubai',address:'Test address',items:[{productId:1,quantity:1}]};
 const sim=simulator(p,"1"),pending=sim.open(createPaymentIntent({storeId:'1',providerId:p.id,environment:'sandbox',orderId:input.requestId,amount:62500,currency:'PKR'}),sim.credential);
 const quote=sandboxQuote(a,state,input,p,checkout).placed;assert.equal(quote.tax,25);assert.equal(quote.shipping,100);assert.equal(quote.total,625);assert.match(convertedEstimate(rule,625),/8.13/);
 a.config.payments.push({name:p.name,enabled:true,kind:'online',marketGateway:true});
 for(const status of ["declined","timeout","cancelled"])assert.throws(()=>sim.receive(pending,sim.send(pending,{status})));
 const paid=sim.receive(pending,sim.send(pending));const pay=()=>checkout(a,state,{...input,paymentMethod:p.name,paymentReference:paid.transactionId});
 const {createServer,request}=await import("node:http");let mode=409;
 const server=createServer((req,res)=>{setTimeout(()=>{if(mode==="offline"){req.socket.destroy();return}if(mode==="lost"){pay();req.socket.destroy();return}if(mode!==200){res.writeHead(mode);res.end();return}res.end(JSON.stringify(pay()))},30)});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));let order;
 try{const submit=()=>new Promise((resolve,reject)=>{const r=request({host:"127.0.0.1",port:server.address().port,path:"/place",method:"POST"},res=>{let s="";res.on("data",v=>s+=v);res.on("end",()=>resolve({status:res.statusCode,json:()=>JSON.parse(s)}))});r.on("error",reject);r.end(JSON.stringify(input))});
 for(mode of [409,429,503]){assert.equal((await submit()).status,mode);assert.equal(a.orders.length,0)}
 mode="offline";await assert.rejects(submit());assert.equal(a.orders.length,0);
 mode="lost";await assert.rejects(submit());assert.equal(a.orders.length,1);mode=200;order=await (await submit()).json();assert.equal(pay().id,order.id);
 }finally{server.closeAllConnections();server.close()}assert.equal(order.total*100,paid.amount);assert.equal(order.country,'AE');assert.equal(a.orders.length,1);
 const id='AE'+order.id;const result=await trackDhl("synthetic",id,"sandbox",async()=>Response.json({shipments:[{id,status:{statusCode:"delivered",status:"Delivered"}}]}));assert.match(JSON.stringify(result),/delivered/i);
 const refund=()=>sim.receive(paid,sim.send(paid,{status:'refunded',amount:cents,refundId:"r"}));if(!cents||cents>62500)assert.throws(refund);else assert.equal(refund().refunded,cents)
});
