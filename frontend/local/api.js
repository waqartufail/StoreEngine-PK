import {readDesign} from "../src/storeDesign.js";
import {merchantDomain,executiveDomain} from "../../checkout-service/domainAddon.mjs";
import {newExecutive,addExecutive,executiveEmails} from "./executives";
import {builtInPlans, planExpiry, planPrices} from "../src/planTerms";
import {folderGoogleClient} from "./platformGoogle";
import { validOffer } from "../src/newsletterRule";
import { validCityRates } from "../src/shippingRates.js";
import { validCoupons, validMarketingPopup } from "../src/marketingRules.js";
import {
  fail,
  active,
  amount,
  cents,
  text,
  isHttps,
  stale,
  publicRequest,
} from "./commerce";
import { accounts, hash, session, store, transaction } from "./storage";
import { categories } from "../src/categories";
import { themes } from "../src/themes";
function admin(s, renewal) {
  const auth = session("admin"),
    shop = s.stores.find((x) => x.id === auth?.id);
  if (!shop) fail("Please sign in to your store.", 401);
  if (!active(shop) && !(renewal && shop.status === "Active"))
    fail(
      "Store access: " +
        (shop.status === "Active" ? "plan expired" : shop.status) +
        ".",
      403,
    );
  if (auth.version !== shop.sessionVersion)
    fail("Your plan changed. Please sign in again.", 401);
  return shop;
}
function product(s, state, id, b, method, query) {
  if (!id && method === "GET") return s.products;
  const index = s.products.findIndex((p) => p.id === id);
  if (id && index < 0) fail("Product unavailable.", 404);
  if (
    id &&
    s.products[index].version !==
      Number(method === "DELETE" ? query.get("version") : b.version)
  )
    stale();
  if (method === "DELETE") {
    s.products.splice(index, 1);
    return;
  }
  if (
    !text(b.name, 160) ||
    !text(b.category, 1000) ||
    !categories(b.category).length ||
    !amount(b.price) ||
    b.price <= 0 ||
    !Number.isInteger(b.stock) ||
    b.stock < 0 ||
    !(b.weightKg > 0) ||
    !amount(b.shippingCharge)
  )
    fail("Check product details.");
  if (
    !["None", "Percent", "Fixed"].includes(b.promoKind) ||
    !amount(b.promoValue) ||
    (b.promoKind !== "None" &&
      (!text(b.promoLabel, 100) || b.promoValue <= 0)) ||
    (b.promoKind === "Percent" && b.promoValue > 100) ||
    (b.promoKind === "Fixed" && b.promoValue > b.price)
  )
    fail("Check the promotion amount.");
  if (b.netQuantity != null) {
    if (
      !Number.isFinite(b.netQuantity) ||
      b.netQuantity <= 0 ||
      b.netQuantity > 10000000 ||
      Number(b.netQuantity.toFixed(3)) !== b.netQuantity ||
      !["g", "ml", "pcs"].includes(b.netUnit) || (b.netUnit === "pcs" && !Number.isSafeInteger(b.netQuantity))
    )
      fail(
        "Enter a positive net quantity: grams or millilitres (up to three decimals), or whole pieces.",
      );
  } else if (b.netUnit)
    fail("Enter the net quantity or leave the product size blank.");
  const list = cents(b.price);
  const sale =
    b.promoKind === "Percent"
      ? Math.round((list * (10000 - cents(b.promoValue))) / 10000)
      : b.promoKind === "Fixed"
        ? list - cents(b.promoValue)
        : list;
  const p = {
    ...(id ? s.products[index] : {}),
    ...b,
    id: id || state.nextProduct++,
    netQuantity:
      b.netUnit != null
        ? (b.netQuantity ?? null)
        : (s.products[index]?.netQuantity ?? null),
    netUnit: b.netUnit ?? s.products[index]?.netUnit ?? "",
    name: b.name.trim(),
    category: categories(b.category).join(", "),
    salePrice: sale / 100,
    version: id ? s.products[index].version + 1 : 1,
  };
  if (id) s.products[index] = p;
  else s.products.push(p);
  return p;
}
import { trafficReport } from "./traffic.js";

