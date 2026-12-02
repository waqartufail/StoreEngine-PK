// City rates are opt-in; legacy stores retain their original shipment rule.
export function normalizeCity(value) {
  return typeof value === "string" ? value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase() : "";
}
export function validCityRates(rate) {
  if (!rate || typeof rate !== "object") return false;
  if (rate.homeCity == null || rate.homeCity === "") return true;
  if (typeof rate.homeCity !== "string" || rate.homeCity.length > 100 || !normalizeCity(rate.homeCity)) return false;
  const amount = n => Number.isFinite(n) && n >= 0 && n <= 10000000 && Math.round(n * 100) / 100 === n;
  return amount(rate.homeCityCharge) && amount(rate.outCityCharge) && rate.outCityCharge >= rate.homeCityCharge;
}
export function shippingCents(rate, grams, highestProductCents, city) {
  const home = normalizeCity(rate.homeCity);
  const base = home && validCityRates(rate)
    ? Math.round((normalizeCity(city) === home ? rate.homeCityCharge : rate.outCityCharge) * 100)
    : highestProductCents || Math.round(rate.baseCharge * 100);
  return base + Math.max(0, Math.ceil((grams - Math.round(rate.includedWeight * 1000)) / 1000)) * Math.round(rate.extraPerKg * 100);
}
