import React from "react";
import {studioCss} from "./universalDesign.js";
export function StudioBanner({design,target,position="above"}){
 const s=design?.studio?.[target]?.base;
 if(!s?.banner||(s.bannerPosition||"above")!==position)return null;
 return <div className="bzStudioBanner" data-target={target}><img src={s.banner} alt="" loading="lazy" referrerPolicy="no-referrer" style={{height:s.bannerHeight||undefined,objectFit:s.bannerFit||"contain"}}/></div>;
}
export function StudioSection({design,target,children}){
 if(!children)return null;
 return <><StudioBanner design={design} target={target}/>{children}<StudioBanner design={design} target={target} position="below"/></>;
}
export function StudioRoot({design,page,children,dropdownBorder="theme"}){
 return <div className="bzUniversalStore" data-page={page} data-dropdown-border={dropdownBorder}><style>{studioCss(design?.studio,design?.blocks,design?.pages)}</style>{children}</div>;
}