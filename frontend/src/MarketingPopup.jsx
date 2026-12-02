import React, {useEffect,useRef} from "react";
import {link} from "./navigation";
export default function MarketingPopup({campaign,slug,page,pageKey,onCoupon}) {
  const dialog=useRef(null), shown=useRef("");
  const selected=campaign?.enabled && campaign.pages?.includes(page) && !window.NW_LOCAL?.preview;
  const key="nw.campaign."+slug+"."+campaign?.version;
  useEffect(()=>{
    const node=dialog.current;
    if (!selected || !node) { if(node?.open)node.close(); return; }
    const visit=key+":"+page+":"+pageKey;
    if(shown.current===visit)return;
    if(campaign.frequency==="session"){try{if(sessionStorage.getItem(key))return;}catch{}}
    const timer=setTimeout(()=>{
      if(!node.isConnected || node.open)return;
      try{node.showModal();}catch{return;}
      shown.current=visit;
      if(campaign.frequency==="session")try{sessionStorage.setItem(key,"1");}catch{}
    },700);
    return ()=>clearTimeout(timer);
  },[selected,key,page,pageKey,campaign?.frequency]);
  if(!campaign?.enabled)return null;
  return <dialog ref={dialog} className="campaignPopup" aria-label={campaign.title||"Store promotion"} onClick={e=>{if(e.target===dialog.current)dialog.current.close();}}>
    <div className="campaignInner"><button type="button" className="campaignClose" aria-label="Close promotion" onClick={()=>dialog.current.close()}>×</button>
      {campaign.image && <img src={campaign.image} alt="Promotion" referrerPolicy="no-referrer"/>}
      <div className="campaignCopy"><small>EXCLUSIVE OFFER</small><h2>{campaign.title}</h2><p>{campaign.message}</p>
      {campaign.coupon && <strong className="campaignCode">{campaign.coupon}</strong>}
      <button type="button" className="cta" onClick={()=>{dialog.current.close();if(campaign.coupon){onCoupon(campaign.coupon);return;}if(page==="product")location.assign(link("/store/"+slug));else if(page==="home")document.getElementById("catalog")?.scrollIntoView({behavior:"smooth"});}}>{campaign.button||"Shop now"}</button></div>
    </div>
  </dialog>;
}
