import test from "node:test";
import assert from "node:assert/strict";
import {createHmac} from "node:crypto";
import {signedSafepayEvent,verifiedSafepayCapture,validateSuccessEvent,safepayTrackerDiagnostic} from "./safepayEvidence.mjs";
const intent={id:"order-ref",transactionId:"track_123",environment:"sandbox",amount:5000,currency:"PKR"};
const tracker={token:"track_123",environment:"sandbox",state:"TRACKER_ENDED",metadata:{order_id:{value:"order-ref"}},purchase_totals:{quote_amount:{amount:5000,currency:"PKR"}},charge:{capture:{token:"cap_123",tracker:"track_123",kind:"CAPTURE",totals:{amount:5000,currency:"PKR"}}}};
const event={token:"evt_123",type:"payment.succeeded",merchant_api_key:"merchant",data:{tracker:"track_123",state:"TRACKER_ENDED",metadata:{order_id:"order-ref"},amount:5000,currency:"PKR"}};
test("HMAC authenticates exact bytes; rejects tampering and wrong secret",async()=>{const raw=JSON.stringify(event),sig=createHmac("sha512","test-secret").update(raw).digest("hex");assert.deepEqual(await signedSafepayEvent(raw,sig,"test-secret"),event);await assert.rejects(signedSafepayEvent(raw+" ",sig,"test-secret"));await assert.rejects(signedSafepayEvent(raw,sig,"other-secret"));});
test("reporter requires matching captured amount, reference, tracker and environment",()=>{assert.equal(verifiedSafepayCapture(intent,tracker).captureId,"cap_123");assert.equal(verifiedSafepayCapture(intent,{tracker}).status,"paid");assert.equal(verifiedSafepayCapture(intent,{...tracker,state:"TRACKER_STARTED"}),null);assert.throws(()=>verifiedSafepayCapture({...intent,amount:1},tracker));assert.throws(()=>verifiedSafepayCapture({...intent,id:"other"},tracker));assert.throws(()=>verifiedSafepayCapture({...intent,environment:"live"},tracker));assert.throws(()=>verifiedSafepayCapture(intent,{...tracker,charge:{}}));});
test("signed event still requires merchant and order matching",()=>{assert.equal(validateSuccessEvent(intent,event,"merchant"),true);assert.throws(()=>validateSuccessEvent(intent,event,"other"));assert.throws(()=>validateSuccessEvent(intent,{...event,data:{...event.data,amount:1}},"merchant"));assert.equal(validateSuccessEvent(intent,{...event,type:"payment.failed"},"merchant"),false);});

test("diagnostics expose only safe tracker status and reject other merchants",()=>{
 const data={...tracker,state:"TRACKER_STARTED",client:{api_key:"merchant"},next_actions:{CYBERSOURCE:{kind:"PAYER_AUTH_SETUP"}},intent:"CYBERSOURCE",customer:{email:"private@example.com"},charge:{}};
 assert.deepEqual(safepayTrackerDiagnostic(intent,data,"merchant"),{providerState:"TRACKER_STARTED",nextAction:"PAYER_AUTH_SETUP",capturePresent:false});
 assert.throws(()=>safepayTrackerDiagnostic(intent,data,"different"));
 assert.throws(()=>safepayTrackerDiagnostic({...intent,transactionId:"other"},data,"merchant"));
});

test("capture mismatch diagnostics distinguish reference, quote, missing capture and capture totals",()=>{
 assert.throws(()=>verifiedSafepayCapture({...intent,id:"other"},tracker),/order reference/);
 assert.throws(()=>verifiedSafepayCapture({...intent,amount:1},tracker),/quoted amount/);
 assert.throws(()=>verifiedSafepayCapture(intent,{...tracker,charge:{}}),/no confirmed capture/);
 assert.throws(()=>verifiedSafepayCapture(intent,{...tracker,charge:{capture:{...tracker.charge.capture,totals:{currency:"PKR",amount:1}}}}),/captured amount/);
});
