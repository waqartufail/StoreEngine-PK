import React,{useId} from "react";
import {buildzyShape,buildzyUpper,buildzyFold,buildzyLower,buildzySweep,buildzySpark,buildzyGlass} from "./buildzyBrand.js";
export function BuildzyMark({theme,className=""}){
 const id=useId(),p=buildzyGlass(theme),url=k=>"url(#"+id+k+")";
 return <svg className={"buildzyMark "+className} viewBox="0 0 104 104" aria-hidden="true" focusable="false" style={{"--bz-logo-a":p.a,"--bz-logo-b":p.b}}>
 <defs>
 <linearGradient id={id+"body"} x1="0" y1="0" x2=".85" y2="1"><stop stopColor={p.light}/><stop offset=".28" stopColor={p.a}/><stop offset=".68" stopColor={p.deep}/><stop offset="1" stopColor={p.b}/></linearGradient>
 <linearGradient id={id+"upper"} x1=".1" y1="0" x2=".75" y2="1"><stop stopColor={p.light}/><stop offset=".28" stopColor={p.top}/><stop offset=".65" stopColor={p.a}/><stop offset="1" stopColor={p.deep}/></linearGradient>
 <linearGradient id={id+"fold"} x1="0" y1="0" x2="1" y2=".4"><stop stopColor={p.deep}/><stop offset=".6" stopColor={p.a}/><stop offset="1" stopColor={p.shade}/></linearGradient>
 <linearGradient id={id+"lower"} x1=".1" y1=".15" x2=".85" y2="1"><stop stopColor={p.deep}/><stop offset=".47" stopColor={p.b}/><stop offset="1" stopColor={p.bottom}/></linearGradient>
 <linearGradient id={id+"ribbon"} x1="0" y1="1" x2=".8" y2="0"><stop stopColor={p.ribbon}/><stop offset=".55" stopColor="#ffffff"/><stop offset="1" stopColor="#ffffff"/></linearGradient>
 <linearGradient id={id+"edge"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" stopOpacity=".95"/><stop offset=".5" stopColor={p.light} stopOpacity=".15"/><stop offset="1" stopColor={p.bottom} stopOpacity=".95"/></linearGradient>
 <radialGradient id={id+"glow"}><stop stopColor="#fff" stopOpacity=".8"/><stop offset=".45" stopColor="#fff" stopOpacity=".22"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></radialGradient>
 <linearGradient id={id+"flash"} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#fff" stopOpacity="0"/><stop offset=".5" stopColor="#fff" stopOpacity=".6"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></linearGradient>
 <clipPath id={id+"clip"}><path d={buildzyShape}/></clipPath>
 </defs>
 <g transform="translate(3 2)">
 <path d={buildzyShape} fill={url("body")}/>
 <path d={buildzyUpper} fill={url("upper")}/>
 <path d={buildzyLower} fill={url("lower")}/>
 <path d={buildzyFold} fill={url("fold")}/>
 <path d={buildzyShape} fill="none" stroke={url("edge")} strokeWidth="1.3" strokeLinejoin="round"/>
 <path d="M29 10H64C77 10 87 15 91 24" fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth="1.6" strokeLinecap="round"/>
 <path d="M30 92H50C67 92 79 87 83 78" fill="none" stroke="#fff" strokeOpacity=".32" strokeWidth="1.1" strokeLinecap="round"/>
 <g clipPath={url("clip")}><path className="buildzyGlint" d="M-20 -12H-5L50 108H35Z" fill={url("flash")}/></g>
 <path d={buildzySweep} fill={url("ribbon")}/><path d="M5 85C22 65 43 50 67 39" fill="none" stroke="#fff" strokeWidth="1.3" strokeOpacity=".7"/>
 <circle cx="66" cy="39" r="26" fill={url("glow")}/>
 <path className="buildzySpark" d={buildzySpark} fill="#fff"/>
 </g></svg>;
}
export default function BuildzyLogo({theme,subtitle,className=""}){
 const p=buildzyGlass(theme);
 return <span className={"buildzyLogo "+className} style={theme?{"--bz-word-a":p.a,"--bz-word-b":p.b}:undefined}><BuildzyMark theme={theme}/><span className="buildzyType"><strong>Build<span className="buildzyWordTail">zy</span></strong>{subtitle&&<small>{subtitle}</small>}</span></span>;
}
