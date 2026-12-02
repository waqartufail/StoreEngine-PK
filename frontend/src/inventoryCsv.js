export const columns=["name","description","category","price","stock","sku","costPrice","lowStockThreshold","weightKg","shippingCharge","netQuantity","netUnit","variants","variantOptionName","variantPlaceholder","barcode","published"];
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
export function importRows(input){
  const [header,...rows]=parseCsv(input.replace(/^\uFEFF/,""));
  if(!header||new Set(header).size!==header.length||header.some(k=>!columns.includes(k))||!["name","category","price","stock","weightKg","shippingCharge"].every(k=>header.includes(k)))throw Error("Use the Buildzy CSV template and required columns.");
  if(!rows.length||rows.length>100)throw Error("Import 1–100 products per file.");
  return rows.map((row,i)=>{
    if(row.length!==header.length)throw Error("CSV row "+(i+2)+" has the wrong number of columns.");
    const p={};header.forEach((k,j)=>{let v=row[j];if(numeric.has(k)){if(v.trim()===""){if(k==="netQuantity")p[k]=null;return;}if(!Number.isFinite(Number(v)))throw Error("Invalid number on row "+(i+2));p[k]=Number(v);}else if(k==="variants"){p[k]=v?JSON.parse(v):[];}else if(k==="published"){if(v&&!["true","false"].includes(v))throw Error("Invalid published value.");if(v)p[k]=v==="true";}else p[k]=v.replace(/^'(?=[=+@-])/,"");});
    return p;
  });
}
export function exportCsv(products){
  const cell=v=>{let s=typeof v==="object"&&v!==null?JSON.stringify(v):String(v??"");if(typeof v==="string"&&/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
  return [columns.join(","),...products.map(p=>columns.map(k=>cell(p[k]??(k==="variants"?[]:k==="published"?true:""))).join(","))].join("\r\n");
}
