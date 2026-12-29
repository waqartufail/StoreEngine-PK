// Manual Guide presentation scope. Overall tenant progress remains on the server;
// never render other modules just because the response includes them.
import {manualScreenInventory,manualCertificationCandidates} from "./manualCertificationCoverage.mjs";
import {adminModules} from "./adminModules.js";
const names={products:"Product Addition",details:"Product Detail",warehouses:"Warehouse"};
export function guideScreenName(screen){return Object.hasOwn(names,screen)?names[screen]:screen.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());}
export function manualSectionScope(screen,provider=""){
 const entry=manualScreenInventory.find(row=>row.screen===screen);
 if(!entry)return null;
 const specific=["payments","commerceChannels"].includes(screen)&&!!provider&&provider!=="shared";
 const module=adminModules.find(m=>m.id===entry.module);
 const candidates=manualCertificationCandidates(screen,specific?provider:"");
 return {moduleId:entry.module,moduleName:module?.name||entry.module,screen,specific,certificateKeys:candidates.map(c=>c.policyKey),screens:manualScreenInventory.filter(r=>r.module===entry.module).map(r=>r.screen)};
}
export function sectionLearningProgress(data,screen,provider="",instance=""){
 const scope=manualSectionScope(screen,provider);
 if(!scope||!data)return null;
 const current=data.screens?.find(r=>r.screen===screen&&r.module===scope.moduleId);
 if(!current)return null;
 const certificates=(data.certificates||[]).filter(row=>scope.certificateKeys.includes(row.key)).map(row=>{
  if(!scope.specific||screen!=="payments")return row;
  const selected=(row.instances||[]).find(p=>p.instance===instance);
  if(!selected)return null; // no unrelated payment configuration or aggregate
  return {...row,completed:selected.completed,total:selected.total,percent:selected.percent,status:selected.allowed?"available":"disabled",instances:[]};
 }).filter(Boolean);
 return {...scope,current:scope.specific?null:current,module:scope.specific?null:data.modules?.find(r=>r.id===scope.moduleId),screens:scope.specific?[]:(data.screens||[]).filter(r=>r.module===scope.moduleId&&scope.screens.includes(r.screen)),certificates};
}
