// Store a renewal preference, not a payment authorization. The one-time
// checkout does not establish a recurring mandate or authorize future debits.
export function renewalView(shop){const r=shop?.subscriptionRenewal;return {requested:r?.requested===true,updatedAt:r?.updatedAt||null,status:r?.requested===true?"Mandate required":"Off",automaticChargeAvailable:false};}
export function setRenewalPreference(shop,requested,now=new Date()){if(typeof requested!=="boolean")throw Object.assign(Error("Choose a valid renewal preference."),{status:400});shop.subscriptionRenewal={requested,updatedAt:now.toISOString()};return renewalView(shop);}
