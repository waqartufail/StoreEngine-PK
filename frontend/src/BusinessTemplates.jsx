import React, { useEffect, useMemo, useState } from "react";
import { api, Message, useAction } from "./ui";
import { readDesign } from "./storeDesign";
import { fillTemplate, snapshot, storefrontTemplate } from "./exportStorefront";

const price = fee => fee == null ? "Price not published yet" :
  "PKR " + Number(fee).toLocaleString("en-PK", { maximumFractionDigits: 2 });

function readJson(value) {
  try { return typeof value === "string" ? JSON.parse(value) : value || {}; }
  catch { return {}; }
}

// Preview the same design transformation the service applies, without saving
// anything to D1 or changing the customer's live store.
function previewBrand(brand, item) {
  const homepage = { ...brand.homepage };
  const current = readDesign(homepage.layout);
  const design = {
    ...current,
    ...item.layout,
    order: [...item.layout.order, ...current.order.filter(id => current.blocks[id])],
  };
  const menu = { ...readJson(homepage.menu), ...item.menu };
  if (!homepage.menu) menu.enabled = true;
  return {
    ...brand,
    theme: item.theme,
    homepage: { ...homepage, layout: JSON.stringify(design), menu: JSON.stringify(menu) },
  };
}

function TemplatePreview({ item, slug }) {
  const [source, setSource] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    Promise.all([storefrontTemplate(), api("/stores/" + encodeURIComponent(slug))])
      .then(([template, view]) => { if (active) setSource({ template, view }); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [slug]);
  const html = useMemo(() => {
    if (!source) return "";
    const store = snapshot(source.view, "template-preview");
    return fillTemplate(source.template, {
      ...store,
      brand: previewBrand(store.brand, item),
    });
  }, [source, item]);
  return <div className="businessTemplatePreview">
    <Message text={error}/>
    {html ? <iframe title={item.name + " storefront preview"} sandbox="allow-scripts" srcDoc={html}/>
      : !error && <p>Preparing store preview…</p>}
    <small>Preview only. Your current store stays unchanged until Apply.</small>
  </div>;
}

export function MerchantBusinessTemplates({ settings, refresh }) {
  const [data, setData] = useState(null);
  const [previewId, setPreviewId] = useState("");
  const a = useAction();
  const read = async () => setData(await api("/admin/templates"));
  useEffect(() => { a.run(read); }, []);
  const perform = (item, action) => a.run(async () => {
    if (action === "Apply" && !window.confirm("Apply " + item.name + " to your store? Your current design settings will change, but products and orders stay intact.")) return;
    await api("/admin/templates", "PUT", {
      id: item.id, action,
      ...(action === "Apply" ? { version: settings.version } : { fee: item.fee }),
    });
    await read();
    if (action === "Apply") await refresh();
    a.setMessage(action === "Apply" ? item.name + " applied to your store." :
      "Template request sent to Executive for approval.");
  });
  return <section className="panel">
    <h2>Business Templates</h2>
    <p>Choose the look for your business. Preview first; applying a template never deletes your products, orders or stock.</p>
    <Message text={a.message}/>
    {!data && !a.message && <p>Loading templates…</p>}
    <div className="businessTemplateGrid">
      {data?.rows?.map(item => {
        const unlocked = item.free || item.status === "Approved";
        const open = previewId === item.id;
        return <article className="businessTemplateCard" key={item.id}>
          <div className="businessTemplateArt" data-theme={item.theme || "minimal"}>
            <span className="businessTemplateWindow"><i/><i/><i/></span>
            <b>{item.name || item.id}</b>
            <small>{item.industry || "Online store"}</small>
          </div>
          <div className="businessTemplateBody">
            <div className="businessTemplateMeta">
              <strong>{item.name || item.id}</strong>
              <span>{item.free ? "Free" : price(item.fee)}</span>
            </div>
            {item.status && <small className="businessTemplateStatus">{item.status}{item.status === "Pending" ? " · Awaiting Executive" : ""}</small>}
            {data.last === item.id && <small className="businessTemplateStatus">Currently applied</small>}
            <div className="businessTemplateActions">
              <button type="button" className="secondary" onClick={() => setPreviewId(open ? "" : item.id)}>
                {open ? "Close Preview" : "Preview"}
              </button>
              {unlocked ? <button type="button" className="cta" disabled={a.busy} onClick={() => perform(item, "Apply")}>Apply</button>
                : item.status === "Pending" ? <button type="button" disabled>Request pending</button>
                : item.fee != null ? <button type="button" className="cta" disabled={a.busy} onClick={() => perform(item, "Request")}>Request · {price(item.fee)}</button>
                : <span className="businessTemplateNote">Price will be published by Executive</span>}
            </div>
            {open && item.layout && item.menu && <TemplatePreview item={item} slug={settings.brand.slug}/>}
          </div>
        </article>;
      })}
    </div>
  </section>;
}

export function ExecutiveBusinessTemplates() {
  const [data, setData] = useState(null);
  const [draft, setDraft] = useState({});
  const a = useAction();
  const read = async () => {
    const next = await api("/owner/templates");
    setData(next);
    setDraft(Object.fromEntries((next.catalog || []).map(item =>
      [item.id, next.fees?.[item.id] == null ? "" : String(next.fees[item.id])])));
  };
  useEffect(() => { a.run(read); }, []);
  const update = (body, message) => a.run(async () => {
    await api("/owner/templates", "PUT", body);
    await read();
    a.setMessage(message);
  });
  return <section className="panel">
    <h2>Business Templates · Executive</h2>
    <p>Set PKR prices for paid templates, then approve requests after confirming payment.</p>
    <Message text={a.message}/>
    <h3>Paid template prices</h3>
    <div className="businessTemplatePriceGrid">
      {data?.catalog?.map(item => <form className="businessTemplatePrice" key={item.id} onSubmit={e => {
        e.preventDefault();
        const fee = Number(draft[item.id]);
        if (!Number.isFinite(fee) || fee <= 0) { a.setMessage("Enter a positive PKR amount."); return; }
        update({ action: "Price", id: item.id, fee }, item.name + " price published.");
      }}>
        <label><strong>{item.name}</strong><small>{item.industry}</small>
          <input aria-label={item.name + " price in PKR"} type="number" min="0.01" step="0.01" max="10000000" required
            value={draft[item.id] ?? ""} onChange={e => setDraft(old => ({ ...old, [item.id]: e.target.value }))}/>
        </label>
        <button className="secondary" type="submit" disabled={a.busy}>Publish PKR price</button>
      </form>)}
      {data && !data.catalog && <p>Template catalog details will appear after the Worker update.</p>}
    </div>
    <h3>Pending template requests ({data?.requests?.length ?? 0})</h3>
    {data?.requests?.length === 0 && <p>No pending requests.</p>}
    {data?.requests?.map(request => <div className="row businessTemplateRequest" key={request.requestId}>
      <div><strong>{request.store}</strong><small>Template: {data.catalog?.find(item => item.id === request.id)?.name || request.id}</small><small>Requested fee: {price(request.fee)}</small></div>
      <div className="businessTemplateActions">
        <button type="button" className="cta" disabled={a.busy} onClick={() => update({ action: "Approve", id: request.id, shopId: request.shopId, requestId: request.requestId }, "Template approved.")}>Approve</button>
        <button type="button" className="secondary" disabled={a.busy} onClick={() => update({ action: "Reject", id: request.id, shopId: request.shopId, requestId: request.requestId }, "Template request rejected.")}>Reject</button>
      </div>
    </div>)}
  </section>;
}
