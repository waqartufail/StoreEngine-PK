import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const base = process.env.TEST_URL;
if (!base)
  throw Error(
    "Set TEST_URL and QA owner credentials for a disposable hosted deployment.",
  );
const browser = await chromium.launch({
  args: ["--no-sandbox"],
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
try {
  const owner = await browser.newContext(),
    shopper = await browser.newContext({
      viewport: { width: 390, height: 844 },
    }),
    phone = await shopper.newPage();
  async function api(ctx, path, method = "GET", data) {
    const r = await ctx.request.fetch(base + "/api" + path, {
      method,
      data,
      headers: { "X-NW-Request": "portal" },
    });
    if (!r.ok()) throw Error(r.status() + " " + (await r.text()));
    const body = await r.text();
    return body ? JSON.parse(body) : null;
  }
  await api(owner, "/auth/owner/login", "POST", {
    email: process.env.QA_OWNER_EMAIL,
    password: process.env.QA_OWNER_PASSWORD,
  });
  const id = "12345-platform.apps.googleusercontent.com";
  await api(owner, "/owner/google", "PUT", { clientId: id });
  const tenants = [];
  for (const name of ["First Merchant", "Second Merchant"]) {
    const ctx = await browser.newContext(),
      login = {
        email: "tenant-" + crypto.randomUUID() + "@example.test",
        password: "QA-merchant-12345",
      };
    const { slug } = await api(ctx, "/auth/signup", "POST", {
      ...login,
      name,
      adminName: name,
    });
    const store = (await api(owner, "/owner/stores")).find(
      (s) => s.slug === slug,
    );
    await api(owner, "/owner/stores/" + store.id, "PUT", {
      action: "Activate",
      plan: "Trial",
    });
    await api(ctx, "/auth/admin/login", "POST", login);
    const admin = await ctx.newPage();
    await admin.goto(base + "/admin");
    const nameOfProduct = name + " phone";
    const p = await api(ctx, "/admin/products", "POST", {
      name: nameOfProduct,
      category: "Mobiles",
      description: "",
      imageUrl: "",
      price: 1000,
      stock: 2,
      weightKg: 0.5,
      shippingCharge: 0,
      promoKind: "None",
      promoValue: 0,
      promoLabel: "",
      version: 0,
    });
    const storeLink = admin.getByRole("link", { name: /Open store/ });
    const popup = admin.waitForEvent("popup");
    await storeLink.click();
    const opened = await popup;
    await opened
      .getByRole("heading", { name: nameOfProduct, exact: true })
      .waitFor();
    assert.equal(new URL(opened.url()).pathname, "/store/" + slug);
    assert.equal(await opened.locator(".product").count(), 1);
    await assert.rejects(
      api(ctx, "/owner/google", "PUT", { clientId: "bad" }),
      /401/,
    );
    const settings = await api(ctx, "/admin/settings"),
      rule = {
        enabled: true,
        percent: 15,
        minimum: 0,
        googleEnabled: tenants.length === 1,
        googleOnly: false,
        googleClientId: "",
      };
    await assert.rejects(
      api(ctx, "/admin/newsletter-rule", "PUT", {
        version: settings.version,
        rule: {
          ...rule,
          googleClientId: "456-test.apps.googleusercontent.com",
        },
      }),
      /400/,
    );
    await api(ctx, "/admin/newsletter-rule", "PUT", {
      version: settings.version,
      rule,
    });
    const catalog = await api(shopper, "/stores/" + slug);
    assert.equal(
      catalog.newsletter.googleClientId,
      rule.googleEnabled ? id : "",
    );
    tenants.push({ slug, nameOfProduct, p, ctx });
  }
  const [one, two] = tenants;
  // An exported Pages file has a default store. An explicit tenant link must take precedence.
  const template = await readFile(
    new URL("../../frontend/public/store-template.html", import.meta.url),
    "utf8",
  );
  await phone.route("**/connected-test/index.html*", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: template.replace(
        '{"apiOrigin":"","slug":""}',
        JSON.stringify({ apiOrigin: base, slug: one.slug }),
      ),
    }),
  );
  await phone.goto(
    base +
      "/connected-test/index.html?store=" +
      two.slug +
      "#/store/" +
      one.slug,
  );
  await phone
    .getByRole("heading", { name: two.nameOfProduct, exact: true })
    .waitFor();
  assert.equal(
    await phone.getByText(one.nameOfProduct, { exact: true }).count(),
    0,
  );
  await phone.reload();
  await phone
    .getByRole("heading", { name: two.nameOfProduct, exact: true })
    .waitFor();
  await api(shopper, "/stores/" + two.slug + "/orders", "POST", {
    requestId: crypto.randomUUID(),
    customerName: "QA shopper",
    phone: "03001234567",
    city: "Lahore",
    address: "QA street",
    paymentMethod: "Cash on Delivery",
    paymentReference: "",
    expectedTotal: 1200,
    items: [{ productId: two.p.id, quantity: 1 }],
  });
  assert.equal((await api(two.ctx, "/admin/products"))[0].stock, 1);
  assert.equal((await api(one.ctx, "/admin/products"))[0].stock, 2);
  await phone.goto(base + "/connected-test/index.html?store=missing-store");
  await phone
    .getByText(/unavailable|not found|failed/i)
    .first()
    .waitFor();
  assert.equal(await phone.locator(".product").count(), 0);
  const pages = "https://pages.example.test/site/",
    platform = "https://stores.example.test";
  await phone.route(pages + "**", async (r) => {
    const file = new URL(r.request().url()).pathname.split("/").pop();
    if (file === "central-config.js")
      return r.fulfill({
        contentType: "text/javascript",
        body: "window.NATUR_WALA_PLATFORM=" + JSON.stringify(platform),
      });
    return r.fulfill({
      contentType: "text/html",
      body: await readFile(
        new URL("../../github-pages/" + file, import.meta.url),
      ),
    });
  });
  await phone.route(platform + "/**", (r) =>
    r.fulfill({ contentType: "text/html", body: "Hosted portal" }),
  );
  for (const [from, to] of [
    ["admin.html", "/admin"],
    ["index.html?store=" + two.slug, "/store/" + two.slug],
    [
      "index.html?store=" + two.slug + "#/store/" + two.slug + "/products/42",
      "/store/" + two.slug + "/products/42",
    ],
  ]) {
    await phone.goto(pages + from, { waitUntil: "commit" });
    await phone.waitForURL(platform + to);
  }
  console.log(
    "PASS two merchant Open store popups, independent mobile checkout, conflicting connected default, unknown store, Pages central routing, owner-only Google client and independent merchant opt-in.",
  );
} finally {
  await browser.close();
}
