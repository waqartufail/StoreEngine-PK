import React from "react";
import { Store as ShopIcon, RefreshCw, ShoppingBag, ShieldCheck } from "lucide-react";
function key(slug) {return "nw.brand-name:"+location.origin+":"+location.pathname+":"+slug;}
export function rememberStoreName(slug,name) {
  if(typeof name!=="string" || !name.trim())return;
  try {sessionStorage.setItem(key(slug),name.slice(0,100));}catch{}
}
export function loadingName(slug) {
  if(!slug)return "Store Engine";
  try {const name=sessionStorage.getItem(key(slug));if(name)return name;}catch{}
  return String(slug).split("-").filter(Boolean).map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(" ") || "Store Engine";
}
// Tab-scoped, presentation-only cache. Never used as proof of authorization.
function adminNameKey(){return "nw.admin.loading-name:"+location.origin+":"+new URL(".",location.href).pathname+":"+(window.NW_LOCAL?.checkoutOrigin||"local");}
export function rememberAdminName(name){
  try{if(typeof name==="string"&&name.trim())sessionStorage.setItem(adminNameKey(),name.slice(0,100));else sessionStorage.removeItem(adminNameKey());}catch{}
}
export function cachedAdminName(){
  try{
    const origin=window.NW_LOCAL?.checkoutOrigin;
    const directory=new URL(".",location.href).pathname;
    if(origin&&!sessionStorage.getItem("storeengine.session."+directory+"."+origin+".admin"))return "";
    return sessionStorage.getItem(adminNameKey())||"";
  }catch{return "";}
}
export default function StoreStatus({slug, name, mode="loading", retry, detail}) {
  const title=name||loadingName(slug);
  const loading=mode==="loading", welcome=mode==="welcome";
  return <main className="storeStatus" data-mode={mode} aria-busy={loading}>
    <div className="storeStatusAmbient" aria-hidden="true"/>
    <section className="storeStatusCard" role={loading?"status":undefined}>
      <span className="storeStatusMark" aria-hidden="true">{welcome?<ShoppingBag size={35}/>:<ShopIcon size={35}/>}</span>
      <div className="storeStatusName">{title}</div>
      {loading ? <><span className="storeStatusTrack" aria-hidden="true"/><p>{detail || "Preparing your shopping experience"}</p></> :
       welcome ? <><h1>Find your next favorite.</h1><p>Open a store using the link shared by its merchant.</p><small>Powered by Store Engine</small></> :
       <><h1>This store is currently unavailable</h1><p>We couldn't open this store. Check your store link or try again shortly.</p>
       <button type="button" className="storeStatusRetry" onClick={retry||(()=>location.reload())}><RefreshCw size={17}/> Try again</button></>}
    </section>
  </main>;
}
