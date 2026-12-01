import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { api, Message, useAction } from "./ui";
import { readDesign } from "./storeDesign";
import { fillTemplate, snapshot, storefrontTemplate } from "./exportStorefront";

const price = fee => fee == null ? "Price not published yet" :
  "PKR " + Number(fee).toLocaleString("en-PK", { maximumFractionDigits: 2 });

// The fixed fallback remains usable if the frontend deploy finishes before
// the Worker deploy. Prices and licenses always come from the Worker.
const CATALOG = [
  ["pantry", "Pantry Market", "Grocery", "meadow"],
  ["thread", "Everyday Threads", "Clothing", "denim"],
  ["mobile", "Mobile Counter", "Phones & accessories", "cobalt"],
  ["craft", "Maker Studio", "Handmade goods", "terracotta"],
  ["corner", "Corner Shop", "General retail", "minimal"],
  ["couture", "Atelier Runway", "Designer fashion", "royal"],
  ["jewel", "Velvet Vault", "Jewellery", "copper"],
  ["beauty", "Petal Beauty", "Beauty & skincare", "rose"],
  ["tech", "Circuit Supply", "Electronics", "neon"],
  ["living", "Form & Living", "Furniture", "pearl"],
  ["bakery", "Morning Bakehouse", "Bakery", "amber"],
  ["fitness", "Motion Athletics", "Sportswear", "midnight"],
  ["books", "Reading Room", "Books & stationery", "editorial"],
  ["garden", "Greenhouse", "Plants & gardening", "sage"],
  ["kids", "Little Day", "Baby & kids", "coral"],
  ["pets", "Paw Pantry", "Pet supplies", "marigold"],
  ["coffee", "Roaster House", "Coffee & tea", "terracotta"],
  ["outdoor", "Trail Supply", "Camping & outdoors", "emerald"],
  ["art", "Gallery Edition", "Art & prints", "lavender"],
  ["auto", "Workshop Parts", "Automotive", "ocean"],
].map(([id, name, industry, theme], i) => ({ id, name, industry, theme, free: i < 5 }));
const CATALOG_BY_ID = new Map(CATALOG.map(item => [item.id, item]));
const paidCatalog = CATALOG.filter(item => !item.free);
const DEVICE_SIZES = { Desktop: [1280, 780], Tablet: [820, 900], Mobile: [390, 880] };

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

function TemplatePreviewModal({ item, slug, onClose }) {
  const [source, setSource] = useState(null);
  const [error, setError] = useState("");
  const [device, setDevice] = useState("Desktop");
  const [stageWidth, setStageWidth] = useState(0);
  const stageRef = useRef(null);
  const closeRef = useRef(null);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const escape = e => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", escape);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", escape);
    };
  }, [onClose]);
  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    setStageWidth(node.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setStageWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!item.layout || !item.menu) {
      setError("Preview design data is not available from the Worker yet. Check the latest production Worker deployment.");
      return;
    }
    let active = true;
    Promise.all([storefrontTemplate(), api("/stores/" + encodeURIComponent(slug))])
      .then(([template, view]) => {
        if (active) setSource({ template, view });
      })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [item, slug]);
  const rendered = useMemo(() => {
    if (!source || !item.layout || !item.menu) return { html: "", error: "" };
    try {
      const store = snapshot(source.view, "template-preview");
      const previewTemplate = source.template.replace(
  '{"apiOrigin":"","slug":""}',
  JSON.stringify({ preview: "header" }),
);

return { html: fillTemplate(previewTemplate, {
        ...store,
        brand: previewBrand(store.brand, item),
      }), error: "" };
    } catch (err) { return { html: "", error: err.message }; }
  }, [source, item]);
  const [viewportWidth, viewportHeight] = DEVICE_SIZES[device];
  const scale = Math.min(1, Math.max(0.1, (stageWidth - 12) / viewportWidth));
  return createPortal(<div className="businessTemplateOverlay" onMouseDown={e => {
    if (e.target === e.currentTarget) onClose();
  }}>
    <section className="businessTemplateDialog" role="dialog" aria-modal="true" aria-label={item.name + " store preview"}>
      <div className="businessTemplateToolbar">
        <div><strong>{item.name}</strong><small>Live-design preview · No changes saved</small></div>
        <div className="businessTemplateDeviceSwitch" role="group" aria-label="Preview screen size">
          {Object.keys(DEVICE_SIZES).map(view => <button type="button" key={view}
            aria-pressed={device === view} onClick={() => setDevice(view)}>{view}</button>)}
        </div>
        <button ref={closeRef} type="button" className="secondary" onClick={onClose}>Close Preview</button>
      </div>
      <Message text={error || rendered.error}/>
      <div className="businessTemplatePreviewStage" ref={stageRef}>
        {rendered.html ? <div className="businessTemplateScaledFrame"
          style={{ width: viewportWidth * scale, height: viewportHeight * scale }}>
          <iframe key={device} title={item.name + " " + device + " preview"}
            sandbox="allow-scripts" srcDoc={rendered.html}
            style={{ width: viewportWidth, height: viewportHeight,
              transform: "scale(" + scale + ")", transformOrigin: "top left" }}/>
        </div> : !error && !rendered.error && <p>Preparing store preview…</p>}
      </div>
      <p className="businessTemplatePreviewNotice">Preview only. Your store stays unchanged until you select Apply.</p>
    </section>
  </div>, document.body);
}

