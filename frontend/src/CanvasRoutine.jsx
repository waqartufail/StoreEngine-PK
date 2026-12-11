import React,{useEffect,useId,useState} from "react";
import {paletteTokens} from "../../checkout-service/canvasAppearance.mjs";
import {canvasRoutineTarget} from "../../checkout-service/canvasRoutine.mjs";
import "./canvasRoutine.css";
import {CanvasCopy} from "./CanvasInlineCopy";

export default function CanvasRoutine({config,preview=false,targets}){
 const uid=useId(),steps=(config?.steps||[]).filter(s=>preview||s.label.trim());
 const first=steps[0]?.id,[open,setOpen]=useState(first);
 useEffect(()=>{setOpen(first);},[first]);
 const accordion=config?.layout==="accordion";
 if(!steps.length)return preview?<p>Add your first step in Properties.</p>:null;
 return <ol className="bzCanvasRoutine" data-layout={config.layout}>
   {steps.map((step,i)=>{
    const number=i+1,colors=paletteTokens(step.appearance),href=canvasRoutineTarget(step,targets),visible=!accordion||open===step.id;
    const id=uid+"-"+i;
    const heading=<><span className="bzRoutineNumber" aria-hidden="true">{number}</span><span><span className="bzRoutineStepLabel">Step {number}</span><CanvasCopy field={"routine.steps."+step.id+".label"}>{step.label||"Untitled step"}</CanvasCopy></span></>;
    return <li className="bzRoutineStep" key={step.id} style={{background:colors.fill,color:colors.ink}}>
      <h3>{accordion?<button type="button" aria-expanded={visible} aria-controls={id} onClick={()=>setOpen(visible?null:step.id)}>{heading}<span aria-hidden="true" className="bzRoutineExpand">{visible?"−":"+"}</span></button>:heading}</h3>
      <div id={id} hidden={!visible} className="bzRoutineDetails">
        {step.image&&<img src={step.image} alt={step.alt} loading="lazy" referrerPolicy="no-referrer"/>}
        <div>{step.text&&<p><CanvasCopy field={"routine.steps."+step.id+".text"}>{step.text}</CanvasCopy></p>}{href&&<a href={href} onClick={preview?e=>e.preventDefault():undefined}><CanvasCopy field={"routine.steps."+step.id+".action"}>{step.action||"Shop this step"}</CanvasCopy></a>}</div>
      </div>
    </li>;
   })}
 </ol>;
}
