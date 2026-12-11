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
  const rows=marketplaceManual[key];
  return {source:"marketplaceManual:"+key,rows:normalize(rows||[]),legacyUnsafe:["meta","facebook","instagram"].includes(key)};
 }
 if(screen==="payments"&&provider){
  const rows=paymentCertificationGuides[provider];
  return {source:rows?"paymentCertificationGuides:"+provider:"missing-provider-guide",rows:normalize(rows||[]),legacyUnsafe:true};
 }
 const rows=baseManualGuides[screen]||extraGuides[screen]||[];
 return {source:baseManualGuides[screen]?"baseManualGuides":"extraGuides",rows:normalize(rows),legacyUnsafe:false};
}
export const manualScreenInventory=Object.freeze(navigation.map(row=>Object.freeze({...row,certificatePolicy:certificatePolicies.find(p=>p.modules.includes(row.module))?.id||null})));
function mapScreen(screen,provider=""){
 const g=guide(screen,provider);
 return {screen,provider,source:g.source,legacyUnsafe:g.legacyUnsafe,fieldAudit:"pending",localeAudit:"pending",steps:g.rows.map((row,index)=>({id:[screen,provider,"v1",row.stepId||String(index+1)].filter(Boolean).join(":"),title:row.title,fields:row.fields,mandatoryCandidate:true,completionRule:"Review every listed control and perform only applicable safe actions; checklist completion is not external verification.",legacyKey:g.legacyUnsafe?null:[screen,provider,index].filter(x=>x!=="").join(":")}))};
}
export const candidateCertificationCoverage=Object.freeze(Object.fromEntries(certificationCatalog.map(policy=>{
 const screens=manualScreenInventory.filter(row=>policy.modules.includes(row.module)).flatMap(row=>{
  if(policy.provider&&["commerceChannels","payments"].includes(row.screen))return [mapScreen(row.screen),mapScreen(row.screen,policy.provider)];
  return [mapScreen(row.screen)];
 });
 const missingGuides=screens.filter(s=>!s.steps.length).map(s=>[s.screen,s.provider].filter(Boolean).join(":"));
 return [policy.key,{policyKey:policy.key,audited:false,screens,missingGuides,requiredCandidates:screens.flatMap(s=>s.steps.map(step=>step.id))}];
})));
export function manualCertificationCandidates(screen,provider=""){
 return Object.values(candidateCertificationCoverage).filter(c=>c.screens.some(s=>s.screen===screen&&(!provider||s.provider===provider||((provider==="meta")&&["facebook","instagram"].includes(s.provider)))));
}
export function assertManualCertificationInventory(){
 const screens=manualScreenInventory.map(s=>s.screen);
 if(new Set(screens).size!==screens.length)throw Error("CERT-09-A duplicate screen");
 for(const row of manualScreenInventory){
  if(row.module!=="settings"&&!row.certificatePolicy)throw Error("CERT-09-A unmapped screen: "+row.screen);
 }
 if(Object.keys(candidateCertificationCoverage).length!==certificationCatalog.length)throw Error("CERT-09-A policy coverage mismatch");
 for(const coverage of Object.values(candidateCertificationCoverage)){
  if(coverage.audited||!coverage.screens.length||coverage.missingGuides.length||new Set(coverage.requiredCandidates).size!==coverage.requiredCandidates.length)throw Error("CERT-09-A invalid coverage: "+coverage.policyKey);
  for(const s of coverage.screens)if(s.steps.some(step=>!step.title||!step.mandatoryCandidate))throw Error("CERT-09-A empty step");
 }
 return {screens:screens.length,certificates:Object.keys(candidateCertificationCoverage).length,missingProviderGuides:Object.values(candidateCertificationCoverage).flatMap(c=>c.missingGuides.map(s=>c.policyKey+"/"+s))};
}
