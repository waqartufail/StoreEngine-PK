import React,{useId} from "react";
export function useVariantSelection(product){
  const [picked,setPicked]=React.useState(null);
  const id=product?.id;
  const initial=product?.variants?.find(v=>v.id===product.defaultVariantId&&v.stock>0)?.id||"";
  // Preserve explicit choices, including clearing the selection, on stock refresh.
  const selected=picked&&picked.id===id?picked.value:initial;
  return [selected,value=>setPicked({id,value})];
}
export default function VariantSelector({product,mode="select",value,onChange,t=x=>x,compact=false}){
 const name=useId(), variants=product.variants||[];
 if(!variants.length)return null;
 const label=product.variantOptionName?.trim()||t("Choose option");
 const placeholder=product.variantPlaceholder?.trim()||t("Select an option");
 const choiceMode=mode==="checkbox"||mode==="buttons";
 const describe=v=>v.label+(v.stock<=0?" — "+t("Out of stock"):"");
 return <div className="bzCardVariants bzVariantSelector" data-mode={choiceMode?mode:"select"} data-compact={compact?"true":"false"}>
  {choiceMode?<><span className="bzVariantLabel" id={name+"-label"}>{label}</span><div className={mode==="checkbox"?"bzVariantChecks":"bzVariantButtons"} role={mode==="checkbox"?"radiogroup":"group"} aria-labelledby={name+"-label"} tabIndex={compact?0:undefined}>
   {variants.map(v=>mode==="checkbox"?<label key={v.id} className="bzVariantCheck" title={describe(v)}><input type="radio" name={name} value={v.id} checked={value===v.id} disabled={v.stock<=0} onChange={()=>onChange(v.id)}/><span>{describe(v)}</span></label>:<button key={v.id} type="button" title={describe(v)} aria-pressed={value===v.id} disabled={v.stock<=0} onClick={()=>onChange(v.id)}>{v.label}</button>)}
  </div></>:<label className="bzVariantSelectLabel"><span className="bzVariantLabel">{label}</span><select aria-label={label+" — "+product.name} value={value} onChange={e=>onChange(e.target.value)}><option value="">{placeholder}</option>{variants.map(v=><option key={v.id} value={v.id} disabled={v.stock<=0}>{describe(v)}</option>)}</select></label>}
 </div>;
}
