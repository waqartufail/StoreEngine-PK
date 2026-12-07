// Provider-independent payment lifecycle. All monetary values are integer minor units.
// Only authenticated server adapters may supply verification/refund evidence.
const fail=(message)=>{throw Object.assign(new Error(message),{status:409});};
const money=n=>Number.isSafeInteger(n)&&n>0;
const identity=s=>typeof s==="string"&&s.length>0&&s.length<=256;
export function createPaymentIntent({storeId,orderId,providerId,environment,amount,currency,id=crypto.randomUUID()}){
 if(![storeId,orderId,providerId,id].every(identity)||!money(amount)||!/^[A-Z]{3}$/.test(currency)||!["sandbox","live"].includes(environment))fail("Invalid payment intent.");
 return {id,storeId,orderId,providerId,environment,amount,currency,status:"created",refunded:0,refunds:[]};
}
export function attachProviderSession(intent,{transactionId,checkoutUrl},allowedOrigins){
 if(intent.status!=="created"||!identity(transactionId))fail("Invalid payment session.");
 const u=new URL(checkoutUrl);
 if(u.protocol!=="https:"||u.username||u.password||!allowedOrigins.includes(u.origin))fail("Untrusted checkout URL.");
 return {...intent,transactionId,checkoutUrl:u.href,status:"pending"};
}
export function verifyPayment(intent,evidence){
 if(!["pending","paid"].includes(intent.status)||!intent.transactionId||evidence.transactionId!==intent.transactionId||evidence.reference!==intent.id||evidence.amount!==intent.amount||evidence.currency!==intent.currency||evidence.status!=="paid")fail("Payment verification mismatch.");
 return {...intent,status:"paid"};
}
export function recordVerifiedRefund(intent,evidence){
 if(!["paid","partially_refunded","refunded"].includes(intent.status)||evidence.transactionId!==intent.transactionId||evidence.currency!==intent.currency||evidence.status!=="refunded"||!identity(evidence.refundId)||!money(evidence.amount))fail("Invalid refund evidence.");
 const old=intent.refunds.find(r=>r.id===evidence.refundId);
 if(old){if(old.amount!==evidence.amount)fail("Refund reference conflict.");return intent;}
 const refunded=intent.refunded+evidence.amount;
 if(refunded>intent.amount)fail("Refund exceeds captured payment.");
 return {...intent,refunded,status:refunded===intent.amount?"refunded":"partially_refunded",refunds:[...intent.refunds,{id:evidence.refundId,amount:evidence.amount}]};
}
export function reconcilePayment(intent,evidence){
 const matched=!!intent.transactionId&&evidence.transactionId===intent.transactionId&&evidence.reference===intent.id&&evidence.amount===intent.amount&&evidence.currency===intent.currency&&evidence.refunded===intent.refunded&&evidence.status===intent.status;
 return {matched,settlementStatus:"Not independently verified",paymentStatus:matched?"Matched":"Mismatch"};
}
