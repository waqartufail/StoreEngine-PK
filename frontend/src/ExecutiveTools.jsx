import {visiblePoll} from "../local/polling.mjs";
import {executivePermissions} from "../../checkout-service/executivePermissions.mjs";
import PaymentIdentity from "./PaymentIdentity";
import PlanFeatureDetails from "./PlanFeatureDetails";
import PlanShowcase,{PlanPrice} from "./PlanShowcase";
import "./portalAlignment.css";
import PortalMfaChallenge from "./PortalMfaChallenge";
import EmbeddedGateway from "./EmbeddedGateway";
import SubscriptionPaymentCard from "./SubscriptionPaymentCard";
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
  const [emails,setEmails]=useState([]),[selected,setSelected]=useState(""),[grants,setGrants]=useState([]);const a=useAction();
  const read=async()=>setEmails(await api("/owner/executive-directory"));
  useEffect(()=>{a.run(read);},[]);
  const choose=u=>{setSelected(u.email);setGrants(u.permissions||[]);a.setMessage("");};
  const close=()=>{setSelected("");setGrants([]);};
  return <section className="panel"><h2>Executive access</h2><p>Delegate specific operations to secondary Executives. Ownership, permanent deletion, recovery, security policy and sensitive payout actions remain Primary Executive only.</p><div className="bzGrowthTableScroll"><table className="bzGrowthTable"><thead><tr><th>Email</th><th>Role</th><th>Status</th><th>Permissions</th><th>Actions</th></tr></thead><tbody>{emails.map(u=><tr key={u.email}><td>{u.email}</td><td>{u.primary?"Primary Executive":"Executive"}</td><td>{u.status}</td><td>{u.primary?"All (owner)":(u.permissions||[]).length+" delegated"}</td><td>{!u.primary&&u.status!=="Deleted"&&<><button type="button" disabled={a.busy||u.status==="Suspended"} onClick={()=>choose(u)}>Manage permissions</button>{(u.status==="Suspended"?["Active","Deleted"]:["Suspended","Deleted"]).map(status=><button key={status} type="button" disabled={a.busy} onClick={()=>{if(confirm("Set "+u.email+" to "+status+"?"))a.run(async()=>{await api("/owner/executive-status","PUT",{email:u.email,status,confirm:true});close();await read();});}}>{status==="Active"?"Activate":status==="Suspended"?"Suspend":"Delete access"}</button>)}</>}</td></tr>)}</tbody></table></div>
    {selected&&<form className="panel form" onSubmit={e=>{e.preventDefault();a.run(async()=>{await api("/owner/executive-permissions","PUT",{email:selected,permissions:grants,confirm:true});await read();close();a.setMessage("Executive permissions saved.");});}}><h3>Permissions — {selected}</h3><label><input type="checkbox" checked={grants.length===executivePermissions.length} onChange={e=>setGrants(e.target.checked?executivePermissions.map(([key])=>key):[])}/> Select all delegated permissions</label>{executivePermissions.map(([key,label])=><label key={key}><input type="checkbox" checked={grants.includes(key)} onChange={e=>setGrants(old=>e.target.checked?[...old,key]:old.filter(k=>k!==key))}/>{label}</label>)}<div className="actions"><button type="button" className="secondary" disabled={a.busy} onClick={close}>Discard changes</button><button className="cta" disabled={a.busy}>Save permissions</button></div></form>}
    <form className="form" onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const body=Object.fromEntries(new FormData(form));a.run(async()=>{await api("/owner/executives","POST",body);form.reset();await read();a.setMessage(local && window.NATUR_WALA_AUTH_MODE==="firebase" ? "Executive added. Ask them to verify their Firebase email before using password login." : "Executive added.");});}}>
    <Field label="Executive email" type="email" name="email" required/>
    <Field label="Executive password" type="password" name="password" minLength={12} maxLength={128} autoComplete="new-password" required/>
    <button className="cta" disabled={a.busy}>Add executive</button></form><Message text={a.message}/></section>;
}
export const feeText=fee=>fee==null?"Fee not published":"PKR "+Number(fee).toLocaleString("en-PK",{maximumFractionDigits:2});
export function FeeEditor({custom}) {
  const [rows,setRows]=useState([]), [name,setName]=useState("Launch"),[fee,setFee]=useState("");
  const a=useAction();
  const read=async()=>{const list=await api("/owner/fees");setRows(list);return list;};
  useEffect(()=>{a.run(async()=>{const list=await read();setFee(list.find(p=>p.name===name)?.fee??"");});},[custom.map(p=>p.name).join("|")]);
  return <section className="panel"><h2>Plan fees</h2><div className="executivePlanSummary">{rows.map(p=><div key={p.name}><strong>{p.name}</strong><span>{feeText(p.fee)}</span></div>)}</div>
    <form className="form executivePlanEdit" onSubmit={e=>{e.preventDefault();a.run(async()=>{await api("/owner/fees","PUT",{name,fee:Number(fee)});await read();a.setMessage("Fee published to merchant plans.");});}}>
    <label>Plan to price<select value={name} onChange={e=>{setName(e.target.value);setFee(rows.find(p=>p.name===e.target.value)?.fee??"");}}>{rows.filter(p=>p.name!=="Trial").map(p=><option key={p.name}>{p.name}</option>)}</select></label>
    <Field label="Plan fee (PKR)" type="number" min="0" step=".01" max="10000000" required value={fee} onChange={e=>setFee(e.target.value)}/>
    <button className="cta" disabled={a.busy}>Publish fee</button></form><Message text={a.message}/></section>;
}
export function MerchantPlans({settings,catalogMode=false,onActivated}) {
  const [data,setData]=useState(null), [selected,setSelected]=useState(null),[previewName,setPreviewName]=useState("");
  const [method,setMethod]=useState(""), [reference,setReference]=useState("");
  const a=useAction();
  const renewalAction=useAction(),[renewal,setRenewal]=useState(null),[renewalDraft,setRenewalDraft]=useState(false);
  useEffect(()=>{let live=true;api("/admin/subscription-renewal").then(r=>{if(live){setRenewal(r);setRenewalDraft(r.requested);}}).catch(e=>{if(live)renewalAction.setMessage(e.message);});return()=>{live=false};},[]);
  const [renewalPlan,setRenewalPlan]=useState("");
  const renewalBlocked=renewal?.contract&&!["Cancelled","Ended"].includes(renewal.contract.status);
  const chosenRenewal=renewal?.options?.find(o=>o.providerId+"|"+o.plan===renewalPlan);
  const startRenewal=()=>renewalAction.run(async()=>{if(!renewalDraft||!chosenRenewal)throw Error("Select a recurring plan.");if(!confirm("Authorize "+chosenRenewal.currency+" "+chosenRenewal.fee.toLocaleString()+" every "+(chosenRenewal.interval==="MONTH"?"month":"year")+" until cancelled? The first payment is charged at authorization."))return;
    if(!renewal?.requested){
      const preference=await api("/admin/subscription-renewal","PUT",{requested:true});
      if(preference?.requested!==true)throw Error("Renewal preference was not saved. Refresh and try again.");
    }
    const r=await api("/admin/subscription-renewal","PUT",{action:"start",plan:chosenRenewal.plan,providerId:chosenRenewal.providerId,fee:chosenRenewal.fee,confirm:true});const u=new URL(r.checkoutUrl);const destinations={safepay:["https://sandbox.api.getsafepay.com","/checkout/auth/login"]};const target=destinations[chosenRenewal.adapterId];if(!target||u.origin!==target[0]||u.pathname!==target[1]||u.username||u.password)throw Error("Unexpected recurring checkout destination.");location.assign(u.href);});
  const cancelRenewal=()=>renewalAction.run(async()=>{if(!confirm("Stop future recurring payments? Your already paid term remains available."))return;const r=await api("/admin/subscription-renewal","PUT",{action:"cancel",confirm:true});setRenewal(r);renewalAction.setMessage("Cancellation requested. Verify final status after the provider confirms.");});
  const refreshRenewal=()=>renewalAction.run(async()=>{const r=await api("/admin/subscription-renewal");setRenewal(r);setRenewalDraft(r.requested);});
  const saveRenewal=()=>renewalAction.run(async()=>{const r=await api("/admin/subscription-renewal","PUT",{requested:renewalDraft});setRenewal(r);setRenewalDraft(r.requested);renewalAction.setMessage(r.requested?"Renewal preference saved. Choose a recurring plan and authorize payment.":"Auto renewal preference disabled.");});
  const [payments,setPayments]=useState([]),[paymentsLoaded,setPaymentsLoaded]=useState(false),[embedded,setEmbedded]=useState(null),[preparing,setPreparing]=useState(false),[clock,setClock]=useState(Date.now()),[monitorUntil,setMonitorUntil]=useState(0),[nextCheck,setNextCheck]=useState(0);
  const readPayments=async()=>{const rows=await api("/admin/subscription-payments");setPayments(rows);setPaymentsLoaded(true);return rows;};
  const read=async()=>setData(await api("/admin/plans"));
  const openCheckout=(result,expectedMode)=>{if(expectedMode&&result.checkoutMode!==expectedMode)throw Error("Checkout mode changed. Verify the existing session before continuing.");if(result.embedded){if(result.checkoutMode!=="embedded"||!validEmbeddedDescriptor(result.embedded,"safepay",result.id)||result.embedded.amount!==result.amount||result.embedded.currency!==result.currency||!result.embedded.shopperId)throw Error("Invalid secure payment session. Verify the existing payment.");setEmbedded({...result.embedded,providerName:result.providerName||result.embedded.providerName});setSelected(null);return;}if(result.checkoutMode==="embedded"||expectedMode==="embedded")throw Error("Secure embedded session unavailable. Verify the existing payment; no redirect was performed.");if(!trustedHostedUrl("safepay",result.checkoutUrl))throw Error("Unexpected checkout destination. Resume the existing payment instead.");location.assign(result.checkoutUrl);};
  const verify=async id=>{const result=await api("/admin/subscription-payments","POST",{action:"verify",id});await readPayments();await read();if(result.status==="paid"){a.setMessage("Payment verified. Your plan is active.");location.reload();}else if(["closed_unpaid","discarded_sandbox"].includes(result.status)){setEmbedded(null);setSelected(null);a.setMessage(result.status==="discarded_sandbox"?"Previous DEV sandbox session was cleared by Executive. Do not use its old checkout link. Select your plan again.":"Previous payment closed without capture. Select your plan again to use the current checkout mode.");}else a.setMessage(result.unstarted?"Safepay reports that payment has not started. The existing session is still open; do not start a duplicate payment.":"Payment confirmation pending. If you paid, do not pay again. We will keep checking while this screen is open.");};
  useEffect(()=>{let live=true;const id=new URLSearchParams(location.search).get("subscriptionPayment");api("/admin/subscription-payments").then(rows=>{if(!live)return;setPayments(rows);setPaymentsLoaded(true);if(id&&rows.some(r=>r.id===id)){const url=new URL(location.href);url.searchParams.delete("subscriptionPayment");history.replaceState(null,"",url.href);a.run(()=>verify(id));}}).catch(e=>{if(live)a.setMessage(e.message);});return()=>{live=false;};},[]);
  const verifyEmbedded=async()=>{const result=await api("/admin/subscription-payments","POST",{action:"verify",id:embedded.paymentId});await readPayments();return result;};
  const pending=payments.find(p=>["creating","pending","review"].includes(p.status));
  const currentMethod=data?.paymentMethods?.find(row=>row.kind===method);
  const modeChanged=!!pending?.configuredCheckoutMode&&pending.configuredCheckoutMode!==pending.checkoutMode;
  const isEmbedded=m=>m?.type==="api"&&m.checkoutMode==="embedded";
  const currentPlan=data?.currentPlan||{name:settings.plan,expiresAt:settings.expiresAt};
  const shownPlans=catalogMode?data?.plans?.filter(p=>["Launch","Momentum","Scale","Apex"].includes(p.name)):data?.plans;
  const preview=shownPlans?.find(p=>p.name===previewName)||shownPlans?.find(p=>p.name===currentPlan.name)||shownPlans?.[0];
  const repeatBlocked=p=>!!p&&(p.repeatPaymentBlocked===true||p.name===currentPlan.name&&!currentPlan.trialActive&&p.name!=="Trial"&&(!Number.isFinite(Date.parse(currentPlan.expiresAt||""))||Date.parse(currentPlan.expiresAt)>clock));
  const startTrial=p=>a.run(async()=>{if(!data?.trialEligible||!p.freeDays||pending||embedded)return;if(!confirm("Start "+p.name+" free for "+p.freeDays+" days? No payment is required."))return;await api("/admin/start-tier-trial","POST",{name:p.name});if(onActivated)await onActivated();else location.reload();});
  const purchaseDisabled=p=>!p||!p.permissions||p.name==="Trial"||p.fee==null||repeatBlocked(p)||a.busy||preparing||!paymentsLoaded||!!pending||!!embedded||!!renewalBlocked||!!data?.requestedPlan||!data?.paymentMethods?.length;
  const startCheckout=async(plan,m)=>{if(repeatBlocked(plan))throw Error("Your plan is active until expiry.");setPreparing(true);try{const result=await api("/admin/subscription-payments","POST",{action:"create",name:plan.name,fee:plan.fee,paymentMethod:m.kind,expectedCheckoutMode:m.checkoutMode==="embedded"?"embedded":"hosted"});openCheckout(result,m.checkoutMode==="embedded"?"embedded":"hosted");await readPayments().catch(()=>{});}catch(error){await readPayments().catch(()=>{});throw error;}finally{setPreparing(false);}};
  const recurringOptions=p=>(renewal?.options||[]).filter(o=>o.plan===p?.name);
  const choosePlan=p=>{if(purchaseDisabled(p))return;const choices=data?.paymentMethods||[],only=choices.length===1?choices[0]:null;setSelected(p);setRenewalDraft(false);setRenewalPlan("");setMethod(only?.kind||"");setReference("");if(isEmbedded(only)&&!recurringOptions(p).length)a.run(()=>startCheckout(p,only));};
  const chooseMethod=m=>{setMethod(m.kind);setReference("");if(isEmbedded(m)&&selected&&!pending&&!embedded&&!preparing&&!recurringOptions(selected).length)a.run(()=>startCheckout(selected,m));};
  const embeddedRef=useRef(null),previewRef=useRef(null);
  const inspectPlan=p=>{setPreviewName(p.name);if(!embedded&&!pending){setSelected(null);setReference("");}requestAnimationFrame(()=>previewRef.current?.scrollIntoView({block:"start",behavior:"smooth"}));};
  useEffect(()=>{if(embedded)embeddedRef.current?.scrollIntoView({block:"start",behavior:"smooth"});},[embedded]);
  useEffect(()=>{if(embedded&&payments.some(p=>p.id===embedded.paymentId&&["discarded_sandbox","closed_unpaid"].includes(p.status))){setEmbedded(null);setSelected(null);a.setMessage("Previous session closed. Select a plan again.");}},[payments,embedded]);
  useEffect(()=>{const t=setInterval(()=>setClock(Date.now()),1000);return()=>clearInterval(t);},[]);
  useEffect(()=>{if(!pending?.id||pending.status!=="pending"||pending.displayStatus==="ready_to_pay"||embedded)return;const now=Date.now();setMonitorUntil(now+600000);setNextCheck(now+30000);},[pending?.id,pending?.status,!!embedded]);
  useEffect(()=>{if(!pending?.id||pending.status!=="pending"||pending.displayStatus==="ready_to_pay"||embedded||a.busy||!nextCheck||clock<nextCheck||clock>=monitorUntil)return;setNextCheck(clock+30000);a.run(()=>verify(pending.id));},[clock,pending?.id,pending?.status,!!embedded,a.busy,nextCheck,monitorUntil]);
  useEffect(()=>{let live=true;async function load(){try{const d=await api("/admin/plans");if(live)setData(d);}catch(e){if(live)a.setMessage(e.message);}}
    load();const t=visiblePoll(()=>Promise.all([load(),readPayments()]),8000,{focus:true});
    return ()=>{live=false;t();};
  },[]);
  return <section className="panel"><h2>{catalogMode?"Find the right plan for your business":currentPlan.name || "Your plan"}</h2>
    <p>{settings.brand.name}{!settings.planSelectionRequired&&currentPlan.name?" · Current subscription: "+(["Launch","Momentum","Scale","Apex"].includes(currentPlan.name)?currentPlan.name:"Previous subscription"):""}{settings.planSelectionRequired?" · Choose a package to activate your workspace":currentPlan.trialActive?" · Free trial":""}{!settings.planSelectionRequired&&currentPlan.expiresAt && " · "+(Date.parse(currentPlan.expiresAt)<=clock?"Expired ":"Expires ")+new Date(currentPlan.expiresAt).toLocaleDateString()}</p>
    {renewalBlocked&&<section className="bzAutoRenewalPanel" aria-label="Existing recurring agreement"><p>Manage your existing recurring payment agreement. Cancel future charges before choosing another package.</p><Message text={renewalAction.message}/>{renewalBlocked&&<><p>{renewal.contract.plan} · {renewal.contract.providerName} · {renewal.contract.status}{renewal.contract.nextBillingAt?" · Next billing "+new Date(renewal.contract.nextBillingAt).toLocaleDateString():""}</p>{["Active","Pending","Payment failed","Paused"].includes(renewal.contract.status)&&renewal.contract.providerId&&<button type="button" className="secondary" disabled={renewalAction.busy} onClick={cancelRenewal}>Cancel auto renewal</button>}</>}<button type="button" className="secondary" disabled={renewalAction.busy} onClick={refreshRenewal}>Refresh renewal status</button></section>}
    <h3>Available plans</h3>{data?.requestedPlan && <p role="status">Awaiting payment verification and Executive activation · {data.requestedPlan} · {feeText(data.requestedFee)}{data.requestedPayment && " · "+data.requestedPayment.label+" · Ref: "+data.requestedPayment.reference}</p>}
    {catalogMode?<PlanShowcase plans={shownPlans} selectedName={preview?.name} currentPlan={currentPlan} onSelect={inspectPlan} trialEligible={data?.trialEligible} trialBusy={a.busy||!paymentsLoaded||!!pending||!!embedded||!!data?.requestedPlan} onTrial={startTrial}/>:<div className="merchantPlanCards" aria-label="Available plans">{data?.plans.map(p=><button type="button" key={p.name} aria-label={"View "+(p.name==="Trial"?"Free Trial":p.name)+" plan details"} aria-pressed={preview?.name===p.name} onClick={()=>inspectPlan(p)} className={"merchantPlanCard bzSelectablePlan "+(p.name===currentPlan.name&&(!currentPlan.expiresAt||Date.parse(currentPlan.expiresAt)>clock)?"merchantPlanActive":"")}><span className="merchantPlanCardHeading"><strong className="bzSelectablePlanName">{p.name==="Trial"?"Free Trial":p.name}</strong>{p.name===currentPlan.name&&(!currentPlan.expiresAt||Date.parse(currentPlan.expiresAt)>clock)&&<span className="merchantActiveStatus"><i aria-hidden="true"/>Active</span>}</span><PlanPrice plan={p}/><small>{p.days?p.days+" days":p.name==="Lifetime"?"No expiry":p.name==="Yearly"?"1 year":"1 month"}</small>{p.description&&<span className="bzSelectablePlanDescription">{p.description}</span>}
    <span className="bzPlanCardSelection"><span aria-hidden="true">{preview?.name===p.name?"●":"○"}</span> {preview?.name===p.name?"Selected":"View plan details"}</span>{repeatBlocked(p)&&<small>Already active · repeat payment locked</small>}</button>)}</div>}
    {preview&&<div ref={previewRef}><PlanFeatureDetails key={preview.name} plan={preview} plans={shownPlans} currentPlan={currentPlan} blocked={repeatBlocked(preview)} disabled={purchaseDisabled(preview)} onPay={()=>choosePlan(preview)}/></div>}
    {!data?.paymentMethods?.length && <p className="muted">Executive has not enabled a platform payment method yet. Plan payments will become available when configured.</p>}
    {embedded&&<div ref={embeddedRef} className="bzSubscriptionEmbeddedSession" style={{scrollMarginTop:24,marginTop:20}}><EmbeddedGateway session={embedded} label={"Pay PKR "+(embedded.amount/100).toLocaleString()} onStatus={verifyEmbedded} onCancelDraft={()=>a.run(async()=>{if(!confirm("Close this unsubmitted sandbox checkout?"))return;await api("/admin/subscription-payments","POST",{action:"cancelDraft",id:embedded.paymentId});setEmbedded(null);await readPayments();a.setMessage("Unsubmitted checkout closed.");})} onStart={async()=>{const r=await api("/admin/subscription-payments","POST",{action:"startEmbedded",id:embedded.paymentId,confirmPay:true});if(!r.started)throw Error("Payment already started.");await readPayments();}} onVerify={()=>{a.run(async()=>{setEmbedded(null);await verify(embedded.paymentId);});}}/></div>}
    {pending&&!embedded&&<SubscriptionPaymentCard pending={pending} modeChanged={modeChanged} clock={clock} monitorUntil={monitorUntil} nextCheck={nextCheck} busy={a.busy} amountLabel={feeText(pending.fee)} onVerify={()=>{const now=Date.now();setMonitorUntil(now+600000);setNextCheck(now+30000);a.run(()=>verify(pending.id));}} onResume={()=>a.run(async()=>openCheckout(await api("/admin/subscription-payments","POST",{action:"resume",id:pending.id}),pending.checkoutMode))}/>}
    {selected && !repeatBlocked(selected) && !embedded && !pending && <form className="planPaymentForm" onSubmit={e=>{e.preventDefault();a.run(async()=>{
      if(renewalDraft&&recurringOptions(selected).length)throw Error("Authorize the recurring payment using the recurring checkout button.");
      if(!currentMethod)throw Error("Select an available payment method.");
      if(currentMethod.type==="api"){await startCheckout(selected,currentMethod);return;}
      await api("/admin/plans","PUT",{name:selected.name,fee:selected.fee,paymentMethod:method,paymentReference:reference.trim()});
      await read();setSelected(null);setReference("");a.setMessage("Payment reference submitted. Your plan activates after Executive confirms the payment.");
    });}}>
      <h3>Pay for {selected.name} · {feeText(selected.fee)}</h3>
      {recurringOptions(selected).length>0&&<section className="bzAutoRenewalPanel" aria-label="Auto renewal"><label className="check"><input type="checkbox" checked={renewalDraft} disabled={renewalAction.busy||preparing} onChange={e=>{setRenewalDraft(e.target.checked);setRenewalPlan("");}}/> Auto Renewal</label><p>Optional recurring billing. The first payment is charged at authorization.</p>{renewalDraft&&<><label>Recurring payment gateway<select value={renewalPlan} onChange={e=>setRenewalPlan(e.target.value)}><option value="">Choose gateway</option>{recurringOptions(selected).map(o=><option key={o.providerId+"|"+o.plan} value={o.providerId+"|"+o.plan}>{o.providerName} · {o.currency} {o.fee.toLocaleString()}</option>)}</select></label><button type="button" className="cta" disabled={!chosenRenewal||renewalAction.busy||!!pending||!!embedded} onClick={startRenewal}>Authorize recurring payment</button></>}<Message text={renewalAction.message}/></section>}
      <fieldset className="bzPaymentChoices" disabled={a.busy||preparing||renewalDraft&&recurringOptions(selected).length>0}><legend>Payment method</legend>{data.paymentMethods?.map(row=><label className="bzPaymentChoice" key={row.kind} data-selected={row.kind===method}><input type="radio" name="subscription-payment-method" required checked={row.kind===method} onChange={()=>chooseMethod(row)}/><PaymentIdentity adapterId={row.adapterId||(!row.providerId?row.kind:undefined)} label={row.label}/></label>)}</fieldset>
      {(() => {const current=data.paymentMethods?.find(row=>row.kind===method);return current && <div className="planPaymentInstructions">
        {current.type==="api"?<p>{current.checkoutMode==="embedded"?(preparing?"Opening secure card fields on this page…":"Secure card fields will appear on this page. Use Open secure card fields to retry preparation if needed."):"You will be redirected to the secure payment page."} Sandbox only. Your plan activates after verified capture.</p>:(current.kind==="card"||current.type==="hosted") ? <a className="cta" href={current.checkoutUrl} target="_blank" rel="noreferrer noopener">Open secure card checkout ↗</a>
          : <p><strong>{current.accountName}</strong><span>{current.accountNumber}</span></p>}
        {current.instructions && <p>{current.instructions}</p>}
      </div>;})()}
      {currentMethod&&currentMethod.type!=="api"&&<label>Transaction / payment reference<input required minLength="4" maxLength="120" value={reference} onChange={e=>setReference(e.target.value)} placeholder="Enter the provider transaction ID"/></label>}
      <div className="businessTemplateActions"><button className="cta" disabled={a.busy||!!pending||!currentMethod||renewalDraft&&recurringOptions(selected).length>0}>{preparing?"Opening secure card fields…":currentMethod?.type==="api"?(currentMethod.checkoutMode==="embedded"?"Open secure card fields":"Pay securely (Sandbox)"):"Send for payment verification"}</button>
        <button type="button" className="secondary" disabled={a.busy||preparing} onClick={()=>setSelected(null)}>Cancel</button></div>
      <small>Never enter your card number or CVV here. {currentMethod?.type==="api"?"Buildzy verifies the provider capture before activating the plan.":"Executive verifies manual payments before changing the plan."}</small>
    </form>}
    <Message text={a.message}/></section>;
}
