import http from "node:http";
import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { open, readFile, rename, unlink } from "node:fs/promises";
import { resolve, join } from "node:path";
import { googleEmail, newExecutive, executiveEmails, addExecutive, active, hash, publicRequest, route, executiveRoute, seed, store } from "./engine.mjs";

const dir = process.env.NW_DATA_DIR;
if (!dir) throw Error("Use bash checkout-service/run.sh");
const filename = join(dir, "workspace.json");
const port = Number(process.env.PORT || 8787);
const [command, ...args] = process.argv.slice(2);
const slugPattern = /^[a-z0-9][a-z0-9-]{0,99}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const fail = (message, status = 400) => {
  throw Object.assign(Error(message), { status });
};
let state;
try {
  state = JSON.parse(await readFile(filename, "utf8"));
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
async function commit(data) {
  const tmp = filename + "." + randomUUID();
  const fd = await open(tmp, "wx", 0o600);
  try {
    try {
      await fd.writeFile(JSON.stringify(data));
      await fd.sync();
    } finally {
      await fd.close();
    }
    await rename(tmp, filename);
    const folder = await open(dir, "r");
    try {
      await folder.sync();
    } finally {
      await folder.close();
    }
    state = data;
  } finally {
    await unlink(tmp).catch((e) => {
      if (e.code !== "ENOENT") throw e;
    });
  }
}
async function googleFromConfig() {
  for (const f of ["central-config.js", "github-pages/central-config.js"]) {
    try {
      return (
        (await readFile(f, "utf8")).match(
          /NATUR_WALA_GOOGLE_CLIENT_ID\s*=\s*["']([a-zA-Z0-9-]{1,220}\.apps\.googleusercontent\.com)["']/,
        )?.[1] || ""
      );
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
  }
  return "";
}
function bySlug(slug) {
  const s = state?.stores.find((x) => x.slug === slug);
  if (!s) fail("Unknown store", 404);
  return s;
}
function originOf(value) {
  const url = new URL(value);
  if (
    url.protocol !== "https:" &&
    !(
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(url.hostname)
    )
  )
    fail("Use your HTTPS GitHub Pages address.");
  return url.origin;
}
async function setup() {
  const [pages, ...rest] = args;
  if (!pages) throw Error("Setup needs a Pages URL, store slug and Admin email.");
  const url = new URL(pages);
  const linkedSlug = url.searchParams.get("store") ?? url.hash.match(/^#\/store\/([a-z0-9-]+)(?:\/|$)/)?.[1];
  const fromLink = linkedSlug && emailPattern.test(rest[0] || "");
  const [slug,email,source] = fromLink ? [linkedSlug,...rest] : rest;
  if (linkedSlug && linkedSlug !== slug) throw Error("The URL and command select different stores. Copy Open store from the intended Admin.");
  if (rest.length > (fromLink ? 2 : 3)) throw Error("Too many setup arguments.");
  if (!slugPattern.test(slug || "") || !emailPattern.test(email || ""))
    throw Error("setup PAGES_URL STORE_SLUG ADMIN_EMAIL [CATALOG_JSON]");
  const origin = originOf(pages);
  const data = state ?? {
    origin,
    stores: [],
    nextStore: 1,
    nextProduct: 1,
    nextOrder: 1,
  };
  if (
    data.origin !== origin ||
    data.stores.some((s) => s.slug === slug || s.email === email.toLowerCase())
  )
    throw Error(
      "Store/email already exists or Pages origin differs. Existing records were kept.",
    );
  const password = randomBytes(24).toString("base64url");
  const id = data.nextStore++,
    shop = store(
      id,
      slug,
      "Merchant",
      email.toLowerCase(),
      await hash(password),
      slug,
    );
  let catalog;
  if (source) catalog = JSON.parse(await readFile(resolve(source), "utf8"));
  if (catalog) {
    if (
      catalog.brand?.slug !== slug ||
      !Array.isArray(catalog.products) ||
      !Array.isArray(catalog.payments) ||
      !catalog.shipping
    )
      throw Error("Public catalog is invalid or belongs to another store.");
    route(
      { ...data, stores: [shop] },
      ["admin", "import-public"],
      new URLSearchParams(),
      "PUT",
      catalog,
      shop,
    );
    data.nextProduct = shop.products.reduce(
      (n, p) => Math.max(n, p.id + 1),
      data.nextProduct,
    );
  }
  shop.plan = "Lifetime";
  shop.status = "Active";
  data.stores.push(shop);
  await commit(data);
  console.log(
    "Store:",
    slug,
    "\nAdmin email:",
    email,
    "\nOne-time display of Admin password:",
    password,
    "\nData folder:",
    dir,
  );
}
if (command === "init") {
  const [pages,email] = args;
  if (!pages || !emailPattern.test(email || "")) throw Error("init PAGES_URL EXECUTIVE_EMAIL");
  const origin = originOf(pages);
  if (state?.executive || state?.stores?.length || (state && state.origin !== origin))
    throw Error("This directory already has a platform or contains existing stores. Existing data was kept. Use the fresh directory for initialization.");
  const password = randomBytes(24).toString("base64url");
  const data = state ?? { ...seed(), origin };
  data.executive = {email:email.toLowerCase(),identity:await hash(password)};
  await commit(data);
  console.log("Executive email:",email,"\nExecutive password:",password,"\nRegistered stores:",data.stores.length);
  process.exit(0);
}
if (command === "setup") {
  await setup();
  process.exit(0);
}
if (!state) throw Error("Initialize your platform with init PAGES_URL EXECUTIVE_EMAIL.");
if (command === "list") {
  console.table(
    state.stores.map(({ slug, email, status, plan }) => ({
      slug,
      email,
      status,
      plan,
    })),
  );
  process.exit(0);
}
if (["approve", "deactivate", "reject", "reset-password"].includes(command)) {
  const shop = bySlug(args[0]);
  if (command === "reset-password") {
    const password = randomBytes(24).toString("base64url");
    shop.identity = await hash(password);
    shop.sessionVersion++;
    await commit(state);
    console.log("New Admin password:", password);
  } else {
    const action = {approve:"Activate",deactivate:"Deactivate",reject:"Reject"}[command];
    executiveRoute(state,["owner","stores",String(shop.id)],"PUT",{action,plan:args[1] || "Lifetime"});
    await commit(state);
    console.log(shop.slug, shop.status);
  }
  process.exit(0);
}
if (command !== "serve")
  throw Error(
    "Available commands: setup, list, approve, deactivate, reject, reset-password, serve.",
  );
globalThis.NATUR_WALA_GOOGLE_CLIENT_ID = await googleFromConfig();
const sessions = new Map(),
  listeners = new Map(),
  attempts = new Map();
let queue = Promise.resolve();
async function transaction(write, fn) {
  if (!write) return fn(state);
  const task = queue.then(async () => {
    const next = structuredClone(state);
    const result = fn(next);
    await commit(next);
    return result;
  });
  queue = task.catch(() => {});
  return task;
}
const publicApi = publicRequest(transaction);
function notify(slug) {
  for (const response of listeners.get(slug) || [])
    response.write("data: changed\n\n");
}
function authorized(data, token, renewal=false) {
  const a = sessions.get(token),
    shop = a && data.stores.find((s) => s.id === a.shop);
  if (
    !shop ||
    a.until < Date.now() ||
    a.version !== shop.sessionVersion ||
    (!active(shop) && !(renewal && shop.status==="Active"))
  )
    fail("Please sign in to an active store.", 401);
  return shop;
}
const ticker = setInterval(() => {
  for (const [k, v] of sessions) if (v.until < Date.now()) sessions.delete(k);
  for (const [key, v] of attempts) if (v.end < Date.now()) attempts.delete(key);
  for (const group of listeners.values())
    for (const r of group) r.write(": keepalive\n\n");
}, 20000);
ticker.unref();
function throttle(key, max) {
  let v = attempts.get(key);
  if (!v || v.end < Date.now()) {
    v = { count: 0, end: Date.now() + 60000 };
    attempts.set(key, v);
  }
  if (++v.count > max) fail("Try again shortly.", 429);
}
async function jsonBody(req, limit) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) fail("Request too large.", 413);
    chunks.push(chunk);
  }
  try {
    const b = JSON.parse(Buffer.concat(chunks).toString() || "{}");
    if (!b || Array.isArray(b) || typeof b !== "object")
      fail("Expected an object.");
    return b;
  } catch {
    fail("Invalid JSON.");
  }
}
const adminRoutes = {
  GET: /^\/admin\/(?:custom-domains|templates|plans|overview|traffic|settings|products|orders(?:\/\d+)?|subscribers|access)$/,
  PUT: /^\/admin\/(?:custom-domains|templates|plans|brand|settings|newsletter-rule|marketing|products\/\d+)$/,
  POST: /^\/admin\/(?:products|orders\/\d+\/(?:tracking|verify-payment))$/,
  DELETE: /^\/admin\/products\/\d+$/,
  PATCH: /^\/admin\/orders\/\d+\/(?:status|tracking|verify-payment)$/,
};
function executiveSession() {
  const key=randomBytes(32).toString("hex");
  sessions.set(key,{role:"executive",until:Date.now()+8*3600000});
  return {token:key};
}
async function dispatch(req, res) {
  const url = new URL(req.url, "http://service"),
    path = url.pathname,
    method = req.method;
  const origin = req.headers.origin;
  if (origin && origin !== state.origin) fail("Unknown Pages origin.", 403);
  if (origin) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Cache-Control", "no-store");
  if (path === "/health" && method === "GET") return { status: "ok" };
  if (method === "OPTIONS") {
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Authorization, Content-Type, X-NW-Request",
    );
    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    );
    res.writeHead(204);
    res.end();
    return;
  }
  if (!path.startsWith("/api/")) fail("Unavailable.", 404);
  if (method !== "GET" && req.headers["x-nw-request"] !== "portal")
    fail("Missing request header.", 403);
  const api = path.slice(4),
    token = req.headers.authorization?.replace(/^Bearer /, "");
  const merchantRoute = api.startsWith("/admin/");
  const renewal = (method==="GET" && ["/admin/access","/admin/settings","/admin/plans"].includes(api)) || (method==="PUT" && api==="/admin/plans");
  if (merchantRoute) authorized(state, token, renewal);
  const b =
    method === "GET"
      ? {}
      : await jsonBody(req, merchantRoute ? 32 * 1024 * 1024 : 64 * 1024);
  if (api === "/directory" && method === "GET") return publicApi("/directory", "GET");
  if (api==="/auth/owner/google" && method==="GET") return {clientId:state.googleClientId || globalThis.NATUR_WALA_GOOGLE_CLIENT_ID || ""};
  if (api==="/auth/owner/google" && method==="POST") {
    throttle("executive-google",40);
    const clientId=state.googleClientId || globalThis.NATUR_WALA_GOOGLE_CLIENT_ID;
    if (!clientId || typeof b.credential!=="string") fail("Executive Google sign-in is unavailable.",401);
    let email;
    try {email=(await googleEmail(b.credential,clientId,true)).toLowerCase();}
    catch {fail("Google sign-in could not be verified.",401);}
    if (!state.executive || !executiveEmails(state,state.executive.email).includes(email)) fail("This Google account has no Executive access.",403);
    return executiveSession();
  }
  if (api === "/auth/owner/login" && method === "POST") {
    throttle("executive-login",20);
    const email=String(b.email || "").trim().toLowerCase();
    const account = [state.executive,...(state.executives || [])].find(x=>x?.email===email);
    if (!account || typeof b.email!=="string" || b.email.trim().toLowerCase()!==account.email ||
        typeof b.password!=="string" || b.password.length>128 ||
        !timingSafeEqual(Buffer.from((await hash(b.password,account.identity.salt)).digest), Buffer.from(account.identity.digest)))
      fail("Check the executive email and password.",401);
    return executiveSession();
  }
  if (api === "/auth/owner/logout" && method === "POST") {sessions.delete(token);return;}
  if (api.startsWith("/owner/")) {
    const login=sessions.get(token);
    if (login?.role !== "executive" || login.until<=Date.now()) fail("Executive login required.",401);
    if(api==="/owner/executives" && ["POST","GET"].includes(method)) {
      if(method==="POST"){
        const entry=await newExecutive(b);
        await transaction(true,d=>addExecutive(d,d.executive.email,entry));
      }
      return executiveEmails(state,state.executive.email);
    }
    const permitted = method==="GET" ? /^\/owner\/(custom-domains|stores|plans|fees|templates|google)$/ : method==="PUT" ? /^\/owner\/(custom-domains|stores\/\d+|plans|fees|templates|google)$/ : null;
    if (!permitted?.test(api)) fail("Unavailable.",404);
    return transaction(method==="PUT",d=>executiveRoute(d,api.slice(1).split("/"),method,b));
  }
  if (api === "/auth/admin/login" && method === "POST") {
    const email = String(b.email || "")
      .trim()
      .toLowerCase();
    throttle("all-logins", 120);
    throttle("email:" + email, 20);
    const s = state.stores.find((x) => x.email === email);
    if (
      !s ||
      typeof b.password !== "string" ||
      b.password.length > 128 ||
      !timingSafeEqual(
        Buffer.from((await hash(b.password, s.identity.salt)).digest),
        Buffer.from(s.identity.digest),
      )
    )
      fail("Check your email and password.", 401);
    if (s.status!=="Active") fail("Owner approval or reactivation is required.", 403);
    const key = randomBytes(32).toString("hex");
    sessions.set(key, {
      shop: s.id,
      version: s.sessionVersion,
      until: Date.now() + 8 * 3600000,
    });
    return { token: key };
  }
  if (api === "/auth/admin/logout" && method === "POST") {
    sessions.delete(token);
    return;
  }
  if (api === "/auth/signup" && method === "POST") {
    throttle("signup", 12);
    if (
      typeof b.email !== "string" ||
      !emailPattern.test(b.email) ||
      b.email.length > 254 ||
      typeof b.password !== "string" ||
      b.password.length < 12 ||
      b.password.length > 128 ||
      ![b.name, b.adminName].every(
        (v) => typeof v === "string" && v.trim() && v.length <= 100,
      )
    )
      fail("Check registration details.");
    const identity = await hash(b.password);
    return transaction(true, (d) => {
      const email = b.email.trim().toLowerCase();
      if (d.stores.some((s) => s.email === email))
        fail("This email is already registered.", 409);
      let slug;
      const id = d.nextStore++;
      const prefix =
        b.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 70) || "store";
      slug = prefix + "-" + id;
      while (d.stores.some((s) => s.slug === slug))
        slug = prefix + "-" + randomBytes(4).toString("hex");
      d.stores.push(
        store(id, b.name.trim(), b.adminName.trim(), email, identity, slug),
      );
      return { slug };
    });
  }
  if (adminRoutes[method]?.test(api)) {
    const result = await transaction(method !== "GET", (d) => {
      const shop = authorized(d, token, renewal);
      return route(
        d,
        api.slice(1).split("/"),
        url.searchParams,
        method,
        b,
        shop,
      );
    });
    if (method !== "GET") notify(authorized(state, token, renewal).slug);
    return result;
  }
  const m = api.match(
    /^\/stores\/([a-z0-9-]+)(?:\/(revision|events|orders|traffic|newsletter|coupon|products\/\d+\/rating))?$/,
  );
  if (!m) fail("Unavailable.", 404);
  const [, slug, action] = m;
  if (!active(bySlug(slug))) fail("Store unavailable.", 404);
  if (action === "traffic" && method === "POST") return publicApi(api, method, { id: b.id });
  if (action === "events" && method === "GET") {
    let group = listeners.get(slug);
    if (!group) {
      group = new Set();
      listeners.set(slug, group);
    }
    if (group.size >= 100) fail("Too many live connections.", 429);
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "X-Accel-Buffering": "no",
    });
    res.write("retry: 2000\ndata: ready\n\n");
    group.add(res);
    res.on("close", () => group.delete(res));
    return;
  }
  if (action === "orders" && method === "POST") {
    throttle("orders:" + slug, 180);
    const order = Object.fromEntries(
      [
        "customerName",
        "phone",
        "city",
        "address",
        "paymentMethod",
        "paymentReference",
        "expectedTotal",
        "newsletterCode", "couponCode",
        "requestId",
        "items",
      ].map((k) => [k, b[k]]),
    );
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        order.requestId,
      ) ||
      !Array.isArray(order.items) ||
      order.items.length > 100 ||
      !Number.isFinite(order.expectedTotal)
    )
      fail("Check order details.");
    const o = await publicApi(api, method, order);
    notify(slug);
    return Object.fromEntries(
      [
        "id",
        "total",
        "shipping",
        "subtotal",
        "newsletterDiscount", "couponDiscount", "couponCode",
        "paymentMethod",
      ].map((k) => [k, o[k]]),
    );
  }
  if (
    (method === "GET" &&
      (!action || action === "revision" || action.endsWith("/rating"))) ||
    (method === "POST" &&
      (action === "newsletter" || action === "coupon" || action?.endsWith("/rating")))
  ) {
    if (method === "POST") throttle("feedback:" + slug, 120);
    return publicApi(api, method, b);
  }
  fail("Unavailable.", 404);
}
http
  .createServer(async (req, res) => {
    try {
      const result = await dispatch(req, res);
      if (res.headersSent) return;
      res.writeHead(result === undefined ? 204 : 200, {
        "Content-Type": "application/json",
      });
      res.end(JSON.stringify(result));
    } catch (e) {
      if (res.headersSent) {
        res.end();
        return;
      }
      const status = Number.isInteger(e.status) ? e.status : 500;
      if (status === 500) console.error("Request failed:", e.name);
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(
        JSON.stringify({
          message:
            status === 500
              ? "The service could not complete the request."
              : e.message,
        }),
      );
    }
  })
  .listen(port, "0.0.0.0", () =>
    console.log(
      "Checkout service on port",
      port,
      "for",
      state.origin,
      "Data:",
      dir,
    ),
  );
