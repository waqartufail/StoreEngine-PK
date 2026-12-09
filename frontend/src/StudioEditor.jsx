import {optimizeDesignImage} from "./designImage";
import {ColorInput} from "./AdminDesignFields";
import {contentGroups,contentTarget,isCheckoutTarget,checkoutTarget} from "./designNavigation.js";
import {MoreHorizontal,RotateCcw,Trash2} from "lucide-react";
import React,{useState,useRef} from "react";
import {studioTargets,targetFields,cleanStudio,cleanStudioUrl,universalTargets,filterUniversalTargets,copyTargetStyle,cleanDesignTokens,cleanStylePresets,applyStylePreset,copyDeviceOverrides,reorderCanvas} from "./universalDesign.js";
import {api} from "./ui";
import "./storefrontPolish.css";
export function studioItems(design,scope="store",section="",page=""){
 const allItems={...studioTargets,...Object.fromEntries(Object.entries(design.pages||{}).map(([id,p])=>[id,["Page: "+p.title]])),...Object.fromEntries(Object.entries(design.blocks).flatMap(([id,b])=>[[id,[b.title||"Custom section"]],...(b.content||[]).map(v=>[v.id,[(b.title||"Section")+" / "+v.kind]])]))};
 if(scope==="universal")return Object.fromEntries(Object.entries(universalTargets(design)).map(([id,t])=>[id,[t.name]]));
 const items=Object.fromEntries(Object.entries(allItems).filter(([id])=>scope==="journey"?isCheckoutTarget(id)&&checkoutTarget(id,page):scope==="content"?contentTarget(id,section):!isCheckoutTarget(id)&&!Object.keys(contentGroups).some(k=>contentTarget(id,k))));
 return items;
}
export default function StudioEditor({design,change,target,setTarget,scope="store",section="",page="",device="base",externalReset=false}){
 const [moveTo,MT]=useState("");
 const [message,setMessage]=useState(""),[uploading,setUploading]=useState(false),[query,Q]=useState(""),[category,C]=useState("All"),[copyFrom,CF]=useState(""),[presetName,PN]=useState(""),[presetId,PI]=useState(""),[overrideOnly,OO]=useState(false),[deviceSource,DS]=useState("base");
 const items=studioItems(design,scope,section,page);
 const selected=Object.hasOwn(items,target)?target:Object.keys(items)[0];
 const customIds=new Set(Object.entries(design.blocks||{}).flatMap(([id,b])=>[id,...(b.content||[]).map(v=>v.id)]));
 const mainItems=Object.entries(items).filter(([id])=>!customIds.has(id));
 const customItems=Object.entries(items).filter(([id])=>customIds.has(id));
 const row=design.studio?.[selected]?.[device]||{};
 const inherited={...design.studio?.[selected]?.base,...(device==="mobile"?design.studio?.[selected]?.tablet:{})};
 function edit(k,v,at=selected,on=device){
  change(prev=>{const all={...prev.studio},entry={...all[at]},values={...entry[on]};
   if(v==="")delete values[k];else values[k]=v;
   entry[on]=values;all[at]=entry;return {...prev,studio:all};});
 }
 function reset(all=false){
  change(prev=>{const studio={...prev.studio};if(all)delete studio[selected];else {const entry={...studio[selected]};delete entry[device];studio[selected]=entry;}return {...prev,studio};});
  setMessage("");
 }
 async function upload(file,key){
  if(!file)return;
  const at=selected,on=device;
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>16*1024*1024){setMessage("Choose a PNG, JPEG or WebP file up to 16 MiB.");return;}
  setUploading(true);setMessage("");
  try{
   const image=await optimizeDesignImage(file);
   const result=await api("/admin/media","POST",{image,name:file.name});
   if(!cleanStudioUrl(result?.url))throw Error("The upload did not return an HTTPS image URL.");
   edit(key,result.url,at,on);
   if(key==="image")edit("background","image",at,on);
   setMessage("Image uploaded. Save design to publish.");
  }catch(e){setMessage(e.message||"Upload unavailable. Use a public HTTPS image URL instead.");}
  finally{setUploading(false);}
 }
 const fields=targetFields(selected).filter(([k])=>device==="base"||!["banner","bannerPosition"].includes(k));
 const mode=row.background||inherited.background||"theme";
 const activeFields=fields.filter(([k])=>!overrideOnly||Object.hasOwn(row,k)).filter(([k])=>!["color","color2","image","fit","position","repeat","overlay"].includes(k)||(k==="color"&&["solid","gradient"].includes(mode))||(k==="color2"&&mode==="gradient")||(["image","fit","position","repeat","overlay"].includes(k)&&mode==="image"));
 return <section className="bzStudioEditor">{selected?.startsWith("element-")&&(()=>{const owner=Object.entries(design.blocks).find(([,b])=>(b.content||[]).some(v=>v.id===selected));const destinations=Object.entries(design.blocks).filter(([id,b])=>owner&&id!==owner[0]&&(b.page||"home")===(owner[1].page||"home")&&(b.content||[]).length<30);return <div className="bzUniversalNavigator"><label>Move content to section<select value={moveTo} onChange={e=>MT(e.target.value)}><option value="">Choose section</option>{destinations.map(([id,b])=><option key={id} value={id}>{b.title||id}</option>)}</select></label><button type="button" className="secondary" disabled={!destinations.some(([id])=>id===moveTo)} onClick={()=>{change(prev=>reorderCanvas(prev,selected,moveTo));MT("");}}>Move content</button><small>Content ID and device styling are preserved.</small></div>;})()}
  {!externalReset&&<div className="bzStudioTools"><div className="bzStudioActions"><button type="button" className="secondary" title="Reset this device" aria-label="Reset this device" onClick={()=>reset()}><RotateCcw size={18}/></button><button type="button" className="secondary" title="Reset selected element" aria-label="Reset selected element" onClick={()=>{if(window.confirm("Reset all device settings for this element?"))reset(true);}}><Trash2 size={18}/></button></div></div>}
  {scope==="universal"&&<div className="bzUniversalNavigator"><label>Search design elements<input type="search" value={query} onChange={e=>Q(e.target.value)} placeholder="Search header, product, checkout…"/></label><label>Area<select value={category} onChange={e=>C(e.target.value)}>{["All",...new Set(Object.values(universalTargets(design)).map(t=>t.category))].map(k=><option key={k}>{k}</option>)}</select></label><label>Design element<select value={selected} onChange={e=>{setTarget(e.target.value);setMessage("");}}>{!filterUniversalTargets(universalTargets(design),query,category).some(([id])=>id===selected)&&<option value={selected}>{items[selected]?.[0]} (current)</option>}{filterUniversalTargets(universalTargets(design),query,category).map(([id,t])=><option key={id} value={id}>{t.name}</option>)}</select></label><label>Copy style from<select value={copyFrom} onChange={e=>CF(e.target.value)}><option value="">Choose element</option>{Object.entries(items).filter(([id])=>id!==selected).map(([id,[name]])=><option key={id} value={id}>{name}</option>)}</select></label><button type="button" className="secondary" disabled={!copyFrom||copyFrom===selected||!design.studio?.[copyFrom]?.[device]} onClick={()=>{change(prev=>copyTargetStyle(prev,copyFrom,selected,device));setMessage("Compatible settings copied for this device.");}}>Copy device style</button></div>}{scope==="universal"&&<details className="bzUniversalSettings"><summary>Global design tokens & reusable style presets</summary><div className="bzUniversalNavigator">{["primary","surface","accent","text"].map(k=><label key={k}>{k} color<ColorInput label={k+" global color"} value={design.tokens?.[k]||""} onChange={v=>change(prev=>({...prev,tokens:{...prev.tokens,[k]:v}}))}/></label>)}{["radius","spacing"].map(k=><label key={k}>Global {k} (px)<input type="number" min="0" max={k==="radius"?60:100} value={design.tokens?.[k]??""} onChange={e=>change(prev=>({...prev,tokens:{...prev.tokens,[k]:e.target.value}}))}/></label>)}<button type="button" className="secondary" onClick={()=>change(prev=>({...prev,tokens:{}}))}>Reset global tokens</button></div><small>Tokens affect elements that explicitly select them. Save design to publish.</small><div className="bzUniversalNavigator"><label>Preset name<input maxLength={60} value={presetName} onChange={e=>PN(e.target.value)}/></label><button type="button" className="secondary" disabled={!presetName.trim()||(design.stylePresets||[]).length>=20||!Object.keys(row).length} onClick={()=>{const p=cleanStylePresets([{id:"preset-"+crypto.randomUUID(),name:presetName,style:row}])[0];if(!p){setMessage("No reusable settings on this device.");return;}change(prev=>({...prev,stylePresets:[...(prev.stylePresets||[]),p]}));PN("");setMessage("Style preset saved in design draft.");}}>Save selected style</button><label>Reusable style<select value={presetId} onChange={e=>PI(e.target.value)}><option value="">Select preset</option>{(design.stylePresets||[]).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><button type="button" className="secondary" disabled={!presetId} onClick={()=>change(prev=>applyStylePreset(prev,presetId,selected,device))}>Apply to element</button><button type="button" className="remove" disabled={!presetId} onClick={()=>{change(prev=>({...prev,stylePresets:(prev.stylePresets||[]).filter(p=>p.id!==presetId)}));PI("");}}>Delete preset</button></div></details>}<div className="bzElementTabFrame">{scope!=="universal"&&mainItems.length>1&&<div className="bzCheckoutAttachedTabs" role="tablist" aria-label="Design elements">{mainItems.map(([id,[name]])=><button key={id} type="button" role="tab" aria-selected={selected===id} onClick={()=>{setTarget(id);setMessage("");}}>{name}</button>)}</div>}<div className={Object.keys(items).length>1?"bzCheckoutTabPanel":"bzSingleElementPanel"} role="tabpanel" aria-label={items[selected]?.[0]}>

  {scope!=="universal"&&customItems.length>0&&<label>Custom section / content styling<select value={customIds.has(selected)?selected:""} onChange={e=>{if(e.target.value)setTarget(e.target.value);else setTarget(mainItems[0]?.[0]);setMessage("");}}><option value="">Select custom section or content</option>{customItems.map(([id,[name]])=><option key={id} value={id}>{name}</option>)}</select></label>}
  <small>For free positioning choose canvas layout Free on a custom section, then select a content element. Position and resize on preview, or use percentage fields and layer controls. Set independent canvas height per device.</small><small>Editing {device==="base"?"desktop / all devices":device} settings. Blank fields inherit. {Object.keys(row).length} explicit overrides.</small><div className="bzUniversalNavigator"><label className="check"><input type="checkbox" checked={overrideOnly} onChange={e=>OO(e.target.checked)}/>Show only explicit overrides</label><label>Copy overrides from<select value={deviceSource} onChange={e=>DS(e.target.value)}>{["base","tablet","mobile"].map(k=><option key={k} value={k}>{k==="base"?"Desktop":k}</option>)}</select></label><button type="button" className="secondary" disabled={deviceSource===device||!design.studio?.[selected]?.[deviceSource]} onClick={()=>change(prev=>copyDeviceOverrides(prev,selected,deviceSource,device))}>Copy device overrides</button></div>
  <div className="bzStudioFields">{activeFields.map(([key,label,type,low,high])=><label key={key} className={type==="url"?"bzStudioWide bzAdjacentImage":""}>{label}
    {type==="choice"?<select value={row[key]??""} onChange={e=>edit(key,e.target.value)}><option value="">Inherit{device!=="base"&&inherited[key]!==undefined?" ("+inherited[key]+")":""}</option>{low.map(v=><option key={v} value={v}>{v}</option>)}</select>:
      type==="color"?<ColorInput label={label} value={row[key]} onChange={v=>edit(key,v)} placeholder={device!=="base"?inherited[key]:"#ffffff"} invalid={!!row[key]&&!/^#[0-9a-f]{6}$/i.test(row[key])}/>:<input type={type==="number"?"number":"text"} inputMode={type==="number"?"numeric":undefined} min={type==="number"?low:undefined} max={type==="number"?high:undefined} maxLength={type==="url"?2048:type==="color"?7:undefined} placeholder={device!=="base"&&inherited[key]!==undefined?String(inherited[key]):type==="color"?"#ffffff":type==="url"?"https://…":"Inherit"} value={row[key]??""} onChange={e=>edit(key,e.target.value)} aria-invalid={row[key]!==undefined&&row[key]!==""&&!Object.hasOwn(cleanStudio({[selected]:{[device]:{[key]:row[key]}}},design.blocks,design.pages)[selected]?.[device]||{},key)}/>}
    {type==="url"&&<input type="file" aria-label={"Upload "+label} accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={e=>{upload(e.target.files?.[0],key);e.target.value="";}}/>}
   </label>)}</div>
  {uploading&&<p role="status">Uploading image…</p>}{message&&<p role="status">{message}</p>}

 </div></div></section>;
}