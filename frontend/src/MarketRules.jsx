import React,{useState,useEffect} from "react";
import {api,Field,Message,useAction} from "./ui";
const initial={country:"PK",name:"Pakistan",enabled:true,shippingEnabled:true,base:200,extraKg:50,includedKg:5,freeShipping:false,freeMinimum:0,pickup:false,pickupAddress:"",taxRate:0,taxShipping:false};
export default function MarketRules(){
 const [rows,setRows]=useState([]),[draft,setDraft]=useState(null),a=useAction();
 const load=async()=>setRows(await api("/admin/market-rules"));
 useEffect(()=>{a.run(load);},[]);
 const change=(k,v)=>setDraft(d=>({...d,[k]:v}));
 return <section className="panel form"><h2>Country shipping & tax</h2><p>Configure each destination independently. All monetary rules are currently in PKR. Tax is an additional percentage on discounted items and optionally shipping; confirm local tax obligations before enabling. Once rules exist, only enabled destinations are accepted. Configure Pakistan before adding overseas markets if you want domestic checkout to remain available.</p><Message text={a.message}/>
 <button type="button" className="secondary" onClick={()=>setDraft({...initial})}>+ Add country rule</button>
 {rows.map(r=><div className="row" key={r.country}><div><b>{r.name} ({r.country})</b><small>{r.enabled?"Enabled":"Disabled"} · Tax {r.taxRate}% · Shipping {r.shippingEnabled?"enabled":"disabled"} · Pickup {r.pickup?"enabled":"disabled"}</small></div><button type="button" className="secondary" onClick={()=>setDraft({...r})}>Configure</button></div>)}
 {draft&&<form className="form orderReturnGrid" onSubmit={e=>{e.preventDefault();a.run(async()=>{setRows(await api("/admin/market-rules","PUT",draft));setDraft(null);});}}><Field label="Country code (ISO alpha-2)" required maxLength={2} value={draft.country} onChange={e=>change("country",e.target.value.toUpperCase())}/><Field label="Country name" required value={draft.name} onChange={e=>change("name",e.target.value)}/>
 {["enabled","shippingEnabled","freeShipping","pickup","taxShipping"].map((k,i)=><label className="check" key={k}><input type="checkbox" checked={draft[k]} onChange={e=>change(k,e.target.checked)}/>{["Enable market","Enable delivery","Free shipping threshold","Local pickup","Tax shipping charges"][i]}</label>)}
 {["base","extraKg","includedKg","freeMinimum","taxRate"].map((k,i)=><Field key={k} label={["Base shipping (PKR)","Extra per kg (PKR)","Included kg","Free shipping minimum (PKR)","Tax rate (%)"][i]} type="number" step=".01" min="0" required value={draft[k]} onChange={e=>change(k,Number(e.target.value))}/>)}
 <Field label="Pickup address" value={draft.pickupAddress} onChange={e=>change("pickupAddress",e.target.value)} required={draft.pickup}/><div className="orderReturnWide bzSpacedActions"><button className="cta" disabled={a.busy}>Save country rules</button><button className="secondary" type="button" onClick={()=>setDraft(null)}>Cancel</button></div></form>}</section>;
}
