export const sharePlatforms = [
  {id:"instagram",label:"Instagram"},
  {id:"facebook",label:"Facebook"},
  {id:"whatsapp",label:"WhatsApp"},
];
export function readSharePlatforms(value) {
  const requested = String(value ?? "").split(",").map(v=>v.trim().toLowerCase());
  return sharePlatforms.map(x=>x.id).filter(id=>requested.includes(id));
}
export function shareProductUrl(href, slug, id, local) {
  const url = new URL(href);
  if (local) {
    url.searchParams.set("store", slug);
    url.searchParams.set("product", String(id));
    url.hash = "";
    url.searchParams.delete("category");
    url.searchParams.delete("order");
  }
  return url.href;
}
