import { serviceClient, serviceOrigin } from "./checkoutClient";
import { watchPublishedCatalog } from "./publishedUpdates";
import logo from "../public/natur-wala.png";
import { pagesLocation, validSlug } from "../src/pagesLocation";
import { catalogRequest, remoteCatalog } from "./remoteCatalog";
const catalog = JSON.parse(document.getElementById("catalog-data").textContent);
const connection = JSON.parse(
  document.getElementById("connection-data").textContent,
);
const preview =
  window.parent !== window && location.protocol === "about:" &&
  typeof connection.preview === "string" &&
  /^[a-z][a-z0-9-]{0,85}$/.test(
    connection.preview,
  ) &&
  connection.preview;
if (!preview && !connection.apiOrigin && location.protocol !== "file:" && !serviceOrigin()) {
  document.getElementById("root").textContent = "This storefront export needs a shared checkout service. Open the store link from Admin.";
  throw Error("Shared checkout is required.");
}
const service = !preview && !connection.apiOrigin && serviceOrigin();
const target = !service && !preview && !connection.apiOrigin && pagesLocation();
const url = new URL(location.href);
const hashShop = () =>
  location.hash.match(/^#\/store\/([a-z0-9-]+)(?:\/|$)/)?.[1];
const selected = connection.customDomain ? connection.slug : url.searchParams.get("store") ?? hashShop();
const slug =
  !preview && selected !== undefined
    ? selected
    : connection.slug || catalog.brand.slug;
if (!preview && selected !== undefined && validSlug(selected)) {
  if (connection.customDomain) url.searchParams.delete("store");
  else url.searchParams.set("store", selected);
  // A copied link with conflicting store IDs must never open the other store's product.
  if (hashShop() && hashShop() !== selected) url.hash = "";
  history.replaceState(null, "", url);
}
async function connected(path, method = "GET", body) {
  const origin = new URL(connection.apiOrigin);
  if (
    origin.protocol !== "https:" &&
    !["localhost", "127.0.0.1"].includes(origin.hostname)
  )
    throw Error("Use an HTTPS API origin.");
  if (
    ![
      "/stores/" + slug,
      "/stores/" + slug + "/orders",
      "/stores/" + slug + "/customer/account",
      "/stores/" + slug + "/customer/history",
      "/stores/" + slug + "/customer/addresses",
      "/stores/" + slug + "/customer/payments",
      "/stores/" + slug + "/customer/wishlist",
      "/stores/" + slug + "/search-analytics",
      "/stores/" + slug + "/affiliate-click",
      "/stores/" + slug + "/customer/rewards",
      "/stores/" + slug + "/abandoned",
      "/stores/" + slug + "/gift-card",
      "/stores/" + slug + "/tracking",
      "/stores/" + slug + "/revision",
      "/stores/" + slug + "/newsletter",
      "/stores/" + slug + "/coupon",
      "/stores/" + slug + "/traffic",
    ].includes(path) &&
    !(
      path.startsWith("/stores/" + slug + "/products/") &&
      /^\d+\/rating$/.test(
        path.slice(("/stores/" + slug + "/products/").length),
      )
    )
  )
    throw Error("Store unavailable.");
  const res = await fetch(origin.origin + "/api" + path, {
    method,
    credentials: "omit",
    cache: "no-store",
    headers: body
      ? { "Content-Type": "application/json", "X-NW-Request": "portal" }
      : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok)
    throw Object.assign(Error(data?.message || "Store request failed."), {
      status: res.status,
    });
  return data;
}
window.NW_LOCAL = {
  preview,
  previewCustomer:preview&&connection.previewCustomer==="signed"?"signed":"guest",
  previewPage:preview&&/^page-[a-z0-9-]{1,64}$/.test(connection.previewPage||"")?connection.previewPage:undefined,
  previewProduct:preview&&Number.isSafeInteger(Number(connection.previewProduct))?String(connection.previewProduct):undefined,
  request: preview
    ? async (path, method = "GET") => {
        if (method !== "GET") throw Error("Layout preview is read-only.");
        return path.endsWith("/revision") ? catalog.revision : catalog;
      }
    : connection.apiOrigin
      ? connected
      : catalogRequest(catalog),
  logo,
  slug,
  scope:
    "NaturWala.Customer:" +
    location.pathname.replace(/index\.html$/, "") +
    ":" +
    (connection.apiOrigin || "snapshot") +
    ":" +
    (target ? catalog.brand.slug : slug),
  multiStore: Boolean(target || connection.apiOrigin || service),
  checkoutOrigin: service,
  published: true,
  fixedDomain: Boolean(connection.customDomain),
  authEnvironment: connection.customDomain?connection.authEnvironment:undefined,
  simulated: !connection.apiOrigin && !service,
};
if (preview) {
  document.addEventListener(
    "click",
    (e) => {
      if (e.target.closest("a,button")) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );
  document.addEventListener("submit", (e) => e.preventDefault());
}
if (service) {
  const client = serviceClient(service);
  window.NW_LOCAL.scope =
    "NaturWala.Live:" + service + ":" + new URL(".", location.href).pathname;
  window.NW_LOCAL.request = client;
  (async () => {
    const current = selected ?? (connection.slug || catalog.brand?.slug);
    if (!validSlug(current)) throw Error("Invalid store link.");
    window.NW_LOCAL.slug = current;
    require("./store-root.jsx");
  })().catch((e) => {
    document.getElementById("root").textContent = e.message;
  });
} else if (target) {
  document.getElementById("root").textContent = "Opening store…";
  const remote = remoteCatalog(target, catalog, selected, (next) => {
    if (window.NW_LOCAL.slug === next) return;
    window.NW_LOCAL.slug = next;
    window.dispatchEvent(new Event("nw-store-changed"));
  });
  window.NW_LOCAL.request = remote.request;
  remote.ready.finally(() => require("./store-root.jsx"));
} else {
  require("./store-root.jsx");
  if (!preview && !connection.apiOrigin)
    watchPublishedCatalog(catalog.revision);
}