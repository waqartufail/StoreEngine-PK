// Safepay tracker metadata is returned in both direct and data-wrapped shapes.
// Reject contradictory references rather than choosing a convenient value.
export function safepayOrderReference(tracker){
 const unpack=v=>typeof v==="string"?v:typeof v?.value==="string"?v.value:null;
 const refs=[unpack(tracker?.metadata?.order_id),unpack(tracker?.metadata?.data?.order_id)].filter(v=>v!==null);
 return refs.length&&refs.every(v=>v===refs[0])?refs[0]:null;
}
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const encoder=new TextEncoder();
export async function signedSafepayEvent(raw,signature,secret){
 if(typeof raw!=="string"||encoder.encode(raw).length>65536||typeof secret!=="string"||!secret||typeof signature!=="string"||!/^[a-f0-9]{128}$/i.test(signature))fail("Invalid webhook signature.",401);
 const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-512"},false,["verify"]);
 const bytes=Uint8Array.from(signature.match(/../g),h=>parseInt(h,16));
 if(!await crypto.subtle.verify("HMAC",key,bytes,encoder.encode(raw)))fail("Invalid webhook signature.",401);
 let event;try{event=JSON.parse(raw);}catch{fail("Invalid webhook payload.",400);}
 if(!event||typeof event.type!=="string"||typeof event.token!=="string")fail("Invalid webhook payload.",400);
 return event;
}
export function verifiedSafepayCapture(intent,data,expectedMerchant){
 const tracker=data?.tracker&&typeof data.tracker==="object"?data.tracker:data;
 if(tracker?.token!==intent.transactionId||tracker?.environment!==(intent.environment==="live"?"production":"sandbox"))fail("Tracker identity mismatch.");
 if(tracker.state!=="TRACKER_ENDED")return null;
 const reference=safepayOrderReference(tracker);
 const quote=tracker.purchase_totals?.quote_amount,capture=tracker.charge?.capture;
 if(reference!==intent.id)fail("Safepay order reference does not match.");
 if(quote?.amount!==intent.amount||quote?.currency!==intent.currency)fail("Safepay quoted amount or currency does not match.");
 if(!capture?.token)fail("Safepay ended tracker has no confirmed capture.");
 if(capture.tracker!=null&&capture.tracker!==""&&capture.tracker!==intent.transactionId)fail("Safepay capture tracker does not match.");
 if(capture.totals?.amount!==intent.amount||capture.totals?.currency!==intent.currency)fail("Safepay captured amount or currency does not match.");
 const merchant=typeof tracker.client==="string"?tracker.client:tracker.client?.api_key;
 if(expectedMerchant&&merchant&&merchant!==expectedMerchant)fail("Safepay tracker belongs to a different merchant.");
 if(capture.kind!=="CAPTURE"||capture.tracker!==intent.transactionId){
  // The Express Checkout contract identifies successful payment by TRACKER_ENDED.
  // For sandbox variants with nonstandard capture metadata, additionally require
  // exact merchant, terminal payment action, full charge balance and a capture token.
  // Never permit a conflicting tracker or an explicit non-capture operation.
  const kind=typeof capture.kind==="string"?capture.kind.toUpperCase():"";
  const contrary=/VOID|REFUND|REVERS|FAIL|DECLIN|CANCEL/.test(kind)||kind==="AUTHORIZATION"||kind==="AUTH";
  const balance=tracker.charge?.balance;
  const next=tracker.next_actions?.[tracker.intent]?.kind;
  if(intent.environment!=="sandbox"||!expectedMerchant||merchant!==expectedMerchant||tracker.mode!=="payment"||next!=="NOOP"||contrary||!/^cap_[a-zA-Z0-9-]{1,100}$/.test(capture.token)||balance?.amount!==intent.amount||balance?.currency!==intent.currency)fail("Safepay capture format needs review; additional confirmation did not match.");
 }
 return {transactionId:intent.transactionId,reference,amount:intent.amount,currency:intent.currency,status:"paid",captureId:capture.token};
}
export function validateSuccessEvent(intent,event,apiKey){
 if(event.type!=="payment.succeeded")return false;
 const d=event.data;
 if(event.merchant_api_key!==apiKey||d?.tracker!==intent.transactionId||d?.state!=="TRACKER_ENDED"||d?.metadata?.order_id!==intent.id||d?.amount!==intent.amount||d?.currency!==intent.currency)fail("Webhook payment mismatch.");
 return true;
}

 // Administrative diagnostics only: no raw provider payload, customer data or secrets.
export function safepayTrackerDiagnostic(intent,data,apiKey){
 const t=data?.tracker&&typeof data.tracker==="object"?data.tracker:data;
 if(t?.token!==intent.transactionId||t.environment!==intent.environment)fail("Safepay returned a different tracker.");
 const merchant=typeof t.client==="string"?t.client:t.client?.api_key;
 if(merchant&&merchant!==apiKey)fail("Safepay tracker belongs to a different merchant.");
 const state=typeof t.state==="string"&&/^TRACKER_[A-Z_]{1,40}$/.test(t.state)?t.state:"UNKNOWN";
 const nextAction=t.next_actions?.[t.intent]?.kind;
 const capture=t.charge?.capture;
 const result={providerState:state,nextAction:typeof nextAction==="string"&&/^[A-Z_]{1,60}$/.test(nextAction)?nextAction:"",capturePresent:!!capture?.token};
 if(capture?.token){
  result.captureKind=typeof capture.kind==="string"&&/^[A-Z_]{1,60}$/.test(capture.kind)?capture.kind:Number.isSafeInteger(capture.kind)?String(capture.kind):"Not reported";
  result.captureTrackerMatch=capture.tracker==null||capture.tracker===""?"Not reported":capture.tracker===intent.transactionId?"Match":"Mismatch";
  result.captureAmountMatches=capture.totals?.amount===intent.amount&&capture.totals?.currency===intent.currency;
  result.chargeBalanceMatches=t.charge?.balance?.amount===intent.amount&&t.charge?.balance?.currency===intent.currency;
  result.merchantMatches=merchant===apiKey;
  result.paymentMode=t.mode==="payment";
 }
 return result;
}
