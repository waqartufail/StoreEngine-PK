import {brandLogoContentId,brandLogoDataUri} from "../../checkout-service/authEmailLogo.mjs";
import React,{useEffect,useState} from "react";
import {api,Message,useAction} from "./ui";
import {defaultResetTemplate,resetPlaceholders,renderResetTemplate} from "../../checkout-service/authEmailTemplate.mjs";
const path="/owner/auth-email";
export default function AuthEmailManagement(){
 const a=useAction(),[draft,D]=useState(null),[saved,S]=useState(null),[preview,P]=useState(false);
 const load=async()=>{const r=await api(path);D(r);S(r);};
 useEffect(()=>{a.run(load);},[]);
 const change=(k,v)=>D(old=>({...old,[k]:v}));
 let example=null,error="";
 if(draft)try{example=renderResetTemplate(draft,{email:"example@example.com",link:"https://example.invalid/password-reset",environment:draft.environment});}catch(e){error=e.message;}
 return <section className="panel form"><h2>Email Management</h2><p>Platform security email · Password reset. The saved template is used for every eligible Forgot Password request in this environment.</p><Message text={a.message}/>
 {!draft?<p>Loading configuration…</p>:<>
 <div className="panel"><strong>Environment: {draft.environment.toUpperCase()}</strong><p>Provider: {draft.provider} · {draft.configured?"Credentials configured (delivery not yet verified)":"Not configured"}</p><label><input type="checkbox" checked={draft.enabled} disabled={a.busy||!draft.configured&&!draft.enabled} onChange={e=>change("enabled",e.target.checked)}/> Enable password reset email delivery</label><p>Delivery is disabled until explicitly enabled and saved. Provider secrets are configured only on the Worker.</p></div>
 <form className="form" onSubmit={e=>{e.preventDefault();if(error)return;a.run(async()=>{if(draft.enabled&&!saved.enabled&&!confirm("Enable actual password reset email delivery in "+draft.environment.toUpperCase()+"?"))return;const r=await api(path,"PUT",draft);D(r);S(r);a.setMessage("Email template saved.");});}}>
 <h3>Sender and template</h3><label>Sender name<input required maxLength={80} value={draft.senderName} onChange={e=>change("senderName",e.target.value)}/></label>
 <label>Verified sender email<input type="email" value={draft.senderEmail} onChange={e=>change("senderEmail",e.target.value)}/></label>
 <label>Subject<input required maxLength={180} value={draft.subject} onChange={e=>change("subject",e.target.value)}/></label>
 <p>Available placeholders: {resetPlaceholders.join(" · ")}. Use %LOGO% as the image source to insert the original Buildzy logo.</p>
 <label>Email message (HTML)<textarea required rows={16} maxLength={28000} style={{fontFamily:"monospace",width:"100%"}} value={draft.html} onChange={e=>change("html",e.target.value)}/></label>
 <Message text={error}/><div style={{display:"flex",flexWrap:"wrap",gap:12}}><button type="submit" className="cta" disabled={a.busy||!!error}>Save template</button><button type="button" className="secondary" disabled={a.busy} onClick={()=>P(v=>!v)}>{preview?"Hide preview":"Preview email"}</button><button type="button" className="secondary" disabled={a.busy} onClick={()=>{if(confirm("Restore the default password reset template draft?"))D(old=>({...old,html:defaultResetTemplate.html,subject:defaultResetTemplate.subject,senderName:defaultResetTemplate.senderName}));}}>Restore default</button><button type="button" className="secondary" disabled={a.busy} onClick={()=>a.run(load)}>Refresh saved template</button></div>
 </form>{preview&&example&&<div className="panel"><h3>Preview — sample values only</h3><p><strong>Subject:</strong> {example.subject}</p><iframe title="Email template preview" sandbox="" referrerPolicy="no-referrer" style={{width:"100%",minHeight:600,border:"1px solid currentColor",background:"#fff"}} srcDoc={'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; form-action \'none\'">' +example.html.replaceAll("cid:"+brandLogoContentId,brandLogoDataUri)}/></div>}
 </>}
 </section>;
}
