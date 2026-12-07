import React,{useEffect,useState} from "react";
import {api,Field,Message,useAction} from "./ui";
const blank=()=>({name:"",environment:"sandbox",auth:"Bearer Token",createUrl:"",verifyUrl:"",refundUrl:"",requestedEnabled:false,mapping:{}});
const fields=["amount","currency","orderReference","transactionId","status","paidAmount","paidCurrency","paidReference"];
export default function PaymentProviders({base,selectedProvider=""}){
 const [rows,setRows]=useState([]),[form,setForm]=useState(null);
 const a=useAction(),path=base+"/payment-providers";
 useEffect(()=>{a.run(async()=>{const list=await api(path);setRows(list);if(selectedProvider==="new")setForm(blank());else if(selectedProvider){const p=list.find(x=>x.id===selectedProvider);setForm(p?{...p,mapping:{...p.mapping}}:null);}});},[path,selectedProvider]);
 const change=(k,v)=>setForm(f=>({...f,[k]:v}));
 return <section className="panel form"><h3>{selectedProvider==="new"?"Add payment gateway":selectedProvider?(form?.name||"Gateway configuration"):"Custom API providers"}</h3><p>Register a new provider specification for integration review. Saving does not connect the API or enable live payments. Do not enter secret credentials in these fields.</p><Message text={a.message}/>
 <button type="button" className="secondary" onClick={()=>setForm(blank())}>+ Add new API provider</button>
 {!selectedProvider&&rows.map(r=><div className="row" key={r.id}><div><b>{r.name}</b><small>{r.environment} · {r.auth} · {r.connectionStatus}</small></div><div className="actions"><button type="button" className="secondary" onClick={()=>setForm({...r,mapping:{...r.mapping}})}>Configure</button><button type="button" className="remove" disabled={a.busy} onClick={()=>confirm("Remove this inactive specification?")&&a.run(async()=>{setRows(await api(path,"PUT",{action:"remove",id:r.id}));setForm(null);window.dispatchEvent(new Event("buildzy-payment-providers"));})}>Remove</button></div></div>)}
 {form&&<form className="form orderReturnGrid" onSubmit={e=>{e.preventDefault();a.run(async()=>{setRows(await api(path,"PUT",{...form,action:"save"}));window.dispatchEvent(new Event("buildzy-payment-providers"));setForm(selectedProvider&&selectedProvider!=="new"?form:null);a.setMessage("Provider specification saved for adapter review.");});}}>
 <Field label="Provider name" required maxLength={64} value={form.name} onChange={e=>change("name",e.target.value)}/><label>Environment<select value={form.environment} onChange={e=>change("environment",e.target.value)}><option value="sandbox">Sandbox</option><option value="live">Live</option></select></label>
 <label>Authentication<select value={form.auth} onChange={e=>change("auth",e.target.value)}>{["Bearer Token","API Key","Basic Authentication","OAuth 2.0","HMAC Signature"].map(x=><option key={x}>{x}</option>)}</select></label>
 {["createUrl","verifyUrl","refundUrl"].map((k,i)=><Field key={k} label={["Create payment endpoint","Verification endpoint","Refund endpoint"][i]} type="url" value={form[k]} onChange={e=>change(k,e.target.value)}/>)}
 <h4 className="orderReturnWide">Request / response field mappings</h4>{fields.map(k=><Field key={k} label={k} placeholder="data.field" value={form.mapping[k]||""} onChange={e=>change("mapping",{...form.mapping,[k]:e.target.value})}/>)}
 <label className="check orderReturnWide"><input type="checkbox" checked={form.requestedEnabled} onChange={e=>change("requestedEnabled",e.target.checked)}/> Request activation after reviewed adapter implementation</label><div className="orderReturnWide bzSpacedActions"><button className="cta" disabled={a.busy}>Save provider</button><button className="secondary" type="button" onClick={()=>setForm(null)}>Cancel</button></div></form>}
 </section>;
}
