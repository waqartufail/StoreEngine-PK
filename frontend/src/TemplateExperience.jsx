import React, { useEffect, useState } from "react";

const festivals = {
  "new-year": "New Year", "lunar-new-year": "Lunar New Year", diwali: "Festival of Lights",
  eid: "Eid", christmas: "Holiday Season", halloween: "Halloween",
  "black-friday": "Black Friday", valentines: "Valentine’s Day",
  spring: "Spring Collection", summer: "Summer Collection",
};

// Only pre-defined visual styles and plain-text copy; no imported HTML or JS.
export default function TemplateExperience({ brand, productId }) {
  const experience = brand?.homepage?.templateExperience || {};
  const look = experience.style || "classic";
  const festival = look === "festival" ? festivals[experience.festival] : "";
  const title = typeof experience.popupTitle === "string" ? experience.popupTitle : "";
  const message = typeof experience.popupBody === "string" ? experience.popupBody : "";
  const storageKey = "storeengine-template-popup:" + (brand?.slug || brand?.name || "store") + ":" + title;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.templateLook = look;
    const tier=brand?.homepage?.templatePhoto?.tier;if(["Basic","Silver","Gold"].includes(tier))root.dataset.templateTier=tier;else delete root.dataset.templateTier;
    return () => { delete root.dataset.templateLook;delete root.dataset.templateTier; };
  }, [look,brand?.homepage?.templatePhoto?.tier]);
  useEffect(() => {
    if (look !== "popup" || productId || !title) { setOpen(false); return; }
    try { if (sessionStorage.getItem(storageKey)) return; } catch {}
    const timer = setTimeout(() => setOpen(true), 1100);
    return () => clearTimeout(timer);
  }, [look, productId, storageKey, title]);
  useEffect(() => {
    if (!open) return;
    const escape = event => { if (event.key === "Escape") close(); };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [open, storageKey]);
  function close() {
    setOpen(false);
    try { sessionStorage.setItem(storageKey, "dismissed"); } catch {}
  }

  return <>
    {festival && !productId && <div className="templateFestivalBanner" role="note">
      <span aria-hidden="true">✦</span>
      <strong>{festival}</strong>
      <span>Explore the collection</span>
      <span aria-hidden="true">✦</span>
    </div>}
    {open && <div className="templateOfferOverlay" onMouseDown={event => {
      if (event.target === event.currentTarget) close();
    }}>
      <section className="templateOfferDialog" role="dialog" aria-modal="true" aria-label="Store promotion">
        <button className="templateOfferClose" type="button" aria-label="Close promotion" onClick={close}>×</button>
        <span className="templateOfferSpark" aria-hidden="true">✦ ✧ ✦</span>
        <p className="eyebrow">{brand.name}</p>
        <h2>{title}</h2>
        {message && <p>{message}</p>}
        <a className="cta" href="#catalog" onClick={close}>Browse collection</a>
      </section>
    </div>}
  </>;
}
