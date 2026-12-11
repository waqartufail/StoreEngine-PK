import {paymentGuideProgressKey} from "../../checkout-service/providerGuideProgress.mjs";
import {mandatoryGuideRules} from "./manualMandatoryRules.mjs";
// CERT-09-A: candidate checklist inventory, NOT approved issuance coverage.
import {adminModules} from "./adminModules.js";
import {baseManualGuides} from "./baseManualGuides.mjs";
import {extraGuides} from "./manualGuideContent.mjs";
import {paymentCertificationGuides} from "./paymentCertificationGuides.mjs";
import {marketplaceManual} from "./marketplaceManualFull.mjs";
import {fullProductManual} from "./productManualFull.mjs";
import {certificationCatalog,certificatePolicies} from "../../checkout-service/manualCertification.mjs";
const subpages=Object.freeze({headerDesigner:["announcement"],collections:["categoryDesigner"],hero:["responsiveBanners"],footer:["footerDesigner"]});
const navigation=adminModules.flatMap(m=>m.items.flatMap(screen=>[{screen,module:m.id,parent:null},...(subpages[screen]||[]).map(child=>({screen:child,module:m.id,parent:screen}))]));
const normalize=rows=>rows.map(row=>typeof row==="string"?{title:row,fields:[]}:{title:row.title||row.en,stepId:row.id||null,fields:(row.fields||[]).map(f=>f.name)});
function guide(screen,provider=""){
 if(screen==="products")return {source:"fullProductManual",rows:normalize(fullProductManual),legacyUnsafe:true};
 if(screen==="commerceChannels"){
  const key=provider||"shared";
  const rows=Object.hasOwn(marketplaceManual,key)?marketplaceManual[key]:null;
  return {source:"marketplaceManual:"+key,rows:normalize(rows||[]),legacyUnsafe:["meta","facebook","instagram"].includes(key)};
 }
 if(screen==="payments"&&provider){
  const rows=Object.hasOwn(paymentCertificationGuides,provider)?paymentCertificationGuides[provider]:null;
  return {source:rows?"paymentCertificationGuides:"+provider:"missing-provider-guide",rows:normalize(rows||[]),legacyUnsafe:true};
 }
 const rows=Object.hasOwn(baseManualGuides,screen)?baseManualGuides[screen]:Object.hasOwn(extraGuides,screen)?extraGuides[screen]:[];
 return {source:baseManualGuides[screen]?"baseManualGuides":"extraGuides",rows:normalize(rows),legacyUnsafe:false};
}
export const manualScreenInventory=Object.freeze(navigation.map(row=>Object.freeze({...row,certificatePolicy:certificatePolicies.find(p=>p.modules.includes(row.module))?.id||null})));
// One mapping contract for displayed steps and persisted progress. Payment progress
// is scoped to a configured provider instance, never just the adapter name.
// The five new payment steps already use cert09-payments keys in DEV.
export function manualGuideProgressKey(screen,provider,index,instance="",environment=""){
 if(!Number.isInteger(index)||index<0||index>99)return null;
 const g=guide(screen,provider);
 if(!g.rows[index])return null;
 if(screen==="payments"&&provider){
  return paymentGuideProgressKey(instance,environment,index);
 }
 if(screen==="products")return "cert09-v1-products:"+index;
 return [screen,provider,index].filter(x=>x!=="").join(":");
}
export function mapManualGuideScreen(screen,provider=""){
 const g=guide(screen,provider);
 const rules=mandatoryGuideRules(screen,provider);
 if(g.rows.length&&rules.length!==g.rows.length)throw Error("CERT-09-C: mandatory step count mismatch: "+screen+":"+provider);
 const certificateScope=manualScreenInventory.find(s=>s.screen===screen)?.certificatePolicy||null;
 return {screen,provider,certificateScope,source:g.source,legacyUnsafe:g.legacyUnsafe,fieldAudit:"pending",localeAudit:"pending",steps:g.rows.map((row,index)=>({id:[screen,provider,"v1",row.stepId||String(index+1)].filter(Boolean).join(":"),title:row.title,fields:row.fields,fieldMappings:row.fields.map((name,fieldIndex)=>({id:[screen,provider,"v1",row.stepId||String(index+1),"field",String(fieldIndex+1)].filter(Boolean).join(":"),name})),progressKey:screen==="payments"&&provider?null:manualGuideProgressKey(screen,provider,index),providerInstanceRequired:screen==="payments"&&!!provider,mandatoryCandidate:!!certificateScope&&rules[index].required,mandatoryRule:rules[index],completionRule:rules[index].acceptance,legacyKey:g.legacyUnsafe?null:[screen,provider,index].filter(x=>x!=="").join(":")}))};
}
export const candidateCertificationCoverage=Object.freeze(Object.fromEntries(certificationCatalog.map(policy=>{
 const screens=manualScreenInventory.filter(row=>policy.modules.includes(row.module)).flatMap(row=>{
  if(policy.provider&&["commerceChannels","payments"].includes(row.screen))return [mapManualGuideScreen(row.screen),mapManualGuideScreen(row.screen,policy.provider)];
  return [mapManualGuideScreen(row.screen)];
 });
 const missingGuides=screens.filter(s=>!s.steps.length).map(s=>[s.screen,s.provider].filter(Boolean).join(":"));
 return [policy.key,{policyKey:policy.key,audited:false,screens,missingGuides,requiredCandidates:screens.flatMap(s=>s.steps.map(step=>step.id))}];
})));
export function resolveManualGuideMapping(screen,provider="",instance="",environment=""){
 if(!manualScreenInventory.some(s=>s.screen===screen))return null;
 if(provider&&screen!=="payments"&&screen!=="commerceChannels")return null;
 const mapped=mapManualGuideScreen(screen,provider);
 return {...mapped,steps:mapped.steps.map((step,index)=>({...step,progressKey:manualGuideProgressKey(screen,provider,index,instance,environment)}))};
}
export function manualCertificationCandidates(screen,provider=""){
 return Object.values(candidateCertificationCoverage).filter(c=>c.screens.some(s=>s.screen===screen&&(!provider||s.provider===provider||((provider==="meta")&&["facebook","instagram"].includes(s.provider)))));
}
export function assertManualCertificationInventory(){
 const screens=manualScreenInventory.map(s=>s.screen);
 if(new Set(screens).size!==screens.length)throw Error("CERT-09-A duplicate screen");
 for(const row of manualScreenInventory){
  const mapped=mapManualGuideScreen(row.screen);
  if(!mapped.steps.length||mapped.steps.some(s=>!s.mandatoryRule?.required||!s.completionRule))throw Error("CERT-09-B missing screen guide: "+row.screen);
  if(row.module!=="settings"&&!row.certificatePolicy)throw Error("CERT-09-A unmapped screen: "+row.screen);
 }
 if(Object.keys(candidateCertificationCoverage).length!==certificationCatalog.length)throw Error("CERT-09-A policy coverage mismatch");
 for(const coverage of Object.values(candidateCertificationCoverage)){
  if(coverage.audited||!coverage.screens.length||coverage.missingGuides.length||new Set(coverage.requiredCandidates).size!==coverage.requiredCandidates.length)throw Error("CERT-09-A invalid coverage: "+coverage.policyKey);
  for(const s of coverage.screens)if(s.steps.some(step=>!step.title||!step.mandatoryCandidate||!step.mandatoryRule?.required||step.mandatoryRule.liveActionRequired||(!step.progressKey&&!step.providerInstanceRequired)||new Set(step.fieldMappings.map(f=>f.id)).size!==step.fieldMappings.length))throw Error("CERT-09-A empty step");
 }
 return {screens:screens.length,certificates:Object.keys(candidateCertificationCoverage).length,missingProviderGuides:Object.values(candidateCertificationCoverage).flatMap(c=>c.missingGuides.map(s=>c.policyKey+"/"+s))};
}
