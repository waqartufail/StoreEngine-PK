import React,{useState} from "react";
import {LayoutTemplate,Rocket,Route,Sparkles} from "lucide-react";
import LaunchStudio from "./LaunchStudio";
import StoreAIDesigner from "./StoreAIDesigner";
import "./launchStudioWorkspace.css";

const tools=[
 ["ai","Buildzy AI",Sparkles],
 ["canvas","Buildzy Canvas",LayoutTemplate],
 ["journey","Buildzy Design Journey",Route],
];

export default function LaunchStudioWorkspace({
 view,onView,menuRef,canvasLauncher,onLaunchCanvas,onOpenAICanvas,settings,products,refresh,reloadProducts,storeUrl,go
}){
 const [opened,setOpened]=useState({ai:false,journey:false});
 function pick(value){
   if(value!=="canvas")setOpened(old=>({...old,[value]:true}));
   onView(value);
 }
 function backToCanvas(){
   pick("canvas");
   requestAnimationFrame(()=>canvasLauncher.current?.focus());
 }
 return <div className="bzStudioLauncher">
   <nav className="bzStudioLauncherMenu" aria-label="Launch Studio tools" ref={menuRef}>
     <span className="bzStudioLauncherLabel">Design tools</span>
     {tools.map(([id,title,Icon])=><button key={id} type="button" aria-current={view===id?"page":undefined} onClick={()=>pick(id)}>
       <Icon size={19} aria-hidden="true"/><span>{title}</span>
     </button>)}
   </nav>
   <div className="bzStudioLauncherContent">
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
   </div>
 </div>;
}
