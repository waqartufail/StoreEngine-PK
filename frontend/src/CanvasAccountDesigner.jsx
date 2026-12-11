import {CanvasCopy,CanvasTextButton} from "./CanvasInlineCopy";
import React from "react";
import {AuthAppearance,GoogleMark} from "./AuthAppearance";
import {cleanCustomerAuth,customerAuthAppearance} from "../../checkout-service/customerAuthDesign.mjs";

const labels={signin:"Sign In",signup:"Sign Up"};
const textFields=[["title","Heading",100],["subtitle","Description",240],["button","Main button label",60],["switchText","Switch form label",90]];
const choices={
 presentation:["Presentation",{popup:"Popup",page:"Full-screen page"}],
 layout:["Artwork layout",{center:"Centered",split:"Image beside form",banner:"Image above form"}],
 surface:["Background style",{theme:"Store theme",solid:"Solid",gradient:"Gradient",glass:"Frosted glass"}],
 width:["Form width",Object.fromEntries(["360","420","480","560","680","760"].map(n=>[n,n+" px"]))],
 radius:["Corner radius",Object.fromEntries(["0","8","16","24","32"].map(n=>[n,n+" px"]))],
 align:["Text alignment",{left:"Start",center:"Center"}]
};
export function CanvasAccountControls({mode,setMode,config,onChange,reset,Input,Select,Check,Source,Color,upload}){
 const change=(key,value)=>onChange({...config,[key]:value});
 const colors=[
   ...(config.surface==="theme"?[]:[["background","Background color"]]),
   ...(["gradient","glass"].includes(config.surface)?[["background2","Second background color"]]:[]),
   ["textColor","Text color"],["buttonColor","Button color"],["buttonTextColor","Button text color"]
 ];
 return <fieldset className="bzCanvasAppearanceControls"><legend>Customer account design</legend>
   <div className="bzVisualTabs" role="group" aria-label="Account screen">
    {Object.entries(labels).map(([id,label])=><button type="button" key={id} aria-pressed={mode===id} onClick={()=>setMode(id)}>{label}</button>)}
   </div>
   <p>Design each form separately. Account access, Google sign-in and guest checkout stay in Customer Authentication settings.</p>
   {Object.entries(choices).map(([key,[label,options]])=><Select key={key} label={label} choices={options} value={config[key]} edit={v=>change(key,v)}/>)}
   {textFields.map(([key,label,max])=><Input key={key} label={label} value={config[key]} maxLength={max} edit={v=>change(key,v)}/>)}
   <Source key={mode} label="Account artwork" value={config.image} edit={v=>change("image",v)} upload={upload}/>
   <Check label="Show store logo" value={config.showLogo} edit={v=>change("showLogo",v)}/>
   {colors.map(([key,label])=><Color key={key} label={label} value={config[key]} edit={v=>change(key,v)}/>)}
   {reset&&<button type="button" className="secondary" onClick={reset}>Use current storefront design for {labels[mode]}</button>}
 </fieldset>;
}

export function CanvasAccountPreview({legacy,overrides,brand,mode,setMode,device,editCopy}){
 const config=customerAuthAppearance(legacy,overrides,mode);
 const auth=cleanCustomerAuth(legacy);
 return <section className="bzAuthPreviewStage bzCanvasAccountPreview" data-presentation={config.presentation} data-device={device} aria-label={labels[mode]+" design preview"}>
  <p className="bzCanvasAccountCaption">{config.presentation==="page"?"Full-screen page":"Popup"} preview · Nothing is submitted.</p>
  {editCopy&&<CanvasTextButton edit={editCopy} label="Edit sign-in text"/>}
  <AuthAppearance config={config} brand={brand} mode={mode} preview>
   <div className="form">
    <label>Email<input type="email" disabled placeholder="customer@example.com"/></label>
    <label>Password<input type="password" disabled placeholder="Password"/></label>
    <button type="button" className="cta" aria-disabled="true" tabIndex={-1}><CanvasCopy field="button">{config.button}</CanvasCopy></button>
    {auth.googleEnabled&&<button type="button" aria-disabled="true" tabIndex={-1} className="bzGoogleCustomer"><GoogleMark/>Continue with Google</button>}
    <button type="button" className="secondary" onClick={()=>setMode(mode==="signin"?"signup":"signin")}><CanvasCopy field="switchText">{config.switchText}</CanvasCopy></button>
    {mode==="signin"&&<button type="button" className="secondary" disabled>Reset password</button>}
   </div>
  </AuthAppearance>
 </section>;
}
