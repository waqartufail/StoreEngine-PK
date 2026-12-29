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
async function dns(name,type,fetcher=fetch){
 const u=new URL("https://cloudflare-dns.com/dns-query");u.searchParams.set("name",name);u.searchParams.set("type",type);
 const r=await fetcher(u,{headers:{Accept:"application/dns-json"},redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!r.ok)fail("DNS verification could not be completed.");
 return (await r.json()).Answer||[];
}
async function ownership(env,domain,fetcher=fetch){
 if(!domainRoutingReady(env))fail("Platform Pages API configuration is incomplete.",503);
 const txt=await dns("_storeengine."+domain.hostname,"TXT",fetcher);
 if(!txt.some(x=>x.type===16&&String(x.data).replace(/"/g,"").trim()===domain.verificationToken))fail("Add the ownership TXT record and wait for DNS propagation.");
}
// Apex CNAME flattening hides the CNAME in public DNS. Require exact zone
// identity in the Pages account and inspect the authenticated DNS record instead.
async function apexDns(env,domain,fetcher){
 const token=env.CUSTOM_DOMAIN_DNS_TOKEN;if(!token)fail("Root domain setup requires Executive to configure Cloudflare Zone Read and DNS Read credentials.",503);
 const root="https://api.cloudflare.com/client/v4",headers={Authorization:"Bearer "+token};
 const get=async(path,params)=>{const u=new URL(root+path);for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);const res=await fetcher(u,{headers,redirect:"error",signal:AbortSignal.timeout(12000)}),body=await res.json().catch(()=>null);if(!res.ok||!body?.success||!Array.isArray(body.result))fail("Cloudflare zone/DNS verification unavailable.",502);return body.result;};
 const zones=await get("/zones",{name:domain.hostname,"account.id":env.CUSTOM_DOMAIN_ACCOUNT_ID,status:"active"});
 const matching=zones.filter(z=>z.name===domain.hostname&&z.account?.id===env.CUSTOM_DOMAIN_ACCOUNT_ID&&z.status==="active"&&/^[a-f0-9]{32}$/.test(z.id));
 if(matching.length!==1)fail("Add the root domain as an active zone in the Buildzy Pages account first. Contact Executive.");
 const records=await get("/zones/"+matching[0].id+"/dns_records",{name:domain.hostname,type:"CNAME"});
 return records.some(r=>r.name===domain.hostname&&r.type==="CNAME"&&String(r.content).toLowerCase().replace(/\.$/,"")===domainTarget(env));
}
export async function pagesDomain(env,domain,create,fetcher=fetch){
 await ownership(env,domain,fetcher);
 const apex=domain.dnsMode==="apex";
 const apexPointed=apex?await apexDns(env,domain,fetcher):false;
 const target=domainTarget(env),project=target.slice(0,-10);
 const base="https://api.cloudflare.com/client/v4/accounts/"+encodeURIComponent(env.CUSTOM_DOMAIN_ACCOUNT_ID)+"/pages/projects/"+encodeURIComponent(project)+"/domains";
 const headers={Authorization:"Bearer "+env.CUSTOM_DOMAIN_TOKEN,"Content-Type":"application/json"};
 let res=await fetcher(base+"/"+encodeURIComponent(domain.hostname),{headers,redirect:"error",signal:AbortSignal.timeout(12000)});
 if(res.status===404&&create)res=await fetcher(base,{method:"POST",headers,body:JSON.stringify({name:domain.hostname}),redirect:"error",signal:AbortSignal.timeout(12000)});
 const data=await res.json().catch(()=>null),row=data?.result;
 if(!res.ok||!data?.success||row?.name!==domain.hostname||!row.id)fail("Pages hostname registration or verification failed. Check Pages Write permission and retry.",502);
 const cn=apex?[]:await dns(domain.hostname,"CNAME",fetcher);
 const pointed=apex?apexPointed:cn.some(x=>x.type===5&&String(x.data).replace(/\.$/,"").toLowerCase()===target);
 return {hostname:domain.hostname,requestId:domain.requestId,cloudflareId:row.id,dnsCheck:pointed?"Verified":"Pending",pagesStatus:row.status,ready:pointed&&row.status==="active"};
}
export const provisionDomain=(env,domain)=>pagesDomain(env,domain,true);
export const inspectDomain=(env,domain)=>pagesDomain(env,domain,false);
export async function verifyDomain(env,domain){const result=await pagesDomain(env,domain,false);if(!result.ready)fail("DNS or Pages certificate is not active yet.");return result;}
const json=(result,status=200)=>Response.json(result,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export function customStoreApiAllowed(suffix,method){return typeof suffix==="string"&&(method==="GET"&&/^(|\/revision|\/seo|\/products\/\d+\/rating)$/.test(suffix)||method==="POST"&&/^\/(orders|traffic|events|search-analytics|performance-event|cart-observation|affiliate-click|newsletter|coupon|gift-card|tracking|abandoned|payment-status|customer\/(google-handoff|presence|account|history|addresses|payments|wishlist|rewards|marketing)|wholesale|support|mobile-push|ai-shopper|ai-support|products\/\d+\/rating)$/.test(suffix));}
export async function customDomainResponse(request,env,shop,dispatch,market=null){
 const url=new URL(request.url);
 if(url.protocol!=="https:")return new Response("HTTPS required.",{status:400});
 if(url.pathname.startsWith("/api/")){
  const base="/api/stores/"+shop.slug;
  const suffix=url.pathname.startsWith(base)?url.pathname.slice(base.length):null;
  const post=request.method==="POST";
  if(!customStoreApiAllowed(suffix,request.method))return json({message:"Store unavailable."},404);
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
 export async function verifyRetiredRegionalDomain(env,row,fetcher=fetch,now=Date.now(),remove=false){
 if(!domainRoutingReady(env)||row?.status!=="Retired"||row.cleanedAt||!Number.isFinite(Date.parse(row.retiredAt))||now-Date.parse(row.retiredAt)<120000)fail("Wait at least two minutes after retirement, then verify Pages cleanup.");
 const project=domainTarget(env).slice(0,-10),base="https://api.cloudflare.com/client/v4/accounts/"+encodeURIComponent(env.CUSTOM_DOMAIN_ACCOUNT_ID)+"/pages/projects/"+encodeURIComponent(project),headers={Authorization:"Bearer "+env.CUSTOM_DOMAIN_TOKEN};
 const get=url=>fetcher(url,{headers,redirect:"error",signal:AbortSignal.timeout(12000)});
 const p=await get(base),body=await p.json().catch(()=>null);
 if(!p.ok||!body?.success||body.result?.name!==project)fail("Could not verify the correct Pages project.",502);
 const endpoint=base+"/domains/"+encodeURIComponent(row.hostname);
 let r=await get(endpoint);
 if(r.status!==404&&remove){const info=await r.json().catch(()=>null);if(!r.ok||!info?.success||!row.cloudflareId||info.result?.id!==row.cloudflareId||info.result?.name!==row.hostname)fail("Pages hostname identity is not verified. Review it manually before cleanup.");const deletion=await fetcher(endpoint,{method:"DELETE",headers,redirect:"error",signal:AbortSignal.timeout(12000)}),result=await deletion.json().catch(()=>null);if(!deletion.ok||!result?.success)fail("Pages hostname deletion failed. Retry after reviewing the provider.",502);r=await get(endpoint);}
 if(r.status!==404)fail("Retired hostname is still registered or Pages cleanup cannot be verified.");
 return {removed:true,hostname:row.hostname,requestId:row.requestId};
 }
