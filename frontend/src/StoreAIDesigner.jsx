import React,{useEffect,useId,useMemo,useRef,useState} from "react";
import {ArrowUp,ArrowUpRight,History,LayoutTemplate,Monitor,Paperclip,Smartphone,Sparkles,Undo2} from "lucide-react";
import {AI_CANVAS_PROMPT_LIMIT,AI_REFERENCE_IMAGE_LIMIT,aiDraftUnmatched,validAIReferenceImage,applyAICanvasBrief,compileAICanvasDraft,reviewedReferenceDraft,validateAICanvasDraft} from "../../checkout-service/aiCanvasDraft.mjs";
import {canvasUrl} from "../../checkout-service/buildzyCanvas.mjs";
import {helpReference,referenceForProvider} from "./workspaceReferences.mjs";
import {isPrivateHelpQuestion} from "./workspaceHelp.mjs";
import {CanvasBlock,CanvasPage} from "./CanvasSurface";
import {CanvasRetailLayout,CanvasShoppingTiles,canvasShelfProducts} from "./CanvasRetail";
import {api,money} from "./ui";
import "./storeAIDesigner.css";

const maxPrompt=AI_CANVAS_PROMPT_LIMIT;
const failures={
 "design-store-limit":"This store reached its daily AI design request limit. It resets at 00:00 UTC. Your prompt and draft are unchanged.",
 "design-platform-limit":"Buildzy reached its shared daily AI provider limit. It resets at 00:00 UTC. Your prompt and draft are unchanged.",
 "design-minute-limit":"Too many design requests in one minute. Wait up to 60 seconds, then try again. Your prompt and draft are unchanged.",
 "design-settings-changed":"AI access settings changed. Reopen Buildzy AI before retrying. Your prompt and draft are unchanged.",

 "design-pool-consent":"Review the listed AI providers and submit again from Buildzy AI.",
 "design-pool-unavailable":"No configured design provider could finish that request. Your prompt and draft are unchanged.",
 "design-openai-not-configured":"OpenAI isn’t configured by the platform owner. Your prompt is still here.",
 "design-provider-auth":"OpenAI rejected the connection. Ask the platform owner to check its API credentials and model access.",
 "design-provider-model":"The OpenAI project does not have access to the design model. Ask the platform owner to check model access.",
 "design-provider-billing":"The OpenAI project has insufficient API quota. Ask the platform owner to check API billing and limits.",
 "design-provider-quota":"OpenAI’s rate or billing limit was reached. Your draft hasn’t changed.",
 "design-provider-unavailable":"The AI provider couldn’t complete this request. No starter was substituted.",
 "design-unusable":"AI answered, but didn’t return a usable Buildzy design. No starter was substituted.",
 "design-refused":"AI declined this brief. Try rephrasing it. No starter was substituted.",
 "restricted":"Remove passwords, payment details or other private information before continuing.",
 "reference-image-unavailable":"Screenshot analysis isn’t available. Your image and prompt haven’t changed.",
};
function safeResearchSources(value){
 if(!Array.isArray(value))return [];
 return value.slice(0,2).flatMap(v=>{try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&u.pathname==="/"&&!u.search&&!u.hash?[u.origin+"/"]:[];}catch{return [];}});
}

