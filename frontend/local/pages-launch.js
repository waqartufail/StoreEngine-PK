// Central hosting uses the same origin for the merchant login and customer storefront.
if (window.NATUR_WALA_PLATFORM) {
  try {
    const host = new URL(window.NATUR_WALA_PLATFORM);
    if (
      host.protocol !== "https:" ||
      host.origin === location.origin ||
      host.username ||
      host.password ||
      host.pathname !== "/" ||
      host.search ||
      host.hash
    )
      throw Error("Set the public HTTPS platform origin in central-config.js.");
    const params = new URLSearchParams(location.search);
    const route = location.hash.match(
      /^#\/store\/([a-z0-9-]+)(?:\/products\/(\d+))?$/,
    );
    const slug = params.get("store") ?? route?.[1];
    const admin = location.pathname.endsWith("/admin.html");
    const executive = /\/(executive|owner)\.html$/.test(location.pathname);
    const dest = new URL(admin ? "/admin" : executive ? "/owner" : "/", host.origin);
    if (!admin && slug !== undefined) {
      dest.pathname = /^[a-z0-9-]+$/.test(slug)
        ? "/store/" + slug
        : "/store/invalid_store";
      if (slug === route?.[1] && route[2])
        dest.pathname += "/products/" + route[2];
      for (const key of ["category", "order"])
        if (params.has(key)) dest.searchParams.set(key, params.get(key));
    }
    location.replace(dest.href);
  } catch {
    document.addEventListener("DOMContentLoaded", () => {
      document.getElementById("root").textContent =
        "This store is currently unavailable. Please check your store link and try again.";
    });
  }
}
