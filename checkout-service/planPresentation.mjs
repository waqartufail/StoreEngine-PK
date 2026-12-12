export const suggestedTiers=[{name:"Launch",tagline:"Start your online business",description:"Build your brand and launch your first online store."},{name:"Momentum",tagline:"Build momentum",description:"Organize your operations and grow customer relationships."},{name:"Scale",tagline:"Expand your business",description:"Explore advanced tools for expanding commerce operations."},{name:"Apex",tagline:"Reach your next milestone",description:"Explore a package for established and ambitious businesses."}];
export function validPlanFee(v){return Number.isFinite(v)&&v>=0&&v<=10000000&&Number(v.toFixed(2))===v;}
export function pricePresentation(row){const regularFee=row?.fee??null,p=row?.promotion;const active=p?.enabled===true&&validPlanFee(regularFee)&&validPlanFee(p.fee)&&p.fee>0&&p.fee<regularFee;return {fee:active?p.fee:regularFee,regularFee,promotionEnabled:active,promotionFee:p?.fee??null,promotionLabel:active?p.label||"Special offer":""};}
export function assertPlanPriceEditable(state,name,next){if(pricePresentation(state.planFees?.find(p=>p.name===name)).fee===pricePresentation(next).fee)return;if((state.stores||[]).some(s=>s.requestedPlan===name||s.subscriptionPayments?.some(p=>p.plan===name&&["creating","pending","review"].includes(p.status))))throw Object.assign(Error("Resolve pending payments for this plan before changing its effective price."),{status:409});}
export const tierNames=suggestedTiers.map(t=>t.name);
export const isTier=name=>tierNames.includes(name);
export const freeDays=(state,name)=>name==="Apex"||!isTier(name)?0:state.customPlans?.find(p=>p.name===name)?.freeDays??3;
export const tierDuration=(state,name)=>state.customPlans?.find(p=>p.name===name)?.days??30;
export function tierPurchaseAllowed(shop,name){return !shop.tierOnboarding||isTier(name);}
export function markTierPaid(shop){shop.planSelectionRequired=false;shop.tierTrialActive=false;shop.tierTrialUsed=true;}
export function startTierTrial(state,shop,name,now=Date.now()){
 const fail=(message)=>{throw Object.assign(Error(message),{status:409});};
 if(shop.status!=="Active"||shop.tierOnboarding!==true||shop.planSelectionRequired!==true||shop.tierTrialUsed||shop.plan||!isTier(name)||name==="Apex"||(state.deletedBuiltInPlans||[]).includes(name))fail("Free trial is unavailable for this account.");
 const days=freeDays(state,name);if(!Number.isInteger(days)||days<=0)fail("Free trial is not enabled for this plan.");
 if(shop.requestedPlan||shop.requestedPayment||shop.subscriptionPayments?.some(p=>["creating","pending","review"].includes(p.status))||shop.subscriptionRenewal?.contract&&!["Cancelled","Ended"].includes(shop.subscriptionRenewal.contract.status))fail("Resolve existing subscription payments first.");
 shop.plan=name;shop.expiresAt=new Date(now+days*86400000).toISOString();shop.planSelectionRequired=false;shop.tierTrialActive=true;shop.tierTrialUsed=true;shop.tierTrialStartedAt=new Date(now).toISOString();return {plan:shop.plan,expiresAt:shop.expiresAt};
}
