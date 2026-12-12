import PaymentIdentity from "./PaymentIdentity";
import React,{useEffect,useRef,useState} from "react";
import {embeddedBilling,embeddedStatusMessage,mountConfiguredAtom,claimAuthentication,embeddedErrorCategory} from "./embeddedPaymentFlow.mjs";
// Official Safepay web components, pinned to a released version; DEV sandbox only.
const sdk="https://cdn.jsdelivr.net/npm/@sfpy/atoms@0.3.11/dist/components/index.global.js";
let loading;
function loadAtoms(){
 if(customElements.get("safepay-card-atom")&&customElements.get("safepay-payer-auth-atom"))return Promise.resolve();
 if(!loading)loading=new Promise((resolve,reject)=>{
  const script=document.createElement("script");script.src=sdk;script.async=true;
  const timer=setTimeout(()=>{script.remove();reject(Error("Secure payment fields timed out."));},15000);
  script.onload=()=>{Promise.all([customElements.whenDefined("safepay-card-atom"),customElements.whenDefined("safepay-payer-auth-atom")]).then(()=>{clearTimeout(timer);resolve();});};
  script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error("Secure payment fields could not load."));};
  document.head.appendChild(script);
 }).catch(e=>{loading=undefined;throw e;});
 return loading;
}
export default function SafepayEmbedded({session,label,onVerify,onStart,onStatus,onCancelDraft}){
 const card=useRef(null),payer=useRef(null),cardHost=useRef(null),payerHost=useRef(null),authClaim=useRef(false),billingRef=useRef(null),lock=useRef(false),submitted=useRef(false),done=useRef(false),stage=useRef("loading"),watchdog=useRef(null),statusLock=useRef(false),mounted=useRef(true),providerError=useRef(""),verificationRetries=useRef(0);
 const [billing,setBilling]=useState(()=>({street_1:session.billing?.street_1||"",city:session.billing?.city||"",country:session.billing?.country||"PK",state:"",postal_code:""})),[checking,setChecking]=useState(false);
 const [phase,setPhase]=useState("loading");
 const transition=(name,message)=>{stage.current=name;setPhase(name);setMessage(message);};
 const statusCallback=useRef(onStatus);statusCallback.current=onStatus;
 async function checkStatus(){if(statusLock.current||done.current)return;statusLock.current=true;setChecking(true);try{const result=await statusCallback.current();if(!mounted.current||done.current)return;if(["paid","review","closed_unpaid","discarded_sandbox"].includes(result.status)){done.current=true;clearTimeout(watchdog.current);callback.current();return;}setMessage(embeddedStatusMessage(result,stage.current)+(providerError.current?" Provider diagnostic: "+providerError.current+".":""));if(stage.current==="verifying"&&result.status==="pending"&&verificationRetries.current++<5)armWatchdog(3000);}catch{if(mounted.current)setMessage("Unable to check Safepay status. Stage: "+stage.current+". Do not pay again.");}finally{statusLock.current=false;if(mounted.current)setChecking(false);}}
 function armWatchdog(ms=30000){clearTimeout(watchdog.current);watchdog.current=setTimeout(()=>{if(!done.current){setMessage("Safepay has not confirmed completion. Checking payment status…");checkStatus();}},ms);}
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;clearTimeout(watchdog.current);};},[]);
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[challenge,setChallenge]=useState(false),[message,setMessage]=useState("Loading secure payment fields…");
 const [loaded,setLoaded]=useState(false);
 useEffect(()=>{let active=true;loadAtoms().then(()=>{if(active)setLoaded(true);}).catch(()=>{if(active)setMessage("Secure payment fields unavailable. Check payment status before trying again.");});return()=>{active=false;};},[]);
 const callback=useRef(onVerify);callback.current=onVerify;
 useEffect(()=>{
  if(!loaded||!cardHost.current||!payerHost.current)return;
  let active=true;
  const live=()=>active&&mounted.current&&!done.current;
  const finish=()=>{if(!live())return;clearTimeout(watchdog.current);setChallenge(false);transition("verifying","Authentication completed. Checking payment with Safepay…");checkStatus();};
  const uncertain=(name,data)=>{if(!live()||stage.current==="verifying")return;clearTimeout(watchdog.current);providerError.current=embeddedErrorCategory(data);setChallenge(false);setBusy(true);setReady(false);transition(name,"Payment result needs verification. Checking status…");checkStatus();};
  try{
   card.current=mountConfiguredAtom(document,cardHost.current,"safepay-card-atom",{
    environment:"sandbox",authToken:session.authToken,tracker:session.tracker,validationEvent:"submit",
    onReady:()=>{if(live()&&!lock.current){setReady(true);transition("ready","Ready to pay. No payment submitted. Enter your sandbox card and billing details, then click Pay.");}},
    onError:data=>{if(!live())return;if(stage.current==="validating"||!lock.current)setMessage("Check the secure card fields.");else uncertain("card tokenization error",data);},
    onProceedToAuthentication:data=>{
     if(!live()||!submitted.current||authClaim.current)return;
     if(!billingRef.current||!data?.accessToken||!data?.deviceDataCollectionURL){uncertain("authentication setup incomplete");return;}
     if(!claimAuthentication(authClaim))return;
     setChallenge(true);transition("device authentication","Authenticating card with Safepay…");
     try{
      // Set every required property before connecting the element. The SDK setters
      // re-render an already connected atom, so separate updates can re-run enrollment.
      payer.current=mountConfiguredAtom(document,payerHost.current,"safepay-payer-auth-atom",{
       environment:"sandbox",authToken:session.authToken,tracker:session.tracker,user:session.shopperId||"",
       billing:billingRef.current,deviceDataCollectionJWT:data.accessToken,deviceDataCollectionURL:data.deviceDataCollectionURL,
       authorizationOptions:{do_capture:true,do_card_on_file:false},
       onPayerAuthenticationSuccess:finish,onPayerAuthenticationFrictionless:finish,
       onPayerAuthenticationRequired:()=>{if(!live())return;setChallenge(true);transition("3D Secure challenge","Complete your bank authentication.");armWatchdog(120000);},
       onPayerAuthenticationFailure:data=>uncertain("3D Secure failed",data),
       onPayerAuthenticationUnavailable:data=>uncertain("3D Secure unavailable",data),
       onSafepayError:data=>uncertain("provider authentication error",data)
      });
      armWatchdog(120000);
     }catch{uncertain("authentication component unavailable");}
    }
   });
  }catch{transition("loading failed","Secure card fields could not initialize. Check payment status.");}
  return()=>{active=false;card.current?.remove();payer.current?.remove();card.current=null;payer.current=null;};
 },[loaded,session]);
 async function submit(){
  if(lock.current||!ready||!card.current||!payerHost.current)return;
  const address=embeddedBilling(billing);
  if(!address){setMessage("Complete the billing address, city, province/state and postal code.");return;}
  lock.current=true;setBusy(true);transition("validating","Validating secure card fields…");
  let valid;
  try{valid=await Promise.race([card.current.fetchValidity(),new Promise((_,reject)=>setTimeout(()=>reject(Error("Validation timeout")),12000))]);}
  catch{lock.current=false;setBusy(false);transition("ready","Card validation timed out before payment submission. Check your card fields and try again.");return;}
  if(valid!==true){lock.current=false;setBusy(false);transition("ready","Check the card details.");return;}
  billingRef.current=address;
  transition("reserving submission","Checking existing payment session…");
  try{await onStart();}
  catch{setReady(false);transition("submission status uncertain","Could not confirm the payment submission lock. Checking status…");checkStatus();return;}
  submitted.current=true;
  transition("card tokenization","Submitting card securely to Safepay…");
  armWatchdog();
  try{card.current.submit();}catch{clearTimeout(watchdog.current);transition("card submission uncertain","Unable to confirm card submission. Checking status…");checkStatus();}
 }
 return <section className="panel form bzSafepayEmbedded"><header className="bzEmbeddedGatewayBrand"><PaymentIdentity adapterId={session.provider} label={session.providerName||"Safepay"} size="large"/><div><h3>Secure card payment</h3><small>Sandbox</small></div></header><p role="status">{message}</p><small>Stage: {phase==="ready"?"Ready to pay — not submitted":phase}</small><div className="bzEmbeddedAmount" style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap",padding:"12px 14px",border:"1px solid var(--line)",borderRadius:12,background:"var(--soft)"}}><span>Amount payable</span><strong>{session.currency} {(session.amount/100).toLocaleString("en-PK",{maximumFractionDigits:2})}</strong></div><fieldset disabled={busy} className="bzEmbeddedBilling"><legend>Card billing address</legend>{[["street_1","Address"],["city","City"],["state","Province / state"],["postal_code","Postal code"],["country","Country code (e.g. PK)"]].map(([k,l])=><label key={k}>{l}<input autoComplete={k==="street_1"?"billing street-address":k==="city"?"billing address-level2":k==="state"?"billing address-level1":k==="postal_code"?"billing postal-code":"billing country"} maxLength={k==="country"?2:k==="postal_code"?20:200} value={billing[k]} onChange={e=>setBilling(b=>({...b,[k]:e.target.value}))}/></label>)}</fieldset>{!loaded&&<p aria-live="polite">Waiting for Safepay secure card component. Never enter card details outside the provider fields.</p>}{loaded&&<><div ref={cardHost}/><div className={challenge?"bzSafepayChallenge":"bzSafepayChallengeIdle"} ref={payerHost}/></>}<button type="button" className="cta" disabled={!ready||busy} onClick={submit}>{label}</button>{onCancelDraft&&!busy&&<button type="button" className="secondary" onClick={onCancelDraft}>Cancel unsubmitted checkout</button>}<button type="button" className="secondary" disabled={checking||done.current||!!onCancelDraft&&!busy} onClick={checkStatus}>{checking?"Checking payment…":"Check payment status"}</button><small>Sandbox test cards only. Card details are handled by Safepay’s secure components, not Buildzy.</small></section>;
}
