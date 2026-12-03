const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const validCode=(v,n)=>typeof v==="string"&&new RegExp("^[A-Z]{"+n+"}$").test(v);
const str=(v,max)=>{if(typeof v!=="string"||!v.trim()||v.length>max)fail("Invalid catalog field.");return v.trim();};
const seed=[
["PK","Pakistan","PKR",["Easypaisa","JazzCash","Safepay","PayFast","Raast"]],
["IN","India","INR",["Razorpay","Paytm","PhonePe","Cashfree"]],
["AE","United Arab Emirates","AED",["PayTabs","Stripe","Tap Payments"]],
["SA","Saudi Arabia","SAR",["PayTabs","HyperPay","mada"]],
["GB","United Kingdom","GBP",["Stripe","PayPal","GoCardless","Worldpay"]],
["US","United States","USD",["Stripe","PayPal","Square","Authorize.Net"]],
["BD","Bangladesh","BDT",["bKash","Nagad","SSLCOMMERZ"]],
["MY","Malaysia","MYR",["Touch 'n Go","FPX","Stripe"]],
["CN","China","CNY",["Alipay","WeChat Pay"]],
["ID","Indonesia","IDR",["GoPay","OVO","DANA","Xendit"]],
["BR","Brazil","BRL",["Pix","Mercado Pago"]]];
const wallet=new Set(["Easypaisa","JazzCash","Raast","Paytm","PhonePe","bKash","Nagad","Touch 'n Go","FPX","Alipay","WeChat Pay","GoPay","OVO","DANA","Pix","mada"]);
const defaults=()=>({countries:seed.map(([code,name,currency])=>({code,name,currency,enabled:code==="PK"})),providers:seed.flatMap(([country,,currency,names])=>names.map(name=>({id:country+"-"+name.toLowerCase().replace(/[^a-z0-9]+/g,"-"),name,countries:[country],currencies:[currency],enabled:true,type:wallet.has(name)?"wallet":"gateway",fields:wallet.has(name)?[{key:"accountLabel",label:"Account title",type:"text"},{key:"accountNumber",label:"Wallet / account number",type:"text"}]:[{key:"merchantLabel",label:"Merchant account label",type:"text"},{key:"credentialReference",label:"Credential setup reference (not a secret)",type:"text"}]})))});
export function paymentCatalog(state,shop,method,b){
 const catalog=state.paymentCatalog||defaults(),target=shop||state;
 const localCountries=target.paymentLocalCountries||[];
 const countries=[...catalog.countries.filter(c=>!localCountries.some(l=>l.code===c.code)),...localCountries];
 const enabled=target.paymentEnabledCountries||["PK"];
 if(method==="GET")return {countries:countries.map(({enabled:ignored,...c})=>({...c,enabled:enabled.includes(c.code)})),providers:catalog.providers.filter(p=>!shop||p.enabled),businessCountry:target.paymentCountry||"PK",settlementCurrency:"PKR",liveAdapters:false};
 if(b.action==="countrySelection"){
  if(!countries.some(c=>c.code===b.code&&enabled.includes(c.code)))fail("Enable this country in your own account first.",409);
  target.paymentCountry=b.code;return paymentCatalog(state,shop,"GET",{});
 }
 if(b.action==="countryToggle"){
  if(!countries.some(c=>c.code===b.code)||typeof b.enabled!=="boolean")fail("Choose a registered country.");
  if(!b.enabled&&b.code===(target.paymentCountry||"PK"))fail("Choose another default business country before disabling this one.",409);
  target.paymentEnabledCountries=b.enabled?[...new Set([...enabled,b.code])]:enabled.filter(c=>c!==b.code);
  return paymentCatalog(state,shop,"GET",{});
 }
 if(b.action==="country"){
  if(!validCode(b.code,2)||!validCode(b.currency,3)||typeof b.enabled!=="boolean")fail("Use two-letter country and three-letter currency codes.");
  if(catalog.countries.some(c=>c.code===b.code))fail("This country already exists. Enable it in your own account.",409);
  if(!localCountries.some(c=>c.code===b.code)&&countries.length>=250)fail("Country limit reached.",409);
  if(!b.enabled&&b.code===(target.paymentCountry||"PK"))fail("Choose another default business country before disabling this one.",409);
  target.paymentLocalCountries=[...localCountries.filter(c=>c.code!==b.code),{code:b.code,name:str(b.name,100),currency:b.currency}];
  target.paymentEnabledCountries=b.enabled?[...new Set([...enabled,b.code])]:enabled.filter(c=>c!==b.code);
  return paymentCatalog(state,shop,"GET",{});
 }
 if(shop)fail("Executive access required.",403);
 if(b.action==="catalogCountry"){
  if(!validCode(b.code,2)||!validCode(b.currency,3))fail("Use two-letter country and three-letter currency codes.");
  if(!catalog.countries.some(c=>c.code===b.code)&&catalog.countries.length>=250)fail("Country limit reached.",409);
  catalog.countries=[...catalog.countries.filter(c=>c.code!==b.code),{code:b.code,name:str(b.name,100),currency:b.currency}];
 }else if(b.action==="provider"){
  if(typeof b.enabled!=="boolean"||!["wallet","gateway","bank","custom"].includes(b.type)||!Array.isArray(b.countries)||!b.countries.length||!Array.isArray(b.currencies)||!b.currencies.length||!Array.isArray(b.fields)||b.fields.length>20)fail("Invalid provider schema.");
  if(b.countries.some(c=>!catalog.countries.some(r=>r.code===c))||b.currencies.some(c=>!validCode(c,3)))fail("Unknown country or invalid currency.");
  const id=b.id||crypto.randomUUID();if(b.id&&!catalog.providers.some(p=>p.id===id))fail("Provider unavailable.",404);
  if(!b.id&&catalog.providers.length>=500)fail("Provider limit reached.",409);
  const fields=b.fields.map(f=>{if(!/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(f.key)||!["text","secret"].includes(f.type)||["constructor","prototype","__proto__"].includes(f.key))fail("Invalid field schema.");return {key:f.key,label:str(f.label,80),type:f.type};});
  if(new Set(fields.map(f=>f.key)).size!==fields.length)fail("Field keys must be unique.");
  catalog.providers=[...catalog.providers.filter(p=>p.id!==id),{id,name:str(b.name,80),type:b.type,countries:[...new Set(b.countries)],currencies:[...new Set(b.currencies)],enabled:b.enabled,fields}];
 }else fail("Unknown catalog action.");
 state.paymentCatalog=catalog;return paymentCatalog(state,null,"GET",{});
}
