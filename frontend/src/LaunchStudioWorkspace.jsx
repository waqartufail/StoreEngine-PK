import React,{useEffect,useState} from "react";
import {Rocket} from "lucide-react";
import LaunchStudio from "./LaunchStudio";
import StoreAIDesigner from "./StoreAIDesigner";

export default function LaunchStudioWorkspace({
 view,onView,canvasLauncher,onLaunchCanvas,onOpenAICanvas,settings,products,refresh,reloadProducts,storeUrl,go
}){
 const [opened,setOpened]=useState(()=>({[view]:true}));
 useEffect(()=>{
   setOpened(old=>old[view]?old:{...old,[view]:true});
 },[view]);
 function backToCanvas(){
   onView("canvas");
   requestAnimationFrame(()=>canvasLauncher.current?.focus());
 }
 return <>
   <div hidden={view!=="canvas"}>
     <section className="panel bzCanvasLaunchCard" aria-labelledby="bz-canvas-launch-title">
       <div><h2 id="bz-canvas-launch-title">Buildzy Canvas</h2><p>Drag and drop controls to design your storefront and checkout in a full-page workspace.</p></div>
       <button ref={canvasLauncher} type="button" className="cta" onClick={onLaunchCanvas}><Rocket size={18} aria-hidden="true"/> Launch Studio</button>
     </section>
   </div>
   {(opened.ai||view==="ai")&&<div hidden={view!=="ai"}>
     <StoreAIDesigner brand={settings.brand} products={Array.isArray(products)?products:[]} onBack={backToCanvas} onOpenCanvas={onOpenAICanvas}/>
   </div>}
   {(opened.journey||view==="journey")&&<div hidden={view!=="journey"}>
     <LaunchStudio {...{settings,refresh,reloadProducts,storeUrl,go}}/>
   </div>}
 </>;
}
