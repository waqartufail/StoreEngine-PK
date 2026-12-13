import PaymentIdentity from "./PaymentIdentity";
import React from "react";
import {AlertTriangle,Clock3,CreditCard,RefreshCw,ShieldCheck,Timer,ArrowRight} from "lucide-react";
import "./subscriptionPaymentCard.css";

const duration=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");};
const modeName=mode=>mode==="embedded"?"Embedded":"Hosted";
export default function SubscriptionPaymentCard({pending,modeChanged,clock,monitorUntil,nextCheck,busy,amountLabel,onVerify,onResume}){
 const draft=pending.displayStatus==="ready_to_pay",isPending=pending.status==="pending",monitoring=!draft&&monitorUntil>clock;
 const tokenDeadline=Date.parse(pending.hostedTokenExpiresAt||"");
 const statusTitle=draft?"Ready to pay — not submitted":pending.capturePresent?"Capture reported — verification required":pending.unstarted?"Payment not started":"Awaiting payment confirmation";
 const tokenLabel=Number.isFinite(tokenDeadline)?tokenDeadline>clock?duration(tokenDeadline-clock)+" remaining":"Expired — closure unconfirmed":"Unknown — closure unconfirmed";
 return <section className="panel bzSubscriptionPayment" aria-labelledby="bz-subscription-payment-title">
  <header className="bzSubscriptionHeader">
   <div className="bzSubscriptionIdentity"><span className="bzSubscriptionIcon"><CreditCard size={24} aria-hidden="true"/></span><div><p className="bzSubscriptionEyebrow">Subscription payment</p><h3 id="bz-subscription-payment-title">{pending.plan} plan</h3></div></div>
   <div className="bzSubscriptionSummary"><span className="bzSubscriptionStatus"><i aria-hidden="true"/>{draft?"Ready to pay":isPending?"Pending":pending.status==="creating"?"Preparing":"Review required"}</span><strong>{amountLabel}</strong></div>
  </header>
  <div className="bzSubscriptionMeta"><PaymentIdentity adapterId={pending.adapterId||"safepay"} label={pending.providerName||"Safepay"} size="medium"/><span>{pending.environment}</span><span>{modeName(pending.checkoutMode)} checkout</span></div>
  {modeChanged&&<div className="bzSubscriptionWarning" role="alert"><AlertTriangle size={20} aria-hidden="true"/><div><strong>Checkout mode changed: {modeName(pending.checkoutMode)} to {modeName(pending.configuredCheckoutMode)}</strong><p>The old session must be confirmed cancelled or expired before a new payment can begin. If the old checkout is still open, cancel it there and verify again.</p></div></div>}
  {isPending?<><div className="bzSubscriptionState">
   <div className="bzSubscriptionStateHeading"><span className="bzSubscriptionStateIcon"><ShieldCheck size={22} aria-hidden="true"/></span><div><h4>{statusTitle}</h4><p>Payment status from {pending.providerName||"Safepay"}</p></div></div>
   <dl className="bzSubscriptionDetails">
    <div><dt>Gateway status</dt><dd>{pending.providerState||"Not checked yet"}</dd></div>
    <div><dt>Next action</dt><dd>{pending.nextAction||"Not reported"}</dd></div>
    <div><dt>Last checked</dt><dd>{pending.lastCheckedAt?new Date(pending.lastCheckedAt).toLocaleString():"Not checked yet"}</dd></div>
    {pending.checkoutMode==="hosted"&&<div><dt>Hosted token expiry</dt><dd>{tokenLabel}</dd></div>}
   </dl>
   {!draft&&<><div className="bzSubscriptionTimers">
    <div className="bzSubscriptionTimer"><Clock3 size={19} aria-hidden="true"/><div><span>Next automatic verification</span><strong>{monitoring?busy?"Checking…":duration(nextCheck-clock):"Paused"}</strong></div></div>
    <div className="bzSubscriptionTimer"><Timer size={19} aria-hidden="true"/><div><span>Monitoring remaining</span><strong>{monitoring?duration(monitorUntil-clock):"00:00"}</strong></div></div>
   </div>
   <progress className="bzSubscriptionProgress" aria-label="Automatic monitoring time remaining" max={600000} value={Math.max(0,Math.min(600000,monitorUntil-clock))}/>
   <p className="bzSubscriptionHelp">{!monitoring?"Automatic monitoring has ended. Use Verify payment to check again. ":""}If you have already paid, do not pay again. If not, a new payment is available only after Safepay confirms cancellation or expiry. Token expiry alone does not close the transaction.</p></>}{draft&&<p className="bzSubscriptionHelp">Secure fields were prepared only. Payment has not been submitted. Resume checkout to enter details and click Pay.</p>}
  </div>
  <footer className="bzSubscriptionActions"><button type="button" className="cta" disabled={busy} onClick={onVerify}><RefreshCw size={18} aria-hidden="true"/>{busy?"Checking…":"Verify payment"}</button>{!modeChanged&&!pending.embeddedSubmitted&&<button type="button" className="secondary" disabled={busy} onClick={onResume}>{pending.checkoutMode==="embedded"?"Resume secure card fields":"Resume checkout"}<ArrowRight size={17} aria-hidden="true"/></button>}</footer>
  </>:<p className="bzSubscriptionHelp">Contact Executive for review. Do not start another payment.</p>}
 </section>;
}
