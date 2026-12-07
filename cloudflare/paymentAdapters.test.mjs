import test from "node:test";
import assert from "node:assert/strict";
import {adapterId,trustedHostedUrl,validEmbeddedDescriptor,gatewayCatalog,gatewaySupportsMarket} from "../checkout-service/paymentCatalog.mjs";
import {paymentAdapter,supportedModes,executableProvider} from "./paymentAdapters.mjs";
const env={PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev",FIREBASE_PROJECT_ID:"buildzy-dev",PAYMENT_ENCRYPTION_SECRET:"a".repeat(32)};
const provider={name:"Custom label",adapterId:"safepay",environment:"sandbox",requestedEnabled:true,credentialVault:{}};
test("registry rejects unimplemented and live providers, supports legacy safepay",()=>{
 assert.equal(adapterId({name:"Safepay"}),"safepay");
 assert.equal(adapterId({name:"Safepay",adapterId:"custom"}),"custom");
 assert.deepEqual(supportedModes(provider,env),["hosted","embedded"]);
 assert.equal(executableProvider(provider,env),true);
 for(const p of gatewayCatalog.filter(p=>p.id!=="safepay"))assert.equal(executableProvider({...provider,adapterId:p.id},env),false);
 assert.equal(executableProvider({...provider,environment:"live"},env),false);
 assert.throws(()=>paymentAdapter({...provider,adapterId:"stripe"},{}),/not implemented/);
});
test("adapter returns trusted descriptors, not arbitrary merchant endpoints",async()=>{
 const adapter=paymentAdapter(provider,{apiKey:"merchant",secretKey:"secret"},async(url)=>{assert.equal(url,"https://sandbox.api.getsafepay.com/client/passport/v1/token");return Response.json({data:"passport"});});
 const session={id:"payment",environment:"sandbox",transactionId:"track_test",checkoutMode:"embedded",amount:100,currency:"PKR"};
 const desc=await adapter.checkoutDescriptor(session);
 assert.equal(validEmbeddedDescriptor(desc.embedded,"safepay","payment"),true);
 assert.equal(validEmbeddedDescriptor(desc.embedded,"stripe","payment"),false);
 const hosted=await adapter.checkoutDescriptor({...session,checkoutMode:"hosted"},{successUrl:"https://store.example/?payment=return",cancelUrl:"https://store.example/?payment=cancel",trustedStoreOrigin:"https://store.example"});
 assert.equal(trustedHostedUrl("safepay",hosted.checkoutUrl),true);
 assert.equal(trustedHostedUrl("safepay","https://evil.example/embedded/"),false);
});

test("market rules fail closed until a provider is implemented for that country and currency",()=>{
 assert.equal(gatewaySupportsMarket("safepay","PK","PKR"),true);
 assert.equal(gatewaySupportsMarket("safepay","US","USD"),false);
 assert.equal(gatewaySupportsMarket("stripe","US","USD"),false);
 assert.equal(gatewaySupportsMarket("custom","PK","PKR"),false);
});
