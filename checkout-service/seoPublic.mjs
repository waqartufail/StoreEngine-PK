export const escapeMarkup=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const plain=v=>String(v||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim().slice(0,320);
export function pageUrl(origin,slug,productId,custom=false){
 const u=new URL(custom?"/":"/index.html",origin);
 if(!custom)u.searchParams.set("store",slug);
 if(productId)u.searchParams.set("product",String(productId));
 return u.href;
}
export function seoHead({origin,slug,brand,product,productId,custom=false,privatePage=false,record,kind,recordId}){
 const seo=record?record.seo:product?product.seo:brand?.seo;
 const noindex=privatePage||!brand||!!(productId&&!product)||!!brand?.seo?.noindex||!!seo?.noindex;
 const title=seo?.title||(record?record.title+" | "+brand.name:product?product.name+" | "+brand.name:brand?.browserTitle||brand?.name||"Buildzy");
 const description=plain(seo?.description||record?.description||product?.description||"");
 const defaultCanonical=record?contentPageUrl(origin,slug,kind,recordId,custom):pageUrl(origin,slug,productId,custom);
 const canonical=seo?.canonical||defaultCanonical;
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
export function pageRecord(url,catalog){for(const kind of ["page","policy","category","collection"]){const id=url.searchParams.get(kind);if(id&&catalog.content?.[kind]?.[id])return {kind,recordId:id,record:catalog.content[kind][id]};}return {};}
export function catalogSitemap(origin,slug,d,custom=false){if(d.brand.seo?.noindex)return [];const urls=[pageUrl(origin,slug,null,custom),...d.products.filter(p=>!p.seo?.noindex).map(p=>pageUrl(origin,slug,p.id,custom))];for(const [kind,records] of Object.entries(d.content||{}))for(const [id,record] of Object.entries(records))if(!record.seo?.noindex)urls.push(contentPageUrl(origin,slug,kind,id,custom));return [...new Set(urls)].slice(0,50000);}
