import React, {useEffect,useRef} from "react";
import {link} from "./navigation";
import PromotionArtwork from "./PromotionArtwork";
export default function MarketingPopup({campaign,slug,page,pageKey,onCoupon,suspended=false}) {
  const dialog=useRef(null), shown=useRef("");
  const selected=campaign?.enabled && campaign.pages?.includes(page) && !window.NW_LOCAL?.preview;
  const key="nw.campaign."+slug+"."+campaign?.version;
  useEffect(()=>{
    const node=dialog.current;
    if (!selected || !node) { if(node?.open)node.close(); shown.current=""; return; }
    if(suspended){if(node.open)node.close();return;}
    const visit=key+":"+page+":"+pageKey;
    if(shown.current===visit)return;
    if(campaign.frequency==="session"){try{if(sessionStorage.getItem(key))return;}catch{}}
    let timer;
    const attempt=()=>{
      if(!node.isConnected || node.open)return;
      if(document.querySelector("dialog[open]")){timer=setTimeout(attempt,300);return;}
      try{node.showModal();}catch{return;}
      shown.current=visit;
      if(campaign.frequency==="session")try{sessionStorage.setItem(key,"1");}catch{}
    };
    timer=setTimeout(attempt,700);
    return ()=>clearTimeout(timer);
  },[selected,key,page,pageKey,campaign?.frequency,suspended]);
  if(!campaign?.enabled)return null;
  return <dialog ref={dialog} className="campaignPopup" aria-label={campaign.title||"Store promotion"} onClick={e=>{if(e.target===dialog.current)dialog.current.close();}}>
    <PromotionArtwork campaign={campaign} onClose={()=>dialog.current.close()} onAction={()=>{dialog.current.close();if(campaign.coupon){onCoupon(campaign.coupon);return;}if(page==="product")location.assign(link("/store/"+slug));else if(page==="home")document.getElementById("catalog")?.scrollIntoView({behavior:"smooth"});}}/>
  </dialog>;
}