export function executiveRoute(state, [,section,arg], method, b) {
  if(section==="custom-domains")return executiveDomain(state,method,b);
  if (section === "fees") {
    if (method === "PUT") {
      if (!planPrices(state).some(p=>p.name===b.name && p.name!=="Trial") || !amount(b.fee) || !Number.isSafeInteger(Math.round(b.fee*100)) || Number(b.fee.toFixed(2))!==b.fee) fail("Choose a plan and a valid PKR fee.");
      state.planFees = [...(state.planFees || []).filter(p=>p.name!==b.name), {name:b.name,fee:b.fee}];
    }
    return planPrices(state);
  }
  if (section === "plans") {
    if (method === "PUT") {
      const name = typeof b.name === "string" ? b.name.trim() : "";
      if (!name || name.length > 60 || builtInPlans.some(p=>p.toLowerCase()===name.toLowerCase()) || !Number.isInteger(b.days) || b.days < 1 || b.days > 3650)
        fail("Choose a unique custom name and a duration from 1 to 3650 days.");
      const rows = state.customPlans ??= [];
      const existing = rows.find(p=>p.name.toLowerCase()===name.toLowerCase());
      if (existing) existing.days = b.days;
      else rows.push({name,days:b.days});
    }
    return state.customPlans || [];
  }
    if (section === "google") {
      if(method==="PUT"){
        const value=b.clientId?.trim();
        if(typeof value!=="string" || (value && !/^[a-zA-Z0-9-]{1,220}\.apps\.googleusercontent\.com$/.test(value)))fail("Enter the Google web client ID.");
        state.googleClientId=value;
        for(const shop of state.stores)shop.version++;
      }
      return {clientId:state.googleClientId||""};
    }
    if (section !== "stores") fail("Unavailable.",404);
    if (!arg)
      return state.stores.map(
        ({ id, name, email, adminName, slug, status, plan, expiresAt, requestedPlan, requestedFee }) => ({
          id,
          name,
          email,
          adminName,
          slug,
          status,
          plan,
          expiresAt, requestedPlan, requestedFee,
        }),
      );
    const s = state.stores.find((x) => x.id === Number(arg));
    if (!s) fail("Store unavailable.", 404);
    if (b.action === "Activate" || b.action === "Set plan") {
      if (b.action === "Set plan" && s.status !== "Active") fail("Activate this store first.");
      s.status = "Active";
      s.plan = b.plan;
      s.expiresAt = planExpiry(b.plan,state.customPlans);
    } else if (["Deactivate", "Reject"].includes(b.action))
      s.status = b.action === "Deactivate" ? "Inactive" : "Rejected";
    else fail("Invalid action.");
    s.requestedPlan = null; s.requestedFee = null;
    s.sessionVersion++;
    return;
}

