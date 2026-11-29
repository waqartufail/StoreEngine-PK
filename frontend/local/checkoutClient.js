export function serviceOrigin() {
  const setting = globalThis.NATUR_WALA_CHECKOUT_ORIGIN?.trim();
  if (!setting) return "";
  const u = new URL(setting);
  if (
    (u.protocol !== "https:" &&
      !(
        u.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(u.hostname)
      )) ||
    u.username ||
    u.password ||
    u.pathname !== "/" ||
    u.search ||
    u.hash
  )
    throw Error("Check the checkout service origin in central-config.js.");
  return u.origin;
}
export function serviceClient(origin, merchant = false) {
  const directory=new URL(".",location.href).pathname;
  const roleKey=role=>"storeengine.session."+directory+"."+origin+"."+role;
  return async (path, method = "GET", body) => {
    const role=/^\/(?:auth\/)?owner(?:\/|$)/.test(path) ? "owner" : "admin";
    const key=roleKey(role);
    const headers = { "X-NW-Request": "portal" };
    if (body) headers["Content-Type"] = "application/json";
    if (merchant && sessionStorage.getItem(key))
      headers.Authorization = "Bearer " + sessionStorage.getItem(key);
    let res;
    try {
      res = await fetch(origin + "/api" + path, {
        method,
        headers,
        cache: "no-store",
        credentials: "omit",
        signal: AbortSignal.timeout(25000),
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw Error(
        "Checkout service is unreachable. Resume the Codespace and try again.",
      );
    }
    const result =
      res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok || (!result && res.status !== 204))
      throw Object.assign(
        Error(result?.message || "The checkout service is unavailable."),
        { status: res.status },
      );
    if (merchant && method==="POST" && ["/auth/admin/login","/auth/owner/login","/auth/owner/google"].includes(path))
      sessionStorage.setItem(key, result.token);
    if (merchant && ["/auth/admin/logout","/auth/owner/logout"].includes(path))
      sessionStorage.removeItem(key);
    return result;
  };
}
