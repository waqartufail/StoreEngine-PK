import { themes } from "./themes.js";
export function buildzyPalette(id){
 const t=themes.find(t=>t.id===id)||themes.find(t=>t.id==="glacier");
 return {id:t.id,a:t.vars.accent,b:t.vars.accent2,ink:t.vars.ink,paper:t.vars.paper};
}
// Option 4: forward-leaning B, launch swoosh and four-point spark.
export const buildzyShape="M23 9H65C85 9 94 18 91 32C89 43 81 48 71 51C84 54 89 64 85 76C81 89 68 94 51 94H4Z";
export const buildzySweep="M5 92C17 66 39 48 61 39C43 53 31 73 25 94H9Q5 94 5 92Z";
export const buildzySpark="M63 21Q66 39 81 42Q63 46 57 64Q55 47 40 43Q58 39 63 21Z";
export function buildzyFavicon(id){
 const {a,b}=buildzyPalette(id);
 return "data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient></defs><path fill="url(#g)" d="'+buildzyShape+'"/><path fill="#fff" fill-opacity=".85" d="'+buildzySweep+'"/><path fill="#fff" d="'+buildzySpark+'"/></svg>');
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
