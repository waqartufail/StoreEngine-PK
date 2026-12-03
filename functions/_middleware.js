import {pageUrl,seoHead,sitemapXml,replaceHead} from "../checkout-service/seoPublic.mjs";
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
async function api(env,url,path){const r=await env.API.fetch(new Request(new URL("/api"+path,url.origin)));if(!r.ok)throw Object.assign(Error("Store unavailable"),{status:r.status});return r.json();}
const valid=s=>typeof s==="string"&&/^[a-z0-9-]{1,100}$/.test(s);
export async function onRequest(ctx){
 const {request,env,next}=ctx,u=new URL(request.url);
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
 const urls=data.brand.seo?.noindex?[]:[pageUrl(u.origin,slug),...data.products.filter(p=>!p.seo?.noindex).map(p=>pageUrl(u.origin,slug,p.id))];
 return new Response(sitemapXml(urls.slice(0,50000)),{headers:{...headers,"Content-Type":"application/xml; charset=utf-8"}});
 }catch(e){return new Response("Sitemap unavailable",{status:e.status===404?404:503,headers});}
 }
 const response=await next();if(!response.headers.get("Content-Type")?.includes("text/html"))return response;
 let brand,product;let status=response.status;
 if(valid(slug)&&(!id||/^\d+$/.test(id))){try{const d=await api(env,u,"/stores/"+slug+"/seo");brand=d.brand;product=id?d.products.find(p=>String(p.id)===id):null;if(id&&!product)status=404;}catch(e){status=e.status===404?404:503;}}
 else if(slug||id)status=404;
 const h=new Headers(response.headers);h.set("Cache-Control","no-store");h.delete("Content-Length");h.delete("ETag");
 if(status!==200||!brand||u.searchParams.has("order"))h.set("X-Robots-Tag","noindex");
 return new Response(replaceHead(await response.text(),seoHead({origin:u.origin,slug:slug||"",brand,product,productId:id,privatePage:u.searchParams.has("order")||status!==200})),{status,headers:h});
}
