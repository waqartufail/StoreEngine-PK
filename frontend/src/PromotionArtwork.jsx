import React from "react";
import { designStyle, getDesign, modeOf } from "./promotionDesign.js";
export default function PromotionArtwork({campaign,onAction,onClose,preview=false}){
  const design=getDesign(campaign.designId);
  const image=modeOf(campaign)!=="auto"?campaign.image:"";
  return <div className="smartPromotion" data-layout={design.layout} data-photo={Boolean(image)} style={designStyle(design.id)}>
    <div className="smartPromotionGlow" aria-hidden="true"><i/><i/><i/><i/><b/></div>
    {image && <img className="smartPromotionPhoto" src={image} alt="Promotion" referrerPolicy="no-referrer"/>}
    {onClose && <button type="button" className="campaignClose" aria-label="Close promotion" onClick={onClose}>×</button>}
    <div className="smartPromotionGlass">
      <span className="smartPromotionKicker"><span aria-hidden="true">✦</span> STORE PROMOTION</span>
      {campaign.title && <h2>{campaign.title}</h2>}
      {campaign.message && <p>{campaign.message}</p>}
      {campaign.coupon && <div className="smartPromotionCode"><small>COUPON CODE</small><strong>{campaign.coupon}</strong></div>}
      {preview?<span className="smartPromotionCTA">{campaign.button||"Shop now"} <span aria-hidden="true">→</span></span>:<button type="button" className="smartPromotionCTA" onClick={onAction}>{campaign.button||"Shop now"} <span aria-hidden="true">→</span></button>}
    </div>
  </div>;
}
