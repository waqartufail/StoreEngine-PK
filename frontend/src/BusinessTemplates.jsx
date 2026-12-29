import "./portalAlignment.css";
import {useProgressiveList} from "./useProgressiveList.js";
import {applyTemplateArtwork,templateArtwork} from "../../checkout-service/templateArtwork.mjs";
import {templatePhotography,templateTierLabel,templateTiers} from "../../checkout-service/templatePhotography.mjs";
import TemplateSearchField from "./TemplateSearchField";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { api, Message, useAction } from "./ui";
import { readDesign } from "./storeDesign";
import { fillTemplate, snapshot, storefrontTemplate } from "./exportStorefront";
import { themes } from "./themes";
import "./storefrontPolish.css";
export function artworkPalette(item){const art=templateArtwork(item),photo=templatePhotography(art.key,item);return {...templatePalette(item.theme),backgroundImage:"linear-gradient(90deg,#0005,transparent),url("+photo.hero+"),url("+art.hero+")",backgroundSize:"cover",backgroundPosition:photo.position};}
export function TemplateSiteCard({item}){const art=templateArtwork(item),photo=templatePhotography(art.key,item),tier=templateTierLabel(item.collection),layout=item.layout?.heroStyle||"cover";return <div className="bzTemplateSite" data-tier={tier} data-layout={layout} data-direction={item.artDirection||item.experience?.style||"classic"} style={{...templatePalette(item.theme),"--bz-demo-photo":"url("+photo.hero+"),url("+art.hero+")","--bz-demo-position":photo.position}}><div className="bzTemplateSiteTop">Discover the collection</div><div className="bzTemplateSiteNav"><b>{item.name}</b><span>Home　Shop　About</span><span aria-hidden="true">⌕　▢</span></div><div className="bzTemplateSiteHero"><div className="bzTemplateSiteImage"/><div className="bzTemplateSiteCopy"><small>{item.industry}</small><strong>{art.title}</strong><p>{art.description}</p><i>Explore collection</i></div></div><div className="bzTemplateSiteSection"><b>Featured selection</b><div className="bzTemplateSiteProducts">{photo.cards.map((p,i)=><div key={i}><img loading="lazy" decoding="async" src={p.image} alt="" onError={e=>{if(e.currentTarget.src!==art.hero)e.currentTarget.src=art.hero;}}/><span>{p.label}</span></div>)}</div></div><div className="bzTemplateSiteBottom"><span>{item.name}</span><span>Shop　Contact</span></div></div>;}
function demoProducts(item){const art=templateArtwork(item),photo=templatePhotography(art.key,item);return photo.cards.map((p,i)=>({id:900000+i,name:p.label,category:i===0?"Featured":"Collection",description:"Illustrative demo item. Replace with your own product.",details:"Sample content for template preview only.",stock:10,price:1500+i*750,salePrice:1500+i*750,weightKg:0.5,shippingCharge:0,imageUrl:p.image,gallery:[],promoKind:"None",promoValue:0,promoLabel:"",version:1,variants:[],productType:"physical",published:true}));}
function templatePalette(id){const t=themes.find(x=>x.id===id)||themes.find(x=>x.id==="minimal");return {"--template-a":t.colors[0],"--template-b":t.colors[1],"--template-c":t.colors[2]};}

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
export function previewBrand(brand, item) {
  const homepage = { ...brand.homepage };
  const current = readDesign(homepage.layout);
  const design = {
    ...current,
    ...item.layout,
    order: [...item.layout.order, ...current.order.filter(id => current.blocks[id])],
  };
  const menu = { ...readJson(homepage.menu), ...item.menu };
  if (!homepage.menu) menu.enabled = true;
  return applyTemplateArtwork({
    ...brand,
    theme: item.theme,
    homepage: { ...homepage, layout: JSON.stringify(design), menu: JSON.stringify(menu),
      templateExperience: item.experience || { style: "classic" },
      ...(item.experience?.style === "slider" ? { slideSeconds: String(item.experience.slideSeconds || 5) } : {}) },
  },item,design);
}

