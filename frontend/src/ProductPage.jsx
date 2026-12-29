import VariantSelector,{useVariantSelection} from "./VariantSelector.jsx";
import { ProductRating } from "./CustomerFeatures";
import NetSize from "./NetSize";
import { categories } from "./categories";
import { Description } from "./Description";
import ProductShare from "./ProductShare";
import { rememberProduct, suggest } from "./suggestions";
import React, { useEffect, useState } from "react";
import { money } from "./ui";
import { link, logo } from "./navigation";
export function ProductPhoto({ sources, alt, className = "", lazy = false }) {
  const [failed, setFailed] = useState([]);
  const src = sources.find((s) => s && !failed.includes(s));
  if (!src) return <span className="photoMissing">Photo unavailable</span>;
  return (
    <img
      className={className}
      src={src}
      loading={lazy?"lazy":"eager"} decoding="async"
      referrerPolicy="no-referrer"
      alt={alt}
      onError={() => setFailed((list) => [...list, src])}
    />
  );
}
export default function ProductPage({
  product: p,
  brand,
  variantMode="select",
  slug,
  products,
  historyKey,
  t,
  fmt,
  catLabel,
  bag,
  quantity,
  add,
  renderSuggestedCard,
  cardGridStyle,
}) {
  const [selected, choose] = useState(null);
  const [recent, setRecent] = useState([]);
  const [variantId, setVariantId] = useVariantSelection(p);
  useEffect(() => {
    if (p) setRecent(rememberProduct(historyKey, p.id));
  }, [historyKey, p?.id]);
  const back = link("/store/" + slug);
  if (!p)
    return (
      <main className="wrap">
        <h1>{t("Product unavailable")}</h1>
        <a href={back}>{t("Back to store")}</a>
      </main>
    );
  const variant = p.variants?.find(v=>v.id===variantId);
  const available = p.variants?.length ? (variant?.stock ?? 0) : p.stock;
  const selectedQuantity = variant ? (bag[p.id + ':' + variant.id] || 0) : quantity;
  const suggested = suggest(products, p, recent, bag);
  const photos = [
    ...new Set([p.imageUrl, ...(p.gallery || []),...(p.variants||[]).map(v=>v.imageUrl)].filter(Boolean)),
  ];
  const index = Math.min(selected ?? Math.max(0,photos.indexOf(variant?.imageUrl)), Math.max(0, photos.length - 1));
  return (
    <main className="wrap">
      <a href={back}>← {t("Back to store")}</a>
      <div className="detailGrid">
        <section>
          <div className="detailPhoto">
            <ProductPhoto
              sources={[photos[index], ...photos, brand.logo, logo]}
              alt={p.seo?.imageAlt||p.name}
            />
          </div>
          {photos.length > 1 && (
            <div className="thumbnails" aria-label="Product gallery">
              {photos.map((src, i) => (
                <button
                  key={src}
                  aria-label={t("View photo") + " " + (i + 1)}
                  aria-pressed={index === i}
                  onClick={() => choose(i)}
                >
                  <ProductPhoto sources={[src]} alt={(p.seo?.imageAlt||p.name)+" — Photo "+(i+1)} />
                </button>
              ))}
            </div>
          )}
        </section>
        <section className="panel">
          <span className="eyebrow">
            {categories(p.category).map(catLabel).join(", ")}
          </span>
          <h1>{p.name}</h1>
          <NetSize product={p} />
          <Description text={p.description || ""} />
          {p.productType==="digital"&&<p className="statusPill">Digital delivery · Online payment</p>}
          {p.productType==="bundle"&&<section><h3>Bundle contents</h3>{(p.bundleItems||[]).map(i=><p key={i.productId}>{products.find(x=>x.id===i.productId)?.name||"Bundle component"} × {i.quantity}</p>)}</section>}
          {!!p.customFields?.length&&<section><h3>Specifications</h3><dl>{p.customFields.map((f,i)=><div className="row" key={i}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl></section>}
          {p.promoLabel && (
            <p>
              <span className="statusPill">{p.promoLabel}</span>{" "}
              <del>{fmt(p.price)}</del>
            </p>
          )}
          <h2>{fmt(p.salePrice)}</h2>
          {p.variants?.length > 0 && <VariantSelector product={p} mode={variantMode==="detail"?"select":variantMode} value={variant?.id||""} onChange={id=>{setVariantId(id);const image=p.variants.find(v=>v.id===id)?.imageUrl;choose(Math.max(0,photos.indexOf(image)));}} t={t}/>}
          <p>{p.variants?.length && !variant ? (p.variantPlaceholder?.trim() || (p.variantOptionName?.trim() ? "Select "+p.variantOptionName.trim() : "Choose an option")) : available ? available + " " + t("available") : t("Out of stock")}</p>
          <button className="cta" disabled={available <= selectedQuantity || (p.variants?.length > 0 && !variant)} onClick={()=>add(variant?.id)}>
            {t("Add to bag")}
          </button>
          <ProductShare home={brand.homepage} slug={slug} product={p} t={t} />
          {p.details && (
            <>
              <h3>{t("Product details")}</h3>
              <Description text={p.details} />
            </>
          )}
          {p.disclosures && (
            <section className="productDisclosures">
              <h3>{t("Product disclosures")}</h3>
              <p>{p.disclosures}</p>
            </section>
          )}
          <ProductRating slug={slug} id={p.id} t={t} />
        </section>
      </div>
      {suggested.length > 0 && (
        <section className="suggestions" aria-label="Suggested products">
          <h2>{t("You may also like")}</h2>
          <div className={renderSuggestedCard?"bzCanvasCardGrid":"suggestGrid"} style={cardGridStyle}>
            {suggested.map(renderSuggestedCard||((x) => (
              <a
                className="suggestCard"
                key={x.id}
                href={link("/store/" + slug + "/products/" + x.id)}
              >
                <span className="suggestPhoto">
                  <ProductPhoto
                    sources={[
                      x.imageUrl,
                      ...(x.gallery || []),
                      brand.logo,
                      logo,
                    ]}
                    lazy alt=""
                  />
                </span>
                <small>{categories(x.category).map(catLabel).join(", ")}</small>
                <strong>{x.name}</strong>
                <NetSize product={x} />
                <span>{fmt(x.salePrice)}</span>
              </a>
            )))}
          </div>
        </section>
      )}
    </main>
  );
}