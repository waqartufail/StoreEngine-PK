import {safepayOrderReference} from "./safepayEvidence.mjs";
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const trackerOf=data=>data?.tracker&&typeof data.tracker==="object"?data.tracker:data;
const cents=n=>Math.round(n*100);
export function reserveRefund(shop,orderId,b){
 const o=shop.orders.find(x=>x.id===orderId),g=o?.gatewayPayment;
 if(!o||!o.paymentVerified||g?.environment!=="sandbox"||g.adapterId&&g.adapterId!=="safepay")fail("Verified Sandbox gateway order required.");
 const p=shop.sandboxPayments?.find(x=>x.orderId===orderId&&x.status==="paid"&&x.transactionId===g.tracker&&x.captureId===g.captureId&&x.providerId===g.providerId);
 if(!p||p.currency!=="PKR"||p.amount!==cents(o.total))fail("Original capture does not match.");
 if(typeof b.requestId!=="string"||!/^[a-f0-9-]{36}$/i.test(b.requestId)||b.confirmed!==true||typeof b.reason!=="string"||!b.reason.trim()||b.reason.length>500||typeof b.amount!=="number"||!Number.isFinite(b.amount)||!Number.isSafeInteger(cents(b.amount))||Math.abs(b.amount-cents(b.amount)/100)>1e-8||b.amount<=0)fail("Check refund amount, reason and confirmation.",400);
 o.gatewayRefundAttempts??=[];
 const existing=o.gatewayRefundAttempts.find(x=>x.id===b.requestId);if(existing){if(existing.amount!==cents(b.amount))fail("Refund request amount conflict.");return {attempt:existing,created:false};}
 if(o.gatewayRefundAttempts.some(x=>["Sending","Review"].includes(x.status)))fail("Resolve previous refund attempt before proceeding.");
 if(o.gatewayRefundAttempts.length>=100)fail("Refund attempt limit reached.");
 const prior=(o.refunds||[]).reduce((n,x)=>n+cents(x.amount),0),amount=cents(b.amount);if(!Number.isSafeInteger(prior)||prior<0||amount+prior>p.amount)fail("Refund exceeds remaining capture.");
 const provider=shop.paymentProviders?.find(x=>x.id===p.providerId&&x.environment==="sandbox");if(!provider?.credentialVault)fail("Original provider credentials unavailable.");
 const attempt={id:b.requestId,amount,prior,reason:b.reason.trim(),status:"Sending",createdAt:new Date().toISOString()};o.gatewayRefundAttempts.push(attempt);
 return {attempt,created:true,session:p,provider};
}
export function refundBalance(session,data,merchant){
 const t=trackerOf(data),client=typeof t?.client==="string"?t.client:t?.client?.api_key,quote=t?.purchase_totals?.quote_amount,cap=t?.charge?.capture,b=t?.charge?.balance;
 if(t?.token!==session.transactionId||client!==merchant||t.environment!=="sandbox"||t.mode!=="payment"||safepayOrderReference(t)!==session.id||quote?.amount!==session.amount||quote?.currency!==session.currency||cap?.token!==session.captureId||cap?.totals?.amount!==session.amount||cap?.totals?.currency!==session.currency||!Number.isSafeInteger(b?.amount)||b.amount<0||b.amount>session.amount||b.currency!==session.currency)fail("Refund capture evidence mismatch.");
 const expected=b.amount===session.amount?"TRACKER_ENDED":b.amount===0?"TRACKER_REFUNDED":"TRACKER_PARTIAL_REFUND";if(t.state!==expected)fail("Refund state mismatch.");
 return b.amount;
}
export function validateRefundAck(session,data,merchant,remaining){
 const t=trackerOf(data),client=typeof t?.client==="string"?t.client:t?.client?.api_key;
 if(t?.token!==session.transactionId||client!==merchant||t.environment!=="sandbox"||t.mode!=="payment"||t.state!==(remaining===0?"TRACKER_REFUNDED":"TRACKER_PARTIAL_REFUND")||t.purchase_totals?.quote_amount?.amount!==session.amount||t.purchase_totals?.quote_amount?.currency!==session.currency)fail("Refund acknowledgement mismatch.");
}
export function completeRefund(shop,orderId,id,verified,error){
 const o=shop.orders.find(x=>x.id===orderId),a=o?.gatewayRefundAttempts?.find(x=>x.id===id);
 if(!a||a.status!=="Sending")fail("Refund attempt changed.");
 a.status=verified?"Verified":"Review";a.checkedAt=new Date().toISOString();a.error=verified?"":error||"Provider outcome uncertain; do not retry.";
 if(verified){o.refunds??=[];o.refunds.push({id:a.id,amount:a.amount/100,reference:"Sandbox refund "+a.id,reason:a.reason,createdAt:a.checkedAt,providerVerified:true});}
 return a;
}

