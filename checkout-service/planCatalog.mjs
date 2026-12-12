// Keep plan identifiers stable because subscriptions and feature permissions reference them.
import {validPlanFee,assertPlanPriceEditable,tierNames,isTier} from "./planPresentation.mjs";
export function editPlanCatalog(state,method,b,builtInPlans){
 const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
 const rows=state.customPlans??=[];
 const name=typeof b.name==="string"?b.name.trim():"";
 if(method==="GET")return rows.filter(p=>!builtInPlans.includes(p.name));
 if(!name||name.length>60)fail("Choose a plan name up to 60 characters.");
 const builtin=builtInPlans.find(p=>p.toLowerCase()===name.toLowerCase());
 const existing=rows.find(p=>p.name.toLowerCase()===name.toLowerCase());
 if(method==="DELETE"){
  if((!builtin&&!existing)||(builtin&&(state.deletedBuiltInPlans||[]).includes(builtin)))fail("Plan unavailable.",404);
  if(b.confirm!==true)fail("Confirm plan deletion.");if(isTier(builtin||existing?.name))fail("Core tier cannot be deleted.");
  const key=builtin||existing.name;
  if(state.stores.some(s=>s.plan===key||s.requestedPlan===key))fail("Reassign stores and resolve pending plan requests before deleting.",409);
  if(builtin)state.deletedBuiltInPlans=[...new Set([...(state.deletedBuiltInPlans||[]),builtin])];
  state.customPlans=rows.filter(p=>p.name!==key);
  state.planFees=(state.planFees||[]).filter(p=>p.name!==key);
  state.planDescriptions=(state.planDescriptions||[]).filter(p=>p.name!==key);
  return state.customPlans.filter(p=>!builtInPlans.includes(p.name));
 }
 if(method!=="PUT")fail("Unsupported operation.",405);
 if(b.action!==undefined&&!["Add","Edit"].includes(b.action))fail("Choose Add or Edit.");
 const deleted=!!builtin&&(state.deletedBuiltInPlans||[]).includes(builtin);
 if(b.action==="Add"&&((builtin&&!deleted)||existing))fail("Plan name already exists.",409);
 if(b.action==="Edit"&&(deleted||!builtin&&!existing))fail("Plan unavailable.",404);
 const canonical=builtin||existing?.name||name;
 const days=b.days;if(b.freeDays!==undefined&&(!isTier(canonical)||!Number.isInteger(b.freeDays)||b.freeDays<0||b.freeDays>365||canonical==="Apex"&&b.freeDays!==0))fail("Free days must be 0–365; Apex has no free trial.");
 if(!builtin&&!existing&&b.fee===undefined)fail("Enter a plan fee.");
 if((!builtin||days!==undefined)&&!(days===null&&builtin==="Lifetime")&&(!Number.isInteger(days)||days<1||days>3650))fail("Choose a duration from 1 to 3650 days.");
 if(b.description!==undefined&&(typeof b.description!=="string"||b.description.length>2000))fail("Description must be up to 2000 characters.");
 if(b.fee!==undefined&&isTier(canonical)&&b.fee<=0)fail("Set a positive paid price for this tier.");
 if(b.fee!==undefined&&(!Number.isFinite(b.fee)||b.fee<0||b.fee>10000000||Number(b.fee.toFixed(2))!==b.fee||(canonical==="Trial"&&b.fee!==0)))fail("Enter a valid PKR fee.");
 const previous=state.planFees?.find(p=>p.name===canonical),next={name:canonical,fee:b.fee??previous?.fee??null,...(previous?.promotion?{promotion:previous.promotion}:{})};if(b.promotion!==undefined){const p=b.promotion;if(canonical==="Trial"||!p||typeof p.enabled!=="boolean")fail("Choose a valid promotion.");if(p.enabled){if(!validPlanFee(next.fee)||!validPlanFee(p.fee)||p.fee<=0||p.fee>=next.fee||typeof p.label!=="string"||p.label.length>80)fail("Promotional price must be positive and lower than the regular price.");next.promotion={enabled:true,fee:p.fee,label:p.label.trim()};}else next.promotion={enabled:false};}if(next.promotion?.enabled&&next.promotion.fee>=next.fee)fail("Promotional price must be lower than the regular price.");if(b.fee!==undefined||b.promotion!==undefined)assertPlanPriceEditable(state,canonical,next);if(days!==undefined){if(existing)existing.days=days;else rows.push({name:canonical,days});}
 if(b.freeDays!==undefined){let row=rows.find(p=>p.name===canonical);if(!row){row={name:canonical,days:30};rows.push(row);}row.freeDays=b.freeDays;}
 if(deleted){if(b.action!=="Add")fail("Restore the deleted plan using Add.",409);state.deletedBuiltInPlans=state.deletedBuiltInPlans.filter(p=>p!==builtin);}
 if(b.description!==undefined){state.planDescriptions=[...(state.planDescriptions||[]).filter(p=>p.name!==canonical),{name:canonical,description:b.description.trim()}];}
 if((b.fee!==undefined||b.promotion!==undefined)&&canonical!=="Trial")state.planFees=[...(state.planFees||[]).filter(p=>p.name!==canonical),next];
 return rows.filter(p=>!builtInPlans.includes(p.name));
}

export function availablePlanNames(state,builtIns=["Trial","Monthly","Yearly","Lifetime",...tierNames]){return [...new Set([...builtIns.filter(n=>!(state.deletedBuiltInPlans||[]).includes(n)),...(state.customPlans||[]).map(p=>p.name).filter(n=>!(state.deletedBuiltInPlans||[]).includes(n))])];}
