import { themes } from "./themes.js";
export function buildzyPalette(id){
 const t=themes.find(t=>t.id===id)||themes.find(t=>t.id==="glacier");
 return {id:t.id,a:t.vars.accent,b:t.vars.accent2,ink:t.vars.ink,paper:t.vars.paper};
}
// Option 4: dimensional forward-leaning B, satin launch ribbon and spark.
export const buildzyShape="M27 7H65C88 7 99 19 94 36C91 46 82 51 72 53C86 55 94 66 87 79C81 91 68 95 49 95H12L27 7Z";
export const buildzyUpper="M27 7H65C88 7 99 19 94 36C91 46 82 51 72 53H19Z";
export const buildzyFold="M22 29H69C84 29 90 35 85 43C82 49 76 52 69 53H19Z";
export const buildzyLower="M19 53H72C86 55 94 66 87 79C81 91 68 95 49 95H12Z";
export const buildzySweep="M2 85C15 66 38 48 67 39C49 53 36 72 28 95H12C5 95 1 90 2 85Z";
export const buildzySpark="M68 15C69 28 74 35 88 38C75 41 68 48 64 61C63 48 57 42 43 39C57 35 64 28 68 15Z";
function mix(a,b,t){const rgb=x=>x.replace(/^#/,"").match(/.{2}/g).map(v=>parseInt(v,16));const x=rgb(a),y=rgb(b);return "#"+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,"0")).join("");}
export function buildzyGlass(id){
 const p=buildzyPalette(id);
 return {...p,light:mix(p.a,"#ffffff",.63),top:mix(p.a,"#ffffff",.29),deep:mix(p.a,"#16113e",.40),bottom:mix(p.b,"#ffffff",.19),shade:mix(p.b,"#16113e",.32),ribbon:mix(p.a,"#ffffff",.76)};
}
// The same vector artwork powers all surfaces, including browser favicons.
export function buildzyFavicon(id){
 const p=buildzyGlass(id);
 return "data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x2=".85" y2="1"><stop stop-color="'+p.light+'"/><stop offset=".32" stop-color="'+p.a+'"/><stop offset="1" stop-color="'+p.b+'"/></linearGradient><linearGradient id="r" x2="1" y2=".8"><stop stop-color="'+p.ribbon+'"/><stop offset=".72" stop-color="#fff"/></linearGradient></defs><path fill="url(#g)" stroke="'+p.light+'" stroke-width=".8" d="'+buildzyShape+'"/><path fill="'+p.deep+'" opacity=".52" d="'+buildzyFold+'"/><path fill="'+p.b+'" opacity=".5" d="'+buildzyLower+'"/><path fill="url(#r)" d="'+buildzySweep+'"/><path fill="#fff" d="'+buildzySpark+'"/></svg>');
}
export function adminBrandKey(origin,directory,api){return "nw.admin.loading-brand:"+origin+":"+directory+":"+(api||"local");}
export function cleanAdminBrand(brand){
 if(typeof brand?.name!=="string"||!brand.name.trim())return null;
 const raw=typeof brand.logo==="string"?brand.logo:"";
 const logo=raw.length<=1500000&&(/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(raw)||/^https:\/\//i.test(raw))?raw:"";
 return {name:brand.name.trim().slice(0,100),logo,theme:buildzyPalette(brand.theme).id};
}
export function writeAdminBrand(storage,key,brand,session){
 try{storage.removeItem(key);const data=cleanAdminBrand(brand);if(data)try{storage.setItem(key,JSON.stringify({session,data}));}catch{storage.setItem(key,JSON.stringify({session,data:{...data,logo:""}}));}}catch{}
}
export function readAdminBrand(storage,key,session){
 try{if(!session)return null;const value=JSON.parse(storage.getItem(key)||"null");return value?.session===session?cleanAdminBrand(value.data):null;}catch{return null;}
}
