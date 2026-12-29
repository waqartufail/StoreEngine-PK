// Single pricing and assortment contract for storefront, coupon and checkout.
const fail=m=>{throw Object.assign(Error(m),{status:409});};
const cents=n=>Math.round(Number(n)*100);
export function marketCommerce(rule){return rule?.commerce||{excludedProducts:[],prices:{},promotionPercent:0,promotionStart:"",promotionEnd:"",warehouseIds:[],paymentNames:[],restrictPayments:false,language:"",showSelector:true};}
export function validateMarketCommerce(shop,raw){
 const c=raw||{},excludedProducts=c.excludedProducts||[],prices=c.prices||{},warehouseIds=c.warehouseIds||[],paymentNames=c.paymentNames||[];
 const productIds=new Set((shop.products||[]).map(p=>p.id)),warehouses=new Set(["main",...(shop.warehouses||[]).map(w=>w.id)]),payments=new Set((shop.config?.payments||[]).map(p=>p.name));
 if(!Array.isArray(excludedProducts)||excludedProducts.length>10000||new Set(excludedProducts).size!==excludedProducts.length||excludedProducts.some(id=>!productIds.has(id)))fail("Choose valid market catalog products.");
 if(!prices||typeof prices!=="object"||Array.isArray(prices)||Object.keys(prices).length>10000||Object.entries(prices).some(([id,v])=>!productIds.has(Number(id))||String(Number(id))!==id||typeof v!=="number"||!Number.isFinite(v)||v<0||v>10000000||Math.round(v*100)/100!==v))fail("Check market-specific PKR prices.");
 if(!Array.isArray(warehouseIds)||new Set(warehouseIds).size!==warehouseIds.length||warehouseIds.some(id=>!warehouses.has(id)))fail("Choose valid market warehouses.");
 if(!Array.isArray(paymentNames)||new Set(paymentNames).size!==paymentNames.length||paymentNames.some(n=>!payments.has(n))||c.restrictPayments!==undefined&&typeof c.restrictPayments!=="boolean")fail("Choose valid market payment methods.");
 const percent=c.promotionPercent??0,start=c.promotionStart||"",end=c.promotionEnd||"";
 if(!Number.isFinite(percent)||percent<0||percent>100||Math.round(percent*100)/100!==percent||percent&&(!Number.isFinite(Date.parse(start))||!Number.isFinite(Date.parse(end))||Date.parse(start)>=Date.parse(end)))fail("Set valid promotion dates and percentage.");
 const language=c.language||"";if(typeof language!=="string"||language&&!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/.test(language))fail("Invalid market language.");
 return {excludedProducts,prices,warehouseIds,paymentNames,restrictPayments:c.restrictPayments===true,promotionPercent:percent,promotionStart:percent?new Date(start).toISOString():"",promotionEnd:percent?new Date(end).toISOString():"",language,showSelector:c.showSelector!==false};
}
export function marketProductAllowed(rule,id){return !marketCommerce(rule).excludedProducts.includes(id);}
export function marketPrice(rule,p,now=Date.now()){
 const c=marketCommerce(rule),base=Object.hasOwn(c.prices,String(p.id))?c.prices[p.id]:p.salePrice;
 const active=c.promotionPercent>0&&now>=Date.parse(c.promotionStart)&&now<Date.parse(c.promotionEnd);
 return Math.round(cents(base)*(active?1-c.promotionPercent/100:1))/100;
}
export function marketPaymentAllowed(rule,name,kind){const c=marketCommerce(rule);return kind==="gateway"||!c.restrictPayments||c.paymentNames.includes(name);}
export function marketOrderReport(shop){
 const out=new Map();for(const o of shop.orders||[]){const country=o.country||"PK";if(!out.has(country))out.set(country,{country,orders:0,cancelled:0,paid:0,gross:0,tax:0,shipping:0});const r=out.get(country);r.orders++;if(o.status==="Cancelled"){r.cancelled++;continue;}if(o.paymentVerified)r.paid++;r.gross+=cents(o.total||0);r.tax+=cents(o.tax||0);r.shipping+=cents(o.shipping||0);}
 return [...out.values()].map(r=>({...r,gross:r.gross/100,tax:r.tax/100,shipping:r.shipping/100})).sort((a,b)=>a.country.localeCompare(b.country));
}
export function marketStock(rule,p,v,available){
 const allowed=marketCommerce(rule).warehouseIds;if(!allowed.length||p.productType==="digital")return available;
 const row=v||p,map=row.warehouseStock||{main:row.stock};return Math.max(0,Math.min(available,allowed.reduce((n,id)=>n+(map[id]||0),0)));
}

// Use only the merchant's existing verified storefront origin. This helper creates
// destination-specific links; it does not claim ownership of a second hostname.
export function marketStoreLink(storeUrl,country){if(!/^[A-Z]{2}$/.test(country))return "";try{const u=new URL(storeUrl);if(u.protocol!=="https:"||u.username||u.password)return "";u.searchParams.set("market",country);return u.href;}catch{return "";}}
