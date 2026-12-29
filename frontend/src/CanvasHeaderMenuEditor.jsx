import React from "react";
import {ArrowDown,ArrowUp} from "lucide-react";
import {canvasHeaderDestinations,canvasHeaderMenuLimit,canvasHeaderPresets,canvasLink} from "../../checkout-service/buildzyCanvas.mjs";
import CanvasAppearanceControls from "./CanvasAppearanceControls";
import CanvasIconPicker from "./CanvasIconPicker";

const empty={items:[],layout:"list",trigger:"click",align:"start"};
const choices={category:"Choose product category",page:"Choose store page",policy:"Choose policy"};

export default function CanvasHeaderMenuEditor({menu=empty,onChange,Input,Select,Source,categories=[],pages=[],policies=[],locked,customOnly=false}){
 const items=menu.items||[],sources={category:categories.map(c=>[c,c]),page:pages,policy:policies};
 const available=canvasHeaderMenuLimit-items.length;
 const patch=(data)=>onChange({...menu,...data});
 const update=(id,data)=>patch({items:items.map(i=>i.id===id?{...i,...data}:i)});
 const append=(rows)=>patch({items:[...items,...rows.slice(0,available).map(row=>({
   id:"item-"+crypto.randomUUID().slice(0,12),kind:"link",label:"New link",subtitle:"",icon:"",target:"link",value:"",href:"",...row,
 }))]});
 const reorder=(index,step)=>{
  const next=items.slice();
  [next[index],next[index+step]]=[next[index+step],next[index]];
  patch({items:next});
 };
 function preset(name){
  const entry=canvasHeaderPresets[name];if(!entry)return;
  append(entry.rows.map(row=>{
    if(row.target==="category"&&categories.length)return {...row,label:categories[0],value:categories[0]};
    if(row.target==="policy")return {...row,value:policies.find(([,label])=>/return|refund/i.test(label))?.[0]||""};
    return row;
  }));
 }
 return <fieldset className="bzCanvasHeaderMenuEditor"><legend>Dropdown contents</legend>
   <Select label="Dropdown layout" value={menu.layout} choices={{list:"Single list",grid:"Two columns on desktop"}} edit={v=>patch({layout:v})}/>
   <Select label="Dropdown opens on" value={menu.trigger} choices={{click:"Click or tap",hover:"Desktop hover or click; mobile tap"}} edit={v=>patch({trigger:v})}/>
   <Select label="Dropdown alignment" value={menu.align} choices={{start:"Start of button",end:"End of button"}} edit={v=>patch({align:v})}/>
   <details><summary>Dropdown colors</summary><CanvasAppearanceControls label="Menu palette" value={menu.appearance} modeLabel="Dropdown background style" edit={v=>patch({appearance:v})}/></details>
   {!!available&&!customOnly&&<Select label="Add starter items" value="" choices={{"":"Choose a starter or add items below",...Object.fromEntries(Object.entries(canvasHeaderPresets).map(([id,p])=>[id,p.label]))}} edit={preset}/>}
   <div className="bzVisualTabs"><button type="button" disabled={locked||!available} onClick={()=>append([{}])}>Add menu link</button>
     <button type="button" disabled={locked||!available} onClick={()=>append([{kind:"heading",label:"New group"}])}>Add group heading</button></div>
   {!items.length&&<small>Add a link to show this dropdown on your live store.</small>}
   {items.map((item,index)=>{
    const src=sources[item.target]||[],saved=item.value&&!src.some(([id])=>id===item.value)?[[item.value,item.value+" (unavailable)"]]:[];
    const heading=item.kind==="heading",label=(heading?"Group heading ":"Menu item ")+(index+1);
    return <fieldset key={item.id} className="bzCanvasHeaderMenuItem"><legend>{heading?"Group":"Link"} {index+1}</legend>
      <Input label={label+" label"} value={item.label} maxLength={48} edit={v=>update(item.id,{label:v})}/>
      {!heading&&<>
        <Input label={label+" subtitle"} value={item.subtitle} maxLength={60} edit={v=>update(item.id,{subtitle:v})}/>
        <CanvasIconPicker label={label+" icon"} value={item.icon} edit={v=>update(item.id,{icon:v})}/>
        <Select label={label+" destination type"} choices={customOnly?{link:canvasHeaderDestinations.link,catalog:canvasHeaderDestinations.catalog}:canvasHeaderDestinations} value={item.target} edit={v=>update(item.id,{target:v,value:""})}/>
        {(!item.target||item.target==="link")?<Source label={label+" URL"} value={item.href} validator={canvasLink} inputType="text" hint="Use HTTPS or a section link like #catalog." edit={v=>update(item.id,{href:v})}/>:
        item.target==="catalog"?null:<Select label={label+" destination"} choices={{"":choices[item.target],...Object.fromEntries([...src,...saved])}} value={item.value} edit={v=>update(item.id,{value:v})}/>}
      </>}
      <div className="bzVisualTabs">
        <button type="button" disabled={locked||index===0} aria-label={"Move "+label+" up"} onClick={()=>reorder(index,-1)}><ArrowUp size={16}/></button>
        <button type="button" disabled={locked||index===items.length-1} aria-label={"Move "+label+" down"} onClick={()=>reorder(index,1)}><ArrowDown size={16}/></button>
        <button type="button" disabled={locked} aria-label={"Remove "+label} onClick={()=>patch({items:items.filter(i=>i.id!==item.id)})}>Remove</button>
      </div>
    </fieldset>;
   })}
   {items.length>0&&<small>{items.length} / {canvasHeaderMenuLimit} entries. Links without a valid destination stay off the live store.</small>}
 </fieldset>;
}
