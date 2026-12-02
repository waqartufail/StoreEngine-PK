import React,{useEffect,useState} from "react";
import {api,Field,Message,money,useAction} from "./ui";
import {link} from "./navigation";
export default function Customers(){
 const [rows,setRows]=useState(null),[search,setSearch]=useState(""),[city,setCity]=useState(""),[selected,setSelected]=useState(null);
 const a=useAction();
 const load=async()=>setRows(await api("/admin/customers"));
 useEffect(()=>{a.run(load);},[]);
 const list=rows||[];
 const matches=list.filter(c=>[c.name,c.phone,c.city].some(v=>String(v).toLowerCase().includes(search.trim().toLowerCase()))&&(!city||c.city===city));
 const customer=list.find(c=>c.id===selected);
 return <section className="panel form customerCrm"><h2>Customers</h2><Message text={a.message}/>
 <small>Guest contacts grouped by phone number. These are not verified customer accounts. Order value excludes cancellations; it is not confirmed revenue.</small>
 <div className="metricGrid">{[["Customer contacts",list.length],["Repeat contacts",list.filter(c=>c.orderCount>1).length],["Non-cancelled order value",money(list.reduce((n,c)=>n+c.nonCancelledOrderValue,0))]].map(([label,value])=><div className="panel" key={label}><small>{label}</small><h3>{value}</h3></div>)}</div>
 {customer?<><button type="button" className="secondary" onClick={()=>setSelected(null)}>← All customers</button><h3>{customer.name}</h3><p>{customer.phone} · {customer.city}</p><p>{customer.orderCount} orders · {customer.cancelledCount} cancelled · {money(customer.nonCancelledOrderValue)} non-cancelled value</p><h3>Order history</h3><div className="warehouseTableScroll"><table className="warehouseStockTable"><thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th></tr></thead><tbody>{customer.orders.map(o=><tr key={o.id}><th scope="row"><a href={link("/admin/orders/"+o.id)}>#{o.id}</a></th><td>{new Date(o.createdAt).toLocaleString()}</td><td>{o.status}</td><td>{money(o.total)}</td></tr>)}</tbody></table></div></>:<>
 <div className="customerCrmFilters"><Field label="Search customers" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Name, phone or city"/><label>City<select value={city} onChange={e=>setCity(e.target.value)}><option value="">All cities</option>{[...new Set(list.map(c=>c.city).filter(Boolean))].sort().map(c=><option key={c}>{c}</option>)}</select></label><button type="button" className="secondary" onClick={()=>{setSearch("");setCity("");}}>Clear filters</button></div>
 <div className="warehouseTableScroll"><table className="warehouseStockTable"><thead><tr><th>Customer</th><th>Phone</th><th>City</th><th>Orders</th><th>Order value</th><th>Last order</th></tr></thead><tbody>{matches.map(c=><tr key={c.id}><th scope="row"><button type="button" className="customerNameLink" onClick={()=>setSelected(c.id)}>{c.name||"Guest"}</button></th><td>{c.phone}</td><td>{c.city}</td><td>{c.orderCount}</td><td>{money(c.nonCancelledOrderValue)}</td><td>{new Date(c.lastOrderAt).toLocaleString()}</td></tr>)}{rows&&!matches.length&&<tr><td colSpan={6}>No matching customers.</td></tr>}</tbody></table></div></>}
 <button type="button" className="secondary" disabled={a.busy} onClick={()=>a.run(load)}>Refresh customers</button></section>;
}
