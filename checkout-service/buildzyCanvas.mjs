import {cleanCanvasIcon} from "./canvasIconCatalog.mjs";
import {cleanCanvasRoutine} from "./canvasRoutine.mjs";
import {productTagKey} from "./productTags.mjs";
import {cleanCanvasAccountAppearance} from "./customerAuthDesign.mjs";
import {cleanWelcomePopup} from "./canvasWelcome.mjs";
import {sanitizeDesignRich} from "./designRichText.mjs";
import {canvasEffects,cleanAppearance,cleanEffect,safeHex} from "./canvasAppearance.mjs";
import {readStoreMenu,menuValidationError} from "./storeMenu.mjs";
// Shared between checkout Worker, the live storefront and Canvas Studio.
export const promoMaxBytes=1024*1024; // Legacy JSON promo uploads and animated GIFs.
export const promoVideoMaxBytes=15*1024*1024;
export const promoFileTypes={mp4:"video/mp4",webm:"video/webm",gif:"image/gif"};
export const canvasPages={home:"Home",product:"Product details",bag:"Cart",checkout:"One-page checkout",customer:"Customer information",shipping:"Shipping",discounts:"Promotions",review:"Review",payment:"Payment",receipt:"Thank you"};
export const canvasAnnouncementPages={...canvasPages,collection:"Collections",wishlist:"Wishlist",blog:"Blog and articles"};
export const canvasSearchSlots={left:"Start of header row",center:"Between logo and actions",right:"End of header row"};
export const canvasHeaderActionIcons={"":"No icon",Sparkles:"Sparkles",Store:"Store",CalendarDays:"Calendar",UserRound:"Account",MapPin:"Location",Truck:"Delivery",MessageCircle:"Chat",Gift:"Gift",Heart:"Heart",ShoppingBag:"Bag",Link:"Link"};
export const canvasHeaderActionLimit=8;
export const canvasStoreActions={signin:"Sign in",signup:"Sign up",tracking:"Track order",cart:"Open bag",wishlist:"Open wishlist"};
export const canvasHeaderMenuLimit=12;
export const canvasHeaderDestinations={link:"Custom link",catalog:"Product catalog",category:"Product category",page:"Published store page",policy:"Published policy"};
export const canvasHeaderPresets={
 shop:{label:"Shop by category",rows:[{kind:"heading",label:"Explore the store"},{label:"Shop all",target:"catalog",icon:"ShoppingBag"},{label:"Featured category",target:"category",icon:"Store"}]},
 delivery:{label:"Shop & Delivery",rows:[{kind:"heading",label:"Shopping & delivery"},{label:"Find a store",icon:"MapPin"},{label:"Delivery options",icon:"Truck"},{label:"Returns policy",target:"policy",icon:"Link"}]},
 services:{label:"Services & Events",rows:[{kind:"heading",label:"How we can help"},{label:"Book a service",icon:"CalendarDays"},{label:"Upcoming events",icon:"Sparkles"},{label:"Contact us",icon:"MessageCircle"}]},
};
export function cleanCanvasHeaderMenu(raw){
 const seen=new Set(),items=Array.isArray(raw?.items)?raw.items.slice(0,canvasHeaderMenuLimit).flatMap(item=>{
  if(typeof item?.id!=="string"||!/^item-[a-z0-9-]{1,30}$/.test(item.id)||seen.has(item.id))return [];
  seen.add(item.id);
  const kind=item.kind==="heading"?"heading":"link",label=s(item.label,48);
  return kind==="heading"?[{id:item.id,kind,label}]:[{id:item.id,kind,label,subtitle:s(item.subtitle,60),
   icon:cleanCanvasIcon(item.icon),
   target:typeof item.target==="string"&&Object.hasOwn(canvasHeaderDestinations,item.target)?item.target:"link",
   value:s(item.value,100),href:canvasLink(item.href)}];
 }):[];
 return {items,layout:raw?.layout==="grid"?"grid":"list",align:raw?.align==="end"?"end":"start",
  trigger:raw?.trigger==="hover"?"hover":"click",appearance:cleanAppearance(raw?.appearance)};
}

