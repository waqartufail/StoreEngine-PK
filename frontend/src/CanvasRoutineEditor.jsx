import React from "react";
import {ArrowDown,ArrowUp} from "lucide-react";
import {canvasLink} from "../../checkout-service/buildzyCanvas.mjs";
import {canvasRoutineDestinations,canvasRoutineLayouts,canvasRoutineLimit} from "../../checkout-service/canvasRoutine.mjs";
import CanvasAppearanceControls from "./CanvasAppearanceControls";

const make=(label="New step")=>({id:"step-"+crypto.randomUUID().slice(0,12),label,text:"",image:"",alt:"",target:"none",value:"",href:"",action:""});
const starters={skin:["Cleanse","Prep","Treat","Moisturize","Protect"],gettingStarted:["Choose your essentials","Explore how to use them","Complete your setup"]};
export default function CanvasRoutineEditor({config,patch,catalog,categories,Input,Select,Source,upload}){
 const {steps}=config;
 const save=next=>patch({...config,steps:next});
 function edit(id,values){save(steps.map(s=>s.id===id?{...s,...values}:s));}
 function move(i,delta){const next=[...steps];[next[i],next[i+delta]]=[next[i+delta],next[i]];save(next);}
 const products=Object.fromEntries(catalog.map(p=>[String(p.id),p.name]));
 const names=Object.fromEntries(categories.map(c=>[c,c]));
 return <fieldset className="bzCanvasAppearanceControls bzRoutineEditor"><legend>Routine settings</legend>
   <Select label="Routine layout" value={config.layout} choices={canvasRoutineLayouts} edit={layout=>patch({...config,layout})}/>
   {!steps.length&&<Select label="Routine starter" value="" choices={{"":"Start from scratch",skin:"Five-step skincare",gettingStarted:"Getting started guide"}} edit={v=>{if(starters[v])save(starters[v].map(make));}}/>}
   <button type="button" disabled={steps.length>=canvasRoutineLimit} onClick={()=>save([...steps,make()])}>Add routine step</button>
   {steps.map((step,i)=>{
     const prefix="Step "+(i+1),choices=step.target==="product"?products:names;
     const e=key=>v=>edit(step.id,{[key]:v});
     return <details key={step.id}><summary>{prefix}: {step.label||"Untitled"}</summary>
       <Input label={prefix+" title"} value={step.label} maxLength={80} edit={e("label")}/>
       <label>{prefix} description<textarea value={step.text} rows={3} maxLength={500} onChange={ev=>e("text")(ev.target.value)}/></label>
       <Source label={prefix+" photo"} value={step.image} edit={e("image")} upload={upload}/>
       <Input label={prefix+" image description"} value={step.alt} maxLength={120} edit={e("alt")}/>
       <Select label={prefix+" button destination"} value={step.target} choices={canvasRoutineDestinations} edit={target=>edit(step.id,{target,value:""})}/>
       {(step.target==="product"||step.target==="category")&&<Select label={prefix+(step.target==="product"?" product":" category")} value={step.value}
         choices={{"":"Choose "+step.target,...choices,...(step.value&&!Object.hasOwn(choices,step.value)?{[step.value]:step.value+" (unavailable)"}:{})}} edit={e("value")}/>}
       {step.target==="link"&&<Source label={prefix+" link"} value={step.href} edit={e("href")} validator={canvasLink} inputType="text" hint="Use an HTTPS link or a section link like #catalog."/>}
       {step.target!=="none"&&<Input label={prefix+" button label"} value={step.action} maxLength={48} edit={e("action")}/>}
       <CanvasAppearanceControls label={prefix+" colors"} value={step.appearance} edit={e("appearance")}/>
       <div className="bzVisualTabs">
         <button type="button" disabled={i===0} aria-label={"Move "+prefix+" up"} onClick={()=>move(i,-1)}><ArrowUp size={15}/></button>
         <button type="button" disabled={i===steps.length-1} aria-label={"Move "+prefix+" down"} onClick={()=>move(i,1)}><ArrowDown size={15}/></button>
         <button type="button" aria-label={"Remove "+prefix} onClick={()=>save(steps.filter(x=>x.id!==step.id))}>Remove</button>
       </div>
     </details>;
   })}
 </fieldset>;
}
