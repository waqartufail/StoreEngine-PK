import test from "node:test";
import assert from "node:assert/strict";
import {globalMarkets,registrationMarkets,saveGlobalMarket,requireRegistrationMarket,startMerchantRegistration,finishMerchantVerification,requireStoreActivation} from "../checkout-service/globalMarkets.mjs";
test("only supported market opens registration; closing does not alter existing stores",()=>{
 const state={stores:[{status:"Active",plan:"Lifetime"}]};
 const rows=globalMarkets(state);assert.equal(rows.find(r=>r.country==="PK").storeCount,1);
 assert.throws(()=>saveGlobalMarket(state,{...rows.find(r=>r.country==="AE"),registrationOpen:true}),/not certified/);
 saveGlobalMarket(state,{...rows[0],registrationOpen:false});assert.deepEqual(registrationMarkets(state),[]);assert.equal(state.stores[0].status,"Active");
 assert.throws(()=>requireRegistrationMarket(state,"PK"),/not available/);assert.doesNotThrow(()=>requireStoreActivation(state,state.stores[0]));
});
test("new merchants start one trial only after any required email verification",()=>{
 const state={stores:[]},shop={businessCountry:"PK"};
 const signup=Date.UTC(2026,11,1),verified=Date.UTC(2026,11,8);
 startMerchantRegistration(shop,false,signup);
 assert.equal(shop.status,"AwaitingVerification");assert.equal(shop.plan,"");assert.equal(shop.expiresAt,null);
 assert.throws(()=>requireStoreActivation(state,shop),/verify/);
 assert.equal(finishMerchantVerification(state,shop,verified),true);
 assert.equal(shop.status,"Active");assert.equal(shop.plan,"Trial");assert.equal(shop.expiresAt,"2026-12-22T00:00:00.000Z");
 assert.equal(finishMerchantVerification(state,shop,verified+86400000),false);
 assert.equal(shop.expiresAt,"2026-12-22T00:00:00.000Z");
 const alreadyVerified={businessCountry:"PK"};startMerchantRegistration(alreadyVerified,true,signup);
 assert.deepEqual(alreadyVerified,{businessCountry:"PK",status:"Active",plan:"Trial",expiresAt:"2026-12-15T00:00:00.000Z"});
});
test("existing review, rejected signups, and closed markets are not bypassed",()=>{
 const state={stores:[]},old={businessCountry:"PK",status:"AwaitingVerification",plan:"",expiresAt:null};
 assert.equal(finishMerchantVerification(state,old),false);assert.equal(old.status,"Pending");
 const rejected={businessCountry:"PK"};startMerchantRegistration(rejected,false);
 rejected.status="Rejected";assert.equal(finishMerchantVerification(state,rejected),false);
 assert.equal(rejected.status,"Rejected");assert.equal(rejected.plan,"");
 const closed={businessCountry:"PK"};startMerchantRegistration(closed,false);
 saveGlobalMarket(state,{...globalMarkets(state)[0],registrationOpen:false});
 assert.throws(()=>finishMerchantVerification(state,closed),/not available/);assert.equal(closed.status,"AwaitingVerification");
});

