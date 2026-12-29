import React from "react";
import { createRoot } from "react-dom/client";
import Store, { Directory } from "../src/Store";
import StoreStatus from "../src/StoreStatus";
import { currentPath } from "../src/navigation";
import "../src/style.css";
const subscribe = (fn) => {
  window.addEventListener("hashchange", fn);
  window.addEventListener("nw-store-changed", fn);
  return () => {
    window.removeEventListener("hashchange", fn);
    window.removeEventListener("nw-store-changed", fn);
  };
};
function App() {
  React.useSyncExternalStore(
    subscribe,
    () => currentPath() + ":" + window.NW_LOCAL.slug,
  );
  const path = currentPath();

  const match = path.match(/^\/store\/([a-z0-9-]+)(?:\/products\/(\d+))?$/);
  const strict = window.NW_LOCAL.strictStore;
  const fixed = window.NW_LOCAL.fixedDomain;
  const explicit = new URLSearchParams(location.search).get("store");
  const slug = fixed ? window.NW_LOCAL.slug : strict ? (explicit ?? match?.[1]) : window.NW_LOCAL.published
    ? window.NW_LOCAL.slug : match?.[1] || window.NW_LOCAL.slug;
  const mismatch = match && match[1] !== slug;
  React.useEffect(() => {
    if (fixed) { if (mismatch || explicit !== null) { const url=new URL(location.href);url.searchParams.delete("store");if(mismatch)url.hash="";history.replaceState(null,"",url); } }
    else if (strict && match && (!explicit || mismatch)) {
      const url=new URL(location.href);
      url.searchParams.set("store",slug);
      if (mismatch) url.hash="";
      history.replaceState(null,"",url);
    } else if (mismatch && window.NW_LOCAL.multiStore) {
      const url = new URL(location.href);
      url.searchParams.set("store", match[1]);
      location.replace(url.href);
    }
  }, [path, slug, fixed]);
  if (mismatch && !strict)
    return <StoreStatus mode="unavailable" slug={slug}/>;
  if (!slug || (path === "/store" && !window.NW_LOCAL.published)) return <Directory />;
  const sharedProduct = new URLSearchParams(location.search).get("product");
  const productId = !mismatch && (match?.[2] || (!path && (fixed || explicit === slug) && /^[a-z0-9-]{1,100}$/.test(sharedProduct || "") ? sharedProduct : undefined));
  return <Store key={slug} slug={slug} productId={window.NW_LOCAL.previewProduct || productId || undefined} />;
}
createRoot(document.getElementById("root")).render(<App />);
