import {availablePlanNames} from "./planCatalog.mjs";
import {gatewayCatalog,catalogEntry} from "./paymentCatalog.mjs";
// Platform registration markets are distinct from each merchant's delivery markets.
// Only PK has the existing registration/billing/checkout implementation.
const presets=[
 ["PK","Pakistan","PKR","Asia/Karachi","+92",["en","ur"]],
 ["AE","United Arab Emirates","AED","Asia/Dubai","+971",["ar","en"]],
 ["SA","Saudi Arabia","SAR","Asia/Riyadh","+966",["ar","en"]],
 ["GB","United Kingdom","GBP","Europe/London","+44",["en"]],
 ["US","United States","USD","America/New_York","+1",["en"]],
 ["IN","India","INR","Asia/Kolkata","+91",["en","hi"]]
];
const extraPresets=state=>(state?.globalMarkets||[]).filter(r=>r.custom===true&&!presets.some(p=>p[0]===r.country)).map(r=>[r.country,r.name,r.currency,r.timeZone,r.phoneCode,r.languages]);
const marketPresets=state=>[...presets,...extraPresets(state)];
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
export const businessCountry=shop=>shop?.businessCountry||"PK";
export const regionalCourierCatalog=Object.freeze([
 {id:"postex",name:"PostEx"},{id:"tcs",name:"TCS"},{id:"leopards",name:"Leopards"},{id:"mp",name:"M&P"},
 {id:"dhl",name:"DHL Express"},{id:"fedex",name:"FedEx"},{id:"ups",name:"UPS"},{id:"aramex",name:"Aramex"},{id:"custom",name:"Custom courier"}
]);
export function regionalCourierId(name){
 const n=String(name||"").trim().toLowerCase();
 if(n==="dhl express")return "dhl";
 if(n==="m&p"||n==="m & p"||n==="muller & phipps")return "mp";
 return regionalCourierCatalog.some(c=>c.id===n)?n:"custom";
}
export function allowedCourierIds(state,country){
 if(!marketPresets(state).some(p=>p[0]===country))return [];
 const saved=state?.globalMarkets?.find(r=>r.country===country)?.couriers;
 return Array.isArray(saved)?[...new Set(saved.filter(id=>regionalCourierCatalog.some(c=>c.id===id)))]:country==="PK"?["postex","tcs","leopards","mp","dhl","fedex","ups","aramex","custom"]:[];
}
export const courierConfigurationAllowed=(state,shop,name)=>allowedCourierIds(state,businessCountry(shop)).includes(regionalCourierId(name));
// Cloudflare's approximate network country is informational, never a tenant authorization input.
export function detectedCountry(request){
 const country=request?.cf?.country;
 return typeof country==="string"&&/^[A-Z]{2}$/.test(country)&&!["XX","T1","ZZ"].includes(country)?country:null;
}
// Explicit Executive destination policy. Legacy configured destinations remain valid
// until an Executive saves an explicit policy; new destinations require enablement.
export function deliveryMarketAllowed(state,shop,country,{existing=false}={}){
 const origin=businessCountry(shop),policy=state?.globalMarkets?.find(r=>r.country===origin)?.deliveryCountries;
 if(Array.isArray(policy))return policy.includes(country);
 return country===origin||existing&&(shop.marketRules||[]).some(r=>r.country===country);
}
export function deliveryMarketOptions(state,shop){
 const origin=businessCountry(shop),policy=state?.globalMarkets?.find(r=>r.country===origin)?.deliveryCountries;
 return Array.isArray(policy)?[...policy]:[...new Set([origin,...(shop.marketRules||[]).map(r=>r.country)])];
}
export function merchantRegion(state,shop,request){
 const country=businessCountry(shop),detected=detectedCountry(request),market=globalMarkets(state).find(m=>m.country===country);
 return {businessCountry:country,businessCountryName:market?.name||country,currency:market?.currency||null,detectedCountry:detected,regionMismatch:!!detected&&detected!==country,allowedCouriers:regionalCourierCatalog.filter(c=>allowedCourierIds(state,country).includes(c.id)),allowedGateways:allowedGatewayIds(state,country),allowedMarketplaces:allowedMarketplaceIds(state,country),allowedDeliveryCountries:deliveryMarketOptions(state,shop)};
}
export function validateRegionalCourierSettings(state,shop,config){
 if(!config||!Array.isArray(config.couriers))return;
 const previous=shop.config?.couriers||[];
 for(const row of config.couriers){
  if(courierConfigurationAllowed(state,shop,row?.name))continue;
  const old=previous.find(x=>x.name===row?.name);
  if(!old||row.enabled&&JSON.stringify(row)!==JSON.stringify(old))fail("Courier is not enabled by Executive for your business country.",409);
 }
 if(config.defaultShipper!==shop.config?.defaultShipper&&!courierConfigurationAllowed(state,shop,config.defaultShipper))fail("Default courier is not enabled for your business country.",409);
}
export const regionalMarketplaceCatalog=Object.freeze([{id:"daraz",name:"Daraz"},{id:"amazon",name:"Amazon"},{id:"ebay",name:"eBay"},{id:"tiktok",name:"TikTok Shop"}]);
export function allowedMarketplaceIds(state,country){
 if(!marketPresets(state).some(p=>p[0]===country))return [];
 const saved=state?.globalMarkets?.find(r=>r.country===country)?.marketplaces;
 // Preserve existing Pakistan marketplace capabilities; permissions do not certify seller eligibility.
 return Array.isArray(saved)?[...new Set(saved.filter(id=>regionalMarketplaceCatalog.some(c=>c.id===id)))]:country==="PK"?regionalMarketplaceCatalog.map(c=>c.id):[];
}
export const marketplaceFinanceAllowed=(state,shop,ch)=>allowedMarketplaceIds(state,businessCountry(shop)).includes(ch);
export function requireRegionalFinance(state,shop,ch){if(!marketplaceFinanceAllowed(state,shop,ch))fail("Marketplace finance is not enabled by Executive for your business country.",409);}
export function regionalFinanceConnections(state,shop,connections){return Object.fromEntries(Object.entries(connections).map(([ch,revision])=>[ch,marketplaceFinanceAllowed(state,shop,ch)?revision:null]));}
export function requireRegionalDispatch(state,shop,order){
 if(order?.courier&&!courierConfigurationAllowed(state,shop,order.courier))fail("This store's delivery courier is not available in its business region. Contact the store or choose pickup.",409);
 return order;
}
const pakistanGateways=["safepay","jazzcash","easypaisa","custom"];
// Pakistan-only adapters/wallets must never be offered to another registered market.
const pakistanOnly=new Set(["safepay","jazzcash","easypaisa"]);
const gatewayMarketEligible=(id,country)=>!!catalogEntry(id)&&(!pakistanOnly.has(id)||country==="PK");
// Configuration permission is distinct from a reviewed, executable checkout adapter.
export function allowedGatewayIds(state,country){
 if(!marketPresets(state).some(p=>p[0]===country))return [];
 const saved=state?.globalMarkets?.find(r=>r.country===country)?.paymentGateways;
 return Array.isArray(saved)?[...new Set(saved.filter(x=>typeof x==="string"&&gatewayMarketEligible(x,country)))]:country==="PK"?[...pakistanGateways]:[];
}
export function gatewayConfigurationAllowed(state,shop,id){return allowedGatewayIds(state,businessCountry(shop)).includes(id);}
export function merchantGatewayCatalog(state,shop){
 const country=businessCountry(shop),ids=allowedGatewayIds(state,country);
 return {country,currency:globalMarkets(state).find(m=>m.country===country)?.currency||null,gateways:gatewayCatalog.filter(p=>ids.includes(p.id)).map(({id,name,status,recoverySupported,credentialLabels})=>({id,name,status,recoverySupported,credentialLabels}))};
}
const checklist=["payments","couriers","currency","subscription","tax","addresses","localization","compliance","endToEnd"];
export function globalMarkets(state){
 return marketPresets(state).map(([country,name,currency,timeZone,phoneCode,languages])=>{
  const saved=state.globalMarkets?.find(r=>r.country===country);
  const runtimeSupported=country==="PK";
  return {country,name,currency,timeZone,phoneCode,languages,runtimeSupported,deliveryCountries:Array.isArray(saved?.deliveryCountries)?saved.deliveryCountries:null,paymentGateways:allowedGatewayIds(state,country),couriers:allowedCourierIds(state,country),marketplaces:allowedMarketplaceIds(state,country),registrationOpen:runtimeSupported&&(saved?.registrationOpen??true),readiness:Object.fromEntries(checklist.map(k=>[k,saved?.readiness?.[k]===true])),notes:saved?.notes||"",storeCount:(state.stores||[]).filter(s=>businessCountry(s)===country).length};
 });
}
export function registrationMarkets(state){return globalMarkets(state).filter(m=>m.registrationOpen).map(({country,name,currency})=>({country,name,currency}));}
export function requireRegistrationMarket(state,country){
 const market=registrationMarkets(state).find(m=>m.country===country);
 if(!market)fail("New store registration is not available in this country.",409);
 return market;
}
export function saveGlobalMarket(state,body){
 if(body.action==="Add"){const country=String(body.country||"").trim().toUpperCase(),currency=String(body.currency||"").trim().toUpperCase(),name=String(body.name||"").trim(),timeZone=String(body.timeZone||"").trim(),phoneCode=String(body.phoneCode||"").trim(),languages=Array.isArray(body.languages)?[...new Set(body.languages.map(x=>String(x).trim().toLowerCase()).filter(Boolean))]:[];
 if(!/^[A-Z]{2}$/.test(country)||["XX","ZZ","EU","UN","T1"].includes(country)||!name||name.length>100||!/^[A-Z]{3}$/.test(currency)||!/^\+[1-9][0-9]{0,3}$/.test(phoneCode)||!languages.length||languages.length>15||languages.some(x=>! /^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,2}$/.test(x)))fail("Check country code, name, currency, phone prefix and languages.");
 if(marketPresets(state).some(p=>p[0]===country))fail("Market already exists.",409);
 try{new Intl.DateTimeFormat("en",{timeZone});if(!timeZone)throw Error();if(typeof Intl.supportedValuesOf==="function"&&!Intl.supportedValuesOf("currency").includes(currency))throw Error();}catch{fail("Enter a valid currency and IANA time zone.");}
 if(body.registrationOpen===true)fail("New market must remain closed until runtime certification.",409);
 (state.globalMarkets??=[]).push({custom:true,country,name,currency,timeZone,phoneCode,languages,registrationOpen:false,deliveryCountries:null,paymentGateways:[],couriers:[],marketplaces:[],notes:"",readiness:Object.fromEntries(checklist.map(k=>[k,false]))});return globalMarkets(state);
 }
 const existing=globalMarkets(state).find(m=>m.country===body.country);
 if(existing&&body.expectedMarket!==undefined){
  const fields=["country","notes","registrationOpen","readiness","paymentGateways","couriers","marketplaces","deliveryCountries"];
  if(!body.expectedMarket||fields.some(key=>JSON.stringify(existing[key])!==JSON.stringify(body.expectedMarket[key])))
   fail("Market changed. Refresh markets before saving.",409);
 }
 if(!existing||typeof body.registrationOpen!=="boolean"||typeof body.notes!=="string"||body.notes.length>2000||!body.readiness||checklist.some(k=>typeof body.readiness[k]!=="boolean"))fail("Check global market configuration.");
 if(body.registrationOpen&&!existing.runtimeSupported)fail("Country runtime is not certified. Registration must remain closed.",409);
 const ids=body.paymentGateways??existing.paymentGateways;
 if(!Array.isArray(ids)||ids.length>gatewayCatalog.length||new Set(ids).size!==ids.length||ids.some(x=>typeof x!=="string"||!gatewayMarketEligible(x,existing.country)))fail("Invalid payment gateway selection.");
 const couriers=body.couriers??existing.couriers;
 if(!Array.isArray(couriers)||couriers.length>regionalCourierCatalog.length||new Set(couriers).size!==couriers.length||couriers.some(id=>!regionalCourierCatalog.some(c=>c.id===id)))fail("Invalid courier selection.");
 const marketplaces=body.marketplaces??existing.marketplaces;
 if(!Array.isArray(marketplaces)||marketplaces.length>regionalMarketplaceCatalog.length||new Set(marketplaces).size!==marketplaces.length||marketplaces.some(id=>!regionalMarketplaceCatalog.some(c=>c.id===id)))fail("Invalid marketplace selection.");
 const delivery=body.deliveryCountries===undefined?existing.deliveryCountries:body.deliveryCountries;if(delivery!==null&&(!Array.isArray(delivery)||delivery.length>250||new Set(delivery).size!==delivery.length||delivery.some(c=>typeof c!=="string"||!/^[A-Z]{2}$/.test(c))))fail("Invalid delivery country policy.");
 const previous=state.globalMarkets?.find(m=>m.country===existing.country);const record={...(previous?.custom?{custom:true,name:previous.name,currency:previous.currency,timeZone:previous.timeZone,phoneCode:previous.phoneCode,languages:previous.languages}:{}),country:existing.country,deliveryCountries:delivery,paymentGateways:[...ids],couriers:[...couriers],marketplaces:[...marketplaces],registrationOpen:body.registrationOpen,notes:body.notes.trim(),readiness:Object.fromEntries(checklist.map(k=>[k,body.readiness[k]]))};
 state.globalMarkets=[...(state.globalMarkets||[]).filter(m=>m.country!==record.country),record];
 return globalMarkets(state);
}
export const merchantTrialDays=14;
function activateNewStoreTrial(shop,now,state={}){
 if(!availablePlanNames(state).includes("Trial")){shop.status="Pending";shop.plan="";shop.expiresAt=null;delete shop.trialOnVerification;return;}
 const expiry=new Date(now);
 expiry.setUTCDate(expiry.getUTCDate()+(state.customPlans?.find(p=>p.name==="Trial")?.days??merchantTrialDays));
 shop.status="Active";shop.plan="Trial";shop.expiresAt=expiry.toISOString();
 delete shop.trialOnVerification;
}
function activatePlanSelection(shop){shop.status="Active";shop.plan="";shop.expiresAt=new Date(0).toISOString();shop.planSelectionRequired=true;delete shop.trialOnVerification;}
export function startMerchantRegistration(shop,verified,now=Date.now(),state={},tierOnboarding=false){
 if(tierOnboarding){shop.tierOnboarding=true;shop.tierTrialUsed=false;if(verified){activatePlanSelection(shop);return;}}
 if(verified){activateNewStoreTrial(shop,now,state);return;}
 shop.status="AwaitingVerification";shop.plan="";shop.expiresAt=null;
 shop.trialOnVerification=true;
}
export function finishMerchantVerification(state,shop,now=Date.now()){
 if(shop.status!=="AwaitingVerification")return false;
 // Previously created applications keep their explicit manual review path.
 if(shop.trialOnVerification!==true){shop.status="Pending";return false;}
 requireRegistrationMarket(state,businessCountry(shop));
 if(shop.tierOnboarding)activatePlanSelection(shop);else activateNewStoreTrial(shop,now,state);
 return true;
}
export function requireStoreActivation(state,shop){
 if(shop.status==="AwaitingVerification")fail("Merchant must verify their email and sign in once before approval.",409);
 if(!shop.plan&&shop.status!=="Active")requireRegistrationMarket(state,businessCountry(shop));
}

// Platform subscription destinations are scoped independently of tenant gateway quotas.
// Existing destinations without a country are Pakistan-only; other runtimes stay closed.
export function platformMethodCountryAllowed(state,shop,method){const country=businessCountry(shop);if(!method||country!==(method.country||"PK"))return false;const adapter=method.adapterId||(["jazzcash","easypaisa"].includes(method.kind)?method.kind:null);return !adapter||gatewayConfigurationAllowed(state,shop,adapter);}
