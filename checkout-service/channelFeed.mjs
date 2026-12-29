// Export a conservative public catalog subset. No credentials, cost prices or private stock locations.
const clean=(v,max)=>String(v??"").replace(/<[^>]*>/g," ").replace(/[\t\r\n]+/g," ").trim().slice(0,max);
function secureUrl(value,base){try{const u=new URL(value,base);return u.protocol==="https:"&&!u.username&&!u.password?u.href:"";}catch{return "";}}
export function buildChannelFeed(products,storeUrl,now=Date.now()){
 const base=secureUrl(storeUrl);if(!base)throw Error("A public HTTPS store link is required.");
 const rows=[],skipped=[];
 for(const p of products){
  if(p.published===false||p.publishAt&&Date.parse(p.publishAt)>now)continue;
  const id=String(p.id),image=typeof p.imageUrl==="string"&&p.imageUrl?secureUrl(p.imageUrl,base):"";
  if(!image||!p.description||!Number.isFinite(p.salePrice)||p.salePrice<=0||p.variants?.length||p.productType==="digital"||p.productType==="bundle"){skipped.push({id,reason:"Missing image/description/price or unsupported variant/product type"});continue;}
  const link=new URL(base);link.searchParams.set("product",p.seo?.urlSlug||id);
  const values={id,title:clean(p.name,150),description:clean(p.description,5000),link:link.href,image_link:image,availability:p.stock>0?"in_stock":"out_of_stock",price:p.salePrice.toFixed(2)+" PKR"};
  if(!values.title||!values.description){skipped.push({id,reason:"Missing title or description"});continue;}
  rows.push(values);
 }
 const fields=["id","title","description","link","image_link","availability","price"];
 const tsv=[fields.join("\t"),...rows.map(row=>fields.map(k=>row[k]).join("\t"))].join("\n");
 return {tsv,rows,skipped};
}
