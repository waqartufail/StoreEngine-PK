import React from "react";
import {readAllPages} from "./pagedRead.js";
import { Field, api } from "./ui";
import { link, logo } from "./navigation";
import { matchesCategory } from "./categories";
import { ProductPhoto } from "./ProductPage";
import { DescriptionEditor } from "./Description";
import { sharePlatforms, readSharePlatforms } from "./shareConfig.js";

export const sections = {
  hero: [
    "Hero banner",
    [
      ["heroKicker", "Small heading"],
      ["heroTitle", "Main heading", "Good things."],
      ["heroAccent", "Second heading line", "Better living."],
      [
        "heroText",
        "Banner description",
        "Discover useful, well-designed essentials for your everyday life.",
      ],
      ["heroButton", "Shop button text", "Explore collection"],
    ],
  ],
  collections: [
    "Category showcase",
    [["categoryTitle", "Section heading", "Shop by category"]],
  ],
  featured: [
    "Featured products",
    [["featuredTitle", "Section heading", "Featured products"]],
  ],
  catalog: [
    "Catalog section",
    [
      ["catalogKicker", "Small heading", "THE COLLECTION"],
      ["catalogTitle", "Section heading", "Shop essentials"],
    ],
  ],
  story: [
    "Store story",
    [
      ["storyTitle", "Section heading", "Our story"],
      ["storyText", "Story text"],
    ],
  ],
  footer: ["Footer", [["footerText", "Footer message"]]],
};
function BestSellers({products,update}) {
  const [busy,setBusy]=React.useState(false);
  const [message,setMessage]=React.useState("");
  async function select(){
    setBusy(true);
    try {
      const orders=await readAllPages(api,"/admin/orders");
      const totals=new Map();
      for(const order of orders){
        if(order.status!=="Delivered")continue;
        for(const [index,item] of (order.items||[]).entries()){
          const id=item.productId??item.id;
          const returned=(order.returns||[]).filter(r=>r.line===index&&r.status==="Received").reduce((sum,r)=>sum+r.quantity,0);
          const qty=item.quantity-returned;
          if(Number.isSafeInteger(qty)&&qty>0)totals.set(id,(totals.get(id)||0)+qty);
        }
      }
      const top=products.filter(p=>p.published!==false&&p.stock>0&&(!p.publishAt||Date.parse(p.publishAt)<=Date.now())&&totals.has(p.id))
        .sort((a,b)=>totals.get(b.id)-totals.get(a.id)||a.id-b.id).slice(0,4);
      if(!top.length){setMessage("No in-stock items with delivered sales yet. Your selection is unchanged.");return;}
      update("featuredIds",top.map(p=>p.id).join(","));
      setMessage("Selected "+top.length+" best sellers. Save the section to publish.");
    } catch(error){setMessage(error.message);}
    finally{setBusy(false);}
  }
  return <><button className="secondary" type="button" disabled={busy} onClick={select}>Select best sellers</button>
    <small>Up to four published, in-stock products ranked by delivered units after received returns.</small>
    {message&&<p role="status">{message}</p>}</>;
}
export function HomeFields({ tab, home, update, products }) {
  const selected = (home.featuredIds || "").split(",").filter(Boolean);
  return (
    <>
      {["collections", "featured", "story"].includes(tab) && (
        <label className="check">
          <input
            type="checkbox"
            checked={home[tab + "Visible"] !== "off"}
            onChange={(e) =>
              update(tab + "Visible", e.target.checked ? "on" : "off")
            }
          />
          Show this section
        </label>
      )}
      {sections[tab][1].map(([key, label, fallback]) => key === "storyText" ? (
        <DescriptionEditor key={key} value={String(home[key] ?? "").replace(/\r\n?/g, "\n")} onChange={v => update(key, v)} maxLength={2400} label="Our story" allowTable={false} />
      ) : (
        <Field
          key={key}
          label={label}
          maxLength={key === "storyText" ? 2400 : 300}
          value={home[key] ?? fallback ?? ""}
          placeholder={key === "heroKicker" ? "Store name" : ""}
          onChange={(e) => update(key, e.target.value)}
        />
      ))}
      {tab === "footer" && (
        <fieldset className="bzAdminChoices">
          <legend>Footer sections</legend>
          {[["footerNameVisible","Store name"],["footerMessageVisible","Footer message"],["footerCategoriesVisible","Categories"],["footerSocialVisible","Social profile links"]].map(([key,label]) => (
            <label className="check" key={key}><input type="checkbox" checked={home[key] !== "off"}
              onChange={e => update(key, e.target.checked ? "on" : "off")} />{label}</label>
          ))}
        </fieldset>
      )}
      {tab === "catalog" && (
        <fieldset>
          <legend>Product sharing</legend>
          <label className="check"><input type="checkbox" checked={home.productShareEnabled === "on"}
            onChange={e => update("productShareEnabled", e.target.checked ? "on" : "off")} />Enable product sharing</label>
          <p className="muted">Choose which buttons appear below product cards and on product detail pages. Instagram uses the device share sheet or copy-link fallback.</p>
          <div className="bzAdminChoices">{sharePlatforms.map(({id,label}) => (
            <label className="check" key={id}><input type="checkbox" disabled={home.productShareEnabled !== "on"}
              checked={readSharePlatforms(home.productSharePlatforms).includes(id)}
              onChange={e => {
                const selected = readSharePlatforms(home.productSharePlatforms);
                update("productSharePlatforms", (e.target.checked ? [...selected,id] : selected.filter(x=>x!==id)).join(","));
              }} />{label}</label>
          ))}</div>
        </fieldset>
      )}
      {tab === "hero" && (
        <Field
          label="Seconds per slide"
          type="number"
          required
          min="2"
          max="30"
          value={home.slideSeconds ?? "5"}
          onChange={(e) => update("slideSeconds", e.target.value)}
        />
      )}
      {tab === "featured" && (
        <fieldset>
          <legend>Products to feature</legend>
          <BestSellers products={products} update={update}/>
          <p className="muted">
            Leave the selection empty to feature the newest four products.
          </p>
          <div className="bzAdminChoices">{products.map((p) => (
            <label className="check" key={p.id}>
              <input
                type="checkbox"
                checked={selected.includes(String(p.id))}
                onChange={(e) =>
                  update(
                    "featuredIds",
                    (e.target.checked
                      ? [...selected, String(p.id)]
                      : selected.filter((id) => id !== String(p.id))
                    ).join(","),
                  )
                }
              />
              {p.name}
            </label>
          ))}</div>
        </fieldset>
      )}
    </>
  );
}
export function Showcase({
  section,
  design,
  home,
  products,
  choices,
  slug,
  categoryUrl,
  pick,
  catLabel,
  t,
  fmt,
}) {
  const ids = (home.featuredIds || "").split(",").filter(Boolean);
  const featured = ids.length
    ? ids.map((id) => products.find((p) => String(p.id) === id)).filter(Boolean)
    : [...products].sort((a, b) => b.id - a.id).slice(0, 4);
  return (
    <>
      {section === "collections" &&
        home.collectionsVisible !== "off" &&
        choices.length > 0 && (
          <section className="wrap homeBand" data-section="collections">
            <h2>
              {t(
                "home:categoryTitle",
                home.categoryTitle ?? "Shop by category",
              )}
            </h2>
            <div className="categoryShelf" data-shelf={design.categoriesLayout}>
              {choices.map((c) => {
                const p = products.find(
                  (p) =>
                    matchesCategory(p.category, c) &&
                    (p.imageUrl || p.gallery?.length),
                );
                return (
                  <a
                    href={categoryUrl(c)}
                    key={c}
                    onClick={(e) => {
                      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                      e.preventDefault();
                      pick(c);
                      document.getElementById("catalog")?.scrollIntoView();
                    }}
                  >
                    {p && (
                      <ProductPhoto
                        sources={[p.imageUrl, ...(p.gallery || [])]}
                        alt=""
                      />
                    )}
                    <strong>{catLabel(c)}</strong>
                    <span aria-hidden="true">↗</span>
                  </a>
                );
              })}
            </div>
          </section>
        )}
      {section === "featured" &&
        home.featuredVisible !== "off" &&
        featured.length > 0 && (
          <section className="featuredBand" data-section="featured">
            <div className="wrap homeBand">
              <h2>
                {t(
                  "home:featuredTitle",
                  home.featuredTitle ?? "Featured products",
                )}
              </h2>
              <div className="featuredShelf" data-shelf={design.featuredLayout}>
                {featured.map((p) => (
                  <a
                    key={p.id}
                    href={link("/store/" + slug + "/products/" + p.id)}
                    aria-label={p.name + " · " + fmt(p.salePrice)}
                  >
                    <ProductPhoto
                      sources={[p.imageUrl, ...(p.gallery || []), logo]}
                      alt=""
                    />
                    <div>
                      <strong>{p.name}</strong>
                      <small>{fmt(p.salePrice)}</small>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </section>
        )}
    </>
  );
}