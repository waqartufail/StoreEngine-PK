export const escapeMarkup=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const plain=v=>String(v||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim().slice(0,320);
export function pageUrl(origin,slug,productId,custom=false){
 const u=new URL(custom?"/":"/index.html",origin);
 if(!custom)u.searchParams.set("store",slug);
 if(productId)u.searchParams.set("product",String(productId));
 return u.href;
}
export function seoHead({origin,slug,brand,product,productId,custom=false,privatePage=false,record,kind,recordId,language}){
 const seo=record?record.seo:product?product.seo:brand?.seo;
 const noindex=privatePage||!brand||!!(productId&&!product)||!!brand?.seo?.noindex||!!seo?.noindex;
 const title=seo?.title||(record?record.title+" | "+brand.name:product?product.name+" | "+brand.name:brand?.browserTitle||brand?.name||"Buildzy");
 const description=plain(seo?.description||record?.description||product?.description||"");
 const defaultCanonical=record?contentPageUrl(origin,slug,kind,kind==="blog"?recordId:record.seo?.urlSlug||recordId,custom):pageUrl(origin,slug,product?.seo?.urlSlug||productId,custom);
 const langs=Object.keys(brand?.languages?.packs||{en:{}}).filter(x=>/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(x));if(!langs.includes("en"))langs.push("en");const defaultLang=langs.includes(brand?.languages?.default)?brand.languages.default:"en";const activeLang=langs.includes(language)?language:defaultLang;const localized=(code)=>{const u=new URL(defaultCanonical);if(code!==defaultLang)u.searchParams.set("lang",code);return u.href;};const canonical=seo?.canonical||localized(activeLang);
 const meta=(name,value,attr="name")=>'<meta '+attr+'="'+escapeMarkup(name)+'" content="'+escapeMarkup(value)+'">';
 let head='<title>'+escapeMarkup(title)+'</title>'+meta("description",description)+meta("robots",noindex?"noindex,follow":"index,follow");
 if(brand&&slug&&!privatePage&&!productId&&custom&&/^[A-Za-z0-9_-]{1,128}$/.test(brand.seo?.googleVerification||""))head+=meta("google-site-verification",brand.seo.googleVerification);
 if(brand&&slug){
 const logo=typeof brand.logo==="string"?brand.logo:"";
 if(logo.length<=1500000&&(/^https:\/\//i.test(logo)||/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(logo)))head+=meta("buildzy-loading-store",slug)+meta("buildzy-loading-logo",logo);
 }
 if(brand&&!privatePage&&(!productId||product)){
 head+='<link rel="canonical" href="'+escapeMarkup(canonical)+'">'+meta("og:title",seo?.socialTitle||title,"property")+meta("og:description",seo?.socialDescription||description,"property")+meta("og:url",canonical,"property")+meta("og:type",product?"product":"website","property");
 const socialImage=seo?.socialImage||product?.imageUrl||brand.logo;if(/^https:\/\//i.test(socialImage||""))head+=meta("og:image",socialImage,"property");
 head+=meta("twitter:card","summary_large_image");
 if(!noindex&&!seo?.canonical&&langs.length>1){for(const code of langs)head+='<link rel="alternate" hreflang="'+escapeMarkup(code)+'" href="'+escapeMarkup(localized(code))+'">';head+='<link rel="alternate" hreflang="x-default" href="'+escapeMarkup(localized(defaultLang))+'">';}
 if(product&&!noindex){
 const data={"@context":"https://schema.org","@type":"Product",name:product.name,description,url:canonical,offers:{"@type":"Offer",price:Number(product.salePrice),priceCurrency:"PKR",availability:"https://schema.org/"+(product.stock>0?"InStock":"OutOfStock"),url:canonical}};
 if(product.sku)data.sku=product.sku;
 if(/^https:\/\//i.test(product.imageUrl||"")){data.image=product.imageUrl;}
 head+='<script type="application/ld+json">'+JSON.stringify(data).replace(/</g,"\\u003c")+'</script>';
 }
 }
 return head;
}
export function sitemapXml(urls){return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+escapeMarkup(u)+'</loc></url>').join("")+'</urlset>';}
export function replaceHead(html,head){return html.replace(/<title>[^]*?<\/title>/i,()=>head);}

export function contentPageUrl(origin,slug,kind,id,custom=false){const u=new URL(pageUrl(origin,slug,null,custom));u.searchParams.set(kind,id);return u.href;}
export function resolveProduct(catalog,id){return id?catalog.products.find(p=>String(p.id)===id||p.seo?.urlSlug===id||p.seo?.slugHistory?.includes(id)):null;}
export function pageRecord(url,catalog){for(const kind of ["page","policy","category","collection","blog"]){const id=url.searchParams.get(kind);if(!id)continue;const entries=Object.entries(catalog.content?.[kind]||{});const match=entries.find(([key,r])=>key===id||r.seo?.urlSlug===id||r.seo?.slugHistory?.includes(id));if(match)return {kind,recordId:match[0],record:match[1]};}return {};}
export function seoRedirect(url,catalog){const u=new URL(url);const key=u.pathname+u.search;const rule=catalog.brand?.seo?.redirects?.find(r=>r.from===key);if(rule){const target=new URL(rule.to,u.origin);if(target.origin===u.origin&&target.href!==u.href){if(u.searchParams.has("store"))target.searchParams.set("store",u.searchParams.get("store"));return target.href;}}const id=u.searchParams.get("product");const p=resolveProduct(catalog,id);if(p){const target=p.seo?.urlSlug||String(p.id);if(target!==id){u.searchParams.set("product",target);return u.href;}return null;}const {kind,recordId,record}=pageRecord(u,catalog);if(record){const target=(kind==="blog"?recordId:record.seo?.urlSlug||recordId);if(u.searchParams.get(kind)!==target){u.searchParams.set(kind,target);return u.href;}}return null;}
export function catalogSitemap(origin,slug,d,custom=false){if(d.brand.seo?.noindex)return [];const excluded=new Set(d.brand.seo?.sitemapExcluded||[]);const urls=excluded.has("store")?[]:[d.brand.seo?.canonical||pageUrl(origin,slug,null,custom)];for(const p of d.products)if(!p.seo?.noindex&&!excluded.has("product:"+p.id))urls.push(p.seo?.canonical||pageUrl(origin,slug,p.seo?.urlSlug||p.id,custom));for(const [kind,records] of Object.entries(d.content||{}))for(const [id,record] of Object.entries(records))if(!record.seo?.noindex&&!excluded.has(kind+":"+id))urls.push(record.seo?.canonical||contentPageUrl(origin,slug,kind,kind==="blog"?id:record.seo?.urlSlug||id,custom));return [...new Set(urls)].filter(x=>{try{return new URL(x).origin===origin}catch{return false}}).slice(0,50000);}

export function robotsText(origin,seo={}){return "User-agent: *\nDisallow: /api/\nDisallow: /admin\nDisallow: /executive\n"+(seo.robotsRules?seo.robotsRules+"\n":"")+"Sitemap: "+origin+"/sitemap.xml\n";}
