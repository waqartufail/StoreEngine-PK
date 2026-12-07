import React,{useEffect,useRef,useState} from "react";
import {embeddedBilling,embeddedStatusMessage} from "./embeddedPaymentFlow.mjs";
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
export default function SafepayEmbedded({session,label,onVerify,onStart,onStatus}){
 const card=useRef(null),payer=useRef(null),lock=useRef(false),done=useRef(false),stage=useRef("loading"),watchdog=useRef(null),statusLock=useRef(false),mounted=useRef(true);
 const [billing,setBilling]=useState(()=>({street_1:session.billing?.street_1||"",city:session.billing?.city||"",country:session.billing?.country||"PK",state:"",postal_code:""})),[checking,setChecking]=useState(false);
 const [phase,setPhase]=useState("loading");
 const transition=(name,message)=>{stage.current=name;setPhase(name);setMessage(message);};
 const statusCallback=useRef(onStatus);statusCallback.current=onStatus;
 async function checkStatus(){if(statusLock.current||done.current)return;statusLock.current=true;setChecking(true);try{const result=await statusCallback.current();if(!mounted.current||done.current)return;if(["paid","review"].includes(result.status)){done.current=true;clearTimeout(watchdog.current);callback.current();return;}setMessage(embeddedStatusMessage(result,stage.current));}catch{if(mounted.current)setMessage("Unable to check Safepay status. Stage: "+stage.current+". Do not pay again.");}finally{statusLock.current=false;if(mounted.current)setChecking(false);}}
 function armWatchdog(ms=30000){clearTimeout(watchdog.current);watchdog.current=setTimeout(()=>{if(!done.current){setMessage("Safepay has not confirmed completion. Checking payment status…");checkStatus();}},ms);}
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;clearTimeout(watchdog.current);};},[]);
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[challenge,setChallenge]=useState(false),[message,setMessage]=useState("Loading secure payment fields…");
 const [loaded,setLoaded]=useState(false);
 useEffect(()=>{let active=true;loadAtoms().then(()=>{if(active)setLoaded(true);}).catch(()=>{if(active)setMessage("Secure payment fields unavailable. Check payment status before trying again.");});return()=>{active=false;};},[]);
 const callback=useRef(onVerify);callback.current=onVerify;
 useEffect(()=>{
  if(!loaded||!card.current||!payer.current)return;
  const c=card.current,p=payer.current;
  const finish=()=>{if(done.current)return;clearTimeout(watchdog.current);setChallenge(false);transition("verifying","Authentication completed. Checking payment with Safepay…");checkStatus();};
  const uncertain=(name)=>{clearTimeout(watchdog.current);setChallenge(false);setBusy(true);setReady(false);transition(name,"Payment result needs verification. Checking status…");checkStatus();};
  Object.assign(p,{environment:"sandbox",authToken:session.authToken,tracker:session.tracker,authorizationOptions:{do_capture:true,do_card_on_file:false},onPayerAuthenticationSuccess:finish,onPayerAuthenticationFrictionless:finish,onPayerAuthenticationRequired:()=>{setChallenge(true);transition("3D Secure challenge","Complete your bank authentication.");armWatchdog(120000);},onPayerAuthenticationFailure:()=>uncertain("3D Secure failed"),onPayerAuthenticationUnavailable:()=>uncertain("3D Secure unavailable"),onSafepayError:()=>uncertain("provider authentication error")});
  Object.assign(c,{environment:"sandbox",authToken:session.authToken,tracker:session.tracker,validationEvent:"submit",onReady:()=>{if(!lock.current){setReady(true);transition("ready","Enter your sandbox card and billing details.");}},onError:()=>{if(stage.current==="validating"){setMessage("Check the secure card fields.");}else if(lock.current)uncertain("card tokenization error");else setMessage("Check the secure card fields.");},onProceedToAuthentication:data=>{if(!data?.accessToken||!data?.deviceDataCollectionURL){uncertain("authentication setup incomplete");return;}setChallenge(true);transition("device authentication","Authenticating card with Safepay…");p.deviceDataCollectionJWT=data.accessToken;p.deviceDataCollectionURL=data.deviceDataCollectionURL;armWatchdog(120000);}});
  return()=>{c.onReady=()=>{};c.onProceedToAuthentication=()=>{};c.onError=()=>{};p.onPayerAuthenticationSuccess=p.onPayerAuthenticationFrictionless=p.onPayerAuthenticationFailure=p.onPayerAuthenticationUnavailable=p.onPayerAuthenticationRequired=p.onSafepayError=()=>{};};
 },[loaded,session]);
 async function submit(){
  if(lock.current||!ready||!card.current||!payer.current)return;
  const address=embeddedBilling(billing);
  if(!address){setMessage("Complete the billing address, city, province/state and postal code.");return;}
  lock.current=true;setBusy(true);transition("validating","Validating secure card fields…");
  let valid;
  try{valid=await Promise.race([card.current.fetchValidity(),new Promise((_,reject)=>setTimeout(()=>reject(Error("Validation timeout")),12000))]);}
  catch{lock.current=false;setBusy(false);transition("ready","Card validation timed out before payment submission. Check your card fields and try again.");return;}
  if(valid!==true){lock.current=false;setBusy(false);transition("ready","Check the card details.");return;}
  payer.current.billing=address;
  transition("reserving submission","Checking existing payment session…");
  try{await onStart();}
  catch{setReady(false);transition("submission status uncertain","Could not confirm the payment submission lock. Checking status…");checkStatus();return;}
  transition("card tokenization","Submitting card securely to Safepay…");
  armWatchdog();
  try{card.current.submit();}catch{clearTimeout(watchdog.current);transition("card submission uncertain","Unable to confirm card submission. Checking status…");checkStatus();}
 }
 return <section className="panel form bzSafepayEmbedded"><h3>Secure card payment — Safepay Sandbox</h3><p role="status">{message}</p><small>Stage: {phase}</small><fieldset disabled={busy} className="bzEmbeddedBilling"><legend>Card billing address</legend>{[["street_1","Address"],["city","City"],["state","Province / state"],["postal_code","Postal code"],["country","Country code (e.g. PK)"]].map(([k,l])=><label key={k}>{l}<input autoComplete={k==="street_1"?"billing street-address":k==="city"?"billing address-level2":k==="state"?"billing address-level1":k==="postal_code"?"billing postal-code":"billing country"} maxLength={k==="country"?2:k==="postal_code"?20:200} value={billing[k]} onChange={e=>setBilling(b=>({...b,[k]:e.target.value}))}/></label>)}</fieldset>{loaded&&<><safepay-card-atom ref={card}/><div className={challenge?"bzSafepayChallenge":"bzSafepayChallengeIdle"}><safepay-payer-auth-atom ref={payer}/></div></>}<button type="button" className="cta" disabled={!ready||busy} onClick={submit}>{label}</button><button type="button" className="secondary" disabled={checking||done.current} onClick={checkStatus}>{checking?"Checking payment…":"Check payment status"}</button><small>Sandbox test cards only. Card details are handled by Safepay’s secure components, not Buildzy.</small></section>;
}