import {allowedGatewayIds,merchantGatewayCatalog} from "../checkout-service/globalMarkets.mjs";
import {paymentProviders} from "./paymentFoundation.mjs";
import {sandboxMethods} from "./sandboxPayments.mjs";
test("Pakistan-first Executive gateway configuration allowlist separates permissions from executable checkout",async()=>{
 const state={stores:[]},shop={id:1,businessCountry:"PK",config:{payments:[]},orders:[],sandboxPayments:[]};state.stores.push(shop);
 assert.deepEqual(allowedGatewayIds(state,"PK"),["safepay","jazzcash","easypaisa","custom"]);assert.deepEqual(allowedGatewayIds(state,"AE"),[]);
 assert.deepEqual(merchantGatewayCatalog(state,shop).gateways.map(x=>x.id).sort(),["custom","easypaisa","jazzcash","safepay"]);
 const form={action:"save",name:"JazzCash",adapterId:"jazzcash",environment:"sandbox",auth:"API Key",requestedEnabled:true,credentials:{apiKey:"merchant",secretKey:"secret"},merchantAccountId:"store_1"};
 const env={PAGES_ORIGIN:"https://storeengine-dev-web.pages.dev",FIREBASE_PROJECT_ID:"buildzy-dev",PAYMENT_ENCRYPTION_SECRET:"a".repeat(32)};
 const rows=await paymentProviders(state,shop,"PUT",form,env);assert.equal(rows[0].configurationAllowed,true);assert.equal(rows[0].credentialsConfigured,true);assert.equal(rows[0].enabled,false);assert.equal(rows[0].merchantAccountId,"store_1");assert.ok(!JSON.stringify(rows).includes("credentialVault"));
 await assert.rejects(()=>paymentProviders(state,shop,"PUT",{...form,name:"Stripe",adapterId:"stripe"},env),/not enabled by Executive/);
 const safepay=await paymentProviders(state,shop,"PUT",{...form,name:"Safepay",adapterId:"safepay"},env);assert.ok(safepay.find(x=>x.adapterId==="safepay").enabled);assert.equal(sandboxMethods(shop,env,state).length,1);
 const pk=globalMarkets(state).find(x=>x.country==="PK");saveGlobalMarket(state,{...pk,paymentGateways:["easypaisa"]});assert.equal(sandboxMethods(shop,env,state).length,0);
 const saved=await paymentProviders(state,shop,"GET",{},env);assert.equal(saved.length,2);assert.ok(saved.every(x=>!x.configurationAllowed&&!x.enabled));
 await assert.rejects(()=>paymentProviders(state,shop,"PUT",{...form,id:rows[0].id},env),/not enabled by Executive/);
 const ae=globalMarkets(state).find(x=>x.country==="AE");saveGlobalMarket(state,{...ae,paymentGateways:["stripe"]});assert.deepEqual(allowedGatewayIds(state,"AE"),["stripe"]);assert.equal(globalMarkets(state).find(x=>x.country==="AE").registrationOpen,false);
 assert.throws(()=>saveGlobalMarket(state,{...pk,paymentGateways:["unknown"]}),/Invalid payment gateway/);
});

import {detectedCountry,merchantRegion,allowedCourierIds,courierConfigurationAllowed,validateRegionalCourierSettings} from "../checkout-service/globalMarkets.mjs";
test("network region detection is informational; Executive region controls courier permissions",()=>{
 const shop={id:1,businessCountry:"PK",config:{couriers:[{name:"PostEx",enabled:true},{name:"DHL Express",enabled:true}],defaultShipper:"PostEx"}},state={stores:[shop]};
 assert.equal(detectedCountry({cf:{country:"PK"}}),"PK");assert.equal(detectedCountry({cf:{country:"XX"}}),null);assert.equal(detectedCountry({headers:new Headers({"CF-IPCountry":"US"})}),null);
 const region=merchantRegion(state,shop,{cf:{country:"AE"}});assert.equal(region.businessCountry,"PK");assert.equal(region.detectedCountry,"AE");assert.equal(region.regionMismatch,true);
 assert.ok(region.allowedCouriers.some(c=>c.id==="postex"));assert.deepEqual(allowedCourierIds(state,"AE"),[]);
 const pk=globalMarkets(state).find(x=>x.country==="PK");saveGlobalMarket(state,{...pk,couriers:["postex","mp"]});
 assert.equal(courierConfigurationAllowed(state,shop,"M&P"),true);assert.equal(courierConfigurationAllowed(state,shop,"DHL Express"),false);
 assert.doesNotThrow(()=>validateRegionalCourierSettings(state,shop,shop.config));
 assert.throws(()=>validateRegionalCourierSettings(state,shop,{...shop.config,couriers:[...shop.config.couriers,{name:"UPS",enabled:true}]}),/not enabled/);
 assert.throws(()=>validateRegionalCourierSettings(state,shop,{...shop.config,defaultShipper:"DHL Express"}),/not enabled/);
 assert.equal(merchantRegion(state,shop,{}).detectedCountry,null);
});