export function TemplatePreviewModal({ item, slug, onClose }) {
  const [source, setSource] = useState(null);
  const [error, setError] = useState("");
  const [device, setDevice] = useState("Desktop");
  const [demo,setDemo]=useState(true);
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
  JSON.stringify({ preview: "header",previewNoScroll:true }),
);

return { html: fillTemplate(previewTemplate, {
        ...store,...(demo?{products:demoProducts(item)}:{}),
        brand: demo?{...previewBrand(store.brand,item),name:item.name,logo:"",homepage:{...previewBrand(store.brand,item).homepage,storyTitle:"Discover our collection",storyText:"Explore a thoughtfully curated collection. Make this space your own with your brand story.",storyVisible:"on",featuredIds:"900000,900001,900002"}}:previewBrand(store.brand,item),
      }), error: "" };
    } catch (err) { return { html: "", error: err.message }; }
  }, [source, item,demo]);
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
        <div className="businessTemplateDeviceSwitch"><button type="button" aria-pressed={demo} onClick={()=>setDemo(true)}>Demo website</button><button type="button" aria-pressed={!demo} onClick={()=>setDemo(false)}>My products</button></div><button ref={closeRef} type="button" className="secondary" onClick={onClose}>Close Preview</button>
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
      <p className="businessTemplatePreviewNotice">Preview only. Demo items and photos are illustrative; no demo products will be added to inventory. Your store stays unchanged until Apply.</p>
    </section>
  </div>, document.body);
}

