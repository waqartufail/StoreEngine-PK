import React,{useId,useMemo,useRef,useState} from "react";
import {ChevronDown,Search} from "lucide-react";
import {CanvasIcon} from "./CanvasIcon";
import {canvasIconBase,canvasIconCatalog,canvasIconCategories,canvasIconMeta,canvasIconStyle,canvasLegacyFilledIcons} from "../../checkout-service/canvasIconCatalog.mjs";
import "./canvasIconPicker.css";

const styles={outline:"Outline",color:"Colorful",filled:"Filled"};
const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,"");
const suffix={outline:"",color:"Color",filled:"Filled"};
const noSuggestions=[];

export default function CanvasIconPicker({label,value="",edit,allowNone=true,suggested=noSuggestions,inline=false}){
 const [query,setQuery]=useState(""),[category,setCategory]=useState(""),[mode,setMode]=useState(null),[open,setOpen]=useState(false);
 const toggle=useRef(null),identity=useId(),active=mode||canvasIconStyle(value),selected=canvasIconMeta(value);
 const rows=useMemo(()=>{
  const q=normalize(query),preferred=new Set(suggested.map(canvasIconBase));
  return canvasIconCatalog.filter(icon=>(!category||icon.category===category)&&
   (active!=="filled"||canvasLegacyFilledIcons.includes(icon.id))&&
   (!q||[icon.id,icon.label,icon.category].some(text=>normalize(text).includes(q))))
   .sort((a,b)=>Number(preferred.has(b.id))-Number(preferred.has(a.id)));
 },[query,category,active,suggested]);
 const close=()=>{setOpen(false);toggle.current?.focus();};
 const choose=id=>{edit(id);if(!inline)close();};
 return <section className="bzIconPicker" aria-label={label} onKeyDown={e=>{if(!inline&&open&&e.key==="Escape"){e.stopPropagation();close();}}}>
  {inline?<strong className="bzIconPickerTitle">{label}</strong>:
   <button ref={toggle} type="button" className="bzIconPickerToggle" aria-label={label} aria-expanded={open} aria-controls={open?identity:undefined}
    onClick={()=>{setOpen(!open);if(!open){setQuery("");setCategory("");setMode(null);}}}>
    {selected?<CanvasIcon name={value}/>:<span className="bzIconPickerMark" aria-hidden="true">◌</span>}
    <span><strong>{label}</strong><small>{selected?selected.label+(canvasIconStyle(value)==="color"?" · Colorful":""):"No icon selected"}</small></span><ChevronDown size={16} aria-hidden="true"/>
   </button>}
  {(inline||open)&&<div className="bzIconPickerBody" id={identity}>
   <label className="bzIconPickerSearch"><Search size={16} aria-hidden="true"/>
    <input type="search" aria-label="Search icons" placeholder="Search icons…" value={query} onChange={e=>setQuery(e.target.value)}/>
   </label>
   <label className="bzIconPickerCategory">Icon category
    <select aria-label="Icon category" value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{canvasIconCategories.map(name=><option key={name}>{name}</option>)}</select>
   </label>
   <div className="bzIconPickerStyles" role="group" aria-label="Icon style">
    {Object.entries(styles).map(([key,name])=><button key={key} type="button" aria-pressed={active===key} onClick={()=>setMode(key)}>{name}</button>)}
   </div>
   <div className="bzIconPickerInfo"><span role="status">{rows.length} {rows.length===1?"icon":"icons"}</span>{allowNone&&<button type="button" onClick={()=>choose("")} aria-pressed={!value}>No icon</button>}</div>
   {rows.length?<div className="bzIconPickerTiles">
    {rows.map(({id,label:caption,color,tint})=>{
     const option=id+suffix[active];
     return <button type="button" key={id} className="bzIconPickerTile" aria-label={option} aria-pressed={value===option}
      title={caption} onClick={()=>choose(option)} style={{"--bz-tile-tone":color,"--bz-tile-tint":tint}}>
      <span aria-hidden="true"><CanvasIcon name={option}/></span><small>{caption}</small>
     </button>;
    })}
   </div>:<div className="bzIconPickerEmpty">No matching icons. Try another search or style.</div>}
  </div>}
 </section>;
}
