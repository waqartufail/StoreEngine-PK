const reserved = new Set([
  "admin", "owner", "executive", "api", "auth", "health", "staging",
  "assets", "support", "settings", "checkout", "store", "stores",
]);

export function normalizeStoreSlug(value) {
  return String(value || "").toLowerCase().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

export function validStoreSlug(value) {
  return typeof value === "string" && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(value) &&
    value.length >= 3 && value.length <= 60 && !reserved.has(value);
}

export function findStoreBySlug(state, slug) {
  return state.stores.find(shop => shop.slug === slug || (shop.slugAliases || []).includes(slug));
}

export function slugAvailable(state, slug, exceptId = null) {
  return validStoreSlug(slug) && !state.stores.some(shop => shop.id !== exceptId &&
    (shop.slug === slug || (shop.slugAliases || []).includes(slug)));
}

export function newStoreSlug(state, storeName, requested) {
  if (requested) {
    if (!validStoreSlug(requested)) throw Object.assign(new Error("Use a 3–60 character store link with lowercase letters, numbers and hyphens."), { status: 400 });
    if (!slugAvailable(state, requested)) throw Object.assign(new Error("This store link is already taken."), { status: 409 });
    return requested;
  }
  const basic = normalizeStoreSlug(storeName);
  const root = validStoreSlug(basic) ? basic : "my-store";
  for (const part of ["", "-shop", "-online", "-market", "-boutique", "-gallery"]) {
    const slug = root.slice(0, 60 - part.length) + part;
    if (slugAvailable(state, slug)) return slug;
  }
  const alphabet = "abcdefghijklmnopqrstuvwxyz";
  for (let attempt = 0; attempt < 20; attempt++) {
    const suffix = Array.from(crypto.getRandomValues(new Uint8Array(6)), v => alphabet[v % 26]).join("");
    const slug = root.slice(0, 53) + "-" + suffix;
    if (slugAvailable(state, slug)) return slug;
  }
  throw Object.assign(new Error("Store link unavailable. Choose a custom link."), { status: 409 });
}
