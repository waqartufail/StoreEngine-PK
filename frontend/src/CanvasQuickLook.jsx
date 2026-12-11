import React from "react";
import {cleanCanvasQuickLook} from "../../checkout-service/buildzyCanvas.mjs";
import "./canvasQuickLook.css";

export function canvasQuickLookFor(card,shelf,fallback=false){
 const quick={...cleanCanvasQuickLook(),...card?.quickLook,...shelf};
 const visibility=shelf?.visibility&&shelf.visibility!=="inherit"?shelf.visibility:card?.quickLook?.visibility;
 return visibility==="off"||(!visibility||visibility==="inherit")&&!fallback?null:{...quick,visibility:visibility==="hover"?"hover":"always"};
}

export function CanvasQuickLook({quick,product,onOpen}){
 if(!quick)return null;
 const text=quick.label?.trim()||"Quick look";
 return <button type="button" className="bzCanvasQuickLook" data-reveal={quick.visibility} data-style={quick.style} data-placement={quick.placement}
   aria-label={text+" at "+product.name} aria-haspopup="dialog" onClick={e=>{if(onOpen){e.stopPropagation();onOpen();}}}>{text}</button>;
}

export function CanvasQuickLookEditor({value,edit,Input,Select,shelf=false}){
 const quick={...cleanCanvasQuickLook(),...value};
 const patch=(key,v)=>edit({...quick,[key]:v});
 const prefix=shelf?"Shelf Quick Look":"Quick Look";
 const choices={inherit:shelf?"Use card default / shelf checkbox":"Use store setting",always:"Always show",hover:"On hover on desktop",off:"Hide"};
 return <fieldset className="bzCanvasAppearanceControls">
   <legend>{prefix} design</legend>
   {shelf&&<label className="bzCanvasQuickLookOverride"><input type="checkbox" checked={Boolean(value)} onChange={e=>edit(e.target.checked?quick:undefined)}/>Customize Quick Look for this shelf</label>}
   {(!shelf||value)&&<>
     <Select label={prefix+" visibility"} value={quick.visibility} choices={choices} edit={v=>patch("visibility",v)}/>
     {quick.visibility!=="off"&&<>
       <Select label={prefix+" style"} value={quick.style} choices={{glass:"Transparent glass",solid:"Solid",outline:"Outline"}} edit={v=>patch("style",v)}/>
       <Select label={prefix+" placement"} value={quick.placement} choices={{image:"On image · bottom",top:"On image · top",below:"Below the card"}} edit={v=>patch("placement",v)}/>
       <Input label={prefix+" button text"} value={quick.label} placeholder="Quick look" maxLength={28} edit={v=>patch("label",v)}/>
       <small>In hover mode, the button stays visible on touch screens and appears on keyboard focus.</small>
     </>}
   </>}
 </fieldset>;
}
