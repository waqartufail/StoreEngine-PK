export const productTagKey = value => value.trim().replace(/\s+/g, " ").toLowerCase();

function invalidTags() {
  throw Object.assign(new Error("Enter up to 20 product tags, each 1–48 characters without commas."), {status:400});
}

export function normalizeProductTags(values) {
  if (!Array.isArray(values) || values.length > 100) invalidTags();
  const result = new Map();
  for (const value of values) {
    if (typeof value !== "string" || /[,\p{Cc}]/u.test(value)) invalidTags();
    const label = value.trim().replace(/\s+/g, " ");
    if (!label || label.length > 48) invalidTags();
    const key = productTagKey(label);
    if (!result.has(key)) result.set(key, label);
    if (result.size > 20) invalidTags();
  }
  return [...result.values()];
}

export const parseProductTags = input => normalizeProductTags(input.split(",").map(value=>value.trim()).filter(Boolean));

export function productTagChoices(products) {
  const choices = new Map();
  for (const product of products) {
    for (const tag of product.tags || []) {
      const key = productTagKey(tag);
      if (!choices.has(key)) choices.set(key, tag);
    }
  }
  return [...choices.values()].sort((a,b)=>a.localeCompare(b));
}
