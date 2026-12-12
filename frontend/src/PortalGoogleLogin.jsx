import React,{useEffect,useRef,useState} from "react";
import {api,Message,useAction} from "./ui";
import {firebaseGoogle} from "../local/checkoutClient";
import {googleIdentity} from "./CustomerFeatures";
import PortalMfaChallenge from "./PortalMfaChallenge";
export default function PortalGoogleLogin({role,onSuccess,inviteCode="",disabled=false}){
 const a=useAction(),client=useRef(null),latest=useRef(null),[ready,setReady]=useState(false),[challenge,setChallenge]=useState(null),[error,setError]=useState("");
 latest.current={onSuccess,inviteCode};
 const active=useRef(false);
 useEffect(()=>{active.current=true;setReady(false);let live=true;
 async function mount(){const {clientId}=await api("/auth/owner/google");if(!clientId)throw Error("Google sign-in is not configured for this environment.");await googleIdentity();if(!live)return;const oauth=window.google?.accounts?.oauth2;if(!oauth)throw Error("Google sign-in unavailable.");client.current=oauth.initTokenClient({client_id:clientId,scope:"openid email profile",callback:response=>{if(!live)return;if(response.error||!response.access_token){setError("Google sign-in was not completed.");return;}a.run(async()=>{setError("");const firebaseIdToken=await firebaseGoogle(response.access_token);if(!live)return;const result=await api("/auth/"+role+"/login","POST",{firebaseIdToken,...(role==="admin"?{inviteCode:latest.current.inviteCode.trim()}:{})});if(!live)return;if(result?.mfaRequired){setChallenge(result);return;}await latest.current.onSuccess();});},error_callback:()=>{if(live)setError("Google sign-in was not completed.");}});setReady(true);}
 mount().catch(e=>{if(live)setError(e.message);});return()=>{live=false;active.current=false;client.current=null;};
 },[role]);
 return <div className="execGoogle form"><Message text={error||a.message}/>{challenge?<PortalMfaChallenge role={role} challenge={challenge} onSuccess={async()=>{setChallenge(null);await latest.current.onSuccess();}} onCancel={()=>setChallenge(null)}/>:<button type="button" className="secondary" disabled={disabled||a.busy||!ready} onClick={()=>(()=>{try{setError("");client.current?.requestAccessToken({prompt:"select_account"});}catch{setError("Google sign-in popup could not open. Check your browser popup settings.");}})()}>Continue with Google</button>}{role==="admin"&&<small>Use your registered Admin or staff email. Invited staff must enter their invitation code before the first sign-in.</small>}</div>;
}
