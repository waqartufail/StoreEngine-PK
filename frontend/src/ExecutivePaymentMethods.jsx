import PaymentIdentity from "./PaymentIdentity";
import RecurringGatewayConfig from "./RecurringGatewayConfig";
import React, { useEffect, useState } from "react";
import { api, Message, useAction } from "./ui";

const TYPES = ["easypaisa", "jazzcash", "bank", "card"];
const LABELS = { easypaisa: "Easypaisa", jazzcash: "JazzCash", bank: "Bank transfer", card: "Card payment" };

export default function ExecutivePaymentMethods() {
  const [rows, setRows] = useState(null), [saved,setSaved]=useState(null),[markets,M]=useState([]);
  const a = useAction();
  const read = async () => {const [data,regions]=await Promise.all([api("/owner/payment-methods"),api("/owner/global-markets")]);M(regions);setRows(data);setSaved(data);};
  useEffect(() => { a.run(read); }, []);
  useEffect(()=>{const refresh=()=>{if(JSON.stringify(saved)===JSON.stringify(rows))a.run(read);};window.addEventListener("buildzy-payment-providers",refresh);return()=>window.removeEventListener("buildzy-payment-providers",refresh);},[saved,rows]);
  const change = (kind, key, value) => setRows(old => old.map(row =>
    row.kind === kind ? { ...row, [key]: value } : row));
  const save = event => {
    event.preventDefault();
    a.run(async () => {
      await api("/owner/payment-methods", "PUT", { methods: rows });
      await read();
      a.setMessage("Payment methods saved. Enabled methods appear only for the matching registered business country.");
    });
  };
  return <section className="panel execPaymentPanel">
    <h2>Platform payment methods</h2>
    <p>Enable payment destinations for subscription fees. Verified API gateways generate checkout sessions automatically. Manual and static hosted methods require Executive verification.</p>
    <Message text={a.message}/>{saved&&<p role="status">{saved.filter(m=>m.enabled).length} of {saved.length} saved payment methods enabled · {JSON.stringify(saved)!==JSON.stringify(rows)?"Unsaved changes":"Configuration saved"}</p>}
    {!rows && <p>Loading payment methods…</p>}
    {rows && <form className="form" onSubmit={save}>
      <div className="actions"><button type="button" className="secondary" disabled={a.busy||JSON.stringify(saved)!==JSON.stringify(rows)} onClick={()=>a.run(read)}>Refresh configured gateways</button><button type="button" className="secondary" disabled={rows.length>=40} onClick={()=>setRows(old=>[...old,{kind:"custom-"+crypto.randomUUID(),type:"manual",enabled:false,label:"New payment method",country:"PK",accountName:"",accountNumber:"",checkoutUrl:"",instructions:""}])}>+ Add payment method</button></div><p>Configured gateways automatically appear below with their saved names. Enable each separately. Supported API gateways require a verified connection and do not need a hosted payment link.</p><div className="execPaymentGrid">
        {rows.map(row => row.kind).map(kind => {
          const item = rows.find(row => row.kind === kind);
          if (!item) return null;
          return <fieldset className="execPaymentCard" key={kind}>
            <legend><PaymentIdentity adapterId={item.adapterId||(!item.providerId?kind:undefined)} label={LABELS[kind]||item.label}/> · {item.enabled?"Enabled":"Disabled"}</legend>{item.providerId&&<p className="muted">Configured gateway · Subscription payment destination</p>}{item.type==="api"&&<p role="status">{!item.apiReady?"Connection verification required":item.apiRuntimeReady===false?"API checkout unavailable in this environment":"Connection verified · Automatic API checkout (Sandbox)"}</p>}{!TYPES.includes(kind)&&item.type!=="api"&&<><label>Payment type<select value={item.type} onChange={e=>change(kind,"type",e.target.value)}><option value="manual">Manual / bank / wallet</option><option value="hosted">Hosted payment link</option></select></label>{!item.providerId&&<button type="button" className="remove" onClick={()=>{if(confirm("Remove this payment method? Existing submitted references remain recorded."))setRows(old=>old.filter(r=>r.kind!==kind));}}>Remove custom method</button>}</>}
            <label className="check execPaymentEnabled"><input type="checkbox" checked={item.enabled} disabled={item.type==="api"&&(!item.apiReady||item.apiRuntimeReady===false)&&!item.enabled} onChange={e => change(kind, "enabled", e.target.checked)}/> Enable {LABELS[kind]||item.label}</label>
            <label>Business country<select value={item.country||"PK"} onChange={e=>change(kind,"country",e.target.value)}>{markets.map(m=><option key={m.country} value={m.country}>{m.name} — {m.currency}{m.runtimeSupported?"":" (runtime pending)"}</option>)}</select></label><label>Display label<input maxLength="60" required value={item.label} onChange={e => change(kind, "label", e.target.value)}/></label>
            {item.type==="api"?<p>{item.checkoutMode==="embedded"?"Embedded checkout: secure card fields open inside the Admin plan screen.":"Hosted checkout: Admin is redirected to the provider."} Payment amount is generated securely.</p>:kind === "card" || item.type==="hosted" ? <label>Hosted HTTPS checkout URL<input type="url" maxLength="2048" placeholder="https://your-approved-gateway.example/pay" required={item.enabled}
              value={item.checkoutUrl} onChange={e => change(kind, "checkoutUrl", e.target.value.trim())}/></label> : <>
              <label>Account holder<input maxLength="90" required={item.enabled} value={item.accountName} onChange={e => change(kind, "accountName", e.target.value)}/></label>
              <label>{kind === "bank" ? "IBAN / account number" : "Wallet number"}<input maxLength="90" required={item.enabled} value={item.accountNumber} onChange={e => change(kind, "accountNumber", e.target.value)}/></label>
            </>}
            <label>Payment instructions<textarea rows="3" maxLength="400" value={item.instructions} onChange={e => change(kind, "instructions", e.target.value)}/></label>
          </fieldset>;
        })}
      </div>
      <p className="muted">Hosted payments must use a public customer payment page, not an API endpoint. Do not enter card numbers, CVVs or secret API keys here. Manual methods require Executive verification. API checkout activates a plan only after the server verifies a matching capture.</p>
      <div className="actions"><button type="button" className="secondary" disabled={a.busy} onClick={()=>setRows(saved)}>Discard unsaved changes</button><button className="cta" type="submit" disabled={a.busy||JSON.stringify(saved)===JSON.stringify(rows)}>{a.busy ? "Saving…" : "Save payment methods"}</button></div>
    </form>}
    <RecurringGatewayConfig/>
  </section>;
}
