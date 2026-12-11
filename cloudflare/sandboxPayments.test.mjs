import test from "node:test";
import assert from "node:assert/strict";
import {sandboxCheckoutOrigin,sandboxMethods,beginSandboxPayment,finishSandboxPayment,findSandboxPayment,findSandboxReturn,sandboxStatus,canResumeEmbedded} from "./sandboxPayments.mjs";
const provider={id:"sp",name:"Safepay",environment:"sandbox",requestedEnabled:true,credentialVault:{}};
const input={requestId:"order-ref",expectedTotal:50,country:"PK"},access="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa";
const env={PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev",FIREBASE_PROJECT_ID:"buildzy-dev",PAYMENT_ENCRYPTION_SECRET:"a".repeat(32)};
const setup=()=>{const shop={id:1,config:{payments:[]},paymentProviders:[provider],orders:[],stock:1};return {shop,state:{stores:[shop],nextOrder:1}};};
function checkout(s,d,b){s.stock--;if(s.stock<0)throw Error("Stock unavailable");const order={id:d.nextOrder++,requestId:b.requestId,total:50,paymentMethod:b.paymentMethod};s.orders.push(order);return order;}
const data={token:"track_123",environment:"sandbox",state:"TRACKER_ENDED",metadata:{order_id:{value:"order-ref"}},purchase_totals:{quote_amount:{amount:5000,currency:"PKR"}},charge:{capture:{token:"cap_123",tracker:"track_123",kind:"CAPTURE",totals:{amount:5000,currency:"PKR"}}}};
test("only DEV sandbox is advertised; quote does not mutate stock or order counter",()=>{const {shop,state}=setup();assert.equal(sandboxMethods(shop,env).length,1);assert.equal(sandboxMethods(shop,{...env,FIREBASE_PROJECT_ID:"buildzy-qa"}).length,0);const {session,created}=beginSandboxPayment(shop,state,input,provider,access,checkout);assert.equal(created,true);assert.equal(session.amount,5000);assert.equal(shop.stock,1);assert.equal(state.nextOrder,1);assert.equal(beginSandboxPayment(shop,state,input,provider,access,checkout).created,false);assert.throws(()=>findSandboxPayment(shop,input.requestId,"wrong"));});
test("verified payment finalizes order once, never before capture",()=>{const {shop,state}=setup();const {session}=beginSandboxPayment(shop,state,input,provider,access,checkout);session.status="pending";session.transactionId="track_123";assert.equal(finishSandboxPayment(shop,state,session,provider,{...data,state:"TRACKER_STARTED"},checkout).status,"pending");assert.equal(shop.orders.length,0);const done=finishSandboxPayment(shop,state,session,provider,data,checkout);const committed=state.stores[0];assert.equal(committed.stock,0);assert.equal(committed.orders[0].paymentVerified,true);assert.equal(sandboxStatus(committed,done).order.id,1);assert.equal(finishSandboxPayment(committed,state,done,provider,data,checkout).status,"paid");assert.equal(committed.orders.length,1);});
test("paid but stock unavailable is review, without partial order or inventory mutation",()=>{const {shop,state}=setup();const {session}=beginSandboxPayment(shop,state,input,provider,access,checkout);session.status="pending";session.transactionId="track_123";shop.stock=0;assert.equal(finishSandboxPayment(shop,state,session,provider,data,checkout).status,"review");assert.equal(shop.stock,0);assert.equal(shop.orders.length,0);assert.equal(state.nextOrder,1);});

test("Sandbox return is limited to the canonical DEV or the store's active authorized custom domain",()=>{
 const {shop}=setup();
 shop.domainAddon={license:{status:"Approved"},domain:{status:"Active",hostname:"test-store.example"}};
 assert.equal(sandboxCheckoutOrigin(shop,env,env.PAGES_ORIGIN),env.PAGES_ORIGIN);
 assert.equal(sandboxCheckoutOrigin(shop,env,"https://test-store.example"),"https://test-store.example");
 for(const origin of ["https://other-store.example","http://test-store.example","https://test-store.example:8443","https://test-store.example.evil.example"])assert.equal(sandboxCheckoutOrigin(shop,env,origin),"");
 assert.equal(sandboxCheckoutOrigin(shop,{...env,FIREBASE_PROJECT_ID:"buildzy-qa"},"https://test-store.example"),"");
 shop.domainAddon.domain.status="Pending";assert.equal(sandboxCheckoutOrigin(shop,env,"https://test-store.example"),"");
 shop.domainAddon.domain.status="Active";shop.domainAddon.license.status="Pending";assert.equal(sandboxCheckoutOrigin(shop,env,"https://test-store.example"),"");
 assert.equal(sandboxCheckoutOrigin(shop,{...env,CUSTOM_DOMAIN_SELF_SERVICE:"true"},"https://test-store.example"),"https://test-store.example");
});

test("hosted return without browser access verifies only exact existing tracker and never exposes receipt",()=>{
 const {shop,state}=setup();const {session}=beginSandboxPayment(shop,state,input,provider,access,checkout);
 session.status="pending";session.transactionId="track_123";
 assert.equal(findSandboxReturn(shop,input.requestId,"track_123"),session);
 assert.throws(()=>findSandboxReturn(shop,input.requestId,"track_other"));
 assert.throws(()=>findSandboxReturn(shop,"wrong-id","track_123"));
 const done=finishSandboxPayment(shop,state,session,provider,data,checkout);
 assert.equal(done.status,"paid");
 assert.deepEqual(sandboxStatus(state.stores[0],done,false),{status:"paid",order:null});
 assert.equal(sandboxStatus(state.stores[0],done,true).order.id,done.orderId);
});

test("terminal sandbox variant completes existing order once without another charge",()=>{
 const {shop,state}=setup();const {session}=beginSandboxPayment(shop,state,input,provider,access,checkout);
 session.status="pending";session.transactionId="track_123";
 const variant={...data,client:"merchant",mode:"payment",intent:"CYBERSOURCE",next_actions:{CYBERSOURCE:{kind:"NOOP"}},charge:{...data.charge,balance:{amount:5000,currency:"PKR"},capture:{...data.charge.capture,kind:"SALE"}}};
 const done=finishSandboxPayment(shop,state,session,provider,variant,checkout,undefined,undefined,"merchant");
 assert.equal(done.status,"paid");assert.equal(state.stores[0].orders.length,1);assert.equal(state.stores[0].stock,0);
 assert.equal(finishSandboxPayment(state.stores[0],state,done,provider,variant,checkout,undefined,undefined,"merchant").orderId,done.orderId);
 assert.equal(state.stores[0].orders.length,1);
});

test("checkout mode is store provider specific and is frozen on the payment session",()=>{
 const {shop,state}=setup();
 const other={...provider,id:"other",name:"Other",checkoutMode:"embedded"};
 shop.paymentProviders=[{...provider,checkoutMode:"embedded"},other];
 const methods=sandboxMethods(shop,env);
 assert.equal(methods.length,1);assert.equal(methods[0].checkoutMode,"embedded");
 const {session}=beginSandboxPayment(shop,state,input,shop.paymentProviders[0],access,checkout);
 assert.equal(session.checkoutMode,"embedded");
 shop.paymentProviders[0].checkoutMode="hosted";
 assert.equal(beginSandboxPayment(shop,state,input,shop.paymentProviders[0],access,checkout).session.checkoutMode,"embedded");
 assert.equal(sandboxMethods(shop,env)[0].checkoutMode,"hosted");
});

test("embedded recovery is limited to a matching unstarted tracker, never a submitted or captured payment",()=>{
 const {shop,state}=setup();const {session}=beginSandboxPayment(shop,state,input,{...provider,checkoutMode:"embedded"},access,checkout);session.status="pending";session.transactionId="track_123";
 const started={...data,client:"merchant",mode:"payment",intent:"CYBERSOURCE",state:"TRACKER_STARTED",next_actions:{CYBERSOURCE:{kind:"PAYER_AUTH_SETUP"}},charge:{}};
 assert.equal(canResumeEmbedded(session,started,"merchant"),true);
 assert.equal(canResumeEmbedded({...session,embeddedSubmitted:true},started,"merchant"),false);
 assert.equal(canResumeEmbedded({...session,checkoutMode:"hosted"},started,"merchant"),false);
 assert.equal(canResumeEmbedded(session,{...started,state:"TRACKER_ENDED"},"merchant"),false);
 assert.equal(canResumeEmbedded(session,{...started,charge:{capture:{token:"cap_123"}}},"merchant"),false);
 assert.equal(canResumeEmbedded(session,{...started,next_actions:{CYBERSOURCE:{kind:"PAYER_AUTH_ENROLLMENT"}}},"merchant"),false);
 assert.equal(canResumeEmbedded(session,{...started,client:"other"},"merchant"),false);
 assert.equal(canResumeEmbedded(session,{...started,purchase_totals:{quote_amount:{amount:1,currency:"PKR"}}},"merchant"),false);
});

import {assessOrderRisk,riskPolicy,saveRiskPolicy,fraudHeld} from "../checkout-service/fraudRisk.mjs";
test("DEV-094 capture stays paid when risk changes after hosted checkout starts",()=>{const {shop,state}=setup();const phone="03001234567",b={...input,phone};const screened=(s,d,i)=>{const o=checkout(s,d,i);o.phone=i.phone;o.isCod=false;o.status="Pending";o.booking="Unbooked";o.fraudRisk=assessOrderRisk(s,o);return o;};const {session}=beginSandboxPayment(shop,state,b,provider,access,screened);session.status="pending";session.transactionId="track_123";saveRiskPolicy(shop,{...riskPolicy(shop),enabled:true,blockPhones:[phone],denyBlocked:true});const done=finishSandboxPayment(shop,state,session,provider,data,screened);assert.equal(done.status,"paid");assert.equal(state.stores[0].orders[0].paymentVerified,true);assert.equal(fraudHeld(state.stores[0].orders[0]),true);assert.equal(sandboxStatus(state.stores[0],done,true).order.fraudRisk,undefined);});