const prompts=[
 ["Beauty store","Create an Ulta-inspired beauty homepage. Use a warm palette, a campaign hero, category tiles for Makeup, Skincare, Hair and Fragrance, then New Arrivals and Beauty Deals product shelves."],
 ["Tea & wellness","Design a calm tea shop homepage in sage and cream. Add a welcome hero, tiles for Black Tea, Green Tea and Gift Sets, a New Arrivals shelf and a short section about our tea ritual."],
 ["Fashion store","Create a clean editorial fashion homepage. Use a minimal palette, a hero with Shop the collection, category tiles, a New Arrivals shelf and a short brand story."],
];
const edits=[
 ["Warmer colors","Switch the palette to warm tones. Keep the text, content and sections unchanged."],
 ["Shorter headline","Make only the hero headline shorter and more direct. Keep everything else unchanged."],
 ["Three cards per row","Show three products per row on desktop and two on mobile. Keep the rest unchanged."]
];
async function prepareScreenshot(file){
 if(!["image/jpeg","image/png"].includes(file.type)||file.size>8*1024*1024)throw Error("Choose a JPG or PNG screenshot up to 8 MB.");
 const bitmap=await createImageBitmap(file);
 try{
  const scale=Math.min(1,1440/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext("2d",{alpha:false});ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  for(const quality of [.8,.65,.45]){const data=canvas.toDataURL("image/jpeg",quality);if(data.length<=AI_REFERENCE_IMAGE_LIMIT&&validAIReferenceImage(data))return data;}
  throw Error("This screenshot is too detailed. Crop it to the area you want to match.");
 }finally{bitmap.close();}
}
function StoreVisual({brand,products,recipe,device}){
 const draft=useMemo(()=>{
   let n=0;return compileAICanvasDraft({version:1,pages:{}},brand,recipe,()=>"control-ai-"+(++n),products);
 },[brand,recipe,products]);
 const home=draft.pages.home;
 const published=products.filter(p=>p.published!==false);
 return <div className="bzAIPreviewFrame" data-device={device} aria-label={device==="mobile"?"Mobile storefront preview":"Desktop storefront preview"}>
  {draft.announcement?.enabled&&<div className="bzAIPreviewAnnouncement">{draft.announcement.messages[0]?.text}</div>}
  <div className="bzAIPreviewStore"><div>{!recipe.freshMedia&&canvasUrl(brand.logo)&&<img src={brand.logo} alt=""/>}<strong>{brand.name}</strong></div>{draft.header?<><span>Search products</span><span>Account · Bag</span></>:<span>Home</span>}</div>
  {draft.menu?.enabled&&<nav className="bzAIPreviewNav" aria-label="Draft navigation">{draft.menu.items.map(item=><span key={item.label}>{item.label}{item.kind==="group"?" ▾":""}</span>)}</nav>}
  <CanvasPage page={home} renderBlock={block=>{
   const children=block.type==="tiles"?<CanvasShoppingTiles config={block.tiles} label={block.label} preview/>:
     block.type==="shelf"?<CanvasRetailLayout config={block.shelf} label={block.label}
       emptyText={block.shelf.source==="tag"?"Products with this tag will appear here once you add them.":"Matching published products will appear here."}>
       {canvasShelfProducts(published,block.shelf).map(product=><article key={product.id} className="bzAIPreviewProduct">
         {canvasUrl(product.imageUrl)?<img src={product.imageUrl} alt="" loading="lazy"/>:<div aria-hidden="true"/>}
         <strong>{product.name}</strong>{Number.isFinite(Number(product.salePrice??product.price))&&<small>{money(product.salePrice??product.price)}</small>}
       </article>)}
     </CanvasRetailLayout>:null;
   return <CanvasBlock block={block} preview>{children}</CanvasBlock>;
  }}/>
 </div>;
}
export default function StoreAIDesigner({brand,products=[],onOpenCanvas}){
 const titleId=useId(),promptId=useId(),noteId=useId(),headline=useRef(null),input=useRef(null),preview=useRef(null),mounted=useRef(true),working=useRef(false);
 const [publicProducts,setPublicProducts]=useState(null);
 const [image,setImage]=useState(null),[imageBusy,setImageBusy]=useState(false),[reuseMedia,setReuseMedia]=useState(false),[visionAvailable,setVisionAvailable]=useState(false);
 async function pickImage(file){
   if(!file||imageBusy||working.current)return;
   setImageBusy(true);setMessage("");
   try{const data=await prepareScreenshot(file);if(mounted.current)setImage({data,name:file.name});}
   catch(error){if(mounted.current)setMessage(error.message||"This screenshot could not be opened.");}
   finally{if(mounted.current)setImageBusy(false);}
 }
 const [prompt,setPrompt]=useState(""),[language,setLanguage]=useState("en"),[device,setDevice]=useState("desktop"),
   [versions,setVersions]=useState([]),[available,setAvailable]=useState(null),[busy,setBusy]=useState(false),
   [message,setMessage]=useState(""),[history,setHistory]=useState([]),[engine,setEngine]=useState(""),[providerPool,setProviderPool]=useState(null),[webAvailable,setWebAvailable]=useState(false);
 const current=versions.at(-1),lastPrompt=history.at(-1),previewProducts=publicProducts||products;
 const unmatched=current?aiDraftUnmatched(current.proposal,previewProducts):null;
 useEffect(()=>{
   mounted.current=true;headline.current?.focus();
   api("/admin/workspace-help").then(value=>{if(mounted.current){setAvailable((value?.designAvailable??value?.aiAvailable)===true);setVisionAvailable(value?.referenceImageAvailable===true);setEngine(value?.designProvider==="OpenAI"?"OpenAI":"");
     setProviderPool(Array.isArray(value?.designProviders)?value.designProviders.filter(p=>p&&typeof p.id==="string"&&typeof p.label==="string"):null);setWebAvailable(value?.referenceWebAvailable===true);}}).catch(()=>{if(mounted.current)setAvailable(false);});
   return()=>{mounted.current=false;};
 },[]);
 useEffect(()=>{if(preview.current)preview.current.scrollTop=0;},[current]);
 useEffect(()=>{
   let active=true;setPublicProducts(null);
   if(brand.slug)api("/stores/"+encodeURIComponent(brand.slug)).then(result=>{
     if(active&&Array.isArray(result?.products))setPublicProducts(result.products);
   }).catch(()=>{});
   return()=>{active=false;};
 },[brand.slug]);
 async function submit(e){
   e.preventDefault();
   const question=prompt.trim();
   if(!question||working.current||imageBusy||available!==true)return;
   if(isPrivateHelpQuestion(referenceForProvider(question))){setMessage("Remove passwords, payment details or other private information before continuing.");return;}
   const reference=helpReference(question);
   working.current=true;setBusy(true);setMessage("");
   setHistory(old=>[...old.slice(-9),{text:question,starter:false}]);
   try{
     let proposal=null,status="",imageUsed=false,provider="",sources=[];
     if(available){
       try{
         const reply=await api("/admin/workspace-help","POST",{mode:current?"revise-design":"design",question,
           language,screen:"launchStudio",confirm:true,...(providerPool?{approvedDesignProviders:providerPool.map(p=>p.id)}:{}),...(image?{referenceImage:image.data}:{}),...(current?{designContext:current.proposal}:{})});
         if(reply?.status===(current?"design-revised":"design-proposed"))proposal=validateAICanvasDraft(reply.proposal);
         imageUsed=reply?.referenceImageUsed===true;
         if(image&&!imageUsed)proposal=null;
         provider=reply?.designProvider==="OpenAI"?"OpenAI":"";
         sources=safeResearchSources(reply?.referenceSources);
         if(!proposal)status=failures[reply?.status]||"";
       }catch(err){if(err?.status===429)status="Buildzy’s usage limit blocked this request. Your prompt and draft are unchanged.";}
     }
     if(!mounted.current)return;
     if(!proposal&&image){setMessage(status||"The screenshot couldn’t be analyzed. Nothing changed. Retry, or remove the screenshot to generate from your brief only.");return;}
     if(proposal){
       proposal=applyAICanvasBrief(proposal,question);
       const cleanStart=!current&&(reference.hasUrl||reference.known||imageUsed);
       if(cleanStart)proposal={...proposal,header:proposal.header||{sticky:false,mega:false,departments:[]},freshMedia:!reuseMedia,hideWelcome:true};
       if(current)proposal={...proposal,header:proposal.header||current.proposal.header,freshMedia:current.proposal.freshMedia,hideWelcome:current.proposal.hideWelcome};
       proposal=validateAICanvasDraft(proposal);
     }
     if(!proposal){setMessage(status||(current?"AI couldn’t apply that change. Your current preview is unchanged. Try again or edit it in Canvas.":"AI couldn’t generate a design. Try again with your store type, colors and sections."));return;}
     if(current&&JSON.stringify(proposal)===JSON.stringify(current.proposal)){
       setMessage("No visible change was made. Try naming the section and the exact change you want.");return;
     }
     const usedUrl=current?.usedUrl||reference.hasUrl;
     if(!reference.hasUrl&&!sources.length)sources=current?.sources||[];
     setVersions(old=>[...old.slice(-9),{proposal,generated:true,provider,usedUrl,sources,imageUsed:imageUsed||current?.imageUsed,referencePreview:imageUsed?image?.data:current?.referencePreview}]);setPrompt("");setImage(null);
     setMessage(current?"Preview updated. Nothing was saved or published.":"Preview ready. Nothing was saved or published.");
   }finally{
     working.current=false;if(mounted.current)setBusy(false);
   }
 }
 const knownStarter=!current&&!image?helpReference(prompt).known:null;
 function useStarter(){
   if(isPrivateHelpQuestion(referenceForProvider(prompt))){setMessage(failures.restricted);return;}
   const template=applyAICanvasBrief(reviewedReferenceDraft(knownStarter?.id),prompt);
   const proposal=template&&validateAICanvasDraft({...template,header:template.header||{departments:[]},freshMedia:!reuseMedia,hideWelcome:true});
   if(!proposal)return;
   setHistory(old=>[...old.slice(-9),{text:prompt.trim(),starter:true}]);
   setVersions([{proposal,generated:false,usedUrl:helpReference(prompt).hasUrl}]);setPrompt("");
   setMessage("Manual starter opened. No AI design was generated.");
 }
 function example(value){setPrompt(value);input.current?.focus();}
 function startOver(){if(current&&!window.confirm("Discard this unsaved design preview and start over?"))return;setVersions([]);setHistory([]);setPrompt("");setImage(null);setReuseMedia(false);setMessage("");input.current?.focus();}
 return <section className="bzAIStudio" aria-labelledby={titleId}>
  <header className="bzAIStudioHead">
   <div className="bzAIStudioIdentity"><div className="bzAIEyebrow"><Sparkles size={14}/> BUILDZY AI</div><h2 ref={headline} tabIndex={-1} id={titleId}>Design Store with AI</h2></div>
   <span className="bzAIStudioBadge">Draft workspace</span>
  </header>
  <div className="bzAIStudioGrid">
   <div className="bzAIViewport" ref={preview} role="region" aria-label="Scrollable storefront canvas" tabIndex={0}>
   <section className="bzAIPreview" aria-label="Design preview">
    <header><div><span>PREVIEW · NOT PUBLISHED</span><h3>{current?current.proposal.title:"Your storefront preview"}</h3></div>
     <div className="bzAIDevices" role="group" aria-label="Preview device"><button type="button" aria-pressed={device==="desktop"} onClick={()=>setDevice("desktop")}><Monitor size={17}/> Desktop</button><button type="button" aria-pressed={device==="mobile"} onClick={()=>setDevice("mobile")}><Smartphone size={17}/> Mobile</button></div>
     {current&&<div className="bzAIPreviewActions">
      {versions.length>1&&<button type="button" className="bzAIBack" disabled={busy} onClick={()=>{setVersions(old=>old.slice(0,-1));setMessage("Previous preview restored.");}}><Undo2 size={16}/> Undo last change</button>}
      <button type="button" className="bzAIBack" disabled={busy} onClick={startOver}>Start over</button>
      <button type="button" className="bzAIGenerate" disabled={busy} onClick={()=>onOpenCanvas(current.proposal)}>Open in Canvas <ArrowUpRight size={16}/></button>
     </div>}
    </header>
    {current?<><StoreVisual brand={brand} products={previewProducts} recipe={current.proposal} device={device}/>
      <div className="bzAIPreviewNote"><span>{current.generated?(current.provider?"AI-generated · "+current.provider:"AI-generated design"):"Reviewed starter · Not AI-generated"}</span>{current.imageUsed?<small>Based on the attached screenshot, not a live site inspection.</small>:current.sources?.length?<small>Public reference researched: {current.sources.map(url=><a key={url} href={url} target="_blank" rel="noopener noreferrer">{new URL(url).hostname} </a>)}. Add a screenshot for visual matching.</small>:current.usedUrl&&<small>No verified web research for this draft. Add a screenshot for visual matching.</small>}
      <small>Draft includes: Home sections{current.proposal.header?", header and navigation":""}{current.proposal.catalogStyle?", product card styling":""}{current.proposal.productStyle?", product page colors":""}{current.proposal.footerStyle?", actual footer colors":""}. Catalog filters, product behavior, existing footer links and checkout stay unchanged.</small>
      {current.proposal.freshMedia&&<small>Needs your artwork: upload original campaign and category photos in Canvas. No reference photos are copied.</small>}
      {!!unmatched?.categories.length&&<small>Needs catalog mapping: {unmatched.categories.join(", ")}. Unmatched labels don’t create fake links or products.</small>}
      {!!unmatched?.missingTags.length&&<small>Empty shelves need product tags: {unmatched.missingTags.join(", ")}.</small>}</div>
      {current.referencePreview&&<details className="bzAIReference"><summary>Compare with the uploaded reference</summary><img src={current.referencePreview} alt="Original visual reference" style={{maxWidth:"100%",maxHeight:"18rem"}}/></details>}

</>:<div className="bzAIEmpty"><LayoutTemplate size={40} strokeWidth={1.4}/><h4>What should your store look like?</h4><p>Start with a prompt below. Your storefront will appear here, ready to refine or open in Canvas.</p></div>}
   </section>
   </div>
   <div className="bzAIChatDock">
    {lastPrompt&&<details className="bzAIHistory">
      <summary><History size={16} aria-hidden="true"/><strong>Last prompt</strong><span className="bzAIHistorySnippet" data-testid="last-design-prompt">{lastPrompt.text}</span></summary>
      <ol aria-label="Prompt history">{[...history].reverse().map((entry,index)=><li key={history.length-index}>
       <span>{index===0?"Last prompt":"Earlier prompt"}{entry.starter?" · Reviewed starter":""}</span>
       <p>{entry.text}</p>
       <button type="button" className="bzAIBack" disabled={busy} onClick={()=>example(entry.text)}>Use this prompt</button>
      </li>)}</ol>
    </details>}
    <form className="bzAIComposer" onSubmit={submit}>
     <div className="bzAIExamples" aria-label={current?"Suggested edits":"Example prompts"}>{(current?edits:prompts).map(([label,value])=>
       <button key={label} type="button" disabled={busy} onClick={()=>example(value)}>{label}</button>)}</div>
     <label className="bzAIPromptLabel" htmlFor={promptId}>{current?"What would you like to change?":"Describe your store"}</label>
     <div className="bzAIPromptField">
      <textarea id={promptId} ref={input} value={prompt} onChange={e=>setPrompt(e.target.value)} maxLength={maxPrompt} rows={3}
        aria-describedby={noteId} placeholder={current?"Keep the layout, make the colors warmer and shorten the hero headline.":"Describe your business, colors, layout and sections. You can include a reference link."} disabled={busy}
        onKeyDown={e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit();}}}/>
      {image&&<div className="bzAIAttachment"><img src={image.data} alt="Attached reference screenshot"/><span>{image.name}</span><button type="button" className="bzAIBack" disabled={busy||imageBusy} onClick={()=>setImage(null)}>Remove screenshot</button></div>}
      <div className="bzAIComposerBar">
       <div className="bzAIComposerTools">
        <details className="bzAIComposerOptions"><summary className="bzAIBack"><Paperclip size={16}/> Reference &amp; language</summary>
         <div className="bzAIComposerPopover">
          <label>Design language <select value={language} onChange={e=>setLanguage(e.target.value)} disabled={busy}><option value="en">English</option><option value="roman">Roman Urdu</option></select></label>
          <label>Upload a reference screenshot<input type="file" accept="image/png,image/jpeg" disabled={busy||imageBusy||!visionAvailable} onChange={e=>{const file=e.target.files?.[0];e.target.value="";pickImage(file);}}/></label>
          {available!==null&&!visionAvailable&&<small>Screenshot analysis is not enabled in this environment.</small>}
          <small>{webAvailable?"Buildzy can research a public reference link, but only a screenshot provides a visual reference.":"A URL alone isn’t opened."} Remove private details before uploading. The screenshot is sent only to image-capable providers, not used as artwork.</small>
          {!current&&<label className="bzAIReuse"><input type="checkbox" checked={reuseMedia} disabled={busy} onChange={e=>setReuseMedia(e.target.checked)}/> Reuse my current logo and photos in a reference design</label>}
         </div>
        </details>
       </div>
       <div className="bzAIComposerSend"><span className="bzAIInputMeta">{prompt.length}/{maxPrompt}</span>
        <button type="submit" className="bzAIGenerate" disabled={busy||imageBusy||available!==true||!prompt.trim()}><ArrowUp size={17}/>{busy?"Designing…":current?"Update design":"Generate design"}</button>
       </div>
      </div>
     </div>
     {knownStarter&&<button type="button" className="bzAIBack" disabled={busy||imageBusy} onClick={useStarter}>Use reviewed starter instead (not AI)</button>}
     <p className="bzAIPrivacy" id={noteId}>Generate sends your prompt{current?" and current proposal":""} to {providerPool?.length?providerPool.map(p=>p.id==="openrouter"?"OpenRouter and its model providers":p.label).join(", ")+" as needed":engine||"AI"}, not your store records. <span>Ctrl/⌘ + Enter to send.</span></p>
     {available===false&&<p className="bzAIFeedback">{providerPool?"No design providers are configured. Check Executive → AI provider.":engine==="OpenAI"?"OpenAI isn’t connected for Buildzy Design. The platform owner can configure it in Executive → AI provider.":"AI is unavailable right now."}</p>}
     {message&&<p role="status" className="bzAIFeedback">{message}</p>}
    </form>
   </div>
  </div>
 </section>;
}
