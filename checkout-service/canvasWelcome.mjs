import {cleanAppearance} from "./canvasAppearance.mjs";

export const canvasWelcomePages={home:"Home",product:"Product details",collection:"Collections",wishlist:"Wishlist",blog:"Blog"};
export const canvasWelcomeLayouts={text:"Text only",above:"Image above text",left:"Image left",right:"Image right"};
export const canvasWelcomeFrequencies={session:"Once per session",campaign:"Once per campaign",visit:"Every page visit"};
const text=(v,max,fallback="")=>typeof v==="string"?v.slice(0,max):fallback;
const choice=(v,options,otherwise)=>typeof v==="string"&&Object.hasOwn(options,v)?v:otherwise;
const isPage=p=>typeof p==="string"&&(Object.hasOwn(canvasWelcomePages,p)||/^(page|policy):[a-z0-9_-]{1,80}$/i.test(p));

export function cleanWelcomePopup(raw,{imageUrl=()=>"",link=()=>""}={}){
  const v=raw&&typeof raw==="object"?raw:{};
  const pages=Array.isArray(v.pages)?[...new Set(v.pages.filter(isPage))].slice(0,40):["home"];
  return {
    enabled:v.enabled===true,pages,layout:choice(v.layout,canvasWelcomeLayouts,"text"),
    frequency:choice(v.frequency,canvasWelcomeFrequencies,"session"),
    delay:typeof v.delay==="number"&&Number.isFinite(v.delay)?Math.round(Math.min(30,Math.max(0,v.delay))):2,
    campaign:text(v.campaign,60).toLowerCase().trim().replace(/[^a-z0-9_-]+/g,"-").replace(/^-+|-+$/g,"")||"welcome",
    title:text(v.title,120,"Welcome to our store"),message:text(v.message,500,"We're glad you're here."),
    image:imageUrl(v.image),alt:text(v.alt,150),action:text(v.action,48),href:link(v.href),
    closeLabel:text(v.closeLabel,36,"Continue shopping"),appearance:cleanAppearance(v.appearance),
  };
}

export const welcomePopupAllowed=(config,page)=>config?.enabled===true&&config.pages.includes(page);
