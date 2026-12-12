const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");
export function trustedGoogleOrigin(value){try{const u=new URL(value);return u.origin===value&&u.protocol==="https:"&&/^(storeengine-dev-web|storeengine-qa-web|storeenginepk)\.pages\.dev$/.test(u.hostname)?u.origin:null;}catch{return null;}}
export function openCustomerGoogle({origin,slug,request,onSuccess,onError}){
 const gateway=trustedGoogleOrigin(origin);
 if(!gateway||!/^[a-z0-9-]{1,100}$/.test(slug)){onError("Platform Google authentication is not configured.");return ()=>{};}
 const state=random(),verifier=random(),target=new URL("/customer-google-auth",gateway);
 target.searchParams.set("store",slug);target.searchParams.set("origin",location.origin);target.hash=state;
 let popup=null,closed=false,redeeming=false,timer,expiry;
 function cleanup(){if(closed)return;closed=true;window.removeEventListener("message",receive);clearInterval(timer);clearTimeout(expiry);try{popup?.close();}catch{}}
 function fail(message){cleanup();onError(message);}
 async function receive(e){
  if(closed||e.origin!==gateway||e.source!==popup||e.data?.state!==state)return;
  if(e.data.type==="buildzy-google-ready"){popup.postMessage({type:"buildzy-google-init",state,verifier},gateway);return;}
  if(e.data.type==="buildzy-google-cancel"){fail("Google sign-in cancelled.");return;}
  if(e.data.type!=="buildzy-google-complete"||redeeming||!/^[a-f0-9]{64}$/.test(e.data.code||""))return;
  redeeming=true;try{const result=await request("/stores/"+slug+"/customer/google-handoff","POST",{operation:"redeem",origin:location.origin,verifier,code:e.data.code});if(!result?.firebaseIdToken)throw Error("Google sign-in verification failed.");if(!closed)await onSuccess(result.firebaseIdToken);}catch(e){if(!closed)onError(e.message||"Google sign-in failed.");}finally{cleanup();}
 }
 window.addEventListener("message",receive);
 try{popup=window.open(target.href,"_blank","popup,width=480,height=650");}catch{}
 if(!popup){fail("Allow popups to continue with Google.");return cleanup;}
 let missed=0;timer=setInterval(()=>{if(redeeming)return;if(popup.closed){if(++missed>=3)fail("Google sign-in window closed. Try again.");}else missed=0;},500);
 expiry=setTimeout(()=>fail("Google sign-in expired. Please try again."),300000);
 return cleanup;
}
