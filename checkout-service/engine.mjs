import {editPlanCatalog,availablePlanNames} from "./planCatalog.mjs";
import {planLimits} from "./tierLimits.mjs";
import {pricePresentation,assertPlanPriceEditable,tierNames,isTier,freeDays,tierDuration,tierPurchaseAllowed,markTierPaid} from "./planPresentation.mjs";
import {assertPlanPurchaseAllowed,samePlanActive} from "./planPurchaseEligibility.mjs";
import {normalizeProductTags,productTagKey} from "./productTags.mjs";
import {publicMobile} from "./mobileApp.mjs";
import {supportPublic} from "./supportDesk.mjs";
import {assessOrderRisk,requireFraudRelease,rescreenOrder} from "./fraudRisk.mjs";
import {cleanBuildzyCanvas,canvasUrl} from "./buildzyCanvas.mjs";
import {sanitizeDesignRich} from "./designRichText.mjs";
import {snapshotCost} from "./financialReports.mjs";
import {normalizeSocialAttribution,metaCheckoutSettings} from "./socialAttribution.mjs";
import {unreservedStock} from "./channelReservations.mjs";
import {discountPolicy,discountAmounts,rewardAmount,redemptionPolicy} from "./growthPolicy.mjs";
import {validPromotion,promotionAmount,segmentEligible,campaignReport} from "./promotionRules.mjs";
import {markets,saveMarket,marketTotals} from "./marketRules.mjs";
import {businessCountry,requireStoreActivation,deliveryMarketAllowed,deliveryMarketOptions,platformMethodCountryAllowed,globalMarkets,allowedGatewayIds} from "./globalMarkets.mjs";
import {marketCommerce,marketProductAllowed,marketPrice,marketPaymentAllowed,marketOrderReport,marketStock} from "./marketCommerce.mjs";
import {merchantDomain,executiveDomain} from "./domainAddon.mjs";
import { extraBusinessTemplates, expandedBusinessTemplates, templateCollections, catalogDirections, templateThemes, templateFestivals, templateStyles } from "./templatePresets.mjs";
import { applyTemplateArtwork, isTemplatePattern } from "./templateArtwork.mjs";
import {cleanAdvancedStore} from "./advancedStore.mjs";
import {cleanCustomerAuth} from "./customerAuthDesign.mjs";
import { findStoreBySlug, slugAvailable, validStoreSlug } from "./storeSlugs.mjs";

// local/platformGoogle.js
function folderGoogleClient() {
  const id = globalThis.NATUR_WALA_GOOGLE_CLIENT_ID;
  return typeof id === "string" && /^[a-zA-Z0-9-]{1,220}\.apps\.googleusercontent\.com$/.test(id.trim()) ? id.trim() : "";
}
function effectiveNewsletter(state, shop, defaultRule) {
  const rule = shop?.config.newsletter || defaultRule;
  const enabled = rule.googleEnabled ?? Boolean(rule.googleClientId);
  const merchant = shop && Object.hasOwn(shop, "sessionVersion");
  const client = folderGoogleClient() || (merchant ? state.googleClientId : rule.googleClientId);
  return {
    ...rule,
    googleEnabled: enabled,
    googleClientId: enabled ? client || "" : ""
  };
}

// src/freshId.js
function freshId() {
  return crypto.randomUUID?.() || "10000000-1000-4000-8000-100000000000".replace(
    /[018]/g,
    (c) => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16)
  );
}

// local/googleEmail.js
function bytes(value) {
  return Uint8Array.from(
    atob(value.replace(/-/g, "+").replace(/_/g, "/")),
    (c) => c.charCodeAt(0)
  );
}
async function googleEmail(token, clientId, authoritative = false) {
  const [h, p, s, ...extra] = token.split(".");
  if (!h || !p || !s || extra.length || !clientId || token.length > 8192)
    throw Error("Invalid Google sign-in.");
  const json = (v) => JSON.parse(new TextDecoder().decode(bytes(v)));
  const header = json(h), claims = json(p);
  if (header.alg !== "RS256" || claims.aud !== clientId || !["accounts.google.com", "https://accounts.google.com"].includes(
    claims.iss
  ) || claims.email_verified !== true || typeof claims.email !== "string" || !claims.email || authoritative && !claims.email.toLowerCase().endsWith("@gmail.com") && !claims.hd || !Number.isFinite(claims.exp) || claims.exp <= Date.now() / 1e3)
    throw Error("Google sign-in could not be verified.");
  const r = await fetch("https://www.googleapis.com/oauth2/v3/certs");
  if (!r.ok) throw Error("Google verification unavailable.");
  const key = (await r.json()).keys.find(
    (k) => k.kid === header.kid && k.kty === "RSA"
  );
  if (!key) throw Error("Unknown Google signing key.");
  const pub = await crypto.subtle.importKey(
    "jwk",
    key,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );
  if (!await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    pub,
    bytes(s),
    new TextEncoder().encode(h + "." + p)
  ))
    throw Error("Invalid Google signature.");
  return claims.email;
}

// src/newsletterRule.js
var defaultOffer = {
  enabled: false,
  percent: 15,
  minimum: 0,
  googleClientId: "",
  googleOnly: false
};
function validOffer(r) {
  return !!r && Number.isInteger(r.percent) && r.percent >= 1 && r.percent <= 100 && Number.isFinite(r.minimum) && r.minimum >= 0 && r.minimum <= 1e7 && Number(r.minimum.toFixed(2)) === r.minimum && (!r.googleClientId || /^[\w-]+\.apps\.googleusercontent\.com$/.test(r.googleClientId)) && (!r.googleOnly || r.googleEnabled === true);
}

// local/traffic.js
var activeWindow = 9e4;
var visitWindow = 30 * 6e4;
var dateKey = (ms) => new Date(ms).toISOString().slice(0, 10);
function trafficReport(store2, now2 = Date.now()) {
  const data = store2.traffic;
  const current = Object.values(data?.sessions || {}).filter((time) => now2 - time < activeWindow).length;
  const days = Object.values(data?.days || {}).sort((a, b) => a.date.localeCompare(b.date));
  return { current, maximum: days.reduce((peak, day) => Math.max(peak, day.peak), 0), days };
}
function recordVisit(store2, id, now2 = Date.now()) {
  if (typeof id !== "string" || !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id))
    throw Object.assign(new Error("Invalid visit ID."), { status: 400 });
  const data = store2.traffic ??= { sessions: {}, days: {} };
  for (const [key, time] of Object.entries(data.sessions))
    if (now2 - time >= visitWindow) delete data.sessions[key];
  const date = dateKey(now2);
  const day = data.days[date] ??= { date, visits: 0, peak: 0 };
  if (!data.sessions[id] || dateKey(data.sessions[id]) !== date) day.visits++;
  data.sessions[id] = now2;
  const current = Object.values(data.sessions).filter((time) => now2 - time < activeWindow).length;
  day.peak = Math.max(day.peak, current);
}

// local/commerce.js
function fail(message, status = 400) {
  throw Object.assign(Error(message), { status });
}
function active(s) {
  return s?.status === "Active" && !s.planSelectionRequired && (!s.expiresAt || Date.parse(s.expiresAt) > Date.now());
}
var amount = (n) => Number.isFinite(n) && n >= 0 && n <= 1e7;
var cents = (n) => Math.round(n * 100);
// Coupon rules remain private. Only quotes for submitted codes are public.
function normalizeCoupon(value) {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}
function validCoupons(rows) {
  if (!Array.isArray(rows) || rows.length > 30) return false;
  const codes = new Set();
  const amount = n => Number.isFinite(n) && n >= 0 && n <= 10000000 && Math.round(n*100)/100 === n;
  for (const row of rows) {
    if (!row || !/^[A-Z0-9_-]{3,32}$/.test(row.code) || codes.has(row.code) ||
        typeof row.enabled !== "boolean" || !["Percent","Fixed","BOGO"].includes(row.kind) || !validPromotion(row) ||
        !amount(row.value) || row.value <= 0 || (row.kind === "Percent" && row.value > 100) ||
        !amount(row.minimum) || (row.automatic!=null&&typeof row.automatic!=="boolean") || (row.customerLimit!=null&&(!Number.isSafeInteger(row.customerLimit)||row.customerLimit<0||row.customerLimit>1000)) || (row.maxDiscount!=null&&!amount(row.maxDiscount)) || (row.usageLimit!=null&&(!Number.isSafeInteger(row.usageLimit)||row.usageLimit<0||row.usageLimit>1000000)) || (row.starts!=null&&(typeof row.starts!=="string"||(row.starts&&(!/^\d{4}-\d{2}-\d{2}$/.test(row.starts)||!Number.isFinite(Date.parse(row.starts))||new Date(row.starts).toISOString().slice(0,10)!==row.starts)))) || (row.starts&&row.expires&&row.starts>row.expires) || typeof row.expires !== "string" ||
        (row.expires && (!/^\d{4}-\d{2}-\d{2}$/.test(row.expires) ||
          !Number.isFinite(Date.parse(row.expires)) ||
          new Date(row.expires).toISOString().slice(0,10) !== row.expires))) return false;
    codes.add(row.code);
  }
  return true;
}
function couponDiscount(rows, code, subtotal, now = Date.now(), orders = [], uid = null, lines = []) {
  const row = (Array.isArray(rows) ? rows : []).find(r=>r.code === normalizeCoupon(code) && r.enabled);
  if (!row || !validCoupons([row]) || !Number.isSafeInteger(subtotal) || subtotal <= 0 ||
      subtotal < Math.round(row.minimum*100) || (row.starts&&now<Date.parse(row.starts+"T00:00:00+05:00")) ||
      (row.expires && now >= Date.parse(row.expires + "T19:00:00Z"))) return null;
  if(!segmentEligible(row.segment,orders,uid))return null;
  if(row.customerLimit>0&&(!uid||orders.filter(o=>o.couponCode===row.code&&o.customerUid===uid).length>=row.customerLimit))return null;
  if(row.usageLimit>0&&orders.filter(o=>o.couponCode===row.code).length>=row.usageLimit)return null;
  return promotionAmount(row,subtotal,lines);
}
function automaticCoupon(s,subtotal,uid,lines){
 return (s.config.coupons||[]).filter(r=>r.automatic&&r.enabled).map(r=>({code:r.code,discount:couponDiscount(s.config.coupons,r.code,subtotal,Date.now(),s.orders,uid,lines)})).filter(r=>r.discount!==null).sort((a,b)=>b.discount-a.discount||a.code.localeCompare(b.code))[0]||null;
}
function validMarketingPopup(row) {
  if (!row || typeof row.enabled !== "boolean" || typeof row.title !== "string" || row.title.length > 100 ||
      typeof row.message !== "string" || row.message.length > 1000 || typeof row.image !== "string" ||
      typeof row.button !== "string" || row.button.length > 60 || typeof row.coupon !== "string" ||
      (row.coupon && !/^[A-Z0-9_-]{3,32}$/.test(row.coupon)) ||
      !Array.isArray(row.pages) || row.pages.length > 3 || new Set(row.pages).size !== row.pages.length ||
      row.pages.some(p=>!["home","product","checkout"].includes(p)) ||
      !["session","visit"].includes(row.frequency)) return false;
  if (row.designId != null && (!Number.isInteger(row.designId) || row.designId < 0 || row.designId > 23)) return false;
  if (row.designMood != null && !["Auto","Soft","Bold","Festive","Luxury","Minimal"].includes(row.designMood)) return false;
  if (row.designMode != null && !["auto","image","manual"].includes(row.designMode)) return false;
  if (row.enabled && row.designMode === "image" && !row.image) return false;
  const image = row.image;
  if (image && !(image.length <= 8192 && /^https:\/\/[^\s]+$/i.test(image)) &&
      !(image.length <= 1400000 && /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(image))) return false;
  return !row.enabled || Boolean(row.pages.length && (row.title.trim() || row.message.trim() || (row.designMode !== "auto" && image)));
}

// City rates are opt-in; legacy stores retain their original shipment rule.
function normalizeCity(value) {
  return typeof value === "string" ? value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase() : "";
}
function validCityRates(rate) {
  if (!rate || typeof rate !== "object") return false;
  if (rate.homeCity == null || rate.homeCity === "") return true;
  if (typeof rate.homeCity !== "string" || rate.homeCity.length > 100 || !normalizeCity(rate.homeCity)) return false;
  const amount = n => Number.isFinite(n) && n >= 0 && n <= 10000000 && Math.round(n * 100) / 100 === n;
  return amount(rate.homeCityCharge) && amount(rate.outCityCharge) && rate.outCityCharge >= rate.homeCityCharge;
}
function shippingCents(rate, grams, highestProductCents, city) {
  const home = normalizeCity(rate.homeCity);
  const base = home && validCityRates(rate)
    ? Math.round((normalizeCity(city) === home ? rate.homeCityCharge : rate.outCityCharge) * 100)
    : highestProductCents || Math.round(rate.baseCharge * 100);
  return base + Math.max(0, Math.ceil((grams - Math.round(rate.includedWeight * 1000)) / 1000)) * Math.round(rate.extraPerKg * 100);
}

