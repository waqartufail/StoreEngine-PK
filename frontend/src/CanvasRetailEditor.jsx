import React,{useState} from "react";
import {ArrowDown,ArrowUp} from "lucide-react";
import {canvasRetailIcons,canvasRetailTileLimit,canvasShelfSources} from "../../checkout-service/buildzyCanvas.mjs";
import CanvasAppearanceControls from "./CanvasAppearanceControls";

const viewChoices={grid:"Grid",rail:"Swipeable carousel"};
const categoryChoices=categories=>({"":"Choose category",...Object.fromEntries(categories.map(c=>[c,c]))});
const defaults={label:"",text:"",image:"",alt:"",icon:"",badge:"",code:"",category:"",action:"",href:"",secondary:"",secondaryHref:""};
const starters={
 category:{heading:"Shop by category",style:"compact",items:[{label:"Shop category",icon:"ShoppingBag",action:"Explore"}]},
 offers:{heading:"Offers",style:"campaign",items:[{label:"An offer worth a look",badge:"Limited time",action:"Shop now",secondary:"See details"}]},
 help:{heading:"Shopping help",style:"compact",items:[{label:"Delivery & pickup",icon:"Truck",action:"Learn more"},{label:"Contact us",icon:"MessageCircle",action:"Get help"},{label:"Rewards",icon:"Gift",action:"Explore rewards"}]}
};
function Display({config,edit,Input,Select}){
 return <>
   <Select label="Display" value={config.view} choices={viewChoices} edit={v=>edit({view:v})}/>
   <div className="bzVisualRetailPair">
     <Input label="Desktop columns" type="number" min={2} max={8} value={config.desktop} edit={v=>edit({desktop:v})}/>
     <Input label="Mobile columns" type="number" min={1} max={3} value={config.mobile} edit={v=>edit({mobile:v})}/>
   </div>
 </>;
}
export function CanvasShelfEditor({block,patch,catalog,categories,Input,Select,Check}){
 const cfg=block.shelf,[candidate,setCandidate]=useState("");
 const edit=data=>patch("shelf",{...cfg,...data});
 const reorder=(index,step)=>{const next=cfg.products.slice();[next[index],next[index+step]]=[next[index+step],next[index]];edit({products:next});};
 const productChoices=Object.fromEntries(catalog.filter(p=>!cfg.products.includes(p.id)).map(p=>[p.id,p.name]));
 return <fieldset className="bzCanvasAppearanceControls">
   <legend>Shelf settings</legend>
   <Select label="Products to show" value={cfg.source} choices={canvasShelfSources} edit={v=>edit({source:v})}/>
   {cfg.source==="category"&&<Select label="Shelf category" value={cfg.category} choices={{...categoryChoices(categories),...(cfg.category&&!categories.includes(cfg.category)?{[cfg.category]:cfg.category+" (unavailable)"}:{})}} edit={v=>edit({category:v})}/>}
   {cfg.source==="manual"&&<>
     {cfg.products.length<24&&<div className="bzVisualRetailPair"><Select label="Choose product for shelf" value={candidate} choices={{"":catalog.length?"Choose product":"No published products",...productChoices}} edit={setCandidate}/>
     <button type="button" disabled={!Object.hasOwn(productChoices,candidate)} onClick={()=>{edit({products:[...cfg.products,Number(candidate)]});setCandidate("");}}>Add product</button></div>}
     {cfg.products.map((id,i)=><div className="bzVisualRetailOrder" key={id}><span>{catalog.find(p=>p.id===id)?.name||"Unavailable product"}</span><button type="button" aria-label={"Move shelf product "+(i+1)+" up"} disabled={!i} onClick={()=>reorder(i,-1)}><ArrowUp size={15}/></button><button type="button" aria-label={"Move shelf product "+(i+1)+" down"} disabled={i===cfg.products.length-1} onClick={()=>reorder(i,1)}><ArrowDown size={15}/></button><button type="button" aria-label={"Remove shelf product "+(i+1)} onClick={()=>edit({products:cfg.products.filter(n=>n!==id)})}>×</button></div>)}
   </>}
   <Display {...{config:cfg,edit,Input,Select}}/>
   <Input label="Maximum products" type="number" min={1} max={24} value={cfg.limit} edit={v=>edit({limit:v})}/>
   <Check label="Quick look button on product cards" value={cfg.quickView} edit={v=>edit({quickView:v})}/>
 </fieldset>;
}
export function CanvasTileEditor({block,patch,categories,Input,Select,Source,upload,applyPreset}){
 const cfg=block.tiles,items=cfg.items;
 const edit=data=>patch("tiles",{...cfg,...data});
 const row=(values={})=>({...defaults,id:"tile-"+crypto.randomUUID().slice(0,12),...values});
 const patchTile=(id,data)=>edit({items:items.map(t=>t.id===id?{...t,...data}:t)});
 const reorder=(i,step)=>{const next=items.slice();[next[i],next[i+step]]=[next[i+step],next[i]];edit({items:next});};
 const starter=key=>{
   const p=starters[key];if(!p)return;
   const entries=key==="category"&&categories.length?categories.slice(0,8).map(c=>({label:c,category:c,icon:"ShoppingBag",action:"Explore"})):p.items;
   applyPreset({...cfg,style:p.style,items:[...items,...entries.slice(0,canvasRetailTileLimit-items.length).map(row)]},block.label||p.heading);
 };
 return <fieldset className="bzCanvasAppearanceControls bzVisualRetailEditor">
   <legend>Tile settings</legend>
   <Select label="Tile style" value={cfg.style} choices={{campaign:"Campaign and offer cards",compact:"Compact category and service tiles"}} edit={v=>edit({style:v})}/>
   <Display {...{config:cfg,edit,Input,Select}}/>
   {items.length<canvasRetailTileLimit&&<><Select label="Add starter tiles" value="" choices={{"":"Choose a starter or design your own",category:"Shop by category",offers:"Featured offers",help:"Services, delivery and rewards"}} edit={starter}/>
   <button type="button" onClick={()=>edit({items:[...items,row({label:"New tile"})]})}>Add tile</button></>}
   {items.map((tile,i)=><details key={tile.id}><summary>{tile.label||"Tile "+(i+1)}</summary>
     <Input label={"Tile "+(i+1)+" title"} value={tile.label} maxLength={80} edit={v=>patchTile(tile.id,{label:v})}/>
     <Input label="Tile description" value={tile.text} maxLength={240} edit={v=>patchTile(tile.id,{text:v})}/>
     <Source label="Tile photo" value={tile.image} edit={v=>patchTile(tile.id,{image:v})} upload={upload}/>
     <Input label="Tile image description" value={tile.alt} maxLength={120} edit={v=>patchTile(tile.id,{alt:v})}/>
     <Select label="Tile icon" choices={canvasRetailIcons} value={tile.icon} edit={v=>patchTile(tile.id,{icon:v})}/>
     <Input label="Badge text" value={tile.badge} maxLength={36} edit={v=>patchTile(tile.id,{badge:v})}/>
     <Input label="Coupon code to show" value={tile.code} maxLength={32} edit={v=>patchTile(tile.id,{code:v})}/>
     <Select label="Link to category" value={tile.category} choices={{...categoryChoices(categories),...(tile.category&&!categories.includes(tile.category)?{[tile.category]:tile.category+" (unavailable)"}:{})}} edit={v=>patchTile(tile.id,{category:v})}/>
     <Input label="Primary button label" value={tile.action} maxLength={48} edit={v=>patchTile(tile.id,{action:v})}/>
     <Input label="Primary link" value={tile.href} placeholder="#catalog or HTTPS URL" edit={v=>patchTile(tile.id,{href:v})}/>
     <Input label="Secondary link label" value={tile.secondary} maxLength={48} edit={v=>patchTile(tile.id,{secondary:v})}/>
     <Input label="Secondary link" value={tile.secondaryHref} placeholder="#catalog or HTTPS URL" edit={v=>patchTile(tile.id,{secondaryHref:v})}/>
     <CanvasAppearanceControls label="Tile colors" value={tile.appearance} edit={v=>patchTile(tile.id,{appearance:v})}/>
     <div className="bzVisualTabs"><button type="button" aria-label={"Move tile "+(i+1)+" up"} disabled={!i} onClick={()=>reorder(i,-1)}><ArrowUp size={15}/></button>
       <button type="button" aria-label={"Move tile "+(i+1)+" down"} disabled={i===items.length-1} onClick={()=>reorder(i,1)}><ArrowDown size={15}/></button>
       <button type="button" aria-label={"Remove tile "+(i+1)} onClick={()=>edit({items:items.filter(t=>t.id!==tile.id)})}>Remove</button></div>
   </details>)}
 </fieldset>;
}
