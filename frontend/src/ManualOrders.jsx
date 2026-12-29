import React,{useEffect,useState} from "react";
import {api,Field,Message,money,useAction} from "./ui";
import {freshId} from "./freshId";
import {shippingCents} from "./shippingRates";
const blank=()=>({requestId:freshId(),customerName:"",phone:"",city:"",address:"",paymentMethod:"",paymentReference:"",items:[]});
export default function ManualOrders({settings,order,onSaved}){
 const [products,setProducts]=useState([]),[drafts,setDrafts]=useState([]),[form,setForm]=useState(()=>order?{...blank(),customerName:order.customerName,phone:order.phone,city:order.city,address:order.address,paymentMethod:order.paymentMethod,items:order.items.map(i=>({productId:i.productId??i.id,variantId:i.variantId,quantity:i.quantity}))}:blank()),[editing,setEditing]=useState(null),[product,setProduct]=useState(""),[variant,setVariant]=useState(""),[qty,setQty]=useState("1");
 const a=useAction(),load=async()=>{const [p,d]=await Promise.all([api("/admin/products"),api("/admin/draft-orders")]);setProducts(p);setDrafts(d);};
 useEffect(()=>{a.run(load);},[]);
 const change=(key,value)=>setForm(f=>({...f,[key]:value}));
 const chosen=products.find(p=>String(p.id)===product);
 const physical=form.items.filter(i=>products.find(p=>p.id===i.productId)?.productType!=="digital");
 const subtotal=form.items.reduce((n,i)=>n+Math.round((products.find(p=>p.id===i.productId)?.salePrice||0)*100)*i.quantity,0);
 const grams=physical.reduce((n,i)=>n+Math.round((products.find(p=>p.id===i.productId)?.weightKg||0)*1000)*i.quantity,0);
 const highest=Math.max(0,...physical.map(i=>Math.round((products.find(p=>p.id===i.productId)?.shippingCharge||0)*100)));
 const shipping=physical.length?shippingCents(settings.config.shipping,grams,highest,form.city):0,total=(subtotal+shipping)/100;
 const payments=settings.config.payments.filter(p=>p.enabled);
 const reset=()=>{setForm(blank());setEditing(null);};
 const submit=(finalize)=>a.run(async()=>{
   const payload={...form,expectedTotal:total};
   if(order){await api("/admin/orders/"+order.id+"/edit","PATCH",{...payload,revision:order.updatedAt||order.createdAt});await onSaved();return;}
   if(editing){const saved=await api("/admin/draft-orders/"+editing.id,"PUT",{...payload,version:editing.version});setEditing(saved);if(finalize){const order=await api("/admin/draft-orders/"+saved.id+"/finalize","POST",{version:saved.version,expectedTotal:total});reset();a.setMessage("Order #"+order.id+" created.");}else a.setMessage("Draft updated.");}
   else if(finalize){const order=await api("/admin/orders","POST",payload);reset();a.setMessage("Order #"+order.id+" created.");}
   else {const draft=await api("/admin/draft-orders","POST",payload);setEditing(draft);a.setMessage("Draft saved; stock not reserved.");}
   await load();
 });
 return <section className="panel form"><h2>{order?"Edit order items":"Manual & draft orders"}</h2><Message text={a.message}/><form className="form orderReturnGrid" onSubmit={e=>{e.preventDefault();submit(true);}}>
 {["customerName","phone","city","address"].map((k,i)=><Field key={k} label={["Customer name","Phone","City","Delivery address"][i]} required value={form[k]} onChange={e=>change(k,e.target.value)}/>)}
 <label>Payment method<select required value={form.paymentMethod} onChange={e=>change("paymentMethod",e.target.value)}><option value="">Select payment</option>{payments.map(p=><option key={p.name}>{p.name}</option>)}</select></label><Field label="Payment reference (online)" value={form.paymentReference} onChange={e=>change("paymentReference",e.target.value)}/>
 <div className="orderReturnWide form"><h3>Order items</h3><div className="orderReturnGrid"><label>Product<select value={product} onChange={e=>{setProduct(e.target.value);setVariant("");}}><option value="">Select product</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>{chosen?.variants?.length>0&&<label>Variant<select value={variant} onChange={e=>setVariant(e.target.value)}><option value="">Select variant</option>{chosen.variants.map(v=><option key={v.id} value={v.id}>{v.label}</option>)}</select></label>}<Field label="Quantity" type="number" min="1" value={qty} onChange={e=>setQty(e.target.value)}/><button type="button" className="secondary" disabled={!chosen||(chosen.variants?.length&&!variant)||!Number.isSafeInteger(Number(qty))||Number(qty)<1} onClick={()=>{const existing=form.items.find(i=>i.productId===chosen.id&&(i.variantId||"")===variant);change("items",existing?form.items.map(i=>i===existing?{...i,quantity:i.quantity+Number(qty)}:i):[...form.items,{productId:chosen.id,variantId:variant||undefined,quantity:Number(qty)}]);}}>Add item</button></div>
 {form.items.map((i,n)=><div className="row" key={n}><span>{products.find(p=>p.id===i.productId)?.name||"Unavailable product"} · {products.find(p=>p.id===i.productId)?.variants?.find(v=>v.id===i.variantId)?.label||""} × {i.quantity}</span><button type="button" className="remove" onClick={()=>change("items",form.items.filter((_,j)=>j!==n))}>Remove</button></div>)}
 <p>Subtotal {money(subtotal/100)} · Shipping {money(shipping/100)} · <b>Total {money(total)}</b></p><small>Final checkout revalidates current prices, stock and payment settings.</small></div>
 {!order&&<button type="button" className="secondary" disabled={a.busy||!form.items.length} onClick={()=>submit(false)}>Save draft</button>}<button className="cta" disabled={a.busy||!form.items.length}>{order?"Save order changes":"Create order"}</button>{!order&&<button type="button" className="secondary orderReturnWide" onClick={reset}>Clear form</button>}</form>
 {!order&&<><h3>Draft orders ({drafts.length})</h3>{drafts.map(d=><div className="row" key={d.id}><div><b>{d.input.customerName}</b><small>{d.input.items.length} lines · {money(d.input.expectedTotal)}</small></div><div className="actions"><button className="secondary" onClick={()=>{setEditing(d);setForm(d.input);}}>Edit draft</button><button className="remove" disabled={a.busy} onClick={()=>confirm("Delete this draft?")&&a.run(async()=>{await api("/admin/draft-orders/"+d.id,"DELETE");if(editing?.id===d.id)reset();await load();})}>Delete</button></div></div>)}</>}</section>;
}
