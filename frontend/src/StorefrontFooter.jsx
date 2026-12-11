import {CanvasCopy} from "./CanvasInlineCopy";
import React from "react";
import {AdvancedFooter} from "./AdvancedStore";
import {StudioSection} from "./StudioSurface";
import SocialIcon from "./SocialIcon";
import {paletteTokens} from "../../checkout-service/canvasAppearance.mjs";

export function hasStorefrontFooter(brand,advanced,choices=[]){
 const home=brand?.homepage||{};
 return !!(advanced?.enabled||home.footerNameVisible!=="off"||
   home.footerMessageVisible!=="off"&&home.footerText||
   home.footerCategoriesVisible!=="off"&&choices.length||
   home.footerSocialVisible!=="off"&&brand?.socialLinks?.length);
}

export function JourneyStoreFooter({brand}){
 return <footer className="foot" data-section="footer"><b>{brand?.name}</b><p>{brand?.homepage?.footerText}</p></footer>;
}

export default function StorefrontFooter({brand,design,advanced,slug=brand?.slug,choices=[],footerText=brand?.homepage?.footerText,categoryUrl,catLabel=x=>x,onCategory,onTrack,t=x=>x,preview=false}){
 const home=brand?.homepage||{},copy=design?.canvas?.footerCopy||{},message=copy.message??footerText;
 const {fill,ink}=paletteTokens(design?.canvas?.footerAppearance);
 if(advanced?.enabled)return <AdvancedFooter config={{...advanced,...Object.fromEntries(["heading","description","newsletterTitle","copyright"].filter(k=>typeof copy[k]==="string").map(k=>[k,copy[k]])),background:fill||advanced.background,color:ink||advanced.color}} {...{brand,slug,onTrack,preview}}/>;
 if(!hasStorefrontFooter(brand,advanced,choices)&&!(home.footerMessageVisible!=="off"&&message))return null;
 return <StudioSection design={design} target="footer">
  <footer className="foot" data-section="footer" style={{background:fill,color:ink}}>
   {home.footerNameVisible!=="off"&&<b className="footName" data-align={design?.nameAlign}>{brand?.name}</b>}
   {home.footerMessageVisible!=="off"&&message&&<p data-align={design?.messageAlign}><CanvasCopy field="message">{message}</CanvasCopy></p>}
   {home.footerCategoriesVisible!=="off"&&choices.length>0&&<nav data-align={design?.categoryAlign} aria-label={t("Categories")}>
    {choices.map(c=><a key={c} href={preview?undefined:categoryUrl?.(c)} onClick={preview?undefined:e=>onCategory?.(e,c)}>{catLabel(c)}</a>)}
   </nav>}
   {home.footerSocialVisible!=="off"&&!!brand?.socialLinks?.length&&<nav data-align={design?.socialAlign} aria-label={t("Social media")}>
    {brand.socialLinks.filter(x=>/^https:\/\//i.test(x.url)).map((x,i)=><SocialIcon key={i} item={x} preview={preview}/>)}
   </nav>}
  </footer>
 </StudioSection>;
}
