import test from "node:test";
import assert from "node:assert/strict";
import {createPaymentIntent,attachProviderSession,verifyPayment,recordVerifiedRefund,reconcilePayment} from "./paymentLifecycle.mjs";
test("payment lifecycle rejects mismatches and duplicate refunds",()=>{
 const i=createPaymentIntent({id:"intent",storeId:"store",orderId:"order",providerId:"provider",environment:"sandbox",amount:1000,currency:"PKR"});
 assert.throws(()=>attachProviderSession(i,{transactionId:"tx",checkoutUrl:"https://evil.example"},["https://pay.example"]));
 const p=attachProviderSession(i,{transactionId:"tx",checkoutUrl:"https://pay.example/checkout"},["https://pay.example"]);
 const e={transactionId:"tx",reference:"intent",amount:1000,currency:"PKR",status:"paid"};
 assert.throws(()=>verifyPayment(p,{...e,amount:1}));
 const paid=verifyPayment(p,e);
 const refund={transactionId:"tx",currency:"PKR",status:"refunded",refundId:"r1",amount:400};
 const partial=recordVerifiedRefund(paid,refund);
 assert.equal(recordVerifiedRefund(partial,refund).refunded,400);
 assert.throws(()=>recordVerifiedRefund(partial,{...refund,refundId:"r2",amount:700}));
 assert.equal(reconcilePayment(paid,{...e,refunded:0}).matched,true);
});
