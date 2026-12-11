import React from "react";
import {canvasWelcomeFrequencies,canvasWelcomeLayouts} from "../../checkout-service/canvasWelcome.mjs";
import {canvasLink} from "../../checkout-service/buildzyCanvas.mjs";
import CanvasAppearanceControls from "./CanvasAppearanceControls";

export default function CanvasWelcomeEditor({config,pages,edit,preview,upload,Input,Select,Check,Source}){
 const update=k=>v=>edit(k,v);
 return <>
   <Check label="Enable welcome popup" value={config.enabled} edit={update("enabled")}/>
   <button type="button" className="secondary" onClick={preview}>Preview welcome popup</button>
   <Input label="Welcome heading" value={config.title} maxLength={120} edit={update("title")}/>
   <label>Welcome message<textarea aria-label="Welcome message" value={config.message} maxLength={500} rows={4} onChange={e=>edit("message",e.target.value)}/></label>
   <Select label="Welcome layout" value={config.layout} choices={canvasWelcomeLayouts} edit={update("layout")}/>
   {config.layout!=="text"&&<><Source label="Welcome photo" value={config.image} edit={update("image")} upload={upload}/>
     <Input label="Welcome image description" value={config.alt} maxLength={150} edit={update("alt")}/></>}
   <Input label="Welcome button text" value={config.action} maxLength={48} edit={update("action")}/>
   <Source label="Welcome button link" value={config.href} edit={update("href")} inputType="text" validator={canvasLink} hint="Use an HTTPS link or a section link like #catalog."/>
   <Input label="Dismiss button text" value={config.closeLabel} maxLength={36} edit={update("closeLabel")}/>
   <CanvasAppearanceControls label="Welcome colors" value={config.appearance} edit={update("appearance")}/>
   <Select label="Welcome frequency" value={config.frequency} choices={canvasWelcomeFrequencies} edit={update("frequency")}/>
   <Input label="Welcome delay (seconds)" type="number" min={0} max={30} value={config.delay} edit={update("delay")}/>
   {config.frequency==="campaign"&&<>
     <Input label="Welcome campaign key" value={config.campaign} maxLength={60} edit={update("campaign")}/>
     <small>Change this key for a new look that should show again to returning visitors, for example january-launch.</small>
   </>}
   <fieldset className="bzCanvasAppearanceControls">
     <legend>Show welcome popup on</legend>
     {Object.entries(pages).map(([k,label])=><Check key={k} label={label} value={config.pages.includes(k)}
       edit={v=>edit("pages",v?[...config.pages,k]:config.pages.filter(p=>p!==k))}/>)}
   </fieldset>
   <small>Welcome popups do not appear during checkout or over the customer account dialog.</small>
 </>;
}
