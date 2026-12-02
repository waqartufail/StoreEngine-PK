import React,{useState} from "react";
import {api,Field,Message,useAction} from "./ui";
import {exportCsv,importRows} from "./inventoryCsv";
const chars="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%*";
const enc=[0x034,0x121,0x061,0x160,0x031,0x130,0x070,0x025,0x124,0x064,0x109,0x049,0x148,0x019,0x118,0x058,0x00d,0x10c,0x04c,0x01c,0x103,0x043,0x142,0x013,0x112,0x052,0x007,0x106,0x046,0x016,0x181,0x0c1,0x1c0,0x091,0x190,0x0d0,0x085,0x184,0x0c4,0x0a8,0x0a2,0x08a,0x02a,0x094];
export function Barcode({value}){
  if(!/^[A-Z0-9-]{1,40}$/.test(value||""))return null;
  let x=10;const bars=[];
  for(const c of "*"+value+"*"){const n=enc[chars.indexOf(c)];for(let i=0;i<9;i++){const w=n&(1<<(8-i))?3:1;if(i%2===0)bars.push(<rect key={x} x={x} y={2} width={w} height={48}/>);x+=w;}x++;}
  return <svg role="img" aria-label={"Barcode "+value} viewBox={"0 0 "+(x+10)+" 64"} width={Math.min(600,(x+10)*2)} style={{maxWidth:"100%",background:"white",color:"black"}} fill="black">{bars}<text x={(x+10)/2} y="61" fontSize="9" textAnchor="middle">{value}</text></svg>;
}
function download(name,text){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:"text/csv;charset=utf-8"}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
export default function InventoryTools({products,reload,onEdit}){
  const a=useAction(),[selected,setSelected]=useState([]),[field,setField]=useState("price"),[value,setValue]=useState(""),[rows,setRows]=useState([]),[scan,setScan]=useState("");
  const chosen=products.filter(p=>selected.includes(p.id));
  async function bulk(mode,rows){await api("/admin/products/bulk","POST",{mode,rows});await reload();setSelected([]);setRows([]);a.setMessage(rows.length+" products saved.");}
  return <section className="panel form inventoryToolsLayout"><h3>Inventory tools</h3><Message text={a.message}/>
  <div className="inventoryCsvRow"><button className="secondary" type="button" disabled={a.busy} onClick={()=>download("buildzy-products.csv",exportCsv(products))}>Export CSV</button><button className="secondary" type="button" onClick={()=>download("buildzy-template.csv",exportCsv([{name:"Example",category:"General",price:100,stock:1,weightKg:0.5,shippingCharge:0}]))}>Download CSV template</button>
  <Field label="Import CSV" type="file" accept=".csv,text/csv" disabled={a.busy} onChange={e=>{const file=e.target.files[0];e.target.value="";setRows([]);if(file)a.run(async()=>{if(file.size>1000000)throw Error("CSV maximum 1 MB.");setRows(importRows(await file.text()));});}}/></div>
  <small>Import creates new products only (up to 100). CSV contains core product fields and variant JSON, not images or promotions. Export is private and includes cost price.</small>
  {rows.length>0&&<><p>{rows.length} products ready to import: {rows.slice(0,5).map(p=>p.name).join(", ")}</p><button className="cta" type="button" disabled={a.busy} onClick={()=>a.run(()=>bulk("create",rows))}>Confirm import</button></>}
  <h4>Bulk edit</h4><button className="secondary" type="button" onClick={()=>setSelected(chosen.length===products.length?[]:products.map(p=>p.id))}>Select / clear all</button>
  <div style={{maxHeight:200,overflow:"auto",display:"grid",gap:8}}>{products.map(p=><label key={p.id} style={{display:"flex",alignItems:"center",gap:10}}><input style={{width:18,height:18,flex:"none",margin:0}} type="checkbox" checked={selected.includes(p.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,p.id]:old.filter(id=>id!==p.id))}/>{p.name} ({p.sku||p.id})</label>)}</div>
  <div className="productTwoColumns"><label>Field<select value={field} onChange={e=>{setField(e.target.value);setValue("");}}>{[["price","Selling price"],["costPrice","Cost price"],["stock","Stock (non-variant only)"],["category","Category"],["lowStockThreshold","Low stock threshold"],["published","Publication status"]].map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></label>
  {field==="published"?<label>Status<select value={value} onChange={e=>setValue(e.target.value)}><option value="">Choose</option><option value="true">Published</option><option value="false">Hidden</option></select></label>:<Field label="New value" value={value} onChange={e=>setValue(e.target.value)} type={field==="category"?"text":"number"}/>}</div>
  <button className="cta" type="button" disabled={a.busy||!chosen.length||!value.trim()||chosen.length>100} onClick={()=>{if(confirm("Update "+chosen.length+" products?"))a.run(()=>bulk("update",chosen.map(p=>({id:p.id,version:p.version,changes:{[field]:field==="category"?value:field==="published"?value==="true":Number(value)}}))));}}>Apply to {chosen.length} selected products</button>
  <h4>Barcode lookup</h4><Field label="Scan barcode or type code" value={scan} onChange={e=>setScan(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();const p=products.find(p=>p.barcode===scan.trim().toUpperCase());if(p)onEdit(p);else a.setMessage("Barcode not found.");}}}/>
  <button className="secondary" type="button" onClick={()=>{const p=products.find(p=>p.barcode===scan.trim().toUpperCase());if(p)onEdit(p);else a.setMessage("Barcode not found.");}}>Find product</button><small>Supports keyboard-wedge USB/Bluetooth barcode scanners. Product-level labels only.</small>
  </section>;
}
export function printBarcode(value){
  const svg=document.getElementById("product-barcode")?.querySelector("svg");if(!svg)return;
  const w=window.open("","_blank","width=600,height=400");if(!w){alert("Allow pop-ups to print barcode.");return;}
  w.document.title="Buildzy barcode";const node=w.document.importNode(svg,true);w.document.body.append(node);w.focus();w.print();
}
