import {observeRequest} from "../local/polling.mjs";
import {shouldLoseAccess} from "./sessionAccess.mjs";
import {headerTokens} from "../../checkout-service/canvasAppearance.mjs";
import { link, engineFavicon, local } from "./navigation";
import React, { useEffect, useState } from "react";
import { themes } from "./themes";
import {buildzyFavicon} from "./buildzyBrand.js";

export const money = (n) =>
  "PKR " + Number(n).toLocaleString("en-PK", { maximumFractionDigits: 2 });
export const statuses = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];
export function api(path, method = "GET", body) {
  return observeRequest(sendApi(path,method,body));
}
async function sendApi(path, method, body) {
  if (local) {
    try {
      const result = await window.NW_LOCAL.request(path, method, body);
      if (method !== "GET" && /^\/admin\/(brand|settings|newsletter-rule|products)(?:[/?]|$)/.test(path)) window.dispatchEvent(new Event("nw-catalog-saved"));
      return result;
    } catch (e) {
      if (shouldLoseAccess(path,e))
        window.dispatchEvent(
          new CustomEvent("access-lost", { detail: e.message }),
        );
      throw e;
    }
  }
  const binary = body instanceof Blob;
  const res = await fetch("/api" + path, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      "X-NW-Request": "portal",
      ...(body ? { "Content-Type": binary ? body.type : "application/json" } : {}),
    },
    body: binary ? body : body ? JSON.stringify(body) : undefined,
  });
  const data = await res.text();
  let result;
  try {
    result = data ? JSON.parse(data) : null;
  } catch {
    result = null;
  }
  if (!res.ok) {
    const err = new Error(
      result?.message ||
        {
          401: "Please sign in with your email and password.",
          403: "Access denied.",
          404: "Record unavailable.",
          429: "Too many attempts. Try again in five minutes.",
        }[res.status] ||
        "The request failed. Please try again.",
    );
    err.status = res.status;err.retryAfter=Number(res.headers.get("Retry-After"))||0;err.code=result?.code;err.tenantMaintenance=result?.status==="tenant-maintenance";
    if (shouldLoseAccess(path,err))
      window.dispatchEvent(
        new CustomEvent("access-lost", { detail: err.message }),
      );
    throw err;
  }
  return result;
}
export function useAction() {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const lock = React.useRef(false);
  async function run(fn) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setMessage(e.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { message, setMessage, busy, run };
}

export { engineFavicon };
export function useTheme(brand,role) {
  useEffect(() => {
    const t =
      themes.find((t) => t.id === brand?.theme) ||
      themes.find((t) => t.id === "royal");
    document.documentElement.dataset.glass = "true";
    document.documentElement.dataset.storeTheme = t.id;
    for (const [key, value] of Object.entries(t.vars))
      document.documentElement.style.setProperty("--" + key, value);
    document.title = role==="owner"?"Buildzy · Executive":role==="admin"?(brand?.name?brand.name+" · Buildzy Admin":"Buildzy · Admin"):(brand?.browserTitle || brand?.name || (/executive|owner/i.test(location.pathname)?"Store Engine":"E-Com Store Engine"));
    const favicon = document.querySelector("link[rel=icon]") || document.createElement("link");
    favicon.rel = "icon";
    favicon.href = brand?.logo || (role?buildzyFavicon(t.id):engineFavicon);
    if (!favicon.parentNode) document.head.appendChild(favicon);
  }, [brand?.theme, brand?.browserTitle, brand?.name, brand?.logo, brand?.slug,role]);
}
export function Header({ brand, children, design, menuRow, canvasSearch, canvasTools }) {
  const h=design?.canvas?.header,use=!!h?.useCustom;
  const colors=headerTokens(h);
  const hideName=use?!h.textOnly&&!h.showName:design?.logoText==="hidden";
  return (
    <header className={"top"+(use?" bzCanvasLogoApplied":"")+(canvasTools?" bzCanvasSearchHeader":"")} data-search-slot={canvasTools&&canvasSearch?design.canvas.search:undefined} data-section={design && "header"}
      data-canvas-hover={use?h.hover:undefined} data-logo-align={use?undefined:design?.logoAlign} data-desktop={use?h.desktop:undefined} data-mobile={use?h.mobile:undefined}
      style={use?{"--bz-logo-width":h.desktopWidth+"px","--bz-logo-mobile":h.mobileWidth+"px","--bz-logo-bg":colors.fill,"--bz-logo-color":colors.ink}:undefined}>
      <div className="brand bzCanvasEffectTarget" data-logo-text={use?(hideName?"hidden":"beside"):design?.logoText}>
        {!(use&&h.textOnly)&&<img className="logo" src={(use&&h.logo)||brand?.logo||engineFavicon} data-shape={use?h.fit:design?.logoShape} data-size={use?undefined:design?.logoSize} alt={hideName?brand?.name:""}/>}
        {!hideName&&<span>{brand?.name || "E-Com Store Engine"}</span>}
      </div>
      {canvasTools&&<div className="bzCanvasHeaderSearch">{canvasTools}</div>}
      <nav className="nav">{children}</nav>{menuRow}
    </header>
  );
}
export function Field({ label, ...props }) {
  return (
    <label>
      {label}
      <input aria-label={label} {...props} />
    </label>
  );
}
export function Select({ label, values, ...props }) {
  return (
    <label>
      {label}
      <select aria-label={label} {...props}>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
export function ImageField({ label, value, onChange, error }) {
  async function load(file) {
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 1024 * 1024
    ) {
      error("Choose a PNG, JPG or WebP image up to 1 MiB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result);
    reader.onerror = () => error("Image could not be read.");
    reader.readAsDataURL(file);
  }
  return (
    <div className="imageField">
      <Field
        label={label}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => load(e.target.files[0])}
      />
      {value && (
        <div>
          <img src={value} alt={label + " preview"} />
          <button type="button" className="remove" onClick={() => onChange("")}>
            Remove image
          </button>
        </div>
      )}
    </div>
  );
}
export function Message({ text }) {
  return text ? (
    <p className="feedback" role="status">
      {text}
    </p>
  ) : null;
}
export function exportJson(name, data) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function dayLocal(iso) {
  const d = new Date(iso);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
