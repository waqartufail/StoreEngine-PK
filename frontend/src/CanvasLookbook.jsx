import React,{useId,useState} from "react";
import {canvasLink,canvasLookbookLimit} from "../../checkout-service/buildzyCanvas.mjs";
import "./canvasLookbook.css";
import {CanvasCopy} from "./CanvasInlineCopy";

const blankPin={label:"",copy:"",x:50,y:50,product:0,href:"",action:""};
const position=pin=>({left:pin.x+"%",top:pin.y+"%"});
const clamp=n=>Math.round(Math.max(5,Math.min(95,n)));

export function CanvasLookbook({config,catalog=[],hrefFor,formatAmount,preview}){
 const [selected,setSelected]=useState(null),result=useId();
 const entries=config.pins.flatMap((pin,index)=>{
   const product=catalog.find(p=>p.id===pin.product),href=(product&&hrefFor?.(product.id))||pin.href;
   const label=pin.label?.trim()||product?.name;
   return label&&(href||preview)?[{pin,index,product,href,label}]:[];
 });
 const active=entries.find(e=>e.index===selected)||entries[0];
 if(!config.image)return preview?<p>Upload a lookbook photo and link pins to products.</p>:null;
 return <div className="bzCanvasLookbook" data-layout={config.layout}>
   <div className="bzCanvasLookbookPhoto">
     <img src={config.image} alt={config.alt} loading="lazy"/>
     {entries.map(({pin,index,label},i)=><button key={index} type="button" className="bzCanvasLookbookPin" style={position(pin)}
       aria-label={"Spot "+(i+1)+": "+label} aria-controls={result} aria-pressed={active?.index===index} onClick={()=>setSelected(index)}>{i+1}</button>)}
   </div>
   {active&&<div className="bzCanvasLookbookDetail">
     <div className="bzCanvasLookbookChoices" aria-label="Products in this look">
       {entries.map(({index,label})=><button type="button" key={index} aria-pressed={active.index===index} onClick={()=>setSelected(index)}>{label}</button>)}
     </div>
     <div id={result} className="bzCanvasLookbookItem" aria-live="polite" aria-atomic="true">
       {active.product?.imageUrl&&<img src={active.product.imageUrl} alt="" loading="lazy"/>}
       <div><h3><CanvasCopy field={"lookbook.pins."+active.index+".label"}>{active.label}</CanvasCopy></h3>{active.pin.copy&&<p><CanvasCopy field={"lookbook.pins."+active.index+".copy"}>{active.pin.copy}</CanvasCopy></p>}
         {active.product&&formatAmount&&<strong>{formatAmount(active.product.salePrice)}</strong>}
         {(active.href||preview)&&<a className="bzCanvasControlButton" data-variant="filled" href={preview?undefined:active.href}><CanvasCopy field={"lookbook.pins."+active.index+".action"}>{active.pin.action?.trim()||"Shop this item"}</CanvasCopy></a>}
       </div>
     </div>
   </div>}
 </div>;
}

export function CanvasLookbookEditor({block,patch,catalog,Source,Input,Select,upload}){
 const cfg=block.lookbook,[picked,setPicked]=useState(0);
 const index=Math.min(picked,cfg.pins.length-1),pin=cfg.pins[index];
 const edit=changes=>patch("lookbook",{...cfg,...changes});
 const change=changes=>edit({pins:cfg.pins.map((p,i)=>i===index?{...p,...changes}:p)});
 const move=step=>{const pins=cfg.pins.slice();[pins[index],pins[index+step]]=[pins[index+step],pins[index]];edit({pins});setPicked(index+step);};
 const products=Object.fromEntries(catalog.map(p=>[p.id,p.name]));
 return <fieldset className="bzCanvasAppearanceControls bzCanvasLookbookEditor">
   <legend>Lookbook photo and shopping pins</legend>
   <Source key={block.id} label="Lookbook photo" value={cfg.image} edit={image=>edit({image})} upload={upload}/>
   <Input label="Lookbook image description" value={cfg.alt} maxLength={140} edit={alt=>edit({alt})}/>
   <Select label="Lookbook layout" value={cfg.layout} choices={{side:"Photo beside products",stack:"Products below photo"}} edit={layout=>edit({layout})}/>
   {!!cfg.pins.length&&<div className="bzCanvasLookbookChoices" aria-label="Edit a shopping pin">{cfg.pins.map((p,i)=><button key={i} type="button" aria-pressed={index===i} onClick={()=>setPicked(i)}>{i+1}. {p.label||products[p.product]||"Pin"}</button>)}</div>}
   {cfg.pins.length<canvasLookbookLimit&&<button type="button" onClick={()=>{edit({pins:[...cfg.pins,{...blankPin,x:Math.min(90,25+15*cfg.pins.length)}]});setPicked(cfg.pins.length);}}>＋ Add shopping pin</button>}
   {pin&&<>
     {cfg.image&&<div className="bzCanvasLookbookPhoto bzCanvasLookbookPlace" onClick={e=>{
       const rect=e.currentTarget.getBoundingClientRect();
       change({x:clamp(100*(e.clientX-rect.left)/rect.width),y:clamp(100*(e.clientY-rect.top)/rect.height)});
     }}><img src={cfg.image} alt="Click the photo to place the selected pin"/><i style={position(pin)} aria-hidden="true">{index+1}</i></div>}
     <small>Click the photo to place the selected pin, or enter its position below.</small>
     <div className="bzVisualRetailPair">
       <Input label="Pin horizontal position (%)" type="number" min={5} max={95} value={pin.x} edit={x=>change({x:clamp(x)})}/>
       <Input label="Pin vertical position (%)" type="number" min={5} max={95} value={pin.y} edit={y=>change({y:clamp(y)})}/>
     </div>
     <Select label="Pin product" value={pin.product||"0"} choices={{0:"No catalog product",...products,...(pin.product&&!products[pin.product]?{[pin.product]:"Unavailable product"}:{})}} edit={v=>change({product:Number(v)})}/>
     <Input label="Pin label" value={pin.label} maxLength={65} placeholder="Use product name" edit={label=>change({label})}/>
     <Input label="Pin description" value={pin.copy} maxLength={220} edit={copy=>change({copy})}/>
     <Source key={block.id+":"+index} label="Pin destination (HTTPS or #section)" value={pin.href} validator={canvasLink} inputType="text" edit={href=>change({href})}/>
     <Input label="Pin button text" value={pin.action} maxLength={45} placeholder="Shop this item" edit={action=>change({action})}/>
     <div className="bzVisualRetailOrder"><button type="button" disabled={index===0} onClick={()=>move(-1)}>Move pin up</button><button type="button" disabled={index===cfg.pins.length-1} onClick={()=>move(1)}>Move pin down</button>
       <button type="button" onClick={()=>edit({pins:cfg.pins.filter((_,i)=>i!==index)})}>Remove pin</button></div>
   </>}
 </fieldset>;
}
