import React,{useEffect,useId,useLayoutEffect,useRef,useState} from "react";
import {ChevronDown} from "lucide-react";
import {CanvasIcon} from "./CanvasIcon";
import {paletteTokens} from "../../checkout-service/canvasAppearance.mjs";
import "./canvasHeaderDropdown.css";
import {CanvasCopy} from "./CanvasInlineCopy";

export function HeaderActionLabel({action,copyFieldName="label"}){
 const label=action.label?.trim()||"Header button";
 return <>{action.icon&&<CanvasIcon name={action.icon}/>}<span><strong><CanvasCopy field={copyFieldName}>{label}</CanvasCopy></strong>{action.subtitle?.trim()&&<small><CanvasCopy field="subtitle">{action.subtitle}</CanvasCopy></small>}</span></>;
}

function visibleGroups(action,hrefFor,preview){
 const groups=[{id:"start",label:"",items:[]}];
 for(const item of action.menu?.items||[]){
   if(item.kind==="heading"){groups.push({id:item.id,label:item.label.trim(),items:[]});continue;}
   if(!item.label?.trim())continue;
   const href=hrefFor(item);
   if(href||preview)groups.at(-1).items.push({...item,resolvedHref:href});
 }
 return groups.filter(g=>g.items.length);
}

export function CanvasHeaderAction({action,hrefFor=item=>item.href,onStoreAction,preview=false,copyFieldName="label",copyPrefix="menu.items."}){
 const groups=action.behavior==="dropdown"?visibleGroups(action,hrefFor,preview):null;
 if(!action.label.trim())return null;
 if(action.behavior==="store")return onStoreAction||preview?<button className="bzCanvasHeaderAction" type="button" data-style={action.style} onClick={()=>onStoreAction?.(action.storeAction)}><HeaderActionLabel action={action}/></button>:null;
 if(!groups)return action.href?<a className="bzCanvasHeaderAction" data-style={action.style} href={action.href} onClick={preview?e=>e.preventDefault():undefined}><HeaderActionLabel action={action}/></a>:null;
 if(!groups.length)return null;
 return <HeaderDropdown action={action} groups={groups} preview={preview} {...{copyFieldName,copyPrefix}}/>;
}

