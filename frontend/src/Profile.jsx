import CertificateDocumentPage from "./CertificateDocumentPage";
import PortalSecurity from "./PortalSecurity";
import React,{useEffect,useState,useRef} from "react";
import {UserRound,LogOut,Download} from "lucide-react";
import {api,Field,Message,useAction} from "./ui";
import {themes} from "./themes";
import CertificateDesign from "./CertificateDesign";
import {certificationCatalog} from "../../checkout-service/manualCertification.mjs";
import {renderCertificatePdf,downloadCertificatePdf} from "./certificatePdfRenderer.mjs";
import "./certificateDocument.css";
export function useProfile(role){
 const [profile,setProfile]=useState(null),[error,setError]=useState("");
 const path=role==="owner"?"/owner/profile":"/admin/profile";
 useEffect(()=>{let live=true;api(path).then(p=>{if(live)setProfile(p)}).catch(e=>{if(live)setError(e.message)});return()=>{live=false}},[path]);
 return {profile,error,path,setProfile};
}
export function PortalActions({theme,onTheme,profile,onProfile,logout}){
 const a=useAction();
 const [open,setOpen]=useState(false);
 const selected=themes.find(t=>t.id===theme)||themes[0];
 const swatches=t=><span className="portalThemeSwatches" aria-hidden="true">{t.colors.map((color,i)=><i key={i} style={{background:color}}/>)}</span>;
 return <div className="portalAccountActions">
   <div className="portalThemePicker" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}} onKeyDown={e=>{if(e.key==="Escape"){setOpen(false);e.currentTarget.querySelector(".portalThemeTrigger")?.focus();}}}>
     <button type="button" className="secondary portalThemeTrigger" aria-label={"Theme: "+selected.name} aria-expanded={open} aria-controls="portal-theme-options" disabled={a.busy} onClick={()=>setOpen(v=>!v)}><span>{selected.name}</span>{swatches(selected)}<span aria-hidden="true">▾</span></button>
     {open&&<div className="portalThemeOptions" id="portal-theme-options" role="group" aria-label="Choose theme">{themes.map(t=><button type="button" key={t.id} aria-pressed={t.id===theme} onClick={()=>{setOpen(false);a.run(()=>onTheme(t.id));}}><span>{t.name}</span>{swatches(t)}</button>)}</div>}
   </div>
   <a className="portalAccountLink" href="#profile" onClick={e=>{e.preventDefault();onProfile();}}>{profile?.name||profile?.email||"Account"}</a>
   <span className="portalAccountDivider" aria-hidden="true">|</span>
   <a className="portalAccountLink" href="#sign-out" onClick={e=>{e.preventDefault();logout();}}>Sign out</a>
   <Message text={a.message}/>
 </div>;
}
function IssuedCertificates(){
 const [rows,setRows]=useState(null),[error,setError]=useState(""),[record,setRecord]=useState(null),[busy,setBusy]=useState("");
 const paper=useRef(null),epoch=useRef(0);
 const documentPath=id=>"/admin/certificate-document?"+new URLSearchParams({id});
 async function start(id){const run=++epoch.current;setBusy(id);setError("");try{const data=await api(documentPath(id));if(run!==epoch.current)return;if(data.id!==id||!certificationCatalog.some(p=>p.key===data.policyKey))throw Error("Invalid certificate.");setRecord(data);}catch(e){if(run===epoch.current){setError(e.message);setBusy("");}}}
 useEffect(()=>{if(!record)return;const run=epoch.current; (async()=>{try{const latest=await api(documentPath(record.id));if(JSON.stringify(latest)!==JSON.stringify(record))throw Error("Certificate changed.");if(run!==epoch.current)return;const images=Array.from(paper.current?.querySelectorAll("img")||[]);await Promise.all(images.map(img=>img.decode()));await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));if(run!==epoch.current)return;const pdf=await renderCertificatePdf(latest,paper.current);const confirmed=await api(documentPath(record.id));if(run!==epoch.current)return;if(JSON.stringify(confirmed)!==JSON.stringify(latest))throw Error("Certificate changed.");downloadCertificatePdf(pdf,confirmed);}catch(e){if(run===epoch.current)setError(e.message);}finally{if(run===epoch.current){setRecord(null);setBusy("");}}})();},[record]);
 useEffect(()=>{let active=true;const lost=()=>{active=false;++epoch.current;setRecord(null);setBusy("");setRows([]);setError("Sign in again.");};window.addEventListener("access-lost",lost);api("/admin/certification-status").then(data=>{if(active)setRows((data.issued||[]).filter(r=>!r.revoked_at));}).catch(e=>{if(active)setError(e.message)});return()=>{active=false;++epoch.current;window.removeEventListener("access-lost",lost)}},[]);
 return <section role="tabpanel" aria-label="Certificates"><Message text={error}/>{!rows&&!error&&<p>Loading certificates…</p>}{rows?.length===0&&<p>No certificates achieved yet.</p>}{rows?.map(r=><div key={r.id} className="profileCertificateRow"><a href={location.pathname+"?"+new URLSearchParams({certificateDocument:"1",id:r.id,fromProfile:"1"})}>{r.title}{r.provider?" — "+r.provider:""}</a><button type="button" className="secondary" disabled={!!busy} onClick={()=>start(r.id)}><Download size={16}/> {busy===r.id?"Downloading…":"Download"}</button></div>)}{record&&<div ref={paper} aria-hidden="true" className="profileCertificateRender"><CertificateDesign policy={certificationCatalog.find(p=>p.key===record.policyKey)} provider={record.provider} recipient={record.recipient} store={record.store} environment={record.environment} language={record.language} documentRecord={record}/></div>}</section>;
}
export default function Profile({account,certificateDetail=false}){
 const a=useAction(),[name,setName]=useState(""),[tab,setTab]=useState(certificateDetail||new URLSearchParams(location.search).get("certificateList")==="1"?"certificates":"details");
 const admin=account.path.startsWith("/admin/");
 const allowed=account.profile?.certificateAccess===true;
 useEffect(()=>setName(account.profile?.name||""),[account.profile]);
 if(admin&&certificateDetail)return <section className="panel form" aria-label="Certificate details">{account.error?<Message text={account.error}/>:!account.profile?<p role="status">Loading certificate access…</p>:allowed?<CertificateDocumentPage embedded/>:<p>Certificates are disabled for your current package.</p>}</section>;
 return <div className="bzDesignerTabFrame bzHasAttachedTabs"><div className="bzAttachedTabs" role="tablist" aria-label="My profile"><button type="button" role="tab" aria-selected={tab==="details"} onClick={()=>{if(certificateDetail)location.assign(location.pathname+"#profile");else setTab("details");}}>Profile</button>{admin&&<button type="button" role="tab" aria-selected={tab==="certificates"} onClick={()=>{if(certificateDetail)location.assign(location.pathname+"?certificateList=1#profile");else setTab("certificates");}}>Certificate</button>}</div><section className="panel adminDesignerLayout form" role="tabpanel">{admin&&tab==="certificates"?(allowed?(certificateDetail?<CertificateDocumentPage embedded/>:<IssuedCertificates/>):<p>Certificates are disabled for your current package. Your saved learning progress is retained.</p>):<><Message text={account.error||a.message}/>{account.profile&&<><form className="form" onSubmit={e=>{e.preventDefault();a.run(async()=>{account.setProfile(await api(account.path,"PUT",{name,...(!admin?{expectedName:account.profile?.name}:{})}));a.setMessage("User name updated.");});}}><Field label="User name" value={name} onChange={e=>setName(e.target.value)} required maxLength={100}/><Field label="Sign-in email" value={account.profile.email} readOnly/><button className="cta" disabled={a.busy}>Save user name</button></form><hr/><h3>Update password</h3><p>For security, use the password reset link sent to your registered email. Google-only accounts manage their Google password separately.</p><button className="secondary" disabled={a.busy} onClick={()=>a.run(async()=>{const r=await api("/auth/password-reset","POST",{email:account.profile.email});a.setMessage(r.message);})}>Send password update link</button><PortalSecurity role={account.path.startsWith("/owner/")?"owner":"admin"}/></>}</>}</section></div>;
}
