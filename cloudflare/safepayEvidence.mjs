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
export function verifiedSafepayCapture(intent,data){
 const tracker=data?.tracker&&typeof data.tracker==="object"?data.tracker:data;
 if(tracker?.token!==intent.transactionId||tracker?.environment!==(intent.environment==="live"?"production":"sandbox"))fail("Tracker identity mismatch.");
 if(tracker.state!=="TRACKER_ENDED")return null;
 const metadata=tracker.metadata?.order_id;
 const reference=typeof metadata==="string"?metadata:metadata?.value;
 const quote=tracker.purchase_totals?.quote_amount,capture=tracker.charge?.capture;
 if(reference!==intent.id)fail("Safepay order reference does not match.");
 if(quote?.amount!==intent.amount||quote?.currency!==intent.currency)fail("Safepay quoted amount or currency does not match.");
 if(!capture?.token)fail("Safepay ended tracker has no confirmed capture.");
 if(capture.tracker!==intent.transactionId||capture.kind!=="CAPTURE")fail("Safepay capture identity or type does not match.");
 if(capture.totals?.amount!==intent.amount||capture.totals?.currency!==intent.currency)fail("Safepay captured amount or currency does not match.");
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
 return {providerState:state,nextAction:typeof nextAction==="string"&&/^[A-Z_]{1,60}$/.test(nextAction)?nextAction:"",capturePresent:!!t.charge?.capture?.token};
}
