// Keep plan identifiers stable because subscriptions and feature permissions reference them.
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
  if(b.confirm!==true)fail("Confirm plan deletion.");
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
 const days=b.days;
 if(!builtin&&!existing&&b.fee===undefined)fail("Enter a plan fee.");
 if((!builtin||days!==undefined)&&!(days===null&&builtin==="Lifetime")&&(!Number.isInteger(days)||days<1||days>3650))fail("Choose a duration from 1 to 3650 days.");
 if(b.description!==undefined&&(typeof b.description!=="string"||b.description.length>2000))fail("Description must be up to 2000 characters.");
 if(b.fee!==undefined&&(!Number.isFinite(b.fee)||b.fee<0||b.fee>10000000||Number(b.fee.toFixed(2))!==b.fee||(canonical==="Trial"&&b.fee!==0)))fail("Enter a valid PKR fee.");
 if(days!==undefined){if(existing)existing.days=days;else rows.push({name:canonical,days});}
 if(deleted){if(b.action!=="Add")fail("Restore the deleted plan using Add.",409);state.deletedBuiltInPlans=state.deletedBuiltInPlans.filter(p=>p!==builtin);}
 if(b.description!==undefined){state.planDescriptions=[...(state.planDescriptions||[]).filter(p=>p.name!==canonical),{name:canonical,description:b.description.trim()}];}
 if(b.fee!==undefined&&canonical!=="Trial")state.planFees=[...(state.planFees||[]).filter(p=>p.name!==canonical),{name:canonical,fee:b.fee}];
 return rows.filter(p=>!builtInPlans.includes(p.name));
}

export function availablePlanNames(state,builtIns=["Trial","Monthly","Yearly","Lifetime"]){return [...new Set([...builtIns.filter(n=>!(state.deletedBuiltInPlans||[]).includes(n)),...(state.customPlans||[]).map(p=>p.name).filter(n=>!(state.deletedBuiltInPlans||[]).includes(n))])];}
