import React,{useEffect,useRef,useState} from "react";
import {ShoppingBag,ShoppingBasket,ShoppingCart,BaggageClaim,Briefcase,Package,Truck,PackageOpen,Store,BriefcaseBusiness,Gift,Heart,HeartHandshake,Star,Bookmark,BadgeCheck,ThumbsUp,Share2,Share,Send,Forward,ExternalLink,Link2,Copy,Link,SquareArrowOutUpRight,Search,SearchCheck,ScanSearch,ZoomIn,SearchCode,Menu,AlignJustify,LayoutList,List,PanelLeft,Ellipsis} from "lucide-react";
import icons from "./socialIcons.json";
import {canvasSocial,canvasIcons,canvasPromo} from "../../checkout-service/buildzyCanvas.mjs";
import "./canvasSurface.css";
const glyphs={ShoppingBag,ShoppingBasket,ShoppingCart,BaggageClaim,Briefcase,Package,Truck,PackageOpen,Store,BriefcaseBusiness,Gift,Heart,HeartHandshake,Star,Bookmark,BadgeCheck,ThumbsUp,Share2,Share,Send,Forward,ExternalLink,Link2,Copy,Link,SquareArrowOutUpRight,Search,SearchCheck,ScanSearch,ZoomIn,SearchCode,Menu,AlignJustify,LayoutList,List,PanelLeft,Ellipsis};
export function CanvasIcon({kind="bag",header={},name,image}){
 const choice=name||header.icons?.[kind]||canvasIcons[kind]?.[0]||"Share2",custom=image||(!name&&header.custom?.[kind]);
 const filled=choice.endsWith("Filled"),Glyph=glyphs[choice.replace(/Filled$/,"")]||ShoppingBag;
 return custom?<img className="bzCanvasIconImage" src={custom} alt="" aria-hidden="true"/>:<Glyph size={21} aria-hidden="true" fill={filled?"currentColor":"none"}/>;
}
export function CanvasSocialIcon({name}){
 return icons[name]?<svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[name]}/></svg>:name==="linkedin"?<span aria-hidden="true">in</span>:<Link2 size={18} aria-hidden="true"/>;
}
export const canvasBackground=(color,image)=>({backgroundColor:color||undefined,backgroundImage:image?'url("'+image+'")':undefined});
export const canvasPageHeight=page=>Math.max(160,...(page?.blocks||[]).map(b=>b.top+b.height+16));
export const canvasBlockBox=b=>({"--bz-canvas-width":b.width+"%","--bz-canvas-left":b.left+"%","--bz-canvas-top":b.top+"px","--bz-canvas-height":b.height+"px"});
export function CanvasPage({page,children,renderBlock}){
 return <div className="bzCanvasPublishedPage" data-layout={page?.layout} style={{...canvasBackground(page?.color,page?.image),"--bz-canvas-page-height":canvasPageHeight(page)+"px"}}>
   {page?.blocks.map(b=><div className="bzCanvasPublishedSlot" key={b.id} style={canvasBlockBox(b)}>{renderBlock?renderBlock(b):<CanvasBlock block={b}/>}</div>)}
   {children}
 </div>;
}
export function CanvasBlock({block:b,preview=false,test=false,children}){
 const [choice,C]=useState(0),[active,A]=useState(false),[open,O]=useState(null),[playEmbed,E]=useState(false),[mediaError,M]=useState(false);
 const lightbox=useRef(null);
 useEffect(()=>{A(false);E(false);M(false);},[b.media,b.mediaKind,b.hover,b.trigger]);
 useEffect(()=>{if(open&&lightbox.current&&!lightbox.current.open)lightbox.current.showModal();},[open]);
 const photos=b.images||[],current=photos[choice%Math.max(photos.length,1)];
 const style={...canvasBackground(b.background,["section","footer"].includes(b.type)?b.image:""),color:b.color||undefined,minHeight:b.height,textAlign:b.align};
 const title=b.label&&<h2>{b.label}</h2>;
 const action=b.action&&b.href&&<a href={preview?undefined:b.href} className="cta">{b.action}</a>;
 const navigate=photos.length>1&&<div className="bzCanvasSlideButtons"><button type="button" aria-label="Previous image" onClick={()=>C(n=>(n-1+photos.length)%photos.length)}>‹</button><button type="button" aria-label="Next image" onClick={()=>C(n=>(n+1)%photos.length)}>›</button></div>;
 if(b.type==="hero"){
   const cover=b.layout==="slider"&&current?.url||b.image;
   const promo=canvasPromo(b.media,b.mediaKind),live=!preview||test;
   const reveal=next=>{A(next);E(false);};
   return <section className="bzCanvasHeroBlock" style={{...style,...(promo?.type==="embed"?{minHeight:Math.max(b.height,250)}:{})}} data-motion={b.hover} data-reveal={active}
     onPointerEnter={e=>{if(live&&promo&&b.trigger==="hover"&&e.pointerType==="mouse")reveal(true);}}
     onPointerLeave={e=>{if(b.trigger==="hover"&&e.pointerType==="mouse"&&!playEmbed)reveal(false);}}
     onKeyDown={e=>{if(e.key==="Escape"&&active){e.stopPropagation();reveal(false);e.currentTarget.querySelector(".bzCanvasPlay")?.focus();}}}>
     <div className="bzCanvasHeroFaces">
       <div className="bzCanvasHeroFront" inert={active?"":undefined}>
         {cover&&<img className="bzCanvasHeroMedia" style={{objectFit:b.fit}} src={cover} alt={b.alt}/>}
         <div className="bzCanvasHeroCopy">{title}<p>{b.text}</p>{action}</div>
         {b.layout==="slider"&&navigate}
       </div>
       <div className="bzCanvasHeroBack" inert={!active?"":undefined}>
         {active&&promo&&!mediaError&&(promo.type==="gif"?<img className="bzCanvasHeroMedia bzCanvasReveal" src={promo.url} alt="Promotion" onError={()=>M(true)}/>:
           promo.type==="embed"?playEmbed?<iframe className="bzCanvasHeroMedia bzCanvasReveal" src={promo.url} title="Promotional video" referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen/>:
           <button className="bzCanvasWatch" type="button" onClick={()=>E(true)}>Watch promotional video</button>:
           <video className="bzCanvasHeroMedia bzCanvasReveal" src={promo.url} autoPlay muted loop playsInline controls={b.trigger==="click"} preload="metadata" onError={()=>M(true)} aria-label="Promotional video"/>)}
         {active&&mediaError&&<p role="status">Promo couldn’t load. Check that the link points to a public video or GIF file.</p>}
       </div>
     </div>
     {promo&&live&&<button type="button" className="bzCanvasPlay" aria-pressed={active} onClick={()=>reveal(!active)}>{active?"Show cover":"Play promo"}</button>}
   </section>;
 }
 if(b.type==="gallery"){
   const visible=b.layout==="slider"?(current?[current]:[]):photos;
   return <section style={style} className="bzCanvasStyledBlock">{title}<div className="bzCanvasGallery" data-layout={b.layout} data-hover={b.hover}>
      {visible.map((im,i)=>{const img=<img src={im.url} loading="lazy" alt={im.alt||"Gallery image "+(i+1)}/>;return b.click==="lightbox"?<button type="button" key={i} onClick={()=>{if(!preview)O(im);}} aria-label={im.alt||"Open image "+(i+1)}>{img}</button>:<div key={i}>{img}</div>;})}
      {!visible.length&&preview&&<p>No gallery images yet</p>}</div>{b.layout==="slider"&&navigate}
      {open&&<dialog ref={lightbox} onClose={()=>O(null)} aria-label="Gallery image"><img src={open.url} alt={open.alt}/><button type="button" onClick={()=>lightbox.current.close()}>Close</button></dialog>}
   </section>;
 }
 if(b.type==="image")return <figure className="bzCanvasStyledBlock bzCanvasImageBlock" style={style} data-hover={b.hover}>{b.image?<img src={b.image} style={{height:b.height,objectFit:b.fit}} alt={b.alt} loading="lazy"/>:<span>{preview?"Choose an image":""}</span>}{b.label&&<figcaption>{b.label}</figcaption>}</figure>;
 if(b.type==="products")return <section className="bzCanvasStyledBlock" id={preview?undefined:"catalog"} style={style}>{title}{children}</section>;
 if(b.type==="button")return <div className="bzCanvasStyledBlock" style={style}>{action||<span className="bzCanvasFakeButton">{b.action||b.label||"Button"}</span>}</div>;
 const Tag=b.type==="footer"?"footer":"section";
 return <Tag className="bzCanvasStyledBlock" style={style}>{title}{b.text&&<p>{b.text}</p>}{action}</Tag>;
}
function CanvasShare({config,url,name,image,preview}){
 const [open,O]=useState(false),[clicked,C]=useState(false),[status,S]=useState("");
 const channels=config.share.length?config.share:["copy"];
 const u=encodeURIComponent(preview?"https://preview.invalid/product":url),caption=encodeURIComponent(name+" "+(preview?"":url));
 const urls={facebook:"https://www.facebook.com/sharer/sharer.php?u="+u,whatsapp:"https://wa.me/?text="+caption,x:"https://twitter.com/intent/tweet?text="+caption,linkedin:"https://www.linkedin.com/sharing/share-offsite/?url="+u,pinterest:"https://pinterest.com/pin/create/button/?url="+u+(image?"&media="+encodeURIComponent(image):"")};
 return <div className="bzCanvasShare" onPointerEnter={e=>{if(e.pointerType==="mouse")O(true);}} onPointerLeave={()=>{O(false);C(false);}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){O(false);C(false);}}} onKeyDown={e=>{if(e.key==="Escape"){e.currentTarget.querySelector("button")?.focus();O(false);C(false);}}}>
    <button type="button" aria-expanded={open||clicked} onClick={()=>{C(!clicked);if(clicked)O(false);}}><CanvasIcon kind="share" name={config.shareIcon} image={config.shareImage}/> Share</button>
    {(open||clicked)&&<div className="bzCanvasShareMenu">{channels.map(k=>k==="copy"?<button type="button" key={k} title={canvasSocial[k]} aria-label={canvasSocial[k]} onClick={async()=>{if(preview)return;try{await navigator.clipboard.writeText(url);S("Link copied.");}catch{S("Copy unavailable.");}}}><CanvasSocialIcon name={k}/></button>:<a key={k} href={preview?"#":urls[k]} onClick={preview?e=>e.preventDefault():undefined} aria-label={canvasSocial[k]} title={canvasSocial[k]} target="_blank" rel="noopener noreferrer"><CanvasSocialIcon name={k}/></a>)}</div>}
    {status&&<small role="status">{status}</small>}
 </div>;
}
export const canvasGridStyle=config=>config?{"--bz-card-desktop":config.desktopColumns,"--bz-card-mobile":config.mobileColumns}:undefined;
export function CanvasProductCard({config,product,url,price,add,variantControl,wishlist,preview=false,test=false,showBack=false}){
 const [pointer,P]=useState(false),[manual,M]=useState(null);
 const hasBack=config.hover!=="none",back=hasBack&&(showBack||(manual??pointer));
 const picture=product.imageUrl||product.gallery?.[0];
 const rear=config.backImageMode==="custom"?config.backImage:config.backImageMode==="alternate"?(product.gallery||[]).find(x=>x&&x!==picture):"";
 const showShare=config.sharePlacement!=="hidden",share=<CanvasShare config={config} url={url} name={product.name} image={picture} preview={preview}/>;
 const actions=<div className="bzCanvasCardActions">{config.action!=="details"&&add}{["details","both"].includes(config.action)&&<a href={preview?undefined:url}>View details</a>}</div>;
 const canInteract=!preview||test;
 return <article className="bzCanvasProduct" data-shape={config.shape} data-back={back} style={{color:config.color,"--bz-canvas-card-bg":config.background}}
   onPointerEnter={e=>{if(canInteract&&hasBack&&e.pointerType==="mouse"){P(true);M(null);}}}
   onPointerLeave={()=>P(false)} onKeyDown={e=>{if(e.key==="Escape"&&back){e.stopPropagation();P(false);M(false);e.currentTarget.querySelector(".bzCanvasCardFlip")?.focus();}}}>
   <div className="bzCanvasCardFace" data-motion={config.hover} data-back={back}>
     {back?<div className="bzCanvasCardBack" style={rear?canvasBackground("",rear):undefined} data-photo={!!rear}>
       <div className="bzCanvasCardBackInfo">
       {config.backTitle&&<strong>{product.name}</strong>}
       {config.backDescription&&product.description&&<p>{product.description}</p>}
       {config.price==="back"&&<strong>{price}</strong>}
       {(config.actionSide==="back"||config.actionSide==="both")&&actions}
       {showShare&&config.sharePlacement==="back"&&share}
       </div>
     </div>:<div className="bzCanvasCardFront">
       {picture&&<img src={picture} alt={product.name} loading="lazy"/>}
       {config.price==="overlay"&&<strong className="bzCanvasPriceOverlay">{price}</strong>}
       {config.price==="above"&&<strong>{price}</strong>}<h3><a href={preview?undefined:url}>{product.name}</a></h3>
       {(config.price==="below"||config.price==="back"&&!hasBack)&&<strong>{price}</strong>}
       {config.actionSide!=="hidden"&&(!hasBack||config.actionSide==="front"||config.actionSide==="both")&&actions}
       {showShare&&(config.sharePlacement==="front"||config.sharePlacement==="back"&&!hasBack)&&share}
     </div>}
   </div>
   {hasBack&&canInteract&&<button type="button" className="bzCanvasCardFlip" aria-pressed={back} onClick={()=>M(!back)}>{back?"Show product":"Show options"}</button>}
   {(variantControl||wishlist)&&<div className="bzCanvasCardExtras">{variantControl}{wishlist}</div>}
   {showShare&&config.sharePlacement==="below"&&share}
 </article>;
}
