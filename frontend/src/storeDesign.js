import {cleanBuildzyCanvas} from "../../checkout-service/buildzyCanvas.mjs";
import {readJourney} from "./checkoutJourney.js";
import {cleanStudio,cleanPages,cleanSectionContent,cleanPageSection,cleanDesignTokens,cleanStylePresets} from "./universalDesign.js";
export const sectionNames = {
  hero: "Hero banner",
  collections: "Category showcase",
  featured: "Featured products",
  catalog: "Product catalog",
  story: "Store story",
};
const align = { left: "Left", center: "Center", right: "Right" };
const shelves = {
  grid: "Grid",
  vertical: "Vertical list",
  horizontal: "Horizontal scroll",
};
export const designGroups = {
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
          natural: "Original proportions",
        },
      ],
      logoSize: [
        "Logo size",
        { normal: "Medium", small: "Small", large: "Large" },
      ],
      logoText: [
        "Store name beside logo",
        { beside: "Beside logo", below: "Below logo", hidden: "Logo only" },
      ],
    },
  ],
  hero: [
    "Hero banner",
    {
      heroStyle: [
        "Banner layout",
        { cover: "Full cover", left: "Photo on left", right: "Photo on right" },
      ],
      bannerFit: ["Banner image fit", { contain: "Fit full image (no cropping)", cover: "Fill banner (may crop edges)" }],
      heroAlign: [
        "Banner text alignment",
        { original: "Theme default", ...align },
      ],
    },
  ],
  collections: [
    "Category showcase",
    { categoriesLayout: ["Category layout", shelves] },
  ],
  featured: [
    "Featured products",
    { featuredLayout: ["Featured product layout", shelves] },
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
      filterPosition: [
        "Filter position",
        { top: "Above products — left", topRight:"Above products — right", left: "Left sidebar", right: "Right sidebar", hidden:"Hidden" },
      ],
      filterStyle: [
        "Category filter style",
        { chips: "Buttons", select: "Dropdown" },
      ],
    },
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
        { vertical: "Stacked", horizontal: "Side by side" },
      ],
      storyAlign: [
        "Story text alignment",
        { original: "Theme default", ...align },
      ],
    },
  ],
  footer: [
    "Footer",
    {
      nameAlign: [
        "Footer name alignment",
        { original: "Theme default", ...align },
      ],
      messageAlign: [
        "Footer message alignment",
        { original: "Theme default", ...align },
      ],
      categoryAlign: [
        "Footer category alignment",
        { center: "Center", left: "Left", right: "Right" },
      ],
      socialAlign: [
        "Social icon alignment",
        { center: "Center", left: "Left", right: "Right" },
      ],
    },
  ],
};
export function readDesign(raw) {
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
      output[key] =
        typeof v === "string" && Object.hasOwn(choices, v)
          ? v
          : Object.keys(choices)[0];
    }
  }
  output.pages=cleanPages(data?.pages);
  output.blocks = {};
  for (const [id, block] of Object.entries(data?.blocks || {})) {
    if (
      !/^block-[a-z0-9-]{1,80}$/.test(id) ||
      !block ||
      typeof block !== "object"
    )
      continue;
    output.blocks[id] = {
      title: typeof block.title === "string" ? block.title : "",
      text: typeof block.text === "string" ? block.text : "",
      image:
        typeof block.image === "string" && /^https:\/\//i.test(block.image)
          ? block.image
          : "",
      layout: block.layout === "horizontal" ? "horizontal" : "vertical",
      galleryLayout:["stack","side","grid","slider","mosaic-left","mosaic-right"].includes(block.galleryLayout)?block.galleryLayout:"stack",
      galleryColumns:["2","3","4","5","6"].includes(String(block.galleryColumns))?String(block.galleryColumns):"3",
      galleryMobile:["1","2","3"].includes(String(block.galleryMobile))?String(block.galleryMobile):"1",
      galleryRatio:["natural","1/1","4/3","3/4","16/9"].includes(block.galleryRatio)?block.galleryRatio:"natural",
      galleryGap:Number.isInteger(Number(block.galleryGap))&&Number(block.galleryGap)>=0&&Number(block.galleryGap)<=60?Number(block.galleryGap):12,
      align: Object.hasOwn(align, block.align) ? block.align : "left",
      visible: block.visible !== false,
      page:cleanPageSection(block.page,output.pages),
      content:cleanSectionContent(block.content),
    };
  }
  const order = Array.isArray(data?.order) ? data.order : [];
  output.order = [
    ...new Set([
      ...order.filter(
        (k) =>
          typeof k === "string" &&
          (Object.hasOwn(sectionNames, k) || Object.hasOwn(output.blocks, k)),
      ),
      ...Object.keys(sectionNames),
      ...Object.keys(output.blocks),
    ]),
  ];
  output.studio=cleanStudio(data?.studio,output.blocks,output.pages);
  output.tokens=cleanDesignTokens(data?.tokens);output.stylePresets=cleanStylePresets(data?.stylePresets);
  output.journey=readJourney(data?.journey);
  const canvas=cleanBuildzyCanvas(data?.canvas);if(canvas)output.canvas=canvas;
  return output;
}