export function MerchantBusinessTemplates({ settings, refresh, onUseInCanvas, selectedTemplate }) {
  const [data, setData] = useState(null);
  const [previewId, setPreviewId] = useState("");
  const [tier,setTier]=useState("essential"),[category,setCategory]=useState(""),[search,setSearch]=useState("");
  const a = useAction();
  const read = async () => setData(await api("/admin/templates"));
  useEffect(() => { a.run(read); }, []);
  const rows = (data?.rows || []).map(item => ({ ...CATALOG_BY_ID.get(item.id), ...item }));
  const categories=[...new Set(rows.map(item=>item.industry||"Online store"))].sort((a,b)=>a.localeCompare(b));
  const filtered=rows.filter(item=>(item.collection||"essential")===tier&&(!category||(item.industry||"Online store")===category)&&(!search||[item.name,item.industry].join(" ").toLowerCase().includes(search.toLowerCase())));
  const progressive=useProgressiveList(filtered.length,5,true,JSON.stringify([tier,category,search]));
  const previewItem = rows.find(item => item.id === previewId);
  const perform = (item, action) => a.run(async () => {
    if (action === "Apply" && !window.confirm("Apply " + item.name + " to your store? Your design, hero images, slides and promotional video will be replaced. Products, orders and store identity stay intact.")) return;
    await api("/admin/templates", "PUT", {
      id: item.id, action,
      ...(action === "Apply" ? { version: settings.version } : { fee: item.fee }),
    });
    await read();
    if (action === "Apply") await refresh();
    a.setMessage(action === "Apply" ? item.name + " applied to your store." :
      "Template request sent to Executive for approval.");
  });
  return <div className="bzDesignerTabFrame bzHasAttachedTabs"><div className="bzAttachedTabs bzTemplateTierTabs" role="tablist" aria-label="Template type">{templateTiers.map(([id,label])=><button key={id} type="button" role="tab" aria-selected={tier===id} onClick={()=>{setTier(id);setCategory("");}}>{label} ({rows.filter(x=>(x.collection||"essential")===id).length})</button>)}</div><section className="panel adminDesignerLayout" role="tabpanel" aria-label={templateTierLabel(tier)+" templates"}>
    <p>{onUseInCanvas?"Pick a starting design for Home. Edit it in Canvas before publishing. Products, orders and checkout stay unchanged.":"Choose the look for your business. Preview first; applying a template never deletes your products, orders or stock."}</p>
    <Message text={a.message}/>
    {!data&&a.message&&<button type="button" className="secondary" disabled={a.busy} onClick={()=>a.run(read)}>Retry loading templates</button>}
    {!data && !a.message && <p>Loading templates…</p>}
    <p>{rows.length} designs available · Basic availability depends on your plan. Silver is included with Apex; Gold requires a published price.</p><div className="bzTemplateFilters"><TemplateSearchField value={search} onChange={setSearch} placeholder="Search design or business"/><label className="bzTemplateCategory">Category<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{categories.map(c=><option key={c} value={c}>{c}</option>)}</select></label></div>
    <div className="businessTemplateGrid">
      {filtered.slice(0,progressive.count).map(item => {
        const unlocked = item.canApply ?? (item.free || item.status === "Approved" || data.last===item.id);
        return <article className="businessTemplateCard" data-collection={item.collection||"essential"} key={item.id}>
          <TemplateSiteCard item={item}/>
          <div className="businessTemplateBody">
            <div className="businessTemplateMeta">
              <strong>{item.name || item.id}</strong>
              <span>{item.includedInPlan ? "Included in your plan" : item.free ? "Free" : price(item.fee)}</span>
            </div>
            <small className="businessTemplateStyle">{templateTierLabel(item.collection)+" · "}{item.experience?.style || "Classic"} design{item.published === false ? " · Retired" : ""}</small>
            {item.status && <small className="businessTemplateStatus">{item.status}{item.status === "Pending" ? " · Awaiting Executive" : ""}</small>}
            {(onUseInCanvas?selectedTemplate===item.id:data.last===item.id)&&<small className="businessTemplateStatus">{onUseInCanvas?"Selected in Canvas":"Currently applied"}</small>}
            <div className="businessTemplateActions">
              {!onUseInCanvas&&<button type="button" className="secondary" onClick={() => setPreviewId(item.id)}>Preview</button>}
              {unlocked ? <button type="button" className="cta" disabled={a.busy} onClick={() => onUseInCanvas?onUseInCanvas(item):perform(item,"Apply")}>{onUseInCanvas?"Use in Canvas":"Apply"}</button>
                : item.status === "Pending" ? <button type="button" disabled>Request pending</button>
                : item.fee != null ? <button type="button" className="cta" disabled={a.busy} onClick={() => perform(item, "Request")}>Request · {price(item.fee)}</button>
                : <span className="businessTemplateNote">Price will be published by Executive</span>}
            </div>
          </div>
        </article>;
      })}
    </div>
    {data&&!filtered.length&&<p>No templates in this category.</p>}
    {progressive.more&&<div className="bzProgressiveMore" ref={progressive.sentinel}><button type="button" className="secondary" onClick={progressive.load}>Load more templates</button><small>{progressive.count} / {filtered.length}</small></div>}
    {previewItem && <TemplatePreviewModal item={previewItem} slug={settings.brand.slug}
      onClose={() => setPreviewId("")}/>}
  </section></div>;
}

const STYLE_OPTIONS = [
  ["classic", "Classic"], ["glass", "Glassy / shiny"], ["gradient", "Gradient color"],
  ["slider", "Auto slider"], ["popup", "Promotion popup"],
  ["festival", "Global festival"], ["editorial", "Editorial"],
];
const FESTIVALS = [
  ["new-year", "New Year"], ["lunar-new-year", "Lunar New Year"],
  ["diwali", "Diwali"], ["eid", "Eid"], ["christmas", "Christmas"],
  ["halloween", "Halloween"], ["black-friday", "Black Friday"],
  ["valentines", "Valentine's Day"], ["spring", "Spring"], ["summer", "Summer"],
];
const SETTINGS = [
  ["layout", "heroStyle", "Hero arrangement", ["cover", "left", "right"]],
  ["layout", "heroAlign", "Hero text", ["left", "center", "right"]],
  ["layout", "featuredLayout", "Featured products", ["grid", "horizontal", "vertical"]],
  ["layout", "productLayout", "Catalog layout", ["grid", "horizontal", "vertical"]],
  ["layout", "filterStyle", "Category filters", ["chips", "select"]],
  ["menu", "style", "Navigation style", ["bar", "pills", "tiles", "glass", "editorial", "outline", "contrast", "compact"]],
];

