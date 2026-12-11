import {certificationProviders} from "../checkout-service/manualCertification.mjs";
import {adapterId} from "../checkout-service/paymentCatalog.mjs";
import {gatewayConfigurationAllowed,allowedMarketplaceIds} from "../checkout-service/globalMarkets.mjs";
import {parsePaymentGuideProgressKey,summarizeGuideMarks} from "../checkout-service/providerGuideProgress.mjs";
import {resolveManualGuideMapping} from "../frontend/src/manualCertificationCoverage.mjs";
const regionalChannels=new Set(["amazon","tiktok","ebay","daraz"]);
// Meta and Google are built-in channels, not entries in the regional marketplace catalog.
function channelAllowed(state,shop,id){return !regionalChannels.has(id)||allowedMarketplaceIds(state,shop.businessCountry||"PK").includes(id);}
function fail(message,status=400){throw Object.assign(new Error(message),{status});}
function paymentRows(shop){return (shop.paymentProviders||[]).filter(p=>!p.removedAt&&certificationProviders.payments.includes(adapterId(p)));}
function paymentScope(state,shop,p){
 const provider=adapterId(p),allowed=gatewayConfigurationAllowed(state,shop,provider);
 const mapping=resolveManualGuideMapping("payments",provider,p.id,p.environment);
 const keys=mapping?.steps.map(s=>s.progressKey).filter(Boolean)||[];
 return {provider,instance:p.id,name:p.name,environment:p.environment,allowed:allowed&&keys.length>0,keys};
}
function channelScope(state,shop,provider){
 const mapping=resolveManualGuideMapping("commerceChannels",provider);
 return {provider,allowed:channelAllowed(state,shop,provider),keys:mapping?.steps.map(s=>s.progressKey).filter(Boolean)||[]};
}
export function validateProviderProgressWrite(state,shop,key){
 const parsed=parsePaymentGuideProgressKey(key);
 if(parsed){
  const row=paymentRows(shop).find(p=>p.id===parsed.instance);
  if(!row)fail("Payment configuration unavailable.",409);
  const scope=paymentScope(state,shop,row);
  if(!scope.allowed||parsed.environment!==scope.environment)fail("Payment configuration or environment changed. Reopen guide.",409);
  if(!scope.keys.includes(key))fail("Unknown payment checklist step.");
  return;
 }
 if(key.startsWith("cert09-pay")||/^payments:[^:]+:[0-9]+$/.test(key))fail("Legacy or unknown provider checklist key. Reopen guide.",409);
 if(key.startsWith("commerceChannels:")){
  const m=key.match(/^commerceChannels:([^:]+):[0-9]+$/);
  if(!m)return; // shared guide keys remain separate
  const provider=m[1];
  if(provider==="meta"){
   const keys=resolveManualGuideMapping("commerceChannels","meta")?.steps.map(s=>s.progressKey)||[];
   if(!keys.includes(key))fail("Unknown Meta checklist step.");
   return;
  }
  if(!certificationProviders.channels.includes(provider))fail("Unknown channel checklist.");
  const scope=channelScope(state,shop,provider);
  if(!scope.allowed)fail("Channel disabled for this store's region.",409);
  if(!scope.keys.includes(key))fail("Unknown channel checklist step.");
 }
}
// Internal scopes contain only canonical progress keys and non-secret metadata.
export function providerGuideScopes(state,shop){
 return {payments:paymentRows(shop).map(p=>paymentScope(state,shop,p)),channels:certificationProviders.channels.map(p=>channelScope(state,shop,p))};
}
export function providerProgressSummary(state,shop,steps){
 const scopes=providerGuideScopes(state,shop);
 const payments=scopes.payments.map(({keys,...scope})=>({...scope,...summarizeGuideMarks(keys,steps)}));
 const channels=scopes.channels.map(({keys,...scope})=>({...scope,...summarizeGuideMarks(keys,steps)}));
 return {payments,channels,learningOnly:true};
}
