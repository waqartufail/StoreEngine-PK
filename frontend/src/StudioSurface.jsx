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
export function StudioRoot({design,page,children,dropdownBorder="theme",typography}){
 const fonts={system:"system-ui, sans-serif",serif:"Georgia, serif","sans-serif":"Arial, sans-serif",monospace:"monospace"};const style=typography?{"--bz-body-font":fonts[typography.body],"--bz-heading-font":fonts[typography.heading],"--bz-base-size":typography.body!=="theme"?typography.size+"px":undefined,"--bz-heading-weight":typography.heading!=="theme"?typography.weight:undefined}:undefined;
 return <div style={style} className="bzUniversalStore" data-page={page} data-dropdown-border={dropdownBorder}><style>{".bzUniversalStore{font-family:var(--bz-body-font,inherit);font-size:var(--bz-base-size,inherit)}.bzUniversalStore :is(h1,h2,h3,h4){font-family:var(--bz-heading-font,inherit);font-weight:var(--bz-heading-weight,revert)}"}{studioCss(design?.studio,design?.blocks,design?.pages)}</style>{children}</div>;
}