import React,{useEffect,useId,useState} from "react";
import {canvasEffects,cleanAppearance,colorModes,gradientDirections,safeHex} from "../../checkout-service/canvasAppearance.mjs";

export function CanvasColor({label,value,edit}){
 const id=useId();
 const [draft,setDraft]=useState(value||"");
 useEffect(()=>setDraft(value||""),[value]);
 return <div className="bzVisualColorField"><label htmlFor={id}>{label}</label><div className="bzVisualColor">
   <input id={id} type="color" aria-label={label} value={value||"#ffffff"} onChange={e=>edit(e.target.value)}/>
   <input type="text" aria-label={label+" hex"} aria-invalid={!!draft&&!safeHex(draft)} value={draft} placeholder="Auto" maxLength={7}
     onChange={e=>setDraft(e.target.value)} onBlur={()=>{if(draft===(value||""))return;if(!draft||safeHex(draft))edit(draft);else setDraft(value||"");}}
     onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();e.currentTarget.blur();}}}/>
   <button type="button" aria-label={"Reset "+label.toLowerCase()} disabled={!value&&!draft} onClick={()=>{setDraft("");edit("");}}>Reset</button>
 </div></div>;
}
function Choice({label,value,choices,edit}){
 return <label>{label}<select aria-label={label} value={value} onChange={e=>edit(e.target.value)}>{Object.entries(choices).map(([k,title])=><option key={k} value={k}>{title}</option>)}</select></label>;
}
export function EffectControl({label="Effect",value="none",edit}){
 return <Choice label={label} value={value} edit={edit} choices={canvasEffects}/>;
}
export default function CanvasAppearanceControls({value,legacy,modes=colorModes,edit,label="Colors",backgroundLabel="Background color",modeLabel="Background style",textLabel="Text color",showText=true}){
 const colors=cleanAppearance(value,legacy,modes),patch=(key,v)=>edit({...colors,[key]:v});
 return <fieldset className="bzCanvasAppearanceControls"><legend>{label}</legend>
   <Choice label={modeLabel} value={colors.mode} choices={modes} edit={v=>patch("mode",v)}/>
   {colors.mode==="solid"&&<CanvasColor label={backgroundLabel} value={colors.start} edit={v=>patch("start",v||"#6528bd")}/>}
   {colors.mode==="gradient"&&<><CanvasColor label="Gradient start color" value={colors.start} edit={v=>patch("start",v||"#6528bd")}/><CanvasColor label="Gradient end color" value={colors.end} edit={v=>patch("end",v||"#ac3977")}/><Choice label="Gradient direction" value={colors.direction} choices={gradientDirections} edit={v=>patch("direction",v)}/></>}
   {showText&&<CanvasColor label={textLabel} value={colors.text} edit={v=>patch("text",v)}/>}
 </fieldset>;
}
