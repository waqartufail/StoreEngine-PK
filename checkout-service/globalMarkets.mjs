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
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
export const businessCountry=shop=>shop?.businessCountry||"PK";
const checklist=["payments","couriers","currency","subscription","tax","addresses","localization","compliance","endToEnd"];
export function globalMarkets(state){
 return presets.map(([country,name,currency,timeZone,phoneCode,languages])=>{
  const saved=state.globalMarkets?.find(r=>r.country===country);
  const runtimeSupported=country==="PK";
  return {country,name,currency,timeZone,phoneCode,languages,runtimeSupported,registrationOpen:runtimeSupported&&(saved?.registrationOpen??true),readiness:Object.fromEntries(checklist.map(k=>[k,saved?.readiness?.[k]===true])),notes:saved?.notes||"",storeCount:(state.stores||[]).filter(s=>businessCountry(s)===country).length};
 });
}
export function registrationMarkets(state){return globalMarkets(state).filter(m=>m.registrationOpen).map(({country,name,currency})=>({country,name,currency}));}
export function requireRegistrationMarket(state,country){
 const market=registrationMarkets(state).find(m=>m.country===country);
 if(!market)fail("New store registration is not available in this country.",409);
 return market;
}
export function saveGlobalMarket(state,body){
 const existing=globalMarkets(state).find(m=>m.country===body.country);
 if(!existing||typeof body.registrationOpen!=="boolean"||typeof body.notes!=="string"||body.notes.length>2000||!body.readiness||checklist.some(k=>typeof body.readiness[k]!=="boolean"))fail("Check global market configuration.");
 if(body.registrationOpen&&!existing.runtimeSupported)fail("Country runtime is not certified. Registration must remain closed.",409);
 const record={country:existing.country,registrationOpen:body.registrationOpen,notes:body.notes.trim(),readiness:Object.fromEntries(checklist.map(k=>[k,body.readiness[k]]))};
 state.globalMarkets=[...(state.globalMarkets||[]).filter(m=>m.country!==record.country),record];
 return globalMarkets(state);
}
export function newStoreApproval(shop,verified){
 shop.status=verified?"Pending":"AwaitingVerification";
 shop.plan="";shop.expiresAt=null;
}
export function markVerifiedForApproval(shop){
 if(shop.status==="AwaitingVerification"){shop.status="Pending";return true;}
 return false;
}
export function requireStoreActivation(state,shop){
 if(shop.status==="AwaitingVerification")fail("Merchant must verify their email and sign in once before approval.",409);
 if(!shop.plan&&shop.status!=="Active")requireRegistrationMarket(state,businessCountry(shop));
}
