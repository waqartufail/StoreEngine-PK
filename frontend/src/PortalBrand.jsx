import React from "react";
import {Menu,Layers3,ChartNoAxesCombined,Sparkles,Store,Boxes} from "lucide-react";
import BuildzyLogo from "./BuildzyLogo";

// Shared, always visible identity for both private workspaces. Decorative
// geometry is CSS and local SVG, not an external image, font or paid asset.
export function PortalBrand({role,theme,open,onToggle,controls,subtitle="BUILD · CUSTOMIZE · LAUNCH",workspaceLabel}){
 return <div className="bzPortalBrand">
  <div className="bzBrandAura" aria-hidden="true"/>
  <div className="bzBrandSignature"><BuildzyLogo theme={theme} subtitle={subtitle}/><span className="bzWorkspaceLabel">{workspaceLabel||(role==="owner"?"Executive Studio":"Store Workspace")}</span></div>
  {onToggle&&<button type="button" className="menuToggle bzMenuToggle" onClick={onToggle} aria-expanded={open} aria-controls={controls} aria-label={role==="owner"?"Toggle Executive menu":"Toggle admin menu"}><Menu size={22}/></button>}
 </div>;
}
export function PortalAtmosphere(){
 return <div className="bzAtmosphere" aria-hidden="true"><div className="bzOrbit bzOrbitOne"/><div className="bzOrbit bzOrbitTwo"/><div className="bzDecor bzDecorOne"><Layers3/></div><div className="bzDecor bzDecorTwo"><ChartNoAxesCombined/></div><div className="bzDecor bzDecorThree"><Store/></div><div className="bzDecor bzDecorFour"><Sparkles/></div></div>;
}
export function WorkspaceRibbon({role,section}){
 return <div className="bzWorkspaceRibbon"><span className="bzRibbonIcon"><Boxes size={17} aria-hidden="true"/></span><span>{role==="owner"?"Executive Studio":"Store Workspace"}</span><span className="bzRibbonSlash" aria-hidden="true">/</span><strong>{section}</strong></div>;
}
