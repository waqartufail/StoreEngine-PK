import {brandLogoContentId,brandLogoDataUri} from "../../checkout-service/authEmailLogo.mjs";
import React,{useEffect,useState} from "react";
import {Globe2,Mail,ShieldCheck,CheckCircle2,AlertCircle,Power,Code2} from "lucide-react";
import "./authEmailManagement.css";
import {api,Message,useAction} from "./ui";
import {defaultResetTemplate,resetPlaceholders,renderResetTemplate} from "../../checkout-service/authEmailTemplate.mjs";
const path="/owner/auth-email";
function ProviderLogo({provider}){return provider==="firebase"?<svg aria-hidden="true" width="25" height="25" viewBox="0 0 32 32"><path fill="#FFA000" d="M3 24 7 2 18 22Z"/><path fill="#F57C00" d="m8 22 9-17 8 19Z"/><path fill="#FFCA28" d="M3 24 27 9 30 25 16 32Z"/></svg>:provider==="resend"?<svg aria-hidden="true" width="25" height="25" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#171717"/><path fill="white" d="M9 6h8c6 0 9 3 9 7 0 4-2 6-6 7l7 7h-7l-7-8v8H9zm4 5v5h4c3 0 4-1 4-3s-1-2-4-2z"/></svg>:<Mail size={22} aria-hidden="true"/>;}
export default function AuthEmailManagement(){
 const a=useAction(),[draft,D]=useState(null),[saved,S]=useState(null),[preview,P]=useState(false);
 const load=async()=>{const r=await api(path);D(r);S(r);};
 useEffect(()=>{a.run(load);},[]);
 const change=(k,v)=>D(old=>({...old,[k]:v}));
 const toggle=(k,v)=>D(old=>{const next={...old,firebaseEnabled:k==="firebaseEnabled"&&v,resendEnabled:k==="resendEnabled"&&v};next.enabled=next.firebaseEnabled||next.resendEnabled;next.primaryProvider=next.firebaseEnabled?"firebase":next.resendEnabled?"resend":"none";return next;});
 const selectedConfigured=draft?.primaryProvider==="firebase"?draft.firebaseConfigured:draft?.primaryProvider==="resend"?draft.resendConfigured:draft?.configured;
 const save=async(syncTemplate=false)=>{if(draft.enabled&&(!saved.enabled||draft.primaryProvider!==saved.primaryProvider)&&!confirm("Enable actual password reset email delivery in "+draft.environment.toUpperCase()+"?"))return;const r=await api(path,"PUT",{...draft,syncTemplate});D(r);S(r);a.setMessage(r.firebaseSyncStatus==="failed"&&syncTemplate?"Provider and template saved locally. Firebase sync failed: "+r.firebaseSyncError:"Email template saved.");};
 let example=null,error="";
 if(draft)try{example=renderResetTemplate({...draft,enabled:!!draft.resendEnabled},{email:"example@example.com",link:"https://example.invalid/password-reset",environment:draft.environment});}catch(e){error=e.message;}
 return <section className="panel form bzAuthEmailManagement"><h2>Email Management</h2><p>Platform security email · Password reset. The saved template is used for every eligible Forgot Password request in this environment.</p><Message text={a.message}/>
 {!draft?<p>Loading configuration…</p>:<>
 <div className="bzAuthEmailEnvironment" aria-label="Email environment and delivery">
 <div className="bzAuthEmailMetrics">
  <div className="bzAuthEmailMetric"><span className="bzAuthEmailLabel">Environment</span><strong className="bzAuthEmailValue"><span className="bzAuthEmailEnvBadge">{draft.environment.toUpperCase()}</span><Globe2 size={23} aria-hidden="true"/></strong></div>
  <div className="bzAuthEmailMetric"><span className="bzAuthEmailLabel">Email Provider</span><strong className="bzAuthEmailValue"><span>{draft.primaryProvider==="firebase"?"Firebase":draft.primaryProvider==="resend"?"Resend":"Disabled"}</span><ProviderLogo provider={draft.primaryProvider}/></strong></div>
  <div className="bzAuthEmailMetric"><span className="bzAuthEmailLabel">Credentials</span><strong className="bzAuthEmailValue bzAuthEmailStatus" data-state={selectedConfigured?"ready":"missing"}><span>{selectedConfigured?"Configured":"Not configured"}</span>{selectedConfigured?<CheckCircle2 size={23} aria-hidden="true"/>:<AlertCircle size={23} aria-hidden="true"/>}</strong></div>
  <div className="bzAuthEmailMetric"><span className="bzAuthEmailLabel">Delivery status</span><strong className="bzAuthEmailValue bzAuthEmailStatus" data-state={draft.enabled?"ready":"off"}><span>{draft.enabled?"Enabled":"Disabled"}</span><Power size={23} aria-hidden="true"/></strong></div>
 </div>
 <div className="bzAuthEmailDelivery">
  <label className="bzAuthEmailToggle"><input type="checkbox" checked={!!draft.firebaseEnabled} disabled={a.busy||!draft.firebaseConfigured&&!draft.firebaseEnabled} onChange={e=>toggle("firebaseEnabled",e.target.checked)}/><span>Enable Firebase Email · {draft.firebaseConfigured?"Credentials configured":"Not configured"}</span></label>
  <label className="bzAuthEmailToggle"><input type="checkbox" checked={!!draft.resendEnabled} disabled={a.busy||!draft.resendConfigured&&!draft.resendEnabled} onChange={e=>toggle("resendEnabled",e.target.checked)}/><span>Enable Resend Email · {draft.resendConfigured?"Credentials configured":"Not configured"}</span></label>
  {draft.firebaseEnabled&&<p>Firebase uses its managed sender. Save Provider enables delivery independently. Save & Sync Template attempts to apply the master template without the inline logo attachment.</p>}
  {(draft.firebaseEnabled!==saved.firebaseEnabled||draft.resendEnabled!==saved.resendEnabled||draft.primaryProvider!==saved.primaryProvider)&&<span className="bzAuthEmailPending" role="status">Unsaved provider change</span>}
 </div>
 <p className="bzAuthEmailHint" data-state={draft.configured?"ready":"missing"}>{draft.configured?<ShieldCheck size={17} aria-hidden="true"/>:<AlertCircle size={17} aria-hidden="true"/>}<span>{draft.configured?"Credentials are configured; live delivery is not verified. Save template to apply any delivery change.":"Configure the Firebase service account and Resend API key as Worker secrets, then refresh the saved template. Delivery cannot be enabled until credentials are configured."}</span></p>
 </div>
 <form className="form" onSubmit={e=>{e.preventDefault();if(error)return;a.run(()=>save(false));}}>
 <h3>Sender and template</h3><label>Sender name<input required maxLength={80} value={draft.senderName} onChange={e=>change("senderName",e.target.value)}/></label>
 <label>Resend verified sender email<input type="email" value={draft.senderEmail} onChange={e=>change("senderEmail",e.target.value)}/></label>
 <label>Subject<input required maxLength={180} value={draft.subject} onChange={e=>change("subject",e.target.value)}/></label>
 <section className="bzAuthEmailVariables" aria-labelledby="bzAuthEmailVariablesHeading">
  <div className="bzAuthEmailVariablesTitle"><span className="bzAuthEmailVariablesIcon"><Code2 size={20} aria-hidden="true"/></span><div><h4 id="bzAuthEmailVariablesHeading">Available placeholders</h4><p>Personalize your email with values inserted automatically when it is sent.</p></div></div>
  <div className="bzAuthEmailVariableGrid">{resetPlaceholders.filter(value=>value!=="%LOGO%").map(value=><div className="bzAuthEmailVariable" key={value}><code>{value}</code><span>{({"%APP_NAME%":"Application name","%EMAIL%":"Recipient email","%LINK%":"Secure reset link","%ENVIRONMENT%":"Current environment"})[value]||"Dynamic value"}</span></div>)}</div>
  <div className="bzAuthEmailLogoOption"><div className="bzAuthEmailLogoPreview"><img src={brandLogoDataUri} alt="Buildzy logo" width="44" height="44"/></div><div><strong>Original Buildzy logo</strong><p>Use <code>%LOGO%</code> as the image source in your email template.</p></div><code className="bzAuthEmailLogoToken">%LOGO%</code></div>
 </section>
 <label>Email message (HTML)<textarea required rows={16} maxLength={28000} style={{fontFamily:"monospace",width:"100%"}} value={draft.html} onChange={e=>change("html",e.target.value)}/></label>
 {draft.firebaseEnabled&&<p role="status">Firebase template synchronization: {saved.firebaseSyncStatus||"pending"} {saved.firebaseSyncError||""}</p>}
 <Message text={error}/><div style={{display:"flex",flexWrap:"wrap",gap:12}}><button type="submit" className="cta" disabled={a.busy||!!error}>Save template</button>{draft.firebaseEnabled&&<><button type="button" className="secondary" disabled={a.busy||!!error} onClick={()=>a.run(()=>save(false))}>Save Provider</button><button type="button" className="cta" disabled={a.busy||!!error} onClick={()=>a.run(()=>save(true))}>Save &amp; Sync Template</button></>}<button type="button" className="secondary" disabled={a.busy} onClick={()=>P(v=>!v)}>{preview?"Hide preview":"Preview email"}</button><button type="button" className="secondary" disabled={a.busy} onClick={()=>{if(confirm("Restore the default password reset template draft?"))D(old=>({...old,html:defaultResetTemplate.html,subject:defaultResetTemplate.subject,senderName:defaultResetTemplate.senderName}));}}>Restore default</button><button type="button" className="secondary" disabled={a.busy} onClick={()=>a.run(load)}>Refresh saved template</button></div>
 </form>{preview&&example&&<div className="panel"><h3>Preview — sample values only</h3><p><strong>Subject:</strong> {example.subject}</p><iframe title="Email template preview" sandbox="" referrerPolicy="no-referrer" style={{width:"100%",minHeight:600,border:"1px solid currentColor",background:"#fff"}} srcDoc={'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; form-action \'none\'">' +example.html.replaceAll("cid:"+brandLogoContentId,brandLogoDataUri)}/></div>}
 </>}
 </section>;
}
