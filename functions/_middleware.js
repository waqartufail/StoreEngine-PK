import {customerGoogleGateway} from "./customerGoogleGateway.js";
import {mobileManifest,mobileAssets,iconMediaId} from "../checkout-service/mobileApp.mjs";
import {customStoreApiAllowed} from "../cloudflare/customDomains.mjs";
import {pageUrl,seoHead,sitemapXml,replaceHead,pageRecord,catalogSitemap,resolveProduct,seoRedirect,robotsText} from "../checkout-service/seoPublic.mjs";
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
async function api(env,url,path){const r=await env.API.fetch(new Request(new URL("/api"+path,url.origin)));if(!r.ok){const body=await r.json().catch(()=>null);throw Object.assign(Error(body?.message||"Store unavailable"),{status:r.status,tenantMaintenance:body?.status==="tenant-maintenance"});}return r.json();}
const maintenancePage=()=>new Response("<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Store maintenance</title><main style=\"max-width:32rem;margin:15vh auto;padding:2rem;font:1rem system-ui\"><h1>We’ll be back shortly</h1><p>This store is temporarily under maintenance. Please try again shortly.</p><p><a href=\"./\">Try again</a></p></main></html>",{status:503,headers:{...headers,"Content-Type":"text/html; charset=utf-8","Retry-After":"60","X-Robots-Tag":"noindex"}});
const missingPage=(u,d)=>{
 const p=u.searchParams.get("page"),q=u.searchParams.get("policy");
 if(p&&!d.pages?.includes(p)||q&&!d.policies?.includes(q))return true;
 for(const kind of ["blog","collection","category"]){
  const id=u.searchParams.get(kind);
  if(!id)continue;
  const single=new URL(u.origin);
  single.searchParams.set(kind,id);
  if(!pageRecord(single,d).record)return true;
 }
 return false;
};
const valid=s=>typeof s==="string"&&/^[a-z0-9-]{1,100}$/.test(s);
export async function onRequest(ctx){
 const {request,env,next}=ctx,u=new URL(request.url);
 const platform=/^(?:[a-z0-9-]+\.)?(?:storeengine-dev-web|storeengine-qa-web|storeenginepk)\.pages\.dev$/.test(u.hostname);
 if(["storeengine-dev-web.pages.dev","storeengine-qa-web.pages.dev"].includes(u.hostname)&&["/password-reset","/password-reset.html"].includes(u.pathname)){
  if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Unavailable",{status:405,headers});
  const asset=await next(),h=new Headers(asset.headers);
  h.set("Cache-Control","no-store");h.set("Referrer-Policy","no-referrer");h.set("X-Robots-Tag","noindex, nofollow");h.set("X-Frame-Options","DENY");h.set("X-Content-Type-Options","nosniff");
  return new Response(asset.body,{status:asset.status,headers:h});
 }
 if(platform&&u.pathname==="/customer-google-auth")return customerGoogleGateway(request,env);
 const lookup=async(q)=>api(env,u,"/domain-route?"+new URLSearchParams(q));
 const manifest=data=>Response.json(data,{headers:{...headers,"Content-Type":"application/manifest+json; charset=utf-8"}});
 const mobileAsset=async()=>{if(request.method!=="GET")return new Response("Unavailable",{status:405,headers});const asset=await env.ASSETS.fetch(new Request(new URL(u.pathname,u.origin)));if(!asset.ok)return new Response("Unavailable",{status:404,headers});const h=new Headers(asset.headers);h.set("Cache-Control","no-cache");h.set("X-Content-Type-Options","nosniff");if(u.pathname.endsWith(".js")){h.set("Content-Type","application/javascript; charset=utf-8");h.set("Service-Worker-Allowed","/");}return new Response(asset.body,{status:asset.status,headers:h});};
 const mobileIcon=async slug=>{if(request.method!=="GET"||!valid(slug)||u.searchParams.get("store")!==slug)return new Response("Unavailable",{status:404,headers});try{const d=await api(env,u,"/stores/"+slug+"/seo"),id=iconMediaId(d.mobileApp,u.searchParams.get("size"));if(!d.mobileApp?.enabled||!id)throw Error("Icon unavailable");const r=await env.API.fetch(new Request(new URL("/api/media/"+id,u.origin)));if(!r.ok||r.headers.get("Content-Type")!=="image/png")throw Error("Icon unavailable");return new Response(r.body,{headers:{...headers,"Content-Type":"image/png"}});}catch{return new Response("Unavailable",{status:404,headers});}};
 const redirect=(host,slug,market=null)=>{const target=new URL(host?"https://"+host+"/":u.origin+"/");if(!host)target.searchParams.set("store",slug);for(const k of ["product","category","collection","order","page","policy","wishlist","blog","lang","market","affiliate","buildzyPayment","tracker"])if(u.searchParams.has(k))target.searchParams.set(k,u.searchParams.get(k));if(market)target.searchParams.delete("market");return Response.redirect(target.href,302);};
 if(!platform){
  if(u.pathname.startsWith("/.well-known/acme-challenge/"))return next();
  if(!env.API)return new Response("Store unavailable",{status:503,headers});
  let route;try{route=await lookup({host:u.hostname});}catch{return new Response("Store unavailable",{status:503,headers});}
  if(!route?.slug||!route.primary)return new Response("Store unavailable",{status:404,headers});
  if(u.pathname==="/buildzy-mobile-icon.png")return route.redirect?new Response("Unavailable",{status:404,headers}):mobileIcon(route.slug);
  if(mobileAssets.has(u.pathname))return route.redirect?new Response("Unavailable",{status:404,headers}):mobileAsset();
  if(u.pathname==="/buildzy-mobile.webmanifest"){if(request.method!=="GET"||route.redirect||u.searchParams.get("role")!=="store"||u.searchParams.get("store")!==route.slug)return new Response("Unavailable",{status:404,headers});try{const d=await api(env,u,"/stores/"+route.slug+"/seo");return manifest(mobileManifest({role:"store",slug:route.slug,brand:d.brand.name,policy:d.mobileApp,custom:true,market:route.market}));}catch{return new Response("Unavailable",{status:404,headers});}}
  const page=["/","/index.html","/store.html"].includes(u.pathname);
  if(page&&request.method==="GET"&&!route.market&&!route.redirect&&/^[A-Z]{2}$/.test(u.searchParams.get("market")||"")){try{const destination=await lookup({store:route.slug,market:u.searchParams.get("market")});if(destination?.market&&destination.slug===route.slug&&destination.primary&&destination.primary!==u.hostname)return redirect(destination.primary,route.slug,destination.market);}catch{}}
  if(page&&request.method==="GET"&&(route.redirect||u.searchParams.has("store")||route.market&&u.searchParams.has("market")))return redirect(route.primary,route.slug,route.market);
  if(route.redirect)return new Response("Store unavailable",{status:404,headers});
  const base="/api/stores/"+route.slug;
  if(u.pathname.startsWith("/api/")){
   const suffix=u.pathname.startsWith(base)?u.pathname.slice(base.length):"!";
   const post=request.method==="POST";
   if(!customStoreApiAllowed(suffix,request.method)||request.headers.get("Origin")&&request.headers.get("Origin")!==u.origin||post&&request.headers.get("X-NW-Request")!=="portal")return new Response("Store unavailable",{status:403,headers});
   const h=new Headers(request.headers);h.delete("Cookie");h.delete("Authorization");h.delete("Origin");
   return env.API.fetch(new Request(request,{headers:h}));
  }
  if(request.method!=="GET")return new Response("Unavailable",{status:405,headers});
  
  try{
   const d=await api(env,u,"/stores/"+route.slug+"/seo");
   if(u.pathname==="/robots.txt")return new Response(robotsText(u.origin,d.brand.seo),{headers:{...headers,"Content-Type":"text/plain; charset=utf-8"}});
   const manual=seoRedirect(u,d);if(manual)return Response.redirect(manual,301);
   if(!page&&u.pathname!=="/sitemap.xml")return new Response("Not found",{status:404,headers});
   if(u.pathname==="/sitemap.xml")return new Response(sitemapXml(catalogSitemap(u.origin,route.slug,d,true)),{headers:{...headers,"Content-Type":"application/xml"}});
   const template=await env.ASSETS.fetch(new Request(new URL("/domain-storefront.html",u.origin)));
   let html=await template.text();const marker='{"apiOrigin":"","slug":""}';
   if(!template.ok||!html.includes(marker))throw Error("Template unavailable");
   html=html.replace(marker,()=>JSON.stringify({apiOrigin:u.origin,slug:route.slug,customDomain:true,authEnvironment:route.authEnvironment,marketCountry:route.market||null}).replace(/</g,"\\\\u003c"));
   const moved=seoRedirect(u,d);if(moved)return Response.redirect(moved,301);const id=u.searchParams.get("product"),product=resolveProduct(d,id),status=id&&!product||missingPage(u,d)?404:200;
   return new Response(replaceHead(html,seoHead({origin:u.origin,language:u.searchParams.get("lang"),slug:route.slug,brand:d.brand,product,productId:id,...pageRecord(u,d),custom:true,privatePage:u.searchParams.has("order")||status!==200})),{status,headers:{...headers,"Content-Type":"text/html; charset=utf-8","Referrer-Policy":"strict-origin-when-cross-origin","X-Frame-Options":"DENY"}});
  }catch(e){return e.tenantMaintenance?maintenancePage():new Response("Store unavailable",{status:503,headers});}
 }
 if(u.pathname==="/buildzy-mobile-icon.png")return mobileIcon(u.searchParams.get("store"));
 if(mobileAssets.has(u.pathname))return mobileAsset();
 if(u.pathname==="/buildzy-mobile.webmanifest"){if(request.method!=="GET")return new Response("Unavailable",{status:405,headers});try{const role=u.searchParams.get("role");if(role==="admin")return manifest(mobileManifest({role}));const slug=u.searchParams.get("store");if(role!=="store"||!valid(slug))throw Error("Unknown store");const d=await api(env,u,"/stores/"+slug+"/seo");return manifest(mobileManifest({role,slug,brand:d.brand.name,policy:d.mobileApp,market:u.searchParams.get("market")}));}catch{return new Response("Unavailable",{status:404,headers});}}
 const oldSlug=u.searchParams.get("store")||u.pathname.match(/^\/store\/([a-z0-9-]+)\/?$/)?.[1];
 if(env.API&&request.method==="GET"&&(["/","/index.html","/store.html"].includes(u.pathname)||/^\/store\/[a-z0-9-]+\/?$/.test(u.pathname))&&valid(oldSlug)){try{const route=await lookup({store:oldSlug,market:u.searchParams.get("market")||""});if(route?.primary)return redirect(route.primary,route.slug,route.market);}catch{}}
 if(request.method!=="GET")return next();
 if(u.pathname==="/robots.txt")return new Response("User-agent: *\nDisallow: /admin\nDisallow: /executive\nDisallow: /owner\nDisallow: /api/\nSitemap: "+u.origin+"/sitemap.xml\n",{headers:{...headers,"Content-Type":"text/plain; charset=utf-8"}});
 if(!env.API)return next();
 const xml=u.pathname==="/sitemap.xml";
 const page=["/","/index.html","/store.html"].includes(u.pathname);
 if(!xml&&!page)return next();
 const slug=u.searchParams.get("store"),id=u.searchParams.get("product");
 if(xml){
 try{
 if(!slug){const shops=await api(env,u,"/directory");const body='<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+shops.filter(s=>valid(s.slug)).slice(0,50000).map(s=>'<sitemap><loc>'+u.origin+'/sitemap.xml?store='+s.slug+'</loc></sitemap>').join("")+'</sitemapindex>';return new Response(body,{headers:{...headers,"Content-Type":"application/xml; charset=utf-8"}});}
 if(!valid(slug))return new Response("Not found",{status:404,headers});
 const data=await api(env,u,"/stores/"+slug+"/seo");
 const urls=catalogSitemap(u.origin,slug,data);
 return new Response(sitemapXml(urls.slice(0,50000)),{headers:{...headers,"Content-Type":"application/xml; charset=utf-8"}});
 }catch(e){return new Response("Sitemap unavailable",{status:e.status===404?404:503,headers});}
 }
 const response=await next();if(!response.headers.get("Content-Type")?.includes("text/html"))return response;
 let brand,product,contentRecord={};let status=response.status;
 if(valid(slug)&&(!id||/^[a-z0-9-]{1,100}$/.test(id))){try{const d=await api(env,u,"/stores/"+slug+"/seo");const moved=seoRedirect(u,d);if(moved)return Response.redirect(moved,301);brand=d.brand;contentRecord=pageRecord(u,d);product=resolveProduct(d,id);if(id&&!product||missingPage(u,d))status=404;}catch(e){if(e.tenantMaintenance)return maintenancePage();status=e.status===404?404:503;}}
 else if(slug||id)status=404;
 const h=new Headers(response.headers);h.set("Cache-Control","no-store");h.delete("Content-Length");h.delete("ETag");
 if(status!==200||!brand||u.searchParams.has("order"))h.set("X-Robots-Tag","noindex");
 return new Response(replaceHead(await response.text(),seoHead({origin:u.origin,language:u.searchParams.get("lang"),slug:slug||"",brand,product,productId:id,...contentRecord,privatePage:u.searchParams.has("order")||status!==200})),{status,headers:h});
}