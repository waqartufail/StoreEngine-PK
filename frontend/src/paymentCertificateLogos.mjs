// Canonical payment certificate logo mapping. Paths are local, never tenant-supplied.
// A mapped asset is not a claim that official artwork has been collected or licensed.
import {certificationProviders} from "../../checkout-service/manualCertification.mjs";
const uploadedFiles=Object.freeze({"safepay":"Safepay.svg","jazzcash":"Jazzcash.svg","easypaisa":"Easypaisa.svg","stripe":"stripe.svg","paypal":"paypal.png","adyen":"adyen.svg","razorpay":"razorpay.svg","paytabs":"paytabs.png","payu":"PayU.png","cashfree":"Cashfree.svg","telr":"Telr.png","hyperpay":"HyperPay.svg","moyasar":"Moyasar.png"});
const rows=[
 ["safepay","Safepay"],["jazzcash","JazzCash"],["easypaisa","Easypaisa"],
 ["stripe","Stripe"],["paypal","PayPal"],["adyen","Adyen"],["razorpay","Razorpay"],
 ["paytabs","PayTabs"],["payu","PayU"],["cashfree","Cashfree"],["telr","Telr"],
 ["hyperpay","HyperPay"],["moyasar","Moyasar"]
];
export const paymentCertificateLogos=Object.freeze(Object.fromEntries(rows.map(([id,name])=>[id,Object.freeze({id,name,file:uploadedFiles[id],directory:"certificate-logos/payments",alt:name+" logo"})])));
export function paymentCertificateLogo(id){
 return typeof id==="string"&&Object.hasOwn(paymentCertificateLogos,id)?paymentCertificateLogos[id]:null;
}
export function paymentCertificateLogoUrl(id,base){
 const asset=paymentCertificateLogo(id);
 return asset?new URL(asset.directory+"/"+asset.file,base).href:null;
}
export function assertPaymentCertificateLogoCoverage(){
 const expected=certificationProviders.payments;
 const actual=Object.keys(paymentCertificateLogos);
 if(actual.length!==expected.length||new Set(expected).size!==expected.length||expected.some(id=>!paymentCertificateLogo(id)))throw Error("CERT-08: payment logo mapping does not match certification catalog.");
 if(new Set(Object.values(paymentCertificateLogos).map(a=>a.file)).size!==actual.length)throw Error("CERT-08: duplicate payment logo path.");
 return actual.length;
}
assertPaymentCertificateLogoCoverage();
