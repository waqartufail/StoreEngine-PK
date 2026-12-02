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
export default function StoreStatus({slug, name, mode="loading", retry, detail}) {
  const title=name||loadingName(slug);
  const loading=mode==="loading", welcome=mode==="welcome";
  return <main className="storeStatus" data-mode={mode} aria-busy={loading}>
    <div className="storeStatusAmbient" aria-hidden="true"/>
    <section className="storeStatusCard" role={loading?"status":undefined}>
      <span className="storeStatusMark" aria-hidden="true">{welcome?<ShoppingBag size={35}/>:<ShopIcon size={35}/>}</span>
      <div className="storeStatusName">{title}</div>
      {loading ? <><span className="storeStatusTrack" aria-hidden="true"/><p>Preparing your shopping experience</p></> :
       welcome ? <><h1>Find your next favorite.</h1><p>Open a store using the link shared by its merchant.</p><small>Powered by Store Engine</small></> :
       <><h1>This store is currently unavailable</h1><p>We couldn't open this store. Check your store link or try again shortly.</p>
       <button type="button" className="storeStatusRetry" onClick={retry||(()=>location.reload())}><RefreshCw size={17}/> Try again</button></>}
    </section>
  </main>;
}
