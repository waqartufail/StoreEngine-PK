import {CanvasCopy} from "./CanvasInlineCopy";
import React,{useEffect,useId,useRef,useState} from "react";
import {ChevronLeft,ChevronRight,Copy} from "lucide-react";
import {matchesCategory,sortProducts} from "./categories";
import {canvasProductHasTag,canvasShelfPromotion} from "../../checkout-service/buildzyCanvas.mjs";
import {CanvasIcon} from "./CanvasIcon";
import {paletteTokens} from "../../checkout-service/canvasAppearance.mjs";
import "./canvasRetail.css";

export function canvasShelfProducts(products,config){
 if(config.source==="bestSellers")return products.filter(p=>Number.isSafeInteger(p.bestSellerRank)&&p.bestSellerRank>0).sort((a,b)=>a.bestSellerRank-b.bestSellerRank).slice(0,config.limit);
 if(config.source==="manual"){
   const byId=new Map(products.map(p=>[p.id,p]));
   return config.products.map(id=>byId.get(id)).filter(Boolean).slice(0,config.limit);
 }
 return sortProducts(products.filter(p=>config.source==="category"?!!config.category&&matchesCategory(p.category,config.category):
   config.source==="offers"?Number(p.salePrice)<Number(p.price):config.source==="tag"?canvasProductHasTag(p,config.tag):true),config.source==="new"?"new":config.sort||"new").slice(0,config.limit);
}

export function CanvasShelfBadge({product,config,formatAmount,preview=false}){
 const promo=canvasShelfPromotion(product,config,formatAmount);
 if(!promo)return null;
 const colors=paletteTokens(config.appearance,{fill:"var(--accent,#6d2bb7)",ink:"#fff"});
 return <span className="bzCanvasShelfBadge" data-badge-style={config.style} data-badge-position={preview?"below":config.position}
   style={{"--bz-promo-fill":colors.fill,"--bz-promo-ink":colors.ink}}>
   {config.icon&&<CanvasIcon name={config.icon}/>}<span>{promo.text}</span>{promo.was&&<del aria-label={"Original price "+promo.was}>{promo.was}</del>}
 </span>;
}

export function CanvasShelfCard({product,config,formatAmount,children,quick}){
 const below=config?.position==="below";
 return <div className="bzCanvasShelfItem">
   <div className="bzCanvasShelfCardSurface">
     {!below&&<CanvasShelfBadge product={product} {...{config,formatAmount}}/>}
     {children}
   </div>
   {below&&<CanvasShelfBadge product={product} {...{config,formatAmount}}/>}
   {quick}
 </div>;
}

export function CanvasRetailLayout({config,label,children,emptyText,kind="shelf"}){
 const [edges,setEdges]=useState({start:true,end:true}),track=useRef(null),id=useId();
 const rail=config.view==="rail";
 useEffect(()=>{
   const el=track.current;if(!rail||!el)return;
   const update=()=>{const end=Math.max(0,el.scrollWidth-el.clientWidth);setEdges({start:Math.abs(el.scrollLeft)<2,end:Math.abs(el.scrollLeft)>=end-2});};
   update();
   const observer=new ResizeObserver(update);observer.observe(el);Array.from(el.children).forEach(child=>observer.observe(child));
   el.addEventListener("scroll",update,{passive:true});
   return ()=>{observer.disconnect();el.removeEventListener("scroll",update);};
 },[rail,children?.length,config.desktop,config.mobile]);
 const step=direction=>{
   const el=track.current,rtl=getComputedStyle(el).direction==="rtl";
   const w=el.firstElementChild?.getBoundingClientRect().width||el.clientWidth;
   el.scrollBy({left:direction*(rtl?-1:1)*(w+12),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
 };
 return <div className="bzCanvasRetail" data-view={rail?"rail":"grid"} data-kind={kind}
   style={{"--bz-retail-desktop":config.desktop,"--bz-retail-mobile":config.mobile}}>
   {rail&&children?.length>1&&<div className="bzCanvasRetailArrows">
     <button type="button" aria-label={"Previous in "+label} aria-controls={id} disabled={edges.start} onClick={()=>step(-1)}><ChevronLeft size={19}/></button>
     <button type="button" aria-label={"Next in "+label} aria-controls={id} disabled={edges.end} onClick={()=>step(1)}><ChevronRight size={19}/></button>
   </div>}
   {children?.length>0?<div id={id} className="bzCanvasRetailTrack" ref={track} role="region" aria-label={label} tabIndex={rail?0:undefined}>{children}</div>:emptyText&&<p>{emptyText}</p>}
 </div>;
}

function Tile({tile,style,hrefFor,preview,icon}){
 const [copied,setCopied]=useState(false),colors=paletteTokens(tile.appearance);
 const href=tile.category?hrefFor?.(tile.category)||tile.href:tile.href;
 const prefix="tiles.items."+tile.id+".";
 const link=(text,url,primary)=>text&&url&&<a className={primary?"bzRetailTilePrimary":undefined} href={url} onClick={preview?e=>e.preventDefault():undefined}><CanvasCopy field={prefix+(primary?"action":"secondary")}>{text}</CanvasCopy></a>;
 async function copyCode(){
   try{await navigator.clipboard.writeText(tile.code);setCopied(true);}catch{setCopied(false);}
 }
 const media=tile.image?<img src={tile.image} loading="lazy" alt={tile.alt}/>:tile.icon?icon(tile.icon):null;
 return <article className="bzCanvasRetailTile" data-tile-style={style} style={{background:colors.fill,color:colors.ink}}>
   {(media||style==="portrait")&&<div className="bzRetailTileMedia" data-placeholder={!media||undefined} aria-hidden={!media||undefined}>{media}</div>}
   <div className="bzRetailTileBody">
    {tile.badge&&<small className="bzRetailTileBadge"><CanvasCopy field={prefix+"badge"}>{tile.badge}</CanvasCopy></small>}
    <h3><CanvasCopy field={prefix+"label"}>{tile.label||"Shopping tile"}</CanvasCopy></h3>{tile.text&&<p><CanvasCopy field={prefix+"text"}>{tile.text}</CanvasCopy></p>}
    {tile.code&&<div className="bzRetailTileCode"><code><CanvasCopy field={prefix+"code"}>{tile.code}</CanvasCopy></code><button type="button" aria-label={"Copy "+tile.code} onClick={()=>{if(!preview)void copyCode();}}><Copy size={14}/>{copied?"Copied":"Copy"}</button></div>}
    {(href||tile.secondaryHref)&&<div className="bzRetailTileLinks">{link(tile.action||"Shop now",href,true)}{link(tile.secondary,tile.secondaryHref,false)}</div>}
   </div>
 </article>;
}
export function CanvasShoppingTiles({config,label,hrefFor,preview,icon}){
 const items=config.items.filter(item=>preview||item.label.trim());
 return <CanvasRetailLayout kind="tiles" {...{config,label}} emptyText={preview?"Add a tile in Properties.":""}>
   {items.map(tile=><Tile key={tile.id} {...{tile,hrefFor,preview,icon}} style={config.style}/>)}
 </CanvasRetailLayout>;
}
