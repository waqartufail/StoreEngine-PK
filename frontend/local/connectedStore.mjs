export function connectedStoreClient(apiOrigin,slug,fetcher=fetch){
 return async function connected(path, method = "GET", body) {
  const origin = new URL(apiOrigin);
  if (
    origin.protocol !== "https:" &&
    !["localhost", "127.0.0.1"].includes(origin.hostname)
  )
    throw Error("Use an HTTPS API origin.");
  if (
    ![
      "/stores/" + slug,
      "/stores/" + slug + "/orders",
      "/stores/" + slug + "/payment-status",
      "/stores/" + slug + "/customer/account",
      "/stores/" + slug + "/customer/google-handoff",
      "/stores/" + slug + "/customer/presence",
      "/stores/" + slug + "/customer/history",
      "/stores/" + slug + "/customer/addresses",
      "/stores/" + slug + "/customer/payments",
      "/stores/" + slug + "/customer/wishlist",
      "/stores/" + slug + "/search-analytics",
      "/stores/" + slug + "/affiliate-click",
      "/stores/" + slug + "/customer/rewards",
      "/stores/" + slug + "/customer/marketing",
      "/stores/" + slug + "/support",
      "/stores/" + slug + "/ai-support",
      "/stores/" + slug + "/ai-shopper",
      "/stores/" + slug + "/wholesale",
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
    throw Object.assign(Error("Store route unavailable."),{status:403});
  const res = await fetcher(origin.origin + "/api" + path, {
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
}