var text = (v, max = 500) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
var isHttps = (s) => {
  try {
    return new URL(s).protocol === "https:";
  } catch {
    return false;
  }
};
var stale = () => fail("Data changed. Refresh and review before saving.", 409);
// Warehouse allocations are private. Unallocated legacy stock belongs to Main.
function warehouseList(s){return [{id:"main",name:"Main warehouse"},...(s.warehouses||[])];}
function allocation(row){return row.warehouseStock||{main:row.stock};}
function reconcileAllocation(row,old){const map={...allocation(old||{stock:0})};const sum=Object.values(map).reduce((a,b)=>a+b,0);const delta=row.stock-sum;if(delta>=0)map.main=(map.main||0)+delta;else{let left=-delta;for(const id of ["main",...Object.keys(map).filter(k=>k!=="main").sort()]){const take=Math.min(left,map[id]||0);map[id]=(map[id]||0)-take;left-=take;}}row.warehouseStock=map;}
function takeWarehouse(row,qty,allowed=[]){const map={...allocation(row)},used=[];let left=qty;for(const id of ["main",...Object.keys(map).filter(k=>k!=="main").sort()]){if(allowed.length&&!allowed.includes(id))continue;const take=Math.min(left,map[id]||0);if(take){map[id]-=take;used.push({warehouseId:id,quantity:take});left-=take;}}if(left)fail("Warehouse stock changed.",409);row.warehouseStock=map;return used;}
function restoreWarehouse(row,qty,used){const map={...allocation(row)};for(const i of used||[{warehouseId:"main",quantity:qty}])map[i.warehouseId]=(map[i.warehouseId]||0)+i.quantity;row.warehouseStock=map;}
function visibleProduct(p) {
  return p.published !== false && (!p.publishAt || Date.parse(p.publishAt) <= Date.now());
}
export function availableStock(s,p,v=null) {
  if(v)return unreservedStock(s,p,v);
  if (p.productType !== "bundle") return unreservedStock(s,p);
  return Math.min(...(p.bundleItems || []).map(i=>{
    const child=s.products.find(x=>x.id===i.productId);
    return child && child.productType!=="bundle" && child.productType!=="digital" && !child.variants?.length ? Math.floor(unreservedStock(s,child)/i.quantity) : 0;
  }),10000000);
}
function availableMarketStock(s,rule,p,v=null){
 if(!marketProductAllowed(rule,p.id))return 0;
 if(p.productType==="bundle")return Math.min(availableStock(s,p),...(p.bundleItems||[]).map(i=>{const child=s.products.find(x=>x.id===i.productId);return child&&marketProductAllowed(rule,child.id)?Math.floor(marketStock(rule,child,null,availableStock(s,child))/i.quantity):0;}));
 if(!v&&p.variants?.length)return p.variants.reduce((sum,row)=>sum+marketStock(rule,p,row,availableStock(s,p,row)),0);
 return marketStock(rule,p,v,availableStock(s,p,v));
}
function refreshBundles(s) {
  for(const p of s.products.filter(p=>p.productType==="bundle")){
    const stock=availableStock(s,p);
    if(p.stock!==stock){inventoryMovement(p,p.stock,stock,"Bundle availability");p.stock=stock;p.version++;}
  }
}
// Apply an already validated marketplace stock movement using the same
// warehouse, product-version, history and bundle rules as checkout.
export function externalInventorySale(s,lines,reference){
 const plans=new Map(), totals=new Map();
 for(const line of lines){
  const p=s.products.find(x=>x.id===line.productId);
  if(!p||p.productType==="bundle"||p.productType==="digital"||!Number.isSafeInteger(line.quantity)||line.quantity<1)fail("Invalid marketplace stock item.",409);
  const v=variantFor(p,line.variantId),row=v||p,key=JSON.stringify([p.id,v?.id??null]);
  const plan=plans.get(key)||{p,v,row,quantity:0};
  plan.quantity+=line.quantity;plans.set(key,plan);totals.set(p.id,(totals.get(p.id)||0)+line.quantity);
 }
 // Check the whole order before mutating ANY stock.
 for(const {p,row,quantity} of plans.values()){
  const allocations=allocation(row),values=Object.values(allocations);
  if(!Number.isSafeInteger(row.stock)||row.stock<quantity||!values.every(x=>Number.isSafeInteger(x)&&x>=0)||values.reduce((a,b)=>a+b,0)!==row.stock||!Number.isSafeInteger(p.stock)||p.stock<totals.get(p.id))fail("Insufficient or inconsistent warehouse stock.",409);
  if(p.variants?.length&&p.variants.reduce((n,v)=>n+v.stock,0)!==p.stock)fail("Variant stock requires review.",409);
 }
 const movements=[];
 for(const {p,v,row,quantity} of plans.values()){
  const before=p.stock,warehouses=takeWarehouse(row,quantity);if(v)v.stock-=quantity;p.stock-=quantity;p.version++;
  inventoryMovement(p,before,p.stock,"Marketplace sale",reference+(v?" / "+v.label:""));
  movements.push({productId:p.id,variantId:v?.id??null,quantity,warehouses});
 }
 refreshBundles(s);return movements;
}
export function externalInventoryRestore(s,movements,reference){
 const plans=[];
 for(const m of movements){const p=s.products.find(x=>x.id===m.productId);if(!p||p.productType==="bundle"||p.productType==="digital")fail("Original product unavailable.",409);const v=variantFor(p,m.variantId),row=v||p,map=allocation(row);
  if(!Number.isSafeInteger(m.quantity)||m.quantity<1||!Array.isArray(m.warehouses)||m.warehouses.reduce((n,x)=>n+x.quantity,0)!==m.quantity||m.warehouses.some(x=>!Number.isSafeInteger(x.quantity)||x.quantity<1||!Object.hasOwn(map,x.warehouseId)))fail("Original warehouse allocation unavailable.",409);
  if(!Number.isSafeInteger(row.stock)||!Number.isSafeInteger(p.stock)||!Number.isSafeInteger(p.stock+m.quantity)||Object.values(map).some(x=>!Number.isSafeInteger(x)||x<0)||Object.values(map).reduce((a,b)=>a+b,0)!==row.stock)fail("Inventory balance needs review.",409);plans.push({p,v,row,m});}
 for(const {p,v,row,m} of plans){const before=p.stock;restoreWarehouse(row,m.quantity,m.warehouses);if(v)v.stock+=m.quantity;p.stock+=m.quantity;p.version++;inventoryMovement(p,before,p.stock,"Marketplace return",reference+(v?" / "+v.label:""));}
 refreshBundles(s);
}
export function receiveSupplierInventory(s,line,reference){
 const p=s.products.find(x=>x.id===line.productId);if(!p||["bundle","digital"].includes(p.productType)||!Number.isSafeInteger(line.quantity)||line.quantity<1||!warehouseList(s).some(w=>w.id===line.warehouseId))fail("Invalid supplier receipt.",409);
 const v=variantFor(p,line.variantId),row=v||p,map={...allocation(row)};
 if(!Number.isSafeInteger(row.stock)||!Number.isSafeInteger(p.stock)||p.stock+line.quantity>10000000||Object.values(map).some(x=>!Number.isSafeInteger(x)||x<0)||Object.values(map).reduce((a,b)=>a+b,0)!==row.stock||p.variants?.length&&p.variants.reduce((n,v)=>n+v.stock,0)!==p.stock)fail("Inventory balance needs review.",409);
 const before=p.stock;map[line.warehouseId]=(map[line.warehouseId]||0)+line.quantity;row.warehouseStock=map;if(v)v.stock+=line.quantity;p.stock+=line.quantity;p.version++;inventoryMovement(p,before,p.stock,"Supplier receipt",reference);refreshBundles(s);
}
function variantFor(p, id) {
  const rows = p?.variants || [];
  if (!rows.length && !id) return null;
  const v = rows.find(v => v.id === id);
  if (!v) fail("Select an available product variant.", 409);
  return v;
}
function manualOrderInput(b){
  if(!text(b.requestId,80)||!/^[0-9a-f-]{36}$/i.test(b.requestId)||!text(b.customerName,160)||!text(b.phone,32)||!text(b.city,160)||!text(b.address,600)||!text(b.paymentMethod,120)||!Array.isArray(b.items)||!b.items.length||b.items.length>100||!Number.isFinite(b.expectedTotal)||b.expectedTotal<0)fail("Complete order details.");
  const items=b.items.map(i=>{if(!i||!Number.isSafeInteger(i.productId)||!Number.isSafeInteger(i.quantity)||i.quantity<1||i.quantity>10000)fail("Check order items.");return {productId:i.productId,variantId:typeof i.variantId==="string"?i.variantId:undefined,quantity:i.quantity};});
  return {requestId:b.requestId,customerName:b.customerName.trim(),phone:b.phone.trim(),city:b.city.trim(),address:b.address.trim(),paymentMethod:b.paymentMethod,paymentReference:typeof b.paymentReference==="string"?b.paymentReference.slice(0,120):"",expectedTotal:b.expectedTotal,items};
}
function checkout(s, state, b, wholesale=null, internalPreview=false) {
  const receipt = s.orders.find((o2) => o2.requestId === b.requestId);
  if (receipt) return receipt;
  if (!text(b.requestId, 80) || !text(b.customerName) || !text(b.phone, 32) || !text(b.city) || !text(b.address, 600) || !Array.isArray(b.items) || !b.items.length)
    fail("Complete your delivery details.");
  if(!internalPreview&&!wholesale?.preview){
    const phone=b.phone.trim();
    if(!/^\+?[0-9 ()-]+$/.test(phone)||phone.replace(/\D/g,"").length<7)fail("Enter a valid delivery phone number.");
    b={...b,phone,customerName:b.customerName.trim(),city:b.city.trim(),address:b.address.trim()};
  }
  const country=b.country||"PK",fulfillment=b.fulfillment||"delivery",rule=markets(s).find(r=>r.country===country&&r.enabled),commerce=marketCommerce(rule),priceAt=Date.now();
  if(!deliveryMarketAllowed(state,s,country,{existing:true}))fail("Delivery market is not enabled by Executive.",409);
  const payment = s.config.payments.find(
    (p) => p.enabled && p.name === b.paymentMethod && marketPaymentAllowed(rule,p.name,p.marketGateway===true?"gateway":p.kind)
  );
  if (!payment || payment.kind !== "cod" && !text(b.paymentReference) && !b.giftCardCode)
    fail("Select an enabled method and enter the payment reference.");
  let subtotal = 0, grams = 0, highest = 0, physical = false;
  const hasDigital = b.items.some(i=>s.products.find(p=>p.id===i.productId)?.productType==="digital");
  if(hasDigital && payment.kind==="cod" && !b.giftCardCode) fail("Digital products require online payment.");
  refreshBundles(s);
  const seen = /* @__PURE__ */ new Set();
  const items = b.items.map(({ productId, variantId, quantity }) => {
    const p = s.products.find((x) => x.id === productId);
    if (!p || !visibleProduct(p)||!marketProductAllowed(rule,p.id)) fail("Product unavailable in this market. Review your bag.", 409);
    const v = variantFor(p, variantId);
    const key = productId + ":" + (variantId || "");
    if (!Number.isSafeInteger(quantity) || quantity < 1 || availableMarketStock(s,rule,p,v) < quantity || seen.has(key))
      fail("Stock changed. Review your bag.", 409);
    seen.add(key);
    const bundleComponents = p.productType==="bundle" ? p.bundleItems.map(i=>({productId:i.productId,quantity:i.quantity*quantity})) : null;
    let warehouses;
    if(bundleComponents){
      for(const i of bundleComponents){
        const child=s.products.find(x=>x.id===i.productId);
        if(!child||!marketProductAllowed(rule,child.id)||marketStock(rule,child,null,availableStock(s,child))<i.quantity) fail("Bundle market stock changed.",409);
        inventoryMovement(child,child.stock,child.stock-i.quantity,"Bundle sale",b.requestId);
        i.warehouses=takeWarehouse(child,i.quantity,commerce.warehouseIds);
        child.stock-=i.quantity;child.version++;
      }
    }else{
      inventoryMovement(p,p.stock,p.stock-quantity,"Sale",b.requestId+(v?" / "+v.label:""));
      warehouses=takeWarehouse(v||p,quantity,p.productType==="digital"?[]:commerce.warehouseIds);
      if(v)v.stock-=quantity;
      p.stock-=quantity;p.version++;
    }
    refreshBundles(s);
    if(p.productType!=="digital"){physical=true;grams+=Math.round(p.weightKg*1e3)*quantity;highest=Math.max(highest,cents(p.shippingCharge));}
    const unitPrice=wholesale?wholesale.price(p.id,v?.id||null,quantity):marketPrice(rule,p,priceAt);subtotal += cents(unitPrice) * quantity;
    return {
      id: p.id,
      productId: p.id,
      productName: p.name + (v ? ' / ' + v.label : ''),
      ...(v ? {variantId: v.id, variantLabel: v.label, sku: v.sku} : {}),
      productType: p.productType || "physical",
      ...(bundleComponents ? {bundleComponents} : {warehouses}),
      unitPrice,
      listPrice: Math.max(p.price,unitPrice),
      promoLabel: p.promoLabel,
      netQuantity: p.netQuantity ?? null,
      netUnit: p.netUnit || "",
      weightKg: p.weightKg,
      quantity
    };
  });
  const lines=items.map(i=>({productId:i.productId,category:s.products.find(p=>p.id===i.productId)?.category,quantity:i.quantity,unitCents:cents(i.unitPrice)}));
  const rate = s.config.shipping;
  const legacyShipping = physical ? shippingCents(rate, grams, highest, b.city) : 0;
  let discount = 0;
  let redeemedSubscriber = null;
  let couponCents = 0;
  if(!wholesale&&!b.couponCode&&!b.newsletterCode&&b.source!=="Manual"){
    const best=automaticCoupon(s,subtotal,b.customerUid,lines);if(best)b={...b,couponCode:best.code};
  }
  if (b.couponCode) {
    if (b.newsletterCode&&!(discountPolicy(s.config.discountPolicy).stack&&discountPolicy(s.config.discountPolicy).newsletter)) fail("Use one checkout discount at a time.");
    const result = couponDiscount(s.config.coupons,b.couponCode,subtotal,Date.now(),s.orders,b.customerUid,lines);
    if (result === null) fail("Coupon is invalid, expired or minimum order not met.",409);
    couponCents = result;
  }
  if (b.newsletterCode) {
    const rule = s.config.newsletter;
    const sub = s.subscribers?.find(
      (x) => x.code === b.newsletterCode && !x.used
    );
    if (!rule?.enabled || !sub || subtotal < cents(rule.minimum))
      fail("Newsletter offer unavailable for this order.");
    discount = Math.round(subtotal * rule.percent / 100);
    sub.used = true;
    redeemedSubscriber = sub;
  }
  const discounts=discountAmounts(subtotal,couponCents,discount,s.config.discountPolicy);couponCents=discounts.coupon;discount=discounts.newsletter;
  const ledger=s.growth?.ledger||[];const balance=ledger.filter(x=>x.uid===b.customerUid).reduce((n,x)=>n+x.points,0);const redemption=rewardAmount({subtotal,coupon:couponCents,newsletter:discount,balance,requested:b.redeemPoints||0,policy:s.config.discountPolicy,redemption:s.growth?.config});if(b.redeemPoints&&(!b.customerUid||!s.growth?.config?.enabled||redemption.points!==b.redeemPoints))fail("Reward balance or discount rules changed. Review checkout.",409);
  const {shipping,tax}=marketTotals(markets(s),country,fulfillment,physical,grams,subtotal-discount-couponCents-redemption.cents,legacyShipping);
  let giftCardCents=0,giftCard=null;
  const gross=subtotal-discount-couponCents-redemption.cents+shipping+tax;
  if(b.giftCardCode){
    giftCard=(s.giftCards||[]).find(c=>c.enabled&&c.code===String(b.giftCardCode).replace(/\s/g,"").toUpperCase());
    if(!giftCard||(giftCard.expires&&giftCard.expires<dateKey(priceAt))||cents(giftCard.balance)<gross||gross<=0)fail("Gift card must cover the full order total.",409);
    giftCardCents=gross;giftCard.balance=(cents(giftCard.balance)-gross)/100;
  }
  if (!internalPreview && !wholesale?.preview && cents(b.expectedTotal) !== gross-giftCardCents) stale();
  const { newsletterCode, couponCode, giftCardCode, redeemPoints, affiliateCode, socialAttribution, fraudRisk:ignoredRisk, pos:ignoredPos, b2b:ignoredB2B, ...delivery } = b;
  const o = {
    ...delivery,
    ...(wholesale?{source:"B2B",b2b:wholesale.metadata}:{}),
    socialAttribution:wholesale||b.source==="Manual"||!metaCheckoutSettings(s).enabled?null:normalizeSocialAttribution(socialAttribution),
    newsletterDiscount: discount / 100,
    loyaltyDiscount:redemption.cents/100,loyaltyPoints:redemption.points,
    couponDiscount: couponCents / 100,
    couponCode: couponCode ? normalizeCoupon(couponCode) : "",
    id: state.nextOrder++,
    subtotal: subtotal / 100,
    shipping: shipping / 100,
    shipFromCity: physical && fulfillment === "delivery" ? (s.config.shipping.homeCity || "") : "",
    total: (subtotal - discount - couponCents - redemption.cents + shipping + tax) / 100,
    tax:tax/100,country,fulfillment,
    giftCardAmount:giftCardCents/100,giftCardId:giftCard?.id||null,
    weightKg: grams / 1e3,
    items,
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    status: "Pending",
    isCod: !giftCard && payment.kind === "cod",
    paymentVerified: Boolean(giftCard),
    courier: physical && fulfillment==="delivery" ? s.config.defaultShipper : "",
    booking: physical && fulfillment==="delivery" ? "Unbooked" : "Not required",
    digitalFulfilled: false,
    tracking: "",
    ...(giftCard?{paymentMethod:"Gift card"}:{}),
    trackingCode: freshId()
  };
  let journey;try{journey=JSON.parse(s.brand.homepage?.layout||'{}').journey;}catch{}
  o.orderNumber=formatOrderNumber(o.id,o.createdAt,readJourney(journey).number);
  if(redemption.points)s.growth.ledger.push({key:"redeem:"+o.id,uid:b.customerUid,points:-redemption.points,reason:"Checkout redemption",at:o.createdAt});
  const affiliate=s.growth?.affiliates?.find(x=>x.code===affiliateCode&&x.status==="Active"&&x.uid!==b.customerUid);if(s.growth?.config?.affiliateEnabled&&affiliate){o.affiliateCode=affiliate.code;o.affiliateCommission=Math.round(Math.max(0,subtotal-discount-couponCents-redemption.cents)*(affiliate.kind==="fixed"?0:affiliate.rate)/100)/100;if(affiliate.kind==="fixed")o.affiliateCommission=Math.min((subtotal-discount-couponCents-redemption.cents)/100,affiliate.rate);}
  if(redeemedSubscriber){redeemedSubscriber.usedByOrder=o.id;redeemedSubscriber.usedDiscount=discount/100;}
  (s.reportCosts??={})[String(o.id)]=snapshotCost(s,items);
  const assessment=assessOrderRisk(s,o);if(assessment)o.fraudRisk=assessment;
  s.orders.unshift(o);
  return o;
}
const journeySteps=["customer","shipping","discounts","payment","review"];
const stepNames={customer:"Customer information",shipping:"Shipping",discounts:"Promotions & gift cards",payment:"Payment",review:"Review order"};
const receiptParts=["icon","date","items","summary","address","status","tracking","continue","account"];
const journeyChoice=(v,options,fallback)=>options.includes(v)?v:fallback;
function journeyFlow(v={}){
 const steps=Array.isArray(v.steps)?[...new Set(v.steps.filter(x=>journeySteps.includes(x)&&x!=="review"))]:[];
 return {entry:journeyChoice(v.entry,["drawer","bag","checkout"],"drawer"),mode:journeyChoice(v.mode,["one","sequential","custom"],"one"),steps:[...steps,...journeySteps.filter(x=>x!=="review"&&!steps.includes(x)),"review"],layout:journeyChoice(v.layout,["split","full","centered"],"split"),summaryPosition:journeyChoice(v.summaryPosition,["right","left","bottom"],"right"),summarySticky:v.summarySticky!==false,itemsStyle:journeyChoice(v.itemsStyle,["table","cards","compact"],"table"),thumbnail:journeyChoice(v.thumbnail,["none","small","medium","large"],"none"),summaryExtras:{savings:v.summaryExtras?.savings===true,zeroShipping:v.summaryExtras?.zeroShipping!==false},breadcrumb:journeyChoice(v.breadcrumb,["arrow","text","numbered","progress","none"],"arrow"),breadcrumbAlign:journeyChoice(v.breadcrumbAlign,["left","center","right"],"left"),paymentStyle:journeyChoice(v.paymentStyle,["radio","checkbox","cards","dropdown"],"radio"),review:typeof v.review==="boolean"?v.review:v.mode==="custom",header:v.header!==false,footer:v.footer===true,buttonAlign:journeyChoice(v.buttonAlign,["left","center","right","stretch"],"stretch"),shippingLabel:typeof v.shippingLabel==="string"?v.shippingLabel.slice(0,60):"",paymentLabel:typeof v.paymentLabel==="string"?v.paymentLabel.slice(0,60):"",placeLabel:typeof v.placeLabel==="string"?v.placeLabel.slice(0,60):"",coupon:v.coupon!==false,gift:v.gift!==false,savedAddress:v.savedAddress!==false,savedPayment:v.savedPayment!==false,signIn:v.signIn!==false};
}
function readJourney(raw){
 let j=raw;try{if(typeof j==="string")j=JSON.parse(j);}catch{j={};}
 if(!j||typeof j!=="object")j={};
 const n=j.number||{},c=j.confirmation||{};
 return {guest:journeyFlow(j.guest||{}),signed:journeyFlow(j.signed||{}),number:{prefix:typeof n.prefix==="string"?n.prefix.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,12):"",separator:journeyChoice(n.separator,["-","/","_",""],"-"),date:journeyChoice(n.date,["none","year","month","day"],"none"),digits:Math.max(1,Math.min(12,Number.isInteger(Number(n.digits))?Number(n.digits):1))},confirmation:{mode:journeyChoice(c.mode,["page","popup","inline"],"page"),layout:journeyChoice(c.layout,["full","centered"],"full"),header:c.header!==false,footer:c.footer===true,heading:typeof c.heading==="string"?c.heading.slice(0,120):"",message:typeof c.message==="string"?c.message.slice(0,1000):"",parts:Object.fromEntries(receiptParts.map(k=>[k,typeof c.parts?.[k]==="boolean"?c.parts[k]:["summary","tracking","continue"].includes(k)]))}};
}
function formatOrderNumber(id,date,number){
 const n=readJourney({number}).number;
 const d=String(date||"").slice(0,10).replace(/-/g,"");
 const part=n.date==="year"?d.slice(0,4):n.date==="month"?d.slice(0,6):n.date==="day"?d:"";
 return [n.prefix,part,String(id).padStart(n.digits,"0")].filter(Boolean).join(n.separator);
}
function flowSteps(journeyFlow){return (journeyFlow.mode==="custom"?journeyFlow.steps:journeySteps).filter(k=>k!=="discounts"||journeyFlow.coupon||journeyFlow.gift);}

function publicRoute(state, parts, method, body, verifiedClient = null) {
  const [area, slug, action] = parts;
  if (area === "directory" && method === "GET")
    return state.stores.filter(shop=>active(shop)&&shop.storefrontPublished!==false).map((s2) => ({ slug: s2.slug, name: s2.name }));
  const s = findStoreBySlug(state, slug);
  if (area !== "stores" || !active(s) || (s.storefrontPublished===false&&!["tracking","payment-status","payment-webhook"].includes(action))) fail("This store is unavailable.", 404);
  if(action==="seo"&&method==="GET")return {mobileApp:publicMobile(s),brand:{name:s.brand.name,logo:s.brand.logo,browserTitle:s.brand.browserTitle,languages:s.brand.languages,seo:{...s.brand.seo,blog:(s.brand.seo?.blog||[]).filter(x=>x.published)}},pages:Object.entries(readDesign(s.brand.homepage?.layout||"{}").pages||{}).filter(([,p])=>p.published).map(([id])=>id),content:{blog:Object.fromEntries((s.brand.seo?.blog||[]).filter(x=>x.published).map(x=>[x.slug,{title:x.title,description:x.body.slice(0,320),seo:x.seo}])),category:Object.fromEntries([...new Set(s.products.filter(visibleProduct).flatMap(p=>categories(p.category)))].map(name=>[name,{title:name,seo:s.brand.seo?.contentSeo?.category?.[name]}])),collection:Object.fromEntries(cleanAdvancedStore(s.brand.homepage?.advancedStore).collections.filter(x=>x.enabled).map(x=>[x.title,{title:x.title,description:x.description,seo:s.brand.seo?.contentSeo?.collection?.[x.title]}])),page:Object.fromEntries(Object.entries(readDesign(s.brand.homepage?.layout||"{}").pages||{}).filter(([,p])=>p.published).map(([id,p])=>[id,{title:p.title,seo:p.seo}])),policy:Object.fromEntries((s.brand.homepage?.advancedStore?.footer?.enabled?s.brand.homepage.advancedStore.footer.links||[]:[]).filter(p=>p.kind==="policy"&&p.published).map(p=>[p.id,{title:p.title||p.label,seo:p.seo,description:p.body?.slice(0,320)}]))},policies:s.brand.homepage?.advancedStore?.footer?.enabled?(s.brand.homepage.advancedStore.footer.links||[]).filter(x=>x.kind==="policy"&&x.published).map(x=>x.id):[],products:s.products.filter(visibleProduct).map(p=>({id:p.id,name:p.name,description:p.description,seo:p.seo,salePrice:p.salePrice,stock:availableStock(s,p),sku:p.sku,imageUrl:p.imageUrl}))};
  if(action==="traffic"&&method==="POST"&&body.campaignClick!==undefined){
    const popup=s.brand.homepage?.marketingPopup;
    if(body.analyticsConsent!==true||!popup?.enabled||!popup.coupon||popup.coupon!==body.campaignClick)return {recorded:false};
    const today=dateKey(Date.now()),cutoff=dateKey(Date.now()-365*86400000);
    const days=s.campaignClicks??={};
    for(const day of Object.keys(days))if(day<cutoff)delete days[day];
    const counts=days[today]??={};
    if(Object.hasOwn(counts,popup.coupon)||Object.keys(counts).length<200){
      counts[popup.coupon]=(Object.hasOwn(counts,popup.coupon)?counts[popup.coupon]:0)+1;
      return {recorded:true};
    }
    return {recorded:false};
  }
  if (action === "traffic" && method === "POST") return s.brand.homepage?.advancedStore?.consent?.enabled&&body.analyticsConsent!==true?{recorded:false}:recordVisit(s, body.id);
  if (action === "newsletter" && method === "POST") {
    const rule = effectiveNewsletter(state, s, defaultOffer);
    const email = String(body.email || "").trim().toLowerCase();
    if(body.plain===true){
      const footer=cleanAdvancedStore(s.brand.homepage?.advancedStore).footer;
      if(!footer.enabled||!footer.newsletter||body.consent!==true||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)fail("Enter a valid email and consent.");
      s.subscribers??=[];if(!s.subscribers.some(x=>x.email===email))s.subscribers.push({email,joined:new Date().toISOString(),used:false,code:"",marketingConsent:true});
      return {subscribed:true};
    }
    if (!rule?.enabled || body.consent !== true || (verifiedClient || rule.googleOnly) && verifiedClient !== rule.googleClientId || body.credential || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
      fail(
        "Use a valid email with consent and the sign-in method selected by this store."
      );
    s.subscribers ??= [];
    const prior = s.subscribers.find((x) => x.email === email);
    if (prior && prior.code && (!verifiedClient || prior.used))
      fail("A welcome offer is unavailable for this address.");
    const code = freshId();
    if (prior){prior.code = code;prior.marketingConsent=true;}
    else
      s.subscribers.push({
        email,
        marketingConsent:true,
        used: false,
        joined: (/* @__PURE__ */ new Date()).toISOString(),
        code
      });
    return { code };
  }
  if (action === "products" && parts[4] === "rating") {
    const productId = Number(parts[3]);
    if (!s.products.some((p) => p.id === productId && visibleProduct(p)))
      fail("Product unavailable.", 404);
    const rows = s.ratings || [];
    if (method === "POST") {
      if (!Number.isInteger(body.stars) || body.stars < 1 || body.stars > 5 || !text(body.voter, 64))
        fail("Choose one to five stars.");
      const old = rows.find(
        (x) => x.id === productId && x.voter === body.voter
      );
      if (old) old.stars = body.stars;
      else rows.push({ id: productId, voter: body.voter, stars: body.stars });
      s.ratings = rows;
    }
    const votes = rows.filter((x) => x.id === productId);
    return {
      count: votes.length,
      average: votes.length ? Math.round(
        votes.reduce((n, x) => n + x.stars, 0) * 10 / votes.length
      ) / 10 : 0
    };
  }
  if (action === "coupon" && method === "POST") {
    if (!Array.isArray(body.items) || !body.items.length || body.items.length > 100 ||
        (body.automatic!==true&&(typeof body.code !== "string" || body.code.length > 64))) fail("Check your coupon and bag.");
    const country=body.country||"PK",rule=markets(s).find(r=>r.country===country&&r.enabled),priceAt=Date.now();if(!deliveryMarketAllowed(state,s,country,{existing:true})||markets(s).length&&!rule)fail("Delivery country unavailable.",409);
    let subtotal = 0;
    const lines=[];
    const seen = new Set();
    for (const item of body.items) {
      const p = s.products.find(p=>p.id === item?.productId);
      if (!p || !visibleProduct(p)||!marketProductAllowed(rule,p.id)) fail("Product unavailable in this market. Review your bag.", 409);
      const v = variantFor(p, item.variantId);
      const key = p.id + ":" + (item.variantId || "");
      if (seen.has(key) || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > availableMarketStock(s,rule,p,v))
        fail("Stock changed. Review your bag.", 409);
      seen.add(key);
      const unitCents=Math.round(marketPrice(rule,p,priceAt)*100);subtotal += unitCents*item.quantity;
      lines.push({productId:p.id,category:p.category,quantity:item.quantity,unitCents});
    }
    if(body.automatic===true){const best=automaticCoupon(s,subtotal,body.customerUid,lines);return best?{code:best.code,discount:best.discount/100,subtotal:subtotal/100}:null;}
    const discount = couponDiscount(s.config.coupons, body.code, subtotal,Date.now(),s.orders,body.customerUid,lines);
    if (discount === null) fail("Coupon is invalid, expired or minimum order not met.");
    return { code: normalizeCoupon(body.code), discount: discount/100, subtotal: subtotal/100 };
  }
  if (action === "orders" && method === "POST") return checkout(s, state, body);
  const revision = JSON.stringify(deliveryMarketOptions(state,s))+"."+Math.floor(Date.now()/60000)+"."+String(s.version ?? 0) + "." + s.products.map((p) => p.id + ":" + p.version + ":" + Number(visibleProduct(p))).join(",");
  if (action === "revision" && method === "GET") return revision;
  if (action || method !== "GET") fail("Page unavailable.", 404);
  // Expose only ordinal placement when the published storefront requests it.
  const ranks=new Map();
  if(s.brand.homepage?.layout?.includes?.('"bestSellers"')&&readDesign(s.brand.homepage.layout).canvas?.pages?.home?.blocks?.some(b=>b.shelf?.source==="bestSellers")){
    const visible=new Set(s.products.filter(visibleProduct).map(p=>p.id)),units=new Map();
    for(const order of s.orders){
      if(order.status!=="Delivered"||order.sandbox||order.sandboxPayment||order.gatewayPayment?.environment==="sandbox"||order.refunds?.length)continue;
      for(const line of order.items||[]){
        const id=line.productId??line.id;
        if(visible.has(id)&&Number.isSafeInteger(line.quantity)&&line.quantity>0)units.set(id,(units.get(id)||0)+line.quantity);
      }
    }
    [...units].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).forEach(([id],i)=>ranks.set(id,i+1));
  }
  return {
    revision,
    brand: { ...s.brand, seo:{...s.brand.seo,blog:(s.brand.seo?.blog||[]).filter(x=>x.published)}, slug, customerGoogleClientId:cleanCustomerAuth(s.brand.homepage?.customerAuth).googleEnabled?(folderGoogleClient()||state.googleClientId||""):"" },
    newsletter: effectiveNewsletter(state, s, defaultOffer),
    discountPolicy:discountPolicy(s.config.discountPolicy),rewards: s.growth?.config?.enabled?redemptionPolicy(s.growth.config):null,affiliateEnabled:s.growth?.config?.affiliateEnabled===true,metaCheckout:metaCheckoutSettings(s),
    automaticCouponsAvailable:(s.config.coupons||[]).some(c=>c.enabled&&c.automatic),
    couponsAvailable: (s.config.coupons || []).some(c=>c.enabled),
    shipping: s.config.shipping,
    mobileApp:publicMobile(s),wholesaleAvailable:s.wholesaleSettings?.enabled===true&&businessCountry(s)==="PK",support:supportPublic(s),marketRules:markets(s).map(r=>({...r,enabled:r.enabled&&deliveryMarketAllowed(state,s,r.country,{existing:true}),commerce:{...marketCommerce(r),warehouseIds:[]}})),allowedDeliveryCountries:deliveryMarketOptions(state,s),businessCountry:businessCountry(s),
    payments: s.config.payments.filter((x) => x.enabled),
    products: s.products.filter(visibleProduct).map(({ costPrice, inventoryHistory, lowStockThreshold, warehouseStock,bestSellerRank:ignoredRank, ...publicProduct }) => ({...publicProduct,...(ranks.has(publicProduct.id)?{bestSellerRank:ranks.get(publicProduct.id)}:{}),tags:publicProduct.tags || [],variants:(publicProduct.variants||[]).map(({warehouseStock,...v})=>({...v,stock:availableStock(s,publicProduct,v)})),stock:availableStock(s,publicProduct),marketStock:Object.fromEntries(markets(s).filter(r=>r.enabled&&deliveryMarketAllowed(state,s,r.country,{existing:true})).map(r=>{const p=s.products.find(x=>x.id===publicProduct.id);return [r.country,{stock:availableMarketStock(s,r,p),variants:Object.fromEntries((p.variants||[]).map(v=>[v.id,availableMarketStock(s,r,p,v)]))}];}))}))
  };
}
var publicRequest = (transaction2) => async (path, method = "GET", body = {}) => {
  const parts = path.split("/").filter(Boolean);
  let verified = null;
  if (parts[2] === "newsletter" && method === "POST" && body.credential) {
    verified = await transaction2(
      false,
      (state) => effectiveNewsletter(state, findStoreBySlug(state, parts[1]), defaultOffer).googleClientId
    );
    const email = await googleEmail(body.credential, verified);
    body = { ...body, email, credential: null };
  }
  return transaction2(
    method !== "GET" && parts[2] !== "coupon",
    (s) => publicRoute(s, parts, method, body, verified)
  );
};

