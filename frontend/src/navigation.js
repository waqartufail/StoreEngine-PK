export const local = Boolean(window.NW_LOCAL);
export const engineFavicon = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#70c8da"/><stop offset="1" stop-color="#193455"/></linearGradient></defs><rect x="1" y="1" width="38" height="38" rx="10" fill="url(#g)"/><path d="M9 18l3-7h16l3 7m-20 0v11h18V18M9 18h22m-13 11v-7h5v7" fill="none" stroke="white" stroke-width="2"/></svg>');
export const logo = engineFavicon;
export function link(path) {
  if (!local) return path;
  if (path.startsWith("/admin")) return "admin.html#" + path;
  const shop = path.match(/^\/store\/([a-z0-9-]+)(?:\/|$)/)?.[1];
  if (shop && window.NW_LOCAL.multiStore) {
    const product=path.match(/\/products\/(\d+)$/)?.[1];
    const lang=new URLSearchParams(location.search).get("lang");
    if (window.NW_LOCAL.fixedDomain) return "/"+(product?"?product="+product:"")+(lang?(product?"&":"?")+"lang="+encodeURIComponent(lang):"");
    return "index.html?store="+encodeURIComponent(shop)+(product?"&product="+product:"")+(lang?"&lang="+encodeURIComponent(lang):"");
  }
  if (shop && !window.NW_LOCAL.published) return "store.html?store="+encodeURIComponent(shop)+"#"+path;
  return (window.NW_LOCAL.published ? "index.html" : "store.html") + "#" + path;
}
// Store Designer renders a read-only sandboxed srcdoc. Its about: URL
// cannot resolve relative storefront links. Use an inert base in that preview.
export function storefrontUrl(href) {
  return new URL(href, window.NW_LOCAL?.preview ? "https://preview.invalid/" : location.href);
}
export function currentPath() {
  return (
    local ? location.hash.slice(1).split("#")[0] : location.pathname
  ).replace(/\/+$/, "");
}
export const currentTab = () =>
  local ? location.hash.split("#")[2] : location.hash.slice(1);
export const setTabLocation = (tab) => {
  location.hash = local ? "/admin#" + tab : tab;
};
export function scrollToCatalog(e) {
  if (local) {
    e.preventDefault();
    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
  }
}
