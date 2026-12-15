import {parseCsv} from "./inventoryCsv.js";

const cell=value=>{
  const raw=String(value??"");
  const safe=/^\s*[=+@-]/.test(raw)?"'"+raw:raw;
  return '"'+safe.replaceAll('"','""')+'"';
};
export function downloadCsv(name,rows){
  const blob=new Blob([rows.map(row=>row.map(cell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});
  const link=document.createElement("a");
  link.download=name;link.href=URL.createObjectURL(blob);link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
const columns=locations=>["productId","variantId","version","product","variant","total",...locations.map(l=>l.id)];
export function inventoryRows(rows,locations){
  return [columns(locations),...rows.map(({p,r})=>[p.id,r.variantId?"variant:"+r.variantId:"",p.version,p.name,r.label,r.stock,...locations.map(l=>r.allocations[l.id]??0)])];
}
export function allocations(csv,locations){
  const [header,...rows]=parseCsv(csv.replace(/^\uFEFF/,""));
  if(JSON.stringify(header)!==JSON.stringify(columns(locations)))throw Error("Use a current warehouse export and retain all columns.");
  if(!rows.length||rows.length>500)throw Error("Select 1–500 rows.");
  return rows.map((r,i)=>{
    const numeric=[r[0],r[2],...r.slice(5)];
    if(r.length!==header.length||numeric.some(x=>!/^\d+$/.test(x)||!Number.isSafeInteger(Number(x)))||r[1]&&!r[1].startsWith("variant:"))throw Error("Invalid CSV row "+(i+2));
    if(r.slice(6).reduce((v,n)=>v+Number(n),0)!==Number(r[5]))throw Error("Stock total mismatch on row "+(i+2));
    return {productId:Number(r[0]),variantId:r[1]?r[1].slice(8):null,version:Number(r[2]),allocations:Object.fromEntries(locations.map((l,j)=>[l.id,Number(r[j+6])]))};
  });
}
