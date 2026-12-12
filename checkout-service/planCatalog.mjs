// Keep plan identifiers stable because subscriptions and feature permissions reference them.
export function editPlanCatalog(state,method,b,builtInPlans){
 const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
 const rows=state.customPlans??=[];
 const name=typeof b.name==="string"?b.name.trim():"";
 if(method==="GET")return rows;
 if(!name||name.length>60)fail("Choose a plan name up to 60 characters.");
 const builtin=builtInPlans.find(p=>p.toLowerCase()===name.toLowerCase());
 const existing=rows.find(p=>p.name.toLowerCase()===name.toLowerCase());
 if(method==="DELETE"){
  if(builtin)fail("Built-in plans cannot be deleted.",409);
  if(!existing)fail("Plan unavailable.",404);
  if(b.confirm!==true)fail("Confirm plan deletion.");
  if(state.stores.some(s=>s.plan===existing.name||s.requestedPlan===existing.name))fail("Reassign stores and resolve pending plan requests before deleting.",409);
  state.customPlans=rows.filter(p=>p!==existing);
  state.planFees=(state.planFees||[]).filter(p=>p.name!==existing.name);
  state.planDescriptions=(state.planDescriptions||[]).filter(p=>p.name!==existing.name);
  return state.customPlans;
 }
 if(method!=="PUT")fail("Unsupported operation.",405);
 if(b.action==="Add"&&(builtin||existing))fail("Plan name already exists.",409);
 if(b.action==="Edit"&&!builtin&&!existing)fail("Plan unavailable.",404);
 const canonical=builtin||existing?.name||name;
 const days=b.days;
 if(!builtin&&(!Number.isInteger(days)||days<1||days>3650))fail("Choose a duration from 1 to 3650 days.");
 if(b.description!==undefined&&(typeof b.description!=="string"||b.description.length>2000))fail("Description must be up to 2000 characters.");
 if(b.fee!==undefined&&(!Number.isFinite(b.fee)||b.fee<0||b.fee>10000000||Number(b.fee.toFixed(2))!==b.fee||(canonical==="Trial"&&b.fee!==0)))fail("Enter a valid PKR fee.");
 if(!builtin){if(existing)existing.days=days;else rows.push({name:canonical,days});}
 if(b.description!==undefined){state.planDescriptions=[...(state.planDescriptions||[]).filter(p=>p.name!==canonical),{name:canonical,description:b.description.trim()}];}
 if(b.fee!==undefined&&canonical!=="Trial")state.planFees=[...(state.planFees||[]).filter(p=>p.name!==canonical),{name:canonical,fee:b.fee}];
 return rows;
}
