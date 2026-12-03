import {pageUrl,seoHead,sitemapXml,replaceHead} from "../checkout-service/seoPublic.mjs";
// All settings are deployment-specific. Never put a Cloudflare token in frontend code.
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
export function domainSetupStatus(env){
 const names=["CUSTOM_DOMAIN_API_HOST","CUSTOM_DOMAIN_TARGET","CUSTOM_DOMAIN_ZONE_ID","CUSTOM_DOMAIN_TEMPLATE_URL","CUSTOM_DOMAIN_TOKEN"];
 const configured=Object.fromEntries(names.map(n=>[n,typeof env[n]==="string"&&Boolean(env[n].trim())]));
 try{
  const u=new URL(env.CUSTOM_DOMAIN_TEMPLATE_URL);
  configured.CUSTOM_DOMAIN_TEMPLATE_URL=u.protocol==="https:"&&!u.username&&!u.password&&u.pathname.endsWith("/domain-storefront.html");
 }catch{configured.CUSTOM_DOMAIN_TEMPLATE_URL=false;}
 for(const n of ["CUSTOM_DOMAIN_API_HOST","CUSTOM_DOMAIN_TARGET"]){
  configured[n]=configured[n]&&/^[a-z0-9.-]+\.[a-z0-9-]+$/i.test(env[n]);
 }
 return {ready:Object.values(configured).every(Boolean),missing:names.filter(n=>!configured[n])};
}
export function domainRoutingReady(env){return domainSetupStatus(env).ready;}
async function dns(name,type){
 const u=new URL("https://cloudflare-dns.com/dns-query");u.searchParams.set("name",name);u.searchParams.set("type",type);
 const r=await fetch(u,{headers:{Accept:"application/dns-json"}});
 if(!r.ok)fail("DNS verification could not be completed.");
 return (await r.json()).Answer||[];
}
// Provision only after the merchant proves control and points DNS at this environment.
export async function provisionDomain(env,domain){
 if(!domainRoutingReady(env))fail("Platform domain infrastructure is not ready.",503);
 const txt=await dns("_storeengine."+domain.hostname,"TXT");
 if(!txt.some(x=>x.type===16&&String(x.data).replace(/"/g,"").trim()===domain.verificationToken))fail("Add the ownership TXT record and wait for DNS propagation.");
 const cname=await dns(domain.hostname,"CNAME");
 if(!cname.some(x=>x.type===5&&String(x.data).replace(/\.$/,"").toLowerCase()===env.CUSTOM_DOMAIN_TARGET.toLowerCase().replace(/\.$/,"")))fail("Add the DNS-only CNAME pointing to the platform.");
 const base="https://api.cloudflare.com/client/v4/zones/"+encodeURIComponent(env.CUSTOM_DOMAIN_ZONE_ID)+"/custom_hostnames";
 const headers={Authorization:"Bearer "+env.CUSTOM_DOMAIN_TOKEN,"Content-Type":"application/json"};
 const url=new URL(base);url.searchParams.set("hostname",domain.hostname);
 async function call(u,options={}){const r=await fetch(u,{...options,headers});const data=await r.json().catch(()=>null);if(!r.ok||!data?.success)fail("Cloudflare setup could not be completed. Check the platform token permissions or retry.",502);return data.result;}
 let row=(await call(url)).find(r=>r.hostname===domain.hostname);
 if(!row)row=await call(base,{method:"POST",body:JSON.stringify({hostname:domain.hostname,ssl:{method:"http",type:"dv",settings:{min_tls_version:"1.2"}}})});
 if(row.hostname!==domain.hostname||!row.id)fail("Cloudflare hostname response did not match.",502);
 if(row.status==="active"&&row.ssl?.status==="active")return {hostname:domain.hostname,requestId:domain.requestId,cloudflareId:row.id,ready:true};
 if(row.ssl?.method==="http"&&row.ssl?.status!=="active"&&domain.cloudflareId!==row.id){
   row=await call(base+"/"+encodeURIComponent(row.id),{method:"PATCH",body:JSON.stringify({ssl:{method:"http",type:"dv"}})});
 }
 return {hostname:domain.hostname,requestId:domain.requestId,cloudflareId:row.id,ready:row.status==="active"&&row.ssl?.status==="active"};
}
export async function verifyDomain(env,domain){
 if(!domainRoutingReady(env))fail("Executive must finish Cloudflare domain infrastructure setup first.",503);
 const txt=await dns("_storeengine."+domain.hostname,"TXT");
 if(!txt.some(x=>x.type===16&&String(x.data).replace(/"/g,"").trim()===domain.verificationToken))fail("StoreEngine ownership TXT record is not verified.");
 const cname=await dns(domain.hostname,"CNAME");
 if(!cname.some(x=>x.type===5&&String(x.data).replace(/\.$/,"").toLowerCase()===env.CUSTOM_DOMAIN_TARGET.toLowerCase().replace(/\.$/,"")))fail("DNS CNAME does not yet point to the platform.");
 const url=new URL("https://api.cloudflare.com/client/v4/zones/"+encodeURIComponent(env.CUSTOM_DOMAIN_ZONE_ID)+"/custom_hostnames");
 url.searchParams.set("hostname",domain.hostname);
 const res=await fetch(url,{headers:{Authorization:"Bearer "+env.CUSTOM_DOMAIN_TOKEN}});
 const data=await res.json().catch(()=>null);
 if(!res.ok||!data?.success)fail("Cloudflare hostname verification failed.");
 const row=data.result?.find(r=>r.hostname===domain.hostname);
 if(!row||row.status!=="active"||row.ssl?.status!=="active")fail("Cloudflare hostname or SSL is not active.");
 return {hostname:domain.hostname,requestId:domain.requestId,cloudflareId:row.id};
}
const json=(result,status=200)=>Response.json(result,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export async function customDomainResponse(request,env,shop,dispatch){
 const url=new URL(request.url);
 if(url.protocol!=="https:")return new Response("HTTPS required.",{status:400});
 if(url.pathname.startsWith("/api/")){
  const base="/api/stores/"+shop.slug;
  const suffix=url.pathname.startsWith(base)?url.pathname.slice(base.length):null;
  const get=request.method==="GET"&&suffix!==null&&(/^(|\/revision|\/products\/\d+\/rating)$/.test(suffix));
  const post=request.method==="POST"&&suffix!==null&&/^\/(orders|traffic|newsletter|coupon|products\/\d+\/rating)$/.test(suffix);
  if(!get&&!post)return json({message:"Store unavailable."},404);
  if(request.headers.get("Origin")&&request.headers.get("Origin")!==url.origin)return json({message:"Invalid origin."},403);
  if(post&&request.headers.get("X-NW-Request")!=="portal")return json({message:"Missing request header."},403);
  const headers=new Headers(request.headers);headers.delete("Authorization");headers.delete("Cookie");
  const result=await dispatch(new Request(request,{headers}));
  return result===undefined?new Response(null,{status:204,headers:{"Cache-Control":"no-store"}}):json(result);
 }
 if(request.method==="GET"&&url.pathname==="/robots.txt")return new Response("User-agent: *\nDisallow: /api/\nSitemap: "+url.origin+"/sitemap.xml\n",{headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
 const seoCatalog=async()=>dispatch(new Request(new URL("/api/stores/"+shop.slug+"/seo",url.origin)));
 if(request.method==="GET"&&url.pathname==="/sitemap.xml"){const d=await seoCatalog();const urls=d.brand.seo?.noindex?[]:[pageUrl(url.origin,shop.slug,null,true),...d.products.filter(p=>!p.seo?.noindex).map(p=>pageUrl(url.origin,shop.slug,p.id,true))];return new Response(sitemapXml(urls.slice(0,50000)),{headers:{"Content-Type":"application/xml; charset=utf-8","Cache-Control":"no-store"}});}
 if(request.method!=="GET"||!["/","/index.html","/store.html"].includes(url.pathname))return new Response("Not found.",{status:404,headers:{"Cache-Control":"no-store"}});
 const response=await fetch(env.CUSTOM_DOMAIN_TEMPLATE_URL,{redirect:"error"});
 if(!response.ok)fail("Storefront template unavailable.",503);
 let html=await response.text();
 const marker='{"apiOrigin":"","slug":""}';
 if(!html.includes(marker))fail("Storefront template is incompatible.",503);
 html=html.replace(marker,()=>JSON.stringify({apiOrigin:url.origin,slug:shop.slug,customDomain:true}).replace(/</g,"\\u003c"));
 const d=await seoCatalog(),id=url.searchParams.get("product"),product=id?d.products.find(p=>String(p.id)===id):null;
 const status=id&&!product?404:200;
 html=replaceHead(html,seoHead({origin:url.origin,slug:shop.slug,brand:d.brand,product,productId:id,custom:true,privatePage:url.searchParams.has("order")||status!==200}));
 return new Response(html,{status,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"strict-origin-when-cross-origin","X-Frame-Options":"DENY"}});
}
