// Fixed-host, read-only recovery APIs. OAuth token exchange is the only authentication write.
const fail=m=>{throw Error(m);},id=(v,re)=>typeof v==="string"&&re.test(v),minor=v=>Number.isSafeInteger(v)&&v>=0;
export const recoveryReadAdapters=["safepay","stripe","paypal","razorpay","cashfree","paytabs","moyasar","payu"];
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

// Cashfree uses the original merchant order ID, complete payment list and
// complete refund list. A second successful payment is never silently ignored.
const decimalMinor=v=>{const s=typeof v==="number"?String(v):v;if(typeof s!=="string"||!/^\d{1,12}(?:\.\d{1,2})?$/.test(s))fail("Exact decimal amount required");const [a,b=""]=s.split(".");const n=Number(BigInt(a)*100n+BigInt(b.padEnd(2,"0")));if(!minor(n))fail("Amount overflow");return n;};
const numericId=v=>typeof v==="string"&&/^\d{1,30}$/.test(v)?v:Number.isSafeInteger(v)&&v>0?String(v):"";
export async function cashfreeRecovery(p,o,c,fetcher=fetch){
 if(!["live","sandbox"].includes(p.environment)||!twoDecimalCurrency(p.currency)||p.id!==p.transactionId||!id(p.transactionId,/^[A-Za-z0-9_-]{3,45}$/)||!numericId(p.captureId)||!id(c.apiKey,/^[\x21-\x7e]{1,2048}$/)||!id(c.secretKey,/^[\x21-\x7e]{1,2048}$/))fail("Cashfree order/capture identity incomplete");
 const base=p.environment==="live"?"https://api.cashfree.com/pg":"https://sandbox.cashfree.com/pg",get=path=>request(base+path,{method:"GET",headers:{"x-client-id":c.apiKey,"x-client-secret":c.secretKey,"x-api-version":"2025-01-01",Accept:"application/json"}},fetcher),path="/orders/"+encodeURIComponent(p.transactionId);
 const order=await get(path),payments=await get(path+"/payments"),refunds=await get(path+"/refunds"),expected=expectedRefunds(o,p,/^\d{1,30}$/);
 if(order.order_id!==p.id||order.order_status!=="PAID"||order.order_currency!==p.currency||decimalMinor(order.order_amount)!==p.amount||!Array.isArray(payments)||payments.length>1000||!Array.isArray(refunds)||refunds.length>1000)fail("Cashfree order evidence incomplete");
 const seen=new Set(),captures=[];for(const z of payments){const k=numericId(z.cf_payment_id);if(!k||seen.has(k)||z.order_id!==p.id)fail("Cashfree payment identity differs");seen.add(k);if(z.payment_status==="SUCCESS"){if(z.is_captured!==true||z.payment_currency!==p.currency||z.order_currency!==p.currency||decimalMinor(z.payment_amount)!==p.amount||decimalMinor(z.order_amount)!==p.amount)fail("Cashfree capture amount differs");captures.push(k);}else if(!["FAILED","USER_DROPPED","CANCELLED","VOID"].includes(z.payment_status))fail("Cashfree payment attempt unresolved");}
 if(captures.length!==1||captures[0]!==p.captureId)fail("Cashfree capture missing or duplicate");
 const rseen=new Set();for(const z of refunds){const k=numericId(z.cf_refund_id);if(!k||rseen.has(k)||z.order_id!==p.id||numericId(z.cf_payment_id)!==p.captureId||z.refund_currency!==p.currency||z.refund_status!=="SUCCESS"||!expected.map.has(k)||decimalMinor(z.refund_amount)!==expected.map.get(k))fail("Cashfree refund identity or status differs");rseen.add(k);}
 if(rseen.size!==expected.map.size)fail("Cashfree refund missing");return p.amount-expected.total;
}
const paytabsHosts=new Set(["secure.paytabs.sa","secure.paytabs.com","secure-egypt.paytabs.com","secure-oman.paytabs.com","secure-jordan.paytabs.com","secure-kuwait.paytabs.com","secure-iraq.paytabs.com","secure-morocco.paytabs.com","secure-doha.paytabs.com","secure-global.paytabs.com"]);
export async function paytabsRecovery(p,o,provider,c,fetcher=fetch){
 // PayTabs query-by-cart is informational, not the payment/request endpoint.
 // Only direct Sale is supported; authorisation/capture chains require original
 // capture-chain evidence. Do not derive an environment from arbitrary URLs.
 if(!twoDecimalCurrency(p.currency)||!id(p.id,/^[A-Za-z0-9_#-]{1,100}$/)||p.transactionId!==p.captureId||!id(p.captureId,p.environment==="sandbox"?/^TST[A-Za-z0-9]{8,80}$/:/^T[0-9][A-Za-z0-9]{7,80}$/)||!id(c.apiKey,/^\d{1,12}$/)||!id(c.secretKey,/^[\x21-\x7e]{1,2048}$/))fail("PayTabs direct sale/profile identity incomplete");
 const url=new URL(provider.verifyUrl);if(url.protocol!=="https:"||url.port||url.username||url.password||url.search||url.hash||!paytabsHosts.has(url.hostname)||url.pathname!=="/payment/query")fail("PayTabs region query endpoint not approved");
 const profile=Number(c.apiKey);if(!Number.isSafeInteger(profile)||profile<1)fail("Invalid profile");
 const rows=await request(url.href,{method:"POST",headers:{Authorization:c.secretKey,"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({profile_id:profile,cart_id:p.id})},fetcher),expected=expectedRefunds(o,p,p.environment==="sandbox"?/^TST[A-Za-z0-9]{8,80}$/:/^T[0-9][A-Za-z0-9]{7,80}$/);
 if(!Array.isArray(rows)||!rows.length||rows.length>1000)fail("PayTabs query incomplete");
 let sale=0;const seen=new Set(),refunds=new Set();for(const z of rows){if(!id(z.tran_ref,p.environment==="sandbox"?/^TST[A-Za-z0-9]{8,80}$/:/^T[0-9][A-Za-z0-9]{7,80}$/)||seen.has(z.tran_ref)||Number(z.profileId??z.profile_id)!==profile||z.cart_id!==p.id||z.tran_currency!==p.currency||z.cart_currency!==p.currency)fail("PayTabs transaction/profile mismatch");seen.add(z.tran_ref);const status=z.payment_result?.response_status,type=String(z.tran_type).toLowerCase();if(status!=="A"){if(!["D","C","E"].includes(status))fail("Uncertain PayTabs outcome");continue;}if(type==="sale"){if(z.tran_ref!==p.captureId||decimalMinor(z.tran_total)!==p.amount||decimalMinor(z.cart_amount)!==p.amount)fail("PayTabs sale differs");sale++;}else if(type==="refund"){if(z.previous_tran_ref!==p.captureId||!expected.map.has(z.tran_ref)||decimalMinor(z.tran_total)!==expected.map.get(z.tran_ref))fail("PayTabs refund differs");refunds.add(z.tran_ref);}else fail("PayTabs authorisation or other financial operation requires review");}
 if(sale!==1||refunds.size!==expected.map.size)fail("PayTabs transaction set incomplete");return p.amount-expected.total;
}
export async function moyasarRecovery(p,o,c,fetcher=fetch){
 // A payment fetch exposes cumulative refunded amount, not an enumerated
 // individual refund ledger. Never infer individual refund identities.
 if(!twoDecimalCurrency(p.currency)||!id(p.transactionId,/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i)||p.captureId!==p.transactionId||!id(c.secretKey,p.environment==="live"?/^sk_live_[A-Za-z0-9_]+$/:/^sk_test_[A-Za-z0-9_]+$/))fail("Moyasar payment identity incomplete");
 const d=await request("https://api.moyasar.com/v1/payments/"+p.transactionId,{method:"GET",headers:{Authorization:"Basic "+btoa(c.secretKey+":"),Accept:"application/json"}},fetcher);
 if(d.id!==p.transactionId||d.metadata?.buildzy_payment_id!==p.id||d.currency!==p.currency||d.amount!==p.amount||!["paid","captured"].includes(d.status)||!minor(d.refunded)||d.refunded!==0||listRefunds(o).length||d.status==="captured"&&d.captured!==p.amount)fail("Moyasar capture or individual refund evidence unavailable");
 return p.amount;
}
const listRefunds=o=>o.refunds||[];

/** Account-wide Moyasar discovery. Only documented read endpoints; no refund/capture execution. */
export async function moyasarDiscovery(p,c,t,target,state=null,fetcher=fetch){
 if(!["live","sandbox"].includes(p.environment)||!id(c.secretKey,p.environment==="live"?/^sk_live_[A-Za-z0-9_]+$/:/^sk_test_[A-Za-z0-9_]+$/))fail("Moyasar environment/key mismatch");
 if(!Number.isSafeInteger(t.after)||!Number.isSafeInteger(t.before)||t.after<0||t.before<=t.after||t.before-t.after>31*86400)fail("Invalid discovery window");
 const page=state?.page??1,seen=new Set(state?.seen||[]);
 if(!Number.isSafeInteger(page)||page<1||page>1000||seen.size>10000||seen.size!==(state?.seen||[]).length)fail("Moyasar continuation invalid");
 const q=new URLSearchParams({page:String(page),"created[gt]":new Date(t.after*1000).toISOString(),"created[lt]":new Date(t.before*1000).toISOString()});
 const result=await request("https://api.moyasar.com/v1/payments?"+q,{method:"GET",headers:{Authorization:"Basic "+btoa(c.secretKey+":"),Accept:"application/json"}},fetcher);
 const m=result.meta,rows=result.payments;
 if(!Array.isArray(rows)||rows.length>1000||m?.current_page!==page||!minor(m.total_count)||m.total_count>10000||!minor(m.total_pages)||m.total_pages>1000||page>Math.max(1,m.total_pages)||state&& (state.total!==m.total_count||state.pages!==m.total_pages))fail("Incomplete or changed Moyasar listing");
 const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
 const sessions=(target.sandboxPayments||[]).filter(x=>x.providerId===p.id&&x.environment===p.environment);
 for(const z of rows){
  const created=Date.parse(z.created_at);
  if(!id(z.id,uuid)||seen.has(z.id)||!Number.isFinite(created)||created<t.after*1000||created>t.before*1000||!minor(z.amount)||!minor(z.refunded)||!minor(z.captured)||z.refunded>z.amount||z.captured>z.amount||!["initiated","paid","authorized","failed","refunded","captured","voided","verified","expired"].includes(z.status))fail("Invalid or duplicate Moyasar transaction");
  seen.add(z.id);
  const local=sessions.filter(x=>x.transactionId===z.id);
  const paid=["paid","captured","refunded"].includes(z.status);
  if(paid||z.captured>0||z.refunded>0||z.metadata?.buildzy_payment_id){
   if(local.length!==1||local[0].id!==z.metadata?.buildzy_payment_id||local[0].amount!==z.amount||local[0].currency!==z.currency)fail("Moyasar payment absent or different in recovery");
   if(paid&&(local[0].status!=="paid"||local[0].captureId!==z.id||!twoDecimalCurrency(z.currency)))fail("Moyasar capture differs");
   if(!paid&&(z.captured>0||z.refunded>0||local[0].status==="paid"||["initiated","authorized"].includes(z.status)))fail("Moyasar outcome unresolved");
  }else if(local.some(x=>x.status==="paid")||z.status==="authorized")fail("Moyasar outcome unresolved");
 }
 if(seen.size>m.total_count)fail("Moyasar listing count differs");
 if(page<Math.max(1,m.total_pages)){
  if(m.next_page!==page+1||!rows.length||seen.size>=m.total_count)fail("Moyasar pagination stalled");
  return {status:"Continue",continuation:{page:page+1,seen:[...seen],total:m.total_count,pages:m.total_pages}};
 }
 if(m.next_page!==null||seen.size!==m.total_count)fail("Moyasar listing incomplete");
 for(const x of sessions.filter(x=>x.status==="paid")){
  const created=Date.parse(x.createdAt);if(!Number.isFinite(created))fail("Local payment creation time missing");
  if(created>=t.after*1000&&created<=t.before*1000&&!seen.has(x.transactionId))fail("Local paid Moyasar transaction absent from provider listing");
 }
 return {status:"Match",reason:"Moyasar account payment listing traversed; individual refund evidence checked separately"};
}

/** PayU India: v2 payment verification and complete legacy action history.
 * Only INR direct captures, with exact original merchant and refund IDs.
 * POSTs are information queries, never payment or refund initiation. */
export async function payuRecovery(p,o,c,fetcher=fetch){
 const numeric=/^\d{1,30}$/,txn=/^[A-Za-z0-9_-]{1,100}$/;
 if(!["sandbox","live"].includes(p.environment)||p.currency!=="INR"||p.id!==p.transactionId||!id(p.transactionId,txn)||!id(p.captureId,numeric)||!id(c.apiKey,/^[A-Za-z0-9_-]{1,128}$/)||!id(c.secretKey,/^[\x21-\x7e]{1,2048}$/)||c.secretKey.includes("|"))fail("PayU India merchant or transaction identity invalid");
 const base=p.environment==="live"?"https://info.payu.in":"https://test.payu.in";
 const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-512",new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,"0")).join("");
 const date=new Date().toUTCString(),body=JSON.stringify({txnId:[p.transactionId]}),sig=await sha(body+"|"+date+"|"+c.secretKey);
 const result=await request(base+"/v3/transaction",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json",date,authorization:'hmac username="'+c.apiKey+'", algorithm="sha512", headers="date", signature="'+sig+'"',"Info-Command":"verify_payment"},body},fetcher);
 if(result.status!==1||!Array.isArray(result.result)||result.result.length!==1)fail("PayU verification incomplete");
 const z=result.result[0],expected=expectedRefunds(o,p,numeric);
 if(numericId(z.mihpayId)!==p.captureId||z.txnId!==p.transactionId||z.originalCurrency!=="INR"||z.status!=="success"||z.unmappedStatus!=="captured"||decimalMinor(z.amount)!==p.amount||decimalMinor(z.originalAmount)!==p.amount||decimalMinor(z.netDebitAmount)!==p.amount||decimalMinor(z.discount)!==0||decimalMinor(z.additionalCharges)!==0||z.mcpCurrency!=null)fail("PayU capture identity or amount differs");
 const command="check_action_status",hash=await sha(c.apiKey+"|"+command+"|"+p.captureId+"|"+c.secretKey);
 const actions=await request(base+"/merchant/postservice?form=2",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json"},body:new URLSearchParams({key:c.apiKey,command,var1:p.captureId,var2:"payuid",hash}).toString()},fetcher);
 const details=actions.transaction_details,group=details?.[p.captureId];
 if(actions.status!==1||!details||typeof details!=="object"||Array.isArray(details)||Object.keys(details).length!==1||!group||typeof group!=="object"||Array.isArray(group))fail("PayU action history incomplete");
 const rows=Object.entries(group),refunds=new Set();let captures=0;
 if(!rows.length||rows.length>1000)fail("PayU action history capacity exceeded");
 for(const [key,r] of rows){
  if(!id(key,numeric)||numericId(r?.request_id)!==key||numericId(r?.mihpayid)!==p.captureId||typeof r.status!=="string"||typeof r.action!=="string")fail("PayU action identity differs");
  const status=r.status.toLowerCase(),action=r.action.toLowerCase(),amount=decimalMinor(r.amt);
  if(!["capture","refund"].includes(action)||!["success","failure"].includes(status))fail("PayU unresolved or unsupported action");
  if(status==="failure"){if(expected.map.has(key))fail("PayU expected refund failed");continue;}
  if(action==="capture"){if(amount!==p.amount)fail("PayU capture amount differs");captures++;}
  else {if(!expected.map.has(key)||expected.map.get(key)!==amount)fail("PayU refund identity or amount differs");refunds.add(key);}
 }
 if(captures!==1||refunds.size!==expected.map.size)fail("PayU capture/refund history incomplete");
 return p.amount-expected.total;
}
