export function folderGoogleClient() {
  const id = globalThis.NATUR_WALA_GOOGLE_CLIENT_ID;
  return typeof id === "string" &&
    /^[a-zA-Z0-9-]{1,220}\.apps\.googleusercontent\.com$/.test(id.trim())
    ? id.trim()
    : "";
}

export function effectiveNewsletter(state, shop, defaultRule) {
  const rule = shop?.config.newsletter || defaultRule;
  const enabled = rule.googleEnabled ?? Boolean(rule.googleClientId);
  const merchant = shop && Object.hasOwn(shop, "sessionVersion");
  const client =
    folderGoogleClient() ||
    (merchant ? state.googleClientId : rule.googleClientId);
  return {
    ...rule,
    googleEnabled: enabled,
    googleClientId: enabled ? client || "" : "",
  };
}
