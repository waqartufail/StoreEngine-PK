import React,{useState} from "react";
import {Field,Message,useAction} from "./ui";
import {sendPasswordReset} from "../local/checkoutClient";
export default function PasswordRecovery({initialEmail="",onBack}){
 const [email,setEmail]=useState(initialEmail),[sent,setSent]=useState(false),a=useAction();
 return <form className="form" onSubmit={e=>{e.preventDefault();a.run(async()=>{const result=await sendPasswordReset(email);setSent(true);a.setMessage(result.message);});}}>
 <h3>Forgot password?</h3><p>Enter your registered email. Follow the secure link in your inbox to choose a new password.</p>
 <Field label="Registered email" type="email" autoComplete="email" required value={email} onChange={e=>{setEmail(e.target.value);setSent(false);}}/>
 <Message text={a.message}/><button className="cta" disabled={a.busy||sent}>{a.busy?"Sending…":sent?"Reset request submitted":"Send reset link"}</button>
 <button className="secondary" type="button" onClick={onBack}>Back to sign in</button></form>;
}
