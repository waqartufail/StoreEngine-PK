import React, { useEffect, useState } from "react";
import { api, Message, useAction } from "./ui";

const TYPES = ["easypaisa", "jazzcash", "bank", "card"];
const LABELS = { easypaisa: "Easypaisa", jazzcash: "JazzCash", bank: "Bank transfer", card: "Card payment" };

export default function ExecutivePaymentMethods() {
  const [rows, setRows] = useState(null);
  const a = useAction();
  const read = async () => setRows(await api("/owner/payment-methods"));
  useEffect(() => { a.run(read); }, []);
  const change = (kind, key, value) => setRows(old => old.map(row =>
    row.kind === kind ? { ...row, [key]: value } : row));
  const save = event => {
    event.preventDefault();
    a.run(async () => {
      await api("/owner/payment-methods", "PUT", { methods: rows });
      await read();
      a.setMessage("Payment methods saved. Enabled methods now appear when stores choose a paid plan.");
    });
  };
  return <section className="panel execPaymentPanel">
    <h2>Platform payment methods</h2>
    <p>Enable payment destinations for subscription fees. Merchants choose one, pay outside StoreEngine, and submit a transaction reference. Verify the payment before activating their plan.</p>
    <Message text={a.message}/>
    {!rows && <p>Loading payment methods…</p>}
    {rows && <form className="form" onSubmit={save}>
      <div className="execPaymentGrid">
        {TYPES.map(kind => {
          const item = rows.find(row => row.kind === kind);
          if (!item) return null;
          return <fieldset className="execPaymentCard" key={kind}>
            <legend>{LABELS[kind]}</legend>
            <label className="check execPaymentEnabled"><input type="checkbox" checked={item.enabled} onChange={e => change(kind, "enabled", e.target.checked)}/> Enable {LABELS[kind]}</label>
            <label>Display label<input maxLength="60" required value={item.label} onChange={e => change(kind, "label", e.target.value)}/></label>
            {kind === "card" ? <label>Hosted HTTPS checkout URL<input type="url" maxLength="2048" placeholder="https://your-approved-gateway.example/pay" required={item.enabled}
              value={item.checkoutUrl} onChange={e => change(kind, "checkoutUrl", e.target.value.trim())}/></label> : <>
              <label>Account holder<input maxLength="90" required={item.enabled} value={item.accountName} onChange={e => change(kind, "accountName", e.target.value)}/></label>
              <label>{kind === "bank" ? "IBAN / account number" : "Wallet number"}<input maxLength="90" required={item.enabled} value={item.accountNumber} onChange={e => change(kind, "accountNumber", e.target.value)}/></label>
            </>}
            <label>Payment instructions<textarea rows="3" maxLength="400" value={item.instructions} onChange={e => change(kind, "instructions", e.target.value)}/></label>
          </fieldset>;
        })}
      </div>
      <p className="muted">Card payments must use your gateway's hosted payment page. Do not enter card numbers, CVVs or secret API keys here. Activation requires Executive payment verification; no automatic payment confirmation is claimed.</p>
      <button className="cta" type="submit" disabled={a.busy}>{a.busy ? "Saving…" : "Save payment methods"}</button>
    </form>}
  </section>;
}
