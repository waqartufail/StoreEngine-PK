// CERT-09-B: Buildzy-side payment setup checklists, based on PaymentProviders.jsx
// Provider-side instructions depend on the approved merchant account. No unsupported
// adapter may be marked connected or enabled by completing these learning steps.
import {gatewayCatalog} from "../../checkout-service/paymentCatalog.mjs";
const field=(name,en,roman,example)=>({name,en,roman,example});
const step=(id,title,fields)=>({id,title,fields});
const specifics={
 safepay:["Merchant API key / Merchant secret key","Use the merchant sandbox keys from the same Safepay account. Hosted is tested on DEV; embedded is experimental.","Same sandbox account"],
 jazzcash:["JazzCash merchant ID","Enter the approved merchant ID and account-specific API credentials. Automated checkout is not supported by this screen.","Merchant ID from approved account"],
 easypaisa:["Easypaisa store ID","Enter the approved store ID and account-specific credentials. Automated checkout is not supported by this screen.","Store ID from approved account"],
 stripe:["API key / Secret key","Use credentials issued for the selected Stripe account and environment. Recovery reads do not enable checkout.","Test account credentials"],
 paypal:["PayPal merchant account ID (recovery)","Record the merchant account ID for recovery and account-specific credentials. Do not confuse a buyer account with the merchant account.","Merchant account ID"],
 adyen:["API key / Secret key","Obtain credentials for the approved merchant account and follow its environment-specific integration specification.","Approved merchant account"],
 razorpay:["API key / Secret key","Use account-specific key ID and secret from the intended environment. Recovery support is not payment execution.","Test account keys"],
 paytabs:["API key / Secret key","For recovery enter the numeric profile ID as API key and server key as secret key. Verification endpoint must be the official regional /payment/query endpoint. Direct sale and individual refunds only.","Profile ID / server key"],
 payu:["API key / Secret key","Use account-specific credentials and official regional integration specification. Recovery support is not checkout support.","Approved regional account"],
 cashfree:["API key / Secret key","For recovery use client ID and client secret. Original merchant order ID and Cashfree payment ID are required.","Client ID / client secret"],
 telr:["API key / Secret key","Use credentials and endpoint details provided for the approved merchant account. Save specification only until execution is supported.","Approved merchant account"],
 hyperpay:["API key / Secret key","Use the account-specific credentials and official integration specification provided for your merchant entity. Save specification only.","Approved merchant entity"],
 moyasar:["API key / Secret key","For recovery use the publishable and secret keys from the same environment. Unrefunded captures only; individual refund history remains review-only.","Matching environment keys"]
};
export const paymentCertificationGuides=Object.freeze(Object.fromEntries(gatewayCatalog.filter(g=>Object.hasOwn(specifics,g.id)).map(g=>{
 const [credentialLabel,instruction,example]=specifics[g.id],safe=g.id==="safepay";
 return [g.id,[
 step("availability","Merchant account and availability",[
 field("Gateway market / Payment gateway","Confirm "+g.name+" is enabled for the registered business country. Select the exact provider; if unavailable contact Executive. Review the merchant onboarding requirements before requesting credentials.","Registered country mein "+g.name+" ki availability check karein. Provider unavailable ho to Executive se enable karwayein. Merchant onboarding requirements dekhein.",g.name+" — country eligible")]),
 step("configuration","Gateway configuration",[
 field("Provider name / Environment","Set the provider name and select Sandbox or Live only as appropriate for the intended account. Changing environment requires new credentials.","Provider name aur correct environment select karein. Environment change par naye credentials required hain.","Sandbox"),
 field("Checkout experience",safe?"Review Hosted / Embedded options. Use the tested DEV sandbox hosted flow first.":"Review Hosted / Embedded preferences. Saving a preference does not enable unsupported execution.","Checkout preference review karein. Unsupported adapter par payment execution enable nahi hoti.","Hosted"),
 ...(!safe?[field("Authentication / endpoints","Review Authentication and Create payment, Verification and Refund endpoint fields. Use only the approved account-specific HTTPS specification; never guess an endpoint or enable unsupported operations.","Authentication aur create, verify, refund endpoints official merchant specification ke mutabiq check karein. Unsupported operations enable na karein.","Approved HTTPS endpoint"),field("Request / response field mappings","Review amount, currency, orderReference, transactionId, status, paidAmount, paidCurrency and paidReference against the provider specification. Do not invent mappings.","Tamam request/response mappings official specification se match karein. Ghalat mapping save na karein.","Provider-documented JSON path")]:[])]),
 step("credentials","Secure credentials",[
 field(credentialLabel,instruction,"Sirf approved merchant account aur selected environment ke credentials dedicated secure fields mein enter karein. Secret kisi guide ya screenshot mein share na karein.",example),
 field("Webhook secret (optional) / Replace existing credentials","Use an applicable webhook secret only when supported. To replace saved keys enter both required keys in the dedicated fields; never expose the old secret.","Applicable webhook secret use karein. Existing credentials replace karte waqt dono required keys enter karein.","Secrets masked")]),
 step("save","Save configuration safely",[
 field("Activation preference / Save provider",safe?"On DEV sandbox, request activation only when ready for the supported test. Save provider and confirm configuration status.":"Save provider as a configuration preference only. Keep unsupported payment execution inactive.","Save provider press karein. Unsupported live execution inactive rakhein.","Configuration saved"),
 field("Configure / Cancel / Remove gateway","Review the saved configuration. Cancel discards unsaved editing; Remove requires confirmation and preserves historical transactions. Do not remove an active gateway merely to complete the guide.","Saved configuration review karein. Cancel unsaved changes ke liye hai. Remove sirf zaroorat par confirmation ke sath karein.","Saved provider reviewed")]),
 step("verify","Review verification and execution readiness",[
 field("Connection and payment evidence",safe?"Use Test saved connection after saving sandbox credentials. Authentication alone is not payment capture. Place a DEV sandbox order, review View Sandbox transactions and use Verify with Safepay only when applicable. Check capture and reconciliation.":"Check documented adapter capabilities. If supported, validate recovery against the original merchant transaction; do not treat a configuration draft or recovery read as successful checkout. Actual processing remains pending until a supported adapter passes provider acceptance tests.","Connection, capture aur reconciliation alag verify karein. Unsupported gateway ko verified na mark karein.","Actual connectivity separately verified")])
 ]];
})));
