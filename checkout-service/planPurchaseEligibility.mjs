// Shared server-side purchase guard. A paid term must expire before the same
// package can be purchased again. Existing captures are still reconciled.
export function samePlanActive(shop,name,now=Date.now()){
 if(!shop||shop.plan!==name||name==="Trial"||shop.tierTrialActive===true)return false;
 const expiry=Date.parse(shop.expiresAt||"");
 return !Number.isFinite(expiry)||expiry>now;
}
export function assertPlanPurchaseAllowed(shop,name,now=Date.now()){
 if(samePlanActive(shop,name,now))throw Object.assign(Error("Your current plan is already active. You can purchase this plan again after its expiry."),{status:409});
}
