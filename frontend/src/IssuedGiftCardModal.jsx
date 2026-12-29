import {visiblePoll} from "../local/polling.mjs";
import React,{useEffect,useRef,useState} from "react";
import {api,money} from "./ui";
import {giftThemes,defaultGiftDesign,drawGiftCard} from "./giftCardArtwork";

export const giftStatus=card=>card.expires&&card.expires<new Date().toISOString().slice(0,10)?"Expired":!card.enabled?"Disabled":Number(card.balance)<=0?"Redeemed":Number(card.balance)<Number(card.value)?"Partially redeemed":"Enabled";
export const giftThemeName=card=>giftThemes.find(t=>t.id===card.design?.theme)?.name||giftThemes[0].name;

export default function IssuedGiftCardModal({id,brand,logo,onClose,onRefresh}){
 const dialog=useRef(null),canvas=useRef(null);
 const [card,setCard]=useState(null),[side,setSide]=useState("front"),[error,setError]=useState("");
 useEffect(()=>{const node=dialog.current;node.showModal();return()=>{if(node.open)node.close();};},[]);
 useEffect(()=>{let active=true;let busy=false;
 async function refresh(){if(busy)return;busy=true;try{const result=await api("/admin/gift-cards/"+encodeURIComponent(id));if(active){setCard(result);setError("");}}catch{if(active){setCard(null);setError("Could not load current gift card details.");}}finally{busy=false;}}
 const timer=visiblePoll(refresh,10000,{immediate:true,focus:false});return()=>{active=false;timer();};},[id]);
 const status=card?giftStatus(card):"";
 useEffect(()=>{let active=true;if(card&&canvas.current)drawGiftCard(canvas.current,{brand,design:{...defaultGiftDesign,...card.design},value:card.value,code:card.code,side},logo).catch(()=>{if(active)setError("Unable to draw card.");});return()=>{active=false;};},[card,brand,logo,side]);
 function close(){onRefresh?.();onClose();}
 return <dialog ref={dialog} className="issuedGiftModal" aria-labelledby="issuedGiftTitle" onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===dialog.current)close();}}>
 <style>{`.issuedGiftModal{width:min(850px,94vw);max-height:90dvh;overflow:auto;padding:22px;border:1px solid var(--line,#cbd5e1);border-radius:18px;background:var(--surface,#fff);color:var(--ink,#172033);box-shadow:0 24px 80px #0005;box-sizing:border-box}.issuedGiftModal::backdrop{background:#0b1729a0;backdrop-filter:blur(5px)}.issuedGiftModal .giftFaceHeader{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px}.issuedGiftModal h3{margin:0}.issuedGiftFace{position:relative;overflow:hidden;border-radius:5% / 13%;box-shadow:0 8px 22px #0002}.issuedGiftFace canvas{display:block;width:100%;height:auto;animation:giftFaceIn .25s ease-out}.issuedGiftWatermark{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none}.issuedGiftWatermark span{transform:rotate(-13deg);font-size:clamp(22px,6vw,54px);font-weight:900;text-transform:uppercase;letter-spacing:.07em;padding:.12em .35em;border:.07em solid currentColor;border-radius:.15em;background:#ffffffba;color:#a51b31;box-shadow:0 1px 10px #0002;opacity:.84}.issuedGiftWatermark.redeemed span{color:#126443}.issuedGiftSummary{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:16px 0}.issuedGiftSummary p{margin:0}.issuedGiftModal .actions{gap:12px;justify-content:flex-end}@media(prefers-reduced-motion:reduce){.issuedGiftFace canvas{animation:none}}`}</style>
 <div className="giftFaceHeader"><h3 id="issuedGiftTitle">{card?giftThemeName(card):"Issued gift card"}</h3><button type="button" className="secondary" onClick={close} aria-label="Close gift card">Close ×</button></div>
 {error&&<p role="alert">{error}</p>}
 {!card&&!error&&<p role="status">Loading gift card…</p>}
 {card&&<><div className="issuedGiftFace"><canvas key={side} ref={canvas} aria-label={"Gift card "+side+" preview"}/>{(status==="Expired"||status==="Disabled"||status==="Redeemed")&&<div className={"issuedGiftWatermark "+status.toLowerCase()}><span>{status}</span></div>}</div>
 <div className="issuedGiftSummary"><div><strong>{card.design?.customerName||"No customer name"} · •••• {card.last4}</strong><p>{money(card.balance)} remaining of {money(card.value)}</p><small>Status: {status}{card.expires?" · Valid through "+card.expires+" UTC":""}</small></div><small>{side==="front"?"Front view":"Back view"}</small></div>
 <div className="actions"><button type="button" className="secondary" onClick={()=>setSide(old=>old==="front"?"back":"front")}>↻ Flip Card</button></div><small>Private card details. Do not disclose the redeem code to anyone other than the intended recipient.</small></>}
 </dialog>;
}
