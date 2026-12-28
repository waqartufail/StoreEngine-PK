import {validateMarketCommerce} from "./marketCommerce.mjs";
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const money=n=>typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=10000000&&Math.round(n*100)/100===n;
export function markets(shop){return shop.marketRules||[];}
export function saveMarket(shop,b){
 if(!/^[A-Z]{2}$/.test(b.country)||typeof b.name!=="string"||!b.name.trim()||b.name.length>100||typeof b.enabled!=="boolean"||typeof b.pickup!=="boolean"||typeof b.shippingEnabled!=="boolean"||typeof b.freeShipping!=="boolean"||!money(b.base)||!money(b.extraKg)||!money(b.freeMinimum)||!Number.isFinite(b.includedKg)||b.includedKg<=0||b.includedKg>1000||!Number.isFinite(b.taxRate)||b.taxRate<0||b.taxRate>100||Math.round(b.taxRate*100)/100!==b.taxRate||typeof b.taxShipping!=="boolean"||typeof b.pickupAddress!=="string"||b.pickupAddress.length>500||(b.pickup&&!b.pickupAddress.trim()))fail("Check country shipping and tax settings.");
 if(!markets(shop).some(r=>r.country===b.country)&&markets(shop).length>=250)fail("Market limit reached.");
 const maxKg=b.maxKg??0, tiers=b.weightTiers??[], displayCurrency=b.displayCurrency||"PKR", exchangeRate=b.exchangeRate??1;
 if(!Number.isFinite(maxKg)||maxKg<0||maxKg>1000||!Array.isArray(tiers)||tiers.length>20||!tiers.every((x,i)=>Number.isFinite(x.upToKg)&&x.upToKg>0&&x.upToKg<=1000&&(!i||x.upToKg>tiers[i-1].upToKg)&&money(x.fee))||!["PKR","USD","GBP","EUR","AED","SAR","INR","CAD","AUD","JPY"].includes(displayCurrency)||typeof exchangeRate!=="number"||!Number.isFinite(exchangeRate)||exchangeRate<=0||exchangeRate>100000)fail("Check weight tiers and currency estimate.");
 const old=markets(shop).find(x=>x.country===b.country),rateMode=b.rateMode==="automatic"&&displayCurrency!=="PKR"?"automatic":"manual",previous=rateMode==="automatic"&&old?.rateMode==="automatic"&&old.displayCurrency===displayCurrency?old:null;
 const customsMode=b.customsMode??"none",customsRate=b.customsRate??0;
 if(!["none","recipient","estimate"].includes(customsMode)||typeof customsRate!=="number"||!Number.isFinite(customsRate)||customsRate<0||customsRate>100||Math.round(customsRate*100)/100!==customsRate)fail("Check customs estimate settings.");
 // Existing rules from before revision tracking start at zero. A new
 // country is distinct from a legacy rule, even on the first edit.
 const revision=old?(old.ruleRevision??0):-1;
 if((b.ruleRevision??-1)!==revision)
   fail("Country rules changed. Reload country rules before saving again.",409);
 const commerce=validateMarketCommerce(shop,b.commerce??old?.commerce);const row={ruleRevision:Math.max(1,revision+1),commerce,customsMode:b.country===(shop.businessCountry||"PK")?"none":customsMode,customsRate:customsMode==="estimate"?customsRate:0,rateMode,...(previous?{rateDate:previous.rateDate,rateCheckedAt:previous.rateCheckedAt}:{}),maxKg,weightTiers:tiers.map(({upToKg,fee})=>({upToKg,fee})),displayCurrency,exchangeRate:displayCurrency==="PKR"?1:rateMode==="automatic"?(previous?.exchangeRate||1):exchangeRate,country:b.country,name:b.name.trim(),enabled:b.enabled,shippingEnabled:b.shippingEnabled,base:b.base,extraKg:b.extraKg,includedKg:b.includedKg,freeShipping:b.freeShipping,freeMinimum:b.freeMinimum,pickup:b.pickup,pickupAddress:b.pickupAddress.trim(),taxRate:b.taxRate,taxShipping:b.taxShipping};
 shop.marketRules=[...markets(shop).filter(r=>r.country!==row.country),row];shop.version++;return markets(shop);
}
export function marketTotals(rules,country,fulfillment,physical,grams,net,legacyShipping){
 if(!Array.isArray(rules)||!rules.length){if(country!=="PK"||fulfillment!=="delivery")fail("Delivery market unavailable.",409);return {shipping:legacyShipping,tax:0};}
 const r=rules.find(x=>x.country===country&&x.enabled);
 if(!r)fail("Delivery country unavailable.",409);
 let shipping=0;
 if(physical){
  if(fulfillment==="pickup"){if(!r.pickup)fail("Pickup unavailable.",409);}
  else if(fulfillment==="delivery"){if(!r.shippingEnabled||!marketWeightAllowed(r,grams))fail("Shipping unavailable for this weight.",409);shipping=marketShipping(r,grams,net);}
  else fail("Invalid fulfillment method.");
 }
 return {shipping,tax:Math.round((net+(r.taxShipping?shipping:0))*r.taxRate/100)};
}

export function marketWeightAllowed(rule,grams){
 return !(rule.maxKg>0&&grams>Math.round(rule.maxKg*1000))&&(!(rule.weightTiers||[]).length||rule.weightTiers.some(t=>grams<=Math.round(t.upToKg*1000)));
}
export function marketShipping(rule,grams,net){
 if(rule.freeShipping&&net>=Math.round(rule.freeMinimum*100))return 0;
 const tier=(rule.weightTiers||[]).find(t=>grams<=Math.round(t.upToKg*1000));
 if(tier)return Math.round(tier.fee*100);
 return Math.round(rule.base*100)+Math.max(0,Math.ceil((grams-Math.round(rule.includedKg*1000))/1000))*Math.round(rule.extraKg*100);
}
export function convertedEstimate(rule,pkr){
 if(rule?.rateMode==="automatic"){const timestamp=Date.parse(rule.rateDate);if(!Number.isFinite(timestamp)||timestamp>Date.now()||Date.now()-timestamp>7*86400000)return null;}
 if(!rule||rule.displayCurrency==="PKR"||!rule.displayCurrency||!Number.isFinite(rule.exchangeRate)||rule.exchangeRate<=0||!Number.isFinite(pkr)||pkr<0)return null;
 try{return new Intl.NumberFormat("en",{style:"currency",currency:rule.displayCurrency}).format(pkr*rule.exchangeRate);}catch{return null;}
}

// Non-binding merchant estimate: never added to checkout or sent to a payment gateway.
export function customsEstimate(rule,{origin="PK",fulfillment="delivery",physicalSubtotal=0,shipping=0}={}){
 if(!rule?.enabled||!rule.shippingEnabled||rule.country===origin||fulfillment!=="delivery"||!Number.isSafeInteger(physicalSubtotal)||physicalSubtotal<=0||!Number.isSafeInteger(shipping)||shipping<0||!["recipient","estimate"].includes(rule.customsMode))return null;
 if(rule.customsMode==="recipient")return {mode:"recipient",cents:null};
 if(typeof rule.customsRate!=="number"||!Number.isFinite(rule.customsRate)||rule.customsRate<0||rule.customsRate>100)return null;
 const cents=Math.round((physicalSubtotal+shipping)*rule.customsRate/100);return Number.isSafeInteger(cents)?{mode:"estimate",cents}:null;
}