import {allowedMarketplaceIds,marketplaceFinanceAllowed,requireRegionalFinance,regionalFinanceConnections,requireRegionalDispatch} from "../checkout-service/globalMarkets.mjs";
test("regional finance permissions and dispatch apply to registered store, not detected IP",()=>{
 const shop={id:1,businessCountry:"PK"},state={stores:[shop]};
 assert.ok(allowedMarketplaceIds(state,"PK").includes("daraz"));assert.deepEqual(allowedMarketplaceIds(state,"AE"),[]);
 const pk=globalMarkets(state)[0];saveGlobalMarket(state,{...pk,marketplaces:["daraz"],couriers:["postex"]});
 assert.deepEqual(merchantRegion(state,shop,{cf:{country:"US"}}).allowedMarketplaces,["daraz"]);
 assert.equal(marketplaceFinanceAllowed(state,shop,"amazon"),false);
 assert.throws(()=>requireRegionalFinance(state,shop,"amazon"),/not enabled/);
 assert.doesNotThrow(()=>requireRegionalFinance(state,shop,"daraz"));
 assert.deepEqual(regionalFinanceConnections(state,shop,{amazon:"a",daraz:"d"}),{amazon:null,daraz:"d"});
 assert.throws(()=>requireRegionalDispatch(state,shop,{courier:"DHL Express"}),/not available/);
 assert.doesNotThrow(()=>requireRegionalDispatch(state,shop,{courier:"PostEx"}));
 assert.doesNotThrow(()=>requireRegionalDispatch(state,shop,{courier:""}));
 assert.throws(()=>saveGlobalMarket(state,{...pk,marketplaces:["unknown"]}),/Invalid marketplace/);
});

test("new market persists as draft and retains metadata after configuration",()=>{const state={stores:[]};const input={action:"Add",country:"CA",name:"Canada",currency:"CAD",timeZone:"America/Toronto",phoneCode:"+1",languages:["en","fr"]};let rows=saveGlobalMarket(state,input);let ca=rows.find(m=>m.country==="CA");assert.ok(ca);assert.equal(ca.registrationOpen,false);assert.equal(ca.runtimeSupported,false);assert.throws(()=>saveGlobalMarket(state,input),/already exists/);assert.throws(()=>saveGlobalMarket(state,{...input,country:"NZ",timeZone:"Invalid/Zone"}),/time zone/);assert.throws(()=>saveGlobalMarket(state,{...ca,registrationOpen:true}),/not certified/);rows=saveGlobalMarket(state,{...ca,paymentGateways:["stripe"],notes:"Draft review"});ca=rows.find(m=>m.country==="CA");assert.equal(ca.name,"Canada");assert.equal(ca.currency,"CAD");assert.deepEqual(ca.languages,["en","fr"]);assert.deepEqual(ca.paymentGateways,["stripe"]);assert.equal(ca.registrationOpen,false);});

import {platformMethodCountryAllowed} from "../checkout-service/globalMarkets.mjs";
test("regional payment destination isolation uses registered country, not IP",()=>{const state={stores:[]};const pk=globalMarkets(state).find(x=>x.country==="PK"),ae=globalMarkets(state).find(x=>x.country==="AE");assert.throws(()=>saveGlobalMarket(state,{...ae,paymentGateways:["safepay"]}),/Invalid payment gateway/);saveGlobalMarket(state,{...ae,paymentGateways:["stripe"]});assert.equal(platformMethodCountryAllowed(state,{businessCountry:"AE"},{kind:"bank",country:"PK"}),false);assert.equal(platformMethodCountryAllowed(state,{businessCountry:"AE"},{kind:"bank",country:"AE"}),true);assert.equal(platformMethodCountryAllowed(state,{businessCountry:"PK"},{kind:"jazzcash"}),true);saveGlobalMarket(state,{...pk,paymentGateways:["safepay"]});assert.equal(platformMethodCountryAllowed(state,{businessCountry:"PK"},{kind:"jazzcash"}),false);assert.equal(platformMethodCountryAllowed(state,{businessCountry:"AE"},{adapterId:"stripe",country:"AE"}),true);});

import {gatewayConfig} from "./paymentFoundation.mjs";
test("legacy Safepay settings cannot appear or be configured in another business country",()=>{const state={stores:[]},shop={businessCountry:"AE"};assert.equal(gatewayConfig(state,shop,"GET",{}).configurationAllowed,false);assert.throws(()=>gatewayConfig(state,shop,"PUT",{environment:"sandbox",requestedEnabled:true}),/not enabled/);assert.equal(gatewayConfig(state,{businessCountry:"PK"},"GET",{}).provider,"Safepay");});
