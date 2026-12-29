// Shared and sanitized in the Worker, designer and public storefront.
export const colorModes={theme:"Follow store theme",solid:"Solid color",gradient:"Gradient"};
export const gradientDirections={right:"Left to right",down:"Top to bottom",diagonal:"Diagonal"};
const angles={right:90,down:180,diagonal:135};
export const canvasEffects={none:"None",flip:"Horizontal flip","flip-vertical":"Vertical flip",fade:"Fade",slide:"Slide sideways","slide-up":"Slide up",zoom:"Zoom",tilt:"Tilt in",blur:"Unblur",bounce:"Bounce",wipe:"Wipe reveal"};
export const safeHex=(v,f="")=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:f;
const choice=(obj,key,f)=>typeof key==="string"&&Object.hasOwn(obj,key)?key:f;
export const cleanEffect=v=>choice(canvasEffects,v,"none");
export function cleanAppearance(raw,legacy={},modes=colorModes){
 const start=safeHex(legacy.background);
 return {mode:choice(modes,raw?.mode,start?"solid":"theme"),start:safeHex(raw?.start,start||"#6528bd"),
   end:safeHex(raw?.end,"#ac3977"),direction:choice(angles,raw?.direction,"right"),text:safeHex(raw?.text,safeHex(legacy.color))};
}
export const luma=color=>(parseInt(color.slice(1,3),16)*.2126+parseInt(color.slice(3,5),16)*.7152+parseInt(color.slice(5,7),16)*.0722);
export function paletteTokens(a,fallback={}){
 if(!a||a.mode==="theme")return {fill:fallback.fill,ink:a?.text||fallback.ink};
 const gradient=a.mode==="gradient",light=(luma(a.start)+(gradient?luma(a.end):luma(a.start)))/2>=146;
 return {fill:gradient?"linear-gradient("+angles[a.direction]+"deg, "+a.start+", "+a.end+")":a.start,ink:a.text||(light?"#190f24":"#ffffff")};
}
export const headerTokens=h=>paletteTokens(h?.appearance,{fill:h?.appearance?"var(--glass-fill,var(--surface))":h?.background,ink:h?.appearance?"var(--ink)":h?.color});
