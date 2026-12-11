// CERT-09-D: server-calculated learning progress, independent of certificate eligibility.
// Base screens count once. Enabled channel and configured, region-allowed payment
// scopes add their own distinct keys; unconfigured/disabled scopes are excluded
// from the overall denominator, not marked complete. No client percentages trusted.
import {adminModules} from "../frontend/src/adminModules.js";
import {manualScreenInventory,resolveManualGuideMapping} from "../frontend/src/manualCertificationCoverage.mjs";
import {certificationCatalog} from "../checkout-service/manualCertification.mjs";
import {summarizeGuideMarks} from "../checkout-service/providerGuideProgress.mjs";
import {providerGuideScopes} from "./providerGuideProgress.mjs";
const keysFor=screen=>resolveManualGuideMapping(screen)?.steps.filter(s=>s.mandatoryRule?.required).map(s=>s.progressKey).filter(Boolean)||[];
const unique=keys=>[...new Set(keys)];
export function manualLearningProgress(state,shop,steps){
 const scopes=providerGuideScopes(state,shop);
 const payment=scopes.payments.filter(p=>p.allowed&&p.keys.length);
 const channels=scopes.channels.filter(p=>p.allowed&&p.keys.length);
 const base=manualScreenInventory.map(row=>({...row,keys:keysFor(row.screen)}));
 const screenKeys=screen=>{
  const keys=base.find(r=>r.screen===screen)?.keys||[];
  const extras=screen==="payments"?payment:screen==="commerceChannels"?channels:[];
  return unique([...keys,...extras.flatMap(s=>s.keys)]);
 };
 const screens=base.map(({screen,module,parent,keys})=>({screen,module,parent,...summarizeGuideMarks(screenKeys(screen),steps),base:summarizeGuideMarks(keys,steps)}));
 const moduleKeys=id=>unique(base.filter(r=>r.module===id).flatMap(r=>screenKeys(r.screen)));
 const modules=adminModules.map(m=>({id:m.id,name:m.name,...summarizeGuideMarks(moduleKeys(m.id),steps)}));
 const certificates=certificationCatalog.map(policy=>{
  // Provider certificate scopes must not borrow progress from unrelated providers.
  // Shared guide is included once per certificate, once in the overall total.
  const sharedKeys=unique(base.filter(r=>policy.modules.includes(r.module)).flatMap(r=>r.keys));
  const shared=summarizeGuideMarks(sharedKeys,steps);
  if(!policy.perProvider)return {key:policy.key,title:policy.title,provider:"",status:"available",...shared};
  const candidates=policy.id==="payments"?scopes.payments.filter(p=>p.provider===policy.provider):scopes.channels.filter(p=>p.provider===policy.provider);
  const active=candidates.filter(p=>p.allowed&&p.keys.length);
  const instances=candidates.map(({keys,...scope})=>({...scope,...summarizeGuideMarks(unique([...sharedKeys,...keys]),steps)}));
  if(!active.length)return {key:policy.key,title:policy.title,provider:policy.provider,status:candidates.length?"disabled":"not-configured",completed:null,total:null,percent:null,shared,instances};
  return {key:policy.key,title:policy.title,provider:policy.provider,status:"available",...summarizeGuideMarks(unique([...sharedKeys,...active.flatMap(p=>p.keys)]),steps),shared,instances};
 });
 return {version:1,learningOnly:true,overall:summarizeGuideMarks(unique(base.flatMap(r=>screenKeys(r.screen))),steps),screens,modules,certificates,scope:{baseScreens:base.length,activePaymentConfigurations:payment.length,activeChannels:channels.length,excludedPaymentConfigurations:scopes.payments.length-payment.length,excludedChannels:scopes.channels.length-channels.length}};
}
