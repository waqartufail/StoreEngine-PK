// Regional hostnames share the primary domain namespace and entitlement.
import {deliveryMarketAllowed} from "./globalMarkets.mjs";
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const rows=s=>s.domainAddon?.regionalDomains||[];
const entitlement=(s,selfService)=>selfService||s.domainAddon?.license?.status==="Approved";
export function enabledRegionalMarkets(s){return Array.isArray(s.marketRules)?s.marketRules.filter(r=>r.enabled).map(r=>r.country):s.regionalMarketCountries||[];}
export function regionalMarketEnabled(state,s,country){const countries=enabledRegionalMarkets(s);return countries.includes(country)&&deliveryMarketAllowed(state,Array.isArray(s.marketRules)?s:{...s,marketRules:countries.map(country=>({country}))},country,{existing:true});}
export function reservedRegionalHost(state,host){return state.stores.some(s=>rows(s).some(r=>r.hostname===host&&!r.cleanedAt));}
export function regionalDomainView(state,s,selfService=false){return {unlocked:entitlement(s,selfService),countries:enabledRegionalMarkets(s).filter(c=>regionalMarketEnabled(state,s,c)),domains:rows(s).map(r=>({...r,routable:r.status==="Active"&&entitlement(s,selfService)&&regionalMarketEnabled(state,s,r.country)}))};}
export function regionalHostRoute(state,host,selfService=false){
 if(!host||!Array.isArray(state?.stores))return null;const hits=state.stores.flatMap(s=>rows(s).filter(r=>r.hostname===host&&!r.cleanedAt).map(r=>({s,r})));
 if(hits.length!==1)return null;const {s,r}=hits[0];if(!entitlement(s,selfService)||!regionalMarketEnabled(state,s,r.country))return null;
 const active=rows(s).filter(x=>x.country===r.country&&x.status==="Active"&&!x.cleanedAt);
 if(active.length!==1||r.status!=="Active"&&!(r.status==="Retired"&&r.redirect===true))return null;
 return {shop:s,country:r.country,hostname:active[0].hostname,redirect:r.hostname!==active[0].hostname};
}
export function regionalDestinationHost(state,s,country,selfService=false){
 if(!entitlement(s,selfService)||!regionalMarketEnabled(state,s,country))return "";
 const active=rows(s).filter(r=>r.country===country&&r.status==="Active"&&!r.cleanedAt);return active.length===1?active[0].hostname:"";
}
export function regionalRequestCountry(state,s,host,selfService=false){
 if(!reservedRegionalHost(state,host))return null;
 const route=regionalHostRoute(state,host,selfService);if(!route||route.shop.id!==s.id||route.redirect)fail("Regional storefront unavailable.",404);return route.country;
}
export function regionalDomainAction(state,s,b,selfService,normalize,verified=null){
 const current=rows(s),row=current.find(r=>r.requestId===b.requestId);
 if(b.action==="RegionalCleanup"){
  if(!row||row.status!=="Retired"||row.cleanedAt||b.confirmCleanup!==true||verified?.removed!==true||verified.hostname!==row.hostname||verified.requestId!==row.requestId)fail("Verified retired hostname cleanup required.");
  s.domainAddon={...s.domainAddon,regionalDomains:current.map(r=>r===row?{...r,cleanedAt:new Date().toISOString(),redirect:false}:r)};s.version++;return regionalDomainView(state,s,selfService);
 }
 if(!entitlement(s,selfService)&&!["RegionalDisconnect","RegionalCancel"].includes(b.action))fail("Custom domain configuration is locked.",403);
 if(b.action==="RegionalConfigure"){
  if(!regionalMarketEnabled(state,s,b.country))fail("Enable this market first.");
  if(current.some(r=>r.country===b.country&&r.status==="Pending"))fail("Cancel or connect the pending hostname first.");
  if(current.filter(r=>!r.cleanedAt).length>=40||current.length>=200)fail("Regional domain history limit reached; contact Executive.");
  const host=normalize(b.hostname);if(!host)fail("Enter a valid custom subdomain.",400);
  if(reservedRegionalHost(state,host)||state.stores.some(x=>{const d=x.domainAddon||{};return d.domain?.hostname===host||d.previousActive?.hostname===host||(d.retiredDomains||[]).some(r=>r.hostname===host&&!r.cleanedAt&&!r.reclaimedAt);}))fail("Hostname is already reserved.");
  s.domainAddon={...s.domainAddon,regionalDomains:[...current,{country:b.country,hostname:host,requestId:crypto.randomUUID(),verificationToken:crypto.randomUUID(),status:"Pending",requestedAt:new Date().toISOString()}]};
 }else if(b.action==="RegionalConnect"){
  if(!row||row.status!=="Pending"||!regionalMarketEnabled(state,s,row.country)||!verified||verified.hostname!==row.hostname||verified.requestId!==row.requestId||!verified.cloudflareId)fail("Regional domain request or DNS evidence changed.");
  const now=new Date().toISOString();s.domainAddon={...s.domainAddon,regionalDomains:current.map(r=>r===row?{...r,cloudflareId:verified.cloudflareId,...(verified.ready?{status:"Active",activatedAt:now,checkedAt:now}: {})}:verified.ready&&r.country===row.country&&r.status==="Active"?{...r,status:"Retired",redirect:true,retiredAt:now}:r)};
 }else if(b.action==="RegionalDisconnect"||b.action==="RegionalCancel"){
  if(!row||b.confirm!==true||row.status!==(b.action==="RegionalCancel"?"Pending":"Active"))fail("Confirm current regional hostname removal.");
  s.domainAddon={...s.domainAddon,regionalDomains:current.map(r=>r===row?{...r,status:"Retired",redirect:false,retiredAt:new Date().toISOString()}:b.action==="RegionalDisconnect"&&r.country===row.country&&r.status==="Retired"?{...r,redirect:false}:r)};
 }else fail("Unknown regional domain action.",400);
 s.version++;return regionalDomainView(state,s,selfService);
}
