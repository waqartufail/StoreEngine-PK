import PortalMfaChallenge from "./PortalMfaChallenge";
import EmbeddedGateway from "./EmbeddedGateway";
import {validEmbeddedDescriptor,trustedHostedUrl} from "../../checkout-service/paymentCatalog.mjs";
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
  const [payments,setPayments]=useState([]),[embedded,setEmbedded]=useState(null),[clock,setClock]=useState(Date.now()),[monitorUntil,setMonitorUntil]=useState(0),[nextCheck,setNextCheck]=useState(0);
  const readPayments=async()=>{const rows=await api("/admin/subscription-payments");setPayments(rows);return rows;};
  const read=async()=>setData(await api("/admin/plans"));
  const openCheckout=result=>{if(result.embedded){if(result.checkoutMode!=="embedded"||!validEmbeddedDescriptor(result.embedded,"safepay",result.id)||result.embedded.amount!==result.amount||result.embedded.currency!==result.currency||!result.embedded.shopperId)throw Error("Invalid secure payment session. Verify the existing payment.");setEmbedded(result.embedded);setSelected(null);return;}if(!trustedHostedUrl("safepay",result.checkoutUrl))throw Error("Unexpected checkout destination. Resume the existing payment instead.");location.assign(result.checkoutUrl);};
  const verify=async id=>{const result=await api("/admin/subscription-payments","POST",{action:"verify",id});await readPayments();await read();if(result.status==="paid"){a.setMessage("Payment verified. Your plan is active.");location.reload();}else if(result.status==="closed_unpaid"){setEmbedded(null);setSelected(null);a.setMessage("Previous payment closed without capture. Select your plan again to use the current checkout mode.");}else a.setMessage(result.unstarted?"Safepay reports that payment has not started. The existing session is still open; do not start a duplicate payment.":"Payment confirmation pending. If you paid, do not pay again. We will keep checking while this screen is open.");};
  useEffect(()=>{let live=true;const id=new URLSearchParams(location.search).get("subscriptionPayment");api("/admin/subscription-payments").then(rows=>{if(!live)return;setPayments(rows);if(id&&rows.some(r=>r.id===id)){const url=new URL(location.href);url.searchParams.delete("subscriptionPayment");history.replaceState(null,"",url.href);a.run(()=>verify(id));}}).catch(e=>{if(live)a.setMessage(e.message);});return()=>{live=false;};},[]);
  const verifyEmbedded=async()=>{const result=await api("/admin/subscription-payments","POST",{action:"verify",id:embedded.paymentId});await readPayments();return result;};
  const pending=payments.find(p=>["creating","pending","review"].includes(p.status));
  const currentMethod=data?.paymentMethods?.find(row=>row.kind===method);
  const modeChanged=!!pending?.configuredCheckoutMode&&pending.configuredCheckoutMode!==pending.checkoutMode;
  useEffect(()=>{const t=setInterval(()=>setClock(Date.now()),1000);return()=>clearInterval(t);},[]);
  useEffect(()=>{if(!pending?.id||pending.status!=="pending"||embedded)return;const now=Date.now();setMonitorUntil(now+600000);setNextCheck(now+30000);},[pending?.id,pending?.status,!!embedded]);
  useEffect(()=>{if(!pending?.id||pending.status!=="pending"||embedded||a.busy||!nextCheck||clock<nextCheck||clock>=monitorUntil)return;setNextCheck(clock+30000);a.run(()=>verify(pending.id));},[clock,pending?.id,pending?.status,!!embedded,a.busy,nextCheck,monitorUntil]);
  const duration=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");};
  const tokenDeadline=Date.parse(pending?.hostedTokenExpiresAt||"");
  useEffect(()=>{let live=true;async function load(){try{const d=await api("/admin/plans");if(live)setData(d);}catch(e){if(live)a.setMessage(e.message);}}
    load();const t=setInterval(load,8000);window.addEventListener("focus",load);
    return ()=>{live=false;clearInterval(t);window.removeEventListener("focus",load);};
  },[]);
  return <section className="panel"><h2>{settings.plan || "Your plan"}</h2>
    <p>{settings.brand.name}{settings.expiresAt && " · "+(settings.renewalOnly?"Expired ":"Expires ")+new Date(settings.expiresAt).toLocaleDateString()}</p>
    <h3>Available plans</h3>{data?.requestedPlan && <p role="status">Awaiting payment verification and Executive activation · {data.requestedPlan} · {feeText(data.requestedFee)}{data.requestedPayment && " · "+data.requestedPayment.label+" · Ref: "+data.requestedPayment.reference}</p>}
    <div className="merchantPlanCards">{data?.plans.map(p=><article key={p.name} className={"merchantPlanCard "+(p.name===settings.plan&&!settings.renewalOnly&&(!settings.expiresAt||Date.parse(settings.expiresAt)>Date.now())?"merchantPlanActive":"")}><div className="merchantPlanCardHeading"><h3>{p.name}</h3>{p.name===settings.plan&&!settings.renewalOnly&&(!settings.expiresAt||Date.parse(settings.expiresAt)>Date.now())&&<span className="merchantActiveStatus"><i aria-hidden="true"/>Active</span>}</div><strong className="merchantPlanPrice">{feeText(p.fee)}</strong><small>{p.days?p.days+" days":p.name==="Lifetime"?"No expiry":p.name==="Yearly"?"1 year":"1 month"}</small>{p.description&&<p>{p.description}</p>}
    {p.name!=="Trial" && p.fee!=null && <button type="button" className="secondary" disabled={a.busy || !!pending || !!embedded || !data.paymentMethods?.length}
    onClick={()=>{setSelected(p);setMethod(data.paymentMethods[0]?.kind||"");setReference("");}}>Select & pay</button>}</article>)}</div>
    {!data?.paymentMethods?.length && <p className="muted">Executive has not enabled a platform payment method yet. Plan payments will become available when configured.</p>}
    {embedded&&<EmbeddedGateway session={embedded} label={"Pay PKR "+(embedded.amount/100).toLocaleString()} onStatus={verifyEmbedded} onStart={async()=>{const r=await api("/admin/subscription-payments","POST",{action:"startEmbedded",id:embedded.paymentId});if(!r.started)throw Error("Payment already started.");await readPayments();}} onVerify={()=>{a.run(async()=>{setEmbedded(null);await verify(embedded.paymentId);});}}/>}
    {pending&&!embedded&&<section className="panel"><h3>Existing subscription payment · {pending.plan}</h3><p>{feeText(pending.fee)} · {pending.environment} · {pending.status} · {pending.checkoutMode==="embedded"?"Embedded":"Hosted"}</p>{modeChanged&&<p role="alert">Checkout mode has changed to {pending.configuredCheckoutMode}. The previous session must be confirmed cancelled or expired by Safepay before a new payment can begin. If the old checkout is still open, cancel it there, return here and verify payment.</p>}{pending.status==="pending"&&<div className="planPaymentInstructions"><p><strong>{pending.unstarted?"Payment not started":pending.capturePresent?"Capture reported — verification required":"Awaiting payment confirmation"}</strong></p>{pending.providerState&&<small>Gateway status: {pending.providerState}{pending.nextAction?" · "+pending.nextAction:""}</small>}{pending.lastCheckedAt&&<p>Last checked: {new Date(pending.lastCheckedAt).toLocaleString()}</p>}{pending.checkoutMode==="hosted"&&<p>{Number.isFinite(tokenDeadline)?tokenDeadline>clock?"Hosted checkout token expires in "+duration(tokenDeadline-clock):"Hosted checkout token expired. Transaction closure is not yet confirmed.":"Original checkout token expiry is unknown; Safepay must confirm transaction closure."}</p>}<p>{clock<monitorUntil?"Automatic verification in "+duration(nextCheck-clock)+" · Monitoring for "+duration(monitorUntil-clock):"Automatic monitoring window ended. You can verify again or contact Executive if the session stays pending."}</p><p>If you have paid, do not pay again. If you have not paid, a new session becomes available only after Safepay confirms the old one is cancelled or expired.</p></div>}{pending.status==="pending"?<div className="actions"><button type="button" disabled={a.busy} onClick={()=>{const now=Date.now();setMonitorUntil(now+600000);setNextCheck(now+30000);a.run(()=>verify(pending.id));}}>Verify payment</button>{!modeChanged&&!pending.embeddedSubmitted&&<button type="button" className="secondary" disabled={a.busy} onClick={()=>a.run(async()=>openCheckout(await api("/admin/subscription-payments","POST",{action:"resume",id:pending.id})))}>{pending.checkoutMode==="embedded"?"Resume secure card fields":"Resume checkout"}</button>}</div>:<p>Contact Executive for review. Do not start another payment.</p>}</section>}
    {selected && <form className="planPaymentForm" onSubmit={e=>{e.preventDefault();a.run(async()=>{
      if(!currentMethod)throw Error("Select an available payment method.");
      if(currentMethod.type==="api"){try{const result=await api("/admin/subscription-payments","POST",{action:"create",name:selected.name,fee:selected.fee,paymentMethod:method});await readPayments();openCheckout(result);}catch(error){await readPayments().catch(()=>{});throw error;}return;}
      await api("/admin/plans","PUT",{...selected,paymentMethod:method,paymentReference:reference.trim()});
      await read();setSelected(null);setReference("");a.setMessage("Payment reference submitted. Your plan activates after Executive confirms the payment.");
    });}}>
      <h3>Pay for {selected.name} · {feeText(selected.fee)}</h3>
      <label>Payment method<select required value={method} onChange={e=>setMethod(e.target.value)}>
        {data.paymentMethods?.map(row=><option key={row.kind} value={row.kind}>{row.label}</option>)}
      </select></label>
      {(() => {const current=data.paymentMethods?.find(row=>row.kind===method);return current && <div className="planPaymentInstructions">
        {current.type==="api"?<p>{current.checkoutMode==="embedded"?"Secure card fields will open here after you continue.":"You will be redirected to the secure payment page."} Sandbox only. Your plan activates after verified capture.</p>:(current.kind==="card"||current.type==="hosted") ? <a className="cta" href={current.checkoutUrl} target="_blank" rel="noreferrer noopener">Open secure card checkout ↗</a>
          : <p><strong>{current.accountName}</strong><span>{current.accountNumber}</span></p>}
        {current.instructions && <p>{current.instructions}</p>}
      </div>;})()}
      {currentMethod?.type!=="api"&&<label>Transaction / payment reference<input required minLength="4" maxLength="120" value={reference} onChange={e=>setReference(e.target.value)} placeholder="Enter the provider transaction ID"/></label>}
      <div className="businessTemplateActions"><button className="cta" disabled={a.busy||!!pending||!currentMethod}>{currentMethod?.type==="api"?(currentMethod.checkoutMode==="embedded"?"Continue to secure card payment":"Pay securely (Sandbox)"):"Send for payment verification"}</button>
        <button type="button" className="secondary" onClick={()=>setSelected(null)}>Cancel</button></div>
      <small>Never enter your card number or CVV here. {currentMethod?.type==="api"?"Buildzy verifies the provider capture before activating the plan.":"Executive verifies manual payments before changing the plan."}</small>
    </form>}
    <Message text={a.message}/></section>;
}
