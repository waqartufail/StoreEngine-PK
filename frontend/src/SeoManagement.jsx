import ConnectionStatus from "./ConnectionStatus";
import {TagManager,KeywordTracking} from "./SeoP2Tools";
import SeoBlog from "./SeoBlog";
import SeoP1Tools from "./SeoP1Tools";
import {ContentSeo,TechnicalSeo} from "./SeoContentTools";
import SeoAudit from "./SeoAudit";

import React,{useState} from "react";
import SeoFields from "./SeoFields";
import {api,Message,useAction} from "./ui";
import SearchAnalytics from "./SearchAnalytics";
function Editor({mode,settings,product,products=[],refresh,reloadProducts}){
 const record=mode==="storeSeo"?settings.brand:product;
 const [seo,setSeo]=useState(record.seo||{});
 const a=useAction();
 return <section className="panel form"><h2>{mode==="storeSeo"?"Store search appearance":product.name}</h2><form className="form" onSubmit={e=>{e.preventDefault();a.run(async()=>{if(mode==="storeSeo"){await api("/admin/seo/store","PUT",{seo,version:settings.version});await refresh();}else{await api("/admin/seo/"+record.id,"PUT",{seo,version:record.version});await reloadProducts();}a.setMessage("SEO settings saved.");});}}><SeoFields value={seo} onChange={setSeo} fallback={record.browserTitle||record.name} context={{mode,record,products,storeName:settings.brand.name}}/>{mode==="storeSeo"&&<fieldset className="form"><legend>Google Search Console</legend><ConnectionStatus loaded configured={!!record.seo?.googleVerification}/><label>HTML tag verification token<input value={seo.googleVerification||""} maxLength={128} pattern="[A-Za-z0-9_-]*" onChange={e=>setSeo({...seo,googleVerification:e.target.value})}/></label><small>Use your connected custom domain as a URL-prefix property. Paste only the content token from Google’s HTML tag, save, then verify in Google. Shared platform domains are not eligible for merchant HTML-tag verification.</small><a href="https://search.google.com/search-console" target="_blank" rel="noopener noreferrer">Open Google Search Console</a><small>Submit /sitemap.xml in your verified custom domain property. Verification and indexing are managed by Google.</small></fieldset>}<Message text={a.message}/><button className="cta" disabled={a.busy}>Save SEO</button></form></section>;
}
export default function SeoManagement({mode,settings,products,refresh,reloadProducts,storeUrl}){
 const [id,setId]=useState("");
 const product=products.find(p=>String(p.id)===id)||products[0];
 if(mode==="tagManager")return <TagManager {...{settings,refresh,storeUrl}}/>;
 if(mode==="keywordTracking")return <KeywordTracking/>;
 if(mode==="categorySeo"||mode==="collectionSeo")return <ContentSeo kind={mode==="categorySeo"?"category":"collection"} {...{settings,products,refresh,storeUrl}}/>;
 if(["redirectSeo","robotsSeo","analyticsSeo","bulkSeo","searchConsole","performanceSeo","healthSeo"].includes(mode))return <SeoP1Tools {...{mode,settings,products,refresh,reloadProducts,storeUrl}}/>;
 if(mode==="blogSeo")return <SeoBlog {...{settings,refresh,storeUrl}}/>;
 if(mode==="technicalSeo")return <TechnicalSeo {...{settings,products,refresh,storeUrl}}/>;
 if(mode==="storeSeo")return <><Editor mode={mode} settings={settings} products={products} refresh={refresh}/><SeoAudit settings={settings} products={products} refresh={refresh} reloadProducts={reloadProducts}/><SearchAnalytics settings={settings}/></>;
 return <><section className="panel form"><label>Choose product<select value={product?.id||""} onChange={e=>setId(e.target.value)}>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>{!product&&<p>No products available.</p>}</section>{product&&<Editor key={product.id} mode={mode} settings={settings} product={product} reloadProducts={reloadProducts}/>}</>;
}
