import React,{useState} from "react";
import BuildzyLogo from "./BuildzyLogo";
import {buildzyPalette,adminBrandKey,readAdminBrand,writeAdminBrand} from "./buildzyBrand.js";
import { Store as ShopIcon, RefreshCw, ShoppingBag, ShieldCheck } from "lucide-react";
function key(slug) {return "nw.brand-name:"+location.origin+":"+location.pathname+":"+slug;}
const logoKey=slug=>"nw.loading-logo:"+location.origin+":"+slug;
const safeLogo=raw=>typeof raw==="string"&&raw.length<=1500000&&(/^https:\/\//i.test(raw)||/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(raw))?raw:"";
export function rememberStoreLogo(slug,logo){
 if(!slug)return;
 try{sessionStorage.removeItem(logoKey(slug));const value=safeLogo(logo);if(value)sessionStorage.setItem(logoKey(slug),value);}catch{}
}
function loadingLogo(slug){
 if(!slug)return "";
 try{if(document.querySelector('meta[name="buildzy-loading-store"]')?.content===slug){const logo=safeLogo(document.querySelector('meta[name="buildzy-loading-logo"]')?.content);if(logo)return logo;}}catch{}
 try{return safeLogo(sessionStorage.getItem(logoKey(slug)));}catch{return "";}
}
const randomAxis=()=>Math.random()<0.5?"horizontal":"vertical";
function StoreLoadingLogo({src}){
 const [axis,setAxis]=useState(randomAxis),[failed,setFailed]=useState(false);
 if(!src||failed)return null;
 return <div className="storeLoadingMerchantMark"><img src={src} alt="" className={"loadingLogoFlip "+axis} onError={()=>setFailed(true)} onAnimationIteration={()=>setAxis(randomAxis())}/></div>;
}
export function rememberStoreName(slug,name) {
  if(typeof name!=="string" || !name.trim())return;
  try {sessionStorage.setItem(key(slug),name.slice(0,100));}catch{}
}
export function loadingName(slug) {
  if(!slug)return "Store Engine";
  try {const name=sessionStorage.getItem(key(slug));if(name)return name;}catch{}
  return String(slug).split("-").filter(Boolean).map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(" ") || "Store Engine";
}
// Presentation-only cache tied to the existing tab session. Never grants access.
function adminCacheContext(){
 const api=window.NW_LOCAL?.checkoutOrigin||"";
 const directory=new URL(".",location.href).pathname;
 const key=adminBrandKey(location.origin,directory,api);
 const session=api?sessionStorage.getItem("storeengine.session."+directory+"."+api+".admin"):"offline";
 // A presentation-cache identifier, not an additional copy of the bearer token.
 let hash=2166136261;for(const c of session||"")hash=Math.imul(hash^c.charCodeAt(0),16777619);
 return {key,session:session?String(hash>>>0):""};
}
export function rememberAdminBrand(brand){
 try{const {key,session}=adminCacheContext();writeAdminBrand(sessionStorage,key,session?brand:null,session);}catch{}
}
export function cachedAdminBrand(){
 try{const {key,session}=adminCacheContext();return readAdminBrand(sessionStorage,key,session);}catch{return null;}
}
export function PortalLoading({role,theme,merchant}){
 const [failed,setFailed]=useState(false);
 const admin=role==="admin",p=buildzyPalette(admin?merchant?.theme:theme);
 return <main className="buildzyLoading" aria-busy="true" style={{"--bz-a":p.a,"--bz-b":p.b,"--bz-paper":p.paper,"--bz-ink":p.ink}}>
 <div className="buildzyHalo" aria-hidden="true"/>
 <section className="buildzyLoadingCard" role="status">
 <BuildzyLogo theme={p.id} subtitle={admin?"BUSINESS WORKSPACE":"EXECUTIVE STUDIO"}/>
 {admin&&<><div className="buildzyConnector" aria-hidden="true"/><div className="buildzyMerchantMark">{merchant?.logo&&!failed?<img className="loadingLogoFlip vertical" src={merchant.logo} alt="" onError={()=>setFailed(true)}/>:merchant?.name?<span>{merchant.name.slice(0,1).toUpperCase()}</span>:<ShopIcon size={34}/>}</div><strong className="buildzyMerchantName">{merchant?.name||"Your store"}</strong></>}
 <div className="buildzyProgress" aria-hidden="true"/><p>{admin?"Preparing your store workspace":"Preparing your executive workspace"}</p>
 </section></main>;
}
export default function StoreStatus({slug, name, mode="loading", retry, detail}) {
  const title=name||loadingName(slug);
  const loading=mode==="loading", welcome=mode==="welcome";
  return <main className="storeStatus" data-mode={mode} aria-busy={loading}>
    <div className="storeStatusAmbient" aria-hidden="true"/>
    <section className="storeStatusCard" role={loading?"status":undefined}>
      <span className="storeStatusMark" aria-hidden="true">{welcome?<ShoppingBag size={35}/>:<ShopIcon size={35}/>}</span>
      {loading&&<StoreLoadingLogo key={slug} src={loadingLogo(slug)}/>}
      <div className="storeStatusName">{title}</div>
      {loading ? <><span className="storeStatusTrack" aria-hidden="true"/><p>{detail || "Preparing your shopping experience"}</p></> :
       welcome ? <><h1>Find your next favorite.</h1><p>Open a store using the link shared by its merchant.</p><small>Powered by Store Engine</small></> :
       <><h1>{mode==="maintenance"?"We’ll be back shortly":"This store is currently unavailable"}</h1><p>{mode==="maintenance"?"This store is temporarily under maintenance. Please try again shortly.":"We couldn’t open this store. Check your store link or try again shortly."}</p>
       <button type="button" className="storeStatusRetry" onClick={retry||(()=>location.reload())}><RefreshCw size={17}/> Try again</button></>}
    </section>
  </main>;
}