// src/businessTemplates.json
var businessTemplates_default = [
  {
    id: "pantry",
    name: "Pantry Market",
    industry: "Grocery",
    free: true,
    theme: "meadow",
    layout: {
      order: [
        "collections",
        "hero",
        "featured",
        "catalog",
        "story"
      ],
      heroStyle: "right",
      heroAlign: "left",
      logoAlign: "left",
      featuredLayout: "grid",
      productLayout: "grid",
      filterPosition: "left",
      filterStyle: "chips",
      storyLayout: "vertical"
    },
    menu: {
      style: "pills",
      placement: "top",
      alignment: "left"
    }
  },
  {
    id: "thread",
    name: "Everyday Threads",
    industry: "Clothing",
    free: true,
    theme: "denim",
    layout: {
      order: [
        "hero",
        "collections",
        "featured",
        "catalog",
        "story"
      ],
      heroStyle: "cover",
      heroAlign: "center",
      logoAlign: "center",
      featuredLayout: "grid",
      productLayout: "grid",
      filterPosition: "top",
      filterStyle: "chips",
      storyLayout: "vertical"
    },
    menu: {
      style: "editorial",
      placement: "top",
      alignment: "center"
    }
  },
  {
    id: "mobile",
    name: "Mobile Counter",
    industry: "Phones & accessories",
    free: true,
    theme: "cobalt",
    layout: {
      order: [
        "catalog",
        "hero",
        "collections",
        "featured",
        "story"
      ],
      heroStyle: "left",
      heroAlign: "left",
      logoAlign: "left",
      featuredLayout: "grid",
      productLayout: "vertical",
      filterPosition: "left",
      filterStyle: "select",
      storyLayout: "vertical"
    },
    menu: {
      style: "tiles",
      placement: "left",
      alignment: "left"
    }
  },
  {
    id: "craft",
    name: "Maker Studio",
    industry: "Handmade goods",
    free: true,
    theme: "terracotta",
    layout: {
      order: [
        "story",
        "hero",
        "collections",
        "featured",
        "catalog"
      ],
      heroStyle: "right",
      heroAlign: "center",
      logoAlign: "center",
      featuredLayout: "horizontal",
      productLayout: "grid",
      filterPosition: "top",
      filterStyle: "chips",
      storyLayout: "horizontal"
    },
    menu: {
      style: "outline",
      placement: "top",
      alignment: "center"
    }
  },
  {
    id: "corner",
    name: "Corner Shop",
    industry: "General retail",
    free: true,
    theme: "minimal",
    layout: {
      order: [
        "hero",
        "collections",
        "featured",
        "catalog",
        "story"
      ],
      heroStyle: "left",
      heroAlign: "left",
      logoAlign: "left",
      featuredLayout: "grid",
      productLayout: "grid",
      filterPosition: "top",
      filterStyle: "chips",
      storyLayout: "vertical"
    },
    menu: {
      style: "bar",
      placement: "top",
      alignment: "left"
    }
  },
  {
    id: "couture",
    name: "Atelier Runway",
    industry: "Designer fashion",
    free: false,
    theme: "royal",
    layout: {
      order: [
        "hero",
        "collections",
        "featured",
        "catalog",
        "story"
      ],
      heroStyle: "cover",
      heroAlign: "center",
      logoAlign: "center",
      featuredLayout: "grid",
      productLayout: "horizontal",
      filterPosition: "top",
      filterStyle: "chips",
      storyLayout: "vertical"
    },
    menu: {
      style: "editorial",
      placement: "top",
      alignment: "center"
    }
  },
  {
    id: "jewel",
    name: "Velvet Vault",
    industry: "Jewellery",
    free: false,
    theme: "copper",
    layout: {
      order: [
        "featured",
        "hero",
        "collections",
        "catalog",
        "story"
      ],
      heroStyle: "right",
      heroAlign: "center",
      logoAlign: "center",
      featuredLayout: "horizontal",
      productLayout: "grid",
      filterPosition: "top",
      filterStyle: "chips",
      storyLayout: "vertical"
    },
    menu: {
      style: "glass",
      placement: "top",
      alignment: "center"
    }
  },
  {
    id: "beauty",
    name: "Petal Beauty",
    industry: "Beauty & skincare",
    free: false,
    theme: "rose",
    layout: {
      order: [
        "hero",
        "collections",
        "featured",
        "catalog",
        "story"
      ],
      heroStyle: "left",
      heroAlign: "center",
      logoAlign: "center",
      featuredLayout: "grid",
      productLayout: "grid",
      filterPosition: "right",
      filterStyle: "chips",
      storyLayout: "vertical"
    },
    menu: {
      style: "pills",
      placement: "top",
      alignment: "center"
    }
  },
  {
    id: "tech",
    name: "Circuit Supply",
    industry: "Electronics",
    free: false,
    theme: "neon",
    layout: {
      order: [
        "collections",
        "hero",
        "featured",
        "catalog",
        "story"
      ],
      heroStyle: "left",
      heroAlign: "left",
      logoAlign: "left",
      featuredLayout: "grid",
      productLayout: "vertical",
      filterPosition: "left",
      filterStyle: "select",
      storyLayout: "vertical"
    },
    menu: {
      style: "contrast",
      placement: "left",
      alignment: "left"
    }
  },
  {
    id: "living",
    name: "Form & Living",
    industry: "Furniture",
    free: false,
    theme: "pearl",
    layout: {
      order: [
        "featured",
        "hero",
        "collections",
        "catalog",
        "story"
      ],
      heroStyle: "cover",
      heroAlign: "right",
      logoAlign: "right",
      featuredLayout: "horizontal",
      productLayout: "grid",
      filterPosition: "right",
      filterStyle: "chips",
      storyLayout: "vertical"
    },
    menu: {
      style: "editorial",
      placement: "top",
      alignment: "right"
    }
  },
  {
    id: "bakery",
    name: "Morning Bakehouse",
    industry: "Bakery",
    free: false,
    theme: "amber",
    layout: {
      order: [
        "featured",
        "hero",
        "collections",
        "catalog",
        "story"
      ],
      heroStyle: "right",
      heroAlign: "left",
      logoAlign: "left",
      featuredLayout: "horizontal",
      productLayout: "horizontal",
      filterPosition: "top",
      filterStyle: "chips",
      storyLayout: "vertical"
    },
    menu: {
      style: "pills",
      placement: "top",
      alignment: "left"
    }
  },
  {
    id: "fitness",
    name: "Motion Athletics",
    industry: "Sportswear",
    free: false,
    theme: "midnight",
    layout: {
      order: [
        "hero",
        "collections",
        "featured",
        "catalog",
        "story"
      ],
      heroStyle: "right",
      heroAlign: "left",
      logoAlign: "left",
      featuredLayout: "grid",
      productLayout: "grid",
      filterPosition: "left",
      filterStyle: "chips",
      storyLayout: "vertical"
    },
    menu: {
      style: "contrast",
      placement: "top",
      alignment: "left"
    }
  },
  {
    id: "books",
    name: "Reading Room",
    industry: "Books & stationery",
    free: false,
    theme: "editorial",
    layout: {
      order: [
        "catalog",
        "hero",
        "collections",
        "featured",
        "story"
      ],
      heroStyle: "right",
      heroAlign: "left",
      logoAlign: "left",
      featuredLayout: "grid",
      productLayout: "vertical",
      filterPosition: "left",
      filterStyle: "select",
      storyLayout: "vertical"
    },
    menu: {
      style: "outline",
      placement: "left",
      alignment: "left"
    }
  },
  {
    id: "garden",
    name: "Greenhouse",
    industry: "Plants & gardening",
    free: false,
    theme: "sage",
    layout: {
      order: [
        "collections",
        "hero",
        "featured",
        "catalog",
        "story"
      ],
      heroStyle: "cover",
      heroAlign: "center",
      logoAlign: "center",
      featuredLayout: "grid",
      productLayout: "grid",
      filterPosition: "right",
      filterStyle: "chips",
      storyLayout: "vertical"
    },
    menu: {
      style: "tiles",
      placement: "top",
      alignment: "center"
    }
  },
  {
    id: "kids",
    name: "Little Day",
    industry: "Baby & kids",
    free: false,
    theme: "coral",
    layout: {
      order: [
        "collections",
        "hero",
        "featured",
        "catalog",
        "story"
      ],
      heroStyle: "left",
      heroAlign: "center",
      logoAlign: "center",
      featuredLayout: "grid",
      productLayout: "grid",
      filterPosition: "top",
      filterStyle: "chips",
      storyLayout: "vertical"
    },
    menu: {
      style: "pills",
      placement: "top",
      alignment: "center"
    }
  },
  {
    id: "pets",
    name: "Paw Pantry",
    industry: "Pet supplies",
    free: false,
    theme: "marigold",
    layout: {
      order: [
        "catalog",
        "hero",
        "collections",
        "featured",
        "story"
      ],
      heroStyle: "left",
      heroAlign: "left",
      logoAlign: "left",
      featuredLayout: "grid",
      productLayout: "grid",
      filterPosition: "left",
      filterStyle: "chips",
      storyLayout: "vertical"
    },
    menu: {
      style: "tiles",
      placement: "left",
      alignment: "left"
    }
  },
  {
    id: "coffee",
    name: "Roaster House",
    industry: "Coffee & tea",
    free: false,
    theme: "terracotta",
    layout: {
      order: [
        "story",
        "hero",
        "collections",
        "featured",
        "catalog"
      ],
      heroStyle: "left",
      heroAlign: "left",
      logoAlign: "left",
      featuredLayout: "horizontal",
      productLayout: "vertical",
      filterPosition: "top",
      filterStyle: "select",
      storyLayout: "horizontal"
    },
    menu: {
      style: "editorial",
      placement: "top",
      alignment: "left"
    }
  },
  {
    id: "outdoor",
    name: "Trail Supply",
    industry: "Camping & outdoors",
    free: false,
    theme: "emerald",
    layout: {
      order: [
        "hero",
        "collections",
        "featured",
        "catalog",
        "story"
      ],
      heroStyle: "cover",
      heroAlign: "right",
      logoAlign: "right",
      featuredLayout: "grid",
      productLayout: "horizontal",
      filterPosition: "left",
      filterStyle: "chips",
      storyLayout: "vertical"
    },
    menu: {
      style: "outline",
      placement: "top",
      alignment: "right"
    }
  },
  {
    id: "art",
    name: "Gallery Edition",
    industry: "Art & prints",
    free: false,
    theme: "lavender",
    layout: {
      order: [
        "featured",
        "hero",
        "collections",
        "catalog",
        "story"
      ],
      heroStyle: "left",
      heroAlign: "center",
      logoAlign: "center",
      featuredLayout: "horizontal",
      productLayout: "horizontal",
      filterPosition: "top",
      filterStyle: "chips",
      storyLayout: "vertical"
    },
    menu: {
      style: "glass",
      placement: "top",
      alignment: "center"
    }
  },
  {
    id: "auto",
    name: "Workshop Parts",
    industry: "Automotive",
    free: false,
    theme: "ocean",
    layout: {
      order: [
        "catalog",
        "hero",
        "collections",
        "featured",
        "story"
      ],
      heroStyle: "right",
      heroAlign: "left",
      logoAlign: "left",
      featuredLayout: "grid",
      productLayout: "vertical",
      filterPosition: "right",
      filterStyle: "select",
      storyLayout: "vertical"
    },
    menu: {
      style: "compact",
      placement: "left",
      alignment: "left"
    }
  }
];

// src/storeDesign.js
var sectionNames = {
  hero: "Hero banner",
  collections: "Category showcase",
  featured: "Featured products",
  catalog: "Product catalog",
  story: "Store story"
};
var align = { left: "Left", center: "Center", right: "Right" };
var shelves = {
  grid: "Grid",
  vertical: "Vertical list",
  horizontal: "Horizontal scroll"
};
var designGroups = {
  header: [
    "Header & logo",
    {
      logoAlign: ["Logo position", { original: "Theme default", ...align }],
      logoShape: [
        "Logo shape",
        {
          rounded: "Rounded",
          circle: "Circle",
          square: "Square",
          natural: "Original proportions"
        }
      ],
      logoSize: [
        "Logo size",
        { normal: "Medium", small: "Small", large: "Large" }
      ],
      logoText: [
        "Store name beside logo",
        { beside: "Beside logo", below: "Below logo", hidden: "Logo only" }
      ]
    }
  ],
  hero: [
    "Hero banner",
    {
      heroStyle: [
        "Banner layout",
        { cover: "Full cover", left: "Photo on left", right: "Photo on right" }
      ],
      bannerFit: ["Banner image fit", { contain: "Show full image", cover: "Fill banner (crop edges)" }],
      heroAlign: [
        "Banner text alignment",
        { original: "Theme default", ...align }
      ]
    }
  ],
  collections: [
    "Category showcase",
    { categoriesLayout: ["Category layout", shelves] }
  ],
  featured: [
    "Featured products",
    { featuredLayout: ["Featured product layout", shelves] }
  ],
  catalog: [
    "Catalog & filters",
    {
      productLayout: ["Product layout", shelves],
      catalogLazyLoading: ["Lazy loading", {off:"Disabled — show all products",on:"Enabled — load on scroll"}],
      catalogInitialCount: ["Initial products / next batch", {n12:"12",n5:"5",n8:"8",n16:"16",n20:"20",n24:"24",n30:"30",n40:"40",n50:"50"}],
      searchPosition: ["Product search position", { banner:"Hero banner", header:"Header", catalog:"Catalog heading", hidden:"Hidden" }],
      searchAlign: ["Search alignment", align],
      priceFilter: ["Price filter", { on:"Show", off:"Hide" }],
      stockFilter: ["Stock filter", { on:"Show", off:"Hide" }],
      sortFilter: ["Sort options", { on:"Show", off:"Hide" }],
      categoryFilter: ["Category filter", { on:"Show", off:"Hide" }],
      filterPosition: ["Filter position", { top:"Above products — left", topRight:"Above products — right", left:"Left sidebar", right:"Right sidebar", hidden:"Hidden" }],
      filterStyle: [
        "Category filter style",
        { chips: "Buttons", select: "Dropdown" }
      ]
    }
  ],
  card: [
    "Product card — content & layout",
    {
      cardTemplate:["Card template",{classic:"Classic",horizontal:"Horizontal",compact:"Compact",editorial:"Editorial",luxury:"Luxury",quick:"Quick shop"}],
      cardSpacing:["Content spacing",{normal:"Comfortable",compact:"Compact",wide:"Spacious"}],
      cardSurface:["Card style",{glass:"Theme glass",solid:"Solid",outline:"Outline",plain:"Minimal"}],
      cardPhotoFit:["Photo fit",{contain:"Fit image",cover:"Fill image"}],
      cardPhotoRatio:["Photo ratio",{"4/3":"Landscape","1/1":"Square","3/4":"Portrait"}],
      cardVariantMode:["Variant selection",{select:"Dropdown",checkbox:"Checkbox style (select one)",buttons:"Buttons",detail:"Product details page"}],
      cardActionStyle:["Add button style",{glass:"Theme glass",solid:"Solid",outline:"Outline",minimal:"Minimal"}],
      cardActionLabel:["Add button label",{plus:"Plus icon",text:"Add to bag"}],
      cardActionWidth:["Purchase layout",{row:"Price and button side by side",stack:"Separate rows"}],
      ...Object.fromEntries(["Meta","Name","Unit","Description","Promo","Variant","Buy","Share"].flatMap((k,i)=>[
        ["card"+k+"Align",[k+" alignment",k==="Share"?{original:"Sharing settings",...align}:{left:"Left",center:"Center",right:"Right"}]],
        ["card"+k+"Size",[k+" text size",{normal:"Medium",small:"Small",large:"Large"}]],
        ["card"+k+"Position",[k+" placement",Object.fromEntries([i+1,...Array.from({length:8},(_,j)=>j+1).filter(j=>j!==i+1)].map(j=>["slot"+j,"Position "+j]))]],
        ...(["Meta","Unit","Description","Promo"].includes(k)?[["card"+k+"Visible",[k+" visibility",{on:"Show",off:"Hide"}]]]:[])
      ])),
    },
  ],
  sharing: [
    "Product card & sharing",
    {
      shareStyle:["Icon style",{glass:"Frosted glass",solid:"Solid",outline:"Outline",minimal:"Minimal"}],
      shareShape:["Icon shape",{round:"Round",rounded:"Rounded square",square:"Square"}],
      shareColor:["Icon color",{theme:"Theme color",brand:"Brand colors",mono:"Monochrome"}],
      shareSize:["Icon size",{medium:"Medium",small:"Small",large:"Large"}],
      sharePosition:["Share position",{left:"Bottom left",right:"Bottom right",center:"Bottom center",hidden:"Hidden"}],
      shareCopy:["Copy link",{on:"Show",off:"Hide"}],
    },
  ],
  story: [
    "Store story",
    {
      storyLayout: [
        "Story layout",
        { vertical: "Stacked", horizontal: "Side by side" }
      ],
      storyAlign: [
        "Story text alignment",
        { original: "Theme default", ...align }
      ]
    }
  ],
  footer: [
    "Footer",
    {
      nameAlign: [
        "Footer name alignment",
        { original: "Theme default", ...align }
      ],
      messageAlign: [
        "Footer message alignment",
        { original: "Theme default", ...align }
      ],
      categoryAlign: [
        "Footer category alignment",
        { center: "Center", left: "Left", right: "Right" }
      ],
      socialAlign: [
        "Social icon alignment",
        { center: "Center", left: "Left", right: "Right" }
      ]
    }
  ]
};
// Whitelisted, declarative design data. No merchant-supplied CSS or HTML.
const studioTargets={
 website:["Entire website",".bzUniversalStore"],
 home:["Home page",".bzUniversalStore[data-page=home]"],
 product:["Product details page",".bzUniversalStore[data-page=product]"],
 receipt:["Order confirmation",".bzUniversalStore[data-page=receipt]"],
 header:["Header","[data-section=header]"],
 hero:["Hero banner","[data-section=hero]"],
 collections:["Category showcase","[data-section=collections]"],
 featured:["Featured products","[data-section=featured]"],
 catalog:["Product listing","[data-section=catalog]"],
 story:["Store story","[data-section=story]"],
 newsletter:["Newsletter",".welcomeOffer"],
 footer:["Footer","[data-section=footer]"],
 filters:["Catalog filters",".bzCatalogFilters"],
 card:["Product card",".bzIndependentCard"],
 gallery:["Product photo gallery",".detailGrid > section:first-child"],
 details:["Product information",".detailGrid > section.panel"],
 suggestions:["Suggested products",".suggestions"],
 bag:["Shopping bag",".drawer[data-mode=bag]"],
 checkout:["Checkout",".drawer[data-mode=checkout]"],
  ...Object.fromEntries(["customer","shipping","discounts","payment","review"].map(k=>["journey-"+k,["Checkout "+k,"[data-journey="+k+"]"]])),
  "customer-portal":["Customer account","[data-section=customer-portal]"],
  "customer-order":["Customer order detail","[data-section=customer-order]"],
  "receipt-content":["Confirmation content",".bzJourneyReceipt"],
  "receipt-number":["Order number",".bzJourneyReceipt .orderNumber"],
  "receipt-message":["Confirmation message",".bzJourneyReceipt > p:not(.orderNumber)"],
 "header-logo":["Header logo","[data-section=header] .logo"],
 "header-name":["Header store name","[data-section=header] .brand > span"],
 "header-menu":["Header navigation","[data-section=header] .nav"],
 "header-search":["Header search","[data-section=header] .bzCatalogSearch"],
 "header-language":["Language selector","[data-section=header] .storeLang"],
 "header-bag":["Bag button","[data-section=header] .storeBagButton"],
 "hero-kicker":["Hero kicker",".heroText > .eyebrow"],
 "hero-heading":["Hero title",".heroText > h1"],
 "hero-description":["Hero description",".heroText > p"],
 "hero-button":["Hero action",".heroText > .cta"],
 "hero-search":["Hero search",".heroText > .bzCatalogSearch"],
 "catalog-heading":["Catalog heading","#catalog > .head"],
 "catalog-search":["Catalog search","#catalog > .head .bzCatalogSearch"],
 "catalog-results":["Catalog results",".bzCatalogResults"],
 "card-photo":["Product card image",".bzIndependentCard > .photo"],
 ...Object.fromEntries(["meta","name","unit","description","promo","variant","buy","share"].map(k=>["card-"+k,["Card "+k,".bzIndependentCard .bzCardElement[data-element="+k+"]"]])),
 "card-price":["Card price",".bzIndependentCard .cardBuy > strong"],
 "card-button":["Card purchase button",".bzIndependentCard .bzCardAction"],
 "footer-name":["Footer store name",".foot .footName"],
 "footer-message":["Footer message",".foot > p"],
 "footer-links":["Footer links",".foot nav[aria-label=Categories]"],
 "footer-social":["Footer social links",".foot nav[aria-label='Social media']"],
 "product-title":["Product title",".detailGrid .panel > h1"],
 "product-price":["Product price",".detailGrid .panel > h2"],
 "product-button":["Product add to bag",".detailGrid .panel > button.cta"],
 "product-variant":["Product variant",".detailGrid .panel > label"],
 "checkout-form":["Checkout fields",".drawer[data-mode=checkout] > form"],
 "checkout-submit":["Place order button",".drawer[data-mode=checkout] form > button.cta"]
};
const studioContainers=new Set(["website","home","product","receipt","header","hero","collections","featured","catalog","story","newsletter","footer","filters","card","gallery","details","suggestions","bag","checkout"]);
const studioFields=[
 ["canvasLayout","Custom content layout","choice",["flow","grid","free"]],["canvasHeight","Free canvas height (px)","number",120,1600],["canvasX","Horizontal position (%)","number",0,100],["canvasY","Vertical position (%)","number",0,100],["canvasW","Element width (%)","number",5,100],["canvasH","Element height (%)","number",5,100],["canvasLayer","Element layer","number",0,30],["gridColumn","Grid start column (1–12)","number",1,12],["gridSpan","Grid width (columns)","number",1,12],["gridRow","Grid start row","number",1,60],["gridRows","Grid height (rows)","number",1,12],
 ["minHeight","Minimum height (px)","number",0,900],["paddingX","Horizontal padding (px)","number",0,100],["paddingY","Vertical padding (px)","number",0,100],["lineHeight","Line height (%)","number",100,250],["letterSpacing","Letter spacing (px)","number",0,8],
 ["flexDirection","Content direction","choice",["row","column"]],["justify","Content distribution","choice",["start","center","end","space-between"]],["itemsAlign","Cross-axis alignment","choice",["start","center","end","stretch"]],["wrap","Wrap content","choice",["wrap","nowrap"]],
 ["colorToken","Background color token","choice",["primary","surface","accent"]],["textToken","Text color token","choice",["primary","text","accent"]],["radiusToken","Use global radius","choice",["on"]],["spacingToken","Use global padding","choice",["on"]],
 ["background","Background type","choice",["theme","solid","gradient","image"]],
 ["color","Background color","color"],["color2","Gradient second color","color"],
 ["image","Background image HTTPS URL","url"],
 ["fit","Background image fit","choice",["cover","contain","auto"]],
 ["position","Background position","choice",["center","top","bottom","left","right"]],
 ["repeat","Background repeat","choice",["no-repeat","repeat"]],
 ["overlay","Dark overlay %","number",0,90],
 ["banner","Separate banner image HTTPS URL","url"],["bannerFit","Banner fit","choice",["contain","cover"]],
 ["bannerHeight","Banner height (px; empty = natural)","number",80,700],
 ["bannerPosition","Banner placement","choice",["above","below"]],
 ["width","Width %","number",20,100],["maxWidth","Maximum width (px)","number",240,1920],
 ["padding","Inner spacing (px)","number",0,100],["margin","Vertical spacing (px)","number",0,100],
 ["gap","Content gap (px)","number",0,60],["radius","Corner radius (px)","number",0,60],
 ["borderWidth","Border width (px)","number",0,8],["borderColor","Border color","color"],
 ["shadow","Shadow","choice",["none","soft","strong"]],
 ["textColor","Text color","color"],["font","Font family","choice",["system","serif","sans-serif","monospace"]],
 ["fontSize","Font size (px)","number",10,72],["weight","Font weight","choice",["400","500","600","700","800"]],
 ["align","Text alignment","choice",["left","center","right"]],
 ["placement","Horizontal placement","choice",["left","center","right"]],
 ["order","Content order","number",0,30],
 ["visibility","Visibility","choice",["show","hide"]]
];
const studioBannerTargets=new Set(["header","hero","collections","featured","catalog","story","newsletter","footer","product","receipt","bag","checkout"]);
const studioCanOrder=k=>/^(hero-|footer-)/.test(k)||/^card-(meta|name|unit|description|promo|variant|buy|share)$/.test(k)||["header-logo","header-name","header-menu","header-search","header-language","header-bag","card-price","card-button"].includes(k);
const studioCanHide=k=>!["website","home","product","receipt","header","catalog","card","card-photo","card-name","card-buy","card-price","card-button","card-variant","header-bag","details","product-title","product-price","product-button","product-variant","bag","checkout","checkout-form","checkout-submit"].includes(k);
function studioTargetFields(k){
 const container=studioContainers.has(k)||k.startsWith("journey-")||["customer-portal","customer-order","receipt-content"].includes(k)||/^(block-|page-)/.test(k);
 return studioFields.filter(([key])=>{
  
  if(["canvasLayout","canvasHeight"].includes(key))return k.startsWith("block-");
  if(["canvasX","canvasY","canvasW","canvasH","canvasLayer"].includes(key))return k.startsWith("element-");
  if(["gridColumn","gridSpan","gridRow","gridRows"].includes(key))return k.startsWith("element-");
  if(key==="background")return true;
  if(key.startsWith("banner"))return studioBannerTargets.has(k)||k.startsWith("journey-")||/^(block-|page-)/.test(k);
  if(key==="order")return studioCanOrder(k)||k.startsWith("element-");
  if(key==="visibility")return studioCanHide(k)&&!k.startsWith("journey-")&&!["customer-portal","customer-order","receipt-content","receipt-number"].includes(k)&&!k.startsWith("page-");
  if(["flexDirection","justify","itemsAlign","wrap"].includes(key))return k.startsWith("block-")||["header-menu","footer-links","footer-social","card-buy"].includes(k);
  if(key==="gap")return container;
  return true;
 });
}

