import React,{useState,useEffect,useRef} from "react";
import {Field,Message,useAction} from "./ui";
import {sendPasswordReset} from "../local/checkoutClient";
export default function PasswordRecovery({initialEmail="",onBack}){
 const [email,setEmail]=useState(initialEmail),[sent,setSent]=useState(false),[until,U]=useState(0),[now,N]=useState(Date.now()),a=useAction(),pending=useRef(false);
 useEffect(()=>{if(!until)return;const t=setInterval(()=>N(Date.now()),1000);return()=>clearInterval(t);},[until]);
 const remaining=Math.max(0,Math.ceil((until-now)/1000));
 return <form className="form" onSubmit={e=>{e.preventDefault();if(pending.current||remaining)return;pending.current=true;a.run(async()=>{try{const result=await sendPasswordReset(email);setSent(true);a.setMessage(result.message);}finally{const t=Date.now();N(t);U(t+60000);pending.current=false;}});}}>
 <h3>Forgot password?</h3><p>Enter your registered email. Follow the secure link in your inbox to choose a new password.</p>
 <Field label="Registered email" type="email" autoComplete="email" required maxLength={254} disabled={a.busy} value={email} onChange={e=>{setEmail(e.target.value);setSent(false);a.setMessage("");}}/>
 <Message text={a.message}/>{sent&&<p role="status">Check your spam folder. If you normally use Google, you can also return to sign in with Google.</p>}
 <button className="cta" disabled={a.busy||remaining>0}>{a.busy?"Sending…":remaining?"Try again in "+remaining+"s":sent?"Resend reset link":"Send reset link"}</button>
 <button className="secondary" type="button" onClick={onBack} disabled={a.busy}>Back to sign in</button></form>;
}
