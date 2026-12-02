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
 return <div className="portalAccountActions"><label>Theme<select aria-label="Theme" value={theme} disabled={a.busy} onChange={e=>{const value=e.target.value;a.run(()=>onTheme(value));}}>{themes.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label><button className="secondary" onClick={onProfile}><UserRound size={17}/>{profile?.name||"My profile"}</button><button className="secondary" onClick={logout}><LogOut size={17}/>Sign out</button><Message text={a.message}/></div>;
}
export default function Profile({account}){
 const a=useAction(),[name,setName]=useState("");
 useEffect(()=>setName(account.profile?.name||""),[account.profile]);
 return <section className="panel form"><h2>My profile</h2><Message text={account.error||a.message}/>{account.profile&&<><form className="form" onSubmit={e=>{e.preventDefault();a.run(async()=>{account.setProfile(await api(account.path,"PUT",{name}));a.setMessage("User name updated.");});}}><Field label="User name" value={name} onChange={e=>setName(e.target.value)} required maxLength={100}/><Field label="Sign-in email" value={account.profile.email} readOnly/><button className="cta" disabled={a.busy}>Save user name</button></form><hr/><h3>Update password</h3><p>For security, use the password reset link sent to your registered email. Google-only accounts manage their Google password separately.</p><button className="secondary" disabled={a.busy} onClick={()=>a.run(async()=>{const r=await api("/auth/password-reset","POST",{email:account.profile.email});a.setMessage(r.message);})}>Send password update link</button></>}</section>;
}