export function MerchantBusinessTemplates({ settings, refresh }) {
  const [data, setData] = useState(null);
  const [previewId, setPreviewId] = useState("");
  const a = useAction();
  const read = async () => setData(await api("/admin/templates"));
  useEffect(() => { a.run(read); }, []);
  const rows = (data?.rows || []).map(item => ({ ...CATALOG_BY_ID.get(item.id), ...item }));
  const previewItem = rows.find(item => item.id === previewId);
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
      {rows.map(item => {
        const unlocked = item.free || item.status === "Approved";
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
              <button type="button" className="secondary" onClick={() => setPreviewId(item.id)}>Preview</button>
              {unlocked ? <button type="button" className="cta" disabled={a.busy} onClick={() => perform(item, "Apply")}>Apply</button>
                : item.status === "Pending" ? <button type="button" disabled>Request pending</button>
                : item.fee != null ? <button type="button" className="cta" disabled={a.busy} onClick={() => perform(item, "Request")}>Request · {price(item.fee)}</button>
                : <span className="businessTemplateNote">Price will be published by Executive</span>}
            </div>
          </div>
        </article>;
      })}
    </div>
    {previewItem && <TemplatePreviewModal item={previewItem} slug={settings.brand.slug}
      onClose={() => setPreviewId("")}/>}
  </section>;
}

export function ExecutiveBusinessTemplates() {
  const [data, setData] = useState(null);
  const [draft, setDraft] = useState({});
  const a = useAction();
  const read = async () => {
    const next = await api("/owner/templates");
    setData(next);
    setDraft(Object.fromEntries((next.catalog?.length ? next.catalog : paidCatalog).map(item =>
      [item.id, next.fees?.[item.id] == null ? "" : String(next.fees[item.id])])));
  };
  useEffect(() => { a.run(read); }, []);
  const catalog = data?.catalog?.length ? data.catalog : paidCatalog;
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
      {catalog.map(item => <form className="businessTemplatePrice" key={item.id} onSubmit={e => {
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
    </div>
    <h3>Pending template requests ({data?.requests?.length ?? 0})</h3>
    {data?.requests?.length === 0 && <p>No pending requests.</p>}
    {data?.requests?.map(request => <div className="row businessTemplateRequest" key={request.requestId}>
      <div><strong>{request.store}</strong><small>Template: {catalog.find(item => item.id === request.id)?.name || request.id}</small><small>Requested fee: {price(request.fee)}</small></div>
      <div className="businessTemplateActions">
        <button type="button" className="cta" disabled={a.busy} onClick={() => update({ action: "Approve", id: request.id, shopId: request.shopId, requestId: request.requestId }, "Template approved.")}>Approve</button>
        <button type="button" className="secondary" disabled={a.busy} onClick={() => update({ action: "Reject", id: request.id, shopId: request.shopId, requestId: request.requestId }, "Template request rejected.")}>Reject</button>
      </div>
    </div>)}
  </section>;
}