function cleanPages(raw){
 const out={};
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return out;
 for(const [id,v] of Object.entries(raw).slice(0,25)){
  if(!/^page-[a-z0-9-]{1,64}$/.test(id)||!v||typeof v!=="object")continue;
  out[id]={title:typeof v.title==="string"?v.title.slice(0,100):"New page",published:v.published===true,nav:v.nav!==false,seo:{title:typeof v.seo?.title==="string"?v.seo.title.slice(0,120):"",description:typeof v.seo?.description==="string"?v.seo.description.slice(0,320):"",noindex:v.seo?.noindex===true}};
 }
 return out;
}
function cleanSectionContent(raw){
 if(!Array.isArray(raw))return [];
 const ids=new Set();
 return raw.slice(0,30).flatMap(v=>{
  if(!v||!/^element-[a-z0-9-]{1,80}$/.test(v.id)||ids.has(v.id)||!["text","image","video","button","products"].includes(v.kind))return [];
  ids.add(v.id);
  const out={id:v.id,kind:v.kind};
  if(v.kind==="text")out.text=sanitizeDesignRich(v.text);
  if(v.kind==="image"||v.kind==="video"){out.url=cleanStudioUrl(v.url);out.alt=typeof v.alt==="string"?v.alt.slice(0,150):"";}
  if(v.kind==="button"){out.label=typeof v.label==="string"?v.label.slice(0,80):"";out.url=cleanStudioUrl(v.url);}
  if(v.kind==="products")out.ids=(typeof v.ids==="string"?v.ids:"").split(",").map(x=>x.trim()).filter(x=>/^\d{1,12}$/.test(x)).slice(0,30).join(",");
  return [out];
 });
}
function cleanPageSection(v,pages){return typeof v==="string"&&Object.hasOwn(pages,v)?v:"home";}

function validStudioTarget(k,blocks={},pages={}){return Object.hasOwn(studioTargets,k)||(/^block-[a-z0-9-]{1,80}$/.test(k)&&Object.hasOwn(blocks,k))||(/^page-[a-z0-9-]{1,64}$/.test(k)&&Object.hasOwn(pages,k))||(/^element-[a-z0-9-]{1,80}$/.test(k)&&Object.values(blocks).some(b=>Array.isArray(b?.content)&&b.content.some(v=>v?.id===k)));}
function cleanStudioUrl(v){
 if(isTemplatePattern(v))return v;
 if(typeof v!=="string"||v.length>2048||/[\s"'\\{}<>]/.test(v))return "";
 try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password?u.href:"";}catch{return "";}
}
function cleanStudio(raw,blocks={},pages={}){
 const out={};
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return out;
 for(const [k,entry] of Object.entries(raw)){
  if(!validStudioTarget(k,blocks,pages)||!entry||typeof entry!=="object")continue;
  const result={};
  for(const device of ["base","tablet","mobile"]){
   const row=entry[device];if(!row||typeof row!=="object")continue;
   const next={};
   for(const [key,,type,low,high] of studioTargetFields(k)){
    const v=row[key];if(v===""||v===undefined||v===null)continue;
    if(type==="choice"&&low.includes(String(v))&&v!=="video")next[key]=String(v);
    if(type==="color"&&typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v))next[key]=v;
    if(type==="url"){const u=cleanStudioUrl(v);if(u)next[key]=u;}
    if(type==="number"&&/^\d+$/.test(String(v))&&Number(v)>=low&&Number(v)<=high)next[key]=Number(v);
   }
   // Banners are normal-flow images; only base banner content is editable.
   if(device!=="base")for(const k of ["banner","bannerPosition"])delete next[k];
   if(Object.keys(next).length)result[device]=next;
  }
  if(Object.keys(result).length)out[k]=result;
 }
 return out;
}

function cleanDesignTokens(raw){const out={};for(const k of ["primary","surface","accent","text"]){const v=raw?.[k];if(typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v))out[k]=v;}for(const [k,max] of [["radius",60],["spacing",100]]){const v=raw?.[k];if(v!==""&&v!=null&&/^\d+$/.test(String(v))&&Number(v)<=max)out[k]=Number(v);}return out;}
function cleanStylePresets(raw){if(!Array.isArray(raw))return [];const seen=new Set();return raw.slice(0,20).flatMap(p=>{if(!p||typeof p.id!=="string"||!/^preset-[a-z0-9-]{1,80}$/.test(p.id)||seen.has(p.id)||typeof p.name!=="string"||!p.name.trim())return [];const row={};for(const [k,,type,low,high] of studioFields){const v=p.style?.[k];if(["banner","bannerPosition","image","order","visibility"].includes(k)||v==null||v==="")continue;if(type==="color"&&typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v))row[k]=v;if(type==="choice"&&low.includes(String(v)))row[k]=String(v);if(type==="number"&&/^\d+$/.test(String(v))&&Number(v)>=low&&Number(v)<=high)row[k]=Number(v);}if(!Object.keys(row).length)return [];seen.add(p.id);return [{id:p.id,name:p.name.trim().slice(0,60),style:row}];});}

// Compact a normalized Studio snapshot only if its sparse representation
// decodes to the exact same layout. Keep all visible versions on the API.
let designDefaults;
function sparseDesign(input,raw){
  function trim(value){
    if(!value||typeof value!=="object")return value;
    if(Array.isArray(value))return value.map(trim);
    return Object.fromEntries(Object.entries(value).filter(([k,x])=>x!==""&&x!=null&&x!==false&&(!Array.isArray(x)||x.length)).map(([k,x])=>[k,trim(x)]));
  }
  // These immutable strings describe only the built-in empty layout.
  designDefaults??=new Map(Object.entries(readDesign("{}")).map(([k,v])=>[k,JSON.stringify(v)]));
  const simple=Object.fromEntries(Object.entries(input).filter(([k,v])=>JSON.stringify(v)!==designDefaults.get(k)));
  for(const test of [trim(simple),simple]){
    const candidate=JSON.stringify(test);
    if(candidate.length+100<raw.length&&JSON.stringify(readDesign(candidate))===raw)return {layout:test,normalized:1,expandedLength:raw.length};
  }
  return {layout:input};
}
function viewDesignRecovery(recovery){
  if(!recovery.versions?.some(v=>v.normalized===1))return recovery;
  return {...recovery,versions:recovery.versions.map(v=>{
    if(v.normalized!==1)return v;
    const layout=decodeStudioV1(JSON.stringify(v.layout));
    if(JSON.stringify(layout).length!==v.expandedLength)fail("Saved Studio version failed validation.",503);
    return {at:v.at,layout};
  })};
}
// Existing normalized:1 snapshots depend on this decoder and its defaults.
// Introduce a new codec for incompatible changes. Never reinterpret V1.
function readDesign(raw){return decodeStudioV1(raw);}
function decodeStudioV1(raw) {
  let data;
  try {
    data = JSON.parse(raw || "{}");
  } catch {
    data = {};
  }
  const output = {};
  for (const [, fields] of Object.values(designGroups)) {
    for (const [key, [, choices]] of Object.entries(fields)) {
      const v = data?.[key];
      output[key] = typeof v === "string" && Object.hasOwn(choices, v) ? v : Object.keys(choices)[0];
    }
  }
  output.pages=cleanPages(data?.pages);
  output.blocks = {};
  for (const [id, block] of Object.entries(data?.blocks || {})) {
    if (!/^block-[a-z0-9-]{1,80}$/.test(id) || !block || typeof block !== "object")
      continue;
    output.blocks[id] = {
      title: typeof block.title === "string" ? block.title : "",
      text: sanitizeDesignRich(block.text,16000),
      image: typeof block.image === "string" && /^https:\/\//i.test(block.image) ? block.image : "",
      layout: block.layout === "horizontal" ? "horizontal" : "vertical",
      galleryLayout:["stack","side","grid","slider","mosaic-left","mosaic-right"].includes(block.galleryLayout)?block.galleryLayout:"stack",
      galleryColumns:["2","3","4","5","6"].includes(String(block.galleryColumns))?String(block.galleryColumns):"3",
      galleryMobile:["1","2","3"].includes(String(block.galleryMobile))?String(block.galleryMobile):"1",
      galleryRatio:["natural","1/1","4/3","3/4","16/9"].includes(block.galleryRatio)?block.galleryRatio:"natural",
      galleryGap:Number.isInteger(Number(block.galleryGap))&&Number(block.galleryGap)>=0&&Number(block.galleryGap)<=60?Number(block.galleryGap):12,
      align: Object.hasOwn(align, block.align) ? block.align : "left",
      visible: block.visible !== false,
      page:cleanPageSection(block.page,output.pages),
      content:cleanSectionContent(block.content)
    };
  }
  const order = Array.isArray(data?.order) ? data.order : [];
  output.order = [
    .../* @__PURE__ */ new Set([
      ...order.filter(
        (k) => typeof k === "string" && (Object.hasOwn(sectionNames, k) || Object.hasOwn(output.blocks, k))
      ),
      ...Object.keys(sectionNames),
      ...Object.keys(output.blocks)
    ])
  ];
  output.studio=cleanStudio(data?.studio,output.blocks,output.pages);
  output.tokens=cleanDesignTokens(data?.tokens);output.stylePresets=cleanStylePresets(data?.stylePresets);
  output.journey=readJourney(data?.journey);
  const canvas=cleanBuildzyCanvas(data?.canvas);if(canvas)output.canvas=canvas;
  return output;
}

// src/menuLinks.js
var menuStyles = {
  bar: "Classic bar",
  pills: "Rounded tabs",
  tiles: "Tile grid",
  glass: "Frosted glass",
  editorial: "Editorial serif",
  outline: "Outline buttons",
  contrast: "High contrast",
  compact: "Collapsible menu"
};
var placements = { top: "Top bar", left: "Left sidebar" };
var alignments = { left: "Left", center: "Center", right: "Right" };
var densities = { regular: "Regular", tight: "Compact", roomy: "Spacious" };
var destinations = {
  home: "Store home",
  catalog: "All products",
  category: "Category",
  product: "Product detail",
  external: "Website link"
};
function readMenu(raw) {
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {
  }
  const defaults = [{ label: "Home", kind: "home", value: "" }, { label: "Shop", kind: "catalog", value: "" }];
  function items(list, nested = false) {
    return list.filter((x) => x && typeof x.label === "string" && typeof x.value === "string" && (Object.hasOwn(destinations, x.kind) || !nested && x.kind === "group")).slice(0, 20).map((x) => ({
      kind: x.kind,
      value: x.value,
      label: x.label,
      ...!nested && Array.isArray(x.children) && x.children.length ? { children: items(x.children, true) } : {}
    }));
  }
  return {
    enabled: saved?.enabled === true,
    style: Object.hasOwn(menuStyles, saved?.style) ? saved.style : "bar",
    placement: Object.hasOwn(placements, saved?.placement) ? saved.placement : "top",
    alignment: Object.hasOwn(alignments, saved?.alignment) ? saved.alignment : "left",
    density: Object.hasOwn(densities, saved?.density) ? saved.density : "regular",
    bagDisplay: ["text", "icon", "both"].includes(saved?.bagDisplay) ? saved.bagDisplay : "text",
    items: items(Array.isArray(saved?.items) ? saved.items : defaults)
  };
}

// src/templateDesign.js
var businessTemplates = businessTemplates_default;
function templateBrand(brand, template) {
  const homepage = { ...brand.homepage };
  const current = readDesign(homepage.layout);
  const layout = {
    ...current,
    ...template.layout,
    order: [...template.layout.order, ...current.order.filter((id) => current.blocks[id])]
  };
  const menu = { ...readMenu(homepage.menu), ...template.menu };
  if (!homepage.menu) menu.enabled = true;
  return applyTemplateArtwork({ ...brand, theme: template.theme, homepage: {
    ...homepage,
    layout: JSON.stringify(layout), menu: JSON.stringify(menu),
    templateExperience: template.experience || { style: "classic" },
    ...(template.experience?.style === "slider" ? { slideSeconds: String(template.experience.slideSeconds || 5) } : {})
  } },template,layout);
}

// local/templateMarket.js
function availableTemplates(state) {
  const templates = [...businessTemplates, ...extraBusinessTemplates, ...expandedBusinessTemplates, ...(state.customTemplates || [])];
  return templates.map((item) => {const merged={...item,...(state.templateOverrides?.[item.id]||{})};const fee=feeFor(state,merged);return {...merged,collection:(!merged.collection||merged.collection==="essential")&&fee>0?"professional":merged.collection||"essential",free:fee===0};});
}
function templateFor(state, id) {
  const item = availableTemplates(state).find((t) => t.id === id);
  if (!item) fail("Unknown template.");
  return item;
}
function feeFor(state, item) {
  // Launch pricing schedule: legacy fees are retained for audit, but not charged until republished.
  const price=state.templateLaunchPrices?.[item.id];
  return typeof price==="number"&&Number.isFinite(price)&&price>0?price:0;
}
const validTemplateChoices = {
  heroStyle: ["cover", "left", "right"], heroAlign: ["left", "center", "right"],
  logoAlign: ["left", "center", "right"], featuredLayout: ["grid", "vertical", "horizontal"],
  productLayout: ["grid", "vertical", "horizontal"], filterPosition: ["top", "left", "right"],
  filterStyle: ["chips", "select"], storyLayout: ["vertical", "horizontal"]
};
const validMenuChoices = {
  style: ["bar", "pills", "tiles", "glass", "editorial", "outline", "contrast", "compact"], placement: ["top", "left"],
  alignment: ["left", "center", "right"]
};
function templateText(value, max, label, required = false) {
  if (typeof value !== "string" || value.length > max || required && !value.trim()) fail("Check template " + label + ".");
  return value.trim();
}
function studioTemplate(value, base) {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail("Invalid template fields.");
  const name = templateText(value.name, 80, "name", true);
  const industry = templateText(value.industry, 70, "category", true);
  if (!templateThemes.includes(value.theme)) fail("Choose a supported color theme.");
  const style = value.experience?.style || "classic";
  if (!templateStyles.includes(style)) fail("Choose a supported visual style.");
  const festival = value.experience?.festival || "";
  if (festival && !Object.hasOwn(templateFestivals, festival)) fail("Choose a supported global festival.");
  if (style === "festival" && !festival) fail("Choose a festival for this design.");
  const slideSeconds = Number(value.experience?.slideSeconds ?? 5);
  if (!Number.isInteger(slideSeconds) || slideSeconds < 2 || slideSeconds > 30) fail("Slider interval must be 2–30 seconds.");
  const layout = { ...base?.layout };
  const menu = { ...base?.menu };
  for (const [key, choices] of Object.entries(validTemplateChoices)) {
    const val = value.layout?.[key] ?? layout[key];
    if (!choices.includes(val)) fail("Invalid template layout: " + key);
    layout[key] = val;
  }
  // Preserve a template's existing section order; the editor never accepts
  // arbitrary section IDs or custom HTML/JS.
  layout.order = base?.layout?.order || ["hero", "collections", "featured", "catalog", "story"];
  for (const [key, choices] of Object.entries(validMenuChoices)) {
    const val = value.menu?.[key] ?? menu[key];
    if (!choices.includes(val)) fail("Invalid template menu: " + key);
    menu[key] = val;
  }
  if (typeof value.free !== "boolean" || typeof value.published !== "boolean") fail("Choose Free/Paid and visibility.");
  return {
    id: base?.id || "custom-" + freshId(), name, industry, theme: value.theme,
    free: value.free, published: value.published, layout, menu,
    collection:templateCollections.includes(value.collection)?value.collection:base?.collection||"essential",
    artworkKey:base?.artworkKey||"",artDirection:catalogDirections.some(d=>d.id===value.artDirection)?value.artDirection:base?.artDirection||"",
    experience: {
      style, festival: style === "festival" ? festival : "",
      popupTitle: templateText(value.experience?.popupTitle || "", 90, "popup title"),
      popupBody: templateText(value.experience?.popupBody || "", 220, "popup message"),
      slideSeconds
    }
  };
}
function tierTemplateFee(state,shop,item) {
  const fee=feeFor(state,item);
  if(!["Launch","Momentum","Scale","Apex"].includes(shop.plan))return fee;
  if(item.collection==="essential"||shop.plan==="Apex"&&item.collection==="professional")return 0;
  return fee>0?fee:null;
}
function tierTemplateVisible(state,shop,item) {
  if(shop.lastTemplate===item.id||shop.templateLicenses?.[item.id]?.status==="Approved")return true;
  if(item.published===false)return false;
  const cap=shop.plan==="Launch"?25:shop.plan==="Momentum"?50:null;
  if(cap===null||item.collection!=="essential")return true;
  return availableTemplates(state).filter(t=>t.published!==false&&t.collection==="essential").sort((a,b)=>(Number(state.templateOverrides?.[a.id]?.priority)||0)-(Number(state.templateOverrides?.[b.id]?.priority)||0)).slice(0,cap).some(t=>t.id===item.id);
}
function merchantTemplates(state, shop, method, b) {
  if (method === "PUT") {
    const item = templateFor(state, b.id);
    if(item.published===false&&shop.lastTemplate!==item.id&&shop.templateLicenses?.[item.id]?.status!=="Approved")fail("This template is not published.",409);
    if(!tierTemplateVisible(state,shop,item))fail("This template is not included in your plan.",403);
    const fee = tierTemplateFee(state,shop,item);
    const licenses = shop.templateLicenses ??= {};
    const owned = fee===0 || licenses[item.id]?.status === "Approved" || (shop.lastTemplate === item.id && !["Launch","Momentum","Scale","Apex"].includes(shop.plan));
    if (b.action === "Request") {
      if (item.published === false) fail("This template is no longer available for new requests.", 409);
      if (!owned && (licenses[item.id]?.status !== "Pending"||licenses[item.id]?.fee!==fee)) {
        if (fee == null || fee <= 0 || fee !== b.fee) fail("Refresh the gallery to see the current price.", 409);
        licenses[item.id] = { fee, status: "Pending", requestId: crypto.randomUUID() };
      }
    } else if (b.action === "Apply") {
      if (!owned) fail("Executive approval is required for this template.", 409);
      if (b.version !== shop.version) stale();
      const brand = templateBrand(shop.brand, item);
      if (brand.homepage.menu.length>12e3||brand.homepage.layout.length>48e3) fail("Shorten the current menu or layout before applying.");
      shop.brand = brand;
      shop.lastTemplate = item.id;
      if(fee===0&&!(shop.plan==="Apex"&&item.collection==="professional")&&licenses[item.id]?.status!=="Approved")licenses[item.id]={status:"Approved",fee:0,requestId:crypto.randomUUID(),grantedFree:true};
      shop.version++;
    } else fail("Unknown template action.");
  }
  return { last: shop.lastTemplate || "", rows: availableTemplates(state).filter(t=>tierTemplateVisible(state,shop,t)).map((t) => ({
    id: t.id,
    name: t.name,
    industry: t.industry,
    free: tierTemplateFee(state,shop,t)===0,
    includedInPlan:shop.plan==="Apex"&&t.collection==="professional",
    canApply:tierTemplateFee(state,shop,t)===0||shop.templateLicenses?.[t.id]?.status==="Approved"||(!["Launch","Momentum","Scale","Apex"].includes(shop.plan)&&shop.lastTemplate===t.id),
    collection:t.collection,artDirection:t.artDirection,artworkKey:t.artworkKey,
    published: t.published !== false,
    theme: t.theme,
    layout: t.layout,
    menu: t.menu,
    experience: t.experience || { style: "classic" },
    ...shop.templateLicenses?.[t.id],
    ...(shop.templateLicenses?.[t.id]?.status==="Pending"&&shop.templateLicenses[t.id].fee!==tierTemplateFee(state,shop,t)?{status:undefined}:{}),
    fee: tierTemplateFee(state,shop,t),
    quote: shop.templateLicenses?.[t.id]?.fee ?? null
  })) };
}
function executiveTemplates(state, method, b) {
  if (method === "PUT") {
    if (b.action === "Save") {
      const previous = b.id ? templateFor(state, b.id) : null;
      if (!previous && (state.customTemplates?.length || 0) >= 100) fail("Custom template limit reached.");
      const next = studioTemplate(b.template, previous);
      if (b.fee != null && b.fee !== "") {
        if (typeof b.fee !== "number" || !(b.fee > 0 && b.fee <= 1e7) || Number(b.fee.toFixed(2)) !== b.fee)
          fail("Enter a positive PKR price with up to two decimal places.");
        if(next.free)fail("Choose paid availability to publish a price.");
        if(next.collection==="essential")next.collection="professional";
        (state.templateLaunchPrices ??= {})[next.id] = b.fee;
      }
      if(next.free||(b.fee===null||b.fee===""))delete (state.templateLaunchPrices??={})[next.id];
      if (previous && !(state.customTemplates || []).some((t) => t.id === previous.id))
        (state.templateOverrides ??= {})[previous.id] = next;
      else if (previous) state.customTemplates = state.customTemplates.map((t) => t.id === previous.id ? next : t);
      else (state.customTemplates ??= []).push(next);
    } else if (b.action === "Duplicate") {
      const item = templateFor(state, b.id);
      if ((state.customTemplates?.length || 0) >= 100) fail("Custom template limit reached.");
      const copy = { ...item, id: "custom-" + freshId(), name: (item.name + " Copy").slice(0, 80), published: false };
      (state.customTemplates ??= []).push(copy);
      // A duplicated design begins free until Executive publishes its own price.
    } else if (b.action === "Visibility") {
      const item = templateFor(state, b.id);
      if (typeof b.published !== "boolean") fail("Invalid publish status.");

      const updated = { ...item, published: b.published };
      if ((state.customTemplates || []).some((t) => t.id === item.id))
        state.customTemplates = state.customTemplates.map((t) => t.id === item.id ? updated : t);
      else (state.templateOverrides ??= {})[item.id] = updated;
    } else if (b.action === "Price") {
      const item = templateFor(state, b.id);
      if (b.expectedFee !== undefined && b.expectedFee !== (state.templateLaunchPrices?.[item.id] ?? null))
        fail("Template price changed. Refresh before saving.", 409);
      if (typeof b.fee !== "number" || !(b.fee >= 0 && b.fee <= 1e7) || Number(b.fee.toFixed(2)) !== b.fee)
        fail("Enter a PKR price from zero with up to two decimal places.");
      if(b.fee===0)delete (state.templateLaunchPrices??={})[item.id];else { (state.templateLaunchPrices??={})[item.id]=b.fee;if(item.collection==="essential"){const next={...item,collection:"professional"};if((state.customTemplates||[]).some(t=>t.id===item.id))state.customTemplates=state.customTemplates.map(t=>t.id===item.id?next:t);else (state.templateOverrides??={})[item.id]=next;}}
    } else {
      if (!["Approve", "Reject"].includes(b.action)) fail("Unknown decision.");
      const item = templateFor(state, b.id);
      const license = state.stores.find((s) => s.id === b.shopId)?.templateLicenses?.[item.id];
      if (!license || license.requestId !== b.requestId || license.status !== "Pending") fail("Refresh the pending requests.", 409);
      if(b.action==="Approve"&&(feeFor(state,item)<=0||license.fee!==feeFor(state,item)))fail("The quoted price is no longer current. Ask the merchant to refresh or apply free.",409);
      license.status = b.action === "Approve" ? "Approved" : "Rejected";
    }
  }
  return { catalog: availableTemplates(state).map((item) => ({ ...item, published: item.published !== false })), fees: state.templateLaunchPrices || {}, requests: state.stores.flatMap((shop) => Object.entries(shop.templateLicenses || {}).filter(([id,v])=>v.status==="Pending"&&Number(state.templateLaunchPrices?.[id])>0&&v.fee===state.templateLaunchPrices[id]).map(([id,v])=>({id,shopId:shop.id,store:shop.name,...v}))) };
}

