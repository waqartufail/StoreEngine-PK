// Fixed-host, read-only recovery APIs. OAuth token exchange is the only authentication write.
const fail=m=>{throw Error(m);},id=(v,re)=>typeof v==="string"&&re.test(v),minor=v=>Number.isSafeInteger(v)&&v>=0;
export const recoveryReadAdapters=["safepay","stripe","paypal","razorpay"];
const currencies=new Set(["PKR","USD","GBP","EUR","AUD","CAD","INR","AED","SAR","SGD","NZD","HKD","MYR","THB","PHP","CHF","SEK","NOK","DKK","PLN","CZK","MXN","BRL"]);
export function twoDecimalCurrency(c){return currencies.has(c);}
const money=(m,c)=>{if(m?.currency_code!==c||typeof m.value!=="string"||!/^\d{1,12}(?:\.\d{1,2})?$/.test(m.value))fail("PayPal currency or amount invalid");const [a,b=""]=m.value.split(".");const n=Number(BigInt(a)*100n+BigInt(b.padEnd(2,"0")));if(!minor(n))fail("Amount overflow");return n;};
async function request(url,options,fetcher){const res=await fetcher(url,{...options,redirect:"manual",signal:AbortSignal.timeout(12000)});if(!res.ok)fail("Provider read unavailable");return res.json();}
function basic(c){if(!id(c.apiKey,/^[\x21-\x7e]{1,2048}$/)||!id(c.secretKey,/^[\x21-\x7e]{1,2048}$/))fail("Credential identity incomplete");return "Basic "+btoa(c.apiKey+":"+c.secretKey);}
export async function paypalReader(c,environment,fetcher=fetch){
 if(!["live","sandbox"].includes(environment))fail("PayPal environment invalid");
 const base=environment==="live"?"https://api-m.paypal.com":"https://api-m.sandbox.paypal.com",auth=await request(base+"/v1/oauth2/token",{method:"POST",headers:{Authorization:basic(c),"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials"},fetcher);
 if(typeof auth.access_token!=="string"||!auth.access_token||auth.token_type?.toLowerCase()!=="bearer")fail("PayPal authorization invalid");
 return path=>request(base+path,{method:"GET",headers:{Authorization:"Bearer "+auth.access_token,Accept:"application/json"}},fetcher);
}
function expectedRefunds(o,p,re){const map=new Map();for(const r of o.refunds||[]){const k=r.providerRefundId||r.id,n=Math.round(r.amount*100);if(!id(k,re)||map.has(k)||r.providerVerified!==true||!minor(n)||!n||Math.abs(r.amount-n/100)>1e-8)fail("Original individual refund identity required");map.set(k,n);}const total=[...map.values()].reduce((a,b)=>a+b,0);if(!minor(total)||total>p.amount)fail("Refund sum invalid");return {map,total};}
export async function paypalRecovery(p,o,provider,c,fetcher=fetch){
 const re=/^[A-Z0-9]{8,40}$/;if(!twoDecimalCurrency(p.currency)||!id(p.transactionId,re)||!id(p.captureId,re)||!id(provider.merchantAccountId,re))fail("PayPal order/capture/merchant identity incomplete");
 const get=await paypalReader(c,p.environment,fetcher),order=await get("/v2/checkout/orders/"+p.transactionId),units=order.purchase_units;
 if(order.id!==p.transactionId||order.status!=="COMPLETED"||order.intent!=="CAPTURE"||!Array.isArray(units)||units.length!==1)fail("PayPal order evidence differs");
 const u=units[0],captures=u.payments?.captures,refunds=u.payments?.refunds??[],expected=expectedRefunds(o,p,re);
 if(u.custom_id!==p.id||u.payee?.merchant_id!==provider.merchantAccountId||money(u.amount,p.currency)!==p.amount||!Array.isArray(captures)||captures.length!==1||!Array.isArray(refunds)||refunds.length!==expected.map.size)fail("PayPal purchase unit evidence differs");
 const cap=await get("/v2/payments/captures/"+p.captureId),status=expected.total===p.amount?"REFUNDED":expected.total?"PARTIALLY_REFUNDED":"COMPLETED";
 if(captures[0].id!==p.captureId||captures[0].status!==status||money(captures[0].amount,p.currency)!==p.amount||cap.id!==p.captureId||cap.status!==status||money(cap.amount,p.currency)!==p.amount||cap.final_capture!==true)fail("PayPal capture differs");
 const seen=new Set();for(const refund of refunds){if(!id(refund.id,re)||seen.has(refund.id)||!expected.map.has(refund.id)||refund.status!=="COMPLETED"||money(refund.amount,p.currency)!==expected.map.get(refund.id))fail("PayPal refund list mismatch");seen.add(refund.id);}
 // Order's linked refund collection is authoritative for identity; read every
 // individual refund as well, with an explicit per-check subrequest budget.
 if(refunds.length>12)fail("PayPal refund count exceeds read budget");
 for(const refund of refunds){const d=await get("/v2/payments/refunds/"+refund.id);if(d.id!==refund.id||d.status!=="COMPLETED"||money(d.amount,p.currency)!==expected.map.get(d.id)||!d.links?.some(l=>l.rel==="up"&&l.href===(p.environment==="live"?"https://api-m.paypal.com":"https://api-m.sandbox.paypal.com")+"/v2/payments/captures/"+p.captureId))fail("PayPal refund capture link mismatch");}
 return p.amount-expected.total;
}
function razorReader(c,environment,fetcher){if(!id(c.apiKey,environment==="live"?/^rzp_live_[A-Za-z0-9]+$/:/^rzp_test_[A-Za-z0-9]+$/))fail("Razorpay key environment mismatch");return path=>request("https://api.razorpay.com/v1"+path,{method:"GET",headers:{Authorization:basic(c),Accept:"application/json"}},fetcher);}
export async function razorpayRecovery(p,o,c,fetcher=fetch){
 if(!twoDecimalCurrency(p.currency)||!id(p.transactionId,/^order_[A-Za-z0-9]+$/)||!id(p.captureId,/^pay_[A-Za-z0-9]+$/))fail("Razorpay identity invalid");
 const get=razorReader(c,p.environment,fetcher),order=await get("/orders/"+p.transactionId),pay=await get("/payments/"+p.captureId),expected=expectedRefunds(o,p,/^rfnd_[A-Za-z0-9]+$/);
 if(order.entity!=="order"||order.id!==p.transactionId||order.receipt!==p.id||order.status!=="paid"||order.currency!==p.currency||order.amount!==p.amount||order.amount_paid!==p.amount||order.amount_due!==0||pay.entity!=="payment"||pay.id!==p.captureId||pay.order_id!==p.transactionId||pay.currency!==p.currency||pay.amount!==p.amount||pay.captured!==true||pay.status!==(expected.total===p.amount?"refunded":"captured")||pay.amount_refunded!==expected.total)fail("Razorpay capture evidence mismatch");
 const seen=new Set();for(let skip=0;skip<500;skip+=100){const res=await get("/payments/"+p.captureId+"/refunds?count=100&skip="+skip);if(res.entity!=="collection"||!Array.isArray(res.items)||res.count!==res.items.length||res.items.length>100)fail("Incomplete Razorpay refund page");for(const z of res.items){if(z.entity!=="refund"||seen.has(z.id)||z.payment_id!==p.captureId||z.currency!==p.currency||z.status!=="processed"||!expected.map.has(z.id)||z.amount!==expected.map.get(z.id))fail("Razorpay refund mismatch");seen.add(z.id);}if(res.items.length<100){if(seen.size!==expected.map.size)fail("Razorpay refund missing");return p.amount-expected.total;}}fail("Razorpay pagination budget exceeded");
}
export async function razorpayDiscovery(p,c,t,target,state,fetcher=fetch){
 const get=razorReader(c,p.environment,fetcher),skip=state?.skip??0,seen=new Set(state?.seen||[]);if(!Number.isSafeInteger(skip)||skip<0||skip>10000)fail("Invalid gateway page");
 const res=await get("/payments?from="+t.after+"&to="+t.before+"&count=100&skip="+skip);
 if(res.entity!=="collection"||!Array.isArray(res.items)||res.items.length!==res.count||res.count>100)fail("Incomplete payment page");
 for(const z of res.items){if(!id(z.id,/^pay_[A-Za-z0-9]+$/)||seen.has(z.id))fail("Duplicate provider payment");seen.add(z.id);if(z.captured||["captured","refunded"].includes(z.status)){const matches=(target.sandboxPayments||[]).filter(s=>s.providerId===p.id&&s.environment===p.environment&&s.captureId===z.id);if(matches.length!==1||matches[0].status!=="paid"||matches[0].transactionId!==z.order_id||matches[0].amount!==z.amount||matches[0].currency!==z.currency)fail("Provider payment absent or different in recovery");}}
 if(res.count===100)return {status:"Continue",continuation:{skip:skip+100,seen:[...seen]}};
 return {status:"Match",reason:"Razorpay account payment listing traversed"};
}
