import React from "react";
import {CanvasIcon} from "./CanvasSurface";

export function HeaderActionLabel({action}){
 const label=action.label.trim()||"Header button";
 return <>{action.icon&&<CanvasIcon name={action.icon}/>}<span><strong>{label}</strong>{action.subtitle.trim()&&<small>{action.subtitle}</small>}</span></>;
}

export default function CanvasHeaderRow({actions=[],search,renderAction}){
 const render=(side)=>actions.filter(a=>a.side===side).map(a=>renderAction?renderAction(a):
   a.label.trim()&&a.href?<a key={a.id} className="bzCanvasHeaderAction" data-style={a.style} href={a.href}><HeaderActionLabel action={a}/></a>:null);
 return <>{render("before")}{search&&<div className="bzCanvasHeaderField" data-header-search-field>{search}</div>}{render("after")}</>;
}
