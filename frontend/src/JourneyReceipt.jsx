import React from "react";
export default function JourneyReceipt({receipt:r,config:c,fmt,t,customerAccount,onAccount,onSignIn,onClose}){
 const p=c.parts;
 return <section className="panel thankYou bzJourneyReceipt" role="status" data-section="receipt">
 {p.icon&&<span className="bzReceiptSuccess" aria-hidden="true">✓</span>}
 <span className="eyebrow">Order confirmation</span><h1>{c.heading||t("Thank you for your order!")}</h1><p>{c.message||t("Your order has been placed.")}</p>
 <p className="orderNumber">{t("Order number")}<strong>#{r.orderNumber||r.id}</strong></p>
 {p.date&&r.createdAt&&<p>{new Date(r.createdAt).toLocaleString()}</p>}
 {p.status&&<p>Status: {r.status||"Pending"}</p>}
 {p.items&&r.items?.map((i,n)=><div className="row" key={n}><span>{i.productName} × {i.quantity}</span><b>{fmt(i.unitPrice*i.quantity)}</b></div>)}
 {p.address&&<p>{r.address}, {r.city}</p>}
 {p.summary&&<div className="totals">{[["Subtotal",r.subtotal],["Coupon discount",r.couponDiscount],["Newsletter discount",r.newsletterDiscount],["Shipping",r.shipping],["Tax",r.tax],["Total",r.total],["Gift card paid",r.giftCardAmount]].filter(([k,v])=>v!==undefined&&(v!==0||["Total","Subtotal","Shipping"].includes(k))).map(([k,v])=><p key={k}>{t(k)}<b>{fmt(v)}</b></p>)}<p>{t("Payment method")}<b>{r.paymentMethod}</b></p></div>}
 {p.tracking&&r.trackingCode&&<div className="form"><label>Private tracking code<input readOnly value={r.trackingCode}/></label><small>Keep this code private. Tracking reference: {r.id}</small><button type="button" className="secondary bzReceiptTrack" onClick={onAccount}>Track order</button></div>}
 <div className="bzReceiptActions">{p.account&&!customerAccount&&<button type="button" className="secondary" onClick={onSignIn}>Sign in or create an account</button>}
 <button type="button" className="cta" onClick={onClose}>{p.continue?t("Continue shopping"):t("Close")}</button></div>
 </section>;
}