export function cleanCanvasHeaderActions(raw){
 if(!Array.isArray(raw))return [];
 const seen=new Set();
 return raw.slice(0,canvasHeaderActionLimit).flatMap(a=>{
  if(typeof a?.id!=="string"||!/^action-[a-z0-9-]{1,30}$/.test(a.id)||seen.has(a.id))return [];
  seen.add(a.id);
  return [{id:a.id,label:s(a.label,48),subtitle:s(a.subtitle,60),href:canvasLink(a.href),icon:cleanCanvasIcon(a.icon),side:a.side==="before"?"before":"after",style:a.style==="button"?"button":"plain",...(a.behavior==="dropdown"?{behavior:"dropdown"}:a.behavior==="store"&&typeof a.storeAction==="string"&&Object.hasOwn(canvasStoreActions,a.storeAction)?{behavior:"store",storeAction:a.storeAction}:{}),...(a.zone==="announcement"?{zone:"announcement"}:{}),...(a.menu&&typeof a.menu==="object"?{menu:cleanCanvasHeaderMenu(a.menu)}:{})}];
 });
}
export function canvasHeaderSearchIcon(canvas,legacyMode){
 return typeof canvas?.searchIcon==="boolean"?canvas.searchIcon:!canvas?.search&&legacyMode==="popup";
}
export function cleanCanvasAnnouncement(b={}){
 const pages=Array.isArray(b?.pages)?[...new Set(b.pages.filter(k=>typeof k==="string"&&(Object.hasOwn(canvasAnnouncementPages,k)||/^(page|policy):[a-z0-9_-]{1,80}$/i.test(k))))].slice(0,100):[];
 const messages=Array.isArray(b?.messages)?b.messages.slice(0,8).flatMap(m=>{
  const text=typeof m?.text==="string"?m.text.trim().slice(0,240):"";
  return text?[{text,url:canvasUrl(m.url)}]:[];
 }):[];
 return {enabled:b?.enabled===true,motion:b?.motion==="scroll"?"scroll":"static",pages,messages,
  ...(["reverse","stack"].includes(b?.layout)?{layout:b.layout}:{}),
  appearance:cleanAppearance(b?.appearance,{background:b?.background,color:b?.color})};
}
export function canvasAnnouncementFor(canvas,page,legacy){
 const bar=canvas?.announcement;
 if(!bar)return page==="home"||page==="product"||page==="collection"||page==="wishlist"||page==="blog"||page?.startsWith("page:")||page?.startsWith("policy:")?legacy:null;
 return bar.enabled&&bar.pages.includes(page)?bar:null;
}
export const canvasBlocks={panel:"Panel",hero:"Hero banner",text:"Text",image:"Image",button:"Button",gallery:"Gallery",products:"Products",shelf:"Product shelf",tiles:"Shopping tiles",lookbook:"Shoppable lookbook",routine:"Routine steps",finder:"Product Finder",section:"Section",footer:"Footer"};
export const canvasCompositions={classic:"Original layout",left:"Image left · Text right",right:"Text left · Image right",cover:"Full cover · Text overlay",above:"Image above text",photo:"Full image only",text:"Text only"};
export const canvasRichLimit=6000;
export const canvasIcons={
  bag:["ShoppingBag","ShoppingBasket","ShoppingCart","BaggageClaim","Briefcase","Package","Truck","PackageOpen","Store","BriefcaseBusiness","Gift","ShoppingBagFilled"],
  wishlist:["Heart","HeartFilled","HeartHandshake","Star","StarFilled","Bookmark","BookmarkFilled","BadgeCheck","ThumbsUp"],
  share:["Share2","Share","Send","Forward","ExternalLink","Link2","Copy","Link","SquareArrowOutUpRight"],
  search:["Search","SearchCheck","ScanSearch","ZoomIn","SearchCode"],
  menu:["Menu","AlignJustify","LayoutList","List","PanelLeft","Ellipsis"],
};
export const canvasSocial={whatsapp:"WhatsApp",facebook:"Facebook",x:"X",linkedin:"LinkedIn",pinterest:"Pinterest",instagram:"Instagram",copy:"Copy link"};
const one=(v,values,fallback)=>values.includes(v)?v:fallback;
const s=(v,max)=>typeof v==="string"?v.slice(0,max):"";
export const canvasColor=safeHex;
export function canvasUrl(v) {
  if(typeof v!=="string"||!v||v.length>800||/[\s"'\\<>]/.test(v))return "";
  try {const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password?u.href:"";}catch{return "";}
}
// Only recognized provider URLs can create a third-party frame.
export function canvasPromo(v,kind="video"){
  const url=canvasUrl(v);if(!url)return null;
  if(kind==="gif")return {type:"gif",url};
  const u=new URL(url),host=u.hostname.replace(/^www\./,"").toLowerCase();
  if(["youtube.com","m.youtube.com","youtube-nocookie.com","youtu.be"].includes(host)){
    const id=host==="youtu.be"?u.pathname.slice(1):u.pathname==="/watch"?u.searchParams.get("v"):u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)\/?$/)?.[1];
    if(!/^[a-zA-Z0-9_-]{11}$/.test(id||""))return null;
    return {type:"embed",url:"https://www.youtube-nocookie.com/embed/"+id+"?autoplay=1&playsinline=1"};
  }
  if(["vimeo.com","player.vimeo.com"].includes(host)){
    const match=u.pathname.match(/^\/(?:video\/)?(\d{1,16})(?:\/([a-zA-Z0-9]{1,24}))?\/?$/);
    if(!match)return null;
    const h=match[2]||u.searchParams.get("h");
    return {type:"embed",url:"https://player.vimeo.com/video/"+match[1]+"?autoplay=1&muted=1&playsinline=1"+(h&&/^[a-zA-Z0-9]{1,24}$/.test(h)?"&h="+h:"")};
  }
  return {type:"video",url};
}
export const canvasLink=v=>typeof v==="string"&&/^#[a-zA-Z][a-zA-Z0-9_-]{0,79}$/.test(v)?v:canvasUrl(v);
const num=(v,min,max,f)=>typeof v==="number"&&Number.isFinite(v)?Math.round(Math.min(max,Math.max(min,v))):f;
export const canvasLookbookLimit=8;
export function cleanCanvasLookbook(raw={}){
 return {image:canvasUrl(raw?.image),alt:s(raw?.alt,140),layout:one(raw?.layout,["side","stack"],"side"),
   pins:Array.isArray(raw?.pins)?raw.pins.slice(0,canvasLookbookLimit).flatMap(pin=>pin&&typeof pin==="object"&&!Array.isArray(pin)?[{
     label:s(pin.label,65),copy:s(pin.copy,220),x:num(pin.x,5,95,50),y:num(pin.y,5,95,50),
     product:Number.isSafeInteger(pin.product)&&pin.product>0?pin.product:0,href:canvasLink(pin.href),action:s(pin.action,45),
   }]:[]):[]};
}
export const canvasCardEffects=canvasEffects;
const brandFit=["natural","circle","rounded","square"];
const palette=(raw,key="appearance")=>raw?.[key]&&typeof raw[key]==="object"?{[key]:cleanAppearance(raw[key])}:{};
export const canvasCartRows={quantity:"Item quantity",subtotal:"Subtotal",discounts:"Discounts",shipping:"Shipping",tax:"Tax"};
export function cleanCanvasCart(raw={}){
 const order=Array.isArray(raw?.rows)?[...new Set(raw.rows.filter(k=>typeof k==="string"&&Object.hasOwn(canvasCartRows,k)))]:["subtotal","discounts","shipping","tax"];
 return {
   layout:one(raw?.layout,["default","right-drawer","left-drawer","page"],"default"),
   summary:one(raw?.summary,["right","left","bottom"],"right"),
   title:s(raw?.title,60),summaryTitle:s(raw?.summaryTitle,60),
   rows:order,showAmount:raw?.showAmount!==false,showUnitPrice:raw?.showUnitPrice!==false,
   sticky:raw?.sticky===true,hover:cleanEffect(raw?.hover),...palette(raw),
 };
}
const placement=["left","center","right"];
export function cleanCanvasHeader(h={}){
  const icons=Object.fromEntries(Object.entries(canvasIcons).map(([key,list])=>[key,cleanCanvasIcon(h?.icons?.[key],list[0])]));
  const custom=Object.fromEntries(Object.keys(canvasIcons).flatMap(key=>{const url=canvasUrl(h?.custom?.[key]);return url?[[key,url]]:[];}));
  return {
    logo:canvasUrl(h?.logo), desktop:one(h?.desktop,placement,"left"),mobile:one(h?.mobile,placement,"center"),
    desktopWidth:num(h?.desktopWidth,24,240,124),mobileWidth:num(h?.mobileWidth,24,160,88),
    showName:h?.showName!==false, fit:one(h?.fit,brandFit,"natural"),
    color:canvasColor(h?.color,"#191126"),background:canvasColor(h?.background,"#ffffff"),
    useCustom:!!h?.useCustom,sticky:!!h?.sticky,...(h?.textOnly===true?{textOnly:true}:{}),icons,custom,hover:cleanEffect(h?.hover),...palette(h),
  };
}
export function cleanCanvasQuickLook(raw={}){
 return {
  visibility:one(raw?.visibility,["inherit","always","hover","off"],"inherit"),
  style:one(raw?.style,["glass","solid","outline"],"outline"),
  placement:one(raw?.placement,["image","top","below"],"below"),
  label:s(raw?.label,28),
 };
}
const extraCanvasBadgeStyles={tilt:"Tilted label",wrapped:"Wrapped ribbon",stamp:"Stamp",cut:"Cut-corner label"};
export const canvasCardBadgeStyles={pill:"Pill",square:"Label",outline:"Outlined pill",ribbon:"Ribbon",ticket:"Ticket",...extraCanvasBadgeStyles};
export function cleanCanvasCardBadge(raw={}){
  return {enabled:raw?.enabled===true,label:s(raw?.label,36).trim(),
    audience:one(raw?.audience,["tag","all"],"tag"),tag:s(raw?.tag,48).trim().replace(/\s+/g," "),
    shape:one(raw?.shape,Object.keys(canvasCardBadgeStyles),"pill"),
    background:canvasColor(raw?.background,"#4a2264"),color:canvasColor(raw?.color,"#ffffff")};
}
export function canvasProductBadges(card,product){
  const tags=new Set((Array.isArray(product?.tags)?product.tags:[]).filter(t=>typeof t==="string").map(productTagKey));
  return [card?.badgeOne,card?.badgeTwo].filter(b=>b?.enabled&&b.label&&(b.audience==="all"||b.tag&&tags.has(productTagKey(b.tag))));
}
function cleanCanvasCardStyle(raw={}){
  return {shape:one(raw?.shape,["circle","rounded","square"],"rounded"),
    hover:one(raw?.hover,Object.keys(canvasCardEffects),"none"),price:one(raw?.price,["above","below","overlay","back","hidden"],"below"),
    frontTitle:raw?.frontTitle!==false,
    frontNameColor:canvasColor(raw?.frontNameColor,raw?.frontNameColor===""||raw?.appearance?"":canvasColor(raw?.color,"#261935")),
    frontPriceColor:canvasColor(raw?.frontPriceColor,raw?.frontPriceColor===""||raw?.appearance?"":canvasColor(raw?.color,"#261935")),
    frontContrast:one(raw?.frontContrast,["soft","dark","none"],"soft"),
    imagePosition:one(raw?.imagePosition,["top","center","bottom"],"center"),
    action:one(raw?.action,["add","plus","details","both"],"both"),
    ...(raw?.quickLook&&typeof raw.quickLook==="object"&&!Array.isArray(raw.quickLook)?{quickLook:cleanCanvasQuickLook(raw.quickLook)}:{}),
    share:Array.isArray(raw?.share)?[...new Set(raw.share.filter(x=>typeof x==="string"&&Object.hasOwn(canvasSocial,x)))]:[],
    desktopColumns:num(raw?.desktopColumns,1,6,4),mobileColumns:num(raw?.mobileColumns,1,3,2),
    backImage:canvasUrl(raw?.backImage),backImageMode:one(raw?.backImageMode,["none","alternate","custom"],raw?.backImage?"custom":"none"),
    backTitle:raw?.backTitle!==false,backDescription:raw?.backDescription===true,
    backLayout:one(raw?.backLayout,["cover","stack","split"],"cover"),
    backColor:canvasColor(raw?.backColor,canvasColor(raw?.color,"#261935")),
    backBackground:canvasColor(raw?.backBackground,canvasColor(raw?.background,"#fff6eb")),
    addFormat:one(raw?.addFormat,["plus","text"],raw?.action==="plus"?"plus":"text"),
    addLabel:s(raw?.addLabel,32).trim(),
    actionSide:one(raw?.actionSide,["front","back","both","hidden"],"back"),
    sharePlacement:one(raw?.sharePlacement,["inside","front","back","hidden"],"inside"),
    shareIcon:cleanCanvasIcon(raw?.shareIcon,"Share2"),shareImage:canvasUrl(raw?.shareImage),
    color:canvasColor(raw?.color,"#261935"),background:canvasColor(raw?.background,"#fff6eb"),
    ...palette(raw),...palette(raw,"backAppearance"),
    ...(raw?.badgeOne?{badgeOne:cleanCanvasCardBadge(raw.badgeOne)}:{}),...(raw?.badgeTwo?{badgeTwo:cleanCanvasCardBadge(raw.badgeTwo)}:{}),
  };
}
export const canvasRuleLimit=32;
export const canvasRuleKey=(scope,index)=>scope==="row"||scope==="column"||scope==="product"?scope+":"+index:scope;
const validRuleKey=key=>/^product:[1-9]\d{0,15}$/.test(key)&&Number.isSafeInteger(Number(key.slice(8)))||/^(odd|even|row:[1-9]\d{0,2}|column:[1-6])$/.test(key);
export function cleanCanvasCard(raw={}){
  const base=cleanCanvasCardStyle(raw),source=raw?.rules;
  if(!source||typeof source!=="object"||Array.isArray(source))return base;
  const rules={};
  for(const [key,patch] of Object.entries(source).filter(([key])=>validRuleKey(key)).slice(0,canvasRuleLimit)){
    if(!patch||typeof patch!=="object"||Array.isArray(patch))continue;
    const normalized=cleanCanvasCardStyle({...base,...patch});
    const fields=Object.keys(normalized).filter(k=>k!=="desktopColumns"&&k!=="mobileColumns"&&Object.hasOwn(patch,k));
    if(fields.length)rules[key]=Object.fromEntries(fields.map(k=>[k,normalized[k]]));
  }
  return Object.keys(rules).length?{...base,rules}:base;
}
export const canvasCardTemplateLimit=8;
export function cleanCanvasCardTemplates(raw){
 const ids=new Set(),names=new Set();
 return Array.isArray(raw)?raw.slice(0,canvasCardTemplateLimit).flatMap(x=>{
  if(!x||typeof x.id!=="string"||!/^card-[a-z0-9-]{1,32}$/.test(x.id)||ids.has(x.id)||!x.card||typeof x.card!=="object"||Array.isArray(x.card))return [];
  const name=s(x.name,48).trim(),key=name.toLowerCase();
  if(!name||names.has(key))return [];
  ids.add(x.id);names.add(key);
  return [{id:x.id,name,card:cleanCanvasCardStyle(x.card)}];
 }):[];
}
export function canvasCardSlot(index,columns){
  const count=num(columns,1,6,4),i=Number.isSafeInteger(index)&&index>=0?index:0;
  return {row:Math.floor(i/count)+1,column:i%count+1};
}
export function canvasCardForSlot(config,index,columns,productId){
  if(!config?.rules)return config;
  const rules=config.rules,product=rules[canvasRuleKey("product",productId)];
  if(!Number.isInteger(index))return product?{...config,...product}:config;
  const {row,column}=canvasCardSlot(index,columns);
  return {...config,...rules[row%2?"odd":"even"],...rules[canvasRuleKey("column",column)],...rules[canvasRuleKey("row",row)],...product};
}
export function canvasCardForEditor(config,scope,index){
  if(!config?.rules||scope==="default")return config;
  return {...config,...(scope==="row"?config.rules[index%2?"odd":"even"]:null),...config.rules[canvasRuleKey(scope,index)]};
}
export const canvasRetailIcons={...canvasHeaderActionIcons};
export const canvasShelfSources={bestSellers:"Best sellers (delivered units)",all:"All products",new:"New arrivals",offers:"On sale",category:"Product category",tag:"Product tag",manual:"Hand-picked products"};
export const canvasShelfSorts={new:"Newest first",old:"Oldest first","price-low":"Lowest price first","price-high":"Highest price first"};
export const canvasShelfPromoStyles={none:"No section badge",ribbon:"Ribbon",pill:"Pill",badge:"Badge",corner:"Corner flag",strip:"Full-width strip",outline:"Outlined label",ticket:"Ticket",...extraCanvasBadgeStyles};
export const canvasShelfPromoPositions={"top-start":"Top left","top-end":"Top right","top-center":"Top center","bottom-start":"Bottom left","bottom-end":"Bottom right",below:"Below each card"};
export const canvasShelfPromoLabels={product:"Product promotion label",custom:"Same text on every matching card",percent:"Actual percentage saved",amount:"Actual amount saved"};
export const canvasProductTagKey=v=>typeof v==="string"?v.trim().replace(/\s+/g," ").toLowerCase():"";
export const canvasProductHasTag=(product,tag)=>!!canvasProductTagKey(tag)&&Array.isArray(product?.tags)&&product.tags.some(v=>canvasProductTagKey(v)===canvasProductTagKey(tag));
export function canvasCatalogTags(products){
 const byKey=new Map();
 for(const p of products||[])for(const tag of Array.isArray(p?.tags)?p.tags:[]){
  const key=canvasProductTagKey(tag);if(key&&!byKey.has(key))byKey.set(key,tag.trim().replace(/\s+/g," "));
 }
 return [...byKey.values()].sort((a,b)=>a.localeCompare(b));
}
export function cleanCanvasShelfPromo(raw={}){
 return {style:typeof raw?.style==="string"&&Object.hasOwn(canvasShelfPromoStyles,raw.style)?raw.style:"none",
   position:typeof raw?.position==="string"&&Object.hasOwn(canvasShelfPromoPositions,raw.position)?raw.position:"top-end",
   label:typeof raw?.label==="string"&&Object.hasOwn(canvasShelfPromoLabels,raw.label)?raw.label:"custom",
   text:s(raw?.text,45),show:raw?.show==="sale"?"sale":"all",compare:raw?.compare===true,
   icon:cleanCanvasIcon(raw?.icon),
   appearance:cleanAppearance(raw?.appearance)};
}
// Display values only: never rewrite price fields or invent a saving.
export function canvasShelfPromotion(product,config,formatAmount){
 if(!config?.style||config.style==="none")return null;
 const original=Number(product?.price),price=Number(product?.salePrice);
 const discounted=product?.price!=null&&product?.salePrice!=null&&product.price!==""&&product.salePrice!==""&&Number.isFinite(original)&&Number.isFinite(price)&&price>=0&&original>price;
 if(config.show==="sale"&&!discounted)return null;
 let text="";
 if(config.label==="custom")text=config.text?.trim();
 if(config.label==="product")text=(typeof product?.promoLabel==="string"?product.promoLabel.trim():"")||(discounted?"Sale":"");
 if(config.label==="percent"&&discounted){const percent=Math.floor((original-price)/original*100+1e-9);text=percent>0?percent+"% OFF":"";}
 if(config.label==="amount"&&discounted&&formatAmount)text="Save "+formatAmount(Math.round((original-price)*100)/100);
 if(!text)return null;
 return {text,was:config.compare&&discounted&&formatAmount?formatAmount(original):""};
}
export const canvasRetailTileLimit=12;
const retailColumns=(raw)=>({desktop:num(raw?.desktop,2,8,4),mobile:num(raw?.mobile,1,3,2)});
export function cleanCanvasShelf(raw={}){
 return {...retailColumns(raw),view:one(raw?.view,["grid","rail"],"rail"),
   source:typeof raw?.source==="string"&&Object.hasOwn(canvasShelfSources,raw.source)?raw.source:"new",
   category:s(raw?.category,120),products:Array.isArray(raw?.products)?[...new Set(raw.products.filter(id=>Number.isSafeInteger(id)&&id>0))].slice(0,24):[],
   limit:num(raw?.limit,1,24,12),quickView:raw?.quickView===true,
   ...(raw?.quickLook&&typeof raw.quickLook==="object"&&!Array.isArray(raw.quickLook)?{quickLook:cleanCanvasQuickLook(raw.quickLook)}:{}),
   ...(typeof raw?.tag==="string"&&raw.tag.trim()?{tag:s(raw.tag.trim().replace(/\s+/g," "),60)}:{}),
   ...(typeof raw?.sort==="string"&&Object.hasOwn(canvasShelfSorts,raw.sort)?{sort:raw.sort}:{}),
   ...(raw?.promo&&typeof raw.promo==="object"&&!Array.isArray(raw.promo)?{promo:cleanCanvasShelfPromo(raw.promo)}:{})};
}
export function cleanCanvasTiles(raw={}){
 const seen=new Set(),items=Array.isArray(raw?.items)?raw.items.slice(0,canvasRetailTileLimit).flatMap(item=>{
  if(typeof item?.id!=="string"||!/^tile-[a-z0-9-]{1,30}$/.test(item.id)||seen.has(item.id))return [];
  seen.add(item.id);
  return [{id:item.id,label:s(item.label,80),text:s(item.text,240),badge:s(item.badge,36),image:canvasUrl(item.image),alt:s(item.alt,120),
    icon:cleanCanvasIcon(item.icon),
    category:s(item.category,120),action:s(item.action,48),href:canvasLink(item.href),secondary:s(item.secondary,48),secondaryHref:canvasLink(item.secondaryHref),
    code:s(item.code,32).trim(),appearance:cleanAppearance(item.appearance)}];
 }):[];
 return {...retailColumns(raw),view:one(raw?.view,["grid","rail"],"grid"),style:one(raw?.style,["campaign","compact","portrait"],"campaign"),items};
}
export const canvasPanelModes={stack:"Stack vertically",row:"Side by side",free:"Free placement"};
export const canvasButtonStyles={filled:"Filled",plain:"Plain",outline:"Outlined",dropdown:"Dropdown"};
export const CANVAS_PANEL_DEPTH=4;
export const canvasChildren=(blocks,parent="")=>(blocks||[]).filter(b=>(b.parent||"")===parent);
const blockId=v=>typeof v==="string"&&/^control-[a-z0-9-]{1,35}$/.test(v)?v:"";
export function cleanCanvasPanel(v){
 return {mode:one(v?.mode,Object.keys(canvasPanelModes),"stack"),columns:num(v?.columns,1,4,2),
  gap:num(v?.gap,0,64,12),padding:num(v?.padding,0,64,14)};
}
export function cleanCanvasButton(v){
 return {style:one(v?.style,Object.keys(canvasButtonStyles),"filled"),
  icon:cleanCanvasIcon(v?.icon),
  ...(v?.menu?{menu:cleanCanvasHeaderMenu(v.menu)}:{})};
}
function parentDepth(blocks,parent,forbidden){
 let depth=0;const seen=new Set();
 const byId=new Map(blocks.map(b=>[b.id,b]));
 for(let id=parent;id;){
  const b=byId.get(id);
  if(!b||b.type!=="panel"||seen.has(id)||id===forbidden)return Infinity;
  seen.add(id);depth++;id=b.parent||"";
 }
 return depth;
}
export function canvasCanPlace(blocks,id,parent=""){
 const depth=parentDepth(blocks,parent,id);
 if(!Number.isFinite(depth)||depth>CANVAS_PANEL_DEPTH)return false;
 // Moving a Panel also moves its whole subtree.
 let subtree=0;
 if(id){
  const height=(b,seen)=>seen.has(b.id)?Infinity:Math.max(0,...canvasChildren(blocks,b.id).map(child=>1+height(child,new Set([...seen,b.id]))));
  const b=blocks.find(b=>b.id===id);
  if(!b)return false;subtree=height(b,new Set());
 }
 return depth+subtree<=CANVAS_PANEL_DEPTH;
}
export function reparentCanvasControl(blocks,id,parent="",index=blocks.length,position){
 const child=blocks.find(b=>b.id===id);
 if(!child||!canvasCanPlace(blocks,id,parent))return blocks;
 const next=moveCanvasBlock(blocks,id,index);
 return next.map(b=>b.id===id?{...b,...(position?{left:num(position.left,0,100-b.width,0),top:num(position.top,0,10000,0)}:{}),parent:parent||undefined}:b);
}
export function removeCanvasControl(blocks,id){
 const removed=blocks.find(b=>b.id===id);if(!removed)return blocks;
 return blocks.filter(b=>b.id!==id).map(b=>b.parent===id?{...b,parent:removed.parent||undefined}:b);
}
function cleanCanvasParents(blocks){
 return blocks.map(b=>{
  if(!b.parent||parentDepth(blocks,b.parent,b.id)<=CANVAS_PANEL_DEPTH)return b;
  const {parent,...rest}=b;return rest;
 });
}
export const canvasFinderLimit=8;
export const canvasFinderTargets={product:"Store product",shelf:"Product shelf",link:"Custom link",none:"Recommendation text only"};
export function cleanCanvasFinder(raw={}){
 const answers=Array.isArray(raw?.answers)?raw.answers.slice(0,canvasFinderLimit).flatMap((row,index)=>{
  if(!row||typeof row!=="object"||Array.isArray(row))return [];
  const id=typeof row.id==="string"&&/^answer-[a-z0-9-]{1,32}$/.test(row.id)?row.id:"answer-"+(index+1);
  const target=one(row.target,Object.keys(canvasFinderTargets),"none");
  return [{id,label:s(row.label,64),title:s(row.title,100),description:s(row.description,360),target,
    productId:target==="product"&&Number.isSafeInteger(row.productId)&&row.productId>0?row.productId:0,
    shelfId:target==="shelf"?blockId(row.shelfId):"",
    href:target==="link"?canvasLink(row.href):"",action:s(row.action,40)}];
 }):[];
 const ids=new Set();
 return {question:s(raw?.question,140),answers:answers.filter(row=>!ids.has(row.id)&&ids.add(row.id))};
}
export function canvasFinderAnswers(config){
 return (config?.answers||[]).filter(row=>row.label.trim()&&(row.title.trim()||row.description.trim()||row.productId||row.shelfId||row.href));
}
export const canvasProductsBatchDefault=12,canvasProductsBatchMax=100;
export function cleanCanvasProducts(value){
 return {lazy:value?.lazy===true,batch:num(value?.batch,1,canvasProductsBatchMax,canvasProductsBatchDefault)};
}
export function canvasProductsSettings(block,design){
 return cleanCanvasProducts(block?.productsPaging??{lazy:design?.catalogLazyLoading==="on",batch:(typeof design?.catalogInitialCount==="string"?Number(design.catalogInitialCount.slice(1)):0)||canvasProductsBatchDefault});
}
export function cleanCanvasBlock(b={},kind=b?.type){
  if(typeof kind!=="string"||!Object.hasOwn(canvasBlocks,kind))return null;
  const width=num(b?.width,20,100,100);
  const value={id:s(b?.id,45),type:kind,label:s(b?.label,100),text:sanitizeDesignRich(b?.text,typeof b?.text==="string"&&b.text.startsWith("<!--buildzy-rich-v1-->")?canvasRichLimit:2000),
    image:canvasUrl(b?.image),alt:s(b?.alt,150),background:canvasColor(b?.background),
    color:canvasColor(b?.color),width,left:num(b?.left,0,100-width,0),top:num(b?.top,0,10000,0),
    height:num(b?.height,24,760,kind==="hero"?360:kind==="image"?220:72),
    align:one(b?.align,placement,"left"),
    fit:one(b?.fit,["cover","contain"],"cover"),
    hover:cleanEffect(b?.hover),...palette(b),trigger:one(b?.trigger,["hover","click"],"hover"),
    layout:one(b?.layout,["single","slider","grid","mosaic"],kind==="gallery"?"grid":"single"),
    action:s(b?.action,60),href:canvasLink(b?.href)
  };
  if(Object.hasOwn(canvasCompositions,b?.composition)&&b.composition!=="classic")value.composition=b.composition;
  const backgroundImage=canvasUrl(b?.backgroundImage);if(backgroundImage)value.backgroundImage=backgroundImage;
  if(kind==="hero"){value.media=canvasUrl(b?.media);value.mediaKind=one(b?.mediaKind,["video","gif"],"video");}
  if(["gallery","hero"].includes(kind))value.images=Array.isArray(b?.images)?b.images.slice(0,10).flatMap(x=>{const url=canvasUrl(x?.url);return url?[{url,alt:s(x?.alt,120)}]:[];}):[];
  const parent=blockId(b.parent);
  if(parent&&parent!==value.id)value.parent=parent;
  if(kind==="panel")value.panel=cleanCanvasPanel(b.panel);
  if(kind==="button"&&b.button)value.button=cleanCanvasButton(b.button);
  if(kind==="products"&&b.productsPaging&&typeof b.productsPaging==="object"&&!Array.isArray(b.productsPaging))value.productsPaging=cleanCanvasProducts(b.productsPaging);
  if(kind==="shelf")value.shelf=cleanCanvasShelf(b.shelf);
  if(kind==="tiles")value.tiles=cleanCanvasTiles(b.tiles);
  if(kind==="lookbook")value.lookbook=cleanCanvasLookbook(b.lookbook);
  if(kind==="routine")value.routine=cleanCanvasRoutine(b.routine,{imageUrl:canvasUrl,link:canvasLink});
  if(kind==="finder")value.finder=cleanCanvasFinder(b.finder);
  if(kind==="gallery")value.click=one(b?.click,["lightbox","none"],"lightbox");
  return value;
}
export const canvasFooterCopyLimits=Object.freeze({message:500,heading:160,description:500,newsletterTitle:160,copyright:200});
function cleanCanvasFooterCopy(raw){
 const copy=Object.fromEntries(Object.entries(canvasFooterCopyLimits).filter(([key])=>typeof raw?.[key]==="string").map(([key,max])=>[key,s(raw[key],max)]));
 return Object.keys(copy).length?{footerCopy:copy}:{};
}
export function cleanBuildzyCanvas(v){
  if(!v||v.version!==1)return undefined;
  const pages={};let capacity=48;
  for(const key of Object.keys(canvasPages)){
    const p=v.pages?.[key];if(!p||typeof p!=="object"||Array.isArray(p))continue;
    const seen=new Set();
    const blocks=Array.isArray(p.blocks)?p.blocks.slice(0,18).flatMap(x=>{
      if(capacity<1||typeof x?.id!=="string"||!/^control-[a-z0-9-]{1,35}$/.test(x.id)||seen.has(x.id))return [];
      const b=cleanCanvasBlock(x);
      if(!b||["products","shelf","tiles","lookbook","routine","finder"].includes(b.type)&&key!=="home")return [];
      seen.add(x.id);capacity--;return [b];
    }):[];
    pages[key]={blocks:cleanCanvasParents(blocks),layout:one(p.layout,["flow","free"],"flow"),color:canvasColor(p.color),image:canvasUrl(p.image),...palette(p)};
  }
  const menu=v.menu?readStoreMenu(v.menu):null;
  const cardTemplates=cleanCanvasCardTemplates(v.cardTemplates);
  const cardTemplate=cardTemplates.find(x=>x.id===v.cardTemplateId);

  return {version:1,pages,...palette(v,"footerAppearance"),...cleanCanvasFooterCopy(v.footerCopy),...(v.welcome?{welcome:cleanWelcomePopup(v.welcome,{imageUrl:canvasUrl,link:canvasLink})}:{}),...(v.accountAppearance?{accountAppearance:cleanCanvasAccountAppearance(v.accountAppearance)}:{}),...(v.announcement?{announcement:cleanCanvasAnnouncement(v.announcement)}:{}),...(typeof v.search==="string"&&(Object.hasOwn(canvasSearchSlots,v.search)||v.search==="hidden")?{search:v.search}:{}),...(typeof v.searchPlaceholder==="string"?{searchPlaceholder:s(v.searchPlaceholder,80)}:{}),...(typeof v.searchIcon==="boolean"?{searchIcon:v.searchIcon}:{}),...(Array.isArray(v.headerActions)?{headerActions:cleanCanvasHeaderActions(v.headerActions)}:{}),...(typeof v.templateId==="string"&&/^[a-z0-9][a-z0-9_-]{0,79}$/.test(v.templateId)?{templateId:v.templateId}:{}),...(v.cart?{cart:cleanCanvasCart(v.cart)}:{}),...(menu&&!menuValidationError(menu)?{menu:{...menu,row:v.menu.row==="two-row"?"two-row":"inline",...(typeof v.menu.mega==="boolean"?{mega:v.menu.mega}:{})}}:{}),...(v.header?{header:cleanCanvasHeader(v.header)}:{}),...(cardTemplates.length?{cardTemplates}:{}),...(cardTemplate?{cardTemplateId:cardTemplate.id,card:cardTemplate.card}:v.card?{card:cleanCanvasCard(v.card)}:{})};
}
export function moveCanvasBlock(blocks,id,index,left){
  const from=blocks.findIndex(x=>x.id===id);
  if(from<0)return blocks;
  const next=blocks.slice(),[b]=next.splice(from,1);
  const at=Math.max(0,Math.min(next.length,index-(from<index?1:0)));
  next.splice(at,0,left===undefined?b:{...b,left:num(left,0,100-b.width,0)});
  return next;
}
export function recommendCanvasLogo(width,height,existing={}){
  const ratio=width>0&&height>0?width/height:1;
  const wide=ratio>=1.65;
  return {...cleanCanvasHeader(existing),desktop:"left",mobile:"center",desktopWidth:wide?150:48,mobileWidth:wide?100:38,showName:!wide,fit:"natural"};
}