// Match signed provider refund events to the original local reservation by the
// exact cumulative balance transition, not merely the refund amount.
export function recordSafepayRefundEvent(shop,session,event,merchant){
 const d=event?.data,stamp=d?.refunded_at?.seconds,after=d?.balance,amount=d?.refund_amount;
 if(event?.type!=="payment.refunded"||!/^evt_[A-Za-z0-9-]{1,120}$/.test(event.token||"")||event.merchant_api_key!==merchant||d?.tracker!==session.transactionId||d?.metadata?.order_id!==session.id||d?.currency!==session.currency||!Number.isSafeInteger(amount)||amount<=0||!Number.isSafeInteger(after)||after<0||after+amount>session.amount||!Number.isSafeInteger(stamp)||stamp<=0||d.state!==(after===0?"TRACKER_REFUNDED":"TRACKER_PARTIAL_REFUND"))fail("Safepay refund webhook identity mismatch.");
 const o=shop.orders.find(x=>x.id===session.orderId&&x.gatewayPayment?.tracker===session.transactionId&&x.gatewayPayment?.captureId===session.captureId);
 if(!o||session.status!=="paid")fail("Refund order identity mismatch.");
 const attempts=o.gatewayRefundAttempts||[],matches=attempts.filter(a=>["Sending","Verified","Review"].includes(a.status)&&a.amount===amount&&session.amount-a.prior-a.amount===after&&Number.isFinite(Date.parse(a.createdAt))&&stamp*1000>=Date.parse(a.createdAt)-120000);
 if(matches.length!==1)fail("Refund event cannot be uniquely linked to a local attempt.");
 const a=matches[0],evidence={id:event.token,tracker:session.transactionId,amount,currency:session.currency,balance:after,refundedAt:stamp};
 if(attempts.some(x=>x.id!==a.id&&x.providerRefundEvidence?.id===evidence.id)||a.providerRefundEvidence&&JSON.stringify(a.providerRefundEvidence)!==JSON.stringify(evidence))fail("Conflicting refund event identity.");
 a.providerRefundEvidence=evidence;
 return {received:true}; // do not mark paid/refunded or send any provider request
}
export function safepayRefundEventLedger(order,session){
 const refunds=order.refunds||[],attempts=order.gatewayRefundAttempts||[],ids=new Set();let prior=0;
 if(refunds.length!==attempts.length)return false;
 for(const row of refunds){const a=attempts.find(x=>x.id===row.id),e=a?.providerRefundEvidence,n=cents(row.amount);if(!a||a.status!=="Verified"||row.providerVerified!==true||!Number.isSafeInteger(n)||n<=0||a.prior!==prior||a.amount!==n||!/^evt_[A-Za-z0-9-]{1,120}$/.test(e?.id||"")||ids.has(e.id)||e.tracker!==session.transactionId||e.currency!==session.currency||e.amount!==n||e.balance!==session.amount-prior-n||!Number.isSafeInteger(e.refundedAt)||!Number.isFinite(Date.parse(a.createdAt))||e.refundedAt*1000<Date.parse(a.createdAt)-120000)return false;ids.add(e.id);prior+=n;}
 return prior<=session.amount;
}
