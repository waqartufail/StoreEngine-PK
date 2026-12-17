import {CanvasCopy,CanvasCopyScope} from "./CanvasInlineCopy";
import {CanvasProductFinder} from "./CanvasProductFinder";
import {canvasProductBadges} from "../../checkout-service/buildzyCanvas.mjs";
import React,{useEffect,useId,useRef,useState,useSyncExternalStore} from "react";
import {Link2} from "lucide-react";
import icons from "./socialIcons.json";
import {canvasSocial,canvasPromo,canvasChildren} from "../../checkout-service/buildzyCanvas.mjs";
import "./canvasSurface.css";
import "./canvasControls.css";
import {CanvasQuickLook} from "./CanvasQuickLook";
import {useCanvasAutoSize} from "./useCanvasAutoSize";
import {CanvasIcon} from "./CanvasIcon";
import {CanvasHeaderAction} from "./CanvasHeaderRow";
export {CanvasIcon} from "./CanvasIcon";
import {RichContent,isRichText} from "./RichTextEditor";
import {paletteTokens} from "../../checkout-service/canvasAppearance.mjs";
const socialBrandColors={facebook:"#0866ff",whatsapp:"#25d366",x:"#0f1419",linkedin:"#0a66c2",pinterest:"#e60023"};
export function CanvasSocialIcon({name}){
 const gradient=useId();
 if(!icons[name])return <Link2 size={18} aria-hidden="true"/>;
 return <svg className="bzCanvasSocialGlyph" viewBox="0 0 24 24" aria-hidden="true" style={{fill:name==="instagram"?`url(#${gradient})`:socialBrandColors[name]}}>
   {name==="instagram"&&<defs><linearGradient id={gradient} x1="10%" y1="100%" x2="85%" y2="0%"><stop stopColor="#ffdc80"/><stop offset=".33" stopColor="#f77737"/><stop offset=".64" stopColor="#e1306c"/><stop offset="1" stopColor="#833ab4"/></linearGradient></defs>}
   <path d={icons[name]}/>
 </svg>;
}
export function canvasBackground(color,image,appearance,ink){
 const colors=paletteTokens(appearance,{fill:appearance?"var(--surface)":color||undefined,ink:appearance?"var(--ink)":ink||undefined});
 const photo=image?'url("'+image+'")':undefined;
 const gradient=colors.fill?.startsWith("linear-gradient(");
 return {backgroundColor:gradient?undefined:colors.fill,backgroundImage:[photo,gradient?colors.fill:undefined].filter(Boolean).join(", ")||undefined,color:colors.ink};
}
export const canvasBlockBox=b=>({"--bz-canvas-width":b.width+"%","--bz-canvas-left":b.left+"%","--bz-canvas-top":b.top+"px"});
export function CanvasPanelChildren({block,studio=false,children,...events}){
 const {mode,columns,gap,padding}=block.panel;
 const panel=useRef(null);
 useCanvasAutoSize(panel,mode==="free");
 return <div ref={panel} className="bzCanvasPanelChildren" data-studio={studio} data-mode={mode} data-canvas-container={block.id} style={{
   "--bz-panel-columns":columns,"--bz-panel-gap":gap+"px","--bz-panel-padding":padding+"px",minHeight:54,
 }} {...events}>{children}</div>;
}
export function CanvasPage({page,children,renderBlock}){
 const root=useRef(null);
 useCanvasAutoSize(root,page?.layout==="free");
 const render=(parent="")=>canvasChildren(page?.blocks,parent).map(b=>{
   const nested=b.type==="panel"?<CanvasPanelChildren block={b}>{render(b.id)}</CanvasPanelChildren>:null;
   return <div className="bzCanvasPublishedSlot" data-canvas-slot key={b.id} style={canvasBlockBox(b)}>{renderBlock?renderBlock(b,nested):<CanvasBlock block={b}>{nested}</CanvasBlock>}</div>;
 });
 return <div ref={root} className="bzCanvasPublishedPage" data-layout={page?.layout} style={canvasBackground(page?.color,page?.image,page?.appearance)}>
   {render()}{children}
 </div>;
}
const isInteractive=target=>target.closest?.("button,a,input,select,textarea,label,video[controls],iframe,[role=button],[data-bz-inline-copy]");
const revealKeys=["Enter"," "];
export function CanvasBlock({editCopy,...props}){
 return <CanvasCopyScope edit={editCopy}><CanvasBlockContent {...props}/></CanvasCopyScope>;
}
function CanvasBlockContent({block:b,preview=false,test=false,children,anchor,finderResolve}){
 const [choice,C]=useState(0),[active,A]=useState(false),[open,O]=useState(null),[mediaError,M]=useState(false);
 const lightbox=useRef(null),heroHint=useId(),hovered=useRef(false);
 useEffect(()=>{A(false);M(false);},[b.media,b.mediaKind,b.hover,b.trigger]);
 useEffect(()=>{if(open&&lightbox.current&&!lightbox.current.open)lightbox.current.showModal();},[open]);
 const photos=b.images||[],current=photos[choice%Math.max(photos.length,1)];
 const legacyBg=!b.composition&&!["hero","image"].includes(b.type)?b.image:"";
 const style={...canvasBackground(b.background,b.backgroundImage||legacyBg,b.appearance,b.color),minHeight:b.height,textAlign:b.align};
 const title=b.label&&<h2><CanvasCopy field="label">{b.label}</CanvasCopy></h2>;
 const copy=b.text&&(isRichText(b.text)?<CanvasCopy field="text" as="div"><RichContent value={b.text}/></CanvasCopy>:<p><CanvasCopy field="text">{b.text}</CanvasCopy></p>);
 const action=b.action&&b.href&&<a href={preview?undefined:b.href} className="cta"><CanvasCopy field="action">{b.action}</CanvasCopy></a>;
 const body=(cta=action,heading=title)=><>{heading}{copy}{cta}</>;
 const presented=(cta=action,heading=title)=>{
   if(!b.composition||b.composition==="text")return <div className="bzCanvasEffectTarget">{body(cta,heading)}</div>;
   const media=b.image&&<img className="bzCanvasSectionPhoto" src={b.image} alt={b.alt} loading="lazy" style={{objectFit:b.fit,"--bz-section-photo-height":Math.max(150,b.height)+"px"}}/>;
   return <div className="bzCanvasSectionComposition" data-composition={b.composition} data-has-photo={!!media}>
     {media}{(b.composition!=="photo"||!media)&&<div className="bzCanvasSectionCopy bzCanvasEffectTarget">{body(cta,heading)}</div>}
   </div>;
 };
 const navigate=photos.length>1&&<div className="bzCanvasSlideButtons"><button type="button" aria-label="Previous image" onClick={()=>C(n=>(n-1+photos.length)%photos.length)}>‹</button><button type="button" aria-label="Next image" onClick={()=>C(n=>(n+1)%photos.length)}>›</button></div>;
 if(b.type==="hero"){
   const cover=b.composition!=="text"&&(b.layout==="slider"&&current?.url||b.image);
   const promo=canvasPromo(b.media,b.mediaKind),live=!preview||test;
   const enabled=live&&!!promo;
   const reveal=next=>A(next);
   return <section className="bzCanvasHeroBlock" style={{...style,...(promo?.type==="embed"?{minHeight:Math.max(b.height,250)}:{})}} data-motion={b.hover} data-reveal={active} data-media={promo?.type} data-interactive={enabled} data-canvas-hover={!promo?b.hover:undefined}
     tabIndex={enabled?0:undefined} aria-label={enabled?"Promotional banner":undefined} aria-describedby={enabled?heroHint:undefined}
     onPointerEnter={e=>{if(enabled&&b.trigger==="hover"&&e.pointerType==="mouse"){hovered.current=true;reveal(true);}}}
     onPointerLeave={e=>{if(hovered.current&&e.pointerType==="mouse"){hovered.current=false;reveal(false);}}}
     onClick={e=>{if(enabled&&!isInteractive(e.target)&&(b.trigger==="click"||e.nativeEvent.pointerType!=="mouse"))reveal(!active);}}
     onKeyDown={e=>{if(!enabled)return;if(e.key==="Escape"&&active){e.stopPropagation();reveal(false);e.currentTarget.focus();}else if(e.target===e.currentTarget&&revealKeys.includes(e.key)){e.preventDefault();reveal(!active);}}}>
     {enabled&&<span className="bzCanvasScreenReader" id={heroHint}>Press Enter to switch between the cover and promo.</span>}
     <div className="bzCanvasHeroFaces">
       <div className="bzCanvasHeroFront" data-composition={b.composition||"cover"} style={b.appearance||b.background?canvasBackground(b.background,"",b.appearance,b.color):undefined} inert={active?"":undefined}>
         {cover&&<img className="bzCanvasHeroMedia" style={{objectFit:b.fit}} src={cover} alt={b.alt}/>}
         {(b.composition!=="photo"||!cover)&&<div className="bzCanvasHeroCopy bzCanvasEffectTarget">{body()}</div>}
         {b.layout==="slider"&&b.composition!=="text"&&navigate}
       </div>
       <div className="bzCanvasHeroBack" inert={!active?"":undefined}>
         {active&&promo&&!mediaError&&(promo.type==="gif"?<img className="bzCanvasHeroMedia bzCanvasReveal" src={promo.url} alt="Promotion" onError={()=>M(true)}/>:
           promo.type==="embed"?<iframe className="bzCanvasHeroMedia bzCanvasReveal" src={promo.url} title="Promotional video" referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen/>:
           <video className="bzCanvasHeroMedia bzCanvasReveal" src={promo.url} autoPlay muted loop playsInline preload="metadata" onError={()=>M(true)} aria-label="Promotional video"/>)}
         {active&&mediaError&&<p role="status">Promo couldn’t load. Check that the link points to a public video or GIF file.</p>}
       </div>
     </div>

   </section>;
 }
 if(b.type==="gallery"){
   const visible=b.layout==="slider"?(current?[current]:[]):photos;
   return <section style={style} className="bzCanvasStyledBlock" data-canvas-hover={b.hover}>{presented()}<div className="bzCanvasGallery" data-layout={b.layout} data-canvas-hover={b.hover}>
      {visible.map((im,i)=>{const img=<img src={im.url} loading="lazy" alt={im.alt||"Gallery image "+(i+1)}/>;return b.click==="lightbox"?<button type="button" key={i} onClick={()=>{if(!preview)O(im);}} aria-label={im.alt||"Open image "+(i+1)}>{img}</button>:<div key={i}>{img}</div>;})}
      {!visible.length&&preview&&<p>No gallery images yet</p>}</div>{b.layout==="slider"&&navigate}
      {open&&<dialog ref={lightbox} onClose={()=>O(null)} aria-label="Gallery image"><img src={open.url} alt={open.alt}/><button type="button" onClick={()=>lightbox.current.close()}>Close</button></dialog>}
   </section>;
 }
 if(b.type==="image"&&!b.composition)return <figure className="bzCanvasStyledBlock bzCanvasImageBlock" style={style} data-canvas-hover={b.hover}>{b.image?<img src={b.image} style={{height:b.height,objectFit:b.fit}} alt={b.alt} loading="lazy"/>:<span>{preview?"Choose an image":""}</span>}{(b.label||copy)&&<figcaption><CanvasCopy field="label">{b.label}</CanvasCopy>{copy}</figcaption>}</figure>;
 if(b.type==="finder")return <section className="bzCanvasStyledBlock" aria-label={b.label||"Product Finder"} style={style}
   data-canvas-hover={b.hover}><CanvasProductFinder config={b.finder} heading={<>{title}{copy}</>} preview={preview} resolve={finderResolve}/></section>;
 if(["products","shelf","tiles","lookbook","routine"].includes(b.type))return <section className="bzCanvasStyledBlock" id={preview?undefined:anchor??(b.type==="products"?"catalog":undefined)} style={style} data-canvas-hover={b.hover}>{presented()}{children}</section>;
 if(b.type==="panel")return <section className="bzCanvasStyledBlock bzCanvasContainerPanel" aria-label={b.label||"Panel"} style={style} data-canvas-hover={b.hover}>
   {title}{copy}{children}
 </section>;
 if(b.type==="button"&&b.button){
   const label=b.action||b.label||"Button",opts=b.button,href=b.href;
   return <div className="bzCanvasStyledBlock bzCanvasButtonControl" style={style} data-canvas-hover={b.hover}>
    {opts.style==="dropdown"?
     <CanvasHeaderAction action={{label,subtitle:"",icon:opts.icon,behavior:"dropdown",style:"button",menu:opts.menu}} preview={preview} copyPrefix="button.menu.items." copyFieldName="action"
       hrefFor={item=>item.target==="catalog"?"#catalog":item.href}/>:
     href?<a className="bzCanvasControlButton" data-variant={opts.style} href={href} onClick={preview?e=>e.preventDefault():undefined}>{opts.icon&&<CanvasIcon name={opts.icon}/>}<span><CanvasCopy field="action">{label}</CanvasCopy></span></a>:
     preview?<span className="bzCanvasControlButton" data-variant={opts.style}>{opts.icon&&<CanvasIcon name={opts.icon}/>}<span><CanvasCopy field="action">{label}</CanvasCopy></span></span>:null}
   </div>;
 }
 if(b.type==="button")return <div className="bzCanvasStyledBlock" style={style} data-canvas-hover={b.hover}>{presented(action||<span className="bzCanvasFakeButton"><CanvasCopy field="action">{b.action||b.label||"Button"}</CanvasCopy></span>,b.composition?title:null)}</div>;
 const Tag=b.type==="footer"?"footer":"section";
 return <Tag className="bzCanvasStyledBlock" style={style} data-canvas-hover={b.hover}>{presented()}</Tag>;
}
function CanvasShare({config,url,name,image,preview}){
 const [open,O]=useState(false),[clicked,C]=useState(false),[status,S]=useState(""),[copied,Q]=useState(false);
 const channels=config.share.length?config.share:["copy"],root=useRef(null);
 useEffect(()=>{
   if(!open&&!clicked)return;
   // Close after, not during, an outside click: otherwise the page can shrink
   // between pointerdown and pointerup and move the cart action away.
   const dismiss=e=>{if(!root.current?.contains(e.target)){O(false);C(false);}};
   document.addEventListener("click",dismiss);
   return()=>document.removeEventListener("click",dismiss);
 },[open,clicked]);
 async function copyLink(instagram){
   if(preview)return;
   try{await navigator.clipboard.writeText(url);S(instagram?"Link copied. Paste it in Instagram.":"Link copied.");Q(true);O(false);C(false);root.current?.querySelector("button")?.focus({preventScroll:true});}
   catch{Q(false);S(instagram?"Copy the product URL and paste it in Instagram.":"Copy unavailable.");}
 }
 const u=encodeURIComponent(preview?"https://preview.invalid/product":url),caption=encodeURIComponent(name+" "+(preview?"":url));
 const urls={facebook:"https://www.facebook.com/sharer/sharer.php?u="+u,whatsapp:"https://wa.me/?text="+caption,x:"https://twitter.com/intent/tweet?text="+caption,linkedin:"https://www.linkedin.com/sharing/share-offsite/?url="+u,pinterest:"https://pinterest.com/pin/create/button/?url="+u+(image?"&media="+encodeURIComponent(image):"")};
 return <div ref={root} className="bzCanvasShare" onPointerEnter={e=>{if(e.pointerType==="mouse")O(true);}}
   onPointerLeave={e=>{if(!e.currentTarget.contains(document.activeElement))O(false);}}
   onKeyDown={e=>{if(e.key==="Escape"&&(open||clicked)){e.stopPropagation();e.currentTarget.querySelector("button")?.focus();O(false);C(false);}
     if(e.key==="Tab"){const region=e.currentTarget;requestAnimationFrame(()=>{if(!region.contains(document.activeElement)){O(false);C(false);}});}}}>
    <button type="button" aria-label="Share" aria-expanded={open||clicked} onClick={()=>{Q(false);S("");C(!clicked);if(clicked)O(false);}}><CanvasIcon kind="share" name={config.shareIcon} image={config.shareImage}/>{copied?"Copied":"Share"}</button>
    {(open||clicked)&&<div className="bzCanvasShareMenu">{channels.map(k=>k==="copy"||k==="instagram"?<button type="button" key={k} data-channel={k} title={k==="instagram"?"Copy link for Instagram":canvasSocial[k]} aria-label={canvasSocial[k]} onClick={()=>copyLink(k==="instagram")}><CanvasSocialIcon name={k}/></button>:<a key={k} data-channel={k} href={preview?"#":urls[k]} onClick={preview?e=>e.preventDefault():undefined} aria-label={canvasSocial[k]} title={canvasSocial[k]} target="_blank" rel="noopener noreferrer"><CanvasSocialIcon name={k}/></a>)}</div>}
    {status&&<small role="status" className={copied?"bzCanvasScreenReader":"bzCanvasShareError"}>{status}</small>}
 </div>;
}
const mobileCanvasQuery="(max-width:650px)";
const mobileCanvas=()=>typeof window!=="undefined"&&window.matchMedia(mobileCanvasQuery).matches;
const subscribeCanvasWidth=notify=>{
 const query=window.matchMedia(mobileCanvasQuery);
 query.addEventListener("change",notify);
 return ()=>query.removeEventListener("change",notify);
};
export const useCanvasMobileGrid=()=>useSyncExternalStore(subscribeCanvasWidth,mobileCanvas,()=>false);
export const canvasGridStyle=config=>config?{"--bz-card-desktop":config.desktopColumns,"--bz-card-mobile":config.mobileColumns}:undefined;
export function canvasAddText(config,t=s=>s){
 return config.addFormat==="plus"?"+":config.addLabel?.trim()||t("Add to bag");
}
export function CanvasProductCard({config,product,url,price,add,variantControl,wishlist,quick,onQuick,preview=false,test=false,showBack=false}){
 const [pointer,P]=useState(false),[manual,M]=useState(null);
 const hint=useId(),hasBack=config.hover!=="none",back=hasBack&&(showBack||(manual??pointer));
 const frontColors=paletteTokens(config.appearance,{fill:config.appearance?"var(--surface)":config.background,ink:config.appearance?"var(--ink)":config.color});
 const backColors=paletteTokens(config.backAppearance,{fill:config.backAppearance?"var(--surface)":config.backBackground,ink:config.backAppearance?"var(--ink)":config.backColor});
 const picture=product.imageUrl||product.gallery?.[0];
 const [failedVideo,markFailed]=useState("");
 const video=back&&product.cardVideo&&product.cardVideo!==failedVideo?canvasPromo(product.cardVideo):null;
 const rear=config.backImageMode==="custom"?config.backImage:config.backImageMode==="alternate"?(product.gallery||[]).find(x=>x&&x!==picture):"";
 const shareOnFront=config.sharePlacement==="inside"||config.sharePlacement==="front"||config.sharePlacement==="back"&&!hasBack;
 const shareOnBack=config.sharePlacement==="inside"||config.sharePlacement==="back";
 const share=()=> <CanvasShare config={config} url={url} name={product.name} image={picture} preview={preview}/>;
 const frontPrice=["above","below","overlay"].includes(config.price)||config.price==="back"&&!hasBack;
 const actions=<div className="bzCanvasCardActions">{config.action!=="details"&&add}{["details","both"].includes(config.action)&&<a href={preview?undefined:url}>View details</a>}</div>;
 const canInteract=hasBack&&(!preview||test);
 const frontActions=config.actionSide!=="hidden"&&(!hasBack||config.actionSide==="front"||config.actionSide==="both");
 const backActions=config.actionSide==="back"||config.actionSide==="both";
 const badges=canvasProductBadges(config,product);
 const backInfo=config.backTitle||config.backDescription&&product.description||config.price==="back";
 return <article className="bzCanvasProduct" data-shape={config.shape} data-back={back} data-interactive={canInteract}
   style={{color:frontColors.ink,"--bz-canvas-card-bg":frontColors.fill,"--bz-canvas-card-tint":config.appearance?.mode==="gradient"?config.appearance.start:frontColors.fill,"--bz-canvas-back-bg":backColors.fill,"--bz-canvas-back-tint":config.backAppearance?.mode==="gradient"?config.backAppearance.start:backColors.fill,"--bz-canvas-back-ink":backColors.ink,"--bz-canvas-name":config.frontNameColor||frontColors.ink,"--bz-canvas-price":config.frontPriceColor||frontColors.ink,"--bz-canvas-image-position":config.imagePosition}}
   tabIndex={canInteract?0:undefined} aria-label={product.name} aria-describedby={canInteract?hint:undefined}
   onPointerEnter={e=>{if(canInteract&&e.pointerType==="mouse"){P(true);M(null);}}}
   onPointerLeave={e=>{
     if(e.pointerType!=="mouse"||!pointer)return;
     // A mouse-selected variant can keep native focus after the pointer leaves.
     // Return focus to the card before its hovered face unmounts; do not pin it.
     const card=e.currentTarget;
     if(manual==null&&card.querySelector(".bzCanvasCardBack")?.contains(document.activeElement))card.focus({preventScroll:true});
     P(false);
   }}
   onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))M(null);}}
   onClick={e=>{if(canInteract&&e.nativeEvent.pointerType!=="mouse"&&!isInteractive(e.target))M(!back);}}
   onKeyDown={e=>{if(!canInteract)return;if(e.key==="Escape"&&back){e.stopPropagation();P(false);M(false);e.currentTarget.focus();}else if(e.target===e.currentTarget&&revealKeys.includes(e.key)){e.preventDefault();M(!back);}}}>
   {canInteract&&<span className="bzCanvasScreenReader" id={hint}>Press Enter to switch between the product and its options.</span>}
   <div className="bzCanvasCardFace" data-motion={config.hover} data-back={back}>
     {hasBack&&<div className="bzCanvasCardBack" inert={!back?"":undefined} data-layout={config.backLayout}
       style={rear&&config.backLayout==="cover"?canvasBackground("",rear):undefined} data-photo={!!rear}>
       <div className="bzCanvasCardBackViewport bzCanvasCardFrame">
         <div className="bzCanvasCardFaceScroll"><div className="bzCanvasCardBackContent">
           {video?.type==="video"&&<video key={video.url} src={video.url} muted loop playsInline autoPlay aria-label="Product video" style={{width:"100%",maxHeight:150,objectFit:"contain"}} onError={()=>markFailed(product.cardVideo)}/>}
           {(backInfo||rear&&config.backLayout!=="cover")&&<div className="bzCanvasCardBackHeader">
             {rear&&config.backLayout!=="cover"&&<img src={rear} alt="" loading="lazy"/>}
             {backInfo&&<div className="bzCanvasCardBackInfo">
               {config.backTitle&&<strong className="bzCanvasCardBackName" title={product.name}>{product.name}</strong>}
               {config.backDescription&&product.description&&<p>{product.description}</p>}
               {config.price==="back"&&<strong>{price}</strong>}
             </div>}
           </div>}
           {back&&<div className="bzCanvasCardControls" data-side="back">
             {variantControl&&<div className="bzCanvasCardVariant">{variantControl}</div>}{backActions&&actions}
           </div>}
         </div></div>
         {back&&shareOnBack&&share()}
       </div>
     </div>}
     <div className="bzCanvasCardFront" inert={back?"":undefined} data-photo={!!picture} data-contrast={config.frontContrast}>
       {picture&&<img className="bzCanvasCardFrontPhoto" src={picture} alt={product.name} loading="lazy"/>}
       <div className="bzCanvasCardFrame">
         {!!badges.length&&<div className="bzCanvasProductBadges">{badges.map((badge,i)=><span className="bzCanvasProductBadge" key={i} data-shape={badge.shape} title={badge.label} style={{"--bz-product-badge-bg":badge.background,"--bz-product-badge-color":badge.color}}>{badge.label}</span>)}</div>}
         <div className="bzCanvasCardFaceScroll">
           <div className="bzCanvasCardFrontContent">
             {(config.frontTitle||frontPrice)&&<div className="bzCanvasCardFrontText">
               {frontPrice&&config.price!=="below"&&<strong className={"bzCanvasCardFrontPrice"+(config.price==="overlay"?" bzCanvasPriceOverlay":"")}>{price}</strong>}
               {config.frontTitle&&<h3><a title={product.name} href={preview?undefined:url}>{product.name}</a></h3>}
               {frontPrice&&config.price==="below"&&<strong className="bzCanvasCardFrontPrice">{price}</strong>}
             </div>}
             {!back&&<div className="bzCanvasCardControls" data-side="front">
               {(!hasBack||frontActions)&&variantControl&&<div className="bzCanvasCardVariant">{variantControl}</div>}
               {frontActions&&actions}
             </div>}
           </div>
         </div>
         {!back&&shareOnFront&&share()}
       </div>
     </div>
     {quick&&quick.placement!=="below"&&<div className="bzCanvasQuickLookLayer"><CanvasQuickLook quick={quick} product={product} onOpen={onQuick}/></div>}
   </div>
   {quick?.placement==="below"&&<CanvasQuickLook quick={quick} product={product} onOpen={onQuick}/>}
   {wishlist&&<div className="bzCanvasCardExtras">{wishlist}</div>}
 </article>;
}
