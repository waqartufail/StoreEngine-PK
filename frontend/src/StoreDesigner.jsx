import {visualCanvasScript} from "./visualCanvas.js";
import "./customSectionEditor.css";
import {DescriptionEditor} from "./Description";
import {readRecovery,writeRecovery,duplicateSection,moveSection} from "./designRecovery";
import {ImageUrlField} from "./AdminDesignFields";
import {ArrowLeft,Undo2,Redo2,Monitor,Tablet,Smartphone,Maximize2,RotateCcw,Trash2,GripVertical} from "lucide-react";
import {contentGroups,checkoutPages} from "./designNavigation.js";
import JourneyEditor from "./JourneyEditor";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { api, Message } from "./ui";
import { designGroups, readDesign, sectionNames } from "./storeDesign";
import StudioEditor,{studioItems} from "./StudioEditor";
import {cleanStudio,cleanStudioUrl,cleanPages,cleanSectionContent,universalTargets,validStudioTarget,cleanDesignTokens,cleanStylePresets,reorderCanvas,designAudit,updateVisualBox} from "./universalDesign.js";
import { fillTemplate, snapshot, storefrontTemplate } from "./exportStorefront";

export function Preview({ slug, brand, design, group, customerKind="guest",device:controlledDevice,onDevice,onOpen,onReorder,onSelect,onPosition,previewProducts }) {
  const [source, setSource] = useState(null),
    [error, setError] = useState("");
  const [localDevice, setLocalDevice] = useState("Desktop"),
    [width, setWidth] = useState(0);
  const device=controlledDevice||localDevice,setDevice=onDevice||setLocalDevice;
  const frame = useRef(null), iframe=useRef(null); const [canvasEdit,setCanvasEdit]=useState(false),[inspect,setInspect]=useState(false); const nonce=useRef(crypto.randomUUID());const [positionEdit,setPositionEdit]=useState(false),[snap,setSnap]=useState(true);
  useEffect(()=>{if(!positionEdit||!onPosition)return;const receive=e=>{if(e.source!==iframe.current?.contentWindow||e.data?.type!=="buildzy-preview-position"||e.data?.nonce!==nonce.current)return;const {id,box}=e.data;if(typeof id==="string"&&box&&typeof box==="object")onPosition(id,box);};window.addEventListener("message",receive);return()=>window.removeEventListener("message",receive);},[positionEdit,onPosition]);
  useEffect(()=>{if(!canvasEdit||!onReorder)return;const receive=e=>{if(e.source!==iframe.current?.contentWindow||e.data?.type!=="buildzy-preview-reorder"||e.data?.nonce!==nonce.current)return;const {from,to}=e.data;if(typeof from==="string"&&typeof to==="string")onReorder(from,to);};window.addEventListener("message",receive);return()=>window.removeEventListener("message",receive);},[canvasEdit,onReorder]);
  useEffect(()=>{if(!inspect||!onSelect)return;const receive=e=>{if(e.source!==iframe.current?.contentWindow||e.data?.type!=="buildzy-preview-select"||e.data?.nonce!==nonce.current)return;const id=e.data.target;if(typeof id==="string"&&validStudioTarget(id,design.blocks,design.pages))onSelect(id);};window.addEventListener("message",receive);return()=>window.removeEventListener("message",receive);},[inspect,onSelect,design.blocks,design.pages]);
  useEffect(() => {
    let active = true;
    Promise.all([storefrontTemplate(), api("/stores/" + slug)])
      .then(([template, view]) => {
        if (active) setSource({ template, catalog: snapshot(view, "preview") });
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [slug]);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);
  // Avoid rebuilding an embedded storefront for every keystroke in a section.
  const [draft, setDraft] = useState(design);
  useEffect(() => {
    const timer = setTimeout(() => setDraft(design), 350);
    return () => clearTimeout(timer);
  }, [design]);
  const html = useMemo(() => {
    if (!source) return "";
    const template = source.template.replace(
      '{"apiOrigin":"","slug":""}',
      () => JSON.stringify({ slug, preview: group, previewCustomer:customerKind, previewNoScroll:true, previewPage:group.startsWith("page-")?group:Object.values(draft.blocks||{}).find(b=>b.content?.some(v=>v.id===group))?.page||draft.blocks?.[group]?.page, previewProduct: /^(product|gallery|details|suggestions|product-)/.test(group)?source.catalog.products?.[0]?.id:undefined }),
    );
    const rendered=fillTemplate(template, {
      ...source.catalog,...(previewProducts?{products:previewProducts}:{}),
      brand: {
        ...source.catalog.brand,...brand,slug,
        homepage: { ...source.catalog.brand.homepage,...brand.homepage, layout: JSON.stringify(draft) },
      },
    });
    const guarded=rendered.replace("<head>","<head><script>window.addEventListener('error',function(e){var root=document.getElementById('root');if(root&&!root.children.length){root.textContent='Preview rendering failed: '+(e.message||'Unknown error');root.style.cssText='padding:24px;color:#fff;background:#333';}});</"+"script>");
    if(inspect){const targets=Object.entries(universalTargets(draft)).map(([id,t])=>[id,t.selector]);const json=JSON.stringify(targets).replace(/</g,"\\u003c");const script="<script>(()=>{const targets="+json+";let old=null;function pick(node){if(!(node instanceof Element))return null;let best=null;for(const [id,selector] of targets){const el=node.closest(selector);if(el&&el.closest(\x27.bzUniversalStore\x27)&&(!best||best.el===el||best.el.contains(el)))best={id,el};}return best;}document.addEventListener(\x27pointermove\x27,e=>{const hit=pick(e.target);if(old&&old!==hit?.el)old.style.outline=old.dataset.bzOldOutline||\x27\x27;if(hit&&old!==hit.el){old=hit.el;old.dataset.bzOldOutline=old.style.outline;old.style.outline=\x272px dashed #3981e6\x27;}},true);document.addEventListener(\x27click\x27,e=>{e.preventDefault();e.stopImmediatePropagation();const hit=pick(e.target);if(hit)parent.postMessage({type:\x27buildzy-preview-select\x27,nonce:"+JSON.stringify(nonce.current)+",target:hit.id},\x27*\x27);},true);document.addEventListener(\x27submit\x27,e=>{e.preventDefault();e.stopImmediatePropagation();},true);})();<"+"/script>";return guarded.replace("</body>",script+"</body>");}
    if(positionEdit){const ids=Object.values(draft.blocks||{}).flatMap(b=>(b.content||[]).map(v=>v.id)).filter(id=>/^element-[a-z0-9-]{1,80}$/.test(id));return guarded.replace("</body>","<script>"+visualCanvasScript({ids,nonce:nonce.current,snap})+"</"+"script></body>");}
    if(!canvasEdit)return guarded;
    const allowed=JSON.stringify([...draft.order,...Object.values(draft.blocks||{}).flatMap(b=>(b.content||[]).map(v=>v.id))]).replace(/</g,"\\u003c");
    const script="<script>(()=>{let from=null;const allowed="+allowed+";const selector='[data-studio-element],[data-section]';function pick(n){if(!(n instanceof Element))return null;const el=n.closest(selector);const id=el?.dataset.studioElement||el?.dataset.section;return allowed.includes(id)?{el,id}:null;}function ready(){document.querySelectorAll(selector).forEach(n=>{const id=n.dataset.studioElement||n.dataset.section;if(!allowed.includes(id))return;n.draggable=true;n.style.outline='1px dashed #5689bc';n.style.cursor='grab';});}new MutationObserver(ready).observe(document.body,{childList:true,subtree:true});ready();document.addEventListener('dragstart',e=>{const hit=pick(e.target);if(!hit)return;from=hit.id;e.dataTransfer.setData('text/plain',from);e.stopPropagation();},true);document.addEventListener('dragover',e=>{if(from&&pick(e.target))e.preventDefault();});document.addEventListener('drop',e=>{const hit=pick(e.target);if(!from||!hit)return;e.preventDefault();parent.postMessage({type:'buildzy-preview-reorder',nonce:"+JSON.stringify(nonce.current)+",from,to:hit.id},'*');from=null;});document.addEventListener('dragend',()=>from=null);document.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();},true);document.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();},true);})();<"+"/script>";
    return guarded.replace("</body>",script+"</body>");
  }, [source, brand, draft, group,customerKind,canvasEdit,inspect,positionEdit,snap,slug,previewProducts]);
  const viewport = device === "Desktop" ? 1280 : device==="Tablet"?768:375;
  const scale = Math.min(1, width / viewport);
  const height = device === "Desktop" ? 720 : 740;
  return (
    <div className="designPreview">
      <div className="previewButtons">
        <strong>Store preview</strong>
        {[["Desktop",Monitor],["Tablet",Tablet],["Mobile",Smartphone]].map(([d,Icon]) => (
          <button
            type="button"
            key={d}
            aria-pressed={d === device} title={d} aria-label={d}
            onClick={() => setDevice(d)}
          >
            <Icon size={19}/>
          </button>
        ))}
        {onSelect&&<button type="button" aria-pressed={inspect} onClick={()=>{setPositionEdit(false);setCanvasEdit(false);setInspect(v=>!v);}}>{inspect?"Finish element selection":"Select element on preview"}</button>}{onReorder&&<button type="button" aria-pressed={canvasEdit} onClick={()=>{setPositionEdit(false);setInspect(false);setCanvasEdit(v=>!v);}}>{canvasEdit?"Finish canvas editing":"Reorder on canvas"}</button>}
        {onPosition&&<button type="button" aria-pressed={positionEdit} onClick={()=>{setInspect(false);setCanvasEdit(false);setPositionEdit(v=>!v);}}>{positionEdit?"Finish positioning":"Position / resize on canvas"}</button>}{positionEdit&&<label className="check"><input type="checkbox" checked={snap} onChange={e=>setSnap(e.target.checked)}/>Snap 5% grid</label>}
        {onOpen&&<button type="button" className="secondary" onClick={onOpen}><Maximize2 size={16}/> Open preview</button>}
      </div>
      <Message text={error} />
      <div
        className="previewFrame"
        ref={frame}
        style={{ height: Math.max(100, Math.ceil(height * scale) + 2) }}
      >
        {html && (
          <iframe
            ref={iframe}
            title="Store layout preview"
            sandbox="allow-scripts"
            tabIndex={-1}
            srcDoc={html}
            style={{
              width: viewport,
              height,
              marginLeft: (-viewport * scale) / 2,
              transform: "scale(" + scale + ")",
            }}
          />
        )}
      </div>
    </div>
  );
}
export default function StoreDesigner({ brand, savedLayout, busy, save, mode="designer",content,extraTabs=[],renderExtra,canvasExit,canvasMessage }) {
  const [history,setHistory]=useState(()=>({past:[],present:readDesign(brand.homepage?.layout),future:[]}));
  const design=history.present;
  function setDesign(update){setHistory(prev=>{const next=typeof update==="function"?update(prev.present):update;if(JSON.stringify(next)===JSON.stringify(prev.present))return prev;return {past:[...prev.past.slice(-39),prev.present],present:next,future:[]};});}
  function undo(){setHistory(prev=>prev.past.length?{past:prev.past.slice(0,-1),present:prev.past.at(-1),future:[prev.present,...prev.future]}:prev);}
  function redo(){setHistory(prev=>prev.future.length?{past:[...prev.past,prev.present],present:prev.future[0],future:prev.future.slice(1)}:prev);}
  const [canvasArea,setCanvasArea]=useState("design");
  const isCanvas=Boolean(canvasExit);
  const journeyMode=mode==="journey"||(isCanvas&&canvasArea==="journey"),contentMode=Object.hasOwn(contentGroups,mode);
  const exitButton=useRef(null),exitDialog=useRef(null);
  const [exitError,setExitError]=useState(""),[exitSaving,setExitSaving]=useState(false);
  const exitSaveLock=useRef(false);
  useEffect(()=>{
    if(!isCanvas)return;
    window.scrollTo(0,0);
    exitButton.current?.focus({preventScroll:true});
  },[isCanvas]);
  const [customerKind,setCustomerKind]=useState("guest"),[checkoutPage,setCheckoutPage]=useState("bag");
  const [studioTarget,setStudioTarget]=useState(journeyMode?"bag":contentMode?(mode==="store"?"header":mode):"website");
  const [group, setGroup] = useState(journeyMode?"journey":contentMode?"content":"studio");
  const [modalOpen,setModalOpen]=useState(false);
  const [previewDevice,setPreviewDevice]=useState("Desktop");
  const device=({Desktop:"base",Tablet:"tablet",Mobile:"mobile"})[previewDevice];
  const modal=useRef(null);
  useEffect(()=>{if(modalOpen&&!modal.current?.open)modal.current?.showModal();},[modalOpen]);
  const dirty =
    JSON.stringify(design) !== JSON.stringify(readDesign(savedLayout));
  const block = design.blocks[group];
  const resetItems=studioItems(design,journeyMode?"journey":contentMode?"content":"universal",mode,checkoutPage);
  const resetTarget=Object.hasOwn(resetItems,studioTarget)?studioTarget:Object.keys(resetItems)[0];
  function resetElement(all){if(!resetTarget)return;if(all&&!window.confirm("Reset all device settings for this element?"))return;setDesign(prev=>{const studio={...prev.studio};if(all)delete studio[resetTarget];else{const entry={...studio[resetTarget]};delete entry[device];studio[resetTarget]=entry;}return {...prev,studio};});}

  useEffect(()=>{if(!journeyMode&&!contentMode&&group!=="studio"&&group!=="order"&&!design.pages?.[group]&&!design.blocks?.[group])setGroup("studio");},[group,design.pages,design.blocks,journeyMode,contentMode]);
  const name = (id) =>
    sectionNames[id] || design.blocks[id]?.title || "Untitled section";
  const [notice, setNotice] = useState("");
  const audit=useMemo(()=>designAudit(design),[design]);
  const [recovery,setRecovery]=useState(()=>({...readRecovery(brand.slug),revision:null}));
  const [recoveryBusy,setRecoveryBusy]=useState(false);
  useEffect(()=>{let live=true;if(mode!=="designer")return;setRecoveryBusy(true);api("/admin/design-recovery").then(x=>{if(live)setRecovery(x);}).catch(e=>{if(live)setNotice("Server recovery unavailable: "+e.message);}).finally(()=>{if(live)setRecoveryBusy(false);});return()=>{live=false;};},[brand.slug,mode,savedLayout]);
  const dragId=useRef(null),contentDrag=useRef(null);
  async function recover(change){if(recoveryBusy||recovery.revision===null){setNotice("Server recovery is unavailable. Export your design instead.");return false;}setRecoveryBusy(true);try{const next=change(recovery);const result=await api("/admin/design-recovery","PUT",{revision:recovery.revision,draft:next.draft,library:next.library});setRecovery(result);return true;}catch(e){setNotice(e.message);return false;}finally{setRecoveryBusy(false);}}
  const matchesDraft=useMemo(()=>{
    if(!isCanvas||!recovery.draft?.layout)return false;
    const saved=JSON.stringify(recovery.draft.layout),current=JSON.stringify(design);
    return current===saved||current===JSON.stringify(readDesign(saved));
  },[isCanvas,design,recovery.draft]);
  const changedSinceSave=dirty&&!matchesDraft;
  useEffect(()=>{
    if(!changedSinceSave)return;
    const guard=e=>{e.preventDefault();e.returnValue="";};
    window.addEventListener("beforeunload",guard);
    return()=>window.removeEventListener("beforeunload",guard);
  },[changedSinceSave]);
  async function draftSave(){
    const written=await recover(old=>({...old,draft:{at:new Date().toISOString(),layout:design}}));
    if(written)setNotice("Draft saved to your store account. Live store unchanged.");
    return written;
  }
  function switchCanvasArea(area){
    if(area===canvasArea)return;
    setCanvasArea(area);
    setGroup(area==="journey"?"journey":"studio");
    setStudioTarget(area==="journey"?checkoutPage:"website");
  }
  function requestExit(){
    if(!changedSinceSave){canvasExit();return;}
    setExitError("");
    exitDialog.current?.showModal();
  }
  async function saveAndExit(){
    if(exitSaveLock.current)return;
    exitSaveLock.current=true;
    setExitSaving(true);
    setExitError("");
    try{
      if(await draftSave()){exitDialog.current?.close();canvasExit();}
      else setExitError("Draft could not be saved. Stay in Studio and retry, or discard these edits.");
    }finally{exitSaveLock.current=false;setExitSaving(false);}
  }
  function restoreLayout(layout){if(!layout||!window.confirm("Load this snapshot into the editor? Live store remains unchanged until Save design."))return;setDesign(readDesign(JSON.stringify(layout)));setGroup("studio");}
  function copySection(){const id="block-"+crypto.randomUUID();setDesign(prev=>duplicateSection(prev,group,id));setGroup(id);}
  function copyPage(){const id="page-"+crypto.randomUUID();setDesign(prev=>{let next={...prev,pages:{...prev.pages,[id]:{...prev.pages[group],title:(prev.pages[group].title+" copy").slice(0,100),published:false,nav:false}}};if(prev.studio[group])next.studio={...prev.studio,[id]:structuredClone(prev.studio[group])};for(const [key,b] of Object.entries(prev.blocks))if(b.page===group)next=duplicateSection(next,key,"block-"+crypto.randomUUID(),id);return next;});setGroup(id);}
  async function saveSection(){if(await recover(old=>({...old,library:[{id:crypto.randomUUID(),title:name(group),layout:{blocks:{[group]:design.blocks[group]},studio:design.studio,order:[group]}} ,...old.library].slice(0,20)})))setNotice("Section saved to your store library.");}
  function insertSection(item){const oldId=item.layout.order[0],newId="block-"+crypto.randomUUID();setDesign(prev=>{const cloned=duplicateSection({...item.layout},oldId,newId,"home");const b=cloned.blocks[newId];const studio={...prev.studio};for(const id of [newId,...b.content.map(v=>v.id)])if(cloned.studio[id])studio[id]=cloned.studio[id];return {...prev,studio,blocks:{...prev.blocks,[newId]:b},order:[...prev.order,newId]};});setGroup(newId);}
  async function importLayout(file){if(!file)return;try{if(file.size>200000)throw Error("Template file too large.");const raw=JSON.parse(await file.text());if(!raw||typeof raw!=="object"||Array.isArray(raw)||JSON.stringify(raw).length>48000)throw Error("Invalid layout template.");if(!window.confirm("Load this design template into the editor? Your live design stays unchanged until Save design."))return;setDesign(readDesign(JSON.stringify(raw)));setGroup("studio");setNotice("Template loaded. Preview and save when ready.");}catch(e){setNotice(e.message);}}
  function exportLayout(){const url=URL.createObjectURL(new Blob([JSON.stringify(design,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=brand.slug+"-design.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

  const [uploading,setUploading]=useState(false);
  function addPage(){const id="page-"+crypto.getRandomValues(new Uint32Array(2)).join("-");setDesign(prev=>({...prev,pages:{...prev.pages,[id]:{title:"New page",published:false,nav:true}}}));setGroup(id);}
  function editPage(key,value){setDesign(prev=>({...prev,pages:{...prev.pages,[group]:{...prev.pages[group],[key]:value}}}));}
  function removePage(){setDesign(prev=>{const pages={...prev.pages},studio={...prev.studio};delete pages[group];delete studio[group];const blocks=Object.fromEntries(Object.entries(prev.blocks).map(([id,b])=>[id,b.page===group?{...b,page:"home",visible:false}:b]));return {...prev,pages,studio,blocks};});setGroup("studio");}
  function addContent(kind){const id="element-"+crypto.getRandomValues(new Uint32Array(2)).join("-");updateBlock("content",[...(block.content||[]),{id,kind,text:"",url:"",alt:"",label:"",ids:""}]);}
  function editContent(i,key,value){updateBlock("content",block.content.map((v,n)=>n===i?{...v,[key]:value}:v));}
  function moveContent(i,step){const content=[...block.content];[content[i],content[i+step]]=[content[i+step],content[i]];updateBlock("content",content);}
  function removeContent(i){const id=block.content[i].id;setDesign(prev=>{const studio={...prev.studio};delete studio[id];return {...prev,studio,blocks:{...prev.blocks,[group]:{...prev.blocks[group],content:prev.blocks[group].content.filter((_,n)=>n!==i)}}};});}
  function addBlock() {
    const title=window.prompt("Name your new section","New section");if(!title?.trim())return;
    const id = "block-" + crypto.getRandomValues(new Uint32Array(2)).join("-");
    setDesign((prev) => ({
      ...prev,
      blocks: {
        ...prev.blocks,
        [id]: {
          title: title.trim().slice(0,100),
          text: "",
          image: "",
          layout: "vertical",
          align: "left",
          visible: true,
          page:Object.hasOwn(prev.pages||{},group)?group:"home",content:[],
        },
      },
      order: [...prev.order, id],
    }));
    setGroup(id);
  }
  function updateBlock(key, value) {
    setDesign((prev) => ({
      ...prev,
      blocks: {
        ...prev.blocks,
        [group]: { ...prev.blocks[group], [key]: value },
      },
    }));
  }
  function removeBlock() {
    if(!Object.hasOwn(design.blocks,group)||!window.confirm("Delete only section: "+name(group)+"? Its content will be removed. Other sections will remain. Use Undo before saving if needed."))return;
    const sectionId=group;
    setDesign(prev=>{
      if(!Object.hasOwn(prev.blocks,sectionId))return prev;
      const blocks={...prev.blocks},studio={...prev.studio};
      const removed=blocks[sectionId];
      delete blocks[sectionId];delete studio[sectionId];
      const retainedIds=new Set(Object.values(blocks).flatMap(b=>(b.content||[]).map(v=>v.id)));
      for(const v of removed.content||[])if(!retainedIds.has(v.id))delete studio[v.id];
      return {...prev,blocks,studio,order:prev.order.filter(id=>id!==sectionId)};
    });
    setStudioTarget("website");setGroup("studio");
  }
  function submit() {
    if(uploading)return;
    if (
      Object.values(design.blocks).some(
        (b) => b.image && !/^https:\/\/[^\s/]+/i.test(b.image),
      )
    ) {
      setNotice("Use a direct HTTPS image URL in each custom section.");
      return;
    }
    for(const b of Object.values(design.blocks))for(const v of b.content||[])if(["image","video","button"].includes(v.kind)&&!cleanStudioUrl(v.url)){setNotice("Use a valid HTTPS URL for every image, video and button block.");return;}
    const pages=cleanPages(design.pages),blocks=Object.fromEntries(Object.entries(design.blocks).map(([id,b])=>[id,{...b,content:cleanSectionContent(b.content)}]));
    const normalized={...design,pages,blocks,tokens:cleanDesignTokens(design.tokens),stylePresets:cleanStylePresets(design.stylePresets),studio:cleanStudio(design.studio,blocks,pages)};
    if(Object.entries(design.tokens||{}).some(([k,v])=>v!==""&&!Object.hasOwn(normalized.tokens,k))){setNotice("Check global design token values.");return;}
    for(const [target,entry] of Object.entries(design.studio||{}))for(const [device,values] of Object.entries(entry))for(const [k,v] of Object.entries(values))if(v!==""&&!Object.hasOwn(normalized.studio[target]?.[device]||{},k)){setNotice("Check the "+k+" value for "+target+" ("+device+").");return;}
    if (JSON.stringify(normalized).length > 48000) {
      setNotice(
        "Layout exceeds the store setting size. Shorten the custom section text or image URLs.",
      );
      return;
    }
    const issues=designAudit(normalized);if(issues.some(x=>x.level==="error")){setNotice("Resolve design validation errors before publishing.");return;}
    if(issues.length&&!window.confirm("Design has "+issues.length+" accessibility warnings. Publish anyway?"))return;
    setNotice("");
    // Previous published layout is captured by the server in the same transaction as publishing.
    if(isCanvas){
      const published=readDesign(JSON.stringify(normalized));
      setHistory(prev=>prev.present===design?{...prev,present:published}:prev);
      save(published);
    }else save(normalized);
  }
  function move(i, step) {
    setDesign((prev) => {
      const order = [...prev.order];
      [order[i], order[i + step]] = [order[i + step], order[i]];
      return { ...prev, order };
    });
  }
  const Layout=isCanvas?"main":React.Fragment;
  return (
    <Layout {...(isCanvas?{className:"bzCanvasWorkspace","aria-label":"Buildzy Canvas"}:{})}>
    {canvasExit&&<>
      <header className="bzCanvasToolbar">
        <button className="secondary" ref={exitButton} type="button" disabled={busy||uploading} onClick={requestExit}><ArrowLeft size={17} aria-hidden="true"/> Exit Studio</button>
        <h1>Buildzy Canvas</h1>
        <nav aria-label="Canvas editor area">
          <button type="button" aria-pressed={canvasArea==="design"} onClick={()=>switchCanvasArea("design")}>Storefront</button>
          <button type="button" aria-pressed={canvasArea==="journey"} onClick={()=>switchCanvasArea("journey")}>Checkout</button>
        </nav>
        <span className="bzCanvasStatus" role="status">{changedSinceSave?"Unsaved edits":dirty?"Draft saved":"Published layout"}</span>
        <button type="button" className="secondary" disabled={busy||uploading||recoveryBusy||recovery.revision===null||!changedSinceSave} onClick={draftSave}>Save draft</button>
        <button type="button" className="cta" disabled={busy||uploading||!dirty} onClick={submit}>Publish design</button>
      </header>
      <Message text={canvasMessage}/>
      {recovery.draft&&!changedSinceSave&&!dirty&&<div className="bzCanvasResume"><button type="button" className="secondary" onClick={()=>{restoreLayout(recovery.draft.layout);if(canvasArea==="journey")setGroup("journey");}}>Resume saved draft</button></div>}
      <dialog className="bzCanvasExitDialog" ref={exitDialog} aria-labelledby="bz-canvas-exit-title" onCancel={e=>{if(exitSaving)e.preventDefault();}}>
        <h2 id="bz-canvas-exit-title">Exit with unsaved edits?</h2>
        <p>Save a draft to continue later, or discard these edits. Your live store will not change.</p>
        {exitError&&<p role="alert">{exitError}</p>}
        {recovery.revision===null&&<p role="status">Draft saving is unavailable. Stay in Studio to keep editing.</p>}
        <div className="actions">
          <button className="secondary" type="button" autoFocus disabled={exitSaving} onClick={()=>exitDialog.current?.close()}>Stay in Studio</button>
          <button className="secondary" type="button" disabled={exitSaving} onClick={()=>{exitDialog.current?.close();canvasExit();}}>Discard edits</button>
          <button className="cta" type="button" disabled={exitSaving||recoveryBusy||recovery.revision===null} onClick={saveAndExit}>{exitSaving?"Saving draft…":"Save draft and exit"}</button>
        </div>
      </dialog>
    </>}
    <div className="bzDesignerStack"><div className={"bzDesignerTabFrame bzHasAttachedTabs"}>
      {!journeyMode&&!contentMode&&<div className="bzAttachedTabs" role="tablist" aria-label="Design studio view"><button type="button" role="tab" aria-selected={group!=="order"} onClick={()=>setGroup("studio")}>Universal Design Editor</button><button type="button" role="tab" aria-selected={group==="order"} onClick={()=>setGroup("order")}><GripVertical size={17}/> Homepage Section Order (Drag & Drop)</button></div>}
      {journeyMode&&<div className="bzAttachedTabs" role="tablist" aria-label="Customer type">{[["guest","Guest User"],["signed","Signed in User"]].map(([id,label])=><button key={id} type="button" role="tab" aria-selected={customerKind===id} onClick={()=>{setCustomerKind(id);if(id==="guest"&&checkoutPage.startsWith("customer-")){setCheckoutPage("bag");setStudioTarget("bag");}}}>{label}</button>)}</div>}
      {contentMode&&<div className="bzAttachedTabs bzContentTabs" role="tablist" aria-label="Content page tabs">{[["content",({store:"Store Branding",hero:"Hero Content",collections:"Category Content",featured:"Featured Products",catalog:"Catalog Content",story:"Story Content",footer:"Footer Content"})[mode]],["studio","Section Styling"],...contentGroups[mode].map(k=>[k,designGroups[k][0]]),...extraTabs].map(([id,label])=><button key={id} type="button" role="tab" aria-selected={group===id} onClick={()=>setGroup(id)}>{label}</button>)}</div>}
      <section className="panel adminDesignerLayout" role="tabpanel" aria-label={contentMode?mode+" "+group:journeyMode?(customerKind==="guest"?"Guest User":"Signed in User"):group==="order"?"Homepage Section Order":"Design Studio"}>
      {extraTabs.some(([id])=>id===group)?<><h2>{extraTabs.find(([id])=>id===group)[1]}</h2>{renderExtra(group)}</>:<>
      {group!=="content"&&<div className="bzDesignerTop"><div className="bzStudioActions"><button type="button" className="secondary" title="Undo" aria-label="Undo" disabled={!history.past.length} onClick={undo}><Undo2 size={18}/></button><button type="button" className="secondary" title="Redo" aria-label="Redo" disabled={!history.future.length} onClick={redo}><Redo2 size={18}/></button></div>{contentMode&&<h2>Section design</h2>}{(journeyMode||group==="studio")&&<div className="bzStudioActions"><button type="button" className="secondary" title="Reset this device" aria-label="Reset this device" disabled={!resetTarget} onClick={()=>resetElement(false)}><RotateCcw size={18}/></button><button type="button" className="secondary" title="Reset selected element styling (does not delete content)" aria-label="Reset selected element styling" disabled={!resetTarget} onClick={()=>resetElement(true)}><Trash2 size={18}/></button></div>}</div>}
      <div className="designWorkspace bzContextWorkspace">
        <div className="form adminDesignerFields">
          {contentMode&&<div className="adminGridFull" hidden={group!=="content"}>{content}</div>}
          {group==="content"?null:journeyMode?<>
          <JourneyEditor design={design} change={setDesign} kind={customerKind} page={checkoutPage}/>
          <div className="bzCheckoutTabFrame"><div className="bzCheckoutAttachedTabs" role="tablist" aria-label="Checkout page">{checkoutPages.filter(([id])=>customerKind==="signed"||!id.startsWith("customer-")).map(([id,label])=><button key={id} type="button" role="tab" aria-selected={checkoutPage===id} onClick={()=>{setCheckoutPage(id);setStudioTarget(id);}}>{label}</button>)}</div>
          <section className="bzCheckoutTabPanel" role="tabpanel" aria-label={checkoutPages.find(([id])=>id===checkoutPage)?.[1]}><JourneyEditor design={design} change={setDesign} kind={customerKind} page={checkoutPage} part="page"/>
          <StudioEditor key={checkoutPage} design={design} change={setDesign} target={studioTarget} setTarget={setStudioTarget} scope="journey" page={checkoutPage} device={device} externalReset/></section></div></>:group!=="order"?<>{!contentMode&&Object.keys(design.pages||{}).length+Object.keys(design.blocks).length>0&&<div className="bzDesignerTabs" role="tablist" aria-label="Custom content editors">{[["studio","Design elements"],...Object.entries(design.pages||{}).map(([id,p])=>[id,"Page: "+p.title]),...Object.keys(design.blocks).map(id=>[id,name(id)])].map(([id,label])=><button key={id} type="button" role="tab" aria-selected={group===id} onClick={()=>setGroup(id)}>{label}</button>)}</div>}</>:null}
          {journeyMode||group==="content"?null:group==="studio"?<StudioEditor design={design} change={setDesign} target={studioTarget} setTarget={setStudioTarget} scope={contentMode?"content":"universal"} section={mode} device={device} externalReset/>:group === "order" ? (
            <ol className="sectionOrder">
              {design.order.map((id, i) => (
                <li className="bzDragOrderRow" key={id} draggable onDragStart={e=>{dragId.current=id;e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",id);}} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const from=dragId.current;dragId.current=null;setDesign(prev=>({...prev,order:moveSection(prev.order,from,id)}));}} onDragEnd={()=>{dragId.current=null;}}><span className="bzDragHandle" title="Drag to reorder"><GripVertical size={19}/> Drag</span>
                  <span>{name(id)}</span>
                  {[-1, 1].map((step) => (
                    <button
                      type="button"
                      key={step}
                      aria-label={
                        "Move " + name(id) + (step < 0 ? " up" : " down")
                      }
                      disabled={i + step < 0 || i + step >= design.order.length}
                      onClick={() => move(i, step)}
                    >
                      {step < 0 ? "↑" : "↓"}
                    </button>
                  ))}
                </li>
              ))}
            </ol>
          ) : design.pages?.[group] ? (<><label>Page title<input value={design.pages[group].title} maxLength={100} onChange={e=>editPage("title",e.target.value)}/></label><label>SEO title<input maxLength={120} value={design.pages[group].seo?.title||""} onChange={e=>editPage("seo",{...design.pages[group].seo,title:e.target.value})}/></label><label>Meta description<textarea maxLength={320} value={design.pages[group].seo?.description||""} onChange={e=>editPage("seo",{...design.pages[group].seo,description:e.target.value})}/></label><label className="check"><input type="checkbox" checked={!!design.pages[group].seo?.noindex} onChange={e=>editPage("seo",{...design.pages[group].seo,noindex:e.target.checked})}/>Request search engines not to index this page</label><label className="check"><input type="checkbox" checked={design.pages[group].published} onChange={e=>editPage("published",e.target.checked)}/>Publish page</label><label className="check"><input type="checkbox" checked={design.pages[group].nav} onChange={e=>editPage("nav",e.target.checked)}/>Show in storefront navigation</label><div className="bzStudioActions"><button type="button" className="secondary" onClick={addBlock}>Add section to this page</button><button type="button" className="secondary" disabled={Object.keys(design.pages).length>=25} onClick={copyPage}>Duplicate page</button><button type="button" className="remove" onClick={removePage}>Remove page (sections retained hidden)</button></div><p>Page ID: {group}</p></>) : block ? (
            <>
              <div className="adminGridFull bzCustomSectionSettings" style={{display:"grid",gridTemplateColumns:"minmax(0,1fr)",gap:16,width:"100%"}}>
              <label className="check bzCustomSectionVisible" style={{display:"flex",flexDirection:"row",alignItems:"center",gap:8,width:"fit-content"}}>
                <input
                  type="checkbox"
                  checked={block.visible}
                  onChange={(e) => updateBlock("visible", e.target.checked)}
                />
                Show on storefront
              </label>
              <div className="bzCustomSectionMainRow" style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:12,alignItems:"end"}}>
              <label>Page<select value={block.page||"home"} onChange={e=>updateBlock("page",e.target.value)}><option value="home">Home page</option>{Object.entries(design.pages||{}).map(([id,p])=><option key={id} value={id}>{p.title}</option>)}</select></label>
              <label>
                Section heading
                <input
                  aria-label="Custom section heading"
                  value={block.title}
                  onChange={(e) => updateBlock("title", e.target.value)}
                />
              </label>
              <label>
                Section layout
                <select
                  aria-label="Custom section layout"
                  value={block.layout}
                  onChange={(e) => updateBlock("layout", e.target.value)}
                >
                  <option value="vertical">Stacked</option>
                  <option value="horizontal">Side by side</option>
                </select>
              </label>
              <label>
                Text alignment
                <select
                  aria-label="Custom section text alignment"
                  value={block.align}
                  onChange={(e) => updateBlock("align", e.target.value)}
                >
                  {["left", "center", "right"].map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              </div>
              <div className="bzCustomSectionText"><DescriptionEditor key={group} label="Custom section text" maxLength={4000} value={block.text} onChange={v=>updateBlock("text",v)}/></div>
              <div className="adminGridFull bzSectionMediaRow"><ImageUrlField label="Photo URL (optional)" value={block.image} onChange={v=>updateBlock("image",v)} onError={setNotice} onBusy={setUploading} disabled={uploading}/></div>
              </div>
              <div className="bzStudioEditor adminGridFull"><h3>Content blocks</h3><div className="bzStudioFields bzCustomGalleryRow" style={{display:"grid",gridTemplateColumns:"repeat(5,minmax(0,1fr))",gap:12,alignItems:"end"}}>
<label>Gallery layout<select value={block.galleryLayout||"stack"} onChange={e=>updateBlock("galleryLayout",e.target.value)}>{[["stack","Stacked"],["side","Side by side"],["grid","Grid"],["slider","Slider"],["mosaic-left","Mosaic — large left + two right"],["mosaic-right","Mosaic — large right + two left"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
<label>Desktop columns<select value={block.galleryColumns||"3"} onChange={e=>updateBlock("galleryColumns",e.target.value)}>{["2","3","4","5","6"].map(v=><option key={v}>{v}</option>)}</select></label>
<label>Mobile columns<select value={block.galleryMobile||"1"} onChange={e=>updateBlock("galleryMobile",e.target.value)}>{["1","2","3"].map(v=><option key={v}>{v}</option>)}</select></label>
<label>Image ratio<select value={block.galleryRatio||"natural"} onChange={e=>updateBlock("galleryRatio",e.target.value)}>{[["natural","Original"],["1/1","Square"],["4/3","Landscape"],["3/4","Portrait"],["16/9","Wide"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
<label>Content gap (px)<input type="number" min="0" max="60" value={block.galleryGap??12} onChange={e=>updateBlock("galleryGap",Math.max(0,Math.min(60,Number(e.target.value))))}/></label></div><div className="bzStudioActions">{["text","image","video","button","products"].map(k=><button key={k} type="button" className="secondary" onClick={()=>addContent(k)} disabled={(block.content||[]).length>=30}>Add {k}</button>)}</div>{(block.content||[]).map((v,i)=><fieldset key={v.id} className="bzStudioFields" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const from=contentDrag.current;contentDrag.current=null;if(!from||from===v.id)return;setDesign(prev=>{const b=prev.blocks[group];if(!b)return prev;const ids=b.content.map(c=>c.id),next=moveSection(ids,from,v.id);return {...prev,blocks:{...prev.blocks,[group]:{...b,content:next.map(id=>b.content.find(c=>c.id===id))}}};});}}><legend draggable onDragStart={e=>{contentDrag.current=v.id;e.dataTransfer.setData("text/plain",v.id);e.dataTransfer.effectAllowed="move";}} onDragEnd={()=>{contentDrag.current=null;}} style={{cursor:"grab"}}><span className="bzDragHandle"><GripVertical size={17}/> Drag · {i+1}. {v.kind}</span></legend>{v.kind==="text"?<div className="bzStudioWide"><DescriptionEditor label="Content block text" maxLength={4000} value={v.text||""} onChange={value=>editContent(i,"text",value)}/></div>:v.kind==="products"?<label className="bzStudioWide">Product IDs (comma separated, blank = latest)<input value={v.ids||""} onChange={e=>editContent(i,"ids",e.target.value)}/></label>:<>{v.kind==="image"?<div className="bzStudioWide bzContentImageRow"><ImageUrlField label="Image HTTPS URL" value={v.url} onChange={url=>editContent(i,"url",url)} onError={setNotice} onBusy={setUploading} disabled={uploading} extraField={<label className="bzImageAlt">Alternative text<input value={v.alt||""} onChange={e=>editContent(i,"alt",e.target.value)}/></label>}/></div>:<label className="bzStudioWide">HTTPS URL<input value={v.url||""} onChange={e=>editContent(i,"url",e.target.value)}/></label>}{v.kind!=="image"&&<label>{v.kind==="button"?"Button label":"Alternative text"}<input value={v.kind==="button"?v.label||"":v.alt||""} onChange={e=>editContent(i,v.kind==="button"?"label":"alt",e.target.value)}/></label>}</>}<div className="bzStudioActions bzStudioWide"><button type="button" disabled={!i} onClick={()=>moveContent(i,-1)}>↑</button><button type="button" disabled={i===block.content.length-1} onClick={()=>moveContent(i,1)}>↓</button><button type="button" onClick={()=>{setStudioTarget(v.id);setGroup("studio");}}>Style block</button><button type="button" className="remove" onClick={()=>removeContent(i)}>Remove</button></div></fieldset>)}</div>
              <div className="adminGridFull bzStudioActions bzCustomSectionActions" style={{display:"flex",width:"100%",alignItems:"center",gap:12,flexWrap:"wrap"}}><button type="button" className="secondary" disabled={recoveryBusy||recovery.revision===null} onClick={saveSection}>Save reusable section</button><button type="button" className="secondary" onClick={copySection}>Duplicate section</button><button className="remove" style={{marginLeft:"auto",width:"auto"}} type="button" onClick={removeBlock}>Delete section</button></div>
            </>
          ) : (
            Object.entries(designGroups[group]?.[1]||{}).map(
              ([key, [label, choices]]) => (
                <label key={key}>
                  {label}
                  <select
                    aria-label={label}
                    value={design[key]}
                    onChange={(e) =>
                      setDesign(prev=>{const value=e.target.value;const next={...prev,[key]:value};if(/^card(?:Meta|Name|Unit|Description|Promo|Variant|Buy|Share)Position$/.test(key)){const other=Object.keys(prev).find(k=>k!==key&&/^card(?:Meta|Name|Unit|Description|Promo|Variant|Buy|Share)Position$/.test(k)&&prev[k]===value);if(other)next[other]=prev[key];}return next;})
                    }
                  >
                    {Object.entries(choices).map(([v, name]) => (
                      <option key={v} value={v}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              ),
            )
          )}
          {!journeyMode&&!contentMode&&<details className="adminGridFull bzDesignRecovery"><summary>Drafts, backups & reusable sections</summary><div className="bzStudioActions"><button type="button" disabled={recoveryBusy||recovery.revision===null} onClick={draftSave}>Save draft</button><button type="button" disabled={!recovery.draft} onClick={()=>restoreLayout(recovery.draft?.layout)}>Load draft</button><button type="button" onClick={exportLayout}>Export design template</button><label>Import design template<input type="file" accept=".json,application/json" onChange={e=>{importLayout(e.target.files?.[0]);e.target.value="";}}/></label><button type="button" disabled={recoveryBusy||recovery.revision===null} onClick={async()=>{const local=readRecovery(brand.slug);if(!window.confirm("Import older browser draft and reusable sections? Current server draft is preserved when present."))return;if(await recover(old=>({...old,draft:old.draft||local.draft,library:[...new Map([...old.library,...local.library].map(x=>[x.id,x])).values()].slice(0,20)})))setNotice("Browser draft and sections imported. Older browser history remains on this device.");}}>Import browser backups</button></div><h3>Previous published layout snapshots</h3>{recovery.versions.map((v,i)=><div key={i} className="bzStudioActions"><span>{new Date(v.at).toLocaleString()}</span><button type="button" onClick={()=>restoreLayout(v.layout)}>Restore to editor</button></div>)}<h3>Reusable sections</h3>{recovery.library.map(item=><div key={item.id} className="bzStudioActions"><span>{item.title}</span><button type="button" onClick={()=>insertSection(item)}>Insert section</button><button type="button" className="remove" onClick={()=>recover(old=>({...old,library:old.library.filter(x=>x.id!==item.id)}))}>Remove</button></div>)}<small>Recovery snapshots are stored in this store account. Older browser-only backups can be exported separately.</small></details>}
          {group!=="content"&&<details className="adminGridFull bzDesignRecovery"><summary>Design validation & accessibility ({audit.length})</summary><small>Checks cover custom content and explicit styles, not a full rendered accessibility audit.</small><p>Layout size: {JSON.stringify(design).length.toLocaleString()} / 48,000 characters</p>{audit.length?audit.map((x,i)=><p key={i}>{x.level}: {x.message}</p>):<p>No issues found by these checks.</p>}</details>}{group!=="content"&&changedSinceSave && <small className="adminGridFull">Unsaved design</small>}
          <div className="adminGridFull"><Message text={notice} /></div>
          {!journeyMode&&!contentMode&&group!=="order"&&<div className="adminDesignerActions bzTwoActions"><button type="button" className="secondary" onClick={addPage} disabled={Object.keys(design.pages||{}).length>=25}>Add custom page</button><button type="button" className="secondary" onClick={addBlock}>
            Add custom section
          </button></div>}
          {group!=="content"&&<div className="adminDesignerActions bzTwoActions">
          {!canvasExit&&<button
            className="cta"
            type="button"
            disabled={busy||uploading}
            onClick={submit}
          >
            Save design
          </button>}
          {!journeyMode&&!contentMode&&<button
            className="secondary"
            type="button"
            disabled={busy}
            onClick={() =>
              setDesign({
                ...readDesign(),
                studio:design.studio,pages:design.pages,journey:design.journey,tokens:design.tokens,stylePresets:design.stylePresets,
                blocks: design.blocks,
                order: [
                  ...Object.keys(sectionNames),
                  ...Object.keys(design.blocks),
                ],
              })
            }
          >
            Preview default layout
          </button>}</div>}
        </div>
      </div></>}</section></div>
      <section className="panel bzSeparatePreview"><Preview
          slug={brand.slug}
          brand={brand}
          design={design}
          group={journeyMode?checkoutPage:contentMode?(mode==="store"?"header":mode):group==="studio"?studioTarget:group} customerKind={customerKind} device={previewDevice} onDevice={setPreviewDevice} onSelect={!journeyMode&&!contentMode?id=>{setStudioTarget(id);setGroup("studio");if(id.startsWith("customer-"))setCustomerKind("signed");}:undefined} onReorder={!journeyMode&&!contentMode?(from,to)=>setDesign(prev=>reorderCanvas(prev,from,to)):undefined} onPosition={!journeyMode&&!contentMode?(id,box)=>setDesign(prev=>updateVisualBox(prev,id,device,box)):undefined} onOpen={()=>setModalOpen(true)}
        /></section>
      {modalOpen&&<dialog ref={modal} className="adminDesignerDialog" aria-label="Store preview" onClose={()=>setModalOpen(false)} onClick={e=>{if(e.target===modal.current)modal.current.close();}}><div className="adminDesignerPreviewHeading"><h3>Store preview</h3><button type="button" className="secondary" onClick={()=>modal.current.close()}>Close preview</button></div><Preview slug={brand.slug} brand={brand} design={design} group={journeyMode?checkoutPage:contentMode?(mode==="store"?"header":mode):group==="studio"?studioTarget:group} customerKind={customerKind} device={previewDevice} onDevice={setPreviewDevice} onSelect={!journeyMode&&!contentMode?id=>{setStudioTarget(id);setGroup("studio");if(id.startsWith("customer-"))setCustomerKind("signed");}:undefined} onReorder={!journeyMode&&!contentMode?(from,to)=>setDesign(prev=>reorderCanvas(prev,from,to)):undefined} onPosition={!journeyMode&&!contentMode?(id,box)=>setDesign(prev=>updateVisualBox(prev,id,device,box)):undefined}/></dialog>}
    </div>
    </Layout>
  );
}