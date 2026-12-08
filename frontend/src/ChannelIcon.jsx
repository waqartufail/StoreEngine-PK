import React from "react";
import {Globe2} from "lucide-react";
import socialPaths from "./socialIcons.json";
// Local brand-inspired vector marks; no external network or paid asset dependency.
const colors={google:"#4285f4",meta:"#1877f2",ebay:"#e53238",amazon:"#ff9900",tiktok:"#25f4ee",daraz:"#f85606",custom:"var(--accent,#087b99)"};
export default function ChannelIcon({channel="custom",small=false}){
 const id=Object.hasOwn(colors,channel)?channel:"custom";
 return <span className="bzChannelIcon" data-channel={id} data-small={small?"true":"false"} style={{"--channel-color":colors[id]}} aria-hidden="true">
 {id==="google"?<svg viewBox="0 0 32 32"><path fill="#4285f4" d="M5 8h18v19H5z"/><path fill="#34a853" d="M5 18h18v9H5z"/><path fill="#fbbc05" d="M8 5h14l5 5v9l-9 8L5 14z"/><path fill="#ea4335" d="M22 5l5 5-6 6-5-5z"/><circle cx="21.5" cy="10.5" r="1.8" fill="#fff"/><path d="M12 8V6a3 3 0 016 0v2" fill="none" stroke="#4285f4" strokeWidth="2"/></svg>
 :id==="meta"?<svg viewBox="0 0 44 32"><g transform="translate(1 5) scale(.9)"><path fill="#1877f2" d={socialPaths.facebook}/></g><g transform="translate(21 5) scale(.9)"><path fill="#df397c" d={socialPaths.instagram}/></g></svg>
 :id==="ebay"?<svg viewBox="0 0 48 30"><text x="2" y="22" fontFamily="Arial,sans-serif" fontSize="20" fontWeight="600" letterSpacing="-2"><tspan fill="#e53238">e</tspan><tspan fill="#0064d2">b</tspan><tspan fill="#f5af02">a</tspan><tspan fill="#86b817">y</tspan></text></svg>
 :id==="amazon"?<svg viewBox="0 0 32 32"><text x="8" y="22" fill="currentColor" fontFamily="Arial,sans-serif" fontSize="26" fontWeight="700">a</text><path d="M4 24c7 5 16 5 24-1m-6 0 6-1-1 5" fill="none" stroke="#ff9900" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
 :id==="tiktok"?<svg viewBox="0 0 28 28"><path transform="translate(1 3)" fill="#25f4ee" d={socialPaths.tiktok}/><path transform="translate(3 1)" fill="#fe2c55" d={socialPaths.tiktok}/><path transform="translate(2 2)" fill="currentColor" d={socialPaths.tiktok}/></svg>
 :id==="daraz"?<svg viewBox="0 0 32 32"><path d="M4 8 16 3l12 5v16l-12 5L4 24z" fill="#f85606"/><path d="M10 10h7c6 0 8 3 8 7s-3 7-8 7h-7zm5 4v6h2c2 0 3-1 3-3s-1-3-3-3z" fill="#fff" fillRule="evenodd"/><path d="M4 8l12 5 12-5" stroke="#ffb48d" strokeWidth="1.3" fill="none"/></svg>
 :<Globe2 size={small?16:24} color="var(--accent,#087b99)"/>}
 </span>;
}
