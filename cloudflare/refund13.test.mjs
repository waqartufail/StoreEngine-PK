import {setup} from './qa1113Fixture.mjs';
import assert from 'node:assert/strict';import {test} from 'node:test';
import {seed,checkout} from '../checkout-service/engine.mjs';
import {beginSandboxPayment,finishSandboxPayment,sandboxStatus} from "./sandboxPayments.mjs";
import {reserveRefund,completeRefund} from './gatewayRefunds.mjs';
import {affiliateAdmin,reconcileGrowth} from './growth.mjs';
const provider={id:'sp',name:"Safepay",adapterId:'safepay',environment:'sandbox',credentialVault:{},requestedEnabled:true};
for(const value of [0.01,700])test("sandbox integrated "+value,async()=>{
 const {a}=await setup({plan:'Apex'}),state={...seed(),stores:[a],nextOrder:1};
 a.paymentProviders=[provider];a.products=[{id:1,name:'Tea',category:'Tea',price:500,salePrice:500,weightKg:1,shippingCharge:0,stock:10,version:1,published:true}];
 a.growth={config:{enabled:true,affiliateEnabled:true,startedAt:'2020-01-01'},ledger:[],referrals:{},affiliates:[{uid:'partner',code:'PARTNER',status:'Active',rate:5,kind:'percent'}]};
 const b={requestId:crypto.randomUUID(),expectedTotal:700,customerUid:'one',affiliateCode:'PARTNER',customerName:"Tester",phone:'03001234567',country:'PK',city:'Lahore',address:'Test address',items:[{productId:1,quantity:1}]};
 const access=crypto.randomUUID(),begin=()=>beginSandboxPayment(a,state,b,provider,access,checkout);
 const {session}=begin();assert.equal(session.amount,70000);assert.equal(begin().created,false);assert.equal(a.products[0].stock,10);session.transactionId="track_123";session.status="pending";
 const data={token:"track_123",environment:"sandbox",state:"TRACKER_ENDED",metadata:{order_id:{value:b.requestId}},purchase_totals:{quote_amount:{amount:70000,currency:"PKR"}},charge:{capture:{token:"cap_123",tracker:"track_123",kind:"CAPTURE",totals:{amount:70000,currency:"PKR"}}}};
 const paid=finishSandboxPayment(a,state,session,provider,data,checkout),shop=state.stores[0];assert.equal(paid.status,"paid");finishSandboxPayment(shop,state,paid,provider,data,checkout);const o=shop.orders[0];assert.equal(shop.orders.length,1);assert.equal(shop.products[0].stock,9);assert.equal(sandboxStatus(shop,paid).order.total,700);assert.equal(o.total,700);assert.equal(o.gatewayPayment.captureId,'cap_123');o.status="Delivered";reconcileGrowth(shop);assert.equal(shop.growth.ledger[0].points,5);
 affiliateAdmin(shop,{},'GET');const payout=shop.growth.commissions[0];assert.equal(payout.amount,25);affiliateAdmin(shop,{action:'commission',status:'Approved',orderId:o.id},"POST");assert.equal(payout.status,'Approved');const refund={amount:value,requestId:crypto.randomUUID(),confirmed:true,reason:'Test'};assert.ok(reserveRefund(shop,o.id,refund).created);assert.equal(reserveRefund(shop,o.id,refund).created,false);completeRefund(shop,o.id,refund.requestId,true);assert.equal(o.refunds[0].amount,value);affiliateAdmin(shop,{},"GET");assert.equal(payout.status,"Rejected");assert.equal(payout.orderId,o.id);reconcileGrowth(shop);assert.equal(shop.growth.ledger.reduce((n,r)=>n+r.points,0),0);assert.equal(shop.products[0].stock,9)
})