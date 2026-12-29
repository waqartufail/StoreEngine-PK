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

// 25 business verticals, six distinct art directions each. Stable IDs are part
// of the template licensing contract. Never reorder or rename an existing ID.
export const catalogDirections = Object.freeze([
 {id:"signature",name:"Signature",collection:"premium",style:"editorial",hero:"left",align:"left",menu:"editorial",placement:"top",featured:"grid",products:"grid",filters:"left",card:"luxury",ratio:"3/4",surface:"plain",radius:4},
 {id:"executive",name:"Executive",collection:"premium",style:"glass",hero:"cover",align:"center",menu:"glass",placement:"top",featured:"horizontal",products:"grid",filters:"top",card:"editorial",ratio:"4/3",surface:"glass",radius:20},
 {id:"atelier",name:"Atelier",collection:"premium",style:"classic",hero:"right",align:"left",menu:"outline",placement:"top",featured:"vertical",products:"grid",filters:"right",card:"luxury",ratio:"3/4",surface:"outline",radius:8},
 {id:"commerce",name:"Commerce Pro",collection:"professional",style:"classic",hero:"right",align:"left",menu:"compact",placement:"left",featured:"grid",products:"vertical",filters:"left",card:"compact",ratio:"1/1",surface:"solid",radius:6},
 {id:"motion",name:"Motion Pro",collection:"professional",style:"slider",hero:"cover",align:"left",menu:"bar",placement:"top",featured:"horizontal",products:"grid",filters:"top",card:"quick",ratio:"4/3",surface:"solid",radius:14},
 {id:"essential",name:"Essentials",collection:"essential",style:"gradient",hero:"left",align:"center",menu:"pills",placement:"top",featured:"grid",products:"grid",filters:"top",card:"classic",ratio:"1/1",surface:"outline",radius:12},
]);
const sectors=[
 ["grocery","Grocery","grocery","Fresh Market",["meadow","glacier","sage","emerald","seafoam","marigold"]],
 ["fashion","Clothing","clothing","Style House",["editorial","orchid","denim","minimal","royal","coral"]],
 ["mobile","Phones & accessories","phone","Mobile Hub",["midnight","glacier","cobalt","ocean","neon","lagoon"]],
 ["craft","Handmade goods","craft","Craft House",["terracotta","pearl","copper","amber","rose","coral"]],
 ["retail","General retail","retail","Market House",["minimal","royal","pearl","cobalt","sunset","seafoam"]],
 ["couture","Designer fashion","couture","Maison Couture",["editorial","midnight","orchid","denim","berry","lavender"]],
 ["jewellery","Jewellery","jewel","Lumiere Jewels",["copper","pearl","midnight","editorial","royal","rose"]],
 ["beauty","Beauty & skincare","beauty","Beauty Ritual",["rose","orchid","pearl","terracotta","berry","lavender"]],
 ["electronics","Electronics","tech","Circuit House",["midnight","glacier","cobalt","ocean","neon","lagoon"]],
 ["home","Furniture","living","Form House",["pearl","editorial","terracotta","sage","meadow","seafoam"]],
 ["bakery","Bakery","bakery","Bakehouse",["terracotta","pearl","amber","marigold","sunset","coral"]],
 ["sports","Sportswear","fitness","Motion Athletics",["midnight","neon","denim","cobalt","emerald","ocean"]],
 ["books","Books & stationery","books","Paper & Ink",["editorial","pearl","copper","denim","amber","lavender"]],
 ["garden","Plants & gardening","garden","Greenhouse",["sage","seafoam","meadow","emerald","lagoon","marigold"]],
 ["kids","Baby & kids","kids","Little House",["pearl","lavender","rose","coral","amber","seafoam"]],
 ["pets","Pet supplies","pets","Paw & Co",["terracotta","pearl","amber","sage","marigold","coral"]],
 ["coffee","Coffee & tea","coffee","Roast & Leaf",["copper","pearl","terracotta","sage","amber","meadow"]],
 ["outdoor","Camping & outdoors","outdoor","Trail House",["emerald","glacier","sage","denim","ocean","marigold"]],
 ["art","Art & prints","art","Gallery House",["editorial","orchid","pearl","terracotta","berry","lavender"]],
 ["auto","Automotive","auto","Motor Works",["midnight","glacier","cobalt","denim","copper","ocean"]],
 ["digital","Digital products","digital","Digital Studio",["editorial","orchid","midnight","cobalt","neon","lavender"]],
 ["travel","Travel & outdoor","travel","Voyage House",["ocean","glacier","lagoon","denim","emerald","seafoam"]],
 ["luxury","Luxury","luxury","Prestige House",["midnight","pearl","copper","editorial","royal","minimal"]],
 ["deals","Flash sales","sale","Smart Deals",["copper","royal","amber","cobalt","neon","sunset"]],
 ["launch","New arrivals","launch","New Edition",["berry","orchid","rose","editorial","coral","lavender"]],
];
export const expandedBusinessTemplates=sectors.flatMap(([sector,industry,artworkKey,name,palettes])=>catalogDirections.map((d,i)=>({
 id:"bz-"+sector+"-"+d.id,name:name+" "+d.name,industry,theme:palettes[i],free:true,published:true,collection:d.collection,artworkKey,artDirection:d.id,
 layout:{order:i===0?["hero","featured","collections","story","catalog"]:i===1?["hero","collections","featured","catalog","story"]:i===2?["hero","story","featured","collections","catalog"]:i===3?["collections","catalog","hero","featured","story"]:i===4?["hero","featured","catalog","collections","story"]:["hero","collections","catalog","featured","story"],heroStyle:d.hero,heroAlign:d.align,logoAlign:d.align,featuredLayout:d.featured,productLayout:d.products,filterPosition:d.filters,filterStyle:i===3||i===0?"select":"chips",storyLayout:i===0||i===2?"horizontal":"vertical"},
 menu:{style:d.menu,placement:d.placement,alignment:d.align},
 experience:{style:d.style,festival:"",popupTitle:"",popupBody:"",slideSeconds:6}
})));
export const templateCollections=["essential","professional","premium"];
