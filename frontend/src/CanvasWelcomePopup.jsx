import {CanvasCopy,CanvasTextButton} from "./CanvasInlineCopy";
import React,{useEffect,useRef} from "react";
import {X} from "lucide-react";
import {paletteTokens} from "../../checkout-service/canvasAppearance.mjs";
import {welcomePopupAllowed} from "../../checkout-service/canvasWelcome.mjs";
import "./canvasWelcomePopup.css";

export default function CanvasWelcomePopup({config,slug="",page="home",suspended=false,preview=false,onClose,onBusyChange,actionHref,device,editCopy}){
  const dialog=useRef(null),shown=useRef("");
  const media=config?.layout!=="text"&&config?.image;
  const enabled=preview||welcomePopupAllowed(config,page)&&!window.NW_LOCAL?.preview;
  const key="buildzy.welcome."+slug+"."+config?.campaign;
  const visit=key+":"+page;
  useEffect(()=>{
    const node=dialog.current;
    if(!enabled||!node||suspended){onBusyChange?.(false);return;}
    if(!preview&&shown.current===visit){onBusyChange?.(false);return;}
    // Avoid relying on persistence: storage may be blocked by the browser.
    const storage=fn=>{try{const target=config.frequency==="campaign"?localStorage:config.frequency==="session"?sessionStorage:null;return target&&fn(target);}catch{return undefined;}};
    if(!preview&&storage(s=>s.getItem(key))==="1"){onBusyChange?.(false);return;}
    onBusyChange?.(true);
    let retry,alive=true;
    function show(){
      if(!alive||!node.isConnected)return;
      if(!preview&&Array.from(document.querySelectorAll("dialog[open]")).some(d=>d!==node)){
        retry=setTimeout(show,300);return;
      }
      try{if(!node.open)node.showModal();}catch{onBusyChange?.(false);return;}
      if(!preview){shown.current=visit;storage(s=>s.setItem(key,"1"));}
    }
    retry=setTimeout(show,preview?0:config.delay*1000);
    return ()=>{
      alive=false;clearTimeout(retry);
      if(node.open)node.close();
      onBusyChange?.(false);
    };
  },[enabled,suspended,preview,visit,key,config?.frequency,config?.delay,onBusyChange]);
  if(!enabled||!config)return null;
  const palette=paletteTokens(config.appearance,{fill:"var(--surface,#fff)",ink:"var(--ink,#211626)"});
  const href=actionHref??config.href;
  const close=()=>{if(dialog.current?.open)dialog.current.close();};
  return <dialog ref={dialog} className="bzWelcomePopup" aria-label={config.title?.trim()||"Welcome"}
    data-layout={media?config.layout:"text"} data-preview-device={device||undefined}
    style={{background:palette.fill,color:palette.ink}}
    onClose={()=>{onBusyChange?.(false);onClose?.();}} onClick={e=>{if(e.target===dialog.current)close();}}>
    <div className="bzWelcomePopupFrame">
      {media&&<img className="bzWelcomePopupImage" src={config.image} alt={config.alt||""}/>}
      <div className="bzWelcomePopupCopy">
        <h2><CanvasCopy field="title">{config.title?.trim()||"Welcome"}</CanvasCopy></h2>
        {editCopy&&<CanvasTextButton edit={editCopy} label="Edit welcome text"/>}
        {config.message&&<p><CanvasCopy field="message">{config.message}</CanvasCopy></p>}
        <div className="bzWelcomePopupActions">
          {config.action?.trim()&&href&&<a className="cta" href={href} onClick={e=>{if(preview)e.preventDefault();if(!editCopy||!e.target.closest("[data-bz-inline-copy]"))close();}}><CanvasCopy field="action">{config.action}</CanvasCopy></a>}
          <button type="button" className="bzWelcomePopupDismiss" onClick={e=>{if(!editCopy||!e.target.closest("[data-bz-inline-copy]"))close();}} autoFocus><CanvasCopy field="closeLabel">{config.closeLabel?.trim()||"Continue shopping"}</CanvasCopy></button>
        </div>
      </div>
      <button type="button" className="bzWelcomePopupClose" aria-label="Close welcome popup" onClick={close}><X size={19} aria-hidden="true"/></button>
    </div>
  </dialog>;
}
