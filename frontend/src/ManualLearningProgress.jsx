import {checklistLabels} from "./manualChecklistLocale.mjs";
import React,{useState} from "react";
function Meter({row,cl}){
 return <div className="bzManualField"><strong>{row.name||row.title||row.screen}</strong><p>{row.percent===null?cl.unavailable:row.completed+"/"+row.total+" · "+row.percent+"%"}{row.status==="disabled"?" · "+cl.disabled:row.status==="not-configured"?" · "+cl.notConfigured:""}{row.provider?" · "+row.provider:""}</p>{row.total>0&&<progress aria-label={(row.name||row.title||row.screen)+" — "+cl.overall} value={row.completed} max={row.total}/>}</div>;
}
export default function ManualLearningProgress({data,screen,lang="en"}){
 const [expanded,setExpanded]=useState(false),cl=checklistLabels(lang);
 if(!data||!data.overall)return null;
 const current=data.screens.find(s=>s.screen===screen),module=data.modules.find(m=>m.id===current?.module);
 return <section className="panel" aria-label={cl.overall}><h2>{cl.overall}</h2><Meter cl={cl} row={{...data.overall,name:cl.allSteps}}/><p>{cl.scope}: {data.scope.baseScreens} <span lang="en">screens</span> · {data.scope.activePaymentConfigurations} <span lang="en">payment configurations</span> · {data.scope.activeChannels} <span lang="en">channels</span></p><p>{cl.shared} {cl.learningOnly}</p>{current&&<Meter cl={cl} row={{...current,name:cl.screen+" — "+current.screen}}/>}{module&&<Meter cl={cl} row={module}/>}<button className="secondary" type="button" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?cl.collapse:cl.expand}</button>{expanded&&<><h3>{cl.module}</h3>{data.modules.map(row=><Meter cl={cl} key={row.id} row={row}/>)}<h3>{cl.screen}</h3>{data.screens.map(row=><Meter cl={cl} key={row.screen} row={row}/>)}<h3>{cl.certificate}</h3>{data.certificates.map(row=><div key={row.key}><Meter cl={cl} row={row}/>{row.instances?.length>1&&row.instances.map(instance=><Meter cl={cl} key={instance.instance||instance.provider} row={{...instance,name:(instance.name||instance.provider)+(instance.environment?" · "+instance.environment:""),status:instance.allowed?"available":"disabled"}}/>)}</div>)}</>}</section>;
}
