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
