import React,{useState} from "react";
import SeoFields from "./SeoFields";
import {api,Message,useAction} from "./ui";
function Editor({mode,settings,product,products=[],refresh,reloadProducts}){
 const record=mode==="storeSeo"?settings.brand:product;
 const [seo,setSeo]=useState(record.seo||{});
 const a=useAction();
 return <section className="panel form"><h2>{mode==="storeSeo"?"Store search appearance":product.name}</h2><form className="form" onSubmit={e=>{e.preventDefault();a.run(async()=>{if(mode==="storeSeo"){await api("/admin/seo/store","PUT",{seo,version:settings.version});await refresh();}else{await api("/admin/seo/"+record.id,"PUT",{seo,version:record.version});await reloadProducts();}a.setMessage("SEO settings saved.");});}}><SeoFields value={seo} onChange={setSeo} fallback={record.browserTitle||record.name} context={{mode,record,products,storeName:settings.brand.name}}/><Message text={a.message}/><button className="cta" disabled={a.busy}>Save SEO</button></form></section>;
}
export default function SeoManagement({mode,settings,products,refresh,reloadProducts}){
 const [id,setId]=useState("");
 const product=products.find(p=>String(p.id)===id)||products[0];
 if(mode==="storeSeo")return <Editor mode={mode} settings={settings} products={products} refresh={refresh}/>;
 return <><section className="panel form"><label>Choose product<select value={product?.id||""} onChange={e=>setId(e.target.value)}>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>{!product&&<p>No products available.</p>}</section>{product&&<Editor key={product.id} mode={mode} settings={settings} product={product} reloadProducts={reloadProducts}/>}</>;
}
