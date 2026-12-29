import {downloadCsv,inventoryRows,allocations} from "./merchantCsv.js";
import React,{useEffect,useState} from "react";
import {api,Field,Message,useAction} from "./ui";
export default function Warehouses(){
 const a=useAction(),[data,setData]=useState(null),[name,setName]=useState(""),[product,setProduct]=useState(""),[variant,setVariant]=useState(""),[from,setFrom]=useState("main"),[to,setTo]=useState(""),[qty,setQty]=useState("1");
 const [filters,setFilters]=useState({});
 const changeFilter=(key,value)=>setFilters(old=>({...old,[key]:value}));
 const allRows=(data?.products||[]).flatMap(p=>p.rows.map(r=>({p,r})));
 const matchesStock=(stock,filter)=>!filter|| (filter==="positive"?stock>0:filter==="zero"?stock===0:stock===Number(filter));
 const filteredRows=allRows.filter(({p,r})=>p.name.toLowerCase().includes((filters.product||"").trim().toLowerCase())&&(r.variantId?r.label:"No variant").toLowerCase().includes((filters.variant||"").trim().toLowerCase())&&(data?.locations||[]).every(l=>matchesStock(r.allocations[l.id]||0,filters["location:"+l.id]))&&matchesStock(r.stock,filters.total));
 const activeFilters=Object.values(filters).some(Boolean);
 const stockFilter=(key,label)=><select aria-label={"Filter "+label} value={filters[key]||""} onChange={e=>changeFilter(key,e.target.value)}><option value="">All stock</option><option value="positive">In stock</option><option value="zero">Out of stock</option>{[...new Set(allRows.map(({r})=>key==="total"?r.stock:r.allocations[key.slice(9)]||0))].filter(n=>n>0).sort((a,b)=>a-b).map(n=><option key={n} value={String(n)}>{n.toLocaleString()} units</option>)}</select>;
 const load=async()=>setData(await api("/admin/warehouses"));
 useEffect(()=>{a.run(load);},[]);
 const p=data?.products.find(x=>String(x.id)===product),row=p?.rows.find(x=>(x.variantId||"")===variant);
 return <section className="panel form"><h2>Warehouse inventory</h2><Message text={a.message}/><form className="actions" onSubmit={e=>{e.preventDefault();a.run(async()=>{await api("/admin/warehouses","PUT",{action:"create",name});await load();setName("");a.setMessage("Warehouse added.");});}}><Field label="Warehouse name" value={name} onChange={e=>setName(e.target.value)} required maxLength={80}/><button className="cta" disabled={a.busy}>Add warehouse</button></form>
 {data&&<><div className="metricGrid">{data.locations.map(l=><div className="panel" key={l.id}><h3>{l.name}</h3><strong>{data.products.reduce((sum,p)=>sum+p.rows.reduce((n,r)=>n+(r.allocations[l.id]||0),0),0)} units</strong></div>)}</div><details><summary>Warehouse CSV and inventory history</summary>
 <p>Export filtered stock and edit the location quantities only. Keep each row total unchanged. Import up to 500 rows at once.</p>
 <ul>{data.locations.map(l=><li key={l.id}>{l.name} · <code style={{overflowWrap:"anywhere"}}>{l.id}</code></li>)}</ul>
 <button type="button" className="secondary" disabled={!filteredRows.length||a.busy} onClick={()=>downloadCsv("warehouse-stock.csv",inventoryRows(filteredRows,data.locations))}>Export warehouse CSV</button>
 <label>Import warehouse CSV<input type="file" accept=".csv,text/csv" disabled={a.busy} onChange={e=>{
   const file=e.target.files?.[0];e.target.value="";
   if(file)a.run(async()=>{
    if(file.size>1024*1024)throw Error("Choose a CSV under 1 MB.");
    const rows=allocations(await file.text(),data.locations);
    if(!window.confirm("Apply "+rows.length+" warehouse allocation rows?"))return;
    const result=await api("/admin/warehouses","PUT",{action:"allocate",rows});
    await load();a.setMessage("Products updated · "+result.updated);
   });
 }}/></label>
 <h3>Recent inventory history</h3>
 {data.products.filter(p=>p.history?.length).map(p=><details key={p.id}><summary>{p.name}</summary>
 {p.history.slice().reverse().map((h,i)=><p key={i} style={{overflowWrap:"anywhere"}}>{new Date(h.at).toLocaleString()} · {h.reason} · {h.reference} · {h.before} → {h.after}
 {h.to&&typeof h.to==="object"&&data.locations.map(l=><span key={l.id}> · {l.name} {h.from?.[l.id]??0} → {h.to[l.id]??0}</span>)}</p>)}</details>)}
 </details><h3>Transfer stock</h3><form className="form" onSubmit={e=>{e.preventDefault();a.run(async()=>{await api("/admin/warehouses","PUT",{action:"transfer",productId:p.id,variantId:row.variantId,version:p.version,from,to,quantity:Number(qty)});await load();a.setMessage("Stock transferred.");});}}>
 <div className="warehouseTransferPair"><label>Product<select required value={product} onChange={e=>{setProduct(e.target.value);setVariant("");}}><option value="">Choose product</option>{data.products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><Field label="Transfer quantity" type="number" min="1" max={row?.allocations[from]||0} required value={qty} onChange={e=>setQty(e.target.value)}/></div>
 {p?.rows.some(r=>r.variantId)&&<label>Variant<select required value={variant} onChange={e=>setVariant(e.target.value)}><option value="">Choose variant</option>{p.rows.map(r=><option key={r.variantId} value={r.variantId}>{r.label}</option>)}</select></label>}
 <div className="warehouseTransferPair"><label>From<select value={from} onChange={e=>{setFrom(e.target.value);if(e.target.value===to)setTo("");}}>{data.locations.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label><label>To<select required value={to} onChange={e=>setTo(e.target.value)}><option value="">Choose destination</option>{data.locations.filter(l=>l.id!==from).map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label></div>
 <small>Source available: {row?.allocations[from]||0}</small><button className="cta" disabled={a.busy||!row||!to||from===to||Number(qty)<1||Number(qty)>(row.allocations[from]||0)}>Transfer stock</button></form>
 <div className="warehouseStockHeading"><h3>Location-wise stock</h3><span>{filteredRows.length} of {allRows.length} stock rows · {data.locations.length} locations</span>{activeFilters&&<button type="button" className="secondary" onClick={()=>setFilters({})}>Clear filters</button>}</div>
 <div className="warehouseTableScroll" tabIndex={0} aria-label="Location-wise stock table">
 <table className="warehouseStockTable">
 <thead><tr><th scope="col">Product<input type="search" aria-label="Filter product" placeholder="Filter product" value={filters.product||""} onChange={e=>changeFilter("product",e.target.value)}/></th><th scope="col">Variant<input type="search" aria-label="Filter variant" placeholder="Filter variant" value={filters.variant||""} onChange={e=>changeFilter("variant",e.target.value)}/></th>{data.locations.map(l=><th scope="col" key={l.id}>{l.name}{stockFilter("location:"+l.id,l.name)}</th>)}<th scope="col">Total stock{stockFilter("total","total stock")}</th></tr></thead>
 <tbody>{filteredRows.map(({p,r})=><tr key={p.id+":"+r.variantId}><th scope="row">{p.name}</th><td>{r.variantId?r.label:"—"}</td>{data.locations.map(l=><td key={l.id} className={(r.allocations[l.id]||0)===0?"warehouseZero":""}>{(r.allocations[l.id]||0).toLocaleString()}</td>)}<td className="warehouseTotal">{r.stock.toLocaleString()}</td></tr>)}{!filteredRows.length&&<tr><td colSpan={data.locations.length+3} className="warehouseEmpty">{activeFilters?"No stock rows match these filters.":"No products to display."}</td></tr>}</tbody>
 <tfoot><tr><th scope="row" colSpan={2}>{activeFilters?"Filtered total":"Grand total"}</th>{data.locations.map(l=><td key={l.id}>{filteredRows.reduce((sum,{r})=>sum+(r.allocations[l.id]||0),0).toLocaleString()}</td>)}<td>{filteredRows.reduce((sum,{r})=>sum+r.stock,0).toLocaleString()}</td></tr></tfoot>
 </table></div><small>Checkout consumes Main warehouse first, then other locations. Bundle availability derives from its components.</small><button className="secondary" onClick={()=>a.run(load)}>Refresh stock</button></>}
 </section>;
}
