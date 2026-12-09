import PortalSecurity from "./PortalSecurity";
import React,{useEffect,useState} from "react";
import {UserRound,LogOut} from "lucide-react";
import {api,Field,Message,useAction} from "./ui";
import {themes} from "./themes";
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
export default function Profile({account}){
 const a=useAction(),[name,setName]=useState("");
 useEffect(()=>setName(account.profile?.name||""),[account.profile]);
 return <section className="panel form"><h2>My profile</h2><Message text={account.error||a.message}/>{account.profile&&<><form className="form" onSubmit={e=>{e.preventDefault();a.run(async()=>{account.setProfile(await api(account.path,"PUT",{name}));a.setMessage("User name updated.");});}}><Field label="User name" value={name} onChange={e=>setName(e.target.value)} required maxLength={100}/><Field label="Sign-in email" value={account.profile.email} readOnly/><button className="cta" disabled={a.busy}>Save user name</button></form><hr/><h3>Update password</h3><p>For security, use the password reset link sent to your registered email. Google-only accounts manage their Google password separately.</p><button className="secondary" disabled={a.busy} onClick={()=>a.run(async()=>{const r=await api("/auth/password-reset","POST",{email:account.profile.email});a.setMessage(r.message);})}>Send password update link</button><PortalSecurity role={account.path.startsWith("/owner/")?"owner":"admin"}/></>}</section>;
}
