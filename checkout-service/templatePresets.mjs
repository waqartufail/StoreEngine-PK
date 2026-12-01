// Extra presets are data, not executable customer HTML/CSS. Existing 20 IDs
// remain in engine.mjs so previously approved licenses are never remapped.
const looks = [
  ["glass-aurora", "Aurora Glass", "Premium retail", "glacier", "glass"],
  ["glass-orchid", "Orchid Crystal", "Beauty & lifestyle", "orchid", "glass"],
  ["glass-lagoon", "Lagoon Shine", "Travel & outdoor", "lagoon", "glass"],
  ["glass-pearl", "Pearl Frost", "Jewellery & gifts", "pearl", "glass"],
  ["gradient-candy", "Candy Gradient", "Fashion", "coral", "gradient"],
  ["gradient-sunset", "Sunrise Spectrum", "Food & drink", "sunset", "gradient"],
  ["gradient-electric", "Electric Wave", "Technology", "neon", "gradient"],
  ["gradient-lilac", "Lilac Haze", "Digital products", "lavender", "gradient"],
  ["slider-runway", "Runway Motion", "Fashion", "royal", "slider"],
  ["slider-adventure", "Adventure Motion", "Sports & outdoor", "emerald", "slider"],
  ["slider-studio", "Studio Motion", "Art & handmade", "cobalt", "slider"],
  ["slider-lifestyle", "Lifestyle Motion", "Home & living", "seafoam", "slider"],
  ["popup-flash", "Flash Deal Studio", "Flash sales", "amber", "popup"],
  ["popup-vip", "VIP Invitation", "Luxury", "midnight", "popup"],
  ["popup-launch", "New Launch Spotlight", "New arrivals", "berry", "popup"],
  ["popup-welcome", "Welcome Gift", "General retail", "rose", "popup"],
  ["festival-new-year", "New Year Sparkle", "Global celebration", "royal", "festival", "new-year"],
  ["festival-lunar", "Lunar New Year Glow", "Global celebration", "coral", "festival", "lunar-new-year"],
  ["festival-diwali", "Festival of Lights", "Global celebration", "amber", "festival", "diwali"],
  ["festival-eid", "Eid Moonlight", "Global celebration", "emerald", "festival", "eid"],
  ["festival-christmas", "Winter Holiday Magic", "Global celebration", "sage", "festival", "christmas"],
  ["festival-halloween", "Halloween Night", "Global celebration", "copper", "festival", "halloween"],
  ["festival-black-friday", "Black Friday Neon", "Global promotion", "neon", "festival", "black-friday"],
  ["festival-valentine", "Valentine Hearts", "Global celebration", "rose", "festival", "valentines"],
  ["festival-spring", "Spring Bloom", "Seasonal collection", "seafoam", "festival", "spring"],
  ["festival-summer", "Summer Splash", "Seasonal collection", "ocean", "festival", "summer"],
  ["studio-editorial", "Modern Editorial", "Lifestyle magazine", "editorial", "editorial"],
  ["studio-artisan", "Artisan Gallery", "Handmade & craft", "terracotta", "editorial"],
  ["studio-atelier", "Atelier Minimal", "Designer goods", "minimal", "editorial"],
  ["studio-forest", "Forest Catalogue", "Sustainable products", "meadow", "editorial"],
];

export const templateThemes = [
  "midnight", "royal", "ocean", "emerald", "sunset", "rose", "lavender", "minimal", "copper", "neon",
  "glacier", "orchid", "seafoam", "amber", "coral", "cobalt", "sage", "berry", "lagoon", "pearl",
  "terracotta", "editorial", "meadow", "marigold", "denim",
];

export const templateFestivals = {
  "new-year": "New Year", "lunar-new-year": "Lunar New Year", diwali: "Diwali",
  eid: "Eid", christmas: "Christmas", halloween: "Halloween",
  "black-friday": "Black Friday", valentines: "Valentine’s Day",
  spring: "Spring", summer: "Summer",
};

export const templateStyles = ["classic", "glass", "gradient", "slider", "popup", "festival", "editorial"];

export const extraBusinessTemplates = looks.map(([id, name, industry, theme, style, festival], index) => {
  const slide = style === "slider";
  const editorial = style === "editorial";
  const center = style === "glass" || style === "festival";
  const order = editorial
    ? ["story", "hero", "collections", "featured", "catalog"]
    : slide ? ["hero", "featured", "collections", "catalog", "story"]
      : ["hero", "collections", "featured", "catalog", "story"];
  return {
    id, name, industry, theme, free: index % 5 === 0, published: true,
    layout: {
      order,
      heroStyle: editorial ? "left" : "cover",
      heroAlign: center ? "center" : "left",
      logoAlign: center ? "center" : "left",
      featuredLayout: slide ? "horizontal" : "grid",
      productLayout: editorial ? "vertical" : "grid",
      filterPosition: editorial ? "left" : "top",
      filterStyle: editorial ? "select" : "chips",
      storyLayout: editorial ? "horizontal" : "vertical",
    },
    menu: { style: editorial ? "editorial" : center ? "pills" : "tiles", placement: "top", alignment: center ? "center" : "left" },
    experience: {
      style, festival: festival || "",
      popupTitle: style === "popup" ? name : "",
      popupBody: style === "popup" ? "Explore featured offers and new arrivals." : "",
      slideSeconds: 5,
    },
  };
});
