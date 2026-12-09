import ConnectionStatus from "./ConnectionStatus";
import {regionalCourierId} from "../../checkout-service/globalMarkets.mjs";
import CourierRecoveryConfig from "./CourierRecoveryConfig";
import AramexTrackingConfig from "./AramexTrackingConfig";
import React, { useState, useEffect } from "react";
import { api, Field, Message, useAction } from "./ui";
import { local } from "./navigation";
export default function PostExToken({ settings,guided=false,selected=[] }) {
  const [token, setToken] = useState(""),
    [email, setEmail] = useState(settings.adminEmail || ""),
    [configured, setConfigured] = useState(settings.postExConfigured);
  const a = useAction(),[replace,setReplace]=useState(false);
  const can=id=>!settings.region||settings.region.allowedCouriers.some(c=>c.id===id);const showPostEx=can("postex")&&(!guided||selected.some(x=>regionalCourierId(x)==="postex")),showDhl=can("dhl")&&(!guided||selected.some(x=>regionalCourierId(x)==="dhl"));
  const [automation,setAutomation]=useState(null),[catalog,setCatalog]=useState([]),[dhl,setDhl]=useState(null),[dhlKey,setDhlKey]=useState("");
  useEffect(()=>{if(!local)api("/admin/couriers/dhl/tracking").then(setDhl).catch(()=>{});},[]);
  useEffect(()=>{if(!local)api("/admin/couriers/catalog").then(setCatalog).catch(()=>{});},[]);
  useEffect(()=>{if(!local)api("/admin/couriers/automation").then(setAutomation).catch(e=>a.setMessage(e.message));},[]);
  async function save(e) {
    e.preventDefault();
    await a.run(async () => {
      const value = token.trim();
      if (!/^[\x21-\x7e]{1,4096}$/.test(value))
        throw Error("Enter the token without spaces or line breaks.");
      if (local) {
        const digest = await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(email.trim().toLowerCase()),
        );
        const name =
          Array.from(new Uint8Array(digest), (x) =>
            x.toString(16).padStart(2, "0"),
          ).join("") + ".token";
        const url = URL.createObjectURL(
          new Blob([value], { type: "application/octet-stream" }),
        );
        const link = document.createElement("a");
        link.download = name;
        link.href = url;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        a.setMessage(
          "Private token file downloaded. Place it in private/postex on your server for the matching merchant email.",
        );
      } else {
        await api("/admin/couriers/postex/token", "PUT", { token: value });
        setConfigured(true);
        a.setMessage("PostEx token saved for this store.");
      }
      setToken("");
    });
  }
  const oauthIds=["fedex","ups"].filter(id=>can(id)&&(!guided||selected.some(s=>regionalCourierId(s)===id)));
  const showAramex=can("aramex")&&(!guided||selected.some(s=>regionalCourierId(s)==="aramex"));
  if(guided&&!showPostEx&&!showDhl&&!oauthIds.length&&!showAramex)return <p>Selected delivery services use manual dispatch unless a supported adapter is configured.</p>;
  return (
    <section className="panel">
      <h3>Courier adapter registry</h3>{!local&&showAramex&&<AramexTrackingConfig/>}{!local&&oauthIds.map(id=><CourierRecoveryConfig key={id} id={id}/>)}{catalog.filter(p=>!guided||selected.some(x=>String(x).toLowerCase().includes(String(p.name).toLowerCase()))).map(p=><div className="row" key={p.id}><span>{p.name}</span><small>{p.status==="implemented"?"Domestic booking & tracking":p.status==="tracking-implemented"?"Tracking only — booking pending":"Adapter pending — no API execution"}</small></div>)}{showDhl&&dhl&&<div className="form"><div className="bzConnectionHeading"><h3>DHL tracking configuration</h3><ConnectionStatus loaded configured={!!dhl.configured}/></div><label>Environment<select value={dhl.environment} onChange={e=>setDhl(d=>({...d,environment:e.target.value}))}><option value="sandbox">Sandbox</option><option value="live">Live tracking</option></select></label><Field label="DHL API key" type="password" value={dhlKey} onChange={e=>setDhlKey(e.target.value)}/><label className="check"><input type="checkbox" checked={dhl.enabled} onChange={e=>setDhl(d=>({...d,enabled:e.target.checked}))}/>Enable DHL automatic tracking</label><button type="button" disabled={a.busy} onClick={()=>a.run(async()=>{setDhl(await api("/admin/couriers/dhl/tracking","PUT",{environment:dhl.environment,enabled:dhl.enabled,token:dhlKey}));setDhlKey("");a.setMessage("DHL tracking saved.");})}>Save DHL tracking</button><small>Tracking only. Use an existing DHL shipment and record its tracking number; rates and booking are not enabled.</small></div>}{showPostEx&&<><div className="bzConnectionHeading"><h3>PostEx API token</h3><ConnectionStatus loaded configured={!!configured}/></div>
      {automation&&<div className="form"><label className="check"><input type="checkbox" checked={automation.enabled} onChange={e=>{const enabled=e.target.checked;a.run(async()=>setAutomation(await api("/admin/couriers/automation","PUT",{enabled})));}}/> Automatically book eligible PostEx checkout orders</label><label className="check"><input type="checkbox" checked={!!automation.tracking} onChange={e=>{const tracking=e.target.checked;a.run(async()=>setAutomation(await api("/admin/couriers/automation","PUT",{enabled:automation.enabled,tracking})));}}/> Automatically sync booked shipment tracking</label><small>Domestic COD or verified non-sandbox online payments only. Configure pickup code and token first. Ambiguous bookings require manual review. Tracking updates are stored separately from order status.</small></div>}
      {guided&&configured&&!replace?<div><p>Existing PostEx token is configured for your store.</p><button type="button" className="secondary" onClick={()=>setReplace(true)}>Replace token</button></div>:<form className="form adminPostExGrid" onSubmit={save}>
        {local ? (
          <>
            <p>
              For live bookings, save the token in your{" "}
              <a
                href="http://localhost:5173/admin#shipping"
                target="_blank"
                rel="noreferrer"
              >
                server Admin
              </a>
              . For offline setup, download the private token file here and
              place it in the server’s <code>private/postex</code> folder. Keep
              it out of GitHub.
            </p>
            <Field
              label="Registered server merchant email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </>
        ) : (
          <p>
            {configured ? "Saved credentials — live access not verified" : "Enter a merchant token to configure PostEx."}
          </p>
        )}
        <Field
          label="PostEx API token"
          name="postex-secret"
          type="password"
          autoComplete="new-password"
          required
          maxLength={4096}
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder={
            configured
              ? "Enter a replacement token"
              : "Paste your merchant token"
          }
        />
        <button className="cta" disabled={a.busy || !token.trim()}>
          {local ? "Download private token file" : "Save PostEx token"}
        </button>
        <Message text={a.message} />
      </form>}</>}
    </section>
  );
}
