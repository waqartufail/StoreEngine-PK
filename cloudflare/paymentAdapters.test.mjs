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

test("embedded session attaches a guest shopper before tracker creation, hosted is unchanged",async()=>{
 const calls=[];
 const adapter=paymentAdapter(provider,{apiKey:"merchant",secretKey:"secret"},async(url,init)=>{
  const path=new URL(url).pathname,body=JSON.parse(init.body);
  calls.push(path);
  assert.equal(init.headers["X-SFPY-MERCHANT-SECRET"],"secret");
  if(path==="/user/customers/v1/"){assert.deepEqual(body,{use_synthetic:true,is_guest:true,country:"PK"});return Response.json({data:{token:"cus_test-shopper"}});}
  if(path==="/order/payments/v3/"){assert.equal(body.user,calls.includes("/user/customers/v1/")?"cus_test-shopper":undefined);return Response.json({data:{tracker:{token:"track_test",purchase_totals:{quote_amount:{amount:100,currency:"PKR"}}}}});}
  if(path==="/client/passport/v1/token")return Response.json({data:"passport"});
  throw Error("Unexpected URL");
 });
 const intent={id:"payment",environment:"sandbox",status:"created",checkoutMode:"embedded",amount:100,currency:"PKR",input:{country:"PK"}};
 const session=await adapter.createSession(intent);
 assert.deepEqual(session,{transactionId:"track_test",providerShopperId:"cus_test-shopper"});
 assert.deepEqual(calls,["/user/customers/v1/","/order/payments/v3/"]);
 const desc=await adapter.checkoutDescriptor({...intent,...session});
 assert.equal(desc.embedded.shopperId,"cus_test-shopper");assert.equal(desc.embedded.authToken,"passport");assert.equal(JSON.stringify(desc).includes("secret"),false);
 calls.length=0;
 assert.deepEqual(await adapter.createSession({...intent,checkoutMode:"hosted"}),{transactionId:"track_test",providerShopperId:undefined});
 assert.deepEqual(calls,["/order/payments/v3/"]);
});
test("guest shopper rejection stops before creating tracker",async()=>{
 let calls=0;
 const adapter=paymentAdapter(provider,{apiKey:"merchant",secretKey:"secret"},async()=>{calls++;return new Response(null,{status:401});});
 await assert.rejects(adapter.createSession({checkoutMode:"embedded",input:{country:"PK"}}),/guest shopper creation failed/);
 assert.equal(calls,1);
});

import {paymentProviders as registry} from "./paymentFoundation.mjs";
test("removing gateway with pending payment hides it, prevents new checkout, and retains history",async()=>{const record={id:"old",name:"Safepay",adapterId:"safepay",environment:"sandbox",requestedEnabled:true,credentialVault:{iv:"iv",cipher:"cipher"},mapping:{},checkoutMode:"hosted"},shop={id:1,config:{payments:[]},orders:[],paymentProviders:[record],sandboxPayments:[{providerId:"old",status:"pending"}]};const visible=await registry({},shop,"PUT",{action:"remove",id:"old"},{});assert.equal(visible.length,0);assert.equal(shop.paymentProviders[0].requestedEnabled,false);assert.ok(shop.paymentProviders[0].removedAt);assert.deepEqual(shop.paymentProviders[0].credentialVault,record.credentialVault);assert.equal(shop.sandboxPayments[0].status,"pending");assert.equal(executableProvider({...shop.paymentProviders[0],requestedEnabled:true},{}),false);assert.equal((await registry({},shop,"GET",{},{})).length,0);await assert.rejects(registry({},shop,"PUT",{action:"save",id:"old",environment:"sandbox",auth:"Bearer Token",requestedEnabled:true},{}),e=>e.status===404);});
test("unused gateway removal deletes registry entry and is idempotent",async()=>{const shop={id:1,config:{payments:[]},orders:[],paymentProviders:[{id:"unused"}],sandboxPayments:[]};await registry({},shop,"PUT",{action:"remove",id:"unused"},{});assert.equal(shop.paymentProviders.length,0);await registry({},shop,"PUT",{action:"remove",id:"unused"},{});assert.equal(shop.paymentProviders.length,0);});
