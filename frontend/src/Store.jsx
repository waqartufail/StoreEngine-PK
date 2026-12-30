import "./storeHeaderColors.css";
import {visiblePoll} from "../local/polling.mjs";
import PaymentIdentity from "./PaymentIdentity";
import {CanvasLookbook} from "./CanvasLookbook";
import ShoppingAssistant from "./ShoppingAssistant";
import {MobileAppControl,MobilePushControl,NativePairControl} from "./MobileApp";
import WholesaleStore from "./WholesaleStore";
import {CanvasCartSummary} from "./CanvasCart";
import StoreSupport from "./StoreSupport";
import CanvasHeaderRow,{CanvasHeaderAction} from "./CanvasHeaderRow";
import CanvasRoutine from "./CanvasRoutine";
import {CanvasQuickLook,canvasQuickLookFor} from "./CanvasQuickLook";
import {CanvasRetailLayout,CanvasShelfCard,CanvasShoppingTiles,canvasShelfProducts} from "./CanvasRetail";
import {canvasProductsSettings,canvasFinderAnswers,canvasCardForSlot,canvasShelfPromotion,canvasAnnouncementFor,canvasHeaderSearchIcon} from "../../checkout-service/buildzyCanvas.mjs";
import {CanvasIcon,CanvasBlock,CanvasProductCard,CanvasPage,canvasBackground,canvasGridStyle,canvasAddText,useCanvasMobileGrid} from "./CanvasSurface";
import {cartSource,observeCart} from "./cartAnalytics";
import {trackPerformance} from "./performanceTracking";
import {sessionSocialAttribution,socialLanding} from "../../checkout-service/socialAttribution.mjs";
import {parseSafepayReturn} from "./safepayReturn.mjs";
import {discountAmounts,rewardAmount} from "../../checkout-service/growthPolicy.mjs";
import {useMerchantTracking,merchantEvent} from "./merchantTracking";
import {useProductDiscovery,DiscoveryCardActions,DiscoveryOverlays,RecentShelf,TogetherShelf} from "./ProductDiscovery";
import {cleanAdvancedStore} from "../../checkout-service/advancedStore.mjs";
import {AnnouncementBar,SearchModal,useWishlist,WishButton,WishlistModal,CategoryCards,CollectionShelves,PolicyPage,WishlistPage,wishlistUrl,MissingPage,ConsentBanner,analyticsAllowed} from "./AdvancedStore";
import {Heart} from "lucide-react";
import {useProgressiveList} from "./useProgressiveList.js";
import VariantSelector,{useVariantSelection} from "./VariantSelector.jsx";
import {CanvasProductsList} from "./CanvasProductsList";
import CustomerPreview from "./CustomerPreview";
import {flowSteps,stepNames} from "./checkoutJourney.js";
import {discover,recentProducts} from "./discovery.js";
import JourneyReceipt from "./JourneyReceipt";
import EmbeddedGateway from "./EmbeddedGateway";
import {trustedHostedUrl,validEmbeddedDescriptor,gatewaySupportsMarket} from "../../checkout-service/paymentCatalog.mjs";
import {embeddedPreparationAllowed} from "./embeddedPaymentFlow.mjs";
import {journeySectionVisible} from "./checkoutJourney.js";
import "./launchStudio.css";
import CustomerAccount,{customerAccountsEnabled} from "./CustomerAccount";
import StoreAccountMenu from "./StoreAccountMenu";
import { freshId } from "./freshId";
import { NewsletterSignup } from "./CustomerFeatures";
import { readDesign } from "./storeDesign";
import {StudioRoot,StudioSection,StudioBanner} from "./StudioSurface";
import {studioTargets} from "./universalDesign.js";
import { Description } from "./Description";
import MarketingPopup from "./MarketingPopup";
import CanvasWelcomePopup from "./CanvasWelcomePopup";
import StoreStatus, { rememberStoreName, rememberStoreLogo } from "./StoreStatus";
import ProductShare from "./ProductShare";
import { shippingCents, normalizeCity } from "./shippingRates.js";
import { Showcase } from "./HomeSections";
import NetSize from "./NetSize";
import {
  categories,
  storeCategories,
  matchesCategory,
  sortProducts,
} from "./categories";
import { visibleLanguages, localeName, translator, direction } from "./storeLocale";
import {marketShipping,marketWeightAllowed,convertedEstimate,customsEstimate} from "../../checkout-service/marketRules.mjs";
import {marketCommerce,marketProductAllowed,marketPrice,marketPaymentAllowed} from "../../checkout-service/marketCommerce.mjs";
import StorefrontFooter,{JourneyStoreFooter} from "./StorefrontFooter";
import StoreBanner from "./StoreBanner";
import StoreMenu from "./StoreMenu";
import { readStoreMenu } from "./menuConfig";
import { ShoppingBag, Search, ArrowRight, RotateCcw } from "lucide-react";
import "./storefrontPolish.css";
import TemplateExperience from "./TemplateExperience";
import ProductPage, { ProductPhoto } from "./ProductPage";
import { link, logo, scrollToCatalog, storefrontUrl } from "./navigation";
import { engineFavicon } from "./ui";
import { useStoreVisit } from "./useStoreVisit";
import React, { useEffect, useState, useRef, useMemo } from "react";
import {
  Header,
  Field,
  Select,
  Message,
  api,
  money,
  useAction,
  useTheme,
} from "./ui";
function storedReceipt(key) {
  try {
    const number = new URL(location.href).searchParams.get("order");
    const saved = JSON.parse(sessionStorage.getItem(key) || "null");
    return saved && String(saved.id) === number ? saved : null;
  } catch {
    return null;
  }
}
function receiptUrl(id) {
  const url = new URL(location.href);
  if (id) url.searchParams.set("order", String(id));
  else url.searchParams.delete("order");
  history.replaceState(history.state, "", url);
}
// Payment credentials are scoped to origin, store and payment ID, not cart page path.
const paymentStorageKey=(slug,id)=>"buildzy.sandbox.payment."+slug+"."+id;
function paymentAccessFor(slug,id,cartKey){
 try{
  const direct=sessionStorage.getItem(paymentStorageKey(slug,id))||sessionStorage.getItem(cartKey+".payment."+id);
  if(direct)return direct;
  const suffix="."+slug+".payment."+id;
  for(let i=0;i<sessionStorage.length;i++){const k=sessionStorage.key(i);if(k?.startsWith("nw.bag.")&&k.endsWith(suffix)){const v=sessionStorage.getItem(k);if(v)return v;}}
 }catch{}
 return "";
}
function newBag() {
  return { items: {}, requestId: freshId() };
}
function readBag(key) {
  try {
    const b = JSON.parse(localStorage.getItem(key));
    return b?.items && b?.requestId ? b : newBag();
  } catch {
    return newBag();
  }
}
export function Directory() {
  useTheme(null);
  return <StoreStatus mode="welcome"/>;
}
function CatalogCard({p,slug,brand,logo,home,design,t,fmt,catLabel,bag,change,reserveVariant,wish,discovery,canvasSlot,sectionPromo,shelf}){
  const [selected,setSelected]=useVariantSelection(p);
  const variants=p.variants||[];
  const variant=variants.find(v=>v.id===selected);
  const itemId=variant?p.id+":"+variant.id:p.id;
  const available=variant?variant.stock:p.stock;
  const detailUrl=link("/store/"+slug+"/products/"+p.id);
  const requiresChoice=variants.length>0;
  const detailMode=requiresChoice&&design.cardVariantMode==="detail";
  const disabled=detailMode?p.stock<=0:(requiresChoice&&!variant)||available<=(bag.items[itemId]||0);
  const sections={
    Meta:<div className="meta"><span>{categories(p.category).map(catLabel).join(", ")}</span><span>{available?available+" "+t("available"):t("Out of stock")}</span></div>,
    Name:<h3 className="cardName" title={p.name}><a href={detailUrl}>{p.name}</a></h3>,
    Unit:<div className="cardUnit"><NetSize product={p}/></div>,
    Description:<div className="cardDescriptionWrap"><a className="cardDescription" href={detailUrl} aria-label={p.description||t("Product details")}>{p.description}</a></div>,
    Promo:sectionPromo?(p.price>p.salePrice&&!sectionPromo.was?<div className="cardPromo"><del>{fmt(p.price)}</del></div>:null):
      p.promoLabel?<div className="cardPromo"><span className="statusPill">{p.promoLabel}</span>{" "}<del>{fmt(p.price)}</del></div>:null,
    Variant:requiresChoice&&!detailMode?<VariantSelector product={p} mode={design.cardVariantMode} value={variant?.id||""} onChange={setSelected} t={t} compact/>:reserveVariant?<div className="bzVariantPlaceholder" aria-hidden="true"/>:null,
    Buy:<div className="cardBuy" data-action-layout={design.cardActionWidth}><strong>{fmt(p.salePrice)}</strong><button type="button" className="add bzCardAction" data-action-style={design.cardActionStyle} aria-label={detailMode?"Choose options for "+p.name:"Add "+p.name+" to bag"} disabled={disabled} onClick={()=>detailMode?location.assign(detailUrl):change(itemId,(bag.items[itemId]||0)+1)}>{detailMode?t("Choose options"):design.cardActionLabel==="text"?t("Add to bag"):"+"}</button></div>,
    Share:home?.productShareEnabled==="on"&&design.sharePosition!=="hidden"?<ProductShare home={home} slug={slug} product={p} t={t}/>:null
  };
  if(design.canvas?.card){
    const config=canvasCardForSlot(design.canvas.card,canvasSlot?.index,canvasSlot?.columns,p.id);
    const cardMode=detailMode?"select":design.cardVariantMode;
    const variantPicker=requiresChoice?<VariantSelector product={p} mode={cardMode} value={variant?.id||""} onChange={setSelected} t={t} compact/>:null;
    const quick=canvasQuickLookFor(config,shelf?.quickLook,shelf?shelf.quickView:discovery?.config.quick);
    return <CanvasProductCard quick={quick} onQuick={quick?()=>discovery?.openQuick(p):undefined} config={config} product={{...p,imageUrl:p.imageUrl||p.gallery?.[0]||brand.logo||logo}}
      url={storefrontUrl(detailUrl).href} price={fmt(p.salePrice)}
      preview={Boolean(window.NW_LOCAL?.preview)} test
      add={<button type="button" className="cta" aria-label={"Add "+p.name+" to bag"} disabled={(requiresChoice&&!variant)||available<=(bag.items[itemId]||0)} onClick={()=>change(itemId,(bag.items[itemId]||0)+1)}>{available<=0 && (!requiresChoice||variant) ? t("Out of stock") : canvasAddText(config,t)}</button>}
      variantControl={variantPicker} wishlist={wish&&<WishButton product={p} wish={wish}/>}/>;
  }
  const quick=shelf?canvasQuickLookFor(null,shelf.quickLook,shelf.quickView):null;
  const quickTrigger=quick&&<CanvasQuickLook quick={quick} product={p} onOpen={()=>discovery?.openQuick(p)}/>;
  const photo=(<a className="photo" aria-label={"View "+p.name+" details"} href={detailUrl}>
    <ProductPhoto sources={[p.imageUrl,...(p.gallery||[]),brand.logo,logo]} alt={p.seo?.imageAlt||p.name} lazy className={!p.imageUrl&&!p.gallery?.length?"placeholder":""}/>
  </a>);
  const order=Object.keys(sections).sort((a,b)=>Number(design["card"+a+"Position"]?.slice(4))-Number(design["card"+b+"Position"]?.slice(4)));
  return <article className="product bzIndependentCard" data-variant-mode={design.cardVariantMode} data-card-template={design.cardTemplate} data-card-spacing={design.cardSpacing} data-card-surface={design.cardSurface} data-photo-fit={design.cardPhotoFit} style={{"--bz-card-ratio":design.cardPhotoRatio}}>
    {quick&&quick.placement!=="below"?<div className="bzCanvasQuickAnchor">{photo}<div className="bzCanvasQuickLookLayer">{quickTrigger}</div></div>:photo}
    <DiscoveryCardActions p={p} d={shelf?{...discovery,config:{...discovery.config,quick:false}}:discovery}/>
    {quick?.placement==="below"&&quickTrigger}
    {wish&&<WishButton product={p} wish={wish}/>}
    <div className="info">{order.map(k=>sections[k]&&design["card"+k+"Visible"]!=="off"?<div key={k} className="bzCardElement" data-element={k.toLowerCase()} data-align={design["card"+k+"Align"]} data-size={design["card"+k+"Size"]}>{sections[k]}</div>:null)}</div>
  </article>;
}

