const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const money=n=>typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=10000000&&Math.round(n*100)/100===n;
export function markets(shop){return shop.marketRules||[];}
export function saveMarket(shop,b){
 if(!/^[A-Z]{2}$/.test(b.country)||typeof b.name!=="string"||!b.name.trim()||b.name.length>100||typeof b.enabled!=="boolean"||typeof b.pickup!=="boolean"||typeof b.shippingEnabled!=="boolean"||typeof b.freeShipping!=="boolean"||!money(b.base)||!money(b.extraKg)||!money(b.freeMinimum)||!Number.isFinite(b.includedKg)||b.includedKg<=0||b.includedKg>1000||!Number.isFinite(b.taxRate)||b.taxRate<0||b.taxRate>100||Math.round(b.taxRate*100)/100!==b.taxRate||typeof b.taxShipping!=="boolean"||typeof b.pickupAddress!=="string"||b.pickupAddress.length>500||(b.pickup&&!b.pickupAddress.trim()))fail("Check country shipping and tax settings.");
 if(!markets(shop).some(r=>r.country===b.country)&&markets(shop).length>=250)fail("Market limit reached.");
 const row={country:b.country,name:b.name.trim(),enabled:b.enabled,shippingEnabled:b.shippingEnabled,base:b.base,extraKg:b.extraKg,includedKg:b.includedKg,freeShipping:b.freeShipping,freeMinimum:b.freeMinimum,pickup:b.pickup,pickupAddress:b.pickupAddress.trim(),taxRate:b.taxRate,taxShipping:b.taxShipping};
 shop.marketRules=[...markets(shop).filter(r=>r.country!==row.country),row];shop.version++;return markets(shop);
}
export function marketTotals(rules,country,fulfillment,physical,grams,net,legacyShipping){
 if(!Array.isArray(rules)||!rules.length){if(country!=="PK"||fulfillment!=="delivery")fail("Delivery market unavailable.",409);return {shipping:legacyShipping,tax:0};}
 const r=rules.find(x=>x.country===country&&x.enabled);
 if(!r)fail("Delivery country unavailable.",409);
 let shipping=0;
 if(physical){
  if(fulfillment==="pickup"){if(!r.pickup)fail("Pickup unavailable.",409);}
  else if(fulfillment==="delivery"){if(!r.shippingEnabled)fail("Shipping unavailable.",409);shipping=r.freeShipping&&net>=Math.round(r.freeMinimum*100)?0:Math.round(r.base*100)+Math.max(0,Math.ceil((grams-Math.round(r.includedKg*1000))/1000))*Math.round(r.extraKg*100);}
  else fail("Invalid fulfillment method.");
 }
 return {shipping,tax:Math.round((net+(r.taxShipping?shipping:0))*r.taxRate/100)};
}
