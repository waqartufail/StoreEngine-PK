import {CanvasCopy} from "./CanvasInlineCopy";
import {CanvasIcon} from "./CanvasSurface";
import React, { useState } from "react";
import { link, storefrontUrl } from "./navigation";
import {readMenuAppearance,menuAppearanceStyle} from "./menuConfig";
import "./storeMenuAppearance.css";

export default function StoreMenu({ menu, slug, productId, categoryUrl, onCategory, t, inline = false, mega=false, categoryArt=[],pages={},customPage=false,canvasHeader,preview=false }) {
  const [expanded, setExpanded] = useState(false);
  if (!menu.enabled || !menu.items.length) return null;
  const home = link("/store/" + slug);

  function destination(item) {
    if (item.kind === "home") return home;
    if(item.kind==="page"&&pages[item.value]?.published){const u=storefrontUrl(home);u.searchParams.set("page",item.value);return u.href;}
    if (item.kind === "catalog") {
      if(menu.fullCatalog){const u=storefrontUrl(home);u.searchParams.set("catalog","1");u.hash="catalog";return u.href;}
      return productId||customPage ? home + "#catalog" : "#catalog";
    }
    if (item.kind === "category") return categoryUrl(item.value);
    if (item.kind === "product" && /^\d+$/.test(item.value))
      return link("/store/" + slug + "/products/" + item.value);
    if (item.kind === "external") {
      try { const url = new URL(item.value); if (url.protocol === "https:" && !url.username && !url.password) return url.href; }
      catch { /* Treat malformed or unsafe destinations as disabled. */ }
    }
    return "";
  }

  function navigate(item, e) {
    if(preview){e.preventDefault();setExpanded(false);return;}
    if (item.kind === "category" && !productId&&!customPage && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      onCategory(item.value);
      document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
    }
    if (item.kind === "catalog" && !menu.fullCatalog && !productId&&!customPage) {
      e.preventDefault();
      onCategory("");
      document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
    }
    setExpanded(false);
  }

  function renderLink(item, key, copyField) {
    const href = destination(item);
    return href ? <a key={key} className="shopMenuLink" href={href}
      {...(item.kind === "external" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      onClick={e => navigate(item, e)}>{mega&&item.kind==="category"&&categoryArt.find(x=>x.category===item.value)?.image&&<img src={categoryArt.find(x=>x.category===item.value).image} alt="" loading="lazy"/>}<CanvasCopy field={copyField}>{t(item.label, item.label)}</CanvasCopy></a> : null;
  }
  function fitDropdown(event){
    const group=event.currentTarget;if(!mega||!group.open)return;
    const box=group.querySelector(".shopMenuDropdown");
    if(!box)return;
    const stage=group.closest(".bzVisualHeaderGroup")?.getBoundingClientRect();
    const left=Math.max(6,stage?.left??0),right=Math.min(document.documentElement.clientWidth-6,stage?.right??Infinity);
    box.style.setProperty("--bz-mega-region",Math.max(160,right-left-8)+"px");
    box.style.removeProperty("--bz-mega-offset");
    if(getComputedStyle(box).position!=="absolute")return;
    const r=box.getBoundingClientRect();
    box.style.setProperty("--bz-mega-offset",Math.max(left-r.left,Math.min(0,right-r.right))+"px");
  }
  function renderItem(item, index) {
    if (item.kind !== "group") return renderLink(item, index, "items."+index+".label");
    if (!item.children?.length) return null;
    return <details className="shopMenuGroup" key={index} onToggle={fitDropdown}>
      <summary><CanvasCopy field={"items."+index+".label"}>{t(item.label, item.label)}</CanvasCopy> <span aria-hidden="true">⌄</span></summary>
      <div className="shopMenuDropdown" data-mega={mega}>
        {item.children.map((child, childIndex) => renderLink(child, childIndex,"items."+index+".children."+childIndex+".label"))}
      </div>
    </details>;
  }

  const appearance=readMenuAppearance(menu.appearance);
  return <div className="shopMenu" data-color-mode={appearance.mode} data-canvas-hover={menu.effect} data-custom-ink={!!appearance.text} style={menuAppearanceStyle(appearance,canvasHeader?.useCustom?canvasHeader:undefined)} role="navigation" aria-label={t("Store navigation", "Store navigation")}
    data-placement={menu.placement} data-style={menu.style} data-align={menu.alignment} data-density={menu.density}
    data-inline={inline} data-crowded={menu.items.length > 5}>
    <button className="shopMenuToggle" type="button" aria-expanded={expanded} onClick={() => setExpanded(open => !open)}>
      {canvasHeader?<CanvasIcon kind="menu" header={canvasHeader}/>:<span aria-hidden="true">☰</span>} {t("Menu", "Menu")}
    </button>
    <div className="shopMenuLinks" data-open={expanded}>{menu.items.map(renderItem)}</div>
  </div>;
}