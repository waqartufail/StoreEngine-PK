import React,{useEffect,useState} from "react";
import {api,Field,Message,useAction} from "./ui";
const empty={label:"",customerName:"",phone:"",city:"",address:""};
export default function CustomerAddresses({slug,account,requestApi=api}){
 const [rows,setRows]=useState([]),[form,setForm]=useState(empty);
 const a=useAction(),request=(operation,fields={})=>requestApi("/stores/"+slug+"/customer/addresses","POST",{operation,...fields,firebaseIdToken:account.token});
 useEffect(()=>{a.run(async()=>setRows(await request("list")));},[slug,account.token]);
 return <section className="form"><h3>Saved addresses</h3><Message text={a.message}/>{rows.map(r=><div className="row" key={r.id}><div><b>{r.label}</b><small>{r.customerName} · {r.phone}</small><small>{r.address}, {r.city}</small></div><div className="actions"><button type="button" className="secondary" onClick={()=>setForm(r)}>Edit</button><button type="button" className="remove" disabled={a.busy} onClick={()=>confirm("Remove saved address?")&&a.run(async()=>{setRows(await request("remove",{id:r.id}));if(form.id===r.id)setForm(empty);})}>Remove</button></div></div>)}<form className="form orderReturnGrid" onSubmit={e=>{e.preventDefault();a.run(async()=>{setRows(await request("save",form));setForm(empty);});}}>{Object.keys(empty).map((k,i)=><Field key={k} label={["Address label","Full name","Phone","City","Delivery address"][i]} required value={form[k]} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))}/>)}<div className="orderReturnWide bzSpacedActions"><button className="cta" disabled={a.busy}>Save address</button><button type="button" className="secondary" onClick={()=>setForm(empty)}>Clear</button></div></form></section>;
}