export function route(state, parts, query, method, b, authorizedShop) {
  const [area, section, arg, action] = parts;

  if (area === "owner") {
    if (!session("owner")) fail("Please sign in to the owner portal.", 401);
    return executiveRoute(state, parts, method, b);
  }
  if (area !== "admin") fail("Page unavailable.", 404);
  const renewal = ["settings","access","plans"].includes(section) && (method === "GET" || section === "plans" && method === "PUT");
  const s = authorizedShop ?? admin(state,renewal);
  if(section==="custom-domains")return merchantDomain(state,s,method,b,[]);
  if (section==="plans") {
    const plans=planPrices(state);
    if(method==="PUT") {
      if (!plans.some(p=>p.name!=="Trial" && p.name===b.name && p.fee!==null && p.fee===b.fee))
        fail("The plan fee has changed. Refresh and select an available plan.");
      s.requestedPlan=b.name; s.requestedFee=b.fee;
    }
    return {plans,requestedPlan:s.requestedPlan,requestedFee:s.requestedFee};
  }
  if(section==="settings" && method==="GET" && !active(s))
    return {renewalOnly:true,brand:{name:s.name,slug:s.slug},plan:s.plan,expiresAt:s.expiresAt};
  if (section === "overview" && method === "GET") {
    const report = trafficReport(s);
    return { totalOrders: s.orders.length, products: s.products.map(({ id,name,stock }) => ({id,name,stock})), current: report.current, maximum: report.maximum };
  }
  if (section === "traffic" && method === "GET") return trafficReport(s);
  if (section === "import-public" && method === "PUT") {
    if (
      b.brand?.slug !== s.slug ||
      !Array.isArray(b.products) ||
      !b.shipping ||
      !Array.isArray(b.payments)
    )
      fail("This published catalog belongs to a different store.");
    s.brand = { ...s.brand, ...b.brand, slug: s.slug };
    s.name = s.brand.name;
    s.products = b.products;
    state.nextProduct = s.products.reduce(
      (n, p) => Math.max(n, p.id + 1),
      state.nextProduct,
    );
    s.config.shipping = b.shipping;
    if (b.newsletter) s.config.newsletter = b.newsletter;
    s.config.payments = [
      ...b.payments,
      ...s.config.payments
        .filter((p) => !b.payments.some((x) => x.name === p.name))
        .map((p) => ({ ...p, enabled: false })),
    ];
    s.version++;
    return;
  }
  if (section === "subscribers" && method === "GET")
    return (s.subscribers || []).map(({ email, used, joined }) => ({
      email,
      used,
      joined,
    }));
  if (section === "marketing" && method === "PUT") {
    if (b.version !== s.version) stale();
    if (!validCoupons(b.coupons) || !validMarketingPopup(b.popup)) fail("Check coupon and marketing popup settings.");
    if (b.popup.coupon && !b.coupons.some(c=>c.code===b.popup.coupon && c.enabled)) fail("Choose an enabled coupon or clear the advertised coupon.");
    s.config.coupons = b.coupons.map(({code,enabled,kind,value,minimum,expires})=>({code,enabled,kind,value,minimum,expires}));
    const {enabled,title,message,image,button,coupon,pages,frequency,designId=0,designMood="Auto",designMode=image?"image":"auto"} = b.popup;
    s.brand.homepage = {...s.brand.homepage, marketingPopup:{enabled,title,message,image,button,coupon,pages,frequency,designId,designMood,designMode,version:s.version+1}};
    return {version:++s.version};
  }
  if (section === "newsletter-rule" && method === "PUT") {
    if (b.version !== s.version) stale();
    if (!validOffer(b.rule) || b.rule.googleClientId || (b.rule.googleOnly && !b.rule.googleEnabled)) fail("Check newsletter rule.");
    s.config.newsletter = b.rule;
    return { version: ++s.version };
  }
  if (section === "access") return active(s) ? undefined : {renewalOnly:true};
  if (section === "settings" && method === "GET")
    return {
      brand: s.brand,
      config: s.config,
      version: s.version,
      googleConfigured: !!(folderGoogleClient() || state.googleClientId),
      adminEmail: s.email,
      id: s.id,
      plan: s.plan,
      expiresAt: s.expiresAt,
    };
  if (method === "PUT" && ["settings", "brand"].includes(section)) {
    if (s.version !== b.version) stale();
    if (section === "brand") {
      if (
        !text(b.name, 100) ||
        !text(b.browserTitle, 120) ||
        !themes.some((t) => t.id === b.theme)
      )
        fail("Check the store name, title and theme.");
      const links = b.socialLinks ?? s.brand.socialLinks ?? [];
      if (
        !Array.isArray(links) ||
        links.length > 12 ||
        links.some(
          (x) => !text(x?.label, 48) || !text(x.url, 2048) || !isHttps(x.url),
        )
      )
        fail("Enter a name and HTTPS URL for each social link.");
      const homepage=b.homepage??s.brand.homepage;
      if(homepage?.layout!==undefined){if(typeof homepage.layout!=="string"||homepage.layout.length>48000)fail("Store layout exceeds 48,000 characters.");let layout;try{layout=JSON.parse(homepage.layout||"{}");}catch{fail("Invalid store layout.");}if(!layout||typeof layout!=="object"||Array.isArray(layout))fail("Invalid store layout.");if(Object.hasOwn(layout,"studio")||Object.hasOwn(layout,"pages")||Object.hasOwn(layout,"journey")){const normalized=readDesign(homepage.layout);layout.pages=normalized.pages;layout.blocks=normalized.blocks;layout.studio=normalized.studio;layout.journey=normalized.journey;homepage.layout=JSON.stringify(layout);}}
      const video = b.promoVideo ?? s.brand.promoVideo ?? "";
      if (
        video &&
        !(isHttps(video) && video.length <= 8192) &&
        !(
          video.length <= 11184840 &&
          /^data:video\/(mp4|webm);base64,[A-Za-z0-9+/]+=*$/.test(video)
        )
      )
        fail("Choose an MP4 or WebM file or a public HTTPS video URL.");
      s.name = b.name.trim();
      s.brand = {
        name: s.name,
        browserTitle: b.browserTitle,
        slug: s.slug,
        banner: b.banner,
        homepage,
        bannerSlides: b.bannerSlides ?? s.brand.bannerSlides ?? [],
        languages: b.languages ?? s.brand.languages,
        socialLinks: links,
        promoVideo: video,
        logo: b.logo,
        theme: b.theme,
      };
    } else {
      const c = b.config,
        rate = c.shipping;
      const unique = (xs) =>
        new Set(xs.map((x) => x.name.trim().toLowerCase())).size === xs.length;
      if (
        !validCityRates(rate) ||
        !amount(rate.baseCharge) ||
        !amount(rate.extraPerKg) ||
        !(rate.includedWeight > 0) ||
        !unique(c.couriers) ||
        !unique(c.payments) ||
        !c.couriers.some((x) => x.enabled && x.name === c.defaultShipper) ||
        !c.payments.some((x) => x.enabled) ||
        c.payments.some(
          (x) =>
            !text(x.name, 64) ||
            (x.kind === "card" && x.enabled && !isHttps(x.url)),
        )
      )
        fail(
          "Check rates, the default courier, payment names and hosted card link.",
        );
      s.config = { ...c, newsletter: s.config.newsletter, coupons: s.config.coupons };
    }
    return { version: ++s.version };
  }
  if (section === "products")
    return product(s, state, Number(arg), b, method, query);
  if (section === "orders") {
    if (!arg) return s.orders;
    const o = s.orders.find((x) => x.id === Number(arg));
    if (!o) fail("Order unavailable.", 404);
    if (method === "GET") return o;
    if (
      action === "status" &&
      [
        "Pending",
        "Confirmed",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled",
      ].includes(b.status)
    )
      {
      // Cancellation is terminal. Legacy cancelled orders are deliberately not
      // replayed: their stock may already have been corrected manually.
      if (o.status === "Cancelled") {
        if (b.status !== "Cancelled") fail("Cancelled orders cannot be reopened. Create a new order instead.", 409);
        return;
      }
      if (b.status === "Cancelled") {
        const quantities = new Map();
        for (const item of o.items || []) {
          const id = item.productId ?? item.id;
          if (!Number.isSafeInteger(id) || !Number.isSafeInteger(item.quantity) || item.quantity <= 0)
            fail("Order inventory needs manual review before cancellation.", 409);
          quantities.set(id, (quantities.get(id) || 0) + item.quantity);
        }
        const restored = [], missing = [];
        for (const [id, quantity] of quantities) {
          const p = s.products.find(row => row.id === id);
          if (!p) { missing.push({productId:id,quantity}); continue; }
          if (!Number.isSafeInteger(p.stock) || p.stock < 0 || !Number.isSafeInteger(p.stock + quantity))
            fail("Product inventory needs manual review before cancellation.",409);
          p.stock += quantity;
          p.version = (p.version || 0) + 1;
          restored.push({productId:id,quantity});
        }
        o.inventoryRestoredAt = new Date().toISOString();
        o.inventoryRestored = restored;
        o.inventoryRestoreMissing = missing;
      }
      o.status = b.status;
    }
    else if (action === "tracking" && text(b.tracking, 120)) {
      o.booking = "Booked";
      o.tracking = b.tracking.trim();
    } else if (action === "verify-payment" && !o.isCod)
      o.paymentVerified = true;
    else fail("This action is unavailable in local mode.");
    return;
  }
  fail("Page unavailable.", 404);
}
export async function request(path, method = "GET", b = {}) {
  const [raw, query] = path.split("?"),
    parts = raw.split("/").filter(Boolean);
  if (
    __NW_ROLE__ === "admin" &&
    (parts[0] === "owner" || (parts[0] === "auth" && parts[1] === "owner"))
  )
    fail("Unavailable.", 404);
  if (
    __NW_ROLE__ === "owner" &&
    (parts[0] === "admin" || (parts[0] === "auth" && parts[1] !== "owner"))
  )
    fail("Unavailable.", 404);
  if (parts[0] === "directory" || parts[0] === "stores")
    return publicRequest(transaction)(raw, method, b);
  if (__NW_ROLE__==="owner" && parts[0]==="owner" && parts[1]==="executives") {
    if (!session("owner")) fail("Executive login required.",401);
    const primary = accounts.owner.email;
    if (method==="POST") {
      const entry=await newExecutive(b);
      await transaction(true,d=>addExecutive(d,primary,entry));
    }
    return transaction(false,d=>executiveEmails(d,primary));
  }
  if (parts[0] !== "auth")
    return transaction(method !== "GET", (state) =>
      route(state, parts, new URLSearchParams(query), method, b),
    );
  const [, role, action] = parts;
  if (action === "logout") {
    session(role, null);
    return;
  }
  const email = (b.email || "").trim().toLowerCase();
  if (role === "signup") {
    if (
      !/^\S+@\S+\.\S+$/.test(email) ||
      !text(b.name, 100) ||
      !text(b.adminName, 100) ||
      b.password?.length < 12 ||
      b.password?.length > 128
    )
      fail("Check your store name, email and password (12–128 characters).");
    const identity = await hash(b.password);
    return transaction(true, (state) => {
      if (state.stores.some((s) => s.email === email))
        fail("This email is already registered.", 409);
      const id = state.nextStore++,
        prefix =
          b.name
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") || "store";
      state.stores.push(
        store(
          id,
          b.name.trim(),
          b.adminName.trim(),
          email,
          identity,
          prefix + "-" + id,
        ),
      );
    });
  }
  if (role==="owner" && action==="login") {
    const record=await transaction(false,d=>d.executives?.find(x=>x.email===email));
    if ((email===accounts.owner.email && b.password===accounts.owner.password) ||
        (record && (await hash(b.password,record.identity.salt)).digest===record.identity.digest)) {
      session(role,{id:"owner"});return;
    }
  }
  if (role === "admin" && action === "login") {
    const s = await transaction(false, (state) =>
      state.stores.find((x) => x.email === email),
    );
    if (
      s &&
      (await hash(b.password, s.identity.salt)).digest === s.identity.digest
    ) {
      if (s.status !== "Active")
        fail(
          "Store access: " +
            (s.status === "Active" ? "plan expired" : s.status) +
            ".",
          403,
        );
      session(role, { id: s.id, version: s.sessionVersion });
      return;
    }
  }
  fail("Check the email and password.", 401);
}