// local/database.js
function createWorkspace(databaseName2, seed2) {
  let connection;
  function open() {
    if (!connection)
      connection = new Promise((resolve, reject) => {
        const req = indexedDB.open(databaseName2, 1);
        req.onupgradeneeded = () => {
          if (!seed2) {
            req.transaction.abort();
            return;
          }
          req.result.createObjectStore("workspace").add(seed2(), "data");
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => {
          connection = null;
          reject(
            Error(
              "Browser storage is unavailable. Open this file in a regular Chrome or Edge window."
            )
          );
        };
      });
    return connection;
  }
  async function transaction2(write, fn) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("workspace", write ? "readwrite" : "readonly");
      const box = tx.objectStore("workspace"), req = box.get("data");
      let result, failure;
      req.onsuccess = () => {
        try {
          result = fn(req.result);
          if (write) box.put(req.result, "data");
        } catch (e) {
          failure = e;
          tx.abort();
        }
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(
        failure || Error(
          "Changes could not be saved. Check browser storage space and try again."
        )
      );
    });
  }
  return transaction2;
}

// local/storage.js
var databaseName = "StoreEngine.Platform.v1:" + (typeof location === "undefined" ? "" : new URL("RUN-LOCAL.html", location.href).pathname);
var now = () => (/* @__PURE__ */ new Date()).toISOString();
function config() {
  return {
    shipping: { baseCharge: 200, includedWeight: 5, extraPerKg: 50 },
    defaultShipper: "PostEx",
    couriers: ["PostEx", "TCS", "Leopards", "M&P"].map((name, i) => ({
      name,
      enabled: !i,
      pickupCode: "",
      notes: "",
      apiUrl: ""
    })),
    payments: [
      "Cash on Delivery",
      "Easypaisa",
      "JazzCash",
      "Bank Transfer",
      "Card Payment"
    ].map((name, i) => ({
      name,
      kind: i === 0 ? "cod" : i === 4 ? "card" : "online",
      enabled: i === 0,
      qr: "",
      url: "",
      details: i === 0 ? "Pay on delivery" : ""
    })),
    whatsApp: {
      enabled: false,
      businessPhone: "",
      template: "order_confirmation",
      phoneId: ""
    }
  };
}
function store(id, name, adminName, email, identity, slug) {
  return {
    id,
    name,
    adminName,
    email,
    identity,
    slug,
    status: "Pending",
    plan: "",
    expiresAt: null,
    createdAt: now(),
    sessionVersion: 0,
    version: 0,
    brand: {
      name,
      browserTitle: name,
      logo: "",
      banner: "",
      theme: "royal",
      slug
    },
    config: config(),
    products: [],
    orders: []
  };
}
function seed() {
  return { stores: [], nextStore: 1, nextProduct: 1, nextOrder: 1 };
}
var transaction = createWorkspace(databaseName, seed);
async function hash(password, salt = crypto.randomUUID()) {
  const bytes2 = new TextEncoder(), key = await crypto.subtle.importKey(
    "raw",
    bytes2.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      iterations: 12e4,
      salt: bytes2.encode(salt)
    },
    key,
    256
  );
  return {
    salt,
    digest: Array.from(
      new Uint8Array(bits),
      (x) => x.toString(16).padStart(2, "0")
    ).join("")
  };
}
function session(role, value) {
  const key = databaseName + ":" + role;
  if (value === null) sessionStorage.removeItem(key);
  else if (value !== void 0)
    sessionStorage.setItem(
      key,
      JSON.stringify({ ...value, until: Date.now() + 8 * 36e5 })
    );
  const s = JSON.parse(sessionStorage.getItem(key) || "null");
  return s?.until > Date.now() ? s : null;
}

// local/executives.js
function executiveEmails(state, primary) {
  return [primary, ...(state.executives || []).filter(x=>!["Suspended","Deleted"].includes(x.status)).map((x) => x.email)];
}
async function newExecutive(input) {
  const email = String(input.email || "").toLowerCase().trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || typeof input.password !== "string" || input.password.length < 12 || input.password.length > 128)
    throw Object.assign(Error("Enter a valid email and a password of 12\u2013128 characters."), { status: 400 });
  return { email, identity: await hash(input.password) };
}
function addExecutive(state, primary, entry) {
  if (entry.email===primary||(state.executives||[]).some(x=>x.email===entry.email)) throw Object.assign(Error("Executive already exists."), { status: 409 });
  (state.executives ??= []).push(entry);
}

// src/planTerms.js
var builtInPlans = ["Trial", "Monthly", "Yearly", "Lifetime",...tierNames];
function planExpiry(name, custom, now2 = /* @__PURE__ */ new Date()) {
  const term = custom?.find((p) => p.name === name);
  if (!term && !builtInPlans.includes(name)) throw Object.assign(Error("Choose a configured plan."), { status: 400 });
  if (name === "Lifetime" && !term?.days) return null;
  const d = new Date(now2);
  if (term || name === "Trial"||isTier(name)) d.setUTCDate(d.getUTCDate() + (term?.days ?? (isTier(name)?30:14)));
  else {
    const day = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + (name === "Yearly" ? 12 : 1));
    const end = new Date(d);
    end.setUTCMonth(end.getUTCMonth() + 1, 0);
    d.setUTCDate(Math.min(day, end.getUTCDate()));
  }
  return d.toISOString();
}
function planPrices(state) {
  const fees = state.planFees || [];
  return availablePlanNames(state).map((name) => ({
    name,
    ...pricePresentation(name==="Trial"?{fee:0}:fees.find(item=>item.name===name)),
    days: isTier(name)?tierDuration(state,name):state.customPlans?.find(p=>p.name===name)?.days??(name==="Trial"?14:null),freeDays:freeDays(state,name),limits:planLimits(name),
    description: state.planDescriptions?.find(p=>p.name===name)?.description||""
  }));
}
const planPaymentTypes = ["easypaisa", "jazzcash", "bank", "card"];
export function subscriptionApiReady(p){return !!(p&&!p.removedAt&&p.adapterId==="safepay"&&p.environment==="sandbox"&&p.credentialVault&&p.connectionVerifiedAt);}
function planPaymentMethods(state) {
 const stored=state.planPaymentMethods||[];
 const defaults=planPaymentTypes.map(kind=>({kind,enabled:false,label:{easypaisa:"Easypaisa",jazzcash:"JazzCash",bank:"Bank transfer",card:"Card payment"}[kind],accountName:"",accountNumber:"",checkoutUrl:"",instructions:"",...(stored.find(m=>m.kind===kind)||{})}));
 const providers=(state.paymentProviders||[]).filter(p=>!p.removedAt&&/^[a-f0-9-]{36}$/.test(p.id));
 const linked=providers.map(p=>{const kind="custom-"+p.id,previous=stored.find(m=>m.kind===kind);const apiReady=subscriptionApiReady(p),apiOnly=p.adapterId==="safepay"||previous?.type==="api";return {kind,type:"hosted",enabled:false,label:p.name.slice(0,60),accountName:"",accountNumber:"",checkoutUrl:"",instructions:"",...previous,providerId:p.id,adapterId:p.adapterId||"custom",apiReady,connectionVerifiedAt:p.connectionVerifiedAt||null,...(apiOnly?{type:"api",checkoutMode:p.checkoutMode==="embedded"?"embedded":"hosted",enabled:apiReady&&previous?.type==="api"&&previous.enabled===true,accountName:"",accountNumber:"",checkoutUrl:""}:{})};});
 return [...defaults,...stored.filter(m=>!planPaymentTypes.includes(m.kind)&&!m.providerId&&!linked.some(x=>x.kind===m.kind)),...linked];
}
export function merchantPlanPaymentMethods(state,shop){return planPaymentMethods(state).filter(m=>platformMethodCountryAllowed(state,shop,m));}
function validSubscriptionCheckoutUrl(value){try{const u=new URL(value);return u.protocol==="https:"&&!!u.hostname&&!u.username&&!u.password;}catch{return false;}}
function validatePlanPaymentMethods(raw,state) {
 if(!Array.isArray(raw)||raw.length<4||raw.length>40||new Set(raw.map(m=>m?.kind)).size!==raw.length||!planPaymentTypes.every(k=>raw.some(m=>m.kind===k)))fail("Keep existing built-in methods and use unique custom IDs.");
 return raw.map(m=>{
  if(!m||typeof m.kind!=="string"||(!planPaymentTypes.includes(m.kind)&&!/^custom-[a-f0-9-]{36}$/.test(m.kind))||typeof m.enabled!=="boolean"||!text(m.label,60)||!["accountName","accountNumber","checkoutUrl","instructions"].every(k=>typeof m[k]==="string"))fail("Check payment method.");
  const type=m.kind==="card"?"hosted":planPaymentTypes.includes(m.kind)?"manual":m.type;
  if(!["manual","hosted","api"].includes(type)||m.accountName.length>90||m.accountNumber.length>90||m.checkoutUrl.length>2048||m.instructions.length>400||(m.enabled&&(type==="api"?false:type==="hosted"?!validSubscriptionCheckoutUrl(m.checkoutUrl):!m.accountName.trim()||!m.accountNumber.trim())))fail("Configure payment destination and instructions.");
  const provider=(state.paymentProviders||[]).find(p=>!p.removedAt&&m.kind==="custom-"+p.id);const country=m.country||"PK";if(!globalMarkets(state).some(x=>x.country===country))fail("Choose a registered business market.");const adapter=provider?.adapterId||(["easypaisa","jazzcash"].includes(m.kind)?m.kind:null);if(m.enabled&&adapter&&!allowedGatewayIds(state,country).includes(adapter))fail("Payment gateway is not enabled for this business country.",409);if(m.providerId&&!provider)fail("Configured gateway no longer exists.");if(type==="api"&&m.enabled&&!subscriptionApiReady(provider))fail("Verify a supported gateway connection before enabling API checkout.",409);if(type!=="api"&&(provider?.adapterId==="safepay"||subscriptionApiReady(provider)))fail("Use automatic API checkout for this verified gateway.",409);
  return {kind:m.kind,country,...(provider?{providerId:provider.id}:{}),type,enabled:m.enabled,label:m.label.trim(),accountName:type==="manual"?m.accountName.trim():"",accountNumber:type==="manual"?m.accountNumber.trim():"",checkoutUrl:type==="hosted"?m.checkoutUrl.trim():"",instructions:m.instructions.trim()};
 });
}

// src/categories.js
function categories(value = "") {
  const seen = /* @__PURE__ */ new Map();
  for (const raw of value.split(",")) {
    const name = raw.trim();
    const key = name.toLowerCase();
    if (name && !seen.has(key)) seen.set(key, name);
  }
  return [...seen.values()];
}

// src/themes.js
var themes = [
  {
    id: "midnight",
    name: "Midnight Luxe",
    desc: "Deep navy with electric violet gradients",
    colors: ["#111827", "#6366f1", "#a855f7"],
    vars: {
      ink: "#e5e7eb",
      muted: "#a7b0c0",
      paper: "#0b1020",
      line: "#29334a",
      gold: "#c4b5fd",
      accent: "#6366f1",
      accent2: "#a855f7",
      surface: "#151d31",
      soft: "#29264b"
    }
  },
  {
    id: "royal",
    name: "Royal Gold",
    desc: "Premium black, royal purple and gold",
    colors: ["#171027", "#7c3aed", "#d4a84f"],
    vars: {
      ink: "#f7f0ff",
      muted: "#b9adc9",
      paper: "#110d1c",
      line: "#392d4e",
      gold: "#e8c66a",
      accent: "#7c3aed",
      accent2: "#d4a84f",
      surface: "#20172f",
      soft: "#38264d"
    }
  },
  {
    id: "ocean",
    name: "Ocean Blue",
    desc: "Fresh blue gradients and crisp whites",
    colors: ["#0c4a6e", "#0284c7", "#22d3ee"],
    vars: {
      ink: "#102a43",
      muted: "#627d98",
      paper: "#f0f9ff",
      line: "#cfe8f5",
      gold: "#0284c7",
      accent: "#0284c7",
      accent2: "#22d3ee",
      surface: "#fff",
      soft: "#dff6ff"
    }
  },
  {
    id: "emerald",
    name: "Emerald Green",
    desc: "Elegant green with mint highlights",
    colors: ["#064e3b", "#059669", "#6ee7b7"],
    vars: {
      ink: "#12372c",
      muted: "#648579",
      paper: "#f0fdf7",
      line: "#cce9dc",
      gold: "#059669",
      accent: "#059669",
      accent2: "#34d399",
      surface: "#fff",
      soft: "#d1fae5"
    }
  },
  {
    id: "sunset",
    name: "Sunset Glow",
    desc: "Warm coral, orange and pink",
    colors: ["#9f1239", "#f97316", "#fb7185"],
    vars: {
      ink: "#44202a",
      muted: "#916b70",
      paper: "#fff7f3",
      line: "#f3d8d2",
      gold: "#ea580c",
      accent: "#f97316",
      accent2: "#ec4899",
      surface: "#fff",
      soft: "#ffe4e6"
    }
  },
  {
    id: "rose",
    name: "Rose Gold",
    desc: "Soft blush with rose-gold accents",
    colors: ["#881337", "#e11d48", "#f9a8d4"],
    vars: {
      ink: "#492333",
      muted: "#967381",
      paper: "#fff7fa",
      line: "#f1dce5",
      gold: "#be5675",
      accent: "#e11d48",
      accent2: "#be5675",
      surface: "#fff",
      soft: "#ffe4ef"
    }
  },
  {
    id: "lavender",
    name: "Lavender Dream",
    desc: "Calm lilac and purple gradients",
    colors: ["#4c1d95", "#8b5cf6", "#c4b5fd"],
    vars: {
      ink: "#30234c",
      muted: "#807396",
      paper: "#faf7ff",
      line: "#e5dcf4",
      gold: "#8b5cf6",
      accent: "#8b5cf6",
      accent2: "#c084fc",
      surface: "#fff",
      soft: "#ede9fe"
    }
  },
  {
    id: "minimal",
    name: "Minimal Slate",
    desc: "Modern neutral grey with blue accent",
    colors: ["#334155", "#64748b", "#0ea5e9"],
    vars: {
      ink: "#1e293b",
      muted: "#64748b",
      paper: "#f8fafc",
      line: "#e2e8f0",
      gold: "#475569",
      accent: "#475569",
      accent2: "#0ea5e9",
      surface: "#fff",
      soft: "#e2e8f0"
    }
  },
  {
    id: "copper",
    name: "Copper Premium",
    desc: "Earthy charcoal and copper highlights",
    colors: ["#292524", "#c2410c", "#fb923c"],
    vars: {
      ink: "#292524",
      muted: "#78716c",
      paper: "#faf7f2",
      line: "#e7ddd0",
      gold: "#c2410c",
      accent: "#c2410c",
      accent2: "#ea580c",
      surface: "#fff",
      soft: "#ffedd5"
    }
  },
  {
    id: "neon",
    name: "Neon Pop",
    desc: "Bold dark theme with vibrant cyan and pink",
    colors: ["#09090b", "#06b6d4", "#ec4899"],
    vars: {
      ink: "#f4f4f5",
      muted: "#a1a1aa",
      paper: "#09090b",
      line: "#27272a",
      gold: "#22d3ee",
      accent: "#06b6d4",
      accent2: "#ec4899",
      surface: "#18181b",
      soft: "#27272a"
    }
  }
];
var extraPalettes = [
  ["glacier", "Glacier Glass", "#075985", "#0891b2", "#d7f5ff", true],
  ["orchid", "Orchid Glass", "#7431a2", "#c02683", "#fae8ff", true],
  ["seafoam", "Seafoam Glass", "#10695c", "#25875a", "#dbf8e9", true],
  ["amber", "Amber Glass", "#92400e", "#b75d15", "#fff1c7", true],
  ["coral", "Coral Glass", "#ae3731", "#b95075", "#ffe2db", true],
  ["cobalt", "Cobalt Glass", "#284d9e", "#5544b3", "#e1e8ff", true],
  ["sage", "Sage Glass", "#465c30", "#728240", "#eaf2d6", true],
  ["berry", "Berry Glass", "#891d53", "#a33774", "#ffdeee", true],
  ["lagoon", "Lagoon Glass", "#155367", "#207e85", "#d5f3f2", true],
  ["pearl", "Pearl Glass", "#51536c", "#74708a", "#eeeeff", true],
  ["terracotta", "Terracotta Studio", "#833b2d", "#ac5632", "#f8e7dd"],
  ["editorial", "Editorial Ink", "#273248", "#566681", "#e6eaf1"],
  ["meadow", "Meadow Market", "#405520", "#71882c", "#edf2d7"],
  ["marigold", "Marigold Market", "#80500c", "#a57514", "#fff0c2"],
  ["denim", "Denim Workshop", "#324e6e", "#446f93", "#e1ecf3"]
];
for (const [id, name, accent, accent2, soft, glass = false] of extraPalettes) {
  themes.push({
    id,
    name,
    glass,
    desc: glass ? "Translucent surfaces and tinted gradients" : "Solid surfaces and coordinated accents",
    colors: [accent, accent2, soft],
    vars: {
      ink: "#1e2630",
      muted: "#495461",
      paper: "#fafafa",
      line: "color-mix(in srgb," + accent + " 24%,white)",
      gold: accent,
      accent,
      accent2,
      surface: glass ? "rgba(255,255,255,.79)" : "#ffffff",
      soft
    }
  });
}

