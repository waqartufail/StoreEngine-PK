import React,{useState} from "react";
import {api,Field,Message,useAction} from "./ui";
import {exportCsv,importRows} from "./inventoryCsv";

function downloadTemplate(){
 const example={name:"Example product",category:"General",price:100,stock:1,weightKg:0.5,shippingCharge:0,published:false};
 const href=URL.createObjectURL(new Blob([exportCsv([example])],{type:"text/csv;charset=utf-8"}));
 const link=document.createElement("a");
 link.href=href;link.download="buildzy-product-template.csv";link.click();
 setTimeout(()=>URL.revokeObjectURL(href),1000);
}

export default function CanvasProductImport({onImported,disabled=false}){
 const action=useAction(),[rows,setRows]=useState([]);
 const locked=disabled||action.busy;
 function chooseFile(event){
   const file=event.currentTarget.files?.[0];
   event.currentTarget.value="";
   if(!file)return;
   setRows([]);
   void action.run(async()=>{
     if(file.size>1_000_000)throw Error("CSV maximum 1 MB.");
     setRows(importRows(await file.text()));
   });
 }
 function importProducts(){
   if(locked||!rows.length)return;
   void action.run(async()=>{
     const imported=await api("/admin/products/bulk","POST",{mode:"create",rows});
     const count=Array.isArray(imported)?imported.length:rows.length;
     setRows([]);
     const report=count===1?"1 product imported.":count+" products imported.";
     try{await onImported?.(imported);action.setMessage(report);}
     catch{action.setMessage(report+" Reopen Canvas to refresh the product preview.");}
   });
 }
 return <fieldset className="bzCanvasAppearanceControls">
   <legend>Bulk product import</legend>
   <p>Import 1–100 new products into this store. This changes your catalog directly and doesn’t wait for Publish Design. Set <code>published</code> to <code>false</code> to keep products off the storefront.</p>
   <button type="button" className="secondary" disabled={locked} onClick={downloadTemplate}>Download CSV template</button>
   <Field label="Upload product CSV" type="file" accept=".csv,text/csv" disabled={locked} onChange={chooseFile}/>
   <Message text={action.message}/>
   {rows.length>0&&<>
     <p role="status">{rows.length} {rows.length===1?"product":"products"} ready: {rows.slice(0,5).map(row=>row.name).join(", ")}{rows.length>5?"…":""}</p>
     <button className="cta" type="button" disabled={locked} onClick={importProducts}>Confirm import</button>
     <button className="secondary" type="button" disabled={locked} onClick={()=>setRows([])}>Clear selected CSV</button>
   </>}
 </fieldset>;
}
