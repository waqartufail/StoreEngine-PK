import React,{useEffect,useRef,useState} from "react";
import {UserCircle,LogIn,LogOut,PackageSearch,ShoppingBag,User,MapPin,CreditCard} from "lucide-react";
import "./storeAccountMenu.css";
export default function StoreAccountMenu({account,onMode,onSignOut,t}){
 const [open,setOpen]=useState(false),root=useRef(null),trigger=useRef(null);
 useEffect(()=>{if(!open)return;const outside=e=>{if(!root.current?.contains(e.target))setOpen(false);};const escape=e=>{if(e.key==="Escape"){setOpen(false);trigger.current?.focus();}};document.addEventListener("pointerdown",outside);document.addEventListener("keydown",escape);return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape);};},[open]);
 useEffect(()=>setOpen(false),[account]);
 const choose=mode=>{setOpen(false);onMode(mode);};
 return <div className="storeAccountMenu" ref={root}>
 {account?<><button ref={trigger} className="storeAccountTrigger" type="button" aria-label={t("My Account")} title={t("My Account")} aria-expanded={open} onClick={()=>setOpen(v=>!v)}><UserCircle size={22} aria-hidden="true"/></button>
 {open&&<div className="storeAccountDropdown">
 <button type="button" onClick={()=>choose("account")}><User size={17}/>{t("My Account")}</button>
 <button type="button" onClick={()=>choose("orders")}><ShoppingBag size={17}/>{t("My Orders")}</button>
 <button type="button" onClick={()=>choose("addresses")}><MapPin size={17}/>{t("Saved Addresses")}</button>
 <button type="button" onClick={()=>choose("payments")}><CreditCard size={17}/>{t("Payment Preferences")}</button>
 <button type="button" onClick={()=>choose("tracking")}><PackageSearch size={17}/>{t("Track Order")}</button>
 <button type="button" onClick={()=>{setOpen(false);onSignOut();}}><LogOut size={17}/>{t("Sign Out")}</button>
 </div>}</>:<button className="storeAccountTrigger" type="button" aria-label={t("Sign In")} title={t("Sign In")} onClick={()=>choose("account")}><LogIn size={19} aria-hidden="true"/><span>{t("Sign In")}</span></button>}
 </div>;
}