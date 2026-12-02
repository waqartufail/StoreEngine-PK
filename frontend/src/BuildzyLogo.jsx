import React,{useId} from "react";
import {buildzyShape,buildzySweep,buildzySpark,buildzyPalette} from "./buildzyBrand.js";
export function BuildzyMark({theme,className=""}){
 const id=useId(), p=buildzyPalette(theme);
 const a=theme?p.a:"var(--accent,#0e91e9)",b=theme?p.b:"var(--accent2,#8544ed)";
 return <svg className={"buildzyMark "+className} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
 <defs><linearGradient id={id+"g"} x1="0" y1="0" x2=".9" y2="1"><stop stopColor={a}/><stop offset=".55" stopColor={a}/><stop offset="1" stopColor={b}/></linearGradient><linearGradient id={id+"shine"} x2=".4" y2="1"><stop stopColor="white" stopOpacity=".55"/><stop offset="1" stopColor="white" stopOpacity="0"/></linearGradient></defs>
 <path d={buildzyShape} fill={"url(#"+id+"g)"}/><path d="M23 9H65Q91 9 91 30L17 36Z" fill={"url(#"+id+"shine)"}/><path d={buildzySweep} fill="#fff" opacity=".82"/><path d={buildzySpark} fill="#fff"/>
 </svg>;
}
export default function BuildzyLogo({theme,subtitle,className=""}){
 return <span className={"buildzyLogo "+className}><BuildzyMark theme={theme}/><span className="buildzyType"><strong>Buildzy</strong>{subtitle&&<small>{subtitle}</small>}</span></span>;
}
