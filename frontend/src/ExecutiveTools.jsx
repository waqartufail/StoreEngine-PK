import PortalMfaChallenge from "./PortalMfaChallenge";
import React,{useEffect,useRef,useState} from "react";
import {api,Field,Message,useAction} from "./ui";
import {local} from "./navigation";
import {googleIdentity} from "./CustomerFeatures";

export function ExecutiveGoogleLogin({onSuccess}) {
  const box=useRef(null), callback=useRef(onSuccess);
  const [error,setError]=useState(""), [ready,setReady]=useState(false),[challenge,setChallenge]=useState(null),[code,setCode]=useState(""),a=useAction();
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
        try {const result=await api("/auth/owner/google","POST",{credential});if(result?.mfaRequired){setChallenge(result);return;}await callback.current();}
        catch(e){setError(e.message);}
      }});
      id.renderButton(box.current,{type:"standard",theme:"outline",size:"large",text:"signin_with"});
      setReady(true);
    }
    mount().catch(e=>{if(live)setError(e.message);});
    return ()=>{live=false;};
  },[]);
  return <div className="execGoogle">{ready && <small>Executive Google sign-in</small>}<div ref={box}/>{challenge&&<PortalMfaChallenge role="owner" challenge={challenge} onSuccess={async()=>{setChallenge(null);await callback.current();}} onCancel={()=>setChallenge(null)}/>}<Message text={error||a.message}/></div>;
}
export function executiveUrl(){return local?"executive.html":"/owner";}
export function ExecutiveTeam() {
  const [emails,setEmails]=useState([]);const a=useAction();
  const read=async()=>setEmails(await api("/owner/executive-directory"));
  useEffect(()=>{a.run(read);},[]);
  return <section className="panel"><h2>Executive access</h2><div className="bzGrowthTableScroll"><table className="bzGrowthTable"><thead><tr><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>{emails.map(u=><tr key={u.email}><td>{u.email}</td><td>{u.primary?"Primary Executive":"Executive"}</td><td>{u.status}</td><td>{!u.primary&&u.status!=="Deleted"&&(u.status==="Suspended"?["Active","Deleted"]:["Suspended","Deleted"]).map(status=><button key={status} type="button" disabled={a.busy} onClick={()=>{if(confirm("Set "+u.email+" to "+status+"?"))a.run(async()=>{await api("/owner/executive-status","PUT",{email:u.email,status,confirm:true});await read();});}}>{status==="Active"?"Activate":status==="Suspended"?"Suspend":"Delete access"}</button>)}</td></tr>)}</tbody></table></div>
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
  return <section className="panel"><h2>Plan fees</h2><div className="executivePlanSummary">{rows.map(p=><div key={p.name}><strong>{p.name}</strong><span>{feeText(p.fee)}</span></div>)}</div>
    <form className="form executivePlanEdit" onSubmit={e=>{e.preventDefault();a.run(async()=>{await api("/owner/fees","PUT",{name,fee:Number(fee)});await read();a.setMessage("Fee published to merchant plans.");});}}>
    <label>Plan to price<select value={name} onChange={e=>{setName(e.target.value);setFee(rows.find(p=>p.name===e.target.value)?.fee??"");}}>{rows.filter(p=>p.name!=="Trial").map(p=><option key={p.name}>{p.name}</option>)}</select></label>
    <Field label="Plan fee (PKR)" type="number" min="0" step=".01" max="10000000" required value={fee} onChange={e=>setFee(e.target.value)}/>
    <button className="cta" disabled={a.busy}>Publish fee</button></form><Message text={a.message}/></section>;
}
export function MerchantPlans({settings}) {
  const [data,setData]=useState(null), [selected,setSelected]=useState(null);
  const [method,setMethod]=useState(""), [reference,setReference]=useState("");
  const a=useAction();
  const read=async()=>setData(await api("/admin/plans"));
  useEffect(()=>{let live=true;async function load(){try{const d=await api("/admin/plans");if(live)setData(d);}catch(e){if(live)a.setMessage(e.message);}}
    load();const t=setInterval(load,8000);window.addEventListener("focus",load);
    return ()=>{live=false;clearInterval(t);window.removeEventListener("focus",load);};
  },[]);
  return <section className="panel"><h2>{settings.plan || "Your plan"}</h2>
    <p>{settings.brand.name}{settings.expiresAt && " · "+(settings.renewalOnly?"Expired ":"Expires ")+new Date(settings.expiresAt).toLocaleDateString()}</p>
    <h3>Available plans</h3>{data?.requestedPlan && <p role="status">Awaiting payment verification and Executive activation · {data.requestedPlan} · {feeText(data.requestedFee)}{data.requestedPayment && " · "+data.requestedPayment.label+" · Ref: "+data.requestedPayment.reference}</p>}
    <div className="merchantPlanCards">{data?.plans.map(p=><article key={p.name} className={"merchantPlanCard "+(p.name===settings.plan&&!settings.renewalOnly&&(!settings.expiresAt||Date.parse(settings.expiresAt)>Date.now())?"merchantPlanActive":"")}><div className="merchantPlanCardHeading"><h3>{p.name}</h3>{p.name===settings.plan&&!settings.renewalOnly&&(!settings.expiresAt||Date.parse(settings.expiresAt)>Date.now())&&<span className="merchantActiveStatus"><i aria-hidden="true"/>Active</span>}</div><strong className="merchantPlanPrice">{feeText(p.fee)}</strong><small>{p.days?p.days+" days":p.name==="Lifetime"?"No expiry":p.name==="Yearly"?"1 year":"1 month"}</small>{p.description&&<p>{p.description}</p>}
    {p.name!=="Trial" && p.fee!=null && <button type="button" className="secondary" disabled={a.busy || !data.paymentMethods?.length}
    onClick={()=>{setSelected(p);setMethod(data.paymentMethods[0]?.kind||"");setReference("");}}>Select & pay</button>}</article>)}</div>
    {!data?.paymentMethods?.length && <p className="muted">Executive has not enabled a platform payment method yet. Plan payments will become available when configured.</p>}
    {selected && <form className="planPaymentForm" onSubmit={e=>{e.preventDefault();a.run(async()=>{
      await api("/admin/plans","PUT",{...selected,paymentMethod:method,paymentReference:reference.trim()});
      await read();setSelected(null);setReference("");a.setMessage("Payment reference submitted. Your plan activates after Executive confirms the payment.");
    });}}>
      <h3>Pay for {selected.name} · {feeText(selected.fee)}</h3>
      <label>Payment method<select required value={method} onChange={e=>setMethod(e.target.value)}>
        {data.paymentMethods?.map(row=><option key={row.kind} value={row.kind}>{row.label}</option>)}
      </select></label>
      {(() => {const current=data.paymentMethods?.find(row=>row.kind===method);return current && <div className="planPaymentInstructions">
        {(current.kind==="card"||current.type==="hosted") ? <a className="cta" href={current.checkoutUrl} target="_blank" rel="noreferrer noopener">Open secure card checkout ↗</a>
          : <p><strong>{current.accountName}</strong><span>{current.accountNumber}</span></p>}
        {current.instructions && <p>{current.instructions}</p>}
      </div>;})()}
      <label>Transaction / payment reference<input required minLength="4" maxLength="120" value={reference} onChange={e=>setReference(e.target.value)} placeholder="Enter the provider transaction ID"/></label>
      <div className="businessTemplateActions"><button className="cta" disabled={a.busy}>Send for payment verification</button>
        <button type="button" className="secondary" onClick={()=>setSelected(null)}>Cancel</button></div>
      <small>Never enter your card number or CVV here. Executive verifies payment before changing the plan.</small>
    </form>}
    <Message text={a.message}/></section>;
}
