import {validPromotion,promotionAmount} from "../../checkout-service/promotionRules.mjs";
// Coupon rules remain private. Only quotes for submitted codes are public.
export function normalizeCoupon(value) {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}
export function validCoupons(rows) {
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
export function couponDiscount(rows, code, subtotal, now = Date.now(), lines = [{productId:null,quantity:1,unitCents:subtotal}]) {
  const row = (Array.isArray(rows) ? rows : []).find(r=>r.code === normalizeCoupon(code) && r.enabled);
  if (!row || !validCoupons([row]) || !Number.isSafeInteger(subtotal) || subtotal <= 0 ||
      subtotal < Math.round(row.minimum*100) || (row.starts&&now<Date.parse(row.starts+"T00:00:00+05:00")) ||
      (row.expires && now >= Date.parse(row.expires + "T19:00:00Z"))) return null;
  return promotionAmount(row,subtotal,lines);
}
export function validMarketingPopup(row) {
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
