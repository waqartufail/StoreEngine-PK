import React,{useEffect,useState} from "react";
import {api,Field,Message,useAction} from "./ui";
export default function Warehouses(){
 const a=useAction(),[data,setData]=useState(null),[name,setName]=useState(""),[product,setProduct]=useState(""),[variant,setVariant]=useState(""),[from,setFrom]=useState("main"),[to,setTo]=useState(""),[qty,setQty]=useState("1");
 const load=async()=>setData(await api("/admin/warehouses"));
 useEffect(()=>{a.run(load);},[]);
 const p=data?.products.find(x=>String(x.id)===product),row=p?.rows.find(x=>(x.variantId||"")===variant);
 return <section className="panel form"><h2>Warehouse inventory</h2><Message text={a.message}/><form className="actions" onSubmit={e=>{e.preventDefault();a.run(async()=>{await api("/admin/warehouses","PUT",{action:"create",name});await load();setName("");a.setMessage("Warehouse added.");});}}><Field label="Warehouse name" value={name} onChange={e=>setName(e.target.value)} required maxLength={80}/><button className="cta" disabled={a.busy}>Add warehouse</button></form>
 {data&&<><div className="metricGrid">{data.locations.map(l=><div className="panel" key={l.id}><h3>{l.name}</h3><strong>{data.products.reduce((sum,p)=>sum+p.rows.reduce((n,r)=>n+(r.allocations[l.id]||0),0),0)} units</strong></div>)}</div><h3>Transfer stock</h3><form className="form" onSubmit={e=>{e.preventDefault();a.run(async()=>{await api("/admin/warehouses","PUT",{action:"transfer",productId:p.id,variantId:row.variantId,version:p.version,from,to,quantity:Number(qty)});await load();a.setMessage("Stock transferred.");});}}>
 <label>Product<select required value={product} onChange={e=>{setProduct(e.target.value);setVariant("");}}><option value="">Choose product</option>{data.products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 {p?.rows.some(r=>r.variantId)&&<label>Variant<select required value={variant} onChange={e=>setVariant(e.target.value)}><option value="">Choose variant</option>{p.rows.map(r=><option key={r.variantId} value={r.variantId}>{r.label}</option>)}</select></label>}
 <div className="pair"><label>From<select value={from} onChange={e=>setFrom(e.target.value)}>{data.locations.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label><label>To<select required value={to} onChange={e=>setTo(e.target.value)}><option value="">Choose destination</option>{data.locations.filter(l=>l.id!==from).map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label></div>
 <Field label="Transfer quantity" type="number" min="1" max={row?.allocations[from]||0} required value={qty} onChange={e=>setQty(e.target.value)}/><small>Source available: {row?.allocations[from]||0}</small><button className="cta" disabled={a.busy||!row||!to||from===to||Number(qty)<1||Number(qty)>(row.allocations[from]||0)}>Transfer stock</button></form>
 <div className="warehouseStockHeading"><h3>Location-wise stock</h3><span>{data.products.length} products · {data.locations.length} locations</span></div>
 <div className="warehouseTableScroll" tabIndex={0} aria-label="Location-wise stock table">
 <table className="warehouseStockTable">
 <thead><tr><th scope="col">Product</th><th scope="col">Variant</th>{data.locations.map(l=><th scope="col" key={l.id}>{l.name}</th>)}<th scope="col">Total stock</th></tr></thead>
 <tbody>{data.products.flatMap(p=>p.rows.map(r=><tr key={p.id+":"+r.variantId}><th scope="row">{p.name}</th><td>{r.variantId?r.label:"—"}</td>{data.locations.map(l=><td key={l.id} className={(r.allocations[l.id]||0)===0?"warehouseZero":""}>{(r.allocations[l.id]||0).toLocaleString()}</td>)}<td className="warehouseTotal">{r.stock.toLocaleString()}</td></tr>))}{!data.products.length&&<tr><td colSpan={data.locations.length+3} className="warehouseEmpty">No products to display.</td></tr>}</tbody>
 <tfoot><tr><th scope="row" colSpan={2}>Grand total</th>{data.locations.map(l=><td key={l.id}>{data.products.reduce((sum,p)=>sum+p.rows.reduce((n,r)=>n+(r.allocations[l.id]||0),0),0).toLocaleString()}</td>)}<td>{data.products.reduce((sum,p)=>sum+p.rows.reduce((n,r)=>n+r.stock,0),0).toLocaleString()}</td></tr></tfoot>
 </table></div><small>Checkout consumes Main warehouse first, then other locations. Bundle availability derives from its components.</small><button className="secondary" onClick={()=>a.run(load)}>Refresh stock</button></>}
 </section>;
}
