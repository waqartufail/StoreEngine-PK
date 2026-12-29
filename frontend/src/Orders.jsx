import {visiblePoll} from "../local/polling.mjs";
import {fraudHeld} from "../../checkout-service/fraudRisk.mjs";
import {orderSourceLabel,socialOrderTotals} from "../../checkout-service/socialAttribution.mjs";
import NetSize from "./NetSize";
import ManualOrders from "./ManualOrders";
import OrderReturns from "./OrderReturns";
import {downloadInvoice,printOrderDocument} from "./OrderDocuments";
import { link, local } from "./navigation";
import React, { useState, useEffect } from "react";
import {
  api,
  Field,
  Select,
  Message,
  money,
  dayLocal,
  statuses,
  useAction,
} from "./ui";
const empty = { number: "", product: "", from: "", to: "", status: "All", source:"All" };
function confirmStatus(order,status) {
  if(status !== "Cancelled" || order.status === "Cancelled") return true;
  const shipped = ["Shipped","Delivered"].includes(order.status) || ["Booked","Sending","Queued","Review"].includes(order.booking);
  return window.confirm(shipped
    ? "Cancel this order and restore its product quantities? Confirm that any dispatched goods have been physically returned or are available for resale. Courier cancellation and payment refunds must be handled separately."
    : "Cancel this order and return its product quantities to stock? Cancellation cannot be undone. Any payment refund must be handled separately.");
}
function InventoryRestoration({order}) {
  if(order.status !== "Cancelled") return null;
  if(!order.inventoryRestoredAt) return <small>Previously cancelled — inventory restoration not recorded; review stock manually.</small>;
  const restored=(order.inventoryRestored || []).reduce((n,x)=>n+x.quantity,0);
  const missing=(order.inventoryRestoreMissing || []).reduce((n,x)=>n+x.quantity,0);
  return <small role="status">Restored to stock: {restored} unit{restored===1?"":"s"}.{missing>0 && " "+missing+" unit(s) belong to deleted products; review inventory manually."}</small>;
}
export function Orders({ orders, reload }) {
  const [f, set] = useState(empty);
  const [selected,setSelected]=useState([]),[bulkStatus,setBulkStatus]=useState("Confirmed");
  const a = useAction();
  const change = (k, v) => set({ ...f, [k]: v });
  const filtered = orders.filter(
    (o) =>
      String(o.id).includes(f.number.replace(/^#/, "")) &&
      o.items.some((i) =>
        i.productName.toLowerCase().includes(f.product.toLowerCase()),
      ) &&
      (!f.from || dayLocal(o.createdAt) >= f.from) &&
      (!f.to || dayLocal(o.createdAt) <= f.to) &&
      (f.status === "All" || o.status === f.status) && (f.source==="All"||orderSourceLabel(o)===f.source),
  );
  return (
    <section className="panel">
      <h3>
        Orders Status ({filtered.length} / {orders.length})
      </h3>
      <Message text={a.message} />
      <div className="adminFilters">
        {[
          ["number", "Order No", "text"],
          ["product", "Product", "text"],
          ["from", "From date", "date"],
          ["to", "To date", "date"],
        ].map(([k, l, t]) => (
          <Field
            key={k}
            label={l}
            type={t}
            value={f[k]}
            onChange={(e) => change(k, e.target.value)}
          />
        ))}
        <Select
          label="Status"
          values={["All", ...statuses]}
          value={f.status}
          onChange={(e) => change("status", e.target.value)}
        />
        <Select label="Order source" values={["All","Facebook","Instagram","Meta (unspecified)","Direct / unknown","Manual"]} value={f.source} onChange={e=>change("source",e.target.value)}/>
        <button className="cta" onClick={() => set(empty)}>
          Clear filters
        </button>
      </div>
      <details className="panel"><summary>Order source report (current filters)</summary><div className="bzGrowthTableScroll"><table className="bzGrowthTable"><thead><tr><th>Source</th><th>Orders</th><th>Non-cancelled</th><th>Non-cancelled order value (PKR)</th></tr></thead><tbody>{Object.entries(socialOrderTotals(filtered)).map(([source,r])=><tr key={source}><td>{source}</td><td>{r.orders}</td><td>{r.activeOrders}</td><td>{money(r.gross)}</td></tr>)}</tbody></table></div><small>Client-reported attribution; order value is not verified revenue or net of refunds.</small></details>
      <div className="orderBulkActions"><label className="check"><input type="checkbox" checked={filtered.length>0&&filtered.filter(o=>o.status!=="Cancelled").every(o=>selected.includes(o.id))} onChange={e=>setSelected(e.target.checked?filtered.filter(o=>o.status!=="Cancelled").slice(0,50).map(o=>o.id):[])}/> Select visible (max 50)</label><Select label="Bulk status" values={["Confirmed","Processing","Shipped","Delivered"]} value={bulkStatus} onChange={e=>setBulkStatus(e.target.value)}/><button className="cta" disabled={a.busy||!selected.length} onClick={()=>confirm("Update "+selected.length+" selected orders?")&&a.run(async()=>{await api("/admin/orders/bulk","POST",{ids:selected,status:bulkStatus});setSelected([]);await reload();})}>Update selected ({selected.length})</button></div>
      {filtered.map((o) => (
        <div className="row orderStatusRow" key={o.id}>
          <input type="checkbox" aria-label={"Select order "+o.id} disabled={o.status==="Cancelled"||(!selected.includes(o.id)&&selected.length>=50)} checked={selected.includes(o.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,o.id]:old.filter(id=>id!==o.id))}/>
          <div className="orderStatusInfo">
            <a className="orderLink" href={link("/admin/orders/" + o.id)}>
              Order #{o.id} · {o.customerName}
            </a>
            <small>
              {new Date(o.createdAt).toLocaleString()} · {o.city} ·{" "}
              {o.paymentMethod} · {money(o.total)} · {orderSourceLabel(o)}
            </small>
            <small>
              {o.items
                .map((x) => x.productName + " × " + x.quantity)
                .join(", ")}
            </small>
            {o.socialAttribution?.campaign&&<small>Campaign: {o.socialAttribution.campaign}</small>}<InventoryRestoration order={o}/>
          </div>
          <select
            aria-label={"Status for order " + o.id}
            value={o.status}
            disabled={a.busy || o.status==="Cancelled"}
            onChange={(e) => {
              const status=e.target.value;
              if(!confirmStatus(o,status))return;
              a.run(async () => {
                await api("/admin/orders/" + o.id + "/status", "PATCH", {status});
                await reload();
              });
            }}
          >
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      ))}
      {!filtered.length && (
        <p className="muted">No orders match these filters.</p>
      )}
    </section>
  );
}
export function Detail({ id, settings }) {
  const [o, set] = useState(null),
    [tracking, track] = useState("");
  const [editing,setEditing]=useState(false);
  const a = useAction();
  const path = "/admin/orders/" + id;
  const load = async () => set(await api(path));
  useEffect(() => {
    a.run(load);
  }, [id]);
  useEffect(() => {
    if (!["Queued", "Sending"].includes(o?.booking)) return;
    const timer = visiblePoll(
      () => load().catch((e) => a.setMessage(e.message)),
      4000,
    );
    return () => timer();
  }, [o?.booking, id]);
  const action = (url, body, method = "POST") =>
    a.run(async () => {
      await api(path + "/" + url, method, body);
      await load();
    });
  const review =
    o?.booking === "Review" ||
    (o?.booking === "Sending" &&
      Date.now() - Date.parse(o.bookingStarted) > 120000);
  const digits = o?.phone.replace(/\D/g, "").replace(/^0/, "92");
  return (
    <>
      <a href={link("/admin#orders")}>← All orders</a>
      <Message text={a.message} />
      {o && (
        <>
          <h1>Order #{o.id}</h1>{o.pos&&<p role="status">Retail POS receipt — use Point of Sale for returns and payment reconciliation.</p>}{o.fraudRisk&&<section className="panel" role="status"><h3>Fraud screening: {o.fraudRisk.level} · {o.fraudRisk.status}</h3><p>Risk score {o.fraudRisk.score}/100. {fraudHeld(o)?"Fulfillment blocked — review in Order Management → Fraud Detection & Review.":"Risk screening is not proof of fraud."}</p></section>}
          <section className="panel"><h3>Order documents</h3><div className="orderDocumentActions"><button className="cta" onClick={()=>a.run(async()=>downloadInvoice(o,settings.brand,settings.config))}>Download invoice PDF</button><button className="secondary" onClick={()=>a.run(async()=>printOrderDocument(o,settings.brand,false,settings.config))}>Print invoice</button>{!fraudHeld(o)&&o.status!=="Cancelled"&&o.items.some(i=>i.productType!=="digital")&&<button className="secondary" onClick={()=>a.run(async()=>printOrderDocument(o,settings.brand,true,settings.config))}>Print shipping label</button>}</div></section>
          <div className="authGrid">
            <section className="panel">
              <h3>Delivery</h3>
              <p>
                {o.customerName}
                <br />
                {o.phone}
                <br />
                {o.address}
                <br />
                {o.city}
              </p>
              <p>{new Date(o.createdAt).toLocaleString()}</p>
              <Select
                label="Order status"
                value={o.status}
                values={o.status==="Cancelled"?["Cancelled"]:statuses}
                disabled={a.busy || o.status==="Cancelled"}
                onChange={(e) => {
                  const status=e.target.value;
                  if(confirmStatus(o,status))action("status",{status},"PATCH");
                }}
              />
              <InventoryRestoration order={o}/>
            </section>
            <section className="panel">
              <h3>Payment</h3>
              <p>
                {o.paymentMethod} ·{" "}
                {o.isCod
                  ? "Collect on delivery"
                  : o.paymentVerified
                    ? "Verified by admin"
                    : "Awaiting verification"}
              </p>
              {o.paymentReference && <p>Reference {o.paymentReference}</p>}
              {!o.isCod && !o.paymentVerified && (
                <button
                  className="secondary"
                  disabled={a.busy}
                  onClick={() =>
                    confirm(
                      "Have you verified receipt with the payment provider?",
                    ) && action("verify-payment")
                  }
                >
                  Mark payment verified
                </button>
              )}
            </section>
          </div>
          <section className="panel">
            <h3>Items</h3>
            {o.items.map((i) => (
              <div className="row" key={i.id}>
                <div>
                  <b>{i.productName}</b>
                  <NetSize product={i} />
                  <small>
                    {i.quantity} × {money(i.unitPrice)}{" "}
                    {i.promoLabel &&
                      "· " +
                        i.promoLabel +
                        " (list " +
                        money(i.listPrice) +
                        ")"}
                  </small>
                </div>
                <b>{money(i.quantity * i.unitPrice)}</b>
              </div>
            ))}
            <div className="totals">
              <p>
                Subtotal <b>{money(o.subtotal)}</b>
              </p>
              {o.couponDiscount > 0 && <p>Coupon discount ({o.couponCode}) <b>−{money(o.couponDiscount)}</b></p>}
              {o.newsletterDiscount > 0 && (
                <p>
                  Newsletter discount <b>−{money(o.newsletterDiscount)}</b>
                </p>
              )}
              <p>
                Shipping <b>{money(o.shipping)}</b>
              </p>
              <p>
                Total <b>{money(o.total)}</b>
              </p>
            </div>
          </section>
          {["Pending","Confirmed","Processing"].includes(o.status)&&!o.paymentVerified&&!o.refunds?.length&&!o.returns?.length&&["Unbooked","Not required"].includes(o.booking)&&!o.digitalFulfilled&&<section className="panel form"><h3>Edit order</h3><form className="form orderReturnGrid" key={o.updatedAt||o.createdAt} onSubmit={e=>{e.preventDefault();action("edit",{...Object.fromEntries(new FormData(e.currentTarget)),city:o.city,revision:o.updatedAt||o.createdAt},"PATCH");}}>{["customerName","phone","address"].map((k,i)=><Field key={k} name={k} label={["Customer name","Phone","Delivery address"][i]} defaultValue={o[k]} required/>)}<button className="cta" disabled={a.busy}>Save delivery details</button></form>{o.isCod&&!o.couponDiscount&&!o.newsletterDiscount&&<><button className="secondary" onClick={()=>setEditing(!editing)}>{editing?"Close item editor":"Edit items and shipping"}</button>{editing&&<ManualOrders settings={settings} order={o} onSaved={async()=>{setEditing(false);await load();}}/>}</>}</section>}
          <OrderReturns key={o.id} order={o} reload={load}/>
          {o.items.some(i=>i.productType==="digital")&&<section className="panel form"><h3>Digital fulfillment</h3><p>{o.digitalFulfilled?"Delivered manually":o.paymentVerified?"Payment verified — send the digital file or access to the customer.":"Verify payment before delivering digital items."}</p><button className="cta" disabled={a.busy||fraudHeld(o)||!o.paymentVerified||o.digitalFulfilled||o.status==="Cancelled"} onClick={()=>confirm("Confirm digital items have been sent to the customer?")&&action("digital-fulfilled",{},"PATCH")}>Mark digital items delivered</button></section>}
          {o.items.some(i=>i.productType!=="digital")&&<section className="panel form">
            <h3>Shipment</h3>
            <p>
              {o.courier || "Unassigned"} · {o.booking}
              {o.tracking && " · " + o.tracking}
            </p>
            {o.courierStatus&&<p>Courier status: {o.courierStatus} · {o.courierCheckedAt?new Date(o.courierCheckedAt).toLocaleString():""}</p>}{o.courierTrackingError&&<small>{o.courierTrackingError}</small>}{!local&&["postex","dhl","dhl express"].includes(String(o.courier||"").toLowerCase())&&o.booking==="Booked"&&o.tracking&&<button type="button" className="secondary" disabled={a.busy} onClick={()=>action("sync-tracking",{})}>Sync courier tracking</button>}
            {local && o.courier === "PostEx" && (
              <small>
                Live PostEx booking is available in the server edition. You can
                record a tracking number below.
              </small>
            )}
            {!local && o.courier === "PostEx" && o.booking === "Unbooked" && (
              <button
                className="cta"
                disabled={
                  a.busy ||
                  (!o.isCod && !o.paymentVerified) || o.gatewayPayment?.environment==="sandbox" || o.country&&o.country!=="PK" ||
                  ["Delivered", "Cancelled"].includes(o.status)
                }
                onClick={() =>
                  confirm("Submit this shipment to PostEx?") && action("book")
                }
              >
                Book with PostEx
              </button>
            )}
            {(review || o.booking === "Unbooked") && (
              <>
                <Field
                  label="Verified courier tracking number"
                  value={tracking}
                  onChange={(e) => track(e.target.value)}
                />
                <button
                  className="secondary"
                  disabled={a.busy || !tracking.trim()}
                  onClick={() =>
                    action("tracking", { tracking, confirmUnbooked: false })
                  }
                >
                  Save tracking number
                </button>
              </>
            )}
            {review && (
              <>
                <p>
                  Check the merchant portal for reference NW-{settings.id}-
                  {o.id} before retrying.
                </p>
                <button
                  className="secondary"
                  onClick={() =>
                    confirm(
                      "Has the courier confirmed this shipment was never booked?",
                    ) &&
                    action("tracking", { tracking: "", confirmUnbooked: true })
                  }
                >
                  Confirm no booking exists
                </button>
              </>
            )}
            {settings.config.whatsApp.enabled && (
              <a
                href={
                  "https://wa.me/" +
                  digits +
                  "?text=" +
                  encodeURIComponent(
                    settings.brand.name +
                      " confirms order #" +
                      o.id +
                      " for " +
                      money(o.total) +
                      ".",
                  )
                }
                target="_blank"
                rel="noreferrer"
              >
                Open WhatsApp confirmation
              </a>
            )}
          </section>}
        </>
      )}
    </>
  );
}
