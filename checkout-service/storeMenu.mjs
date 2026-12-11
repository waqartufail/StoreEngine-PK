import {colorModes,gradientDirections,cleanAppearance,paletteTokens,headerTokens,luma,cleanEffect} from "./canvasAppearance.mjs";
// One menu format is shared by the Admin editor and the live / exported store.
// The platform already persists this JSON in brand.homepage.menu.
export const menuStyles = {
  bar: "Classic bar",
  pills: "Rounded tabs",
  tiles: "Tile grid",
  glass: "Frosted glass",
  editorial: "Editorial serif",
  outline: "Outline buttons",
  contrast: "High contrast",
  compact: "Collapsible menu",
};
export const menuPlacements = { top: "Top bar", left: "Left sidebar" };
export const menuAlignments = { left: "Left", center: "Center", right: "Right" };
export const menuDensities = { regular: "Regular", tight: "Compact", roomy: "Spacious" };
export const bagDisplayOptions = { text: "Text only", icon: "Icon only", both: "Icon + Text" };
export const menuDestinations = {
  home: "Store home",
  catalog: "All products",
  category: "Category",
  product: "Product detail",
  page: "Custom page",
  external: "External HTTPS website",
  group: "Dropdown group",
};

export const menuColorModes={theme:colorModes.theme,header:"Match header",solid:colorModes.solid,gradient:colorModes.gradient};
export const menuGradientDirections=gradientDirections;
export const readMenuAppearance=raw=>cleanAppearance(raw,{},menuColorModes);
export function menuAppearanceStyle(raw,header){
  const a=readMenuAppearance(raw);
  const {fill,ink}=a.mode==="header"?headerTokens(header):paletteTokens(a);
  const mixed=a.mode==="gradient"&&(luma(a.start)>=146)!==(luma(a.end)>=146);
  if(a.mode==="theme")return a.text?{"--bz-menu-ink":a.text}:undefined;
  return {"--bz-menu-fill":a.mode==="header"?fill||"var(--glass-fill,var(--surface))":fill,
    "--bz-menu-ink":a.text||ink||"var(--ink)",
    ...(mixed?{"--bz-menu-chip":luma(a.text||ink)>=146?"#211832":"#fff"}:{})};
}
export const blankMenuItem = (kind = "catalog") => ({
  label: kind === "group" ? "More" : "New link",
  kind,
  value: "",
  ...(kind === "group" ? { children: [] } : {}),
});

export function readStoreMenu(raw) {
  let saved = raw;
  try { if (typeof raw === "string") saved = JSON.parse(raw); }
  catch { saved = null; }
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) saved = {};
  const itemList = (list, nested = false) =>
    (Array.isArray(list) ? list : []).filter(item =>
      item && typeof item.label === "string" && typeof item.value === "string" &&
      Object.hasOwn(menuDestinations, item.kind) && (!nested || item.kind !== "group")
    ).slice(0, 20).map(item => ({
      label: item.label.slice(0, 60), kind: item.kind, value: item.value.slice(0, 2048),
      ...(item.kind === "group" && !nested ? { children: itemList(item.children, true) } : {}),
    }));
  const choose = (dictionary, selected, fallback) => Object.hasOwn(dictionary, selected) ? selected : fallback;
  return {
    enabled: saved.enabled === true,
    ...(saved.fullCatalog===true?{fullCatalog:true}:{}),
    style: choose(menuStyles, saved.style, "bar"),
    placement: choose(menuPlacements, saved.placement, "top"),
    alignment: choose(menuAlignments, saved.alignment, "left"),
    density: choose(menuDensities, saved.density, "regular"),
    bagDisplay: choose(bagDisplayOptions, saved.bagDisplay, "text"),
    ...(saved.appearance&&typeof saved.appearance==="object"?{appearance:readMenuAppearance(saved.appearance)}:{}),
    ...(saved.effect?{effect:cleanEffect(saved.effect)}:{}),
    items: itemList(saved.items ?? [
      { label: "Home", kind: "home", value: "" },
      { label: "Shop", kind: "catalog", value: "" },
    ]),
  };
}

export function menuValidationError(menu) {
  if (!menu.items.length && menu.enabled) return "Add at least one menu link before enabling the menu.";
  if (menu.items.length > 20 || menu.items.some(item => (item.children || []).length > 20))
    return "Use no more than 20 menu links or dropdown items.";
  const all = menu.items.flatMap(item => [item, ...(item.children || [])]);
  for (const item of all) {
    if (!item.label.trim() || item.label.length > 60) return "Each menu link needs a name of 1–60 characters.";
    if (item.kind === "external") {
      let safe = false;
      try { const url = new URL(item.value); safe = url.protocol === "https:" && !url.username && !url.password; }
      catch { /* Invalid destination. */ }
      if (!safe) return "External menu links must use a valid HTTPS URL without embedded credentials.";
    }
    if (["category", "product", "page"].includes(item.kind) && !item.value)
      return "Choose a category or product for each matching menu link.";
    if (item.kind === "group" && !item.children?.length)
      return "Dropdown groups need at least one submenu item.";
  }
  if (JSON.stringify(menu).length > 12000) return "Menu settings are too large. Shorten the labels or links.";
  return "";
}
