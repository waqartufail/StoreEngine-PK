import React,{useEffect,useRef,useState} from "react";
import {api,Field,Message,useAction} from "./ui";
import {local} from "./navigation";
import {googleIdentity} from "./CustomerFeatures";

export function ExecutiveGoogleLogin({onSuccess}) {
  const box=useRef(null), callback=useRef(onSuccess);
  const [error,setError]=useState(""), [ready,setReady]=useState(false);
  callback.current=onSuccess;
  useEffect(()=>{
    if(location.protocol==="file:") return;
    let live=true;
    async function mount() {
      const {clientId}=await api("/auth/owner/google");
      if(!clientId||!live) return;
      const id=await googleIdentity();
      if(!live) return;
      id.initialize({client_id:clientId,callback:async ({credential})=>{
        if(!live)return;
        try {await api("/auth/owner/google","POST",{credential});await callback.current();}
        catch(e){setError(e.message);}
      }});
      id.renderButton(box.current,{type:"standard",theme:"outline",size:"large",text:"signin_with"});
      setReady(true);
    }
    mount().catch(e=>{if(live)setError(e.message);});
    return ()=>{live=false;};
  },[]);
  return <div className="execGoogle">{ready && <small>Executive Google sign-in</small>}<div ref={box}/><Message text={error}/></div>;
}
export function executiveUrl(){return local?"executive.html":"/owner";}
export function ExecutiveTeam() {
  const [emails,setEmails]=useState([]);const a=useAction();
  const read=async()=>setEmails(await api("/owner/executives"));
  useEffect(()=>{a.run(read);},[]);
  return <section className="panel"><h2>Executive access</h2><ul>{emails.map(email=><li key={email}>{email}</li>)}</ul>
    <form className="form" onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const body=Object.fromEntries(new FormData(form));a.run(async()=>{
      await api("/owner/executives","POST",body);form.reset();await read();a.setMessage(local && window.NATUR_WALA_AUTH_MODE==="firebase" ? "Executive added. Ask them to verify their Firebase email before using password login." : "Executive added.");
    });}}>
    <Field label="Executive email" type="email" name="email" required/>
    <Field label="Executive password" type="password" name="password" minLength={12} maxLength={128} autoComplete="new-password" required/>
    <button className="cta" disabled={a.busy}>Add executive</button></form><Message text={a.message}/></section>;
}
export const feeText=fee=>fee==null?"Fee not published":"PKR "+Number(fee).toLocaleString("en-PK",{maximumFractionDigits:2});
export function FeeEditor({custom}) {
  const [rows,setRows]=useState([]), [name,setName]=useState("Monthly"),[fee,setFee]=useState("");
  const a=useAction();
  const read=async()=>{const list=await api("/owner/fees");setRows(list);return list;};
  useEffect(()=>{a.run(async()=>{const list=await read();setFee(list.find(p=>p.name===name)?.fee??"");});},[custom.map(p=>p.name).join("|")]);
  return <section className="panel"><h2>Plan fees</h2><ul>{rows.map(p=><li key={p.name}>{p.name} · {feeText(p.fee)}</li>)}</ul>
    <form className="form" onSubmit={e=>{e.preventDefault();a.run(async()=>{await api("/owner/fees","PUT",{name,fee:Number(fee)});await read();a.setMessage("Fee published to merchant plans.");});}}>
    <label>Plan to price<select value={name} onChange={e=>{setName(e.target.value);setFee(rows.find(p=>p.name===e.target.value)?.fee??"");}}>{rows.filter(p=>p.name!=="Trial").map(p=><option key={p.name}>{p.name}</option>)}</select></label>
    <Field label="Plan fee (PKR)" type="number" min="0" step=".01" max="10000000" required value={fee} onChange={e=>setFee(e.target.value)}/>
    <button className="cta" disabled={a.busy}>Publish fee</button></form><Message text={a.message}/></section>;
}
export function MerchantPlans({settings}) {
  const [data,setData]=useState(null);const a=useAction();
  const read=async()=>setData(await api("/admin/plans"));
  useEffect(()=>{let live=true;async function load(){try{const d=await api("/admin/plans");if(live)setData(d);}catch(e){if(live)a.setMessage(e.message);}}
    load();const t=setInterval(load,8000);window.addEventListener("focus",load);
    return ()=>{live=false;clearInterval(t);window.removeEventListener("focus",load);};
  },[]);
  return <section className="panel"><h2>{settings.plan || "Your plan"}</h2>
    <p>{settings.brand.name}{settings.expiresAt && " · "+(settings.renewalOnly?"Expired ":"Expires ")+new Date(settings.expiresAt).toLocaleDateString()}</p>
    <h3>Available plans</h3>{data?.requestedPlan && <p role="status">Awaiting Executive approval · {data.requestedPlan} · {feeText(data.requestedFee)}</p>}
    <div className="subscriptionList">{data?.plans.map(p=><div key={p.name}><span><b>{p.name}</b><small>{feeText(p.fee)}</small></span>
    {p.name!=="Trial" && p.fee!=null && <button className="secondary" disabled={a.busy || data.requestedPlan===p.name && p.fee===data.requestedFee}
    onClick={()=>a.run(async()=>{await api("/admin/plans","PUT",p);await read();a.setMessage("Plan request sent for Executive approval.");})}>Select {p.name}</button>}</div>)}</div><Message text={a.message}/></section>;
}
