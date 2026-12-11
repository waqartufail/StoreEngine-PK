import React,{useState} from "react";
import {api,Field,useAction} from "./ui";
import {exportCsv,prepareProductCsv,productCsvTemplate} from "./inventoryCsv";

function downloadCsv(name,text){
 const href=URL.createObjectURL(new Blob([text],{type:"text/csv;charset=utf-8"}));
 const link=document.createElement("a");
 link.href=href;link.download=name;link.click();
 setTimeout(()=>URL.revokeObjectURL(href),1000);
}

export default function CanvasProductImport({onImported,disabled=false,exportProducts}){
 const action=useAction(),[fileName,setFileName]=useState(""),[parsed,setParsed]=useState(null);
 const locked=disabled||action.busy,rows=parsed?.rows||[];
 function chooseFile(event){
   const file=event.currentTarget.files?.[0];
   event.currentTarget.value="";
   if(!file)return;
   setParsed(null);setFileName(file.name);
   void action.run(async()=>{
     if(file.size>1_000_000)throw Error("CSV maximum 1 MB.");
     setParsed(prepareProductCsv(await file.text()));
   });
 }
 function clear(){
   setParsed(null);setFileName("");action.setMessage("");
 }
 function importProducts(){
   if(locked||!rows.length)return;
   void action.run(async()=>{
     const imported=await api("/admin/products/bulk","POST",{mode:"create",rows});
     const count=Array.isArray(imported)?imported.length:rows.length;
     clear();
     const report=count===1?"1 product imported.":count+" products imported.";
     try{await onImported?.(imported);action.setMessage(report);}
     catch{action.setMessage(report+" Refresh to see your updated catalog.");}
   });
 }
 return <fieldset className="bzCanvasAppearanceControls bzProductCsv" aria-label="Bulk product import">
   <legend>Bulk product import</legend>
   <p>Choose a CSV, review its products, then select <strong>Upload CSV</strong>. Imports create 1–100 new products in this store immediately. Set <code>published</code> to <code>false</code> to keep them off the storefront.</p>
   <div className="inventoryCsvRow">
     {exportProducts&&<button type="button" className="secondary" disabled={locked} onClick={()=>downloadCsv("buildzy-products.csv",exportCsv(exportProducts))}>Export CSV</button>}
     <button type="button" className="secondary" disabled={locked} onClick={()=>downloadCsv("buildzy-template.csv",productCsvTemplate())}>Download CSV template</button>
     <Field label="Choose product CSV" type="file" accept=".csv,text/csv" disabled={locked} onChange={chooseFile}/>
   </div>
   <small>Use comma-separated names in one <code>variants</code> cell, or keep the variant JSON from a Buildzy export. You can add comma-separated product tags in the optional <code>tags</code> cell. CSV does not include images or promotions.{exportProducts?" Exports include private cost prices.":""}</small>
   {fileName&&<p>Selected: <strong>{fileName}</strong></p>}
   {action.message&&<p role={action.message.includes(" imported.")?"status":"alert"}>{action.message}</p>}
   {rows.length>0&&<p role="status">{rows.length} {rows.length===1?"product":"products"} ready: {rows.slice(0,5).map(row=>row.name).join(", ")}{rows.length>5?"…":""}</p>}
   {parsed?.allocations.length>0&&<details>
     <summary>Review stock split for {parsed.allocations.length} {parsed.allocations.length===1?"product":"products"}</summary>
     <p>Total stock is split as evenly as possible in the listed order. Use exported variant JSON if you need exact stock per variant.</p>
     <ul>{parsed.allocations.map(row=><li key={row.row}><strong>{row.name}:</strong> {row.variants.map(v=>v.label+" ("+v.stock+")").join(", ")}</li>)}</ul>
   </details>}
   <div className="actions">
     <button className="cta" type="button" disabled={locked||!rows.length} onClick={importProducts}>Upload CSV</button>
     {fileName&&<button className="secondary" type="button" disabled={locked} onClick={clear}>Clear selected CSV</button>}
   </div>
 </fieldset>;
}
