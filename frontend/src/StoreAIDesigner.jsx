import React,{useEffect,useId,useMemo,useRef,useState} from "react";
import {ArrowLeft,ArrowUpRight,LayoutTemplate,Monitor,Smartphone,Sparkles,Undo2} from "lucide-react";
import {AI_CANVAS_PROMPT_LIMIT,applyAICanvasBrief,compileAICanvasDraft,reviewedReferenceDraft,validateAICanvasDraft} from "../../checkout-service/aiCanvasDraft.mjs";
import {canvasUrl} from "../../checkout-service/buildzyCanvas.mjs";
import {helpReference,referenceForProvider} from "./workspaceReferences.mjs";
import {isPrivateHelpQuestion} from "./workspaceHelp.mjs";
import {CanvasBlock,CanvasPage} from "./CanvasSurface";
import {CanvasRetailLayout,CanvasShoppingTiles,canvasShelfProducts} from "./CanvasRetail";
import {api,money} from "./ui";
import "./storeAIDesigner.css";

const maxPrompt=AI_CANVAS_PROMPT_LIMIT;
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
function StoreVisual({brand,products,recipe,device}){
 const home=useMemo(()=>{
   let n=0;return compileAICanvasDraft({version:1,pages:{}},brand,recipe,()=>"control-ai-"+(++n)).pages.home;
 },[brand,recipe]);
 const published=products.filter(p=>p.published!==false);
 return <div className="bzAIPreviewFrame" data-device={device} aria-label={device==="mobile"?"Mobile storefront preview":"Desktop storefront preview"}>
  <div className="bzAIPreviewStore"><div>{canvasUrl(brand.logo)&&<img src={brand.logo} alt=""/>}<strong>{brand.name}</strong></div><span>Home</span></div>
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
export default function StoreAIDesigner({brand,products=[],onBack,onOpenCanvas}){
 const titleId=useId(),promptId=useId(),noteId=useId(),headline=useRef(null),input=useRef(null),mounted=useRef(true),working=useRef(false);
 const [publicProducts,setPublicProducts]=useState(null);
 const [prompt,setPrompt]=useState(""),[language,setLanguage]=useState("en"),[device,setDevice]=useState("desktop"),
   [versions,setVersions]=useState([]),[available,setAvailable]=useState(null),[busy,setBusy]=useState(false),
   [message,setMessage]=useState("");
 const current=versions.at(-1);
 useEffect(()=>{
   mounted.current=true;headline.current?.focus();
   api("/admin/workspace-help").then(value=>{if(mounted.current)setAvailable(value?.aiAvailable===true);}).catch(()=>{if(mounted.current)setAvailable(false);});
   return()=>{mounted.current=false;};
 },[]);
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
   if(!question||working.current||available===null)return;
   if(isPrivateHelpQuestion(referenceForProvider(question))){setMessage("Remove passwords, payment details or other private information before continuing.");return;}
   const reference=helpReference(question);
   working.current=true;setBusy(true);setMessage("");
   try{
     let proposal=null,generated=false,status="";
     if(available){
       try{
         const reply=await api("/admin/workspace-help","POST",{mode:current?"revise-design":"design",question,
           language,screen:"launchStudio",confirm:true,...(current?{designContext:current.proposal}:{})});
         if(reply?.status===(current?"design-revised":"design-proposed"))proposal=validateAICanvasDraft(reply.proposal);
         generated=!!proposal;
       }catch(err){if(err?.status===429)status="The AI usage limit has been reached.";}
     }
     if(!mounted.current)return;
     if(!proposal&&!current)proposal=reviewedReferenceDraft(reference.known?.id);
     if(proposal)proposal=applyAICanvasBrief(proposal,question);
     if(!proposal){setMessage(status||(current?"AI couldn’t apply that change. Your current preview is unchanged. Try again or edit it in Canvas.":"AI couldn’t generate a design. Try again with your store type, colors and sections."));return;}
     if(current&&JSON.stringify(proposal)===JSON.stringify(current.proposal)){
       setMessage("No visible change was made. Try naming the section and the exact change you want.");return;
     }
     const unknown=current?.unknown||reference.hasUrl&&!reference.known;
     setVersions(old=>[...old.slice(-9),{proposal,generated,unknown}]);setPrompt("");
     setMessage(current?"Preview updated. Nothing was saved or published.":"Preview ready. Nothing was saved or published.");
   }finally{
     working.current=false;if(mounted.current)setBusy(false);
   }
 }
 function example(value){setPrompt(value);input.current?.focus();}
 function startOver(){if(current&&!window.confirm("Discard this unsaved design preview and start over?"))return;setVersions([]);setPrompt("");setMessage("");input.current?.focus();}
 return <section className="bzAIStudio" aria-labelledby={titleId}>
  <div className="bzAIStudioHead"><button type="button" className="bzAIBack" onClick={onBack}><ArrowLeft size={18}/> Back to Launch Studio</button>
   <div className="bzAIEyebrow"><Sparkles size={16}/> BUILDZY · DESIGN WORKSPACE</div>
   <h2 ref={headline} tabIndex={-1} id={titleId}>Design Store with AI</h2>
   <p>Describe your homepage, see how it looks, then tell AI what to change.</p>
  </div>
  <div className="bzAIStudioGrid">
   <form className="bzAIComposer" onSubmit={submit}>
    <div className="bzAIComposerTop"><span>{current?"02 · REFINE":"01 · DESCRIBE"}</span>
      <label>Design language <select value={language} onChange={e=>setLanguage(e.target.value)} disabled={busy}><option value="en">English</option><option value="roman">Roman Urdu</option></select></label>
    </div>
    <label className="bzAIPromptLabel" htmlFor={promptId}>{current?"What would you like to change?":"Describe your store"}</label>
    <textarea id={promptId} ref={input} value={prompt} onChange={e=>setPrompt(e.target.value)} maxLength={maxPrompt} rows={9}
      aria-describedby={noteId} placeholder={current?"Keep the layout, make the colors warmer and shorten the hero headline.":"What do you sell? Describe the colors, layout, hero, and product sections you want. You can include a reference link."} disabled={busy}/>
    <div className="bzAIInputMeta"><span>{current?"Only describe what should change.":"Include your business type, mood and sections."}</span><span>{prompt.length}/{maxPrompt}</span></div>
    <div className="bzAIExamples" aria-label={current?"Suggested edits":"Example prompts"}>{(current?edits:prompts).map(([label,value])=>
      <button key={label} type="button" disabled={busy} onClick={()=>example(value)}>{label}</button>)}</div>
    <p className="bzAIPrivacy" id={noteId}>When AI is available, Generate or Update sends this prompt{current?" and the current design proposal":""} to AI. Your product, order and customer records are not sent.</p>
    <button type="submit" className="bzAIGenerate" disabled={busy||available===null||!prompt.trim()}><Sparkles size={18}/>{busy?"Designing…":current?"Update design":"Generate design"}</button>
    {available===false&&<p className="bzAIFeedback">AI is unavailable right now. You can still preview a reviewed Ulta, Sephora or J.-inspired starter.</p>}
    {message&&<p role="status" className="bzAIFeedback">{message}</p>}
   </form>
   <section className="bzAIPreview" aria-label="Design preview">
    <header><div><span>PREVIEW · NOT PUBLISHED</span><h3>{current?current.proposal.title:"Your storefront preview"}</h3></div>
     <div className="bzAIDevices" role="group" aria-label="Preview device"><button type="button" aria-pressed={device==="desktop"} onClick={()=>setDevice("desktop")}><Monitor size={17}/> Desktop</button><button type="button" aria-pressed={device==="mobile"} onClick={()=>setDevice("mobile")}><Smartphone size={17}/> Mobile</button></div>
    </header>
    {current?<><div className="bzAIPreviewNote"><span>{current.generated?"AI design":"Reviewed starter · Not AI-generated"}</span>{current.unknown&&<small>Reference URL wasn’t inspected. The design uses your prompt.</small>}<small>Home sections only. Header, checkout and product-detail settings stay unchanged. Add your own missing photography in Canvas.</small></div>
      <StoreVisual brand={brand} products={publicProducts||products} recipe={current.proposal} device={device}/>
      <footer><div>
       {versions.length>1&&<button type="button" className="bzAIBack" disabled={busy} onClick={()=>{setVersions(old=>old.slice(0,-1));setMessage("Previous preview restored.");}}><Undo2 size={17}/> Undo last change</button>}
       <button type="button" className="bzAIBack" disabled={busy} onClick={startOver}>Start over</button></div>
       <button type="button" className="bzAIGenerate" disabled={busy} onClick={()=>onOpenCanvas(current.proposal)}>Open in Canvas <ArrowUpRight size={18}/></button>
      </footer></>:<div className="bzAIEmpty"><LayoutTemplate size={40} strokeWidth={1.4}/><h4>See your design before you use it</h4><p>The layout, colors and sections will appear here. Refine the preview with another prompt before opening it as an editable draft.</p></div>}
   </section>
  </div>
 </section>;
}