function AutoEmbeddedFields({enabled,prepare,children}){
 const action=React.useRef(prepare);action.current=prepare;
 const requested=React.useRef(false);
 React.useEffect(()=>{if(enabled&&!requested.current){requested.current=true;void action.current();}},[enabled]);
 return children;
}
export default function Store({ slug, productId: requestedProduct }) {
  const canvasMobileGrid=useCanvasMobileGrid();
  const path = "/stores/" + encodeURIComponent(slug),
    key = "nw.bag." + (window.NW_LOCAL?.scope || "/store/" + slug) + "." + slug,
    receiptKey = key + ".receipt";
  const [embeddedPayment,setEmbeddedPayment]=useState(null),[resumePayment,setResumePayment]=useState(null),[resumeBusy,setResumeBusy]=useState(false);
  const [data, set] = useState(null),
    [failure, fail] = useState(""),
    [bag, setBag] = useState(() => readBag(key)),
    [drawer, open] = useState(()=>/^(bag|checkout|journey-)/.test(window.NW_LOCAL?.preview||"")),
    [checkout, check] = useState(()=>/^(checkout|journey-)/.test(window.NW_LOCAL?.preview||"")),
    [journeyStep,setJourneyStep]=useState(0),[paymentReference,setPaymentReference]=useState(""),[savedPayment,setSavedPayment]=useState(""),
    [deliveryCity, setDeliveryCity] = useState(""),
    [couponInput,setCouponInput] = useState(""), [couponQuote,setCouponQuote] = useState(null);
  const productId=requestedProduct?(String(data?.products?.find(p=>String(p.id)===String(requestedProduct)||p.seo?.urlSlug===requestedProduct||p.seo?.slugHistory?.includes(requestedProduct))?.id||requestedProduct)):undefined;
  const [historyVersion,setHistoryVersion]=useState(0);
  const [inStock,setInStock]=useState(false),[minPrice,setMinPrice]=useState(""),[maxPrice,setMaxPrice]=useState("");
  const couponAction = useAction();
  const giftAction=useAction(),recoveryAction=useAction();
  const [giftInput,setGiftInput]=useState(""),[giftQuote,setGiftQuote]=useState(null),[recoveryConsent,setRecoveryConsent]=useState(false),[smsConsent,setSmsConsent]=useState(false);
  const [rewardBalance,setRewardBalance]=useState(0),[requestedPoints,setRequestedPoints]=useState(0);
  const [customerAccount,setCustomerAccount]=useState(null),[customerMode,setCustomerMode]=useState("");
  useEffect(()=>{if(!customerAccount?.token)return;const ping=()=>api("/stores/"+encodeURIComponent(slug)+"/customer/presence","POST",{firebaseIdToken:customerAccount.token}).catch(()=>{});const timer=visiblePoll(ping,30000,{immediate:true,focus:false});return()=>timer();},[slug,customerAccount?.token]);
  const [welcomeBusy,setWelcomeBusy]=useState(false);
  useEffect(()=>{let live=true;setRewardBalance(0);setRequestedPoints(0);if(customerAccount&&data?.rewards)api(path+"/customer/rewards","POST",{operation:"list",firebaseIdToken:customerAccount.token}).then(r=>{if(live)setRewardBalance(r.balance||0);}).catch(()=>{});return()=>{live=false;};},[customerAccount?.token,path,data?.rewards?.redeem]);
  const socialSource=()=>{if(window.NW_LOCAL?.preview||window.NW_LOCAL?.simulated||!data?.brand)return null;const allowed=data.metaCheckout?.enabled!==false&&analyticsAllowed(slug,data.brand.homepage?.advancedStore?.consent?.enabled);let storage;try{storage=sessionStorage;}catch{}return sessionSocialAttribution({href:location.href,referrer:document.referrer,store:slug,allowed,storage});};
  useEffect(()=>{socialSource();},[slug,data?.brand]);
  useEffect(()=>{const code=new URLSearchParams(location.search).get("affiliate");if(data?.affiliateEnabled&&/^[A-F0-9]{20}$/.test(code||""))try{sessionStorage.setItem("buildzy.affiliate."+slug,code);if(!window.NW_LOCAL?.preview&&!window.NW_LOCAL?.simulated&&analyticsAllowed(slug,data?.brand?.homepage?.advancedStore?.consent?.enabled)){const key="buildzy.affiliate.click."+slug+"."+code;const id=sessionStorage.getItem(key)||freshId();sessionStorage.setItem(key,id);api("/stores/"+slug+"/affiliate-click","POST",{code,id,analyticsConsent:true}).catch(()=>{});}}catch{}},[slug,data?.affiliateEnabled]);
  const wish=useWishlist(slug,customerAccount),[wishOpen,setWishOpen]=useState(false),[searchOpen,setSearchOpen]=useState(false);
  const designConfig=useMemo(()=>readDesign(data?.brand?.homepage?.layout),[data?.brand?.homepage?.layout]),journey=designConfig.journey,flow=journey[window.NW_LOCAL?.preview?window.NW_LOCAL.previewCustomer||"guest":customerAccount?"signed":"guest"],steps=flowSteps(flow),step=steps[Math.min(journeyStep,steps.length-1)];
  const journeyPreview=window.NW_LOCAL?.preview||"";
  const stepVisible=k=>journeyPreview==="checkout"||journeyPreview==="journey-"+k||(!journeyPreview.startsWith("journey-")&&journeySectionVisible(flow,step,k));
  const configuredCart=designConfig.canvas?.cart;
  const cartDesign=checkout?undefined:configuredCart;
  const cartLayout=cartDesign?.layout;
  const fullJourney=checkout||(cartLayout&&cartLayout!=="default"?cartLayout==="page":flow.entry!=="drawer"||flow.mode!=="one");
  const lastStep=step===steps.at(-1);
  function analyticsEvent(name,details={}){if(data?.brand&&["add_to_cart","begin_checkout","purchase"].includes(name))trackPerformance(slug,analyticsAllowed(slug,cleanAdvancedStore(data.brand.homepage?.advancedStore).consent.enabled),name,name==="purchase"?{orderId:details.transaction_id,requestId:bag.requestId}:{});merchantEvent(data?.brand?.seo,analyticsAllowed,slug,!!window.NW_LOCAL?.preview,name,details);}
  function analyticsItem(id,quantity){const [productId,variantId]=String(id).split(":");const p=data?.products?.find(x=>String(x.id)===productId);if(!p)return null;return {item_id:productId,item_name:p.name,item_category:p.category||"",...(variantId?{item_variant:variantId}:{}),price:Number(p.salePrice)||0,quantity};}
  function analyticsItems(){return Object.entries(bag.items).map(([id,q])=>analyticsItem(id,q)).filter(Boolean);}
  function beginCheckout(){const items=analyticsItems();analyticsEvent("begin_checkout",{currency:"PKR",value:items.reduce((n,x)=>n+x.price*x.quantity,0),items});setJourneyStep(0);check(true);open(true);}
  function openBag(){if(flow.entry==="checkout"&&(!configuredCart||configuredCart.layout==="default"))beginCheckout();else{analyticsEvent("view_cart",{currency:"PKR",items:analyticsItems()});check(false);open(true);}}
  useEffect(()=>{setJourneyStep(0);setSavedPayment("");if(!customerAccount||!flow.savedPayment)return;let live=true;api(path+"/customer/payments","POST",{operation:"list",firebaseIdToken:customerAccount.token}).then(r=>{if(live&&r?.method){setSavedPayment(r.method);selectPay(r.method);}}).catch(()=>{});return()=>{live=false;};},[customerAccount?.token,flow.savedPayment,path]);
  const customerEnabled=customerAccountsEnabled()&&data?.brand?.homepage?.customerAuth?.enabled!==false;
  const previewCheckout=/^(bag|checkout|journey-)/.test(journeyPreview);
  const [country,setCountry]=useState(()=>{if(window.NW_LOCAL?.marketCountry)return window.NW_LOCAL.marketCountry;const c=new URLSearchParams(location.search).get("market");if(/^[A-Z]{2}$/.test(c||""))return c;try{return sessionStorage.getItem("buildzy.market."+slug)||"PK";}catch{return "PK";}}),[fulfillment,setFulfillment]=useState("delivery");
  const [savedAddresses,setSavedAddresses]=useState([]),[delivery,setDelivery]=useState({customerName:"",phone:"",address:""});
  useEffect(()=>{let live=true;setSavedAddresses([]);if(customerAccount&&checkout&&flow.savedAddress)api(path+"/customer/addresses","POST",{operation:"list",firebaseIdToken:customerAccount.token}).then(rows=>{if(live)setSavedAddresses(rows);}).catch(()=>{});return()=>{live=false;};},[customerAccount,checkout,path,flow.savedAddress]);
  const [analyticsChoice,setAnalyticsChoice]=useState(0);
  useEffect(()=>{const changed=()=>setAnalyticsChoice(n=>n+1);window.addEventListener("buildzy-consent",changed);return()=>window.removeEventListener("buildzy-consent",changed);},[]);
  const analyticsGranted=!!data?.brand&&analyticsAllowed(slug,cleanAdvancedStore(data.brand.homepage?.advancedStore).consent.enabled);
  useStoreVisit(data?.brand?.slug === slug ? slug : null,analyticsGranted);
  useEffect(()=>{if(!data?.brand||data.brand.slug!==slug)return;const send=()=>{const allowed=analyticsAllowed(slug,cleanAdvancedStore(data.brand.homepage?.advancedStore).consent.enabled);cartSource(slug,allowed);observeCart(slug,allowed,bag,checkout);};send();window.addEventListener("buildzy-consent",send);return()=>window.removeEventListener("buildzy-consent",send);},[slug,data?.brand?.slug,data?.brand?.homepage?.advancedStore?.consent?.enabled,bag,checkout]);
  useEffect(()=>{if(!data?.brand||data.brand.slug!==slug)return;const visit=()=>{if(!document.hidden)trackPerformance(slug,analyticsAllowed(slug,cleanAdvancedStore(data.brand.homepage?.advancedStore).consent.enabled),"visit");};const timer=visiblePoll(visit,30000,{immediate:true,focus:false});window.addEventListener("buildzy-consent",visit);return()=>{timer();window.removeEventListener("buildzy-consent",visit);};},[slug,data?.brand?.slug,data?.brand?.homepage?.advancedStore?.consent?.enabled]);
  const [category, cat] = useState(
      () => new URL(location.href).searchParams.get("category") || "",
    ),
    [sort, setSort] = useState("relevance"),
    [chosen, chooseLang] = useState(() => {
      try {
        return localStorage.getItem(key + ".language") || "";
      } catch {
        return "";
      }
    }),
    [search, find] = useState(()=>new URL(location.href).searchParams.get("search")||""),
    [pay, selectPay] = useState(""),
    [receipt, accept] = useState(() => storedReceipt(receiptKey));
  const [offer, setOffer] = useState(() => {
    try {
      return localStorage.getItem(key + ".welcome") || "";
    } catch {
      return "";
    }
  });
  function claim(code) {
    setOffer(code);
    try {
      if (code) localStorage.setItem(key + ".welcome", code);
      else localStorage.removeItem(key + ".welcome");
    } catch {}
  }
  const a = useAction();
  const [gatewayMessage,setGatewayMessage]=useState("");
  useEffect(()=>{
    if(window.NW_LOCAL?.preview||embeddedPayment)return;
    const params=new URLSearchParams(location.search);
    if(!params.has("buildzyPayment"))return;
    const returned=parseSafepayReturn(location.search);
    if(!returned){setGatewayMessage("Invalid payment return address. Contact the store before paying again.");return;}
    const {paymentId,tracker}=returned;
    const access=paymentAccessFor(slug,paymentId,key);
    if(!access&&!/^track_[a-zA-Z0-9-]+$/.test(tracker)){setGatewayMessage("Payment session is unavailable in this browser. Contact the store before paying again.");return;}
    let stopped=false,timer,attempts=0,failures=0;
    const poll=async()=>{try{
      const r=await api(path+"/payment-status","POST",{id:paymentId,access,tracker});
      failures=0;
      if(stopped)return;
      if(r.status==="paid"&&!r.order){setGatewayMessage("Sandbox payment verified. Contact the store for your order receipt. Do not pay again.");return;}
      if(r.status==="paid"&&r.order){const u=new URL(location.href);u.searchParams.delete("buildzyPayment");u.searchParams.delete("tracker");history.replaceState(history.state,"",u);sessionStorage.setItem(receiptKey,JSON.stringify(r.order));receiptUrl(r.order.id);sessionStorage.removeItem(key+".payment."+paymentId);sessionStorage.removeItem(paymentStorageKey(slug,paymentId));accept(r.order);setBag(current=>current.requestId===paymentId?newBag():current);setGatewayMessage("Sandbox payment verified.");open(false);check(false);load();return;}
      if(r.status==="review"){setGatewayMessage("Sandbox payment was captured but the order needs merchant review. Do not pay again.");return;}
      if(r.status==="failed"){setGatewayMessage("Sandbox session could not be created. No order was placed.");return;}
      if(r.resumeEmbedded&&access){setResumePayment({id:paymentId,access,tracker});setGatewayMessage("Payment has not started. Resume your existing secure card payment.");return;}
      setResumePayment(null);setGatewayMessage("Awaiting Sandbox payment verification. Do not pay again.");
    }catch(e){failures=Math.min(2,failures+1);if(!stopped){const status=Number.isInteger(e.status)?`HTTP ${e.status}`:"connection error";setGatewayMessage("Payment verification unavailable ("+status+"). "+(window.NW_LOCAL?.authEnvironment==="dev"||location.origin==="https://storeengine-dev-web.pages.dev"?String(e.message||"").slice(0,180)+" ":"")+"Contact the store before paying again.");}}
    if(!stopped&&++attempts<20)timer=setTimeout(poll,3000*2**failures);
    };poll();return()=>{stopped=true;clearTimeout(timer);};
  },[path,key,receiptKey,embeddedPayment]);
  useTheme(data?.brand);
  useEffect(()=>{
    const previousTitle=document.title;
    const product=productId?data?.products?.find(p=>p.id===Number(productId)):null;
    const params=new URLSearchParams(location.search),pageId=params.get("page"),policyId=params.get("policy");
    const page=pageId?readDesign(data?.brand?.homepage?.layout).pages[pageId]:null;
    const footer=cleanAdvancedStore(data?.brand?.homepage?.advancedStore).footer;
    const policy=policyId&&footer.enabled?footer.links.find(x=>x.kind==="policy"&&x.id===policyId&&x.published):null;
    const contentKind=params.has("category")?"category":params.has("collection")?"collection":null;const contentParam=contentKind?params.get(contentKind):null;const contentEntry=contentKind?Object.entries(data?.brand?.seo?.contentSeo?.[contentKind]||{}).find(([n,v])=>n===contentParam||v.urlSlug===contentParam||v.slugHistory?.includes(contentParam)):null;const blog=data?.brand?.seo?.blog?.find(x=>x.slug===params.get("blog")&&x.published);const record=product||blog||(page?.published?page:null)||policy||(data&&contentKind?{name:contentEntry?.[0]||contentParam,seo:contentEntry?.[1]}:null);
    const seo=record?record.seo:data?.brand?.seo;
    const title=record?(seo?.title||(record.name||record.title||record.label)+" | "+data.brand.name):(data?.brand?.seo?.title||data?.brand?.browserTitle||data?.brand?.name||"Buildzy");
    const description=(seo?.description||product?.description||"").replace(/<[^>]*>/g," ").replace(/\\s+/g," ").trim().slice(0,320);
    const nodes=[];
    for(const [name,content] of [["description",description],["robots",!data||receipt||productId&&!product||pageId&&!page?.published||policyId&&!policy||data.brand?.seo?.noindex||seo?.noindex?"noindex,follow":"index,follow"]]){
      let node=document.head.querySelector(`meta[name="${name}"]`);const existing=!!node;const old=node?.getAttribute("content");if(!node){node=document.createElement("meta");node.name=name;document.head.appendChild(node);}node.content=content;nodes.push({node,existing,old});
    }
    for(const [property,content] of [["og:title",seo?.socialTitle||title],["og:description",seo?.socialDescription||description],["og:image",seo?.socialImage||product?.imageUrl||data?.brand?.logo||""]]){
      if(!content)continue;
      let node=document.head.querySelector('meta[property="'+property+'"]');const existing=!!node;const old=node?.getAttribute("content");if(!node){node=document.createElement("meta");node.setAttribute("property",property);document.head.appendChild(node);}node.content=content;nodes.push({node,existing,old});
    }
    document.title=title;
    return()=>{document.title=previousTitle;for(const {node,existing,old} of nodes){if(!existing)node.remove();else if(old===null)node.removeAttribute("content");else node.content=old;}};
  },[data,productId,receipt]);
  useMerchantTracking({slug,seo:data?.brand?.seo,allowed:analyticsAllowed,preview:!!window.NW_LOCAL?.preview,productId});
  const trackedItem=useRef("");useEffect(()=>{const p=data?.products?.find(x=>String(x.id)===String(productId));if(!p||!analyticsAllowed(slug,true)||!window.dataLayer)return;const k=slug+":"+p.id;if(trackedItem.current===k)return;trackedItem.current=k;analyticsEvent("view_item",{currency:"PKR",value:Number(p.salePrice)||0,items:[analyticsItem(p.id,1)].filter(Boolean)});},[data,productId,slug]);
  const cfg = useMemo(()=>visibleLanguages(data?.brand.languages),[data?.brand.languages]);
  const requestedLang=new URLSearchParams(location.search).get("lang");
  const fixedMarket=window.NW_LOCAL?.marketCountry||data?.regionalDomainCountry;
  const activeMarket=data?.marketRules?.find(r=>r.country===country&&r.enabled),preferredLanguage=marketCommerce(activeMarket).language;
  const lang = window.NW_LOCAL?.preview&&Object.hasOwn(cfg.packs,chosen)?chosen:requestedLang&&Object.hasOwn(cfg.packs,requestedLang)?requestedLang:preferredLanguage&&Object.hasOwn(cfg.packs,preferredLanguage)?preferredLanguage:cfg.default;
  const t = useMemo(()=>translator(lang, cfg),[lang,cfg]);
  const products = useMemo(()=>{
    const at=Date.now();
    return (data?.products||[]).filter(p=>marketProductAllowed(activeMarket,p.id)).map(p=>{
      const salePrice=marketPrice(activeMarket,p,at);
      const stock=p.marketStock?.[country];
      const variants=p.variants||[];
      const local=(field)=>t("p:"+p.id+":"+field,p[field]||"");
      return {...p,price:Math.max(p.price,salePrice),salePrice,stock:stock?.stock??p.stock,
        variants:stock?.variants?variants.map(v=>({...v,stock:stock.variants[v.id]??v.stock})):variants,
        name:local("name"),description:local("description"),details:local("details"),
        disclosures:local("disclosures"),promoLabel:local("promoLabel")};
    });
  },[data?.products,t,activeMarket,country,data?.revision]);
  function chooseMarket(value){if(window.NW_LOCAL?.marketCountry||data?.regionalDomainCountry)return;setCountry(value);setFulfillment("delivery");setCouponQuote(null);setAutoQuote(null);try{sessionStorage.setItem("buildzy.market."+slug,value);const u=new URL(location.href);u.searchParams.set("market",value);history.replaceState(history.state,"",u);}catch{}}
  const discoveryConfig=cleanAdvancedStore(data?.brand?.homepage?.advancedStore).discovery;
  const productDiscovery=useProductDiscovery(slug,discoveryConfig,productId,products,bag,setBag,freshId,x=>{const item=analyticsItem(x.variantId?x.productId+":"+x.variantId:x.productId,x.quantity);if(item)analyticsEvent("add_to_cart",{currency:"PKR",value:item.price*item.quantity,items:[item]});});
  const suggestions = useMemo(()=>search.trim()?discover(products,search).slice(0,5):[],[products,search]);
  const effectiveCategory=Object.entries(data?.brand?.seo?.contentSeo?.category||{}).find(([name,v])=>name===category||v.urlSlug===category||v.slugHistory?.includes(category))?.[0]||category;
  const matches = useMemo(()=>discover(products.filter(p=>matchesCategory(p.category,effectiveCategory)),search,{inStock,min:Number(minPrice)||0,max:maxPrice===""?Infinity:Number(maxPrice)}),[products,effectiveCategory,search,inStock,minPrice,maxPrice]);
  const catalogDesign=designConfig;
  const filtered=useMemo(()=>search.trim()&&sort==="relevance"?matches:sortProducts(matches,sort==="relevance"?"new":sort),[search,sort,matches]);
  // Keep the full result set for search and sorting. Bound initial card work even
  // on large legacy grids, retaining the observer and keyboard fallback.
  const lazy=catalogDesign.catalogLazyLoading==="on";
  // readDesign fills in "off" even for an unset preference. Only adapt
  // unconfigured grids. Preserve the merchant's explicit "show all" choice.
  const rawLayout=data?.brand?.homepage?.layout;
  const showAll=useMemo(()=>{
    try{return JSON.parse(rawLayout||"{}")?.catalogLazyLoading==="off";}
    catch{return false;}
  },[rawLayout]);
  const largeGrid=!lazy&&!showAll&&filtered.length>200;
  const batch=largeGrid?48:(Number(catalogDesign.catalogInitialCount.slice(1))||12);
  const hasVariants=useMemo(()=>filtered.some(p=>p.variants?.length>0),[filtered]);
  const catalogReset=JSON.stringify([slug,country,lang,category,search,sort,inStock,minPrice,maxPrice,batch,catalogDesign.catalogLazyLoading,largeGrid]);
  const progressive=useProgressiveList(filtered.length,batch,lazy||largeGrid,catalogReset);
  const lastSearch=useRef("");
  useEffect(()=>{lastSearch.current="";},[slug]);
  useEffect(()=>{const term=search.trim().toLowerCase();if(!term){lastSearch.current="";return;}if(!data||!analyticsAllowed(slug,cleanAdvancedStore(data?.brand?.homepage?.advancedStore).consent.enabled)||productId||receipt||window.NW_LOCAL?.preview||term.length<2||term===lastSearch.current)return;const timer=setTimeout(()=>{if(!analyticsAllowed(slug,cleanAdvancedStore(data?.brand?.homepage?.advancedStore).consent.enabled))return;lastSearch.current=term;api(path+"/search-analytics","POST",{analyticsConsent:analyticsAllowed(slug,cleanAdvancedStore(data?.brand?.homepage?.advancedStore).consent.enabled),term,noResults:discover(products,term).length===0}).catch(()=>{});},1200);return()=>clearTimeout(timer);},[search,products,data,productId,receipt,path]);
  const catLabel = (name) => t("category:" + name.toLowerCase(), name);
  const fmt = (n) =>
    lang === "en"
      ? money(n)
      : new Intl.NumberFormat(lang, {
          style: "currency",
          currency: "PKR",
          maximumFractionDigits: 2,
        }).format(n);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = direction(lang);
    return () => {
      document.documentElement.lang = "en";
      document.documentElement.dir = "ltr";
    };
  }, [lang]);
  function setLanguage(value) {
    if(!Object.hasOwn(cfg.packs,value))return;
    if(!window.NW_LOCAL?.preview){const u=new URL(location.href);if(value===cfg.default)u.searchParams.delete("lang");else u.searchParams.set("lang",value);location.assign(u.href);return;}
    chooseLang(value);
    try {
      localStorage.setItem(key + ".language", value);
    } catch {}
  }
  useEffect(() => {
    const focus = window.NW_LOCAL?.preview;
    if(focus&&data){const selector=studioTargets[focus]?.[1]||(focus.startsWith("element-")?"[data-studio-element="+focus+"]":"[data-section="+focus+"]");try{const target=document.querySelector(selector);if(target){const y=target.getBoundingClientRect().top+window.scrollY;window.scrollTo({top:Math.max(0,y),behavior:"instant"});}}catch{}}
  }, [data?.brand.slug]);
  const version = useRef(null),
    seq = useRef(0),
    pending = useRef(false);
  async function load(checkOnly = false) {
    if (checkOnly && pending.current) return;
    pending.current = true;
    const id = ++seq.current;
    try {
      if (checkOnly && version.current !== null) {
        const revision = await api(path + "/revision");
        if (id !== seq.current || revision === version.current) return;
      }
      const fresh = await api(path);
      if (id !== seq.current) return;
      if (fresh?.brand?.slug !== slug) throw Error("This link does not match the requested store.");
      version.current = fresh.revision ?? null;
      rememberStoreName(slug,fresh.brand.name);
      rememberStoreLogo(slug,fresh.brand.logo);
      set(fresh);
      fail("");
    } catch (e) {
      if (id === seq.current) {
        version.current = null;
        set(null);
        fail(e.message);
      }
    } finally {
      if (id === seq.current) pending.current = false;
    }
  }
  useEffect(() => {
    load();
    const update = () => {
      if (!document.hidden) return load(true);
    };
    const timer = visiblePoll(update,8000,{immediate:false,focus:true});
    window.addEventListener("pageshow", update);
    return () => {
      seq.current++;
      timer();
      window.removeEventListener("pageshow", update);
    };
  }, [slug]);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(bag));
    } catch {}
  }, [bag, key]);
  function change(id, qty) {
    const delta=qty-(bag.items[id]||0),item=analyticsItem(id,Math.abs(delta));if(delta&&item)analyticsEvent(delta>0?"add_to_cart":"remove_from_cart",{currency:"PKR",value:item.price*item.quantity,items:[item]});
    setBag((b) => {
      const items = { ...b.items };
      if (qty <= 0) delete items[id];
      else items[id] = qty;
      return { items, requestId: freshId() };
    });
  }
  useEffect(() => {
    if (!drawer) return;
    const escape = (e) => {
      if (e.key === "Escape"&&!embeddedPayment&&!document.querySelector("dialog[open]")) open(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [drawer,embeddedPayment]);
  const [autoQuote,setAutoQuote]=useState(null);
  useEffect(()=>{let current=true;setAutoQuote(null);if(!data?.automaticCouponsAvailable||!drawer||!Object.keys(bag.items).length)return;const items=Object.entries(bag.items).map(([id,quantity])=>{const [p,variantId]=id.split(":");return {productId:Number(p),variantId,quantity};});api(path+"/coupon","POST",{automatic:true,items,country,...(customerAccount?{firebaseIdToken:customerAccount.token}:{})}).then(r=>{if(current)setAutoQuote(r?{...r,bagKey:JSON.stringify(bag.items),country,automatic:true}:null);}).catch(()=>{});return()=>{current=false;};},[path,drawer,bag.requestId,data?.revision,customerAccount?.token,country]);
  async function resumeEmbedded(request=resumePayment){
    if(!request?.id||!request.access||resumeBusy)return;
    setResumeBusy(true);
    try{
      const status=await api(path+"/payment-status","POST",request);
      if(status.status==="paid"||status.status==="review"){const u=new URL(location.href);u.searchParams.set("buildzyPayment",request.id);if(request.tracker)u.searchParams.set("tracker",request.tracker);location.replace(u.href);return;}
      if(!status.resumeEmbedded){setGatewayMessage("Existing payment cannot be resumed safely. Safepay: "+(status.providerState||status.status||"Pending")+" · Next action: "+(status.nextAction||"Not reported")+". Do not pay again.");return;}
      const r=await api(path+"/payment-status","POST",{...request,resumeEmbedded:true});
      const s=r.embedded;if(!validEmbeddedDescriptor(s,s?.provider,request.id))throw Error("Session is not ready. Check payment status.");
      const u=new URL(location.href);u.searchParams.set("buildzyPayment",s.paymentId);u.searchParams.set("tracker",s.tracker);history.replaceState(history.state,"",u);
      setEmbeddedPayment(s);setResumePayment(null);setGatewayMessage("");setJourneyStep(Math.max(0,steps.indexOf("payment")));check(true);open(true);
    }catch(e){setGatewayMessage(e.message||"Unable to resume. Check payment status.");}finally{setResumeBusy(false);}
  }
  function dismissReceipt(){try{sessionStorage.removeItem(receiptKey);}catch{}receiptUrl(null);accept(null);}
  function storeActionAvailable(id,utilities){
    if(id==="signin"||id==="signup")return customerEnabled&&!customerAccount;
    if(id==="tracking")return true;
    return !!utilities&&(id==="cart"||id==="wishlist"&&cleanAdvancedStore(data?.brand?.homepage?.advancedStore).wishlist.enabled);
  }
  function openStoreAction(id,utilities){
    if(!storeActionAvailable(id,utilities)||window.NW_LOCAL?.preview)return;
    if(id==="signin")setCustomerMode("account");
    if(id==="signup")setCustomerMode("signup");
    if(id==="tracking")setCustomerMode("tracking");
    if(id==="cart")openBag();
    if(id==="wishlist"){
      const rule=cleanAdvancedStore(data?.brand?.homepage?.advancedStore).wishlist;
      if(rule.page)location.assign(wishlistUrl(slug));else setWishOpen(true);
    }
  }
  function visibleAction(action,hrefFor,utilities){
    return action.label.trim()&&(action.behavior==="store"?storeActionAvailable(action.storeAction,utilities):action.behavior==="dropdown"?
      action.menu?.items.some(i=>i.kind==="link"&&i.label.trim()&&hrefFor(i)):action.href);
  }
  function topBarContents(canvasConfig,hrefFor,utilities=false){
    const actions=canvasConfig?.headerActions?.filter(a=>a.zone==="announcement"&&visibleAction(a,hrefFor,utilities))||[];
    return actions.length?actions.map(a=><CanvasHeaderAction key={a.id} action={a} hrefFor={hrefFor} onStoreAction={id=>openStoreAction(id,utilities)}/>):null;
  }
  function receiptActionHref(item){
    const url=storefrontUrl(link("/store/"+slug));
    if(item.target==="catalog"){url.hash="catalog";return url.href;}
    if(item.target==="category"&&storeCategories(products).includes(item.value)){url.searchParams.set("category",item.value);return url.href;}
    if(item.target==="page"&&receiptDesign?.pages[item.value]?.published){url.searchParams.set("page",item.value);return url.href;}
    if(item.target==="policy"&&cleanAdvancedStore(data?.brand?.homepage?.advancedStore).footer.links.some(p=>p.kind==="policy"&&p.published&&p.id===item.value)){url.searchParams.set("policy",item.value);return url.href;}
    return item.target==="link"?item.href:"";
  }
  const receiptDesign=journeyPreview==="receipt"||receipt?readDesign(data?.brand?.homepage?.layout):null;
  const canvasReceipt=receiptDesign?.canvas?.pages.receipt;
  if (journeyPreview==="receipt"||(receipt&&journey.confirmation.mode==="page"))
    return (
      <StudioRoot design={readDesign(data?.brand?.homepage?.layout)} page="receipt">
        <AnnouncementBar config={canvasAnnouncementFor(receiptDesign?.canvas,"receipt")} actions={topBarContents(receiptDesign?.canvas,receiptActionHref)}/>
        {journey.confirmation.header&&<Header brand={data?.brand} design={readDesign(data?.brand?.homepage?.layout)}/>}
        <StudioBanner design={readDesign(data?.brand?.homepage?.layout)} target="receipt"/>
        <main className="wrap bzReceiptPage" data-layout={journey.confirmation.layout} style={canvasBackground(canvasReceipt?.color,canvasReceipt?.image,canvasReceipt?.appearance)}>
          {canvasReceipt&&<CanvasPage page={canvasReceipt}/>}
          <JourneyReceipt storeName={data?.brand?.name} slug={slug} receipt={receipt||{id:123,orderNumber:"123",total:1500,subtotal:1300,shipping:200,status:"Pending",paymentMethod:"Cash on delivery"}} config={journey.confirmation} fmt={fmt} t={t} customerAccount={customerAccount} onAccount={()=>setCustomerMode("tracking")} onSignIn={()=>setCustomerMode("account")} onClose={dismissReceipt}/>
        </main>
        <StudioBanner design={readDesign(data?.brand?.homepage?.layout)} target="receipt" position="below"/>
        {journey.confirmation.footer&&<JourneyStoreFooter brand={data?.brand}/>}
      {customerMode&&<CustomerAccount brand={data?.brand} slug={slug} mode={customerMode} close={()=>setCustomerMode("")} account={customerAccount} setAccount={setCustomerAccount} receipt={receipt}/>}
      </StudioRoot>
    );
  if (!data)
    return <StoreStatus slug={slug} mode={failure?(/temporarily under maintenance/i.test(failure)?"maintenance":"unavailable"):"loading"} retry={()=>{fail("");load();}}/>;
  if(["customer-portal","customer-order"].includes(journeyPreview)){
    const previewDesign=readDesign(data.brand.homepage?.layout);
    return <StudioRoot design={previewDesign} page="home"><CustomerPreview target={journeyPreview} design={previewDesign} fmt={fmt}/></StudioRoot>;
  }
  const { brand, shipping } = data;
  const home = brand.homepage || {};
  const advanced=cleanAdvancedStore(home.advancedStore);
  const design = designConfig;
  const canvas=design.canvas,canvasHeader=canvas?.header?.useCustom?canvas.header:null;
  const canvasColumns=canvasMobileGrid?canvas?.card?.mobileColumns:canvas?.card?.desktopColumns;
  const journeyPage=!checkout?"bag":journeyPreview?.startsWith("journey-")?journeyPreview.slice(8):flow.mode==="one"?"checkout":step;
  const canvasJourney=canvas?.pages[journeyPage];
  const blogParam=new URLSearchParams(location.search).get("blog");const articles=brand.seo?.blog||[];const article=articles.find(x=>x.slug===blogParam&&x.published);function blogUrl(id){const u=storefrontUrl(link("/store/"+slug));u.searchParams.set("blog",id);return u.href;}
  const wantedPage=window.NW_LOCAL?.previewPage||new URLSearchParams(location.search).get("page");
  const collectionParam=new URLSearchParams(location.search).get("collection");
  const collectionName=Object.entries(brand.seo?.contentSeo?.collection||{}).find(([n,v])=>n===collectionParam||v.urlSlug===collectionParam||v.slugHistory?.includes(collectionParam))?.[0]||collectionParam;
  const selectedCollection=collectionParam?advanced.collections.find(c=>c.enabled&&c.title===collectionName):null;
  const customPage=!productId&&wantedPage&&Object.hasOwn(design.pages,wantedPage)&&(design.pages[wantedPage].published||window.NW_LOCAL?.preview)?wantedPage:null;
  function pageUrl(id){if(window.NW_LOCAL?.preview)return "#";const url=storefrontUrl(link("/store/"+slug));url.searchParams.set("page",id);return url.href;}
  const policyId=new URLSearchParams(location.search).get("policy");
  const wishPage=!productId&&advanced.wishlist.enabled&&new URLSearchParams(location.search).get("wishlist")==="1";
  const policy=!productId&&policyId&&advanced.footer.enabled?advanced.footer.links.find(x=>x.kind==="policy"&&x.published&&x.id===policyId):null;
  const storefrontPage=productId?"product":customPage?"page:"+customPage:policy?"policy:"+policyId:wishPage?"wishlist":selectedCollection?"collection":blogParam?"blog":"home";
  const storeMenu = canvas?.menu||readStoreMenu(home.menu);
  const hasCanvasCatalog=canvas?.pages.home?.blocks.some(b=>b.type==="products");
  const routineCatalog=new URLSearchParams(location.search).get("catalog")==="1";
  const hasCanvasFilteredResults=!hasCanvasCatalog&&!!(search.trim()||effectiveCategory||routineCatalog);
  const firstShelf=hasCanvasFilteredResults||hasCanvasCatalog?null:canvas?.pages.home?.blocks.find(b=>b.type==="shelf"&&canvasShelfProducts(products,b.shelf).length)?.id;
  const menuRow=canvas?.menu?.row||advanced.header.layout;
  const copy = (key, fallback) => t("home:" + key, home[key] ?? t(fallback));
  const choices = storeCategories(products);
  function categoryUrl(c) {
    const u = storefrontUrl(link("/store/" + slug));
    if (c) u.searchParams.set("category", brand.seo?.contentSeo?.category?.[c]?.urlSlug||c);
    else u.searchParams.delete("category");
    return u.href;
  }
  function routineCatalogUrl(c){
    const u=new URL(categoryUrl(c));
    if(!c&&!hasCanvasCatalog)u.searchParams.set("catalog","1");
    u.hash+=(u.hash?"#":"")+"catalog";
    return u.href;
  }
  function pickCategory(c) {
    cat(c);
    if (!window.NW_LOCAL?.preview)
      history.replaceState(history.state, "", categoryUrl(c));
  }

  const previewBag=previewCheckout&&!Object.keys(bag.items).length&&products.length?{[products[0].variants?.length?products[0].id+":"+products[0].variants[0].id:String(products[0].id)]:1}:bag.items;
  const items = Object.entries(previewBag).map(([id, qty]) => {
    const [productId, variantId] = id.split(":");
    const product = products.find(p => p.id === Number(productId));
    const variant = product?.variants?.find(v=>v.id===variantId);
    const p = variant ? {...product, name: product.name + " / " + variant.label, stock: variant.stock} : (variantId || product?.variants?.length ? undefined : product);
    return {id, productId:Number(productId), variantId, qty, p};
  });
  const count = items.reduce((s, x) => s + x.qty, 0),
    invalid = items.some((x) => !x.p || x.qty > x.p.stock);
  const subCents = items.reduce(
    (s, x) => s + Math.round((x.p?.salePrice || 0) * 100) * x.qty,
    0,
  );
  const hasDigital=items.some(x=>x.p?.productType==="digital");
  const physicalItems=items.filter(x=>x.p&&x.p.productType!=="digital");
  const payments=data.payments.filter(p=>marketPaymentAllowed(activeMarket,p.name,p.kind)&&(!hasDigital||p.kind!=="cod")&&(p.kind!=="gateway"||p.checkoutOrigin===location.origin&&gatewaySupportsMarket(p.adapterId||"safepay",country,"PKR")));
  const grams = physicalItems.reduce(
    (s, x) => s + Math.round((x.p?.weightKg || 0) * 1000) * x.qty,
    0,
  );
  const highest = Math.max(0, ...physicalItems.map((x) => Math.round((x.p?.shippingCharge || 0) * 100)));
  const marketRules=data.marketRules||[],market=marketRules.find(r=>r.country===country&&r.enabled);
  const legacyShipCents=physicalItems.length ? shippingCents(shipping, grams, highest, deliveryCity) : 0;
  const cityMode = !marketRules.length && physicalItems.length>0 && Boolean(normalizeCity(shipping.homeCity));
  const cityLabel = cityMode
    ? !normalizeCity(deliveryCity) ? t("Out-of-city estimate; enter delivery city")
      : normalizeCity(deliveryCity) === normalizeCity(shipping.homeCity)
        ? t("Home city delivery") : t("Out-of-city delivery")
    : "";
  const rule = data.newsletter;
  const validQuote=q=>q&&q.country===country&&q.bagKey===JSON.stringify(bag.items)&&Math.round(q.subtotal*100)===subCents;
  const appliedCoupon=flow.coupon&&validQuote(couponQuote)?couponQuote:(!offer&&validQuote(autoQuote)?autoQuote:null);
  const couponActive=!!appliedCoupon;
  const rawCoupon=couponActive?Math.round(appliedCoupon.discount*100):0;
  const rawNewsletter=offer&&rule?.enabled&&subCents>=Math.round(rule.minimum*100)?Math.round(subCents*rule.percent/100):0;
  const combined=discountAmounts(subCents,rawCoupon,rawNewsletter,data.discountPolicy),couponCents=combined.coupon,discount=combined.newsletter;
  const reward=rewardAmount({subtotal:subCents,coupon:couponCents,newsletter:discount,balance:rewardBalance,requested:requestedPoints,policy:data.discountPolicy,redemption:data.rewards});
  const net=subCents-discount-couponCents-reward.cents;
  const shipCents=market?(!physicalItems.length||fulfillment==="pickup"?0:marketShipping(market,grams,net)):legacyShipCents;
  const taxCents=market?Math.round((net+(market.taxShipping?shipCents:0))*market.taxRate/100):0;
  const marketUnavailable=(!marketRules.length&&country!=="PK")||(Array.isArray(data.allowedDeliveryCountries)&&!data.allowedDeliveryCountries.includes(country))||marketRules.length>0&&(!market||(physicalItems.length>0&&(fulfillment==="pickup"?!market.pickup:!market.shippingEnabled||!marketWeightAllowed(market,grams))));
  const total = (net + shipCents + taxCents) / 100,
    method = payments.find((x) => x.name === pay) || payments[0];
  const estimatedMarketTotal=convertedEstimate(market,total);
  const customs=physicalItems.length&&!marketUnavailable?customsEstimate(hasDigital&&market?.customsMode==="estimate"?{...market,customsMode:"recipient"}:market,{origin:data.businessCountry||"PK",fulfillment,physicalSubtotal:hasDigital?physicalItems.reduce((sum,x)=>sum+Math.round((x.p?.salePrice||0)*100)*x.qty,0):net,shipping:shipCents}):null;
  const giftActive=flow.gift&&giftQuote&&giftQuote.balance>=total&&total>0;
  const wantsEmbedded=method?.kind==="gateway"&&method.checkoutMode==="embedded"&&!giftActive;
  const deliveryReady=!!(delivery.customerName.trim()&&delivery.phone.trim()&&delivery.address.trim()&&normalizeCity(deliveryCity));
  const autoEmbedded=embeddedPreparationAllowed({selected:wantsEmbedded,checkout:drawer&&checkout,finalStep:flow.mode==="one"||lastStep,deliveryReady,validBag:!!count&&!invalid&&!marketUnavailable,preview:!!window.NW_LOCAL?.preview,busy:a.busy||couponAction.busy||resumeBusy,pending:!!embeddedPayment||!!resumePayment||new URLSearchParams(location.search).has("buildzyPayment")});

  const recent=historyVersion>=0?recentProducts(products,key+".views"):[];
  const priceCeiling=Math.max(1,...products.map(p=>Math.ceil(Number(p.salePrice)||0)));
  const headerSearch=!!canvas?.search&&canvas.search!=="hidden";
  function headerMenuHref(item){
    if(item.target==="catalog"||item.target==="link"&&item.href==="#catalog"){
      const url=storefrontUrl(link("/store/"+slug));url.hash+=(url.hash?"#":"")+"catalog";
      return storefrontPage==="home"&&!category?"#catalog":url.href;
    }
    if(item.target==="category")return item.value&&choices.includes(item.value)?categoryUrl(item.value):"";
    if(item.target==="page")return Object.hasOwn(design.pages,item.value)&&design.pages[item.value].published?pageUrl(item.value):"";
    if(item.target==="policy"){
      if(!advanced.footer.enabled||!advanced.footer.links.some(p=>p.kind==="policy"&&p.published&&p.id===item.value))return "";
      const url=storefrontUrl(link("/store/"+slug));url.searchParams.set("policy",item.value);return url.href;
    }
    return item.href;
  }
  const headerActions=canvas?.headerActions?.filter(a=>a.zone!=="announcement"&&visibleAction(a,headerMenuHref,true))||[];
  const headerSearchIcon=canvasHeaderSearchIcon(canvas,advanced.header.search);
  function renderSearch(){
    return <form className="bzCatalogSearch" data-align={design.searchAlign} onSubmit={e=>{e.preventDefault();if(window.NW_LOCAL?.preview)return;setSearchOpen(false);if(storefrontPage!=="home"){const target=storefrontUrl(link("/store/"+slug));target.searchParams.set("search",search);location.assign(target.href);}else document.getElementById("catalog")?.scrollIntoView({behavior:"smooth"});}}>
      {canvas?.search&&canvasHeader?<CanvasIcon kind="search" header={canvasHeader}/>:<Search size={19} aria-hidden="true"/>}<input type="search" aria-label={t("Search products")} placeholder={canvas?.searchPlaceholder??(t("Search products")+"...")} value={search} maxLength={120} onChange={e=>find(e.target.value)}/>
      <button type="submit" aria-label={t("Search products")}><ArrowRight size={18}/></button>
    </form>;
  }
  function applyCoupon(code = couponInput) {
    setCouponQuote(null);
    couponAction.run(async()=>{
      const result = await api(path+"/coupon","POST",{code,country,...(customerAccount?{firebaseIdToken:customerAccount.token}:{}),items:items.map(x=>({productId:x.productId,variantId:x.variantId,quantity:x.qty}))});
      setCouponInput(result.code);
      setCouponQuote({...result,country,bagKey:JSON.stringify(bag.items)});
      couponAction.setMessage(t("Coupon applied."));
    });
  }
  async function place(e,prepareOnly=false) {
    e?.preventDefault();
    if(window.NW_LOCAL?.preview||embeddedPayment||flow.mode!=="one"&&!lastStep)return;
    if(data?.brand?.homepage?.customerAuth?.enabled!==false&&data?.brand?.homepage?.customerAuth?.allowGuest===false&&!customerAccount){a.setMessage("Sign in before placing your order.");setCustomerMode("account");return;}
    if(prepareOnly!==wantsEmbedded)return;
    if(!delivery.customerName.trim()||!delivery.phone.trim()||!delivery.address.trim()||!normalizeCity(deliveryCity)||!method||!count||invalid||marketUnavailable||(!giftActive&&method.kind!=="cod"&&method.kind!=="gateway"&&!paymentReference.trim()))return;
    if(giftActive&&method.kind==="gateway"){a.setMessage("Choose a manual payment method for a fully gift-card-paid order.");return;}
    const form = {...delivery,city:deliveryCity,paymentReference};
    await a.run(async () => {
      let gateway={};if(method.kind==="gateway"&&!giftActive){const storageKey=paymentStorageKey(slug,bag.requestId);let access=paymentAccessFor(slug,bag.requestId,key);if(!access)access=freshId();sessionStorage.setItem(storageKey,access);gateway={providerId:method.providerId,paymentAccess:access};}
      const r = await api(path + "/orders", "POST", {
        ...gateway,
        ...form,
        country,fulfillment,
        paymentMethod: method.name,
        paymentReference: form.paymentReference || "",
        requestId: bag.requestId,
        socialAttribution:socialSource(),
        ...(customerAccount?{firebaseIdToken:customerAccount.token}:{}),
        expectedTotal: giftActive?0:total,
        ...(giftActive?{giftCardCode:giftQuote.code}:{}),
        redeemPoints:reward.points,affiliateCode:data.affiliateEnabled?new URLSearchParams(location.search).get("affiliate")||sessionStorage.getItem("buildzy.affiliate."+slug)||"":undefined,
        newsletterCode: discount ? offer : null,
        couponCode: couponActive ? appliedCoupon.code : null,
        items: items.map((x) => ({ productId: x.productId, variantId: x.variantId, quantity: x.qty })),
      }).catch(async (e) => {
        if ([404, 409].includes(e.status)) { setCouponQuote(null); await load(); }
        throw e;
      });
      if(r.paymentPending){if(r.resumeRequired){const request={id:r.paymentId,access:gateway.paymentAccess,tracker:""};setResumePayment(request);setGatewayMessage("Checking existing payment session…");await resumeEmbedded(request);return;}if(r.embedded){if(!validEmbeddedDescriptor(r.embedded,method.adapterId||"safepay",bag.requestId)||r.paymentId!==bag.requestId)throw Error("Invalid embedded payment session.");const u=new URL(location.href);u.searchParams.set("buildzyPayment",r.paymentId);u.searchParams.set("tracker",r.embedded.tracker);history.replaceState(history.state,"",u);setEmbeddedPayment({...r.embedded,paymentId:r.paymentId});return;}if(r.checkoutUrl){const target=new URL(r.checkoutUrl);if(!trustedHostedUrl(method.adapterId||"safepay",target.href))throw Error("Unexpected checkout address.");location.assign(target.href);return;}const u=new URL(location.href);u.searchParams.set("buildzyPayment",r.paymentId);location.assign(u.href);return;}
      const summary = {
        id: r.id,orderNumber:r.orderNumber||String(r.id),createdAt:r.createdAt,status:r.status,items:r.items||items.map(x=>({productName:x.p?.name,quantity:x.qty,unitPrice:x.p?.salePrice})),address:r.address||delivery.address,city:r.city||deliveryCity,
        trackingCode:r.trackingCode,
        giftCardAmount:r.giftCardAmount,
        total: r.total,
        subtotal: r.subtotal,
        newsletterDiscount: r.newsletterDiscount,
        couponDiscount: r.couponDiscount, couponCode: r.couponCode,loyaltyDiscount:r.loyaltyDiscount,loyaltyPoints:r.loyaltyPoints,
        shipping: r.shipping,tax:r.tax,country:r.country,fulfillment:r.fulfillment,
        paymentMethod: r.paymentMethod,
      };
      try {
        sessionStorage.setItem(receiptKey, JSON.stringify(summary));
        receiptUrl(r.id);
      } catch {}
      if (r.newsletterDiscount > 0) claim("");
      analyticsEvent("purchase",{transaction_id:String(r.id),value:Number(r.total)||0,currency:"PKR",shipping:Number(r.shipping)||0,tax:Number(r.tax)||0,items:analyticsItems()});
      accept(summary);
      window.scrollTo(0, 0);
      setBag(newBag());
      setPaymentReference("");setJourneyStep(0);setDeliveryCity("");setGiftQuote(null);setGiftInput("");setRecoveryConsent(false);
      setCouponQuote(null); setCouponInput("");
      open(false);
      check(false);
      await load();
    });
  }
  const couponControls=flow.coupon&&(data.couponsAvailable||previewCheckout) && (count>0||previewCheckout) && <section className="couponBox" data-journey="discounts">
              <label>{t("Coupon code")}<input value={couponInput} maxLength={32} disabled={couponAction.busy} onChange={e=>{setCouponInput(e.target.value.toUpperCase());setCouponQuote(null);}} /></label>
              <button type="button" className="secondary" disabled={couponAction.busy || invalid || !couponInput.trim()} onClick={()=>applyCoupon()}>{t("Apply coupon")}</button>
              {couponActive && <button type="button" className="remove" onClick={()=>{setCouponInput("");setCouponQuote(null);couponAction.setMessage("");}}>{t("Remove coupon")}</button>}
              {couponQuote && !couponActive && <small>{t("Bag changed. Apply the coupon again.")}</small>}
              <Message text={couponAction.message}/>
            </section>;
  const customsNote=customs&&<div className="shippingCityNote" role="note">{customs.mode==="estimate"&&<p>Estimated import charges (not included) <b>{fmt(customs.cents/100)}</b></p>}<small>Import duties and local charges may be payable by the recipient separately. The final amount is determined by the destination authorities or carrier.</small></div>;
  const cartCheckout=<button
                className="cta"
                disabled={!count || invalid}
                onClick={beginCheckout}
              >
                {flow.shippingLabel||(flow.mode==="sequential"?"Continue to Shipping":t("Checkout"))}
              </button>;
  const marketNotes=<>{estimatedMarketTotal&&<small>Estimated total: {estimatedMarketTotal} · Actual charge in PKR. {market?.rateMode==="automatic"?"Reference exchange rate ("+market.rateDate+").":"Merchant-configured exchange rate."}</small>}{marketUnavailable&&<small role="status">Delivery or shipment weight is unavailable in this market.</small>}</>;
  const renderTemplateCard=canvas?.card?(p,index)=><CatalogCard key={p.id} canvasSlot={{index,columns:canvasColumns}}
    {...{p,slug,brand,logo,home,design,t,fmt,catLabel,bag,change}} discovery={productDiscovery} wish={advanced.wishlist.enabled?wish:null} reserveVariant/>:undefined;
  const templateCardGridStyle=canvasGridStyle(canvas?.card);
  return (
    <StudioRoot design={design} page={productId?"product":customPage||"home"} dropdownBorder={advanced.dropdownBorder} typography={advanced.typography} animations={advanced.animations}>
      {(gatewayMessage||resumePayment)&&!embeddedPayment&&<div role="status" className="panel">{gatewayMessage}{resumePayment&&<button type="button" className="cta" disabled={resumeBusy} onClick={()=>resumeEmbedded()}>{resumeBusy?"Checking existing session…":"Resume secure card payment"}</button>}</div>}
      <div className="bzShoppingSurface" hidden={drawer&&fullJourney} inert={drawer&&fullJourney?true:undefined}>
      <StudioBanner design={design} target="header"/>
      <ConsentBanner config={advanced.consent} slug={slug}/><AnnouncementBar config={canvasAnnouncementFor(canvas,storefrontPage,advanced.announcement)} actions={topBarContents(canvas,headerMenuHref,true)}/><div className="bzAdvancedHeader" data-sticky={canvasHeader?canvasHeader.sticky:advanced.header.sticky}><Header brand={brand} design={design} canvasSearch={headerSearch} canvasTools={headerSearch||headerActions.length?<CanvasHeaderRow actions={headerActions} hrefFor={headerMenuHref} onStoreAction={id=>openStoreAction(id,true)} search={headerSearch?renderSearch():null}/>:null} menuRow={menuRow==="two-row"&&storeMenu.placement==="top"?<div className="bzSecondNav"><StoreMenu canvasHeader={canvasHeader} pages={design.pages} customPage={!!customPage||!!policyId||wishPage} menu={storeMenu} slug={slug} productId={productId} categoryUrl={categoryUrl} onCategory={value=>{find("");pickCategory(value);}} t={t} mega={canvas?.menu?.mega??advanced.header.mega} categoryArt={advanced.categories.items}/></div>:null}>
        {(menuRow!=="two-row"||storeMenu.placement==="left")&&storeMenu.enabled && storeMenu.items.length > 0 ?
          <StoreMenu canvasHeader={canvasHeader} pages={design.pages} customPage={!!customPage||!!policyId||wishPage} menu={storeMenu} slug={slug} productId={productId} inline mega={canvas?.menu?.mega??advanced.header.mega} categoryArt={advanced.categories.items}
            categoryUrl={categoryUrl} onCategory={value => { find(""); pickCategory(value); }} t={t}/> : null}
        {articles.length>0&&<a href={blogUrl("all")}>Blog</a>}{Object.entries(design.pages).filter(([,p])=>p.published&&p.nav).map(([id,p])=><a className="bzCustomNav" key={id} href={pageUrl(id)}>{p.title}</a>)}
        {!canvas?.search&&advanced.header.search==="existing"&&(design.searchPosition==="header"||(productId&&design.searchPosition==="banner"))&&renderSearch()}{headerSearchIcon&&<button className="bzHeaderIcon" type="button" aria-label="Open search" onClick={()=>setSearchOpen(true)}>{canvasHeader?<CanvasIcon kind="search" header={canvasHeader}/>:<Search size={20}/>}</button>}{advanced.wishlist.enabled&&<button className="bzHeaderIcon" type="button" aria-label="Wishlist" onClick={()=>advanced.wishlist.page?location.assign(wishlistUrl(slug)):setWishOpen(true)}>{canvasHeader?<CanvasIcon kind="wishlist" header={canvasHeader}/>:<Heart size={20}/>}</button>}
        {fixedMarket&&<span className="storeLang">{activeMarket?.name||fixedMarket}</span>}{!fixedMarket&&marketCommerce(activeMarket).showSelector&&marketRules.some(r=>r.enabled)&&<label className="storeLang"><select aria-label="Delivery market" value={country} onChange={e=>chooseMarket(e.target.value)}>{!marketRules.some(r=>r.enabled&&r.country===country)&&<option value={country} disabled>Choose market</option>}{marketRules.filter(r=>r.enabled).map(r=><option key={r.country} value={r.country}>{r.name} · {r.displayCurrency||"PKR"}</option>)}</select></label>}
        <label className="storeLang">
          <select
            aria-label={t("Language")}
            value={lang}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {Object.keys(cfg.packs).map((c) => (
              <option key={c} value={c} lang={c}>
                {localeName(c)}
              </option>
            ))}
          </select>
        </label>
        {(data?.wholesaleAvailable||customerAccount)&&customerEnabled&&<WholesaleStore path={path} enabled={data?.wholesaleAvailable} account={customerAccount} onSignIn={()=>setCustomerMode("account")}/>}<StoreSupport key={slug} path={path} policy={data?.support} account={customerAccount} aiEnabled={data?.aiSupportAvailable}/>{customerEnabled&&<StoreAccountMenu account={customerAccount} onMode={setCustomerMode} onSignOut={()=>{if(customerAccount?.token)api("/stores/"+encodeURIComponent(slug)+"/customer/presence","POST",{firebaseIdToken:customerAccount.token,operation:"logout"}).catch(()=>{});setCustomerAccount(null);setCustomerMode("");}} t={t}/>}
        {data?.aiShopperAvailable&&<ShoppingAssistant key={slug+":"+country} path={path} country={country} products={products} formatPrice={fmt}/>} {data?.mobileApp?.enabled&&<MobileAppControl role="store" slug={slug} market={fixedMarket||country} icons={data.mobileApp.icons}/>} {data?.mobileApp?.enabled&&data.mobileApp.pushEnabled&&customerAccount&&<><MobilePushControl role="store" slug={slug} account={customerAccount}/><NativePairControl role="store" slug={slug} account={customerAccount}/></>}
        <button className="storeBagButton" data-display={storeMenu.bagDisplay} aria-label={t("Bag") + " (" + count + ")"} onClick={openBag}>
          {storeMenu.bagDisplay !== "text" && (canvasHeader?<CanvasIcon kind="bag" header={canvasHeader}/>:<ShoppingBag size={20} aria-hidden="true"/>)}
          {storeMenu.bagDisplay !== "icon" && <span>{t("Bag")}</span>}
          <span className="storeBagCount">{storeMenu.bagDisplay === "icon" ? count : "(" + count + ")"}</span>
        </button>
      </Header></div>
      {searchOpen&&<SearchModal onClose={()=>setSearchOpen(false)}>{renderSearch()}</SearchModal>}{wishOpen&&<WishlistModal products={products} slug={slug} wish={wish} fmt={fmt} renderCard={renderTemplateCard} cardGridStyle={templateCardGridStyle} onClose={()=>setWishOpen(false)}/>}
      <StudioBanner design={design} target="header" position="below"/>
      {receipt&&journey.confirmation.mode!=="page"&&<div className={journey.confirmation.mode==="popup"?"bzReceiptOverlay":"wrap"}><JourneyReceipt storeName={data.brand.name} slug={slug} receipt={receipt} config={journey.confirmation} fmt={fmt} t={t} customerAccount={customerAccount} onAccount={()=>setCustomerMode(customerAccount?"tracking":"account")} onClose={dismissReceipt}/></div>}
      <div className="storeMenuFrame" data-placement={storeMenu.enabled && storeMenu.placement === "left" ? "left" : "none"}>
        {storeMenu.enabled && storeMenu.placement === "left" && <StoreMenu canvasHeader={canvasHeader} pages={design.pages} customPage={!!customPage||!!policyId||wishPage} menu={storeMenu} slug={slug} productId={productId}
          categoryUrl={categoryUrl} onCategory={value => { find(""); pickCategory(value); }} t={t}/>}
        <div className="storeMenuContent">
      <TemplateExperience brand={brand} productId={productId}/>
      {blogParam==="all"?<main className="wrap"><h1>Blog</h1>{articles.map(x=><article key={x.slug}><h2><a href={blogUrl(x.slug)}>{x.title}</a></h2><p>{x.seo?.description||x.body.slice(0,180)}</p></article>)}</main>:article?<main className="wrap"><a href={blogUrl("all")}>Back to blog</a><h1>{article.title}</h1><div style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{article.body}</div></main>:blogParam?<MissingPage config={advanced.notFound} slug={slug}/>:wishPage?<WishlistPage products={products} slug={slug} wish={wish} fmt={fmt} renderCard={renderTemplateCard} cardGridStyle={templateCardGridStyle}/>:policy?<PolicyPage policy={policy} slug={slug}/>:((policyId&&!policy)||(wantedPage&&!customPage)||(collectionParam&&!selectedCollection)||productId&&!products.some(p=>p.id===Number(productId)))?<MissingPage config={advanced.notFound} slug={slug}/>:productId ? (
        <StudioSection design={design} target="product"><div style={canvasBackground(canvas?.pages.product?.color,canvas?.pages.product?.image,canvas?.pages.product?.appearance)}>
          {canvas?.pages.product&&<CanvasPage page={canvas.pages.product}/>}
          <ProductPage
          key={productId}
          renderSuggestedCard={renderTemplateCard}
          cardGridStyle={templateCardGridStyle}
          product={products.find((p) => p.id === Number(productId))}
          brand={brand}
          variantMode={design.cardVariantMode}
          slug={slug}
          products={products}
          t={t}
          fmt={fmt}
          catLabel={catLabel}
          historyKey={key + ".views"}
          bag={bag.items}
          quantity={bag.items[productId] || 0}
          add={(variantId) => {const id = variantId ? productId + ":" + variantId : productId; change(id, (bag.items[id] || 0) + 1);}}
        /></div></StudioSection>
      ) : selectedCollection ? (<main className="wrap"><a href={link("/store/"+slug)}>← {t("Back to store")}</a><CollectionShelves collections={[selectedCollection]} products={products} slug={slug} fmt={fmt} renderCard={p=><CatalogCard key={p.id} {...{p,slug,brand,logo,home,design,t,fmt,catLabel,bag,change}} discovery={productDiscovery} wish={advanced.wishlist.enabled?wish:null} reserveVariant={true}/>}/></main>) : (!customPage&&canvas?.pages.home ? (
        <CanvasPage page={canvas.pages.home} renderBlock={(b,nested)=>{
            const shelfItems=b.type==="shelf"?canvasShelfProducts(products,b.shelf):null;
            if(b.type==="lookbook"&&!b.lookbook.image&&!window.NW_LOCAL?.preview)return null;
            if((shelfItems&&!shelfItems.length&&!window.NW_LOCAL?.preview)||(b.type==="tiles"&&!b.tiles.items.some(x=>x.label.trim())&&!window.NW_LOCAL?.preview)||(b.type==="routine"&&!b.routine.steps.some(x=>x.label.trim())&&!window.NW_LOCAL?.preview))return null;
            if(b.type==="finder"&&!window.NW_LOCAL?.preview&&(!b.finder.question.trim()||canvasFinderAnswers(b.finder).length<2))return null;
            const target=b.type==="hero"&&b.href==="#catalog"&&storeMenu.fullCatalog?storefrontUrl(link("/store/"+slug)):null;
            if(target){target.searchParams.set("catalog","1");target.hash="catalog";}
            return <CanvasBlock block={target?{...b,href:target.href}:b} preview={Boolean(window.NW_LOCAL?.preview)} anchor={b.id===firstShelf?"catalog":b.type==="shelf"?b.id:undefined} test
              finderResolve={b.type==="finder"?answer=>{
                if(answer.target==="link"&&answer.href)return {href:answer.href};
                if(answer.target==="product"){
                  const match=products.find(p=>p.id===answer.productId);
                  return match?{title:match.name,href:link("/store/"+slug+"/products/"+match.id)}:null;
                }
                if(answer.target==="shelf"){
                  const match=canvas.pages.home.blocks.find(x=>x.id===answer.shelfId&&x.type==="shelf");
                  return match&&canvasShelfProducts(products,match.shelf).length?{title:match.label,href:"#"+(match.id===firstShelf?"catalog":match.id)}:null;
                }
                return null;
              }:undefined}>
              {nested}
              {b.type==="products"&&<CanvasProductsList config={canvasProductsSettings(b,catalogDesign)} items={filtered} resetKey={catalogReset}
                className={canvas.card?"bzCanvasCardGrid":"bzCanvasLiveProducts"} style={canvasGridStyle(canvas.card)} data-layout={design.productLayout}
                loadLabel={t("Load more products")} emptyLabel={t("No products found")}
                renderProduct={(p,index)=><CatalogCard key={p.id} canvasSlot={{index,columns:canvasColumns}} {...{p,slug,brand,logo,home,design,t,fmt,catLabel,bag,change}} discovery={productDiscovery} wish={advanced.wishlist.enabled?wish:null} reserveVariant={true}/>}/>}
              {b.type==="shelf"&&<CanvasRetailLayout label={b.label||"Product shelf"} config={b.shelf}>
                {shelfItems.map((p,index)=><CanvasShelfCard key={p.id} product={p} config={b.shelf.promo} formatAmount={fmt}>
                  <CatalogCard canvasSlot={{index,columns:canvasMobileGrid?b.shelf.mobile:b.shelf.desktop}} {...{p,slug,brand,logo,home,design,t,fmt,catLabel,bag,change}}
                    sectionPromo={canvasShelfPromotion(p,b.shelf.promo,fmt)} discovery={productDiscovery} shelf={b.shelf} wish={advanced.wishlist.enabled?wish:null} reserveVariant={true}/>
                </CanvasShelfCard>)}
              </CanvasRetailLayout>}
              {b.type==="lookbook"&&<CanvasLookbook config={b.lookbook} catalog={products} formatAmount={fmt} hrefFor={id=>link("/store/"+slug+"/products/"+id)} preview={Boolean(window.NW_LOCAL?.preview)}/>}
              {b.type==="tiles"&&<CanvasShoppingTiles config={b.tiles} label={b.label||"Shopping tiles"} preview={Boolean(window.NW_LOCAL?.preview)}
                hrefFor={c=>choices.includes(c)?categoryUrl(c):""} icon={name=><CanvasIcon name={name}/>}/>}
              {b.type==="routine"&&<CanvasRoutine config={b.routine} preview={Boolean(window.NW_LOCAL?.preview)} targets={{
                catalog:routineCatalogUrl(),product:id=>products.some(p=>p.id===id)?link("/store/"+slug+"/products/"+id):"",
                category:c=>choices.includes(c)?routineCatalogUrl(c):"",
              }}/>}
            </CanvasBlock>;}}/>
      ) : (
        <>{customPage&&<><StudioBanner design={design} target={customPage}/><header className="wrap bzCustomPageHeading"><a href={link("/store/"+slug)}>← {t("Back to store")}</a><h1>{design.pages[customPage].title}</h1></header></>}{design.order.filter(id=>customPage?design.blocks[id]?.page===customPage:!design.blocks[id]||design.blocks[id].page==="home").map((id) => {
          const node=(()=>{switch (id) {
            default: {
              const block = design.blocks[id];
              if (!block?.visible) return null;
              return (
                <section
                  key={id}
                  className="wrap homeBand merchantBlock"
                  data-section={id}
                  data-story={block.layout}
                  data-align={block.align}
                >
                  {block.image && (
                    <img
                      src={block.image}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  <div>
                    {block.title && (
                      <h2>{t("home:" + id + ":title", block.title)}</h2>
                    )}
                    {block.text && (
                      <Description text={t("home:" + id + ":text", block.text)} />
                    )}
                    {!!block.content?.length&&<div className="bzCustomContents" data-gallery={block.galleryLayout} style={{"--bz-gallery-cols":block.galleryLayout==="side"?"2":block.galleryColumns,"--bz-gallery-mobile":block.galleryMobile,"--bz-gallery-ratio":block.galleryRatio==="natural"?"auto":block.galleryRatio,"--bz-gallery-gap":(block.galleryGap??12)+"px"}}>{block.content.map(v=><div key={v.id} data-studio-element={v.id} className="bzCustomContent" data-kind={v.kind} data-gallery-image={v.kind==="image"?block.content.filter(x=>x.kind==="image").findIndex(x=>x.id===v.id):undefined}>{v.kind==="text"?<Description text={v.text}/>:v.kind==="image"&&v.url?<img src={v.url} alt={v.alt||""} loading="lazy" referrerPolicy="no-referrer"/>:v.kind==="video"&&v.url?<video src={v.url} controls preload="metadata" aria-label={v.alt||"Store video"}/>:v.kind==="button"&&v.url?<a className="cta" href={v.url} rel="noopener noreferrer">{v.label||"Explore"}</a>:v.kind==="products"?<div className="bzCustomProducts">{(v.ids?products.filter(p=>v.ids.split(",").includes(String(p.id))):products.slice(0,8)).map(p=><a key={p.id} href={link("/store/"+slug+"/products/"+p.id)}><ProductPhoto sources={[p.imageUrl,...(p.gallery||[]),brand.logo]} alt={p.seo?.imageAlt||p.name} lazy/><strong>{p.name}</strong><span>{fmt(p.salePrice)}</span></a>)}</div>:null}</div>)}</div>}
                  </div>
                </section>
              );
            }
            case "hero":
              return (
                <section
                  key={id}
                  className="hero coverHero"
                  data-section="hero"
                  data-hero={design.heroStyle}
                   data-banner-fit={design.bannerFit}
                  data-align={design.heroAlign}
                >
                  <div className="heroImg">
                    <StoreBanner brand={brand} t={t} />
                  </div>
                  <div className="heroText">
                    {!canvas?.search&&advanced.header.search==="existing"&&design.searchPosition==="banner"&&renderSearch()}
                    <div className="eyebrow">
                      {copy("heroKicker", brand.name)}
                    </div>
                    <h1>
                      {copy("heroTitle", "Good things.")}
                      {copy("heroAccent", "Better living.") && (
                        <>
                          <br />
                          <em>{copy("heroAccent", "Better living.")}</em>
                        </>
                      )}
                    </h1>
                    <p>
                      {copy(
                        "heroText",
                        "Discover useful, well-designed essentials for your everyday life.",
                      )}
                    </p>
                    {copy("heroButton", "Explore collection") && (
                      <a
                        className="cta"
                        href="#catalog"
                        onClick={scrollToCatalog}
                      >
                        {copy("heroButton", "Explore collection")} →
                      </a>
                    )}
                  </div>
                </section>
              );
            case "collections":
              if(advanced.categories.enabled&&home.collectionsVisible!=="off")return <section key={id} className="wrap homeBand" data-section="collections"><h2>{home.categoryTitle||"Shop by category"}</h2><CategoryCards config={advanced.categories} choices={choices} products={products} categoryUrl={categoryUrl} onCategory={c=>{find("");pickCategory(c);}} catLabel={catLabel}/></section>;
            case "featured":
              return (
                <Showcase
                  key={id}
                  home={home}
                  section={id}
                  design={design}
                  products={products}
                  choices={choices}
                  slug={slug}
                  categoryUrl={categoryUrl}
                  pick={(c) => {
                    find("");
                    pickCategory(c);
                  }}
                  catLabel={catLabel}
                  t={t}
                  fmt={fmt}
                />
              );
            case "catalog":
              return (
                <main
                  key={id}
                  className="wrap"
                  id="catalog"
                  data-section="catalog"
                  data-filters={design.filterPosition}
                >
                  <div className="head">
                    <div>
                      <div className="eyebrow">
                        {copy("catalogKicker", "THE COLLECTION")}
                      </div>
                      <h2>{copy("catalogTitle", "Shop essentials")}</h2>
                    </div>
                    {!canvas?.search&&advanced.header.search==="existing"&&design.searchPosition==="catalog"&&renderSearch()}

                  </div>
                  {suggestions.length>0&&<div className="filters" aria-label="Search suggestions">{suggestions.map(p=><a key={p.id} href={link("/store/"+slug+"/products/"+p.id)}>{p.name}</a>)}</div>}
                  <div className="bzCatalogLayout" data-position={design.filterPosition}>
                  {design.filterPosition!=="hidden"&&<aside className="bzCatalogFilters" aria-label={t("Filters")}>
                  <div className="bzCategoryTools">
                    {design.categoryFilter==="off"?null:design.filterStyle === "select" ? (
                      <label>
                        {t("Categories")}{" "}
                        <select
                          aria-label={t("Categories")}
                          value={effectiveCategory}
                          onChange={(e) => pickCategory(e.target.value)}
                        >
                          {["", ...choices].map((c) => (
                            <option key={c} value={c}>
                              {c ? catLabel(c) : t("All")}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      <div className="filters">
                        {["", ...choices].map((c) => (
                          <button
                            aria-pressed={category === c}
                            key={c}
                            className={category === c ? "on" : ""}
                            onClick={() => pickCategory(c)}
                          >
                            {c ? catLabel(c) : t("All")}
                          </button>
                        ))}
                      </div>
                    )}
                    {design.sortFilter!=="off"&&<label>
                      {t("Sort by")}{" "}
                      <select
                        aria-label={t("Sort by")}
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                      >
                        {[
                          ["relevance", "Best match"],
                          ["new", "Newest to oldest"],
                          ["old", "Oldest to newest"],
                          ["price-low", "Price low to high"],
                          ["price-high", "Price high to low"],
                        ].map(([value, label]) => (
                          <option key={value} value={value}>
                            {t(label)}
                          </option>
                        ))}
                      </select>
                    </label>}
                  </div>
                  <div className="bzPriceTools">{design.priceFilter!=="off"&&<><label className="bzPriceField">{t("Minimum price")}<input type="number" min="0" value={minPrice} onChange={e=>setMinPrice(e.target.value)}/></label><label className="bzPriceField">{t("Maximum price")}<input type="number" min="0" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)}/></label></>}{design.stockFilter!=="off"&&<label className="bzStockCheck"><input type="checkbox" checked={inStock} onChange={e=>setInStock(e.target.checked)}/> {t("In stock only")}</label>}<button type="button" className="bzClearFilters" onClick={()=>{find("");pickCategory("");setMinPrice("");setMaxPrice("");setInStock(false);setSort("relevance");}}><RotateCcw size={16}/>{t("Clear filters")}</button></div>{design.priceFilter!=="off"&&<div className="bzPriceSlider"><input aria-label="Maximum price slider" type="range" min="0" max={priceCeiling} step="1" value={maxPrice===""?priceCeiling:Math.min(priceCeiling,Number(maxPrice)||0)} onChange={e=>setMaxPrice(e.target.value)}/></div>}</aside>}
                  <div className="bzCatalogResults"><p role="status">{filtered.length} products found</p>
                  {recent.length>0&&<section><h3>Recently viewed</h3><div className="filters">{recent.map(p=><a key={p.id} href={link("/store/"+slug+"/products/"+p.id)}>{p.name}</a>)}</div><button type="button" className="secondary" onClick={()=>{try{sessionStorage.removeItem(key+".views");}catch{}setHistoryVersion(v=>v+1);}}>Clear history</button></section>}
                  <div className={canvas?.card?"bzCanvasCardGrid":"grid"} style={canvasGridStyle(canvas?.card)} data-shelf={design.productLayout} data-reserve-variant={design.cardVariantMode!=="detail"&&hasVariants?"true":"false"}>
                    {filtered.slice(0,progressive.count).map((p,index) => (
                      <CatalogCard key={p.id} canvasSlot={{index,columns:canvasColumns}} {...{p,slug,brand,logo,home,design,t,fmt,catLabel,bag,change}} discovery={productDiscovery} wish={advanced.wishlist.enabled?wish:null} reserveVariant={design.cardVariantMode!=="detail"&&hasVariants}/>
                    ))}
                  </div>
                  {progressive.more&&<div className="bzProgressiveMore" ref={progressive.sentinel}><button type="button" className="secondary" onClick={progressive.load}>{t("Load more products")}</button><small>{progressive.count} / {filtered.length}</small></div>}
                  {!filtered.length && (
                    <p className="muted">{t("No products found.")}</p>
                  )}</div></div>
                </main>
              );
            case "story":
              return (
                home.storyVisible !== "off" &&
                home.storyText && (
                  <section
                    key={id}
                    className="wrap homeBand storyBand"
                    data-section="story"
                    data-story={design.storyLayout}
                    data-align={design.storyAlign}
                  >
                    {home.templatePhoto?.story&&<img className="bzTemplateStoryPhoto" src={home.templatePhoto.story} alt="" loading="lazy" onError={e=>{e.currentTarget.hidden=true;}}/>}<div><h2>{copy("storyTitle", "Our story")}</h2>
                    <Description text={copy("storyText", "")} /></div>
                  </section>
                )
              );
          }})();
          return <StudioSection key={id} design={design} target={id}>{node}</StudioSection>;
        })}{customPage&&<StudioBanner design={design} target={customPage} position="below"/>}</>
      ))}
      {storefrontPage==="home"&&canvas?.pages.home&&hasCanvasFilteredResults&&
        <section className="wrap" id="catalog" aria-label={search.trim()?t("Search results"):effectiveCategory?catLabel(effectiveCategory):t("Products")}><h2>{search.trim()?t("Search results"):effectiveCategory?catLabel(effectiveCategory):t("Products")}</h2>
          {filtered.length?<div className={canvas.card?"bzCanvasCardGrid":"grid"} style={canvasGridStyle(canvas.card)}>
            {filtered.slice(0,progressive.count).map((p,index)=><CatalogCard key={p.id} canvasSlot={{index,columns:canvasColumns}} {...{p,slug,brand,logo,home,design,t,fmt,catLabel,bag,change}} discovery={productDiscovery} wish={advanced.wishlist.enabled?wish:null}/>)}
            {progressive.more&&<button ref={progressive.sentinel} type="button" onClick={progressive.load}>{t("Load more products")}</button>}
          </div>:<p>{t("No products found")}</p>}
        </section>}
      {!blogParam&&!productId&&!customPage&&!policyId&&!wishPage&&!wantedPage&&!collectionParam&&!canvas?.pages.home&&<CollectionShelves collections={advanced.collections} collectionSeo={brand.seo?.contentSeo?.collection} products={products} slug={slug} fmt={fmt} renderCard={p=><CatalogCard key={p.id} {...{p,slug,brand,logo,home,design,t,fmt,catLabel,bag,change}} discovery={productDiscovery} wish={advanced.wishlist.enabled?wish:null} reserveVariant={true}/>}/>}
      {!blogParam&&!policyId&&!wishPage&&!wantedPage&&<><TogetherShelf d={productDiscovery} {...{products,productId,fmt,t}} bag={bag.items}/><RecentShelf d={productDiscovery} {...{products,productId}} renderCard={p=><CatalogCard key={p.id} {...{p,slug,brand,logo,home,design,t,fmt,catLabel,bag,change}} discovery={productDiscovery} wish={advanced.wishlist.enabled?wish:null} reserveVariant={true}/>}/></>}
      <DiscoveryOverlays d={productDiscovery} {...{products,slug,fmt,t}} bag={bag.items}/>
      <CanvasWelcomePopup config={canvas?.welcome} slug={slug} page={storefrontPage} suspended={!!customerMode||drawer} onBusyChange={setWelcomeBusy}
        actionHref={canvas?.welcome?.href==="#catalog"&&storefrontPage!=="home"?link("/store/"+slug)+"#catalog":undefined}/>
      <MarketingPopup suspended={!!customerMode||welcomeBusy} campaign={home.marketingPopup} slug={slug} page={checkout && drawer ? "checkout" : drawer ? "bag" : productId ? "product" : "home"} pageKey={productId || ""} onCoupon={code=>{if(code&&!window.NW_LOCAL?.preview&&analyticsAllowed(slug,home.advancedStore?.consent?.enabled))api(path+"/traffic","POST",{campaignClick:code,analyticsConsent:true}).catch(()=>{});setCouponInput(code);setCouponQuote(null);if(count)open(true);else if(productId)location.assign(link("/store/"+slug));else document.getElementById("catalog")?.scrollIntoView({behavior:"smooth"});}} />
      <StudioSection design={design} target="newsletter"><NewsletterSignup
        slug={slug}
        rule={rule}
        offer={offer}
        claim={claim}
        t={t}
      /></StudioSection>
      <StorefrontFooter {...{brand,design,slug,choices,categoryUrl,catLabel,t}} advanced={advanced.footer}
        footerText={copy("footerText","")} onTrack={()=>setCustomerMode("tracking")} onCategory={(e,c)=>{
          if(productId||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
          e.preventDefault();find("");pickCategory(c);document.getElementById("catalog")?.scrollIntoView();
        }}/>
        </div>
      </div>
      </div>
      {customerMode&&<CustomerAccount brand={data?.brand} slug={slug} mode={customerMode} close={()=>setCustomerMode("")} account={customerAccount} setAccount={setCustomerAccount} receipt={receipt}/>}
      {drawer && (
        <div className={fullJourney?"bzJourneyPage":"overlay"} data-cart-display={cartDesign?cartLayout:undefined} onClick={()=>{if(!embeddedPayment&&!(a.busy&&wantsEmbedded)&&!resumeBusy)open(false);}}>
          <aside
            className={"drawer"+(fullJourney?" bzJourneyFull":"")} data-mode={checkout?"checkout":"bag"} data-layout={cartDesign&&fullJourney?"split":flow.layout} data-summary={cartDesign?(fullJourney?cartDesign.summary:"bottom"):flow.summaryPosition} data-sticky={cartDesign?cartDesign.sticky:flow.summarySticky} data-cart-custom={cartDesign?true:undefined} data-cart-amount={cartDesign?.showAmount} data-items={flow.itemsStyle} data-action-align={flow.buttonAlign} style={canvasBackground(canvasJourney?.color,canvasJourney?.image,canvasJourney?.appearance)}
            role="dialog"
            aria-label={checkout?"Checkout":"Shopping bag"} aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <AnnouncementBar config={canvasAnnouncementFor(canvas,journeyPage)} actions={topBarContents(canvas,headerMenuHref)}/>
            {fullJourney&&flow.header&&<Header brand={brand} design={design}/>}
            <StudioBanner design={design} target={checkout?"checkout":"bag"}/>
            {canvasJourney&&<CanvasPage page={canvasJourney}/>}
            {fullJourney&&flow.breadcrumb!=="none"&&<nav className="bzCheckoutBreadcrumb" data-style={flow.breadcrumb} data-align={flow.breadcrumbAlign} aria-label="Checkout progress">
              <button type="button" disabled={!!embeddedPayment||a.busy&&wantsEmbedded||resumeBusy} onClick={()=>open(false)}>Home</button>
              <button type="button" aria-current={!checkout?"page":undefined} disabled={!!embeddedPayment||a.busy&&wantsEmbedded||resumeBusy} onClick={()=>{check(false);setJourneyStep(0);}}>Shopping Bag</button>
              {checkout&&flow.mode!=="one"&&steps.slice(0,Math.min((journeyPreview.startsWith("journey-")?Math.max(0,steps.indexOf(journeyPreview.slice(8))):journeyStep)+1,steps.length)).map((k,i)=><button type="button" key={k} aria-current={k===(journeyPreview.startsWith("journey-")?journeyPreview.slice(8):step)?"page":undefined} disabled={!!embeddedPayment||a.busy&&wantsEmbedded||resumeBusy} onClick={()=>setJourneyStep(i)}>{flow.breadcrumb==="numbered"?i+1+". ":""}{stepNames[k]}</button>)}
              {checkout&&flow.mode==="one"&&<span aria-current="page">Checkout</span>}
            </nav>}
            <div className="drawerHead"><h2>{checkout?(journeyPreview.startsWith("journey-")?stepNames[journeyPreview.slice(8)]||"Checkout":flow.mode==="one"?t("Checkout"):stepNames[step]):(cartDesign?.title||t("Your bag"))} {!checkout?"("+count+")":""}</h2><button type="button" className="secondary" disabled={!!embeddedPayment||a.busy&&wantsEmbedded||resumeBusy} onClick={()=>open(false)}>{t("Close")}</button></div>
            <div className="bzCheckoutGrid"><div className="bzCheckoutMain" inert={embeddedPayment?true:undefined} hidden={!!embeddedPayment}>
            {(!checkout||stepVisible("review")||flow.mode==="one")&&count>0&&<div className="bzCheckoutItemHeader"><b>Product</b><b>Qty</b>{cartDesign?.showAmount!==false&&<b>Amount</b>}</div>}
            {(!checkout||stepVisible("review")||flow.mode==="one")&&items.map(({ id, p, qty }) => (
              <div className="cartItem bzCheckoutItem" key={id}>
                <div className="bzCheckoutProduct">
                  {flow.thumbnail!=="none"&&p?.imageUrl&&<img className="bzLaunchCartPhoto" data-size={flow.thumbnail} src={p.imageUrl} alt="" loading="lazy"/>}
                  <b>{p?.name || t("Unavailable product")}</b>
                  <NetSize product={p} />
                  {cartDesign?.showUnitPrice!==false&&<small>{p ? fmt(p.salePrice) + " " + t("each") : ""}</small>}
                  {p?.promoLabel && (
                    <small>
                      {p.promoLabel} · {t("Save")}{" "}
                      {fmt((p.price - p.salePrice) * qty)}
                    </small>
                  )}
                </div>
                  <div className="qty">
                    <button
                      aria-label={t("Decrease quantity")}
                      onClick={() => change(id, qty - 1)}
                    >
                      −
                    </button>
                    {qty}
                    <button
                      aria-label={t("Increase quantity")}
                      disabled={!p || qty >= p.stock}
                      onClick={() => change(id, qty + 1)}
                    >
                      +
                    </button>
                    <button className="remove" onClick={() => change(id, 0)}>
                      {t("Remove")}
                    </button>
                  </div>
                {cartDesign?.showAmount!==false&&<b>{fmt((p?.salePrice || 0) * qty)}</b>}
              </div>
            ))}
            {!count && <p>{t("Your bag is empty.")}</p>}
            {invalid && (
              <p role="alert">
                {t("Stock changed. Adjust the quantities in your bag.")}
              </p>
            )}
            {checkout && (
              <form className="form bzJourneyForm" noValidate={flow.mode!=="one"} onSubmit={place}>
                {!customerAccount&&flow.signIn&&(customerEnabled||previewCheckout)&&stepVisible("customer")&&<button type="button" className="secondary" onClick={()=>setCustomerMode("account")}>{data?.brand?.homepage?.customerAuth?.allowGuest===false?"Sign in to continue":"Sign in or continue as guest"}</button>}
<section data-journey="customer" hidden={!stepVisible("customer")}><StudioBanner design={design} target="journey-customer"/>
                { [["customerName","Full name"],["phone","Phone number"]].map(([k,l])=><Field key={k} label={t(l)} name={k} required value={delivery[k]} onChange={e=>setDelivery(d=>({...d,[k]:e.target.value}))}/>)}
                <StudioBanner design={design} target="journey-customer" position="below"/></section>
                <section data-journey="shipping" hidden={!stepVisible("shipping")}>{data.metaCheckout?.enabled!==false&&data.metaCheckout?.showNotice&&socialLanding(location.href,document.referrer)&&<p className="bzGatewayNotice">You are checking out securely on this store. Your order, payment and delivery are managed by the store, not Facebook or Instagram.</p>}<StudioBanner design={design} target="journey-shipping"/>
                <h3>{t("Delivery details")}</h3>{marketRules.length>0&&<><label>Country<select value={country} disabled={!!fixedMarket} onChange={e=>{chooseMarket(e.target.value);}}><option value="" disabled>Select country</option>{marketRules.filter(r=>r.enabled).map(r=><option key={r.country} value={r.country}>{r.name}</option>)}</select></label><label>Fulfillment<select value={fulfillment} onChange={e=>setFulfillment(e.target.value)}>{market?.shippingEnabled&&<option value="delivery">Shipping</option>}{market?.pickup&&<option value="pickup">Local pickup</option>}</select></label>{fulfillment==="pickup"&&<p>Pickup location: {market?.pickupAddress}</p>}{marketUnavailable&&<p role="alert">Select an enabled country and fulfillment method.</p>}</>}{savedAddresses.length>0&&<label>Use saved address<select defaultValue="" onChange={e=>{const r=savedAddresses.find(a=>a.id===e.target.value);if(r){setDelivery({customerName:r.customerName,phone:r.phone,address:r.address});setDeliveryCity(r.city);}}}><option value="">Enter manually</option>{savedAddresses.map(r=><option key={r.id} value={r.id}>{r.label} · {r.city}</option>)}</select></label>}
                {hasDigital&&<p>Digital items require online payment and are delivered manually by the merchant after payment verification. {physicalItems.length===0?"No shipping charge.":""}</p>}
                {window.NW_LOCAL?.simulated && (
                  <p className="muted">
                    {t(
                      "Test checkout. Use sample details. This order is saved in this browser.",
                    )}
                  </p>
                )}
<Field label={t("Delivery address")} name="address" required value={delivery.address} onChange={e=>setDelivery(d=>({...d,address:e.target.value}))}/>
                 <Field label={t("Delivery city")} name="city" required maxLength={100}
                   value={deliveryCity} onChange={(e) => setDeliveryCity(e.target.value)} />
                 {cityMode && <div className="shippingCityNote" aria-live="polite">{cityLabel} · {t("Shipping")}: {fmt(shipCents / 100)} · {t("Total")}: {fmt(total)}</div>}
                 <StudioBanner design={design} target="journey-shipping" position="below"/></section><section data-journey="discounts" hidden={!stepVisible("discounts")}><StudioBanner design={design} target="journey-discounts"/>{customerAccount&&data.rewards?.redeem&&<section className="couponBox form"><label>Redeem loyalty points (available: {rewardBalance})<input type="number" min="0" max={rewardBalance} step="1" value={requestedPoints} onChange={e=>setRequestedPoints(Math.max(0,Math.floor(Number(e.target.value)||0)))}/></label><small>{reward.points} points applied · {fmt(reward.cents/100)} discount</small></section>}{(customerEnabled||previewCheckout)&&<>{flow.gift&&<div className="couponBox form"><label>Gift card code<input value={giftInput} onChange={e=>{setGiftInput(e.target.value);setGiftQuote(null);}} maxLength={35} placeholder="XXXXXXXX XXXXXXXX XXXXXXXX XXXXXXXX"/></label><button type="button" className="secondary" disabled={giftAction.busy||!giftInput.trim()} onClick={()=>giftAction.run(async()=>{const code=giftInput.replace(/\s/g,"").toUpperCase(),r=await api(path+"/gift-card","POST",{code});setGiftQuote({...r,code});})}>Apply gift card</button><Message text={giftAction.message}/>{giftQuote&&<><small>Balance: {fmt(giftQuote.balance)} · {giftActive?"Full order covered; amount due "+fmt(0):"Insufficient for this order; use another payment method."}</small><button type="button" className="secondary" onClick={()=>{setGiftQuote(null);setGiftInput("");}}>Remove gift card</button></>} </div>}<label className="check"><input type="checkbox" checked={recoveryConsent} onChange={e=>setRecoveryConsent(e.target.checked)}/> I agree to receive a checkout reminder by WhatsApp.</label><label className="check"><input type="checkbox" checked={smsConsent} onChange={e=>setSmsConsent(e.target.checked)}/> I also agree to receive one checkout reminder by SMS (use international +country code).</label><button type="button" className="secondary" disabled={!recoveryConsent||recoveryAction.busy||!delivery.phone.trim()||!count} onClick={()=>recoveryAction.run(async()=>{await api(path+"/abandoned","POST",{consent:true,smsConsent,id:bag.requestId,phone:delivery.phone,items:items.map(i=>({productId:i.productId,quantity:i.qty}))});recoveryAction.setMessage("Reminder requested. You can return to this store later.");})}>Save checkout for reminder</button><Message text={recoveryAction.message}/></>}
                <StudioBanner design={design} target="journey-discounts" position="below"/></section><section data-journey="payment" hidden={!stepVisible("payment")}><StudioBanner design={design} target="journey-payment"/>
                {flow.paymentStyle==="dropdown"?<Select label={t("Payment method")} values={payments.map(x=>x.name)} value={method?.name||""} onChange={e=>{if(!a.busy&&!resumeBusy&&!resumePayment){selectPay(e.target.value);setPaymentReference("");}}}/>:<fieldset className="bzCheckoutMethods" data-style={flow.paymentStyle} disabled={a.busy||resumeBusy||!!resumePayment}><legend>{t("Payment method")}</legend>{payments.map(p=><label key={p.name} className="bzCheckoutMethod"><input type="radio" name="checkoutPayment" checked={method?.name===p.name} onChange={()=>{selectPay(p.name);setPaymentReference("");}}/><PaymentIdentity adapterId={p.adapterId||p.kind} label={p.name}/></label>)}</fieldset>}
                {method?.kind==="gateway"&&!giftActive&&!wantsEmbedded&&<p className="bzGatewayNotice">Card details are entered on Safepay’s secure hosted payment page after placing your order.</p>}
                {method && !giftActive && (
                  <div className="paymentInfo">
                    {flow.paymentStyle==="dropdown"&&<PaymentIdentity adapterId={method.adapterId||method.kind} label={method.name}/>}
                    <p>{method.details}</p>
                    {method.qr && <img src={method.qr} alt="Payment QR code" />}
                    {method.kind === "card" && (
                      <a target="_blank" rel="noreferrer" href={method.url}>
                        {t("Pay on the provider’s secure page")} ↗
                      </a>
                    )}
                    {method.kind !== "cod" && method.kind !== "gateway" && (
                      <Field
                        key={method.name}
                        label={t("Payment reference")}
                        name="paymentReference" value={paymentReference} onChange={e=>setPaymentReference(e.target.value)}
                        required
                      />
                    )}
                  </div>
                )}
                {customerAccount&&flow.savedPayment&&method&&<button type="button" className="secondary" onClick={()=>a.run(async()=>{await api(path+"/customer/payments","POST",{operation:"save",method:method.name,firebaseIdToken:customerAccount.token});setSavedPayment(method.name);})}>{savedPayment===method.name?"Saved payment preference":"Save payment preference"}</button>}
                <StudioBanner design={design} target="journey-payment" position="below"/></section><section data-journey="review" hidden={!stepVisible("review")}><StudioBanner design={design} target="journey-review"/><p>{delivery.customerName} · {delivery.phone}</p><p>{delivery.address}, {deliveryCity}</p><p>{method?.name} · {fmt(giftActive?0:total)}</p><StudioBanner design={design} target="journey-review" position="below"/></section>
                {wantsEmbedded&&stepVisible("payment")&&flow.mode!=="one"&&!lastStep&&<p className="bzGatewayNotice">Secure card fields will open on the final checkout step.</p>}
                {flow.mode!=="one"&&lastStep&&journeyStep>0&&!wantsEmbedded&&!embeddedPayment&&!resumePayment&&<button type="button" className="secondary" disabled={a.busy||resumeBusy} onClick={()=>{setJourneyStep(i=>Math.max(0,i-1));document.querySelector(".bzJourneyPage")?.scrollTo(0,0);}}>Back</button>}
                {flow.mode!=="one"&&!lastStep?<div className="bzStudioActions"><button type="button" className="secondary" disabled={!journeyStep} onClick={()=>setJourneyStep(i=>i-1)}>Back</button><button type="button" className="cta" disabled={!count||invalid} onClick={()=>{const form=document.querySelector(".bzJourneyForm");const section=[...(form?.querySelectorAll("[data-journey]")||[])].filter(el=>!el.hidden);for(const el of section)for(const field of el.querySelectorAll("input,select,textarea"))if(!field.checkValidity()){field.reportValidity();return;}setJourneyStep(i=>Math.min(i+1,steps.length-1));document.querySelector(".bzJourneyPage")?.scrollTo(0,0);}}>{steps[journeyStep+1]==="payment"?(flow.paymentLabel||"Checkout"):steps[journeyStep+1]==="shipping"?(flow.shippingLabel||"Continue to Shipping"):"Continue"}</button></div>:wantsEmbedded?<AutoEmbeddedFields key={bag.requestId+":"+method.providerId} enabled={autoEmbedded} prepare={()=>place(null,true)}>
                  <section className="panel form bzEmbeddedPreparing" aria-label="Secure card payment">
                    <h3>Secure card payment — Safepay Sandbox</h3>
                    {previewCheckout?<p>Secure provider card fields are loaded only on the live storefront.</p>:!deliveryReady?<p>Complete shipping details to display secure card fields.</p>:a.busy||resumeBusy?<p role="status">Preparing secure card fields…</p>:resumePayment?<><p role="status">{gatewayMessage}</p><button type="button" className="secondary" onClick={()=>resumeEmbedded()}>Check existing payment session</button></>:<><p role="status">{a.message||gatewayMessage||"Preparing secure card fields automatically…"}</p>{a.message&&<button type="button" className="secondary" disabled={!autoEmbedded} onClick={()=>place(null,true)}>Retry secure field setup</button>}</>}
                  </section>
                </AutoEmbeddedFields>:<button
                  className="cta"
                  disabled={!delivery.customerName.trim()||!delivery.phone.trim()||!delivery.address.trim()||(!giftActive&&method?.kind!=="cod"&&method?.kind!=="gateway"&&!paymentReference.trim())||marketUnavailable || a.busy || couponAction.busy || !count || invalid || !method || !normalizeCity(deliveryCity)}
                >
                  {a.busy?t("Placing order…"):(flow.placeLabel||t("Place order"))}
                </button>}
                <Message text={a.message} />
              </form>
            )}
            </div>{embeddedPayment&&<div className="bzCheckoutMain bzEmbeddedPaymentPanel"><fieldset className="bzCheckoutMethods" data-style={flow.paymentStyle} disabled><legend>Payment method</legend>{payments.map(p=><label key={p.name} className="bzCheckoutMethod"><input type="radio" checked={p.kind==="gateway"&&p.checkoutMode==="embedded"&&p.providerId===method?.providerId} readOnly/><PaymentIdentity adapterId={p.adapterId||p.kind} label={p.name}/></label>)}</fieldset><EmbeddedGateway session={embeddedPayment} label={flow.placeLabel||t("Place order")} onStatus={async()=>api(path+"/payment-status","POST",{id:embeddedPayment.paymentId,access:paymentAccessFor(slug,embeddedPayment.paymentId,key),tracker:embeddedPayment.tracker})} onStart={async()=>{const access=paymentAccessFor(slug,embeddedPayment.paymentId,key);const result=await api(path+"/payment-status","POST",{id:embeddedPayment.paymentId,access,tracker:embeddedPayment.tracker,startEmbedded:true});if(!result.started)throw Error("Payment has already started.");}} onVerify={()=>{const u=new URL(location.href);u.searchParams.set("buildzyPayment",embeddedPayment.paymentId);u.searchParams.set("tracker",embeddedPayment.tracker);location.replace(u.href);}}/></div>}{cartDesign?<CanvasCartSummary config={cartDesign} fmt={fmt} count={count} subtotal={subCents/100}
       discounts={(couponCents+reward.cents+discount)/100} shipping={shipCents/100} tax={taxCents/100} total={total} t={t} estimated
       shippingLabel={cartDesign.rows.includes("shipping")?cityLabel:""} chargesNote={customsNote} action={<>{cartCheckout}{marketNotes}</>}>
       {couponControls}{offer&&discount>0&&<button className="secondary" onClick={()=>claim("")}>{t("Remove offer")}</button>}
     </CanvasCartSummary>:<aside className="bzCheckoutSummary" data-section="checkout-summary" inert={embeddedPayment||a.busy&&wantsEmbedded?true:undefined}><h3>Order summary</h3>{embeddedPayment&&<p>Secure session amount: <b>{fmt(embeddedPayment.amount/100)}</b></p>}            {couponControls}
            <div className="totals">
              <p>
                {t("Subtotal")}
                <b>{fmt(subCents / 100)}</b>
              </p>
              {couponActive && <p>{t("Coupon discount")} ({appliedCoupon.automatic?"Automatic offer":appliedCoupon.code}) <b>−{fmt(couponCents/100)}</b></p>}
              {reward.cents>0&&<p>Loyalty discount <b>−{fmt(reward.cents/100)}</b></p>}
              {offer && (!couponActive||discount>0) && (
                <p>
                  {t("Newsletter discount")}
                  <b>−{fmt(discount / 100)}</b>
                  <button className="secondary" onClick={() => claim("")}>
                    {t("Remove offer")}
                  </button>
                </p>
              )}
              {(shipCents>0||flow.summaryExtras.zeroShipping)&&<p>{t("Shipping")} <b>{fmt(shipCents / 100)}</b></p>}
              {flow.summaryExtras.savings&&(couponCents+reward.cents+discount)>0&&<p>Total savings <b>{fmt((couponCents+reward.cents+discount)/100)}</b></p>}
               {cityLabel && <small className="shippingCityNote">{cityLabel}</small>}
              {taxCents>0&&<p>Tax <b>{fmt(taxCents/100)}</b></p>}{customsNote}
              <p>
                {t("Total")}
                <b>{fmt(total)}</b>
              </p>
            </div>
{!checkout&&cartCheckout}{marketNotes}
            </aside>}</div>
            <StudioBanner design={design} target={checkout?"checkout":"bag"} position="below"/>
            {fullJourney&&flow.footer&&<JourneyStoreFooter brand={brand}/>}
          </aside>
        </div>
      )}
    </StudioRoot>
  );
}