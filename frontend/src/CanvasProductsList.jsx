import React,{useEffect,useState} from "react";
import {canvasProductsBatchMax,cleanCanvasProducts} from "../../checkout-service/buildzyCanvas.mjs";
import {useProgressiveList} from "./useProgressiveList";

export function CanvasProductsOptions({config,onChange,disabled}){
 const [input,setInput]=useState(String(config.batch));
 useEffect(()=>setInput(String(config.batch)),[config.batch]);
 return <fieldset disabled={disabled} className="bzCanvasAppearanceControls">
  <legend>Product loading</legend>
  <label className="check"><input type="checkbox" checked={config.lazy} onChange={e=>onChange({...config,lazy:e.target.checked})}/>Lazy loading</label>
  {config.lazy&&<label>Products per load<input type="number" step="1" min="1" max={canvasProductsBatchMax} value={input}
   onChange={e=>{const value=e.target.value;setInput(value);const batch=Number(value);if(value!==""&&Number.isSafeInteger(batch)&&batch>=1&&batch<=canvasProductsBatchMax)onChange({...config,batch});}}
   onBlur={()=>{const next=input===""?config:cleanCanvasProducts({...config,batch:Number(input)});setInput(String(next.batch));if(next.batch!==config.batch)onChange(next);}}/></label>}
  <small>Load the first batch immediately, then show more products as shoppers scroll. This does not change Product Shelf limits.</small>
 </fieldset>;
}

export function CanvasProductsList({config,resetKey="",auto=true,...props}){
 return <ProductBatches key={JSON.stringify([resetKey,config.lazy,config.batch,auto])} {...props} config={config} auto={auto}/>;
}
function ProductBatches({config,items,renderProduct,auto,loadLabel="Load more products",emptyLabel="",...gridProps}){
 const list=useProgressiveList(items.length,config.batch,config.lazy,"products",auto);
 return <div {...gridProps}>
  {items.slice(0,list.count).map(renderProduct)}
  {!items.length&&emptyLabel&&<p className="bzCanvasGridFull">{emptyLabel}</p>}
  {list.more&&<div ref={list.sentinel} className="bzCanvasGridFull bzProgressiveMore">
   <button type="button" className="secondary" onClick={e=>{e.stopPropagation();list.load();}}>{loadLabel}</button>
   <small role="status">{list.count} / {items.length}</small>
  </div>}
 </div>;
}
