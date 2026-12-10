import {pageUrl,seoHead,sitemapXml,replaceHead,pageRecord,catalogSitemap,resolveProduct,seoRedirect} from "../checkout-service/seoPublic.mjs";
// All settings are deployment-specific. Never put a Cloudflare token in frontend code.
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
export function domainSetupStatus(env){
 const names=["PAGES_ORIGIN","CUSTOM_DOMAIN_ACCOUNT_ID","CUSTOM_DOMAIN_TOKEN"];
 const missing=names.filter(n=>typeof env[n]!=="string"||!env[n].trim());
 if(!/^https:\/\/[a-z0-9-]+\.pages\.dev$/.test(env.PAGES_ORIGIN||"")&&!missing.includes("PAGES_ORIGIN"))missing.push("PAGES_ORIGIN");
 return {ready:!missing.length,missing};
}
export function domainRoutingReady(env){return domainSetupStatus(env).ready;}
export function domainTarget(env){return domainRoutingReady(env)?new URL(env.PAGES_ORIGIN).hostname:"";}
async function dns(name,type){
 const u=new URL("https://cloudflare-dns.com/dns-query");u.searchParams.set("name",name);u.searchParams.set("type",type);
 const r=await fetch(u,{headers:{Accept:"application/dns-json"},redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!r.ok)fail("DNS verification could not be completed.");
 return (await r.json()).Answer||[];
}
async function ownership(env,domain){
 if(!domainRoutingReady(env))fail("Platform Pages API configuration is incomplete.",503);
 const txt=await dns("_storeengine."+domain.hostname,"TXT");
 if(!txt.some(x=>x.type===16&&String(x.data).replace(/"/g,"").trim()===domain.verificationToken))fail("Add the ownership TXT record and wait for DNS propagation.");
}
async function pagesDomain(env,domain,create){
 await ownership(env,domain);
 const target=domainTarget(env),project=target.slice(0,-10);
 const base="https://api.cloudflare.com/client/v4/accounts/"+encodeURIComponent(env.CUSTOM_DOMAIN_ACCOUNT_ID)+"/pages/projects/"+encodeURIComponent(project)+"/domains";
 const headers={Authorization:"Bearer "+env.CUSTOM_DOMAIN_TOKEN,"Content-Type":"application/json"};
 let res=await fetch(base+"/"+encodeURIComponent(domain.hostname),{headers,redirect:"error",signal:AbortSignal.timeout(12000)});
 if(res.status===404&&create)res=await fetch(base,{method:"POST",headers,body:JSON.stringify({name:domain.hostname}),redirect:"error",signal:AbortSignal.timeout(12000)});
 const data=await res.json().catch(()=>null),row=data?.result;
 if(!res.ok||!data?.success||row?.name!==domain.hostname||!row.id)fail("Pages hostname registration or verification failed. Check Pages Write permission and retry.",502);
 const cn=await dns(domain.hostname,"CNAME");
 const pointed=cn.some(x=>x.type===5&&String(x.data).replace(/\.$/,"").toLowerCase()===target);
 return {hostname:domain.hostname,requestId:domain.requestId,cloudflareId:row.id,ready:pointed&&row.status==="active"};
}
export const provisionDomain=(env,domain)=>pagesDomain(env,domain,true);
export async function verifyDomain(env,domain){const result=await pagesDomain(env,domain,false);if(!result.ready)fail("DNS or Pages certificate is not active yet.");return result;}
const json=(result,status=200)=>Response.json(result,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export async function customDomainResponse(request,env,shop,dispatch,market=null){
 const url=new URL(request.url);
 if(url.protocol!=="https:")return new Response("HTTPS required.",{status:400});
 if(url.pathname.startsWith("/api/")){
  const base="/api/stores/"+shop.slug;
  const suffix=url.pathname.startsWith(base)?url.pathname.slice(base.length):null;
  const get=request.method==="GET"&&suffix!==null&&(/^(|\/revision|\/seo|\/products\/\d+\/rating)$/.test(suffix));
  const post=request.method==="POST"&&suffix!==null&&/^\/(orders|traffic|search-analytics|newsletter|coupon|payment-status|customer\/account|customer\/history|customer\/addresses|customer\/payments|customer\/wishlist|wholesale|support|products\/\d+\/rating)$/.test(suffix);
  if(!get&&!post)return json({message:"Store unavailable."},404);
  if(request.headers.get("Origin")&&request.headers.get("Origin")!==url.origin)return json({message:"Invalid origin."},403);
  if(post&&request.headers.get("X-NW-Request")!=="portal")return json({message:"Missing request header."},403);
  const headers=new Headers(request.headers);headers.delete("Authorization");headers.delete("Cookie");
  const result=await dispatch(new Request(request,{headers}));
  return result===undefined?new Response(null,{status:204,headers:{"Cache-Control":"no-store"}}):json(result);
 }
 if(request.method==="GET"&&url.pathname==="/robots.txt")return new Response("User-agent: *\nDisallow: /api/\nSitemap: "+url.origin+"/sitemap.xml\n",{headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
 const seoCatalog=async()=>dispatch(new Request(new URL("/api/stores/"+shop.slug+"/seo",url.origin)));
 if(request.method==="GET"&&url.pathname==="/sitemap.xml"){const d=await seoCatalog();const urls=catalogSitemap(url.origin,shop.slug,d,true);return new Response(sitemapXml(urls.slice(0,50000)),{headers:{"Content-Type":"application/xml; charset=utf-8","Cache-Control":"no-store"}});}
 if(request.method!=="GET"||!["/","/index.html","/store.html"].includes(url.pathname))return new Response("Not found.",{status:404,headers:{"Cache-Control":"no-store"}});
 const response=await fetch(env.CUSTOM_DOMAIN_TEMPLATE_URL,{redirect:"error"});
 if(!response.ok)fail("Storefront template unavailable.",503);
 let html=await response.text();
 const marker='{"apiOrigin":"","slug":""}';
 if(!html.includes(marker))fail("Storefront template is incompatible.",503);
 html=html.replace(marker,()=>JSON.stringify({apiOrigin:url.origin,slug:shop.slug,customDomain:true,marketCountry:market}).replace(/</g,"\\u003c"));
 const d=await seoCatalog(),moved=seoRedirect(url,d);if(moved)return Response.redirect(moved,301);const id=url.searchParams.get("product"),product=resolveProduct(d,id);
 let pages={};try{pages=JSON.parse(shop.brand.homepage?.layout||"{}").pages||{};}catch{}
 const pageId=url.searchParams.get("page"),policyId=url.searchParams.get("policy");
 const policy=shop.brand.homepage?.advancedStore?.footer;
 const missing=!!(id&&!product||pageId&&!pages[pageId]?.published||policyId&&(!policy?.enabled||!policy.links?.some(x=>x.kind==="policy"&&x.id===policyId&&x.published)));
 const status=missing?404:200;
 html=replaceHead(html,seoHead({origin:url.origin,language:url.searchParams.get("lang"),slug:shop.slug,brand:d.brand,product,productId:id,...pageRecord(url,d),custom:true,privatePage:url.searchParams.has("order")||status!==200}));
 return new Response(html,{status,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"strict-origin-when-cross-origin","X-Frame-Options":"DENY"}});
}

 // A manual Pages deletion is not sufficient until the authenticated project API
 // confirms the exact hostname is absent. Wait out concurrent provisioning calls.
 export async function verifyRetiredRegionalDomain(env,row,fetcher=fetch,now=Date.now()){
 if(!domainRoutingReady(env)||row?.status!=="Retired"||row.cleanedAt||!Number.isFinite(Date.parse(row.retiredAt))||now-Date.parse(row.retiredAt)<120000)fail("Wait at least two minutes after retirement, then verify Pages cleanup.");
 const project=domainTarget(env).slice(0,-10),base="https://api.cloudflare.com/client/v4/accounts/"+encodeURIComponent(env.CUSTOM_DOMAIN_ACCOUNT_ID)+"/pages/projects/"+encodeURIComponent(project),headers={Authorization:"Bearer "+env.CUSTOM_DOMAIN_TOKEN};
 const get=url=>fetcher(url,{headers,redirect:"error",signal:AbortSignal.timeout(12000)});
 const p=await get(base),body=await p.json().catch(()=>null);
 if(!p.ok||!body?.success||body.result?.name!==project)fail("Could not verify the correct Pages project.",502);
 const r=await get(base+"/domains/"+encodeURIComponent(row.hostname));
 if(r.status!==404)fail("Retired hostname is still registered or Pages cleanup cannot be verified.");
 return {removed:true,hostname:row.hostname,requestId:row.requestId};
 }
