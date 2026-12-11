// Shared, non-secret adapter catalog. Planned providers are not executable.
export const gatewayCatalog=Object.freeze([
 {id:"safepay",name:"Safepay",countries:["PK"],currencies:["PKR"],modes:["hosted","embedded"],status:"sandbox-test",credentialLabels:["Merchant API key","Merchant secret key","Webhook secret (optional)"],hostedOrigins:["https://sandbox.api.getsafepay.com"],hostedPaths:["/embedded/"],capabilities:["session","verification","webhook","hosted","embedded-experimental"]},
 ...["Stripe","PayPal","Adyen","JazzCash","Easypaisa","Razorpay","PayTabs","PayU","Cashfree","Telr","HyperPay","Moyasar"].map(name=>({id:name.toLowerCase(),name,countries:[],currencies:[],modes:[],status:"adapter-required",recoverySupported:["Stripe","PayPal","Razorpay","Cashfree","PayTabs","Moyasar","PayU"].includes(name),capabilities:[]})),
 {id:"custom",name:"Custom API specification",countries:[],currencies:[],modes:[],status:"review-required",capabilities:[]}
]);
export const catalogEntry=id=>gatewayCatalog.find(p=>p.id===id);
export function adapterId(provider){return provider?.adapterId??(String(provider?.name||"").toLowerCase()==="safepay"?"safepay":"custom");}
export const checkoutMode=provider=>provider?.checkoutMode==="embedded"?"embedded":"hosted";
export function trustedHostedUrl(id,value){
 const item=catalogEntry(id);if(!item)return false;
 try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&item.hostedOrigins?.includes(u.origin)&&item.hostedPaths?.includes(u.pathname);}catch{return false;}
}
export function validEmbeddedDescriptor(data,id,paymentId){
 const item=catalogEntry(id);
 return !!(item?.modes.includes("embedded")&&data?.provider===id&&data.environment==="sandbox"&&data.paymentId===paymentId&&typeof data.tracker==="string"&&/^[a-zA-Z0-9_-]{1,150}$/.test(data.tracker)&&typeof data.authToken==="string"&&data.authToken.length>0&&data.authToken.length<=8192);
}

export function gatewaySupportsMarket(id,country,currency){
 const item=catalogEntry(id);
 return !!(item?.countries.includes(country)&&item?.currencies.includes(currency));
}
