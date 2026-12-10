// Mobile install settings and manifest generation. No private account data
// or secrets are ever included in a manifest or cached app shell.
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const defaults={enabled:false,name:"",shortName:"",themeColor:"#172554",backgroundColor:"#ffffff",revision:0};
export const mobilePolicy=s=>({...defaults,...s.mobileApp});
export function saveMobilePolicy(s,b){
 const old=mobilePolicy(s);if(b.revision!==old.revision)fail("Mobile app settings changed. Refresh.",409);
 if(typeof b.enabled!=="boolean"||typeof b.name!=="string"||b.name.trim().length>80||typeof b.shortName!=="string"||b.shortName.trim().length>24||!/^#[0-9a-f]{6}$/i.test(b.themeColor)||!/^#[0-9a-f]{6}$/i.test(b.backgroundColor))fail("Check mobile app name and six-digit colors.");
 s.mobileApp={enabled:b.enabled,name:b.name.trim(),shortName:b.shortName.trim(),themeColor:b.themeColor,backgroundColor:b.backgroundColor,revision:old.revision+1};s.version=(s.version||0)+1;return mobilePolicy(s);
}
export function publicMobile(s){const {revision,...p}=mobilePolicy(s);return p;}
const validSlug=s=>typeof s==="string"&&/^[a-z0-9-]{1,100}$/.test(s);
const text=(v,n,fallback)=>typeof v==="string"&&v.trim()?v.trim().slice(0,n):fallback;
const color=(v,fallback)=>/^#[0-9a-f]{6}$/i.test(v||"")?v:fallback;
export const mobileAssets=new Set(["/buildzy-mobile-sw.js","/buildzy-mobile-192.png","/buildzy-mobile-512.png","/buildzy-mobile-maskable.png"]);
export function mobileManifest({role,slug,brand,policy,custom=false,market=null}){
 if(role!=="admin"&&role!=="store")fail("Unknown mobile app.",404);
 if(role==="store"&&(!validSlug(slug)||!policy?.enabled))fail("Store app is not enabled.",404);
 const name=role==="admin"?"Buildzy Merchant":text(policy.name,80,text(brand,80,"Store")),short=role==="admin"?"Buildzy":text(policy.shortName,24,name.slice(0,24));
 const q=new URLSearchParams({store:slug||""});if(/^[A-Z]{2}$/.test(market||""))q.set("market",market);
 const start=role==="admin"?"/admin.html":custom?"/":"/?"+q.toString(),id=role==="admin"?"/admin.html":custom?"/?buildzy-app=store":"/?store="+encodeURIComponent(slug)+(q.has("market")?"&market="+q.get("market"):"");
 const shortcuts=role==="admin"?[{name:"Orders",url:"/admin.html#/admin#orders"},{name:"Products",url:"/admin.html#/admin#products"},{name:"Point of Sale",url:"/admin.html#/admin#pos"}]:[];
 return {id,name,short_name:short,start_url:start,scope:"/",display:"standalone",orientation:"any",theme_color:role==="admin"?"#172554":color(policy.themeColor,"#172554"),background_color:role==="admin"?"#ffffff":color(policy.backgroundColor,"#ffffff"),icons:[{src:"/buildzy-mobile-192.png",sizes:"192x192",type:"image/png",purpose:"any"},{src:"/buildzy-mobile-512.png",sizes:"512x512",type:"image/png",purpose:"any"},{src:"/buildzy-mobile-maskable.png",sizes:"512x512",type:"image/png",purpose:"maskable"}],shortcuts};
}
