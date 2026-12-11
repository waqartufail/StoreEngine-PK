import {checklistLabels} from "./manualChecklistLocale.mjs";
import {sectionLearningProgress,guideScreenName} from "./manualSectionScope.mjs";
import React,{useState} from "react";
function Meter({row,cl}){
 return <div className="bzManualField"><strong>{row.name||row.title||guideScreenName(row.screen)}</strong><p>{row.percent===null?cl.unavailable:row.completed+"/"+row.total+" · "+row.percent+"%"}{row.status==="disabled"?" · "+cl.disabled:row.status==="not-configured"?" · "+cl.notConfigured:""}{row.provider?" · "+row.provider:""}</p>{row.total>0&&<progress aria-label={(row.name||row.title||row.screen)+" — "+cl.module} value={row.completed} max={row.total}/>}</div>;
}
export default function ManualLearningProgress({data,screen,provider="",instance="",lang="en"}){
 const [expanded,setExpanded]=useState(false),cl=checklistLabels(lang);
 const scoped=sectionLearningProgress(data,screen,provider,instance);
 if(!scoped||(!scoped.module&&!scoped.certificates.length))return null;
 return <section className="panel" data-manual-module={scoped.moduleId} aria-label={scoped.moduleName+" — "+cl.module}>
  <h2>{scoped.specific?cl.certificate:scoped.moduleName+" — "+cl.module}</h2>
  {scoped.module&&<Meter cl={cl} row={scoped.module}/>}
  <p>{cl.learningOnly}</p>
  {scoped.specific?scoped.certificates.map(row=><Meter cl={cl} key={row.key} row={row}/>):<>
   <button className="secondary" type="button" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?cl.collapse:cl.expand}</button>
   {expanded&&<><h3>{cl.screen}</h3>{scoped.screens.map(row=><Meter cl={cl} key={row.screen} row={row}/>)}
   {scoped.certificates.length>0&&<><h3>{cl.certificate}</h3>{scoped.certificates.map(row=><Meter cl={cl} key={row.key} row={row}/>)}</>}</>}
  </>}
 </section>;
}
