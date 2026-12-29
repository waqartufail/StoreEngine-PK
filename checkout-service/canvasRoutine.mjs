import {cleanAppearance} from "./canvasAppearance.mjs";

export const canvasRoutineLimit=12;
export const canvasRoutineLayouts={list:"Stacked steps",grid:"Cards",accordion:"Expandable steps"};
export const canvasRoutineDestinations={none:"No button",product:"Product",category:"Category",catalog:"All products",link:"Custom link"};
const field=(v,limit)=>typeof v==="string"?v.slice(0,limit):"";
const choice=(v,values,fallback)=>typeof v==="string"&&Object.hasOwn(values,v)?v:fallback;
export function cleanCanvasRoutine(raw,{imageUrl=()=>"",link=()=>""}={}){
 const seen=new Set(),steps=Array.isArray(raw?.steps)?raw.steps.slice(0,canvasRoutineLimit).flatMap(step=>{
   if(typeof step?.id!=="string"||!/^step-[a-z0-9-]{1,30}$/.test(step.id)||seen.has(step.id))return [];
   seen.add(step.id);
   return [{id:step.id,label:field(step.label,80),text:field(step.text,500),image:imageUrl(step.image),alt:field(step.alt,120),
    target:choice(step.target,canvasRoutineDestinations,"none"),value:field(step.value,120),href:link(step.href),
    action:field(step.action,48),appearance:cleanAppearance(step.appearance)}];
 }):[];
 return {layout:choice(raw?.layout,canvasRoutineLayouts,"list"),steps};
}
export function canvasRoutineTarget(step,{catalog,product,category}={}){
 switch(step.target){
  case "catalog":return catalog||"";
  case "product":return /^\d+$/.test(step.value)?product?.(Number(step.value))||"":"";
  case "category":return step.value?category?.(step.value)||"":"";
  case "link":return step.href;
  default:return "";
 }
}
