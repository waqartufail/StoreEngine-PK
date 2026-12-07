import React,{useEffect,useRef,useState} from "react";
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
export default function SafepayEmbedded({session,label,onVerify,onStart}){
 const card=useRef(null),payer=useRef(null),lock=useRef(false),done=useRef(false);
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[challenge,setChallenge]=useState(false),[message,setMessage]=useState("Loading secure payment fields…");
 const [loaded,setLoaded]=useState(false);
 useEffect(()=>{let active=true;loadAtoms().then(()=>{if(active)setLoaded(true);}).catch(()=>{if(active)setMessage("Secure payment fields unavailable. Check payment status before trying again.");});return()=>{active=false;};},[]);
 const callback=useRef(onVerify);callback.current=onVerify;
 useEffect(()=>{
  if(!loaded||!card.current||!payer.current)return;
  const c=card.current,p=payer.current;
  const finish=()=>{if(done.current)return;done.current=true;setMessage("Checking payment with Safepay…");callback.current();};
  const uncertain=()=>{setChallenge(false);setBusy(true);setReady(false);setMessage("Payment result needs verification. Check payment status before attempting another payment.");};
  Object.assign(p,{environment:"sandbox",authToken:session.authToken,tracker:session.tracker,authorizationOptions:{do_capture:true,do_card_on_file:false},onPayerAuthenticationSuccess:finish,onPayerAuthenticationFrictionless:finish,onPayerAuthenticationFailure:uncertain,onPayerAuthenticationUnavailable:uncertain,onSafepayError:uncertain});
  Object.assign(c,{environment:"sandbox",authToken:session.authToken,tracker:session.tracker,validationEvent:"submit",onReady:()=>{setReady(true);setMessage("Enter your sandbox card details.");},onError:()=>{if(lock.current)uncertain();else setMessage("Secure card fields unavailable.");},onProceedToAuthentication:data=>{if(!data?.accessToken||!data?.deviceDataCollectionURL){uncertain();return;}setChallenge(true);p.deviceDataCollectionJWT=data.accessToken;p.deviceDataCollectionURL=data.deviceDataCollectionURL;}});
  return()=>{c.onReady=()=>{};c.onProceedToAuthentication=()=>{};c.onError=()=>{};p.onPayerAuthenticationSuccess=p.onPayerAuthenticationFrictionless=p.onPayerAuthenticationFailure=p.onPayerAuthenticationUnavailable=p.onSafepayError=()=>{};};
 },[loaded,session]);
 async function submit(){
  if(lock.current||!ready||!card.current)return;
  lock.current=true;setBusy(true);
  try{
   const valid=await Promise.race([card.current.fetchValidity(),new Promise((_,reject)=>setTimeout(()=>reject(Error("Validation timeout")),8000))]);
   if(!valid){lock.current=false;setBusy(false);setMessage("Check the card details.");return;}
   await onStart();setMessage("Authenticating payment…");card.current.submit();
  }catch{setReady(false);setMessage("Payment status uncertain. Check payment status before trying again.");}
 }
 return <section className="panel form bzSafepayEmbedded"><h3>Secure card payment — Safepay Sandbox</h3><p role="status">{message}</p>{loaded&&<><safepay-card-atom ref={card}/><div className={challenge?"bzSafepayChallenge":"bzSafepayChallengeIdle"}><safepay-payer-auth-atom ref={payer}/></div></>}<button type="button" className="cta" disabled={!ready||busy} onClick={submit}>{label}</button><button type="button" className="secondary" onClick={()=>callback.current()}>Check payment status</button><small>Sandbox test cards only. Card details are handled by Safepay’s secure components, not Buildzy.</small></section>;
}