// local/api.js
function admin(s, renewal) {
  const auth = session("admin"), shop = s.stores.find((x) => x.id === auth?.id);
  if (!shop) fail("Please sign in to your store.", 401);
  if (!active(shop) && !(renewal && shop.status === "Active"))
    fail(
      "Store access: " + (shop.status === "Active" ? "plan expired" : shop.status) + ".",
      403
    );
  if (auth.version !== shop.sessionVersion)
    fail("Your plan changed. Please sign in again.", 401);
  return shop;
}
function inventoryMovement(p, before, after, reason, reference = "") {
  if (before === after) return;
  p.inventoryHistory = [...(p.inventoryHistory || []), { at: new Date().toISOString(), before, after, delta: after-before, reason, reference }].slice(-500);
}
function cleanSeo(value){
 const seo=value??{};if(typeof seo!=="object"||Array.isArray(seo))fail("Check SEO settings.");
 const title=seo.title??"",description=seo.description??"",noindex=seo.noindex??false,googleVerification=seo.googleVerification??"";
 if(typeof googleVerification!=="string"||!(/^[A-Za-z0-9_-]{0,128}$/).test(googleVerification))fail("Invalid Google verification token.");
 if(typeof title!=="string"||title.length>120||typeof description!=="string"||description.length>320||typeof noindex!=="boolean")fail("Check SEO title, description and indexing preference.");
 const socialImage=seo.socialImage??"",socialTitle=seo.socialTitle??"",socialDescription=seo.socialDescription??"";
 if(typeof socialImage!=="string"||socialImage.length>2048||typeof socialTitle!=="string"||socialTitle.length>120||typeof socialDescription!=="string"||socialDescription.length>320)fail("Check social sharing metadata.");
 if(socialImage){try{const u=new URL(socialImage);if(u.protocol!=="https:"||u.username||u.password)throw Error();}catch{fail("Use a public HTTPS social image URL.");}}
 const canonical=seo.canonical??"",urlSlug=seo.urlSlug??"",imageAlt=seo.imageAlt??"";
 if(typeof canonical!=="string"||canonical.length>2048||typeof urlSlug!=="string"||!/^[a-z0-9-]{0,100}$/.test(urlSlug)||/^\d+$/.test(urlSlug)||typeof imageAlt!=="string"||imageAlt.length>250)fail("Check canonical, URL slug and image ALT text.");
 if(canonical){try{const u=new URL(canonical);if(u.protocol!=="https:"||u.username||u.password||u.hash)throw Error();}catch{fail("Canonical must be an HTTPS URL without a fragment.");}}
 return {title:title.trim(),description:description.trim(),noindex,canonical,urlSlug,imageAlt,...(googleVerification?{googleVerification}:{}),...(socialImage?{socialImage}:{}),...(socialTitle?{socialTitle:socialTitle.trim()}:{}),...(socialDescription?{socialDescription:socialDescription.trim()}: {})};
}
function product(s, state, id, b, method, query) {
  if (!id && method === "GET") return s.products.map(p=>({...p,tags:p.tags || []}));
  const index = s.products.findIndex((p2) => p2.id === id);
  if (id && index < 0) fail("Product unavailable.", 404);
  if (id && s.products[index].version !== Number(method === "DELETE" ? query.get("version") : b.version))
    stale();
  if (method === "DELETE") {
    if(s.products.some(p=>p.bundleItems?.some(i=>i.productId===id))) fail("Remove this product from its bundles first.",409);
    s.products.splice(index, 1);
    return;
  }
  if (!text(b.name, 160) || !text(b.category, 1e3) || !categories(b.category).length || !amount(b.price) || b.price <= 0 || !Number.isSafeInteger(b.stock) || b.stock < 0 || !Number.isFinite(b.weightKg) || b.weightKg <= 0 || !amount(b.shippingCharge))
    fail("Check product details.");
  if (!["None", "Percent", "Fixed"].includes(b.promoKind) || !amount(b.promoValue) || b.promoKind !== "None" && (!text(b.promoLabel, 100) || b.promoValue <= 0) || b.promoKind === "Percent" && b.promoValue > 100 || b.promoKind === "Fixed" && b.promoValue > b.price)
    fail("Check the promotion amount.");
  if (b.netQuantity != null) {
    if (!Number.isFinite(b.netQuantity) || b.netQuantity <= 0 || b.netQuantity > 1e7 || Number(b.netQuantity.toFixed(3)) !== b.netQuantity || !["g", "ml", "pcs"].includes(b.netUnit) || (b.netUnit === "pcs" && !Number.isSafeInteger(b.netQuantity)))
      fail(
        "Enter a positive net quantity: grams or millilitres (up to three decimals), or whole pieces."
      );
  } else if (b.netUnit)
    fail("Enter the net quantity or leave the product size blank.");
  const previous = s.products[index];
  const tags = normalizeProductTags(Object.hasOwn(b,"tags") ? b.tags : previous?.tags || []);
  const productType=b.productType??previous?.productType??"physical";
  const publishAt=b.publishAt??previous?.publishAt??"";
  const customFields=b.customFields??previous?.customFields??[];
  const bundleItems=b.bundleItems??previous?.bundleItems??[];
  if(!["physical","bundle","digital"].includes(productType)||typeof publishAt!=="string"||(publishAt && (!Number.isFinite(Date.parse(publishAt))||new Date(publishAt).toISOString()!==publishAt))) fail("Check product type and publication date.");
  if(!Array.isArray(customFields)||customFields.length>20||customFields.some(f=>!f||!text(f.label,80)||!text(f.value,1000))) fail("Check custom fields (max 20).");
  if(!Array.isArray(bundleItems)||bundleItems.length>20) fail("Check bundle components.");
  const refs=new Set();
  if(productType==="bundle"){
    if(!bundleItems.length || b.variants?.length) fail("Bundles need components and cannot have variants.");
    for(const i of bundleItems){
      const child=s.products.find(p=>p.id===i?.productId);
      if(!child||child.id===id||refs.has(child.id)||child.productType==="bundle"||child.productType==="digital"||child.variants?.length||!Number.isSafeInteger(i.quantity)||i.quantity<1||i.quantity>100) fail("Bundles support unique physical non-variant products only.");
      refs.add(child.id);
    }
  }else if(bundleItems.length) fail("Only bundles may have components.");
  if(previous && (previous.productType||"physical")!==productType && s.orders.some(o=>o.status!=="Cancelled"&&o.items?.some(i=>i.productId===id))) fail("Cannot change product type with existing orders.",409);
  if(s.products.some(p=>p.bundleItems?.some(i=>i.productId===id))&&(productType!=="physical"||(b.variants??previous?.variants??[]).length)) fail("Remove this product from bundles before changing its type or variants.",409);
  const barcode = b.barcode ?? previous?.barcode ?? "";
  const published = b.published ?? previous?.published ?? true;
  if (typeof published !== "boolean" || typeof barcode !== "string" || (barcode && !/^[A-Z0-9-]{1,40}$/.test(barcode))) fail("Use a valid Code 39 barcode and publication status.");
  if (barcode && s.products.some(row=>row.id!==id && row.barcode===barcode)) fail("Barcode already exists in this store.",409);
  const sku = b.sku ?? previous?.sku ?? "";
  const costPrice = b.costPrice ?? previous?.costPrice ?? 0;
  const lowStockThreshold = b.lowStockThreshold ?? previous?.lowStockThreshold ?? 5;
  if (typeof sku !== "string" || sku.length > 80 || !amount(costPrice) || !Number.isSafeInteger(lowStockThreshold) || lowStockThreshold < 0 || lowStockThreshold > 10000000)
    fail("Check SKU, cost price and low stock threshold.");
  const normalizedSku = sku.trim().toUpperCase();
  if (normalizedSku && s.products.some(row => row.id !== id && String(row.sku || "").trim().toUpperCase() === normalizedSku))
    fail("SKU already exists in this store.", 409);
  const variantOptionName = b.variantOptionName ?? previous?.variantOptionName ?? "";
  const variantPlaceholder = b.variantPlaceholder ?? previous?.variantPlaceholder ?? "";
  if(typeof variantOptionName!=="string" || variantOptionName.length>80 || typeof variantPlaceholder!=="string" || variantPlaceholder.length>120) fail("Check variant dropdown label and default text.");
  const variants = b.variants ?? previous?.variants ?? [];
  if (!Array.isArray(variants) || variants.length > 100) fail("Maximum 100 variants.");
  const ids = new Set(), labels = new Set(), skus = new Set();
  const otherSkus = new Set(s.products.filter(row => row.id !== id).flatMap(row => [row.sku, ...(row.variants || []).map(v=>v.sku)]).filter(Boolean).map(x=>x.trim().toUpperCase()));
  if (normalizedSku && otherSkus.has(normalizedSku)) fail("SKU already exists.",409);
  if (normalizedSku) skus.add(normalizedSku);
  const mediaUrl=(value,video=false)=>{
    if(value==null||value==="")return "";
    const url=canvasUrl(value);
    if(!url||url.length>800||video&&!/\.(mp4|webm)$/i.test(new URL(url).pathname))fail(video?"Use a secure MP4 or WebM product video URL.":"Use a secure variant image URL.");
    return url;
  };
  if (b.imageUrl != null && b.imageUrl !== "") {
    const value = b.imageUrl;
    const invalid = () => fail("Choose a secure product image URL or upload a PNG, JPEG or WebP image.");
    if (typeof value !== "string" || value.length > 1400000) invalid();
    if (!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value)) {
      if (value.length > 8192 || /[\s"'\\<>\u0000-\u001f\u007f]/.test(value) ||
          !/^(?:https:\/\/[^/]|\/(?!\/))/i.test(value)) invalid();
      let url;
      try { url = new URL(value, "https://store.invalid"); } catch { invalid(); }
      if (url.protocol !== "https:" || url.username || url.password) invalid();
    }
  }
  if(Object.hasOwn(b,"cardVideo"))b={...b,cardVideo:mediaUrl(b.cardVideo,true)};
  const cleanVariants = variants.map(v => {
    if (!v || typeof v.id !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(v.id) || ids.has(v.id) || !text(v.label,120) || labels.has(v.label.trim().toLowerCase()) || typeof v.sku !== "string" || v.sku.length > 80 || !Number.isSafeInteger(v.stock) || v.stock < 0 || v.stock > 10000000) fail("Check variant label, SKU and stock.");
    const sku = v.sku.trim().toUpperCase();
    if (!sku || skus.has(sku) || otherSkus.has(sku)) fail("Each variant needs a unique SKU.",409);
    ids.add(v.id); labels.add(v.label.trim().toLowerCase()); skus.add(sku);
    const image=mediaUrl(v.imageUrl===undefined?previous?.variants?.find(old=>old.id===v.id)?.imageUrl:v.imageUrl);
    return {id:v.id,label:v.label.trim(),sku,stock:v.stock,...(image?{imageUrl:image}:{})};
  });
  const defaultVariantId = Object.hasOwn(b,"defaultVariantId")
    ? b.defaultVariantId
    : ids.has(previous?.defaultVariantId) ? previous.defaultVariantId : "";
  if (typeof defaultVariantId !== "string" || (defaultVariantId && !ids.has(defaultVariantId)))
    fail("Select a default variant from this product.");
  if ((previous?.variants || []).some(v => !ids.has(v.id) && s.orders.some(o=>o.status !== "Cancelled" && (o.items || []).some(i=> (i.productId ?? i.id) === id && i.variantId === v.id)))) fail("Cannot remove a variant referenced by an existing order.",409);
  if (!previous?.variants?.length && cleanVariants.length && s.orders.some(o=>o.status !== "Cancelled" && (o.items || []).some(i=>(i.productId ?? i.id)===id && !i.variantId))) fail("Cannot convert a product with existing non-cancelled orders to variants.",409);
  const list = cents(b.price);
  const sale = b.promoKind === "Percent" ? Math.round(list * (1e4 - cents(b.promoValue)) / 1e4) : b.promoKind === "Fixed" ? list - cents(b.promoValue) : list;
  const p = {
    ...id ? s.products[index] : {},
    ...b,
    id: id || state.nextProduct++,
    netQuantity: b.netUnit != null ? b.netQuantity ?? null : s.products[index]?.netQuantity ?? null,
    netUnit: b.netUnit ?? s.products[index]?.netUnit ?? "",
    seo:{...cleanSeo(b.seo??previous?.seo),urlSlug:previous?.seo?.urlSlug||"",slugHistory:previous?.seo?.slugHistory||[]},
    name: b.name.trim(),
    category: categories(b.category).join(", "),
    tags,
    salePrice: sale / 100,
    sku: normalizedSku,
    barcode, published, productType, publishAt, customFields:customFields.map(f=>({label:f.label.trim(),value:f.value.trim()})), bundleItems:bundleItems.map(i=>({productId:i.productId,quantity:i.quantity})),
    variants: cleanVariants, defaultVariantId,
    variantOptionName:variantOptionName.trim(), variantPlaceholder:variantPlaceholder.trim(),
    stock: cleanVariants.length ? cleanVariants.reduce((sum,v)=>sum+v.stock,0) : b.stock,
    costPrice,
    lowStockThreshold,
    inventoryHistory: previous?.inventoryHistory || [],
    version: id ? s.products[index].version + 1 : 1
  };
  if(productType!=="bundle"){if(p.variants.length){delete p.warehouseStock;for(const v of p.variants)reconcileAllocation(v,previous?.variants?.find(x=>x.id===v.id));}else reconcileAllocation(p,previous?.variants?.length?null:previous);}else delete p.warehouseStock;
  inventoryMovement(p, previous?.stock ?? 0, p.stock, id ? "Adjustment" : "Opening stock");
  if (id) s.products[index] = p;
  else s.products.push(p);
  refreshBundles(s);
  return p;
}
function executiveRoute(state, [, section, arg], method, b) {
  if(section==="custom-domains")return executiveDomain(state,method,b);
  if (section === "templates") return executiveTemplates(state, method, b);
  if (section === "payment-methods") {
    if (method === "PUT") state.planPaymentMethods = validatePlanPaymentMethods(b.methods,state);
    return planPaymentMethods(state);
  }
  // Compare the editor's original values inside the same mutation as the save.
  // Older clients that do not send a snapshot keep their existing API contract.
  if (method === "PUT" && ["fees","plans"].includes(section) && b.expectedTier !== undefined) {
    const current = planPrices(state).find(p => p.name === b.name);
    const fields = ["name","days","freeDays","description","fee","regularFee","promotionEnabled","promotionFee","promotionLabel"];
    if (!current || !b.expectedTier || fields.some(k => (current[k] ?? null) !== (b.expectedTier[k] ?? null)))
      fail("This tier changed. Refresh and review the latest prices before saving.", 409);
  }
  if (section === "fees") {
    if (method === "PUT") {
      if (!isTier(b.name)||!planPrices(state).some((p) => p.name === b.name && p.name !== "Trial") || !amount(b.fee) || !Number.isSafeInteger(Math.round(b.fee * 100)) || Number(b.fee.toFixed(2)) !== b.fee) fail("Choose a plan and a valid PKR fee.");
      const previous=state.planFees?.find(p=>p.name===b.name),next={...previous,name:b.name,fee:b.fee};if(next.promotion?.enabled&&next.promotion.fee>=next.fee)fail("Update promotional pricing in Subscription plans first.");assertPlanPriceEditable(state,b.name,next);state.planFees=[...(state.planFees||[]).filter(p=>p.name!==b.name),next];
    }
    return planPrices(state).filter(p=>isTier(p.name));
  }
  if (section === "plans"){if(method==="GET")return [];if(!isTier(b.name))fail("Only current subscription tiers can be configured.");return editPlanCatalog(state,method,b,builtInPlans);}
  if (section === "google") {
    if (method === "PUT") {
      if (b.expectedClientId !== undefined && b.expectedClientId !== (state.googleClientId || ""))
        fail("Google configuration changed. Refresh before saving.", 409);
      const value = typeof b.clientId === "string" ? b.clientId.trim() : undefined;
      if (typeof value !== "string" || value && !/^[a-zA-Z0-9-]{1,220}\.apps\.googleusercontent\.com$/.test(value)) fail("Enter the Google web client ID.");
      state.googleClientId = value;
      for (const shop of state.stores) shop.version++;
    }
    return { clientId: state.googleClientId || "" };
  }
  if (section !== "stores") fail("Unavailable.", 404);
  if (!arg)
    return state.stores.map(
      (shop) => {const { id, name, email, adminName, slug, status, plan, expiresAt, requestedPlan, requestedFee, requestedPayment }=shop;return ({
        id,
        name,
        email,
        adminName,
        slug,
        status,
        plan,
        expiresAt,
        requestedPlan,
        requestedFee,
        requestedPayment: requestedPayment || null,
        planSelectionRequired:shop.planSelectionRequired===true||(shop.planSelectionRequired==null&&shop.status==="Active"&&!shop.plan&&shop.expiresAt===new Date(0).toISOString()),
        businessCountry:businessCountry(shop)
      });}
    );
  const s = state.stores.find((x) => x.id === Number(arg));
  if (!s) fail("Store unavailable.", 404);
  if (method === "DELETE") {
    if (b.action !== "Delete" || b.confirmationSlug !== s.slug || b.confirmationName !== s.name)
      fail("Enter the exact store name and store link to permanently delete it.", 409);
    if(s.status==="Active")fail("Suspend the store before permanent deletion.",409);
    if(s.requestedPlan||s.requestedPayment||(s.sandboxPayments||[]).some(p=>p.status==="pending")||(s.subscriptionPayments||[]).some(p=>["creating","pending","review"].includes(p.status))||s.subscriptionRenewal?.contract&&!["Cancelled","Ended"].includes(s.subscriptionRenewal.contract.status))fail("Resolve pending subscription or checkout payments before deleting the store.",409);
    state.stores = state.stores.filter((shop) => shop.id !== s.id);
    return { deletedStoreId: s.id };
  }
  if (["Activate","Set plan"].includes(b.action) && b.expectedStore !== undefined) {
    const fields = ["id","plan","status","expiresAt","requestedPlan","requestedFee"];
    if (!b.expectedStore || fields.some(k => (s[k] ?? null) !== (b.expectedStore[k] ?? null)))
      fail("The store subscription changed. Refresh and review the plan before confirming.", 409);
  }
  if(s.subscriptionRenewal?.contract&&!["Cancelled","Ended"].includes(s.subscriptionRenewal.contract.status)&&["Suspend","Deactivate","Activate","Set plan","Reject"].includes(b.action))fail("Cancel the recurring contract before changing store status or plan.",409);
  if(b.action==="Suspend"||b.action==="Deactivate"){
    if(s.status!=="Active")fail("Only active stores can be suspended.",409);
    s.status="Inactive";s.sessionVersion++;return;
  }
  if(b.action==="Resume"){
    if(s.status!=="Inactive"||!s.plan)fail("Only previously active stores can resume.",409);
    requireStoreActivation(state,s);s.status="Active";s.sessionVersion++;return;
  }
  if (b.action === "Activate" || b.action === "Set plan") {
    if (b.action === "Set plan" && s.status !== "Active") fail("Activate this store first.");
    if(b.action==="Activate")requireStoreActivation(state,s);
    s.status = "Active";
    s.plan = b.plan;
    if(!availablePlanNames(state).includes(b.plan)||!tierPurchaseAllowed(s,b.plan)&&!(s.requestedPlan===b.plan&&s.requestedPayment))fail("Choose an available plan.");
    s.expiresAt = planExpiry(b.plan, state.customPlans);if(isTier(b.plan)){s.tierOnboarding=true;markTierPaid(s);}
  } else if (b.action==="Reject")
    s.status = "Rejected";
  else fail("Invalid action.");
  s.requestedPlan = null;
  s.requestedFee = null;
  s.requestedPayment = null;
  s.sessionVersion++;
  return;
}
// Guest contact keys group orders only inside the authorized store.
function crmCustomerKey(o) {
  const raw = String(o.phone || "").replace(/[^0-9]/g, "");
  const phoneKey = raw.replace(/^0092/, "92").replace(/^03(?=\d{9}$)/, "923");
  return phoneKey ? "phone:" + phoneKey : "order:" + o.id;
}
function route(state, parts, query, method, b, authorizedShop) {
  const [area, section, arg, action] = parts;
  if (area === "owner") {
    if (!session("owner")) fail("Please sign in to the owner portal.", 401);
    return executiveRoute(state, parts, method, b);
  }
  if (area !== "admin") fail("Page unavailable.", 404);
  const renewal = ["settings", "access", "plans"].includes(section) && (method === "GET" || section === "plans" && method === "PUT");
  const s = authorizedShop ?? admin(state, renewal);
  if(section==="design-recovery"&&["GET","PUT"].includes(method)){
    const current=s.designRecovery||{revision:0,draft:null,library:[],versions:[]};
    if(method==="GET")return viewDesignRecovery(current);
    if(b.revision!==current.revision)stale();
    const layout=v=>{const raw=JSON.stringify(v);if(!v||typeof v!=="object"||Array.isArray(v)||raw.length>48000)fail("Invalid recovery layout.");return readDesign(raw);};
    const draft=b.draft?{at:new Date().toISOString(),layout:layout(b.draft.layout)}:null;
    if(!Array.isArray(b.library)||b.library.length>20)fail("Invalid section library.");
    const library=b.library.map(x=>{if(typeof x.id!=="string"||x.id.length>80||typeof x.title!=="string"||x.title.length>100)fail("Invalid section library entry.");const l=layout(x.layout);const ids=Object.keys(l.blocks);if(ids.length!==1)fail("A reusable section must contain exactly one section.");return {id:x.id,title:x.title,layout:{blocks:l.blocks,studio:l.studio,order:ids}};});
    if(JSON.stringify({draft,library}).length>300000)fail("Design recovery storage limit exceeded. Remove unused sections.");
    s.designRecovery={...current,revision:current.revision+1,draft,library};return viewDesignRecovery(s.designRecovery);
  }
  if(section==="seo"&&method==="PUT"){
    if(arg==="store"){if(s.version!==b.version)stale();const next=cleanSeo(b.seo);const prior=s.brand.seo||{};next.redirects=prior.redirects||[];if(b.seo.redirects!==undefined){if(!Array.isArray(b.seo.redirects)||b.seo.redirects.length>200)fail("Maximum 200 redirects.");const seen=new Set();next.redirects=b.seo.redirects.map(row=>{const from=row?.from,to=row?.to;if(typeof from!=="string"||typeof to!=="string"||from.length>500||to.length>500||!from.startsWith("/")||!to.startsWith("/")||from.startsWith("//")||to.startsWith("//")||/[\\#\r\n]/.test(from+to)||from===to||seen.has(from))fail("Use unique relative paths for redirects.");const a=new URL(from,"https://store.invalid"),z=new URL(to,"https://store.invalid");if(a.origin!==z.origin||!["/","/index.html","/store.html"].includes(z.pathname)||/^\/(api|admin|owner|executive|assets)(\/|\.|$)/.test(a.pathname))fail("Redirect destination must be a storefront page.");const source=a.pathname+a.search;if(seen.has(source))fail("Use unique relative paths for redirects.");seen.add(source);return {from:source,to:z.pathname+z.search};});if(next.redirects.some(row=>next.redirects.some(other=>other.from===row.to)))fail("Redirect chains and loops are not allowed.");}next.robotsRules=prior.robotsRules||"";if(b.seo.robotsRules!==undefined){if(typeof b.seo.robotsRules!=="string"||b.seo.robotsRules.length>4000||b.seo.robotsRules.split("\n").some(line=>line.trim()&&!/^(?:Allow|Disallow):\s*\/[^\r\n]*$/i.test(line.trim())))fail("Use Allow or Disallow rules, one per line.");next.robotsRules=b.seo.robotsRules;}next.searchConsoleClientId=prior.searchConsoleClientId||"";if(b.seo.searchConsoleClientId!==undefined){const id=b.seo.searchConsoleClientId;if(typeof id!=="string"||id.length>250||!/^(?:[A-Za-z0-9_-]+\.apps\.googleusercontent\.com)?$/.test(id))fail("Invalid Google OAuth web client ID.");next.searchConsoleClientId=id;}next.gtmId=prior.gtmId||"";next.gtmMode=prior.gtmMode||"off";if(b.seo.gtmId!==undefined){if(typeof b.seo.gtmId!=="string"||!/^(?:GTM-[A-Z0-9]{4,20})?$/.test(b.seo.gtmId))fail("Invalid Google Tag Manager container ID.");next.gtmId=b.seo.gtmId;}if(b.seo.gtmMode!==undefined){if(!["off","analytics"].includes(b.seo.gtmMode))fail("Invalid Tag Manager mode.");next.gtmMode=b.seo.gtmMode;}if(!next.gtmId)next.gtmMode="off";next.analyticsId=prior.analyticsId||"";if(b.seo.analyticsId!==undefined){if(typeof b.seo.analyticsId!=="string"||!/^(?:G-[A-Z0-9]{4,20})?$/.test(b.seo.analyticsId))fail("Invalid GA4 measurement ID.");next.analyticsId=b.seo.analyticsId;}next.blog=prior.blog||[];if(b.seo.blog!==undefined){if(!Array.isArray(b.seo.blog)||b.seo.blog.length>40)fail("Maximum 40 blog articles.");const seen=new Set();next.blog=b.seo.blog.map(v=>{if(!v||typeof v.slug!=="string"||!/^[a-z0-9-]{1,100}$/.test(v.slug)||seen.has(v.slug)||typeof v.title!=="string"||!v.title.trim()||v.title.length>120||typeof v.body!=="string"||v.body.length>12000)fail("Check article title, unique slug and content.");seen.add(v.slug);return {slug:v.slug,title:v.title.trim(),body:v.body,published:v.published===true,seo:cleanSeo(v.seo)};});}next.contentSeo=prior.contentSeo||{};next.sitemapExcluded=prior.sitemapExcluded||[];if(b.seo.contentSeo!==undefined){const input=b.seo.contentSeo;if(!input||typeof input!=="object"||Array.isArray(input))fail("Invalid content SEO.");const out={};for(const kind of ["category","collection"]){const entries=Object.entries(input[kind]||{});if(entries.length>200)fail("Too many SEO records.");const reserved=new Set();out[kind]=Object.fromEntries(entries.map(([id,value])=>{if(!id||id.length>180||["__proto__","constructor","prototype"].includes(id))fail("Invalid content identifier.");const v=cleanSeo(value);const old=prior.contentSeo?.[kind]?.[id];v.slugHistory=[...new Set([...(old?.slugHistory||[]),old?.urlSlug].filter(x=>x&&x!==v.urlSlug))].slice(-30);for(const slug of [v.urlSlug,...v.slugHistory].filter(Boolean)){if(reserved.has(slug))fail("Duplicate content URL slug.",409);reserved.add(slug);}return [id,v];}));}next.contentSeo=out;}if(b.seo.sitemapExcluded!==undefined){if(!Array.isArray(b.seo.sitemapExcluded)||b.seo.sitemapExcluded.length>1000||b.seo.sitemapExcluded.some(x=>typeof x!=="string"||x.length>240))fail("Invalid sitemap exclusions.");next.sitemapExcluded=[...new Set(b.seo.sitemapExcluded)];}s.brand.seo=next;return {version:++s.version};}
    if(action==="product"||!/^\d+$/.test(arg||""))fail("SEO page unavailable.",404);
    const p=s.products.find(p=>p.id===Number(arg));if(!p)fail("Product unavailable.",404);if(p.version!==b.version)stale();const nextSeo=cleanSeo(b.seo);if(nextSeo.urlSlug&&s.products.some(x=>x.id!==p.id&&(x.seo?.urlSlug===nextSeo.urlSlug||x.seo?.slugHistory?.includes(nextSeo.urlSlug))))fail("Product URL slug already reserved.",409);nextSeo.slugHistory=[...new Set([...(p.seo?.slugHistory||[]),p.seo?.urlSlug].filter(x=>x&&x!==nextSeo.urlSlug))].slice(-30);p.seo=nextSeo;return {version:++p.version};
  }
  if(section==="custom-domains")return merchantDomain(state,s,method,b,merchantPlanPaymentMethods(state,s));
  if (section === "templates") return merchantTemplates(state, s, method, b);
  if (section === "slug" && method === "PUT") {
    if (s.version !== b.version) stale();
    if (!validStoreSlug(b.slug)) fail("Choose a 3–60 character link using lowercase letters, numbers and hyphens.");
    if (!slugAvailable(state, b.slug, s.id)) fail("That store link is already reserved or in use.", 409);
    if (b.slug !== s.slug) {
      s.slugAliases = [...new Set([...(s.slugAliases || []), s.slug])].filter(alias => alias !== b.slug);
      s.slug = b.slug;
      s.brand.slug = b.slug;
      s.version++;
    }
    return { slug: s.slug, version: s.version };
  }
  if (section === "plans") {
    const plans = planPrices(state).filter(p=>tierPurchaseAllowed(s,p.name));
    if (method === "PUT") {
      if (!plans.some((p) => p.name !== "Trial" && p.name === b.name && p.fee !== null && p.fee === b.fee))
        fail("The plan fee has changed. Refresh and select an available plan.");
      assertPlanPurchaseAllowed(s,b.name);
      if(s.requestedPlan||s.requestedPayment)fail("Resolve the existing plan request first.",409);
      if(s.subscriptionPayments?.some(p=>["creating","pending","review"].includes(p.status)))fail("Resolve the existing subscription payment before submitting another.",409);if(s.subscriptionRenewal?.contract&&!["Cancelled","Ended"].includes(s.subscriptionRenewal.contract.status))fail("Resolve your recurring subscription before making a one-time payment.",409);
       const method = merchantPlanPaymentMethods(state,s).find((m) => m.kind === b.paymentMethod && m.enabled);
      if (!method || method.type==="api" || !text(b.paymentReference, 120) || b.paymentReference.trim().length < 4)
        fail("Select an enabled payment method and enter its transaction/reference number.");
      s.requestedPlan = b.name;
      s.requestedFee = b.fee;
      s.requestedPayment = { method: method.kind, label: method.label,
        reference: b.paymentReference.trim(), requestedAt: new Date().toISOString() };
    }
    return { plans:plans.map(p=>({...p,repeatPaymentBlocked:samePlanActive(s,p.name)})),currentPlan:{name:s.plan,expiresAt:s.expiresAt||null,trialActive:s.tierTrialActive===true},planSelectionRequired:s.planSelectionRequired===true,trialEligible:s.tierOnboarding===true&&s.planSelectionRequired===true&&!s.tierTrialUsed&&!s.plan,paymentMethods: merchantPlanPaymentMethods(state,s).filter((m) => m.enabled),
      requestedPlan: s.requestedPlan, requestedFee: s.requestedFee, requestedPayment: s.requestedPayment || null };
  }
  if (section === "settings" && method === "GET" && !active(s))
    return { renewalOnly: true, planSelectionRequired:s.planSelectionRequired===true, brand: { name: s.name, slug: s.slug }, plan: s.plan, expiresAt: s.expiresAt };
  if(section==="market-rules"&&method==="GET")return markets(s);
  if(section==="market-rules"&&method==="PUT"){if(b.enabled&&!deliveryMarketAllowed(state,s,b.country,{existing:true}))fail("Executive has not enabled this destination.",409);return saveMarket(s,b);}
  if(section==="market-commerce"&&method==="GET")return {allowedCountries:deliveryMarketOptions(state,s),products:s.products.map(({id,name,salePrice})=>({id,name,salePrice})),warehouses:warehouseList(s),payments:s.config.payments.map(({name,kind})=>({name,kind})),report:marketOrderReport(s),businessCountry:businessCountry(s)};
  if (section === "overview" && method === "GET") {
    const report = trafficReport(s);
    return { totalOrders: s.orders.length, products: s.products.map(({ id, name, stock }) => ({ id, name, stock })), current: report.current, maximum: report.maximum };
  }
  if (section === "traffic" && method === "GET") return trafficReport(s);
  if (section === "import-public" && method === "PUT") {
    if (b.brand?.slug !== s.slug || !Array.isArray(b.products) || !b.shipping || !Array.isArray(b.payments))
      fail("This published catalog belongs to a different store.");
    s.brand = { ...s.brand, ...b.brand, slug: s.slug };
    s.name = s.brand.name;
    s.products = b.products;
    state.nextProduct = s.products.reduce(
      (n, p) => Math.max(n, p.id + 1),
      state.nextProduct
    );
    s.config.shipping = b.shipping;
    if (b.newsletter) s.config.newsletter = b.newsletter;
    s.config.payments = [
      ...b.payments,
      ...s.config.payments.filter((p) => !b.payments.some((x) => x.name === p.name)).map((p) => ({ ...p, enabled: false }))
    ];
    s.version++;
    return;
  }
  if (section === "subscribers" && method === "GET")
    return (s.subscribers || []).map(({ email, used, joined }) => ({
      email,
      used,
      joined
    }));
  if(section==="campaign-report"&&method==="GET"){
    const from=query.get("from"),to=query.get("to"),code=query.get("code")?.trim().toUpperCase();
    for(const day of [from,to])if(day&&(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day))||dateKey(Date.parse(day))!==day))fail("Invalid campaign date.");
    if(from&&to&&from>to)fail("Start date must precede end date.");
    const inside=d=>(!from||d>=from)&&(!to||d<=to);
    const clicks=new Map();
    for(const [day,counts] of Object.entries(s.campaignClicks||{}))if(inside(day))for(const [key,count] of Object.entries(counts))clicks.set(key,(clicks.get(key)||0)+count);
    const orders=s.orders.filter(o=>inside(String(o.createdAt||"").slice(0,10)));
    const coupons=[...(s.config.coupons||[])];
    for(const key of clicks.keys())if(!coupons.some(c=>c.code===key))coupons.push({code:key,enabled:false});
    return campaignReport(orders,coupons).filter(r=>!code||r.code===code).map(r=>{
      const n=clicks.get(r.code)||0;
      return {...r,clicks:n,conversion:n?Math.round(10000*(r.redemptions-r.cancelled)/n)/100:null};
    });
  }
  if (section === "marketing" && method === "PUT") {
    if (b.version !== s.version) stale();
    if (!validCoupons(b.coupons) || !validMarketingPopup(b.popup)) fail("Check coupon and marketing popup settings.");
    if (b.popup.coupon && !b.coupons.some(c=>c.code===b.popup.coupon && c.enabled)) fail("Choose an enabled coupon or clear the advertised coupon.");
    if(b.discountPolicy!==undefined)s.config.discountPolicy=discountPolicy(b.discountPolicy);
    s.config.coupons = b.coupons.map(({code,enabled,kind,value,minimum,expires,starts="",maxDiscount=0,usageLimit=0,automatic=false,customerLimit=0,scope="all",targetProduct=null,targetCategory="",minimumQty=0,buyQty=1,getQty=1,giftProduct=null,segment="all"})=>({code,enabled,kind,value,minimum,expires,starts,maxDiscount,usageLimit,automatic,customerLimit,scope,targetProduct,targetCategory,minimumQty,buyQty,getQty,giftProduct,segment}));
    const {enabled,title,message,image,button,coupon,pages,frequency,designId=0,designMood="Auto",designMode=image?"image":"auto"} = b.popup;
    s.brand.homepage = {...s.brand.homepage, marketingPopup:{enabled,title,message,image,button,coupon,pages,frequency,designId,designMood,designMode,version:s.version+1}};
    return {version:++s.version};
  }
  if (section === "newsletter-rule" && method === "PUT") {
    if (b.version !== s.version) stale();
    if (!validOffer(b.rule) || b.rule.googleClientId || b.rule.googleOnly && !b.rule.googleEnabled) fail("Check newsletter rule.");
    s.config.newsletter = b.rule;
    return { version: ++s.version };
  }
  if (section === "access") return active(s) ? void 0 : { renewalOnly: true };
  if (section === "settings" && method === "GET")
    return {
      storefrontPublished:s.storefrontPublished!==false,
      brand: s.brand,
      config: s.config,
      version: s.version,
      googleConfigured: !!(folderGoogleClient() || state.googleClientId),
      adminEmail: s.email,
      id: s.id,
      plan: s.plan,
      expiresAt: s.expiresAt
    };
  if (method === "PUT" && ["settings", "brand"].includes(section)) {
    if (s.version !== b.version) stale();
    if (section === "brand") {
      if (!text(b.name, 100) || !text(b.browserTitle, 120) || !themes.some((t) => t.id === b.theme))
        fail("Check the store name, title and theme.");
      const links = b.socialLinks ?? s.brand.socialLinks ?? [];
      if (!Array.isArray(links) || links.length > 12 || links.some(
        (x) => !text(x?.label, 48) || !text(x.url, 2048) || !isHttps(x.url)
      ))
        fail("Enter a name and HTTPS URL for each social link.");
      const homepage={...(b.homepage??s.brand.homepage)};
      if(homepage.advancedStore!==undefined)homepage.advancedStore=cleanAdvancedStore(homepage.advancedStore);
      if(homepage.customerAuth!==undefined)homepage.customerAuth=cleanCustomerAuth(homepage.customerAuth);
      if(homepage?.layout!==undefined){if(typeof homepage.layout!=="string"||homepage.layout.length>48000)fail("Store layout exceeds 48,000 characters.");let layout;try{layout=JSON.parse(homepage.layout||"{}");}catch{fail("Invalid store layout.");}if(!layout||typeof layout!=="object"||Array.isArray(layout))fail("Invalid store layout.");if(Object.hasOwn(layout,"blocks")||Object.hasOwn(layout,"studio")||Object.hasOwn(layout,"pages")||Object.hasOwn(layout,"journey")||Object.hasOwn(layout,"canvas")){const normalized=readDesign(homepage.layout);layout.pages=normalized.pages;layout.blocks=normalized.blocks;layout.studio=normalized.studio;layout.tokens=normalized.tokens;layout.stylePresets=normalized.stylePresets;layout.journey=normalized.journey;if(normalized.canvas)layout.canvas=normalized.canvas;else delete layout.canvas;homepage.layout=JSON.stringify(layout);}}
      const video = b.promoVideo ?? s.brand.promoVideo ?? "";
      if (video && !(isHttps(video) && video.length <= 8192) && !(video.length <= 11184840 && /^data:video\/(mp4|webm);base64,[A-Za-z0-9+/]+=*$/.test(video)))
        fail("Choose an MP4 or WebM file or a public HTTPS video URL.");
      const oldLayout=s.brand.homepage?.layout||"{}";
      const oldDesign=readDesign(oldLayout);
      const nextDesign=homepage.layout===oldLayout?oldDesign:readDesign(homepage.layout);
      const canvasTemplate=nextDesign.canvas?.templateId;
      if(canvasTemplate&&canvasTemplate!==oldDesign.canvas?.templateId){
        const item=templateFor(state,canvasTemplate),fee=tierTemplateFee(state,s,item),license=s.templateLicenses?.[item.id];
        const existing=license?.status==="Approved"||s.lastTemplate===item.id&&!["Launch","Momentum","Scale","Apex"].includes(s.plan);
        if(item.published===false&&!existing)fail("This template is not published.",409);
        if(!tierTemplateVisible(state,s,item))fail("This template is not included in your plan.",403);
        if(fee!==0&&!existing)fail("Executive approval is required for this template.",409);
        if(fee===0&&!existing&&!(s.plan==="Apex"&&item.collection==="professional"))(s.templateLicenses??={})[item.id]={status:"Approved",fee:0,requestId:crypto.randomUUID(),grantedFree:true};
      }
      const priorLayout=homepage.layout!==undefined&&oldDesign!==nextDesign?JSON.stringify(oldDesign):null;
      if(priorLayout!==null&&priorLayout!==JSON.stringify(nextDesign)){
        const recovery=s.designRecovery||{revision:0,draft:null,library:[],versions:[]};
        const versions=[{at:new Date().toISOString(),...sparseDesign(oldDesign,priorLayout)},...(recovery.versions||[])].slice(0,10);
        // Apply the original limit to the expanded response, even for sparse versions.
        const size=v=>v.normalized===1&&Number.isSafeInteger(v.expandedLength)
          ? JSON.stringify({at:v.at,layout:null}).length-4+v.expandedLength : JSON.stringify(v).length;
        let bytes=1+versions.reduce((n,v)=>n+1+size(v),0);
        while(bytes>300000&&versions.length>1)bytes-=1+size(versions.pop());
        s.designRecovery={...recovery,revision:recovery.revision+1,versions};
      }
      s.name = b.name.trim();
      s.brand = {
        name: s.name,
        browserTitle: b.browserTitle,
        seo:{...cleanSeo(b.seo??s.brand.seo),contentSeo:s.brand.seo?.contentSeo||{},sitemapExcluded:s.brand.seo?.sitemapExcluded||[],redirects:s.brand.seo?.redirects||[],robotsRules:s.brand.seo?.robotsRules||"",analyticsId:s.brand.seo?.analyticsId||"",gtmId:s.brand.seo?.gtmId||"",gtmMode:s.brand.seo?.gtmMode||"off",searchConsoleClientId:s.brand.seo?.searchConsoleClientId||"",blog:s.brand.seo?.blog||[]},
        slug: s.slug,
        banner: b.banner,
        homepage,
        bannerSlides: b.bannerSlides ?? s.brand.bannerSlides ?? [],
        languages: b.languages ?? s.brand.languages,
        socialLinks: links,
        promoVideo: video,
        logo: b.logo,
        theme: b.theme
      };
    } else {
      const c = b.config, rate = c.shipping;
      const unique = (xs) => new Set(xs.map((x) => x.name.trim().toLowerCase())).size === xs.length;
      if (!validCityRates(rate) || !amount(rate.baseCharge) || !amount(rate.extraPerKg) || !(rate.includedWeight > 0) || !unique(c.couriers) || !unique(c.payments) || !c.couriers.some((x) => x.enabled && x.name === c.defaultShipper) || !c.payments.some((x) => x.enabled) || c.payments.some(
        (x) => !text(x.name, 64) || x.kind === "card" && x.enabled && !isHttps(x.url)
      ))
        fail(
          "Check rates, the default courier, payment names and hosted card link."
        );
      s.config = { ...c, newsletter: s.config.newsletter, coupons: s.config.coupons,discountPolicy:s.config.discountPolicy };
    }
    return { version: ++s.version };
  }
  if(section==="warehouses"){
    const locations=warehouseList(s);
    if(method==="GET")return {locations,products:s.products.filter(p=>p.productType!=="bundle").map(p=>({id:p.id,name:p.name,version:p.version,history:(p.inventoryHistory||[]).slice(-20),rows:p.variants?.length?p.variants.map(v=>({variantId:v.id,label:v.label,stock:v.stock,allocations:allocation(v)})):[{variantId:null,label:"Default",stock:p.stock,allocations:allocation(p)}]}))};
    if(method==="PUT"&&b.action==="create"){
      if(typeof b.name!=="string"||!b.name.trim()||b.name.length>80||locations.length>=20||locations.some(x=>x.name.toLowerCase()===b.name.trim().toLowerCase()))fail("Choose a unique warehouse name (maximum 20 locations).");
      (s.warehouses??=[]).push({id:crypto.randomUUID(),name:b.name.trim()});return {ok:true};
    }
    if(method==="PUT"&&b.action==="allocate"){
      if(!Array.isArray(b.rows)||!b.rows.length||b.rows.length>500)fail("Import 1–500 stock rows.");
      const seen=new Set(),changed=new Map();
      const products=new Map(s.products.map(p=>[p.id,p]));
      const edits=b.rows.map((entry,i)=>{
        const p=products.get(entry?.productId),line="CSV row "+(i+2);
        if(!p||p.productType==="bundle"||entry.version!==p.version)fail(line+" has an unknown product or an outdated version.",409);
        const row=variantFor(p,entry.variantId)||p;
        if(seen.has(row))fail(line+" repeats a product or variant.");
        seen.add(row);
        const map=entry.allocations;
        if(!map||typeof map!=="object"||Array.isArray(map)||Object.keys(map).length!==locations.length)fail(line+" must include all warehouse columns.");
        let sum=0,dirty=false;
        for(const {id} of locations){
          if(!Object.hasOwn(map,id)||!Number.isSafeInteger(map[id])||map[id]<0)fail(line+" has an invalid allocation.");
          sum+=map[id];
          if(map[id] !== (allocation(row)[id]??0))dirty=true;
        }
        if(!Number.isSafeInteger(sum)||sum!==row.stock)fail(line+" must preserve total stock.",409);
        return {p,row,map,dirty};
      });
      for(const {p,row,map,dirty} of edits){
        if(!dirty)continue;
        const prior=allocation(row);
        (p.inventoryHistory??=[]).push({at:new Date().toISOString(),reason:"Warehouse CSV allocation",delta:0,before:p.stock,after:p.stock,reference:row===p?"Default":row.id,from:{...prior},to:{...map}});
        p.inventoryHistory=p.inventoryHistory.slice(-500);
        row.warehouseStock={...map};
        changed.set(p.id,p);
      }
      for(const p of changed.values())p.version++;
      return {updated:changed.size};
    }
    if(method==="PUT"&&b.action==="transfer"){
      const p=s.products.find(x=>x.id===b.productId);
      if(!p||p.productType==="bundle"||p.version!==b.version)stale();
      const row=variantFor(p,b.variantId)||p;
      if(!locations.some(x=>x.id===b.from)||!locations.some(x=>x.id===b.to)||b.from===b.to||!Number.isSafeInteger(b.quantity)||b.quantity<1)fail("Check transfer details.");
      const map={...allocation(row)};if((map[b.from]||0)<b.quantity)fail("Insufficient source warehouse stock.",409);
      map[b.from]-=b.quantity;map[b.to]=(map[b.to]||0)+b.quantity;row.warehouseStock=map;p.version++;
      (p.inventoryHistory??=[]).push({at:new Date().toISOString(),reason:"Warehouse transfer "+b.from+" → "+b.to,before:p.stock,after:p.stock,delta:0,reference:String(b.quantity)});p.inventoryHistory=p.inventoryHistory.slice(-500);
      return {ok:true};
    }
    fail("Invalid warehouse operation.");
  }
  if (section === "products" && arg === "bulk" && method === "POST") {
    if (!Array.isArray(b.rows) || !b.rows.length || b.rows.length > 100 || !["create","update"].includes(b.mode)) fail("Choose 1–100 products.");
    const seen = new Set();
    return b.rows.map((row,i)=>{
      try {
        if (!row || typeof row !== "object") fail("Invalid product.");
        if (b.mode === "create") {
          const allowed = ["name","description","category","price","stock","sku","costPrice","lowStockThreshold","weightKg","shippingCharge","netQuantity","netUnit","variants","variantOptionName","variantPlaceholder","defaultVariantId","barcode","published","tags"];
          const data = Object.fromEntries(allowed.filter(k=>Object.hasOwn(row,k)).map(k=>[k,row[k]]));
          return product(s,state,0,{...data,promoKind:"None",promoValue:0,promoLabel:"",imageUrl:""},"POST",query);
        }
        if (!Number.isSafeInteger(row.id) || seen.has(row.id)) fail("Invalid or repeated product ID.");
        seen.add(row.id);
        const current=s.products.find(p=>p.id===row.id);
        if (!current) fail("Product unavailable.",404);
        if (!row.changes || typeof row.changes !== "object") fail("Missing changes.");
        const allowed=["price","costPrice","stock","category","lowStockThreshold","published","barcode","tags","addTags","removeTags"];
        if (!Object.keys(row.changes).length || Object.keys(row.changes).some(k=>!allowed.includes(k))) fail("Unsupported bulk field.");
        if (current.variants?.length && Object.hasOwn(row.changes,"stock")) fail("Edit variant stock individually.");
        const {addTags,removeTags,...changes}=row.changes;
        if (Object.hasOwn(row.changes,"addTags") || Object.hasOwn(row.changes,"removeTags")) {
          if (Object.hasOwn(changes,"tags")) fail("Choose a tag operation or replace tags, not both.");
          const added = Object.hasOwn(row.changes,"addTags") ? normalizeProductTags(addTags) : [];
          const removed = new Set((Object.hasOwn(row.changes,"removeTags") ? normalizeProductTags(removeTags) : []).map(productTagKey));
          if (!added.length && !removed.size) fail("Enter at least one product tag.");
          changes.tags = normalizeProductTags([...(current.tags || []),...added].filter(tag=>!removed.has(productTagKey(tag))));
        }
        return product(s,state,row.id,{...current,...changes,version:row.version},"PUT",query);
      } catch(e) { fail("Row "+(i+1)+": "+e.message,e.status||400); }
    });
  }
  if (section === "products")
    return product(s, state, Number(arg), b, method, query);
  if(section==="customers"&&method==="PUT"&&arg==="contact"){
    // CRM overrides are local to this shop. Original orders and login identities stay unchanged.
    // A contact edit needs membership and the current revision, not every
    // customer's sorted order history. Never trust an orphaned override.
    if(typeof b.id!=="string" || !s.orders.some(o=>crmCustomerKey(o)===b.id))
      fail("Customer unavailable.",404);
    const revision=s.crmContacts?.[b.id]?.contactRevision ?? 0;
    if(b.revision!==revision)stale();
    if(!text(b.name,160)||!text(b.city,160)||!text(b.phone,32)||!/^\+?[0-9 ()-]+$/.test(b.phone.trim())||b.phone.replace(/\D/g,"").length<7)fail("Check contact name, phone and city.");
    const contact={name:b.name.trim(),phone:b.phone.trim(),city:b.city.trim(),contactRevision:revision+1};
    (s.crmContacts??={})[b.id]=contact;
    return contact;
  }
  if(section==="customers"&&method==="PUT"&&arg==="tags"){
    if(typeof b.id!=="string"||!Array.isArray(b.tags)||b.tags.length>12||b.tags.some(t=>!text(t,40)))fail("Enter up to 12 tags.");
    const rows=route(state,["admin","customers"],query,"GET",{},s);
    const customer=rows.find(c=>c.id===b.id);
    if(!customer)fail("Customer unavailable.",404);
    if(Object.hasOwn(b,"expectedTags")&&JSON.stringify(b.expectedTags)!==JSON.stringify(customer.tags))stale();
    s.customerTags??={};s.customerTags[b.id]=[...new Set(b.tags.map(t=>t.trim()))];return {tags:s.customerTags[b.id]};
  }
  if(section==="abandoned"&&method==="GET")return (s.abandonedCheckouts||[]).filter(r=>!s.orders.some(o=>o.requestId===r.id)&&Date.now()-Date.parse(r.updatedAt)>=1800000&&Date.now()-Date.parse(r.updatedAt)<30*86400000);
  if(section==="gift-cards"){
    s.giftCards??=[];
    if(method==="GET"){
      if(arg){const card=s.giftCards.find(r=>r.id===arg);if(!card)fail("Gift card unavailable.",404);return {...card,last4:card.code.slice(-4)};}
      return s.giftCards.map(({code,...r})=>({...r,last4:code.slice(-4)}));
    }
    if(method==="POST"&&!arg){
      if(!text(b.requestId,80)||!Number.isFinite(b.value)||b.value<=0||b.value>1000000||Math.round(b.value*100)/100!==b.value)fail("Enter a valid gift card amount.");
      const old=s.giftCards.find(r=>r.id===b.requestId);if(old)return old;
      if(s.giftCards.length>=500)fail("Gift card limit reached.",409);
      const input=b.design??{};
      if(!input||typeof input!=="object"||Array.isArray(input))fail("Invalid gift card design.");
      const design={theme:input.theme??"aurora",logoPosition:input.logoPosition??"top-right",customerName:input.customerName??"",securityCode:input.securityCode??""};
      if(!["aurora","emerald","gold","rose","ice","silver","sunset","ocean","mint","violet","black-sleek","white-pearl","red-ruby","blue-sapphire"].includes(design.theme)||!["top-left","top-center","top-right","bottom-left","bottom-right","hidden"].includes(design.logoPosition)||typeof design.customerName!=="string"||design.customerName.length>70||typeof design.securityCode!=="string"||!/^\d{0,4}$/.test(design.securityCode))fail("Invalid gift card design.");
      const expires=b.expires??"";
      if(typeof expires!=="string"||expires&&(!/^\d{4}-\d{2}-\d{2}$/.test(expires)||!Number.isFinite(Date.parse(expires))||dateKey(Date.parse(expires))!==expires||expires<dateKey(Date.now())))fail("Choose today or a future expiry date (UTC).");
      const card={id:b.requestId,...(expires?{expires}:{}),code:freshId().replace(/-/g,"").toUpperCase(),value:b.value,balance:b.value,enabled:true,createdAt:new Date().toISOString(),design};
      s.giftCards.push(card);return card;
    }
    if(method==="PATCH"&&arg){const card=s.giftCards.find(r=>r.id===arg);if(!card||typeof b.enabled!=="boolean")fail("Gift card unavailable.",404);card.enabled=b.enabled;return {enabled:card.enabled};}
    fail("Unavailable.",404);
  }
  if (section === "customers" && method === "GET" && !arg) {
    // Guest checkout contacts are not verified account identities. Aggregate by
    // normalized contact number for the merchant's CRM, never for authorization.
    const customers = new Map();
    for (const o of s.orders) {
      const key = crmCustomerKey(o);
      let c = customers.get(key);
      if (!c) {
        c = { id:key, name:o.customerName || "", phone:o.phone || "", city:o.city || "", lastOrderAt:o.createdAt,
          orderCount:0, cancelledCount:0, nonCancelledOrderValue:0, orders:[] };
        customers.set(key,c);
      }
      if (Date.parse(o.createdAt)>Date.parse(c.lastOrderAt)) {
        c.name=o.customerName || ""; c.phone=o.phone || ""; c.city=o.city || ""; c.lastOrderAt=o.createdAt;
      }
      c.orderCount++;
      if(o.status==="Cancelled")c.cancelledCount++;
      else c.nonCancelledOrderValue+=Math.round(Number(o.total||0)*100);
      c.orders.push({id:o.id,createdAt:o.createdAt,status:o.status,total:o.total});
    }
    return [...customers.values()].map(c=>({...c,contactRevision:0,...s.crmContacts?.[c.id],tags:s.customerTags?.[c.id]||[],nonCancelledOrderValue:c.nonCancelledOrderValue/100,orders:c.orders.sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt))})).sort((a,b)=>Date.parse(b.lastOrderAt)-Date.parse(a.lastOrderAt));
  }
  if(section==="draft-orders"){
    s.draftOrders??=[];
    if(method==="GET"&&!arg)return s.draftOrders;
    if(method==="POST"&&!arg){
      const input=manualOrderInput(b);
      const prior=s.draftOrders.find(x=>x.id===input.requestId);if(prior)return prior;
      if(s.draftOrders.length>=200)fail("Remove old drafts before adding more.",409);
      const draft={id:input.requestId,input,version:1,createdAt:new Date().toISOString()};
      s.draftOrders.unshift(draft);return draft;
    }
    const draft=s.draftOrders.find(x=>x.id===arg);
    if(!draft&&method==="POST"&&action==="finalize"){const prior=s.orders.find(o=>o.requestId===arg&&o.source==="Manual");if(prior)return prior;}
    if(!draft)fail("Draft unavailable.",404);
    if(method==="DELETE"){s.draftOrders=s.draftOrders.filter(x=>x.id!==arg);return;}
    if(method==="PUT"){
      if(b.version!==draft.version)stale();
      draft.input=manualOrderInput({...b,requestId:draft.id});draft.version++;return draft;
    }
    if(method==="POST"&&action==="finalize"){
      if(b.version!==draft.version)stale();
      const placed=checkout(s,state,{...draft.input,expectedTotal:b.expectedTotal,source:"Manual"});
      s.draftOrders=s.draftOrders.filter(x=>x.id!==arg);return placed;
    }
    fail("Unavailable.",404);
  }
  if (section === "orders") {
    if(!arg&&method==="POST")return checkout(s,state,{...manualOrderInput(b),source:"Manual"});
    if(arg==="bulk"&&method==="POST"){
      if(!Array.isArray(b.ids)||!b.ids.length||b.ids.length>50||new Set(b.ids).size!==b.ids.length||!["Confirmed","Processing","Shipped","Delivered"].includes(b.status))fail("Check bulk order selection.");
      const rows=b.ids.map(id=>s.orders.find(o=>o.id===id));
      if(rows.some(o=>!o||o.pos||o.status==="Cancelled"||o.returns?.some(r=>r.status!=="Rejected")))fail("Bulk update contains unavailable orders.",409);
      for(const o of rows)requireFraudRelease(o);
      const sequence=["Pending","Confirmed","Processing","Shipped","Delivered"];
      if(rows.some(o=>sequence.indexOf(o.status)>sequence.indexOf(b.status)))fail("Bulk updates cannot move orders backwards.",409);
      for(const o of rows){o.status=b.status;o.updatedAt=new Date().toISOString();}
      return {updated:rows.length};
    }
    if (!arg) return s.orders;
    const o = s.orders.find((x) => x.id === Number(arg));
    if (!o) fail("Order unavailable.", 404);
    if (method === "GET") return o;
    if(o.pos)fail("Manage this retail order in Point of Sale.",409);
    if((action==="status"&&b.status!=="Cancelled")||["tracking","digital-fulfilled"].includes(action))requireFraudRelease(o);
    if(action==="edit"&&method==="PATCH"){
      if(o.b2b)fail("Wholesale quote orders cannot be edited. Cancel and request a replacement quotation.",409);
      if(!["Pending","Confirmed","Processing"].includes(o.status)||o.paymentVerified||o.refunds?.length||o.returns?.length||!["Unbooked","Not required"].includes(o.booking)||o.digitalFulfilled)fail("Order cannot be edited after payment verification, shipment or return activity.",409);
      if((o.updatedAt||o.createdAt)!==b.revision)stale();
      if(!text(b.customerName,160)||!text(b.phone,32)||!text(b.address,600)||!text(b.city,160))fail("Check delivery details.");
      if(Array.isArray(b.items)){
        if(!o.isCod||o.couponDiscount||o.newsletterDiscount)fail("Item editing is available for undiscounted COD orders only; use replacement orders otherwise.",409);
        if(!Number.isFinite(b.expectedTotal)||b.expectedTotal<0)fail("Review updated total.");
        const input=manualOrderInput({...b,requestId:freshId(),paymentMethod:o.paymentMethod,paymentReference:o.paymentReference});input.country=o.country||"PK";input.fulfillment=o.fulfillment||"delivery";
        // Restore original reservations, then run the same authoritative checkout.
        // Any failure rolls back the entire workspace transaction.
        for(const item of o.items){
          const restore=(id,variantId,qty,used)=>{
            const p=s.products.find(p=>p.id===id);
            if(!p||p.productType==="bundle"||!Number.isSafeInteger(qty)||qty<1||!Number.isSafeInteger(p.stock+qty))fail("Original inventory needs manual review.",409);
            const v=variantFor(p,variantId);restoreWarehouse(v||p,qty,used);if(v)v.stock+=qty;
            inventoryMovement(p,p.stock,p.stock+qty,"Order edit release",String(o.id));p.stock+=qty;p.version=(p.version||0)+1;
          };
          if(item.bundleComponents){for(const c of item.bundleComponents)restore(c.productId,null,c.quantity,c.warehouses);}
          else restore(item.productId??item.id,item.variantId,item.quantity,item.warehouses);
        }
        refreshBundles(s);
        const replacement=checkout(s,state,{...input,source:o.source||"Manual",socialAttribution:o.socialAttribution});
        s.orders=s.orders.filter(row=>row!==replacement);
        if(s.reportCosts){s.reportCosts[String(o.id)]=s.reportCosts[String(replacement.id)];delete s.reportCosts[String(replacement.id)];}
        for(const k of ["items","subtotal","shipping","tax","total","weightKg","courier","booking","expectedTotal"])o[k]=replacement[k];
        o.city=input.city;
      }else if(String(b.city).trim().toLowerCase()!==String(o.city).trim().toLowerCase())fail("Use item editing to recalculate shipping or create a replacement order.",409);
      o.customerName=b.customerName.trim();o.phone=b.phone.trim();o.address=b.address.trim();
      rescreenOrder(s,o);o.updatedAt=new Date().toISOString();return o;
    }
    if(action==="returns"&&method==="POST"){
      if(!text(b.requestId,80)||!text(b.reason,500)||!["Shipped","Delivered"].includes(o.status))fail("Returns require a shipped or delivered order and a reason.");
      o.returns??=[];
      const prior=o.returns.find(r=>r.id===b.requestId);if(prior)return prior;
      if(o.returns.length>=100||!Number.isSafeInteger(b.line)||!o.items[b.line]||!Number.isSafeInteger(b.quantity)||b.quantity<1)fail("Check return item and quantity.");
      const item=o.items[b.line];
      if(item.productType==="digital")fail("Digital items are not eligible for physical return.");
      const reserved=o.returns.filter(r=>r.line===b.line&&r.status!=="Rejected").reduce((n,r)=>n+r.quantity,0);
      if(reserved+b.quantity>item.quantity)fail("Return quantity exceeds remaining order quantity.",409);
      const record={id:b.requestId,line:b.line,productName:item.productName,quantity:b.quantity,reason:b.reason.trim(),status:"Requested",createdAt:new Date().toISOString()};
      o.returns.push(record);return record;
    }
    if(action==="returns"&&method==="PATCH"){
      const r=o.returns?.find(r=>r.id===b.returnId);
      if(!r)fail("Return unavailable.",404);
      if(r.status===b.status)return r;
      if(!({Requested:["Approved","Rejected"],Approved:["Received","Rejected"]}[r.status]||[]).includes(b.status))fail("Invalid return transition.",409);
      if(b.status==="Received"){
        if(o.status==="Cancelled")fail("Cancelled order stock must not be restored again.",409);
        if(typeof b.restock!=="boolean")fail("Choose whether received goods are resalable.");
        if(b.restock){
          const item=o.items[r.line];
          const restore=(id,variantId,qty)=>{
            const p=s.products.find(p=>p.id===id);
            if(!p||p.productType==="bundle"||p.productType==="digital"||!Number.isSafeInteger(qty)||qty<1||!Number.isSafeInteger(p.stock+qty))fail("Review returned product inventory manually.",409);
            const v=variantFor(p,variantId);
            // Returned goods enter Main warehouse after physical inspection.
            restoreWarehouse(v||p,qty);
            if(v)v.stock+=qty;
            inventoryMovement(p,p.stock,p.stock+qty,"Return",String(o.id)+"/"+r.id);
            p.stock+=qty;p.version=(p.version||0)+1;
          };
          if(item.bundleComponents){for(const c of item.bundleComponents)restore(c.productId,null,c.quantity/item.quantity*r.quantity);}
          else restore(item.productId??item.id,item.variantId,r.quantity);
          refreshBundles(s);r.restocked=true;
        }else r.restocked=false;
      }
      r.status=b.status;r.updatedAt=new Date().toISOString();return r;
    }
    if(action==="refunds"&&method==="POST"){
      if(o.gatewayPayment)fail("Provider refund verification is not yet available for this gateway order.",409);
      if(!text(b.requestId,80)||!text(b.reference,120)||!text(b.reason,500)||b.confirmed!==true)fail("Confirm an externally completed refund and enter its reference and reason.");
      if(o.giftCardId)fail("Gift card orders require separate balance reconciliation; cash refunds are disabled.",409);
      o.refunds??=[];
      const prior=o.refunds.find(r=>r.id===b.requestId);if(prior)return prior;
      if(o.refunds.length>=100||(!o.isCod&&!o.paymentVerified)||(o.isCod&&o.status!=="Delivered"&&b.codCollected!==true))fail("Confirm payment was received before recording a refund.");
      const value=cents(b.amount);
      if(!Number.isFinite(b.amount)||b.amount<=0||!Number.isSafeInteger(value)||Math.abs(b.amount-value/100)>1e-8||value+o.refunds.reduce((n,r)=>n+cents(r.amount),0)>cents(o.total))fail("Refund exceeds remaining paid order total.",409);
      if(o.refunds.some(r=>r.reference===b.reference.trim()))fail("Refund reference already recorded.",409);
      const record={id:b.requestId,amount:value/100,reference:b.reference.trim(),reason:b.reason.trim(),createdAt:new Date().toISOString(),status:"Recorded"};
      o.refunds.push(record);return record;
    }
    if (action === "status" && [
      "Pending",
      "Confirmed",
      "Processing",
      "Shipped",
      "Delivered",
      "Cancelled"
    ].includes(b.status))
      {
      // Cancellation is terminal. Legacy cancelled orders are deliberately not
      // replayed: their stock may already have been corrected manually.
      if (o.status === "Cancelled") {
        if (b.status !== "Cancelled") fail("Cancelled orders cannot be reopened. Create a new order instead.", 409);
        return;
      }
      if (b.status === "Cancelled") {
        if(o.gatewayPayment)fail("Gateway order cancellation requires verified refund handling.",409);
        if(o.returns?.some(r=>r.status!=="Rejected"))fail("Resolve returns separately; cancellation could restore stock twice.",409);
        const quantities = new Map(), allocations = new Map();
        function recordAllocation(key,qty,used){const list=allocations.get(key)||[];list.push(...(used||[{warehouseId:"main",quantity:qty}]));allocations.set(key,list);}
        for (const item of o.items || []) {
          if(item.bundleComponents){for(const i of item.bundleComponents){const key=JSON.stringify([i.productId,null]);quantities.set(key,(quantities.get(key)||0)+i.quantity);recordAllocation(key,i.quantity,i.warehouses);}continue;}
          const id = item.productId ?? item.id;
          if (!Number.isSafeInteger(id) || !Number.isSafeInteger(item.quantity) || item.quantity <= 0)
            fail("Order inventory needs manual review before cancellation.", 409);
          const key = JSON.stringify([id,item.variantId || null]);
          quantities.set(key, (quantities.get(key) || 0) + item.quantity);
          recordAllocation(key,item.quantity,item.warehouses);
        }
        const restored = [], missing = [];
        for (const [key, quantity] of quantities) {
          const [id, variantId] = JSON.parse(key);
          const p = s.products.find(row => row.id === id);
          if (!p) { missing.push({productId:id,quantity}); continue; }
          if (!Number.isSafeInteger(p.stock) || p.stock < 0 || !Number.isSafeInteger(p.stock + quantity))
            fail("Product inventory needs manual review before cancellation.",409);
          const v = variantFor(p, variantId);
          restoreWarehouse(v||p,quantity,allocations.get(key));
          if (v) v.stock += quantity;
          inventoryMovement(p, p.stock, p.stock + quantity, "Cancellation", String(o.id) + (v ? " / " + v.label : ""));
          p.stock += quantity;
          p.version = (p.version || 0) + 1;
          restored.push({productId:id,quantity,...(variantId ? {variantId} : {})});
        }
        refreshBundles(s);
        if(o.giftCardId&&o.giftCardAmount){const card=s.giftCards?.find(c=>c.id===o.giftCardId);if(!card)fail("Gift card requires manual review.",409);card.balance=(cents(card.balance)+cents(o.giftCardAmount))/100;o.giftCardRestoredAt=new Date().toISOString();}
        o.inventoryRestoredAt = new Date().toISOString();
        o.inventoryRestored = restored;
        o.inventoryRestoreMissing = missing;
      }
      o.status = b.status;
    }
    else if(action==="digital-fulfilled" && o.status!=="Cancelled" && o.paymentVerified && o.items.some(i=>i.productType==="digital")) {o.digitalFulfilled=true;o.digitalFulfilledAt=new Date().toISOString();}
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
export {
  planPrices,planExpiry,planPaymentMethods,
  active,
  checkout,
  addExecutive,
  executiveEmails,
  executiveRoute,
  googleEmail,
  hash,
  newExecutive,
  publicRequest,
  route,
  seed,
  store
};
// Trusted authenticated POS only. Uses the same inventory allocation,
// reservations, bundle refresh and cost snapshot as the commerce engine.
export function posStock(s,p,v,warehouse){
 if(!p||p.productType==="digital")return 0;
 if(p.productType==="bundle")return Math.min(availableStock(s,p),...(p.bundleItems||[]).map(i=>{const child=s.products.find(x=>x.id===i.productId);return child&&!child.variants?.length&&child.productType!=="bundle"&&child.productType!=="digital"?Math.floor(posStock(s,child,null,warehouse)/i.quantity):0;}));
 return Math.max(0,Math.min(availableStock(s,p,v),allocation(v||p)[warehouse]||0));
}
export function posItems(s,requested,warehouse,commit=false,reference=""){
 const seen=new Set();if(!Array.isArray(requested)||!requested.length||requested.length>100)fail("Add between 1 and 100 retail lines.");
 // Check aggregate demand, including overlapping bundle components, before writing.
 const demand=new Map(),add=(p,v,qty)=>{const key=JSON.stringify([p.id,v?.id||null]),old=demand.get(key);demand.set(key,{p,v,qty:(old?.qty||0)+qty});};
 const items=requested.map(i=>{
  const p=s.products.find(x=>x.id===i.productId);if(!p||p.productType==="digital"||!Number.isSafeInteger(i.quantity)||i.quantity<1||i.quantity>10000)fail("Invalid retail item.",409);
  const v=variantFor(p,i.variantId),key=JSON.stringify([p.id,v?.id||null]);if(seen.has(key))fail("Combine duplicate retail lines.");seen.add(key);
  if(posStock(s,p,v,warehouse)<i.quantity)fail("Retail warehouse stock changed.",409);
  const bundleComponents=p.productType==="bundle"?p.bundleItems.map(x=>{const child=s.products.find(y=>y.id===x.productId),quantity=x.quantity*i.quantity;if(!child||child.variants?.length||child.productType==="digital"||child.productType==="bundle")fail("Invalid bundle.",409);add(child,null,quantity);return {productId:child.id,quantity,warehouses:[{warehouseId:warehouse,quantity}]};}):null;
  if(!bundleComponents)add(p,v,i.quantity);
  if(!Number.isFinite(p.salePrice)||p.salePrice<0)fail("Invalid retail price.");
  return {id:p.id,productId:p.id,productName:p.name+(v?" / "+v.label:""),productType:p.productType||"physical",...(v?{variantId:v.id,variantLabel:v.label,sku:v.sku}:{}),quantity:i.quantity,unitPrice:p.salePrice,listPrice:Math.max(p.price||0,p.salePrice),weightKg:p.weightKg||0,...(bundleComponents?{bundleComponents}:{warehouses:[{warehouseId:warehouse,quantity:i.quantity}]})};
 });
 for(const {p,v,qty} of demand.values())if(posStock(s,p,v,warehouse)<qty)fail("Combined retail demand exceeds warehouse stock.",409);
 if(commit){for(const {p,v,qty} of demand.values()){takeWarehouse(v||p,qty,[warehouse]);if(v)v.stock-=qty;inventoryMovement(p,p.stock,p.stock-qty,"POS sale",reference);p.stock-=qty;p.version=(p.version||0)+1;}refreshBundles(s);}
 return items;
}
export function posRestore(s,item,quantity,warehouse,reference){
 const parts=item.bundleComponents?item.bundleComponents.map(x=>({productId:x.productId,quantity:x.quantity/item.quantity*quantity})): [{productId:item.productId,variantId:item.variantId,quantity}];
 for(const x of parts){const p=s.products.find(y=>y.id===x.productId);if(!p||p.productType==="bundle"||p.productType==="digital"||!Number.isSafeInteger(x.quantity)||x.quantity<1||!Number.isSafeInteger(p.stock+x.quantity))fail("Original retail inventory requires manual review.",409);const v=variantFor(p,x.variantId);restoreWarehouse(v||p,x.quantity,[{warehouseId:warehouse,quantity:x.quantity}]);if(v)v.stock+=x.quantity;inventoryMovement(p,p.stock,p.stock+x.quantity,"POS return",reference);p.stock+=x.quantity;p.version=(p.version||0)+1;}
 refreshBundles(s);
}
export function posOrderNumber(s,id,at){let journey;try{journey=JSON.parse(s.brand.homepage?.layout||"{}").journey;}catch{}return formatOrderNumber(id,at,readJourney(journey).number);}
