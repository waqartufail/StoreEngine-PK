import React,{useEffect,useState} from "react";import {api,Message,useAction} from "./ui";
let prompt=null;const change=()=>window.dispatchEvent(new Event("buildzy-install-state"));
if(typeof window!=="undefined"){window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();prompt=e;change();});window.addEventListener("appinstalled",()=>{prompt=null;change();});}
const platform=()=>/^(storeengine-dev-web|storeengine-qa-web|storeenginepk)\.pages\.dev$/.test(location.hostname);
const installed=()=>window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
function eligible(role){return location.protocol==="https:"&&!window.NW_LOCAL?.preview&&(platform()||role==="store"&&window.NW_LOCAL?.fixedDomain===true);}
function setup(role,slug,market){
 if(!eligible(role)||role==="store"&&!/^[a-z0-9-]{1,100}$/.test(slug||""))return;
 const q=new URLSearchParams({role});if(role==="store"){q.set("store",slug);if(/^[A-Z]{2}$/.test(market||""))q.set("market",market);}
 let link=document.querySelector('link[rel="manifest"]');if(!link){link=document.createElement("link");link.rel="manifest";document.head.append(link);}const href="/buildzy-mobile.webmanifest?"+q.toString();if(link.getAttribute("href")!==href){if(link.getAttribute("href")){prompt=null;change();}link.setAttribute("href",href);}
 if(!document.querySelector('link[rel="apple-touch-icon"]')){const icon=document.createElement("link");icon.rel="apple-touch-icon";icon.href="/buildzy-mobile-192.png";document.head.append(icon);}
 if("serviceWorker" in navigator)navigator.serviceWorker.register("/buildzy-mobile-sw.js",{scope:"/",updateViaCache:"none"}).catch(()=>{});
}
export function MobileAppControl({role,slug,market,always=false}){
 const [state,S]=useState(()=>({online:navigator.onLine,installed:installed(),prompt:!!prompt})),[help,H]=useState(false);
 const allowed=eligible(role);useEffect(()=>{if(!allowed)return;setup(role,slug,market);const update=()=>S({online:navigator.onLine,installed:installed(),prompt:!!prompt});for(const e of ["online","offline","buildzy-install-state","focus"])window.addEventListener(e,update);update();return()=>{for(const e of ["online","offline","buildzy-install-state","focus"])window.removeEventListener(e,update);};},[role,slug,market,allowed]);
 if(!allowed)return null;
 const install=async()=>{if(prompt){const p=prompt;prompt=null;change();try{await p.prompt();await p.userChoice;}catch{H(true);}}else H(v=>!v);};
 return <div className="bzMobileControl">{!state.online&&<span role="status">Offline — reconnect before payments</span>}{!state.installed&&(always||state.prompt||/Android|iPhone|iPad/i.test(navigator.userAgent))&&<button type="button" className="secondary" onClick={install}>Install app</button>}{help&&<section className="bzMobileHelp" role="dialog" aria-label="Install mobile app"><p>Android / Chrome: open browser menu and choose Install app or Add to Home screen. iPhone / Safari: Share → Add to Home Screen. Use a regular browser, not an in-app webview.</p><button type="button" onClick={()=>H(false)}>Close</button></section>}</div>;
}
export function MobileAppSettings(){
 const a=useAction(),[p,P]=useState(null);const load=async()=>P(await api("/admin/mobile-app"));useEffect(()=>{a.run(load);},[]);
 return <section className="panel form"><h2>Mobile App</h2><p>Install Buildzy Merchant on your device and offer customers an installable store app. Both use your live store, staff permissions and secure checkout.</p><Message text={a.message}/><MobileAppControl role="admin" always/>{p&&<><h3>Customer storefront app</h3><label className="check"><input type="checkbox" checked={p.enabled} onChange={e=>P({...p,enabled:e.target.checked})}/> Enable customer app installation</label><label>App name (blank uses store name)<input maxLength={80} value={p.name} onChange={e=>P({...p,name:e.target.value})}/></label><label>Short name<input maxLength={24} value={p.shortName} onChange={e=>P({...p,shortName:e.target.value})}/></label>{[["themeColor","Theme color"],["backgroundColor","Background color"]].map(([k,label])=><label key={k}>{label}<div className="actions"><input maxLength={7} value={p[k]} onChange={e=>P({...p,[k]:e.target.value})}/><input type="color" value={/^#[0-9a-f]{6}$/i.test(p[k])?p[k]:"#ffffff"} onChange={e=>P({...p,[k]:e.target.value})}/></div></label>)}<button type="button" disabled={a.busy} onClick={()=>a.run(async()=>{P(await api("/admin/mobile-app","PUT",p));a.setMessage("Mobile settings saved.");})}>Save mobile app settings</button></>}<p>App opens live content. Offline checkout, payment and POS are not supported. The current release uses a standard Buildzy icon. App-store distribution requires a separate native package and signing.</p></section>;
}

export function MobileQuickNavigation({active,go}){return <nav className="bzMobileQuickNavigation" aria-label="Mobile quick navigation">{[["dashboard","Home"],["orders","Orders"],["products","Products"],["pos","POS"],["mobileApp","App"]].map(([id,label])=><button key={id} type="button" aria-current={active===id?"page":undefined} onClick={()=>go(id)}>{label}</button>)}</nav>;}
