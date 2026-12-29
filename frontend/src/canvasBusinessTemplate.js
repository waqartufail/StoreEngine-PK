import {cleanBuildzyCanvas,cleanCanvasBlock} from "../../checkout-service/buildzyCanvas.mjs";
import {cleanAppearance} from "../../checkout-service/canvasAppearance.mjs";
import {templateArtwork} from "../../checkout-service/templateArtwork.mjs";
import {templatePhotography} from "../../checkout-service/templatePhotography.mjs";
import {themes} from "./themes";

// A Business Template is a starter, not a replacement for the merchant's
// catalog, identity, checkout or other edited pages.
export function canvasFromTemplate(canvas,brand,item,id){
 const art=templateArtwork(item),photo=templatePhotography(art.key,item);
 const theme=themes.find(t=>t.id===item.theme)?.vars||{};
 const {homepage:home={}}=brand;
 const slider=item.experience?.style==="slider";
 const heroColors=cleanAppearance({mode:item.experience?.style==="gradient"?"gradient":"solid",
   start:art.dark,end:art.accent,text:"#ffffff"});
 const sectionColors=cleanAppearance({mode:"solid",start:theme.surface,text:theme.ink});
 const pageColors=cleanAppearance({mode:"solid",start:theme.paper,text:theme.ink});
 const hero={label:art.title,text:art.description,image:photo.hero,alt:art.title,appearance:heroColors,height:380,
   layout:slider?"slider":"single",composition:item.layout?.heroStyle,align:item.layout?.heroAlign,
   images:slider?[photo.hero,...photo.slides].map((url,i)=>({url,alt:art.title+" · "+(i+1)})):[],
   action:"Explore collection",href:"#catalog"};
 const story={label:home.storyTitle||"About "+brand.name,text:home.storyText||"",appearance:sectionColors,height:110};
 const footer={label:brand.name,text:home.footerText||"",appearance:heroColors,height:100};
 const blocks=[["hero",hero],["products",{label:"Shop the collection",appearance:pageColors,height:120}],["section",story],["footer",footer]];
 const otherBlocks=Object.entries(canvas.pages).reduce((n,[key,p])=>n+(key==="home"?0:p.blocks.length),0);
 if(otherBlocks+blocks.length>48)throw Error("This template needs four home blocks. Remove unused blocks on other pages first.");
 let top=0;
 const homeBlocks=blocks.map(([type,data])=>{const block=cleanCanvasBlock({...data,id:id(),type,top});top+=block.height+16;return block;});
 return cleanBuildzyCanvas({...canvas,templateId:item.id,pages:{...canvas.pages,home:{layout:"flow",appearance:pageColors,blocks:homeBlocks}},
   card:canvas.card||{shape:item.collection==="premium"?"square":"rounded",desktopColumns:item.layout?.productLayout==="vertical"?1:3,mobileColumns:2,
      appearance:sectionColors,frontNameColor:"",frontPriceColor:"",sharePlacement:"hidden"},
 });
}
