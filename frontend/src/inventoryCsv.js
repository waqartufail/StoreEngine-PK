import {parseProductTags} from "../../checkout-service/productTags.mjs";
export const columns=["name","description","category","price","stock","sku","costPrice","lowStockThreshold","weightKg","shippingCharge","netQuantity","netUnit","variants","variantOptionName","variantPlaceholder","barcode","published","tags"];
const numeric=new Set(["price","stock","costPrice","lowStockThreshold","weightKg","shippingCharge","netQuantity"]);
export function parseCsv(input){
  const rows=[];let row=[],field="",quoted=false,closed=false;
  const finish=()=>{row.push(field);field="";closed=false;};
  for(let i=0;i<input.length;i++){
    const c=input[i];
    if(quoted){if(c==='"'){if(input[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}
    if(c==='"'&&!field&&!closed){quoted=true;continue;}
    if(c===","){finish();continue;}
    if(c==="\n"||c==="\r"){if(c==="\r"&&input[i+1]==="\n")i++;finish();if(row.some(Boolean))rows.push(row);row=[];continue;}
    if(closed||c==='"')throw Error("Invalid CSV quoting.");
    field+=c;
  }
  if(quoted)throw Error("Unclosed CSV quote.");
  finish();if(row.some(Boolean))rows.push(row);
  return rows;
}
// A simple list supplies names, not inventory per option. Keep the row's total
// and allocate the remainder one unit at a time in the order shown in the CSV.
function parseVariants(raw,product,rowNumber){
  const value=raw?.trim();
  if(!value)return {variants:[],allocated:false};
  const bad=(reason)=>Error("CSV row "+rowNumber+", variants: "+reason);
  if(/^[\[{"]/.test(value)){
    let parsed;
    try{parsed=JSON.parse(value);}catch{throw bad("invalid JSON. Use the exported variant format or a comma-separated list like Ruby Red, Nude Pink, Coral.");}
    if(!Array.isArray(parsed)||parsed.length>100)throw bad("use an array of up to 100 variants.");
    const ids=new Set(),labels=new Set(),skus=new Set();
    for(const variant of parsed){
      const label=typeof variant?.label==="string"?variant.label.trim():"",key=label.toLowerCase();
      const sku=typeof variant?.sku==="string"?variant.sku.trim().toUpperCase():"";
      if(typeof variant?.id!=="string"||!/^[a-zA-Z0-9_-]{1,80}$/.test(variant.id)||ids.has(variant.id)||!label||label.length>120||labels.has(key)||!sku||sku.length>80||skus.has(sku)||sku===product.sku?.trim().toUpperCase()||!Number.isSafeInteger(variant.stock)||variant.stock<0||variant.stock>10000000)
        throw bad("each variant needs a unique ID, label and SKU, plus valid whole-number stock.");
      ids.add(variant.id);labels.add(key);skus.add(sku);
    }
    return {variants:parsed,allocated:false};
  }
  const labels=value.split(",").map(x=>x.trim());
  if(labels.length>100||labels.some(label=>!label||label.length>120)||new Set(labels.map(x=>x.toLowerCase())).size!==labels.length)
    throw bad("enter up to 100 unique, non-empty names separated by commas.");
  const stock=product.stock;
  if(!Number.isSafeInteger(stock)||stock<0||stock>10000000)throw bad("stock must be a whole number between 0 and 10,000,000.");
  const base=Math.floor(stock/labels.length),remainder=stock%labels.length;
  const skuPrefix=product.sku?.trim().toUpperCase()||"CSV-"+globalThis.crypto.randomUUID().slice(0,13).toUpperCase();
  return {variants:labels.map((label,index)=>({
    id:"variant-"+(index+1),label,sku:skuPrefix.slice(0,75)+"-V"+(index+1),stock:base+(index<remainder?1:0),
  })),allocated:true};
}
export function prepareProductCsv(input){
  const [header,...records]=parseCsv(input.replace(/^\uFEFF/,""));
  if(!header||new Set(header).size!==header.length||header.some(k=>!columns.includes(k))||!["name","category","price","stock","weightKg","shippingCharge"].every(k=>header.includes(k)))throw Error("Use the Buildzy CSV template and required columns.");
  if(!records.length||records.length>100)throw Error("Import 1–100 products per file.");
  const allocations=[];
  const rows=records.map((row,i)=>{
    const number=i+2;
    if(row.length!==header.length)throw Error("CSV row "+number+" has the wrong number of columns. Keep comma-separated variant names together in one cell.");
    const p={};
    let variantCell;
    header.forEach((k,j)=>{
      const v=row[j];
      if(numeric.has(k)){
        if(v.trim()===""){if(k==="netQuantity")p[k]=null;return;}
        if(!Number.isFinite(Number(v)))throw Error("CSV row "+number+": invalid number in "+k+".");
        p[k]=Number(v);
      }else if(k==="variants"){variantCell=v;}
      else if(k==="tags"){
        try{p.tags=parseProductTags(v.replace(/^'(?=[=+@-])/,""));}
        catch(error){throw Error("CSV row "+number+": "+error.message);}
      }
      else if(k==="published"){
        const status=v.trim().toLowerCase();
        if(status&&!["true","false"].includes(status))throw Error("CSV row "+number+": published must be true or false.");
        if(status)p[k]=status==="true";
      }else p[k]=v.replace(/^'(?=[=+@-])/,"");
    });
    if(variantCell!==undefined){
      const {variants,allocated}=parseVariants(variantCell,p,number);p.variants=variants;
      if(allocated)allocations.push({name:p.name,row:number,variants});
    }
    return p;
  });
  return {rows,allocations};
}
export function importRows(input){return prepareProductCsv(input).rows;}
export function exportCsv(products){
  const cell=v=>{let s=typeof v==="object"&&v!==null?JSON.stringify(v):String(v??"");if(typeof v==="string"&&/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
  return [columns.join(","),...products.map(p=>columns.map(k=>cell(k==="tags"?(p.tags||[]).join(", "):p[k]??(k==="variants"?[]:k==="published"?true:""))).join(","))].join("\r\n");
}

export function productCsvTemplate(){
 const example={name:"Example lipstick",category:"Cosmetics",price:100,stock:7,sku:"EXAMPLE-LIP",weightKg:0.05,shippingCharge:0,
   variants:"Ruby Red, Nude Pink, Coral",variantOptionName:"Shade",variantPlaceholder:"Choose a shade",published:false,tags:["Most Selling","New Arrivals"]};
 return exportCsv([example]);
}
