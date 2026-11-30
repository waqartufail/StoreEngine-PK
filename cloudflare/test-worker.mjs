// Local integration tests without network access or a Cloudflare account.
// Node >= 22 includes node:sqlite (experimental on some versions).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import worker from "./worker.mjs";
import { hash, seed, store } from "../checkout-service/engine.mjs";

class Statement {
  constructor(db, sql, parameters = []) { this.db = db; this.sql = sql; this.parameters = parameters; }
  bind(...parameters) { return new Statement(this.db, this.sql, parameters); }
  async first() { return this.db.prepare(this.sql).get(...this.parameters) ?? null; }
  async all() { return { results: this.db.prepare(this.sql).all(...this.parameters) }; }
  async run() { return { meta: this.db.prepare(this.sql).run(...this.parameters) }; }
}
class TestD1 {
  constructor() { this.db = new DatabaseSync(":memory:"); }
  prepare(sql) { return new Statement(this.db, sql); }
  async batch(statements) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const results = statements.map((stmt) => {
        const prepared = this.db.prepare(stmt.sql);
        return /^\s*SELECT\b/i.test(stmt.sql)
          ? { results: prepared.all(...stmt.parameters) }
          : { meta: prepared.run(...stmt.parameters), results: [] };
      });
      this.db.exec("COMMIT");
      return results;
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
}
const database = new TestD1();
database.db.exec(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
const env = {
  DB: database,
  PAGES_ORIGIN: "https://waqartufail.github.io",
  BOOTSTRAP_TOKEN: "test-secret",
  FIREBASE_PROJECT_ID: "storeengine-test",
  FIREBASE_API_KEY: "public-test-key",
};
const users = new Map([
  ["exec-1", { email: "executive@example.com", emailVerified: true }],
  ["merchant-1", { email: "merchant@example.com", emailVerified: true }],
  ["new-1", { email: "new@example.com", emailVerified: false }],
]);
function firebaseToken(uid) {
  const base64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return [
    base64({ alg: "RS256" }),
    base64({
      aud: env.FIREBASE_PROJECT_ID,
      iss: "https://securetoken.google.com/" + env.FIREBASE_PROJECT_ID,
      exp: Math.floor(Date.now() / 1000) + 3000,
      sub: uid,
    }),
    "test-signature".repeat(12),
  ].join(".");
}
const realFetch = globalThis.fetch;
globalThis.fetch = async (url) => {
  if (String(url).includes("identitytoolkit.googleapis.com")) {
    const userId = globalThis.__testAuthUid;
    const user = users.get(userId);
    return user ? Response.json({ users: [{ localId: userId, ...user }] }) :
      Response.json({ error: { message: "INVALID_ID_TOKEN" } }, { status: 401 });
  }
  return realFetch(url);
};
async function withUser(uid, fn) {
  globalThis.__testAuthUid = uid;
  try { return await fn(); }
  finally { globalThis.__testAuthUid = null; }
}
async function api(path, method = "GET", body, token, origin = "https://waqartufail.github.io") {
  const headers = { "Origin": origin, "X-NW-Request": "portal" };
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;
  const fullPath = path === "/health" || path.startsWith("/internal/") ? path : "/api" + path;
  const response = await worker.fetch(new Request("https://storeengine-api.test" + fullPath, {
    method, headers, body: body ? JSON.stringify(body) : undefined,
  }), env);
  return { code: response.status, data: response.status === 204 ? null : await response.json() };
}
assert.deepEqual(await api("/health"), { code: 200, data: { status: "ok", database: "connected", initialized: false } });
const shop = store(1, "Test Store", "Owner", "merchant@example.com", await hash("merchant-password-123"), "test-store");
shop.status = "Active";
shop.plan = "Lifetime";
shop.products = [{
  id: 1, name: "Test Product", stock: 1, version: 0, price: 500, salePrice: 500,
  shippingCharge: 0, weightKg: 0.5, promoLabel: "", netQuantity: 0, netUnit: "",
}];
const initial = {
  ...seed(),
  origin: env.PAGES_ORIGIN,
  executive: { email: "executive@example.com", identity: await hash("executive-password-123") },
  stores: [shop], nextStore: 2, nextProduct: 2,
};
const secretHeaders = { Authorization: "Bearer test-secret", "Content-Type": "application/json" };
const bootstrap = await worker.fetch(new Request("https://storeengine-api.test/internal/bootstrap", {
  method: "POST", headers: secretHeaders, body: JSON.stringify(initial),
}), env);
assert.equal(bootstrap.status, 200);
assert.equal((await api("/health")).data.initialized, true);
assert.equal((await api("/directory")).data[0].slug, "test-store");
assert.equal((await api("/auth/owner/login", "POST", { email: "executive@example.com", password: "bad" })).code, 401);
const owner = await withUser("exec-1", () =>
  api("/auth/owner/login", "POST", { firebaseIdToken: firebaseToken("exec-1") }));
assert.equal(owner.code, 200);
assert.equal((await api("/owner/stores", "GET", undefined, owner.data.token)).data[0].status, "Active");
const merchant = await withUser("merchant-1", () =>
  api("/auth/admin/login", "POST", { firebaseIdToken: firebaseToken("merchant-1") }));
assert.equal(merchant.code, 200);
assert.equal((await api("/admin/products", "GET", undefined, merchant.data.token)).data[0].stock, 1);
const order = (uuid) => ({
  customerName: "Buyer", phone: "03001234567", city: "Lahore", address: "Test address",
  paymentMethod: "Cash on Delivery", expectedTotal: 700, requestId: uuid,
  items: [{ productId: 1, quantity: 1 }],
});
const [a, b] = await Promise.all([
  api("/stores/test-store/orders", "POST", order("0134b060-6a4c-413f-906b-22412ce0a111")),
  api("/stores/test-store/orders", "POST", order("0134b060-6a4c-413f-906b-22412ce0a222")),
]);
assert.deepEqual([a.code, b.code].sort(), [200, 409]);
const products = await api("/admin/products", "GET", undefined, merchant.data.token);
assert.equal(products.data[0].stock, 0);
assert.equal((await api("/admin/orders", "GET", undefined, merchant.data.token)).data.length, 1);
// Duplicate checkout request must return the prior receipt, without a second deduction.
const successful = a.code === 200 ? "0134b060-6a4c-413f-906b-22412ce0a111" : "0134b060-6a4c-413f-906b-22412ce0a222";
assert.equal((await api("/stores/test-store/orders", "POST", order(successful))).code, 200);
assert.equal((await api("/admin/orders", "GET", undefined, merchant.data.token)).data.length, 1);
assert.equal((await api("/owner/stores/1", "PUT", { action: "Deactivate" }, owner.data.token)).code, 204);
assert.equal((await api("/admin/products", "GET", undefined, merchant.data.token)).code, 401);
assert.equal((await api("/stores/test-store", "GET")).code, 404);
assert.equal((await withUser("new-1", () => api("/auth/signup", "POST", {
  name: "New Shop", adminName: "New Owner", email: "new@example.com", firebaseIdToken: firebaseToken("new-1"),
}))).code, 200);
const stores = (await api("/owner/stores", "GET", undefined, owner.data.token)).data;
assert.equal(stores.find((s) => s.email === "new@example.com").status, "Pending");
assert.equal((await api("/internal/bootstrap", "POST", initial)).code, 401);
assert.equal(database.db.prepare("SELECT content FROM workspace_chunks WHERE chunk_no=0").get().content.includes("executive-password-123"), false);
console.log("Cloudflare StoreEngine adapter: health, auth, concurrency, idempotence, approvals and signup passed.");
