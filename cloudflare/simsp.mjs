import {setup} from "./simfixture.mjs";
import assert from "node:assert/strict";
const x=await setup();
const identity=globalThis.fetch;
let tracker,created=0;
globalThis.fetch=async(url,o)=>{
 const u=new URL(url);
 if(u.hostname==="identitytoolkit.googleapis.com")return identity(url,o);
 assert.equal(u.origin,"https://sandbox.api.getsafepay.com");
 assert.equal(o.headers["X-SFPY-MERCHANT-SECRET"],"synthetic-only");
 let data;
 if(u.pathname.includes("passport"))data="test-passport";
 else if(u.pathname.includes("customers"))data={token:"cus_fixture"};
 else if(u.pathname==="/order/payments/v3/"){
 const b=JSON.parse(o.body);assert.equal(b.merchant_api_key,"fixture");assert.equal(b.currency,"PKR");assert.equal(b.amount,1500000);created++;
 tracker={token:"track_qa07",state:"TRACKER_STARTED",environment:"sandbox",client:b.merchant_api_key,mode:b.mode,intent:b.intent,next_actions:{CYBERSOURCE:{kind:"PAYER_AUTH_SETUP"}},purchase_totals:{quote_amount:{amount:b.amount,currency:b.currency}},metadata:b.metadata,merchant_api_key:b.merchant_api_key};data={tracker};
 }else if(u.pathname==="/reporter/api/v1/payments/track_qa07")data={tracker};
 else throw Error("Unexpected provider operation");
 return Response.json({data})
};
const ok=async r=>{const z=await r;assert.equal(z.code,200,z.code+" "+z.data?.message);return z.data};
const owner=(path,body,method=body?"PUT":"GET")=>ok(x.api("/owner/"+path,method,body,x.executive));
const payload={action:"save",name:"Safepay QA",adapterId:"safepay",environment:"sandbox",auth:"API Key",checkoutMode:"embedded",requestedEnabled:false,credentials:{apiKey:"fixture",secretKey:"synthetic-only"}};
for (const [kind,value] of [["absent",undefined],["short","s".repeat(31)],["object",{value:"s".repeat(64)}]]) {
 x.env.PAYMENT_ENCRYPTION_SECRET=value;
 const r=await x.api("/owner/payment-providers","PUT",payload,x.executive);
 assert.equal(r.code,503);assert.equal(r.data.message,"Platform payment encryption is not configured.");
 assert.equal((await owner("payment-providers")).length,0);console.log("OK invalid binding rejected without mutation",kind);
}
x.env.PAYMENT_ENCRYPTION_SECRET="x".repeat(32);
const [p]=await owner("payment-providers",payload);
console.log("OK 32 character string accepted");
assert.ok(p.credentialsConfigured&&!p.credentialVault&&!p.connectionVerifiedAt);
assert.equal((await owner("payment-providers/test",{id:p.id},"POST")).authenticated,true);
const methods=await owner("payment-methods"),m=methods.find(v=>v.providerId===p.id);
assert.ok(m.apiReady&&m.apiRuntimeReady&&!m.enabled);m.enabled=true;m.country="PK";
await owner("payment-methods",{methods});
console.log("OK sandbox connection and activation on isolated Worker");
const a=(await x.login("a")).data.token,b=(await x.login("b")).data.token;
const api=(data,t=a)=>x.api("/admin/subscription-payments",data?"POST":"GET",data,t);
const body={action:"create",name:"Momentum",fee:15000,paymentMethod:m.kind,expectedCheckoutMode:"embedded"};
assert.ok((await api({...body,fee:1})).code>=400);
const row=await ok(api(body));
assert.equal(row.environment,"sandbox");assert.equal(row.amount,1500000);assert.ok(row.embedded&&!row.embeddedSubmitted&&!row.captureId);
const repeat=await api(body);assert.ok([400,409].includes(repeat.code));assert.match(repeat.data.message,/existing payment/i);
assert.equal((await ok(api())).length,1);
assert.equal((await ok(api(null,b))).length,0);
assert.ok((await api({action:"resume",id:row.id},b)).code>=400);
tracker.client="mismatch";assert.equal((await api({action:"resume",id:row.id})).code,409);tracker.client="fixture";
const resumed=await ok(api({action:"resume",id:row.id}));assert.equal(resumed.id,row.id);assert.ok(resumed.embedded&&!resumed.embeddedSubmitted);
const verify=await ok(api({action:"verify",id:row.id}));assert.equal(verify.status,"pending");assert.ok(!verify.embeddedSubmitted&&!verify.captureId);assert.equal(created,1);
console.log("OK QA-07 SIMULATED amount, wrong fee, pending duplicate, tenant isolation, resume and verify without capture");