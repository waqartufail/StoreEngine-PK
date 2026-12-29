import React from "react";
export function downloadInvoice(order,storeName,slug){
 const line=value=>String(value??"").replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g," ").trim();
 const amount=value=>"PKR "+Number(value??0).toFixed(2);
 const rows=[
   line(storeName)+" ("+line(slug)+")",
   "Order invoice #"+line(order.orderNumber||order.id),
   line(order.createdAt),
   "Order status: "+line(order.status||"Pending"),
   "Payment method: "+line(order.paymentMethod),"",
   ...order.items.map(item=>[line(item.productName),line(item.variantLabel),line(item.quantity)+" x "+amount(item.unitPrice),amount(item.quantity*item.unitPrice)].filter(Boolean).join(" | ")),
   "","Subtotal: "+amount(order.subtotal),
   "Coupon discount: "+amount(order.couponDiscount),
   "Newsletter discount: "+amount(order.newsletterDiscount),
   "Points redeemed: "+line(order.loyaltyPoints??0),
   "Loyalty discount: "+amount(order.loyaltyDiscount),
   "Shipping: "+amount(order.shipping),"Tax: "+amount(order.tax),
   "Order total: "+amount(order.total),"Gift card applied: "+amount(order.giftCardAmount),
   "","This order summary is not proof of payment."
 ];
 const link=document.createElement("a");
 link.href=URL.createObjectURL(new Blob([rows.join("\r\n")],{type:"text/plain;charset=utf-8"}));
 link.download="invoice-"+String(order.id).replace(/[^a-z0-9_-]/gi,"")+".txt";
 link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
export default function JourneyReceipt({receipt:r,storeName,slug,config:c,fmt,t,customerAccount,onAccount,onSignIn,onClose}){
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
 <div className="bzReceiptActions">{slug&&storeName&&r.items?.length>0&&Number.isFinite(r.total)&&<button type="button" className="secondary" onClick={()=>downloadInvoice(r,storeName,slug)}>{t("Download invoice")}</button>}{p.account&&!customerAccount&&<button type="button" className="secondary" onClick={onSignIn}>Sign in or create an account</button>}
 <button type="button" className="cta" onClick={onClose}>{p.continue?t("Continue shopping"):t("Close")}</button></div>
 </section>;
}