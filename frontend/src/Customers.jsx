import {downloadCsv} from "./merchantCsv.js";
import {readAllPages} from "./pagedRead.js";
import React,{useEffect,useState,useRef} from "react";
import {api,Field,Message,money,useAction} from "./ui";
import {link} from "./navigation";
export default function Customers(){
 const [rows,setRows]=useState(null),[search,setSearch]=useState(""),[city,setCity]=useState(""),[selected,setSelected]=useState(null),[segment,setSegment]=useState("All"),[tag,setTag]=useState(""),[tagsInput,setTagsInput]=useState("");
 const [edit,setEdit]=useState(null);
 const a=useAction(),dialog=useRef(null);
 useEffect(()=>{if(selected!==null&&dialog.current&&!dialog.current.open)dialog.current.showModal();},[selected,rows]);
 const load=async()=>setRows(await readAllPages(api,"/admin/customers"));
 useEffect(()=>{a.run(load);},[]);
 const list=rows||[];
 const matches=list.filter(c=>[c.name,c.phone,c.city].some(v=>String(v).toLowerCase().includes(search.trim().toLowerCase()))&&(!city||c.city===city)&&(!tag||c.tags?.includes(tag))&&(segment==="All"||(segment==="New"&&c.orderCount-c.cancelledCount===1)||(segment==="Repeat"&&c.orderCount-c.cancelledCount>1)||(segment==="High value"&&c.nonCancelledOrderValue>=10000)||(segment==="Inactive 90+ days"&&Date.now()-Date.parse(c.lastOrderAt)>=90*86400000)));
 const customer=list.find(c=>c.id===selected);
 return <section className="panel form customerCrm"><h2>Customers</h2><Message text={a.message}/>
 <small>Guest contacts grouped by phone number. These are not verified customer accounts. Order value excludes cancellations; it is not confirmed revenue.</small>
 <div className="metricGrid">{[["Customer contacts",list.length],["Repeat contacts",list.filter(c=>c.orderCount>1).length],["Non-cancelled order value",money(list.reduce((n,c)=>n+c.nonCancelledOrderValue,0))]].map(([label,value])=><div className="panel" key={label}><small>{label}</small><h3>{value}</h3></div>)}</div>
 {customer&&<dialog ref={dialog} className="customerAccountDialog" aria-label="Customer record" onClose={()=>setSelected(null)}><div className="actions"><h2>{customer.name||"Guest"}</h2><button type="button" className="secondary" onClick={()=>dialog.current.close()}>Close</button></div><Message text={a.message}/><p>{customer.phone} · {customer.city}</p><p>{customer.orderCount} orders · {customer.cancelledCount} cancelled · {money(customer.nonCancelledOrderValue)} non-cancelled value</p>{edit?.id===customer.id&&<form className="form" onSubmit={e=>{e.preventDefault();a.run(async()=>{
 const saved=await api("/admin/customers/contact","PUT",edit);
 setEdit(old=>old?.id===edit.id?{...edit,revision:saved.contactRevision}:old);await load();
 a.setMessage("CRM contact saved.");
 });}}>
 <small>For CRM use only. Existing orders and account identities stay unchanged.</small>
 {["name","phone","city"].map(k=><Field key={k} label={"Contact "+k} value={edit[k]} required disabled={a.busy} maxLength={k==="phone"?32:160} onChange={e=>setEdit({...edit,[k]:e.target.value})}/>)}
 <button className="cta" disabled={a.busy}>Save contact</button></form>}
 <form className="form" onSubmit={e=>{e.preventDefault();a.run(async()=>{await api("/admin/customers/tags","PUT",{id:customer.id,expectedTags:customer.tags||[],tags:tagsInput.split(",").map(t=>t.trim()).filter(Boolean)});await load();});}}><Field label="Customer tags (comma separated)" value={tagsInput} onChange={e=>setTagsInput(e.target.value)}/><button className="cta" disabled={a.busy}>Save tags</button></form><h3>Order history</h3><div className="warehouseTableScroll"><table className="warehouseStockTable bzCrmOrderTable"><thead><tr><th scope="col">Order</th><th scope="col">Date</th><th scope="col">Status</th><th scope="col">Total</th></tr></thead><tbody>{customer.orders.map(o=><tr key={o.id}><th scope="row"><a href={link("/admin/orders/"+o.id)}>#{o.id}</a></th><td>{new Date(o.createdAt).toLocaleString()}</td><td>{o.status}</td><td>{money(o.total)}</td></tr>)}</tbody></table></div></dialog>}
 <>
 <button className="secondary" type="button" disabled={!matches.length||a.busy} onClick={()=>{
 if(window.confirm("Export the filtered customer contacts? Keep the file private."))
 downloadCsv("customer-contacts.csv",[["Name","Phone","City","Tags","Order count","Non-cancelled value"],...matches.map(c=>[c.name,c.phone,c.city,c.tags.join(", "),c.orderCount,c.nonCancelledOrderValue])]);
 }}>Export filtered contacts</button>
 <div className="customerCrmFilters"><Field label="Search customers" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Name, phone or city"/><label>City<select value={city} onChange={e=>setCity(e.target.value)}><option value="">All cities</option>{[...new Set(list.map(c=>c.city).filter(Boolean))].sort().map(c=><option key={c}>{c}</option>)}</select></label><button type="button" className="secondary" onClick={()=>{setSearch("");setCity("");setSegment("All");setTag("");}}>Clear filters</button></div>
 <div className="orderReturnGrid"><label>Segment<select value={segment} onChange={e=>setSegment(e.target.value)}>{["All","New","Repeat","High value","Inactive 90+ days"].map(s=><option key={s}>{s}</option>)}</select></label><label>Customer tag<select value={tag} onChange={e=>setTag(e.target.value)}><option value="">All tags</option>{[...new Set(list.flatMap(c=>c.tags||[]))].map(t=><option key={t}>{t}</option>)}</select></label></div><small>High value: non-cancelled order value at least PKR 10,000.</small><div className="warehouseTableScroll"><table className="warehouseStockTable bzCrmCustomerTable"><thead><tr><th scope="col">Customer</th><th scope="col">Phone</th><th scope="col">City</th><th scope="col">Orders</th><th scope="col">Order value</th><th scope="col">Last order</th></tr></thead><tbody>{matches.map(c=><tr key={c.id}><th scope="row"><button type="button" className="customerNameLink" onClick={()=>{setSelected(c.id);setEdit({id:c.id,name:c.name,phone:c.phone,city:c.city,revision:c.contactRevision});setTagsInput((c.tags||[]).join(", "));}}>{c.name||"Guest"}</button><small>{(c.tags||[]).join(" · ")}</small></th><td>{c.phone}</td><td>{c.city}</td><td>{c.orderCount}</td><td>{money(c.nonCancelledOrderValue)}</td><td>{new Date(c.lastOrderAt).toLocaleString()}</td></tr>)}{rows&&!matches.length&&<tr><td colSpan={6}>No matching customers.</td></tr>}</tbody></table></div></>
 <button type="button" className="secondary" disabled={a.busy} onClick={()=>a.run(load)}>Refresh customers</button></section>;
}