function HeaderDropdown({action,groups,preview,copyFieldName,copyPrefix}){
 const id=useId(),t=useRef(null),panel=useRef(null),wrap=useRef(null),timer=useRef(null),pinned=useRef(false),focusOnOpen=useRef(false);
 const [open,setOpen]=useState(false),[native,setNative]=useState(false);
 const menu=action.menu||{},colors=paletteTokens(menu.appearance);
 function position(){
   if(!panel.current||!t.current)return;
   const a=t.current.getBoundingClientRect(),p=panel.current,group=preview?wrap.current?.closest(".bzVisualHeaderGroup,.bzVisualStage")?.getBoundingClientRect():null,screen=document.documentElement;
   const left=Math.max(8,group?.left!=null?group.left+5:8),right=Math.min(screen.clientWidth-8,group?.right!=null?group.right-5:screen.clientWidth-8);
   p.style.setProperty("--bz-header-menu-available",Math.max(1,right-left)+"px");
   const w=p.offsetWidth,below=window.innerHeight-a.bottom-8,above=a.top-8,up=below<Math.min(220,p.scrollHeight)&&above>below;
   p.style.maxHeight=Math.max(1,up?above:below)+"px";
   p.style.left=Math.max(left,Math.min(right-w,menu.align==="end"?a.right-w:a.left))+"px";
   p.style.top=(up?Math.max(8,a.top-p.offsetHeight):a.bottom)+"px";
 }
 function show(){
   if(!panel.current)return;
   const p=panel.current;
   if(typeof p.showPopover==="function"&&!p.matches(":popover-open"))p.showPopover();
   setOpen(true);
 }
 function hide(returnFocus=false){
   clearTimeout(timer.current);pinned.current=false;
   const p=panel.current;
   if(p&&typeof p.hidePopover==="function"&&p.matches(":popover-open"))p.hidePopover();
   setOpen(false);
   if(returnFocus)t.current?.focus({preventScroll:true});
 }
 useEffect(()=>{
   const p=panel.current;if(!p)return;
   setNative(typeof p.showPopover==="function");
   return ()=>clearTimeout(timer.current);
 },[]);
 useLayoutEffect(()=>{
   if(!open)return;
   position();
   if(focusOnOpen.current){focusOnOpen.current=false;panel.current?.querySelector("a[href]")?.focus();}
   const outside=e=>{if(!wrap.current?.contains(e.target))hide();};
   const escape=e=>{if(e.key==="Escape")hide(wrap.current?.contains(document.activeElement));};
   const scroll=e=>{if(!panel.current?.contains(e.target))position();};
   window.addEventListener("resize",position);document.addEventListener("scroll",scroll,true);
   document.addEventListener("pointerdown",outside);document.addEventListener("keydown",escape);
   return ()=>{window.removeEventListener("resize",position);document.removeEventListener("scroll",scroll,true);document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape);};
 },[open,menu.align,menu.layout,preview,groups.length]);
 function keyboard(e){
   if(e.key==="Escape"&&open){e.preventDefault();e.stopPropagation();hide(true);}
 }
 function hover(e,enter){
   if(menu.trigger!=="hover"||e.pointerType!=="mouse"||pinned.current)return;
   clearTimeout(timer.current);
   timer.current=setTimeout(()=>{if(enter)show();else if(!panel.current?.contains(document.activeElement))hide();},enter?140:190);
 }
 return <div className="bzCanvasHeaderDropdown" ref={wrap} onKeyDown={keyboard} onBlur={e=>{if(open&&e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))hide();}}
   onPointerEnter={e=>hover(e,true)} onPointerLeave={e=>hover(e,false)}>
   <button ref={t} type="button" className="bzCanvasHeaderAction" data-style={action.style}
     aria-expanded={open} aria-controls={id} onClick={()=>{clearTimeout(timer.current);if(open&&(pinned.current||menu.trigger!=="hover"))hide();else{pinned.current=true;show();}}}
     onKeyDown={e=>{if(e.key!=="ArrowDown")return;e.preventDefault();pinned.current=true;if(open)panel.current?.querySelector("a[href]")?.focus();else{focusOnOpen.current=true;show();}}}>
     <HeaderActionLabel action={action} copyFieldName={copyFieldName}/><ChevronDown size={14} aria-hidden="true"/>
   </button>
   <div id={id} ref={panel} className="bzCanvasDropdownPanel" popover="manual" hidden={!native&&!open}
     style={{background:colors.fill,color:colors.ink}} onFocusCapture={()=>clearTimeout(timer.current)}>
     {groups.map(g=><div key={g.id} className="bzCanvasDropdownGroup">
       {g.label&&<p className="bzCanvasDropdownHeading"><CanvasCopy field={copyPrefix+g.id+".label"}>{g.label}</CanvasCopy></p>}
       <ul data-layout={menu.layout}>{g.items.map(item=><li key={item.id}>{item.resolvedHref?
         <a href={item.resolvedHref} onClick={e=>{if(preview)e.preventDefault();hide(true);}}><HeaderActionLabel action={item} copyFieldName={copyPrefix+item.id+".label"}/></a>:
         <span className="bzCanvasDropdownNoLink"><HeaderActionLabel action={item} copyFieldName={copyPrefix+item.id+".label"}/></span>}</li>)}</ul>
     </div>)}
   </div>
 </div>;
}

export default function CanvasHeaderRow({actions=[],search,renderAction,hrefFor,onStoreAction}){
 const render=(side)=>actions.filter(a=>a.side===side&&a.zone!=="announcement").map(a=>renderAction?renderAction(a):<CanvasHeaderAction key={a.id} action={a} hrefFor={hrefFor} onStoreAction={onStoreAction}/>);
 return <>{render("before")}{search&&<div className="bzCanvasHeaderField" data-header-search-field>{search}</div>}{render("after")}</>;
}