function TemplateStudioEditor({ current, busy, onSave, onClose }) {
  const [item, setItem] = useState(current.item);
  const [fee, setFee] = useState(current.fee);
  const edit = (key, value) => setItem(old => ({ ...old, [key]: value }));
  const editNested = (group, key, value) => setItem(old => ({ ...old, [group]: { ...old[group], [key]: value } }));
  const style = item.experience?.style || "classic";
  useEffect(()=>{const old=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{document.body.style.overflow=old;};},[]);
  return createPortal(<div className="businessTemplateOverlay bzStudioEditOverlay" onMouseDown={e => {
    if (e.target === e.currentTarget) onClose();
  }}>
    <section className="businessTemplateDialog businessTemplateStudioDialog" role="dialog" aria-modal="true" aria-label="Template Studio editor">
      <div className="businessTemplateToolbar">
        <div><strong>{current.id ? "Edit template" : "Create template"}</strong><small>Changes affect future applications only. Products, orders and previous designs stay intact.</small></div>
        <button type="button" className="secondary" disabled={busy} onClick={onClose}>Close</button>
      </div>
      <form className="businessTemplateStudioForm" onSubmit={e => {
        e.preventDefault();
        const amount = fee === "" ? null : Number(fee);
        if(amount!==null&&(!Number.isFinite(amount)||amount<=0)){alert("Enter a positive price or leave blank for Free.");return;}
        onSave({ ...item, experience: { ...item.experience, style } }, amount);
      }}>
        <div className="bzStudioEditBody"><div className="businessTemplateStudioFields">
          <label>Name<input maxLength="80" required value={item.name} onChange={e => edit("name", e.target.value)}/></label>
          <label>Business category<input maxLength="70" required value={item.industry} onChange={e => edit("industry", e.target.value)}/></label>
          <label>Color theme<select value={item.theme} onChange={e => edit("theme", e.target.value)}>
            {themes.map(theme => <option key={theme.id} value={theme.id}>{theme.name}</option>)}
          </select></label>
          <label>Visual style<select value={style} onChange={e => editNested("experience", "style", e.target.value)}>
            {STYLE_OPTIONS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select></label>
          {style === "festival" && <label>Festival / season<select value={item.experience?.festival || ""} required onChange={e => editNested("experience", "festival", e.target.value)}>
            <option value="">Select festival</option>
            {FESTIVALS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select></label>}
          {style === "slider" && <label>Slide interval (seconds)<input type="number" min="2" max="30" step="1" value={item.experience?.slideSeconds ?? 5}
            onChange={e => editNested("experience", "slideSeconds", Number(e.target.value))}/></label>}
          {style === "popup" && <>
            <label>Popup heading<input maxLength="90" value={item.experience?.popupTitle || ""} required onChange={e => editNested("experience", "popupTitle", e.target.value)}/></label>
            <label>Popup message<input maxLength="220" value={item.experience?.popupBody || ""} onChange={e => editNested("experience", "popupBody", e.target.value)}/></label>
          </>}
          {SETTINGS.map(([group, key, label, values]) => <label key={group + key}>{label}
            <select value={item[group]?.[key] || values[0]} onChange={e => editNested(group, key, e.target.value)}>
              {values.map(value => <option key={value} value={value}>{value.replaceAll("-", " ")}</option>)}
            </select>
          </label>)}
          <label>Design collection<select value={item.collection||"essential"} onChange={e=>edit("collection",e.target.value)}><option value="essential">Basic</option><option value="professional">Silver</option><option value="premium">Gold</option></select></label><label>Availability<select value={item.free ? "free" : "paid"} onChange={e => edit("free", e.target.value === "free")}>
            <option value="free">Free</option><option value="paid">Set price (optional)</option>
          </select></label>
          {!item.free && <label>Price (PKR)<input type="number" min="0.01" max="10000000" step="0.01" placeholder="Blank = Free"
            value={fee} onChange={e => setFee(e.target.value)}/></label>}
          <label>Store gallery<select value={item.published ? "published" : "hidden"} onChange={e => edit("published", e.target.value === "published")}>
            <option value="published">Published</option><option value="hidden">Hidden / draft</option>
          </select></label>
        </div>
        <div className="businessTemplateStudioPreview">
          <TemplateSiteCard item={item}/>
          <small>Instant palette preview. Admin Preview shows the complete live storefront before applying.</small>
          <p><strong>{item.free ? "Free" : fee ? price(Number(fee)) : "Free until priced"}</strong> · {item.published ? "Published" : "Draft"}</p>
          </div></div><div className="bzStudioEditFooter"><button type="button" className="secondary" disabled={busy} onClick={onClose}>Cancel</button><button type="submit" className="cta" disabled={busy}>{busy ? "Saving…" : "Save template"}</button></div>
      </form>
    </section>
  </div>,document.body);
}

export function ExecutiveBusinessTemplates() {
  const [data, setData] = useState(null);
  const [draft, setDraft] = useState({});
  const [editor, setEditor] = useState(null);
  const [filter,setFilter]=useState("all"),[collection,setCollection]=useState("essential"),[search,setSearch]=useState("");
  const a = useAction();
  const read = async () => {
    const next = await api("/owner/templates");
    setData(next);
    setDraft(Object.fromEntries((next.catalog?.length ? next.catalog : paidCatalog).map(item =>
      [item.id, next.fees?.[item.id] == null ? "" : String(next.fees[item.id])])));
  };
  useEffect(() => { a.run(read); }, []);
  const catalog = data?.catalog?.length ? data.catalog : paidCatalog;
  const ready = catalog.some(item => typeof item.free === "boolean" && item.layout && item.menu);
  const paid = catalog.filter(item=>item.free===false);
  const visible = catalog.filter(item=>(filter==="all"||filter==="paid"&&!item.free||filter==="free"&&item.free||filter==="hidden"&&!item.published)&&(!collection||item.collection===collection)&&(!search||[item.name,item.industry].join(" ").toLowerCase().includes(search.toLowerCase())));
  const progressive=useProgressiveList(visible.length,12,true,JSON.stringify([filter,collection,search]));
  const update = (body, message) => a.run(async () => {
    await api("/owner/templates", "PUT", body);
    await read();
    a.setMessage(message);
  });
  const begin = (item, id) => setEditor({ id, item: structuredClone(item), fee: item.free ? "" : draft[item.id] || "" });
  const create = () => {
    const base = catalog.find(item => item.layout && item.menu);
    if (!base) return;
    begin({ ...base, name: "New Glass Collection", industry: "General retail", theme: "glacier", free: true,
      published: false, experience: { style: "glass", festival: "", popupTitle: "", popupBody: "", slideSeconds: 5 } }, null);
  };
  const save = (item, amount) => a.run(async () => {
    const body = { action: "Save", ...(editor.id ? { id: editor.id } : {}), template: item,
      fee:item.free?null:amount };
    await api("/owner/templates", "PUT", body);
    await read();
    setEditor(null);
    a.setMessage("Template saved. Check its preview in Admin before applying it to a live store.");
  });
  return <section className="panel bzExecutiveTemplates">
    <div className="businessTemplateStudioHeading">
      <div><h2>Template Studio · Executive</h2>
        <p>{catalog.length} designs · {catalog.filter(t=>t.free).length} Free · {paid.length} Paid · {catalog.filter(t=>t.collection==="premium").length} Gold. Set a Silver/Gold price or leave it free.</p></div>
      <button type="button" className="cta" disabled={!ready || a.busy} onClick={create}>+ Create template</button>
    </div>
    <Message text={a.message}/>
    {!ready && <p className="businessTemplateNote">The updated Cloudflare Worker must be deployed before Template Studio can manage the catalogue.</p>}
    <div className="bzAttachedTabs bzTemplateTierTabs" role="tablist" aria-label="Template tiers">{templateTiers.map(([id,label])=><button key={id} type="button" role="tab" aria-selected={collection===id} onClick={()=>setCollection(id)}>{label} ({catalog.filter(x=>(x.collection||"essential")===id).length})</button>)}</div>
    <div className="bzTemplateFilters"><TemplateSearchField label="Search designs" value={search} onChange={setSearch} placeholder="Name or industry"/><label>Availability<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All templates</option><option value="free">Free</option><option value="paid">Paid</option><option value="hidden">Hidden / drafts</option></select></label></div><div className="businessTemplateStudioGrid">
      {visible.slice(0,progressive.count).map(item => <article className="businessTemplateCard" data-collection={item.collection||"essential"} key={item.id}>
        <TemplateSiteCard item={item}/>
        <div className="businessTemplateBody">
          <div className="businessTemplateMeta"><strong>{item.free ? "Free" : price(data?.fees?.[item.id])}</strong><span>{item.published ? "Live" : "Hidden"}</span></div>
          <div className="businessTemplateActions">
            <button type="button" className="secondary" disabled={!ready || a.busy} onClick={() => begin(item, item.id)}>Edit</button>
            <button type="button" className="secondary" disabled={!ready || a.busy} onClick={() => update({ action: "Duplicate", id: item.id }, item.name + " duplicated as an unpublished draft.")}>Duplicate</button>
            <button type="button" className="secondary" disabled={!ready || a.busy} onClick={() => update({ action: "Visibility", id: item.id, published: !item.published }, item.name + (item.published ? " hidden from the gallery." : " published."))}>{item.published ? "Hide" : "Publish"}</button>
          </div>
        </div>
      </article>)}
    </div>
    {progressive.more&&<div className="bzProgressiveMore" ref={progressive.sentinel}><button type="button" className="secondary" onClick={progressive.load}>Load more templates</button><small>{progressive.count} / {visible.length}</small></div>}
    <h3>Template pricing ({visible.length} matching designs)</h3><p>Set a positive price to activate paid access (a Basic template becomes Silver). Set zero to make it Free again. Merchants who already applied a free template retain access.</p>
    <div className="businessTemplatePriceGrid">
      {visible.slice(0,progressive.count).map(item => <form className="businessTemplatePrice" key={item.id} onSubmit={e => {
        e.preventDefault();
        const fee = Number(draft[item.id]||0);
        if (!Number.isFinite(fee) || fee < 0) { a.setMessage("Enter a non-negative PKR amount."); return; }
        update({ action: "Price", id: item.id, fee, expectedFee:data?.fees?.[item.id]??null }, item.name + " price published.");
      }}>
        <label><strong>{item.name}</strong><small>{item.industry} · {item.free?"Free":price(data?.fees?.[item.id])}</small>
          <input aria-label={item.name + " price in PKR"} type="number" min="0" step="0.01" max="10000000" placeholder="0 = Free"
            value={draft[item.id] ?? ""} onChange={e => setDraft(old => ({ ...old, [item.id]: e.target.value }))}/>
        </label>
        <button className="secondary" type="submit" disabled={a.busy}>Publish price</button>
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
    {editor && <TemplateStudioEditor key={editor.id || "new"} current={editor} busy={a.busy} onSave={save} onClose={() => setEditor(null)}/>}
  </section>;
}
