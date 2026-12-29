import PaymentIdentity from "./PaymentIdentity";
import {readDesign} from "./storeDesign";
import {ImageUrlField} from "./AdminDesignFields";
import AdvancedStoreDesigner from "./AdvancedStoreDesigner";
import StoreDesigner from "./StoreDesigner";
import {contentGroups} from "./designNavigation.js";
import StoreMenuEditor from "./StoreMenuEditor";
import { HomeFields, sections } from "./HomeSections";
import { GalleryEditor } from "./ProductMedia";
import StoreLanguages from "./StoreLanguages";
import StoreBrandFields from "./StoreBrandFields";
import PostExToken from "./PostExToken";
import {regionalCourierId} from "../../checkout-service/globalMarkets.mjs";
import { pagesLocation, pagesStoreUrl } from "./pagesLocation";
import { link, local } from "./navigation";
import React, { useState } from "react";
import { Field, Select, Message, ImageField, useAction, api } from "./ui";
import { themes } from "./themes";
export default function Settings({ tab, settings, reload, products = [], guided=false }) {
  const [brand, setBrand] = useState(settings.brand),
    [cfg, setCfg] = useState(settings.config),
    [custom, rename] = useState("");
  const [slideBusy, setSlideBusy] = useState(false);
  const [videoBusy, setVideoBusy] = useState(false);
  const a = useAction();
  const allowed=settings.region?.allowedCouriers;const canCourier=name=>!allowed||allowed.some(c=>c.id===regionalCourierId(name));
  const target = local && pagesLocation();
  const patchBrand = (key, value) => setBrand((b) => ({ ...b, [key]: value }));
  const patch = (key, value) => setCfg((c) => ({ ...c, [key]: value }));
  function row(list, index, key, value) {
    setCfg((c) => ({
      ...c,
      [list]: c[list].map((x, i) => (i === index ? { ...x, [key]: value } : x)),
    }));
  }
  async function save(e, type, value) {
    e?.preventDefault();
    if (videoBusy || slideBusy) return;
    await a.run(async () => {
      await api(
        "/admin/" + (type === "brand" ? "brand" : "settings"),
        "PUT",
        type === "brand"
          ? { ...value, version: settings.version }
          : { config: value, version: settings.version },
      );
      await reload();
      a.setMessage("Settings saved.");
    });
  }
  function add(list) {
    const name = custom.trim();
    if(list==="couriers"&&!canCourier(name)){a.setMessage("Courier not enabled by Executive for this country.");return;}
    if (
      !name ||
      cfg[list].some((x) => x.name.toLowerCase() === name.toLowerCase())
    ) {
      a.setMessage("Enter a unique name.");
      return;
    }
    patch(list, [
      ...cfg[list],
      list === "payments"
        ? { name, kind: "online", enabled: false, qr: "", url: "", details: "" }
        : { name, enabled: false, pickupCode: "", notes: "", apiUrl: "" },
    ]);
    rename("");
  }
  return (
    <>
      <Message text={a.message} />
      {["designer","journey"].includes(tab) ? (
        <StoreDesigner
          mode={tab}
          savedLayout={settings.brand.homepage?.layout}
          brand={brand}
          busy={a.busy}
          save={(layout) =>
            save(null, "brand", {
              ...settings.brand,
              homepage: { ...settings.brand.homepage, layout: JSON.stringify(layout) },
            })
          }
        />
      ) : tab === "menu" ? (
        <StoreMenuEditor
          savedMenu={settings.brand.homepage?.menu}
          pages={readDesign(settings.brand.homepage?.layout).pages}
          headerLayout={settings.brand.homepage?.advancedStore?.header?.layout}
          products={products}
          busy={a.busy}
          save={(menu,rowLayout) => save(null, "brand", {
            ...brand,
            homepage: { ...brand.homepage, menu: JSON.stringify(menu),advancedStore:{...brand.homepage?.advancedStore,header:{...brand.homepage?.advancedStore?.header,layout:rowLayout}} },
          })}
        />
      ) : Object.hasOwn(contentGroups,tab) ? (
        <StoreDesigner extraTabs={tab==="hero"?[["responsiveBanners","Mobile Banners"]]:tab==="collections"?[["categoryDesigner","Category Artwork"]]:tab==="footer"?[["footerDesigner","Footer Designer"]]:[]} renderExtra={mode=><AdvancedStoreDesigner key={mode+settings.brand.slug} embedded mode={mode} settings={settings} products={products} refresh={async()=>{await reload();const fresh=await api("/admin/settings");setBrand(fresh.brand);}}/>} mode={tab} brand={brand} savedLayout={settings.brand.homepage?.layout} busy={a.busy||videoBusy||slideBusy}
          save={layout=>{const next={...brand,homepage:{...brand.homepage,layout:JSON.stringify(layout)}};setBrand(next);return save(null,"brand",next);}}
          content={tab === "store" ? (
        <div className="bzContentForm">

          <form className="form adminBrandGrid" onSubmit={(e) => save(e, "brand", brand)}>
            <Field
              label="Store name"
              value={brand.name}
              required
              maxLength={100}
              onChange={(e) => patchBrand("name", e.target.value)}
            />
            <Field
              label="Browser title"
              value={brand.browserTitle}
              required
              maxLength={120}
              onChange={(e) => patchBrand("browserTitle", e.target.value)}
            />

            <div className="bzStudioWide bzBrandMediaRow"><ImageUrlField label="Store logo URL" value={brand.logo?.startsWith("data:")?"":brand.logo} onChange={v=>patchBrand("logo",v)} onError={a.setMessage} onBusy={setSlideBusy} disabled={slideBusy}/>{brand.logo&&<img className="mediaPreview" src={brand.logo} alt="Store logo preview"/>}</div>
            <a
              href={
                (target && pagesStoreUrl(target, brand.slug)) ||
                link("/store/" + brand.slug)
              }
            >
              Open store page
            </a>
            <button disabled={a.busy || videoBusy || slideBusy} className="cta">
              Save branding
            </button>
          </form>
        </div>
      ) : (
        <div className="bzContentForm">

          <form className={"form "+(tab==="hero"?"adminHeroGrid":"")} onSubmit={(e) => save(e, "brand", brand)}>
            {tab==="story"&&<div className="bzStudioWide bzBrandMediaRow">
              <ImageUrlField label="Story image URL" value={brand.homepage?.templatePhoto?.story?.startsWith("data:")?"":brand.homepage?.templatePhoto?.story||""}
                onBusy={setSlideBusy} disabled={slideBusy} onError={a.setMessage}
                onChange={story=>setBrand(old=>({...old,homepage:{...old.homepage,templatePhoto:{...old.homepage?.templatePhoto,story}}}))}/>
              {brand.homepage?.templatePhoto?.story&&<><img className="mediaPreview" src={brand.homepage.templatePhoto.story} alt="Story image preview"/>
                <button type="button" className="secondary" disabled={slideBusy} onClick={()=>setBrand(old=>({...old,homepage:{...old.homepage,templatePhoto:{...old.homepage.templatePhoto,story:""}}}))}>Remove story image</button></>}
            </div>}
            <HomeFields
              tab={tab}
              home={brand.homepage || {}}
              products={products}
              update={(key, value) =>
                setBrand((b) => ({
                  ...b,
                  homepage: { ...b.homepage, [key]: value },
                }))
              }
            />
            {tab === "hero" && (
              <>
                <div className="bzStudioWide bzBrandMediaRow"><ImageUrlField label="Store banner URL" value={brand.banner?.startsWith("data:")?"":brand.banner} onChange={v=>patchBrand("banner",v)} onError={a.setMessage} onBusy={setSlideBusy} disabled={slideBusy}/>{brand.banner&&<img className="mediaPreview" src={brand.banner} alt="Store banner preview"/>}</div>
                <GalleryEditor
                  banners
                  photos={brand.bannerSlides || []}
                  onChange={(v) => patchBrand("bannerSlides", v)}
                  onBusy={setSlideBusy}
                />
              </>
            )}
            {["hero", "footer"].includes(tab) && (
              <StoreBrandFields
                section={tab}
                brand={brand}
                patch={patchBrand}
                onBusy={setVideoBusy}
              />
            )}
            <button disabled={a.busy || videoBusy || slideBusy} className="cta">
              Save section
            </button>
          </form>
        </div>)}/>
      ) : tab === "languages" ? (
        <StoreLanguages
          brand={brand}
          save={(v) => save(null, "brand", { ...brand, languages: v })}
          busy={a.busy}
        />
      ) : tab === "themes" ? (
        <section className="panel">
          <h3>Store &amp; Admin Theme Gallery</h3>
          <div className="themeGrid">
            {themes.map((t) => (
              <button
                key={t.id}
                style={{"--gallery-a":t.colors[0],"--gallery-b":t.colors[1],"--gallery-c":t.colors[2]}}
                disabled={a.busy}
                className={
                  "themeChoice " +
                  (settings.brand.theme === t.id ? "selected" : "")
                }
                onClick={() => save(null, "brand", { ...brand, theme: t.id })}
                aria-pressed={settings.brand.theme === t.id}
              >
                <span className="swatches">
                  {t.colors.map((c) => (
                    <i key={c} style={{ background: c }} />
                  ))}
                </span>
                <span>
                  <b>{t.name}</b>
                  <small>{t.desc} · Gradient glass</small>
                </span>
              </button>
            ))}
          </div>
        </section>
      ) : tab === "shipping" ? (
        <>
          {!guided&&<PostExToken settings={settings}/>}
          <form onSubmit={(e) => save(e, "config", cfg)} className="form adminCourierLayout">
            <section className="panel form">
              <h3>Shipping rate rules</h3>
              <p className="muted">
                Set a home city to use separate local and out-of-city base charges.
                City rates replace product-level base fees; the combined-weight surcharge
                still applies once. Leave home city blank to retain the original rule.
              </p>
              <Field label="Home city (optional)" maxLength={100} placeholder="e.g. Lahore"
                value={cfg.shipping.homeCity || ""}
                onChange={(e) => patch("shipping", {
                  ...cfg.shipping, homeCity: e.target.value,
                  homeCityCharge: cfg.shipping.homeCityCharge ?? cfg.shipping.baseCharge,
                  outCityCharge: cfg.shipping.outCityCharge ?? cfg.shipping.baseCharge,
                })} />
              {cfg.shipping.homeCity && [
                ["homeCityCharge", "Home city delivery charge (PKR)"],
                ["outCityCharge", "Out-of-city delivery charge (PKR)"],
              ].map(([k, label]) => (
                <Field key={k} label={label} type="number" min={0} max={10000000}
                  step=".01" required value={cfg.shipping[k] ?? cfg.shipping.baseCharge}
                  onChange={(e) => patch("shipping", {
                    ...cfg.shipping, [k]: e.target.value === "" ? "" : Number(e.target.value),
                  })} />
              ))}
              {[
                ["baseCharge", "Default base charge (PKR, legacy mode)"],
                ["includedWeight", "Included shipment weight (kg)"],
                ["extraPerKg", "Extra charge per additional kg (PKR)"],
              ].map(([k, l]) => (
                <Field
                  key={k}
                  label={l}
                  type="number"
                  step={k === "includedWeight" ? ".001" : ".01"}
                  min={k === "includedWeight" ? ".001" : 0}
                  required
                  value={cfg.shipping[k]}
                  onChange={(e) =>
                    patch("shipping", {
                      ...cfg.shipping,
                      [k]: e.target.value === "" ? "" : Number(e.target.value),
                    })
                  }
                />
              ))}
            </section>
            <section className="panel form">
              <h3>Courier providers</h3>{settings.region&&<p>Business region: {settings.region.businessCountryName} · Courier availability managed by Executive.</p>}{allowed?.filter(c=>c.id!=="custom"&&!cfg.couriers.some(x=>regionalCourierId(x.name)===c.id)).map(c=><button key={c.id} type="button" className="secondary" onClick={()=>patch("couriers",[...cfg.couriers,{name:c.name,enabled:false,pickupCode:"",notes:"",apiUrl:""}])}>+ {c.name}</button>)}
              <Select
                label="Default shipper"
                values={cfg.couriers
                  .filter((x) => x.enabled&&canCourier(x.name))
                  .map((x) => x.name)}
                value={cfg.defaultShipper}
                onChange={(e) => patch("defaultShipper", e.target.value)}
              />
              {cfg.couriers.map((c, i) => canCourier(c.name)&&(
                <fieldset key={i}>
                  <legend>{c.name}</legend>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={c.enabled}
                      onChange={(e) => {
                        const couriers = cfg.couriers.map((x, j) =>
                          j === i ? { ...x, enabled: e.target.checked } : x,
                        );
                        setCfg({
                          ...cfg,
                          couriers,
                          defaultShipper: couriers.some(
                            (x) => x.name === cfg.defaultShipper && x.enabled&&canCourier(x.name),
                          )
                            ? cfg.defaultShipper
                            : couriers.find((x) => x.enabled&&canCourier(x.name))?.name || "",
                        });
                      }}
                    />
                    Enable {c.name}
                  </label>
                  {(!guided||c.enabled)&&<><Field
                    label="Pickup address code"
                    value={c.pickupCode}
                    onChange={(e) =>
                      row("couriers", i, "pickupCode", e.target.value)
                    }
                  />
                  {c.name !== "PostEx" && (
                    <Field
                      label="Courier API base URL (optional)"
                      type="url"
                      value={c.apiUrl || ""}
                      onChange={(e) =>
                        row("couriers", i, "apiUrl", e.target.value)
                      }
                    />
                  )}
                  <Field
                    label="Dispatch instructions"
                    value={c.notes}
                    onChange={(e) =>
                      row("couriers", i, "notes", e.target.value)
                    }
                  /></>}
                </fieldset>
              ))}
              {canCourier("custom")&&<div className="actions">
                <Field
                  label="Custom courier name"
                  value={custom}
                  onChange={(e) => rename(e.target.value)}
                />
                <button
                  type="button"
                  className="secondary"
                  onClick={() => add("couriers")}
                >
                  Add courier
                </button>
              </div>}
            </section>
            <section className="panel form">
              <h3>WhatsApp confirmation</h3>
              <label className="check">
                <input
                  type="checkbox"
                  checked={cfg.whatsApp.enabled}
                  onChange={(e) =>
                    patch("whatsApp", {
                      ...cfg.whatsApp,
                      enabled: e.target.checked,
                    })
                  }
                />
                Show a WhatsApp confirmation link on order details
              </label>
              {[
                ["businessPhone", "Business phone"],
                ["phoneId", "Business phone ID"],
                ["template", "Template name"],
              ].map(([k, l]) => (
                <Field
                  key={k}
                  label={l}
                  value={cfg.whatsApp[k]}
                  onChange={(e) =>
                    patch("whatsApp", { ...cfg.whatsApp, [k]: e.target.value })
                  }
                />
              ))}
            </section>
            <button className="cta" disabled={a.busy}>
              Save shipping &amp; couriers
            </button>
          </form>
          {guided&&<PostExToken settings={settings} guided selected={cfg.couriers.filter(c=>c.enabled&&canCourier(c.name)).map(c=>c.name)}/>}
        </>
      ) : (
        <section className="panel">
          <h3>Payment methods</h3>
          <form className="form adminPaymentGrid" onSubmit={(e) => save(e, "config", cfg)}>
            {cfg.payments.map((p, i) => (
              <fieldset key={i}>
                <legend><PaymentIdentity adapterId={p.adapterId||p.kind} label={p.name}/></legend>{(!guided||p.enabled)&&<><label>Payment type<select value={p.kind} onChange={e=>row("payments",i,"kind",e.target.value)}><option value="online">Manual / QR / wallet</option><option value="card">Hosted HTTPS checkout</option><option value="cod">Cash on delivery</option></select></label><label>Checkout experience<select value={p.kind==="card"?"hosted":p.kind==="cod"?"cod":"manual"} onChange={e=>row("payments",i,"kind",e.target.value==="hosted"?"card":"online")} disabled={p.kind==="cod"}>{p.kind==="cod"?<option value="cod">Cash on delivery — no online checkout</option>:<><option value="manual">On-store payment instructions / QR</option><option value="hosted">Provider hosted page</option><option value="embedded" disabled>Embedded — configure an API gateway</option></>}</select></label><button type="button" className="remove" disabled={cfg.payments.length<=1} onClick={()=>patch("payments",cfg.payments.filter((_,j)=>i!==j))}>Remove payment method</button></>}
                <label className="check">
                  <input
                    type="checkbox"
                    checked={p.enabled}
                    onChange={(e) =>
                      row("payments", i, "enabled", e.target.checked)
                    }
                  />
                  Enable {p.name}
                </label>
                {(!guided||p.enabled)&&<><Field
                  label="Display name"
                  value={p.name}
                  required
                  onChange={(e) => row("payments", i, "name", e.target.value)}
                />
                {(!guided||p.kind!=="cod")&&<><Field
                  label="Payment instructions / account details"
                  value={p.details}
                  onChange={(e) =>
                    row("payments", i, "details", e.target.value)
                  }
                />
                {p.kind === "card" && (
                  <Field
                    label="Hosted card payment link (HTTPS)"
                    type="url"
                    required={p.enabled}
                    value={p.url}
                    onChange={(e) => row("payments", i, "url", e.target.value)}
                  />
                )}
                <ImageField
                  label="Upload QR image"
                  value={p.qr}
                  onChange={(v) => row("payments", i, "qr", v)}
                  error={a.setMessage}
                />
                {!p.qr.startsWith("data:") && (
                  <Field
                    label="QR image URL (optional)"
                    value={p.qr}
                    type="url"
                    onChange={(e) => row("payments", i, "qr", e.target.value)}
                  />
                )}</>}</>}
              </fieldset>
            ))}
            <div className="actions">
              <Field
                label="Custom payment name"
                value={custom}
                onChange={(e) => rename(e.target.value)}
              />
              <button
                className="secondary"
                type="button"
                onClick={() => add("payments")}
              >
                Add payment method
              </button>
            </div>
            <button className="cta" disabled={a.busy}>
              Save payment settings
            </button>
          </form>
        </section>
      )}
    </>
  );
}