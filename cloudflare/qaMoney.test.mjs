import test from "node:test";
import assert from "node:assert/strict";
import {sandboxCheckoutOrigin,sandboxMethods,beginSandboxPayment,finishSandboxPayment,findSandboxPayment,findSandboxReturn,sandboxStatus,canResumeEmbedded} from "./sandboxPayments.mjs";
const provider={id:"sp",name:"Safepay",environment:"sandbox",requestedEnabled:true,credentialVault:{}};
const input={requestId:"order-ref",expectedTotal:50,country:"PK"},access="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa";
const env={PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev",FIREBASE_PROJECT_ID:"buildzy-dev",PAYMENT_ENCRYPTION_SECRET:"a".repeat(32)};
const setup=()=>{const shop={id:1,config:{payments:[]},paymentProviders:[provider],orders:[],stock:1};return {shop,state:{stores:[shop],nextOrder:1}};};
function checkout(s,d,b){s.stock--;if(s.stock<0)throw Error("Stock unavailable");const order={id:d.nextOrder++,requestId:b.requestId,total:b.expectedTotal,paymentMethod:b.paymentMethod};s.orders.push(order);return order;}
const data={token:"track_123",environment:"sandbox",state:"TRACKER_ENDED",metadata:{order_id:{value:"order-ref"}},purchase_totals:{quote_amount:{amount:5000,currency:"PKR"}},charge:{capture:{token:"cap_123",tracker:"track_123",kind:"CAPTURE",totals:{amount:5000,currency:"PKR"}}}};

for(const amount of [0,0.01,100.01])test("E2E-08 amount "+amount,()=>{
 const {shop,state}=setup(),b={...input,expectedTotal:amount};
 const start=()=>beginSandboxPayment(shop,state,b,provider,access,checkout);
 if(!amount){assert.throws(start);assert.equal(shop.stock,1);return}
 const {session}=start();assert.equal(start().created,false);const minor=Math.round(amount*100);assert.equal(session.amount,minor);
 session.status="pending";session.transactionId="track_123";
 const d=structuredClone(data);d.purchase_totals.quote_amount.amount=minor;d.charge.capture.totals.amount=minor;
 const finish=(s,session,d)=>finishSandboxPayment(s,state,session,provider,d,checkout);
 assert.equal(finish(shop,session,{...d,state:"TRACKER_STARTED"}).status,"pending");
 const done=finish(shop,session,d),s=state.stores[0];assert.equal(s.stock,0);assert.equal(s.orders[0].total,amount);assert.equal(s.orders[0].paymentVerified,true);assert.equal(finish(s,done,d).status,"paid");assert.equal(s.orders.length,1)
});
import {reserveRefund,refundBalance,validateRefundAck,completeRefund} from "./gatewayRefunds.mjs";import {safepayClient} from "./safepayCheckout.mjs";import {courierAdapter,trackDhl,saveDhlTracking,dhlTrackingView} from "./courierAdapters.mjs";
const p={id:"order-ref",orderId:1,status:"paid",providerId:"p",transactionId:"track_test",captureId:"cap_test",currency:"PKR",amount:10000},req={requestId:"11111111-1111-4111-8111-111111111111",amount:25,reason:"test",confirmed:true};
const refundShop=()=>({orders:[{id:1,total:100,paymentVerified:true,gatewayPayment:{providerId:"p",adapterId:"safepay",environment:"sandbox",tracker:"track_test",captureId:"cap_test"}}],sandboxPayments:[p],paymentProviders:[{id:"p",environment:"sandbox",credentialVault:{}}]});

for(const amount of [0,.01,100,100.01])test("E2E-09 refund "+amount,()=>{
 const s=refundShop(),request={...req,amount};const run=()=>reserveRefund(s,1,request);
 if(!amount||amount>100){assert.throws(run);return}
 assert.equal(run().created,true);assert.equal(run().created,false);completeRefund(s,1,request.requestId,true);assert.equal(s.orders[0].refunds[0].amount,amount);assert.equal(s.orders[0].refunds.length,1)
})