import PaymentIdentity from "./PaymentIdentity";
import WorkspaceHelp from "./WorkspaceHelp";
import {ManualGuideMenu} from "./ManualGuide";
import AICenter from "./AICenter";
import {AppMarketplace} from "./AppMarketplace";
import DeveloperCenter from "./DeveloperCenter";
import WebhookManagement from "./WebhookManagement";
import PublicApiManagement from "./PublicApiManagement";
import {MobileAppSettings,MobileAppControl,MobileQuickNavigation} from "./MobileApp";
import WholesaleAdmin from "./WholesaleAdmin";
import PointOfSale from "./PointOfSale";
import {MerchantPlatformSupport} from "./PlatformSupport";
import SupportDesk from "./SupportDesk";
import FraudManagement from "./FraudManagement";
import StaffManagement from "./StaffManagement";
import StaffWorkspace from "./StaffWorkspace";
import {ReturningCustomers,CustomReportBuilder} from "./AdvancedReports";
import PerformanceReports from "./PerformanceReports";
import FinancialReports from "./FinancialReports";
import ChannelIcon from "./ChannelIcon";
import {channelMenu,channelTab,channelId,commerceChannels} from "./commerceNavigation.mjs";
import LaunchStudioWorkspace from "./LaunchStudioWorkspace";
import BuildzyVisualCanvas from "./BuildzyVisualCanvas";
import "./buildzyCanvas.css";
import ChannelFeed from "./ChannelFeed";
import {Rocket} from "lucide-react";
import {GrowthAdmin,MarketingAutomation} from "./GrowthMarketing";
import DesignSchedule from "./DesignSchedule";
import CookieConsentSettings from "./CookieConsentSettings";
import MobileLayoutTesting from "./MobileLayoutTesting";
import AdvancedStoreDesigner from "./AdvancedStoreDesigner";
import {HeaderDesignTabs} from "./AdminDesignTabs";
import CustomerAuthDesigner from "./CustomerAuthDesigner";
import {UserRoundPlus,LogIn,Image,Layers,Grid3X3,Star,BookOpen,PanelBottom,Languages,ClipboardList,FileText,Tags,Mail,Ticket,Gift,ChartLine,Warehouse,Globe2,ShieldCheck,UserRound,Receipt,Palette,MenuSquare} from "lucide-react";
import GiftCardDesigner from "./GiftCardDesigner";
import {adminModules} from "./adminModules.js";
import SeoManagement from "./SeoManagement";
import CampaignReport from "./CampaignReport";
import NewsletterSettings from "./NewsletterSettings";
import MarketingSettings from "./MarketingSettings";
import {Users,Search,Megaphone,Truck,CreditCard,BarChart3} from "lucide-react";
import MarketRules from "./MarketRules";
import PaymentGateway from "./PaymentGateway";
import Warehouses from "./Warehouses";
import Customers from "./Customers";
import Retention from "./Retention";
import ManualOrders from "./ManualOrders";
import Profile,{PortalActions,useProfile} from "./Profile";
import {MerchantPlans} from "./ExecutiveTools";
import { MerchantBusinessTemplates } from "./BusinessTemplates";
import { useGitHubSync } from "./GitHubSync";
import { Menu, PanelLeft, ExternalLink, LogOut, ChevronDown, LayoutDashboard, Package, Paintbrush, ShoppingBag, Settings2 } from "lucide-react";
import { Overview, TrafficReport } from "./MerchantDashboard";
import ProductConfiguration from "./ProductConfiguration";
import {
  currentPath,
  currentTab,
  setTabLocation,
  link,
  local,
} from "./navigation";
import React, { useEffect, useRef, useCallback, useState } from "react";

import { Header, Message, useAction, api, useTheme, exportJson } from "./ui";
import { LoginPage } from "./Accounts";
import {PortalLoading,cachedAdminBrand,rememberAdminBrand} from "./StoreStatus";
import {defaultExecutiveTheme,executiveThemeKey,readExecutiveTheme,saveExecutiveTheme} from "./executiveTheme.js";
import PublishStore from "./PublishStore";
import {PortalBrand,PortalAtmosphere,WorkspaceRibbon} from "./PortalBrand";
import {MerchantDomains} from "./CustomDomains";
import {Globe,Lock} from "lucide-react";
import Promotions from "./Promotions";
import { exportStorefront } from "./exportStorefront";
import Products from "./Products";
import {readAllPages} from "./pagedRead.js";
import Settings from "./Settings";
import { Orders, Detail } from "./Orders";

const paymentTab=key=>channelId(key)?"commerceChannels":key==="gateway"?"payments":key;
const tabs = {
  dashboard: "Dashboard",
  launchStudio:"Launch Studio",launchStudioAI:"Buildzy AI",launchStudioJourney:"Buildzy Design Journey",
  orders: "Orders Status",
  manualOrders: "Manual & Draft Orders",fraud:"Fraud Detection & Review",support:"Customer Support",pos:"Point of Sale",wholesale:"B2B & Wholesale",
  customers: "Customers / CRM",
  abandoned: "Abandoned Checkouts",marketingAutomation:"Marketing Automation",growthRewards:"Loyalty & Referrals",
  giftCards: "Gift Cards",
  products: "Product Addition",
  details: "Product Details",
  promotions: "Product Promotions",
  campaigns: "Coupons & Campaigns",
  newsletter: "Newsletter & Offers",
  campaignReport: "Campaign Performance",
  commerceChannels:"Marketplace & Product Feeds",
  storeSeo: "Store SEO",
  productSeo: "Product SEO",categorySeo:"Category SEO",collectionSeo:"Collection SEO",technicalSeo:"Technical SEO",redirectSeo:"Redirect Manager",robotsSeo:"Robots.txt",analyticsSeo:"Analytics Integration",tagManager:"Google Tag Manager",keywordTracking:"Keyword Tracking",cookieConsent:"Cookie Consent",bulkSeo:"Bulk SEO",searchConsole:"Search Console",performanceSeo:"Performance",healthSeo:"SEO Health",blogSeo:"Blog Management",
  salesReports: "Sales Reports",profitLoss: "Profit & Loss",
  productPerformance:"Best-selling Products",acquisitionReports:"Customer Acquisition",conversionReports:"Conversion Analytics",averageOrderValue:"Average Order Value",trafficSources:"Traffic Sources",abandonedReports:"Abandoned Carts",
  returningCustomers:"Returning Customers",customReportBuilder:"Custom Report Builder",
  traffic: "Traffic report",
  plan: "Active plan",
  businessTemplates: "Business Templates",
  shipping: "Courier Configuration",
  payments: "Payment Gateways",
  markets: "Country Shipping & Tax",
  profile: "My profile",staffAccess:"Staff & permissions",platformSupport:"Buildzy Support",mobileApp:"Mobile App",publicApi:"Public API",webhooks:"Webhooks",developerCenter:"Developer Center",appMarketplace:"Application Marketplace",aiCenter:"AI Center",
  warehouses: "Warehouses",
  store: "Store",
  designer: "Design Studio",
  journey: "Checkout Designer",
  customerAuth: "Sign In / Sign Up Designer",
  announcement:"Announcement Bar",headerDesigner:"Header Designer",categoryDesigner:"Category Artwork",collectionDesigner:"Collection Designer",responsiveBanners:"Mobile Banners",productDiscovery:"Product Discovery",wishlistDesigner:"Wishlist Designer",siteAppearance:"Typography & Error Page",sectionAnimations:"Section Animations",designSchedule:"Scheduled Publishing",mobileTesting:"Automated Mobile Testing",footerDesigner:"Footer Designer",
  menu: "Menu Designer",
  hero: "Hero banner",
  collections: "Category showcase",
  featured: "Featured products",
  catalog: "Catalog section",
  story: "Store story",
  footer: "Footer",
  languages: "Languages",
  publish: "Store Settings",
  domainPayment:"Unlock Custom Domain",domainConfig:"Domain Configuration",
};
const moduleIcons={channels:Globe2,launch:Rocket,home:LayoutDashboard,products:Package,sales:ShoppingBag,customers:Users,design:Paintbrush,seo:Search,marketing:Megaphone,shipping:Truck,payments:CreditCard,analytics:BarChart3,domains:Globe,developers:Settings2,settings:Settings2};
const studioTabs={ai:"launchStudioAI",canvas:"launchStudio",journey:"launchStudioJourney"};
const studioViewByTab=Object.fromEntries(Object.entries(studioTabs).map(([view,tab])=>[tab,view]));
const menuGroups=adminModules.map(m=>({...m,items:m.id==="launch"?Object.values(studioTabs):m.items,Icon:moduleIcons[m.id]}));
const panelIcons={commerceChannels:Globe2,launchStudio:Rocket,announcement:Megaphone,headerDesigner:MenuSquare,categoryDesigner:Grid3X3,collectionDesigner:Layers,responsiveBanners:Image,wishlistDesigner:Star,footerDesigner:PanelBottom,dashboard:LayoutDashboard,plan:ShieldCheck,products:Package,details:FileText,warehouses:Warehouse,orders:ClipboardList,manualOrders:Receipt,customers:Users,designer:Palette,journey:ShoppingBag,customerAuth:LogIn,menu:MenuSquare,store:Globe2,businessTemplates:Layers,hero:Image,collections:Grid3X3,featured:Star,catalog:Grid3X3,story:BookOpen,footer:PanelBottom,languages:Languages,storeSeo:Search,productSeo:Search,promotions:Tags,campaigns:Ticket,newsletter:Mail,campaignReport:ChartLine,abandoned:ShoppingBag,giftCards:Gift,shipping:Truck,markets:Globe,payments:CreditCard,salesReports:ChartLine,profitLoss:CreditCard,returningCustomers:Users,customReportBuilder:FileText,traffic:BarChart3,domainPayment:Lock,domainConfig:Globe,publish:Settings2,profile:UserRound};
function PanelArtwork({Icon=Settings2}){return <div className="bzAdminPanelArtwork" aria-hidden="true"><Icon strokeWidth={0.8}/><Icon strokeWidth={0.7}/></div>;}
export function Admin({ settings, refresh, logout }) {
  const certificateDetail=new URLSearchParams(location.search).get("certificateDocument")==="1";
  const [canvasProposal,setCanvasProposal]=useState(null);
  const clearCanvasProposal=useCallback(()=>setCanvasProposal(null),[]);
  const [canvasOpen,setCanvasOpen]=useState(false),[canvasHelpPage,setCanvasHelpPage]=useState("home");
  const canvasLauncher=useRef(null),canvasScroll=useRef(null),studioMenu=useRef(null);
  const canvasAction=useAction();
  const [tab, setTab] = useState(new URLSearchParams(location.search).has("subscriptionPayment")?"plan":certificateDetail?"profile":new URLSearchParams(location.search).get("developer_auth")==="1"?"developerCenter":tabs[paymentTab(currentTab())] ? paymentTab(currentTab()) : "dashboard");
  const [packageAccess,setPackageAccess]=useState(null);
  useEffect(()=>{let live=true;const read=()=>api("/admin/package-access").then(v=>{if(live)setPackageAccess(v)}).catch(()=>{});read();const t=setInterval(read,30000);return()=>{live=false;clearInterval(t)};},[settings.brand.slug]);
  const tabAllowed=key=>{const group=menuGroups.find(g=>g.items.includes(key))?.id;const feature=key==="staffAccess"?"staff":key==="mobileApp"?"mobile":group==="launch"?"design":group;return packageAccess?.[feature]!==false;};
  useEffect(()=>{if(!tabAllowed(tab)){setTab("dashboard");setTabLocation("dashboard");setCanvasOpen(false);}},[packageAccess,tab]);
  const studioView=Object.hasOwn(studioViewByTab,tab)?studioViewByTab[tab]:null;
  const [expanded,setExpanded]=useState(()=>[menuGroups.find(g=>g.items.includes(paymentTab(currentTab())))?.id||"home"]);
  const [paymentProviders,setPaymentProviders]=useState([]);
  const [selectedPayment,setSelectedPayment]=useState("");
  const [selectedChannel,setSelectedChannel]=useState(()=>channelId(currentTab()));
  const [customChannels,setCustomChannels]=useState([]);
  const channelItems=channelMenu(customChannels);
  const channelTitle=channelItems.find(c=>c.id===selectedChannel)?.name||"Marketplace & Product Feeds";
  useEffect(()=>{let live=true;const read=()=>api("/admin/channel-requests").then(r=>{if(live)setCustomChannels(r.rows||[]);}).catch(()=>{});read();window.addEventListener("buildzy-channel-menu",read);return()=>{live=false;window.removeEventListener("buildzy-channel-menu",read);};},[settings.brand.slug]);
  useEffect(()=>{let live=true;const read=(event)=>{if(event?.detail?.removedId){setSelectedPayment(old=>old===event.detail.removedId?"":old);if(Array.isArray(event.detail.rows)){setPaymentProviders(event.detail.rows);return;}}return api("/admin/payment-providers").then(rows=>{if(live){setPaymentProviders(rows);setSelectedPayment(old=>old&&old!=="new"&&!rows.some(r=>r.id===old)?"":old);}}).catch(()=>{});};setPaymentProviders([]);setSelectedPayment("");read();window.addEventListener("buildzy-payment-providers",read);return()=>{live=false;window.removeEventListener("buildzy-payment-providers",read);};},[settings.brand.slug]);
  const [syncError,setSyncError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [domainData,setDomainData]=useState(null);
  const domainUnlocked=domainData?.selfService||domainData?.license?.status==="Approved";
  const customStoreUrl=domainUnlocked&&domainData?.routingReady&&(domainData?.domain?.status==="Active"||domainData?.previousActive)?"https://"+(domainData.domain?.status==="Active"?domainData.domain.hostname:domainData.previousActive.hostname):"";
  const domainTab="domainConfig";
  useEffect(()=>{if(domainData&&["domainPayment","domainConfig"].includes(tab)&&tab!==domainTab){setTabLocation(domainTab);setTab(domainTab);}},[domainData,tab,domainTab]);
  useEffect(()=>{let live=true;const read=()=>api("/admin/custom-domains").then(d=>{if(live)setDomainData(d);}).catch(()=>{});read();const timer=setInterval(read,60000);return()=>{live=false;clearInterval(timer);};},[settings.brand.slug]);
  const [products, setProducts] = useState([]),
    [orders, setOrders] = useState([]);
  const a = useAction();
  const account=useProfile("admin");
  const publisher = useGitHubSync(settings.brand.slug);
  useTheme(settings.brand,"admin");
  const reloadProducts = async () => setProducts(await readAllPages(api,"/admin/products"));
  const reloadOrders = async () => setOrders(await readAllPages(api,"/admin/orders"));
  const id = currentPath().match(/^\/admin\/orders\/(\d+)\/?$/)?.[1];
  useEffect(() => {
    const origin = window.NW_LOCAL?.checkoutOrigin;
    if (!origin || id || !["orders", "products"].includes(tab)) return;
    let active = true,
      sequence = 0;
    const refresh = async () => {
      const ticket = ++sequence;
      try {
        if(document.hidden)return;
        const rows = await readAllPages(api,tab === "orders" ? "/admin/orders" : "/admin/products");
        if (active && ticket === sequence) {
          (tab === "orders" ? setOrders : setProducts)(rows); setSyncError("");
        }
      } catch(e) { if(active && ticket === sequence) setSyncError("Live update unavailable. "+e.message); }
    };
    const events = new EventSource(
      origin + "/api/stores/" + settings.brand.slug + "/events",
    );
    events.onmessage = refresh;
    window.addEventListener("focus",refresh);
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => {
      active = false;
      events.close();
      window.removeEventListener("focus",refresh);
      clearInterval(timer);
    };
  }, [tab, id, settings.brand.slug]);
  useEffect(() => {
    if (
      id ||
      (window.NW_LOCAL?.checkoutOrigin && ["orders", "products"].includes(tab))
    )
      return;
    if (["products", "commerceChannels", "promotions", "details", "featured", "menu", "productSeo", "storeSeo","categorySeo","collectionSeo","technicalSeo","redirectSeo","robotsSeo","analyticsSeo","tagManager","keywordTracking","bulkSeo","searchConsole","performanceSeo","healthSeo","blogSeo"].includes(tab))
      reloadProducts().catch((e) => a.setMessage(e.message));
    if (tab === "orders") reloadOrders().catch((e) => a.setMessage(e.message));
  }, [tab, id]);
  useEffect(() => {
    if (window.NW_LOCAL?.checkoutOrigin || tab !== "products" || id) return;
    let active = true,
      seq = 0,
      lastRevision;
    async function update() {
      if (document.hidden) return;
      const ticket = ++seq;
      try {
        const revision = await api(
          "/stores/" + settings.brand.slug + "/revision",
        );
        if (!active || ticket !== seq || revision === lastRevision) return;
        const rows = await api("/admin/products");
        if (active && ticket === seq) {
          lastRevision = revision;
          setProducts(rows);
        }
      } catch {}
    }
    const timer = setInterval(update, 8000);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [tab, id, settings.brand.slug]);
  useEffect(() => {
    const cb = () => {
      const next=tabs[paymentTab(currentTab())] ? paymentTab(currentTab()) : "dashboard";
      setSelectedChannel(channelId(currentTab()));
      setTab(next);
      setExpanded(old=>[...new Set([...old,menuGroups.find(group=>group.items.includes(next))?.id].filter(Boolean))]);
    };
    window.addEventListener("hashchange", cb);
    return () => window.removeEventListener("hashchange", cb);
  }, []);
  async function download() {
    const [products, orders] = await Promise.all([
      api("/admin/products"),
      api("/admin/orders"),
    ]);
    exportJson(settings.brand.slug + ".json", {
      products,
      orders,
      brand: settings.brand,
      config: settings.config,
    });
  }
  function openCanvas() {
    canvasScroll.current=[window.scrollX,window.scrollY];
    canvasAction.setMessage("");
    setCanvasHelpPage("home");
    setCanvasOpen(true);
  }
  function openAICanvas(recipe) {
    setCanvasProposal(recipe);
    if(!canvasOpen)openCanvas();
  }
  function closeCanvas() {
    if(!studioView)go(studioTabs.canvas);
    setExpanded(old=>old.includes("launch")?old:[...old,"launch"]);
    setCanvasOpen(false);
    requestAnimationFrame(()=>{
      window.scrollTo(...(canvasScroll.current||[0,0]));
      const target=canvasLauncher.current?.getClientRects().length?canvasLauncher.current:studioMenu.current?.querySelector('button[aria-pressed="true"]');
      target?.focus({preventScroll:true});
    });
  }
  function publishCanvas(layout) {
    return canvasAction.run(async()=>{
      await api("/admin/brand","PUT",{
        ...settings.brand,
        homepage:{...settings.brand.homepage,layout:JSON.stringify(layout)},
        version:settings.version,
      });
      await refresh();
      canvasAction.setMessage("Store design published.");
    });
  }
  function go(key) {
    if(certificateDetail){location.assign(location.pathname+"#"+key);return;}
    if(!tabAllowed(paymentTab(key)))return;
    const destination=key,channel=channelId(key);setSelectedChannel(channel);
    key=paymentTab(key);
    if(domainData&&["domainPayment","domainConfig"].includes(key))key=domainTab;
    setMenuOpen(false);
    setExpanded(old=>[...new Set([...old,menuGroups.find(g=>g.items.includes(key))?.id].filter(Boolean))]);
    if (id && !local) { location.href = "/admin#" + (channel?destination:key); return; }
    setTabLocation(channel?destination:key);
    setTab(key);
    window.scrollTo(0,0);
  }
  return (
    <>
    <div className="merchantShell bzWorkspace" data-bz-role="admin" hidden={canvasOpen}>
      <PortalAtmosphere/>
      <aside className="merchantRail" aria-label="Administration">
        <PortalBrand role="admin" theme={settings.brand.theme} open={menuOpen} onToggle={()=>setMenuOpen(v=>!v)} controls="merchant-navigation"/>
        <div className="merchantIdentity bzMerchantIdentity">
          {settings.brand.logo ? <img src={settings.brand.logo} alt="" /> : <span className="merchantInitial">{settings.brand.name?.slice(0,1)}</span>}
          <div><strong>{settings.brand.name}</strong><small>Store administration{settings.region?.businessCountryName?" · "+settings.region.businessCountryName:""}</small>{settings.region?.regionMismatch&&<small title="Network location does not change your registered business country">Network region: {settings.region.detectedCountry}</small>}</div>

        </div>
        <nav id="merchant-navigation" className="merchantNav" data-open={menuOpen}>
          {menuGroups.map(({id:groupId,name,Icon,items})=>{
            const isOpen=expanded.includes(groupId);
            const visibleItems=(groupId==="domains"?[domainTab]:items).filter(tabAllowed);if(!visibleItems.length)return null;
            const selected=visibleItems.includes(id?"orders":tab);
            return <div className="merchantNavGroup" key={groupId} data-module={groupId} ref={groupId==="launch"?studioMenu:undefined}>
              <button className="merchantGroupToggle" aria-expanded={isOpen} aria-controls={groupId==="launch"&&isOpen?"merchant-launch-tools":undefined} aria-current={selected?"true":undefined} onClick={()=>setExpanded(old=>isOpen?old.filter(x=>x!==groupId):[...old,groupId])}>
                <Icon size={17}/><span>{name}</span><ChevronDown className="groupChevron" size={16}/>
              </button>
              {isOpen && <div className="merchantSubmenu" id={groupId==="launch"?"merchant-launch-tools":undefined}>{visibleItems.map(key=><button key={key} aria-pressed={key===(id?"orders":tab)&&!(key==="commerceChannels"&&selectedChannel)} onClick={()=>{setSelectedPayment("");go(key);}}><span className={key==="commerceChannels"?"bzChannelIdentity":undefined}>{key==="commerceChannels"&&<ChannelIcon small/>}{key===studioTabs.canvas?"Buildzy Canvas":tabs[key]}</span></button>)}{groupId==="channels"&&channelItems.map(c=><button key={c.id} aria-pressed={tab==="commerceChannels"&&selectedChannel===c.id} onClick={()=>go(channelTab(c.id))}><span className="bzChannelIdentity"><ChannelIcon channel={c.id} small/>{c.name}</span></button>)}{groupId==="channels"&&<button aria-pressed={tab==="commerceChannels"&&selectedChannel==="new"} onClick={()=>go(channelTab("new"))}><span className="bzChannelIdentity"><span aria-hidden="true" style={{width:24,textAlign:"center",flexShrink:0}}>+</span>Add Channel</span></button>}{groupId==="payments"&&paymentProviders.map(p=><button key={p.id} aria-pressed={tab==="payments"&&selectedPayment===p.id} onClick={()=>{go("payments");setSelectedPayment(p.id);}}><PaymentIdentity adapterId={p.adapterId} label={p.name} size="small"/></button>)}{groupId==="payments"&&<button aria-pressed={tab==="payments"&&selectedPayment==="new"} onClick={()=>{go("payments");setSelectedPayment("new");}}><span>+ Add Gateway</span></button>}</div>}
            </div>;
          })}
          <div className="merchantNavDivider"/>

        </nav>
      </aside>
      <main className="merchantMain bzAdminArtworkMain"><MobileQuickNavigation active={id?"orders":tab} go={go}/><PanelArtwork Icon={panelIcons[id?"orders":tab]}/>
        <div className="portalHeaderRow"><MobileAppControl role="admin"/><WorkspaceRibbon role="admin" section={id?"Order details":tab==="commerceChannels"?channelTitle:tabs[tab]}/><PortalActions theme={settings.brand.theme} onTheme={async theme=>{await api("/admin/brand","PUT",{...settings.brand,theme,version:settings.version});await refresh();}} profile={account.profile} onProfile={()=>go("profile")} logout={logout}/></div>
        {(id||!["announcement","headerDesigner"].includes(tab))&&<div className="bzManualHeadingRow">
          <h1>{id ? "Order details" : tab === "dashboard" ? "Admin dashboard" : tab==="commerceChannels"?channelTitle:tabs[tab]}</h1>
          <ManualGuideMenu screen={id?"orders":studioView?"launchStudio":tab} title={id?"Order details":tab==="commerceChannels"?channelTitle:tabs[tab]} provider={tab==="payments"?String(selectedPayment||""):tab==="commerceChannels"?String(selectedChannel||""):""}/>
        </div>}
        {id ? <Detail id={id} settings={settings}/> : (<>
            <Message text={a.message || (["products","orders"].includes(tab) && syncError)} />
            {publisher.target && <Message text={publisher.status} />}
            {tab==="commerceChannels"?<ChannelFeed key={settings.brand.slug+":"+selectedChannel} selectedChannel={selectedChannel} allowedMarketplaces={settings.region?.allowedMarketplaces} customChannel={channelItems.find(c=>c.id===selectedChannel&&c.custom)} onSelectChannel={c=>go(c?channelTab(c):"commerceChannels")} products={products} storeUrl={customStoreUrl||publisher.storeUrl||new URL("/?store="+encodeURIComponent(settings.brand.slug),location.origin).href}/>:studioView?<LaunchStudioWorkspace key={settings.brand.slug} view={studioView} onView={view=>go(studioTabs[view])} canvasLauncher={canvasLauncher} onLaunchCanvas={openCanvas} onOpenAICanvas={openAICanvas} {...{settings,refresh,reloadProducts,products,go}} storeUrl={customStoreUrl||publisher.storeUrl||new URL("/?store="+encodeURIComponent(settings.brand.slug),location.origin).href}/>:["storeSeo","productSeo","categorySeo","collectionSeo","technicalSeo","redirectSeo","robotsSeo","analyticsSeo","tagManager","keywordTracking","bulkSeo","searchConsole","performanceSeo","healthSeo","blogSeo"].includes(tab) ? <SeoManagement key={tab} mode={tab} settings={settings} products={products} refresh={refresh} reloadProducts={reloadProducts} storeUrl={customStoreUrl||publisher.storeUrl}/> : tab==="campaigns" ? <MarketingSettings key={settings.brand.slug} settings={settings} refresh={refresh} showReport={false}/> : tab==="newsletter" ? <NewsletterSettings settings={settings} refresh={refresh}/> : tab==="campaignReport" ? <CampaignReport/> : tab === "markets" ? <MarketRules storeUrl={customStoreUrl||publisher.storeUrl||new URL("/?store="+encodeURIComponent(settings.brand.slug),location.origin).href}/> : tab === "payments" ? <PaymentGateway key={settings.brand.slug+":"+selectedPayment} selectedProvider={selectedPayment} methods={<Settings tab="payments" settings={settings} reload={refresh}/>} /> : tab === "aiCenter" ? <AICenter/> : tab === "appMarketplace" ? <AppMarketplace/> : tab === "developerCenter" ? <DeveloperCenter/> : tab === "webhooks" ? <WebhookManagement/> : tab === "publicApi" ? <PublicApiManagement/> : tab === "mobileApp" ? <MobileAppSettings/> : tab === "platformSupport" ? <MerchantPlatformSupport email={settings.email||settings.brand?.email||""}/> : tab === "staffAccess" ? <StaffManagement/> : tab === "profile" ? <Profile account={account} certificateDetail={certificateDetail}/> : tab === "wholesale" ? <WholesaleAdmin/> : tab === "pos" ? <PointOfSale/> : tab === "support" ? <SupportDesk/> : tab === "fraud" ? <FraudManagement/> : tab === "manualOrders" ? <ManualOrders settings={settings}/> : tab==="giftCards" ? <GiftCardDesigner settings={settings}/> : tab==="marketingAutomation"?<MarketingAutomation key={settings.brand.slug} storeName={settings.brand.name}/>:tab==="growthRewards"?<GrowthAdmin key={settings.brand.slug}/>:tab==="abandoned" ? <Retention key={tab} kind={tab} settings={settings}/> : ["announcement","headerDesigner"].includes(tab) ? <HeaderDesignTabs key={tab} settings={settings} products={products} refresh={refresh} initial={tab}/> : ["categoryDesigner","collectionDesigner","responsiveBanners","wishlistDesigner","productDiscovery","footerDesigner","siteAppearance","sectionAnimations"].includes(tab) ? <AdvancedStoreDesigner key={tab+settings.brand.slug} mode={tab} settings={settings} products={products} refresh={refresh}/> : tab==="designSchedule"?<DesignSchedule key={settings.brand.slug}/>:tab==="mobileTesting"?<MobileLayoutTesting key={settings.brand.slug} settings={settings}/> : tab === "customerAuth" ? <CustomerAuthDesigner key={settings.brand.slug} settings={settings} refresh={refresh}/> : tab === "customers" ? <Customers/> : tab === "warehouses" ? <Warehouses/> : tab === "dashboard" ? <Overview settings={settings} go={go}/> : tab === "plan" ? <MerchantPlans settings={settings}/> : tab === "businessTemplates" ? <MerchantBusinessTemplates settings={settings} refresh={refresh}/> : tab === "cookieConsent" ? <section className="panel form"><h2>Cookie Consent</h2><CookieConsentSettings key={settings.brand.slug} brand={settings.brand} onSaved={refresh}/></section> : tab==="returningCustomers" ? <ReturningCustomers key={settings.brand.slug}/> : tab==="customReportBuilder" ? <CustomReportBuilder key={settings.brand.slug}/> : ["productPerformance","acquisitionReports","conversionReports","averageOrderValue","trafficSources","abandonedReports"].includes(tab) ? <PerformanceReports key={settings.brand.slug+":"+tab} mode={tab}/> : ["salesReports","profitLoss"].includes(tab) ? <FinancialReports key={settings.brand.slug+":"+tab} mode={tab}/> : tab === "traffic" ? <TrafficReport/> : ["domainPayment","domainConfig"].includes(tab) ? <MerchantDomains defaultStoreUrl={publisher.storeUrl || (window.NW_LOCAL?.checkoutOrigin ? new URL("index.html?store="+encodeURIComponent(settings.brand.slug),location.href).href : new URL("/store/"+encodeURIComponent(settings.brand.slug),location.origin).href)} onDomainData={setDomainData}/> : tab === "publish" ? (
              <>
                <section className="panel storeSettingsActions">
                  <h2>Store actions</h2>
                  <div className="storeActionGrid">
                    <a className="secondary" href={customStoreUrl || publisher.storeUrl || link("/store/" + settings.brand.slug)} target="_blank" rel="noopener noreferrer"><ExternalLink size={18}/> Open Store</a>
                    <button className="secondary" disabled={a.busy} onClick={()=>{if(window.confirm("Export private store data, including customer orders and configuration? Keep the JSON file secure."))a.run(download);}}>Export Data</button>
                    <button className="cta" disabled={a.busy} onClick={()=>a.run(async()=>{
                      await exportStorefront(await api("/stores/"+settings.brand.slug),
                        window.NW_LOCAL?.checkoutOrigin ? {apiOrigin:window.NW_LOCAL.checkoutOrigin,slug:settings.brand.slug} : !local && location.protocol==="https:" ? {apiOrigin:location.origin,slug:settings.brand.slug}:null);
                      a.setMessage("Storefront downloaded.");
                    })}>Download Storefront</button>
                  </div>
                  <p className="muted">Export Data is a private backup, not a customer-facing website. Download Storefront is an optional export. Saved store changes are served automatically through your connected domain; no manual file deployment is required.</p>
                </section>
                <PublishStore brand={settings.brand} settings={settings} refresh={refresh} publisher={publisher} customStoreUrl={customStoreUrl} domainData={domainData} />
              </>
            ) : tab === "products" ? (
              <Products products={products} reload={reloadProducts} />
            ) : tab === "details" ? (
              <ProductConfiguration
                products={products}
                reload={reloadProducts}
              />
            ) : tab === "promotions" ? (
              <Promotions
                products={products}
                reload={reloadProducts}
                settings={settings}
                refresh={refresh}
                productOnly
              />
            ) : tab === "orders" ? (
              <Orders orders={orders} reload={reloadOrders} />
            ) : (
              <Settings
                products={products}
                key={tab}
                tab={tab}
                settings={settings}
                reload={refresh}
              />
            )}
          </>
        )}
      </main>
    </div>
    {canvasOpen&&<BuildzyVisualCanvas key={"canvas:"+settings.brand.slug} brand={settings.brand}
      savedLayout={settings.brand.homepage?.layout} busy={canvasAction.busy}
      save={publishCanvas} canvasExit={closeCanvas} canvasMessage={canvasAction.message} onHelpPage={setCanvasHelpPage} proposal={canvasProposal} clearProposal={clearCanvasProposal}/>}
    <WorkspaceHelp key={"workspace-help:"+settings.brand.slug} screen={canvasOpen?"canvas":id?"orders":studioView?"launchStudio":tab==="commerceChannels"&&commerceChannels.some(c=>c.id===selectedChannel)?channelTab(selectedChannel):tab} insideCanvas={canvasOpen} canvasPage={canvasHelpPage}
      title={canvasOpen?"Buildzy Canvas":id?"Order details":tab==="commerceChannels"?channelTitle:tabs[tab]}
      labels={tabs} onOpenDraft={openAICanvas} onNavigate={screen=>{if(canvasOpen)return;if(screen==="canvas")openCanvas();else if(commerceChannels.some(c=>c.id===channelId(screen))||Object.hasOwn(tabs,screen))go(screen);}}/>
    </>
  );
}
export function AccountPortal({ role, Dashboard }) {
  const [session, set] = useState(null),
    [ready, mark] = useState(false),
    [reason, explain] = useState("");
  const [executiveTheme,setExecutiveTheme]=useState(()=>{
    if(role!=="owner")return defaultExecutiveTheme;
    try{return readExecutiveTheme(localStorage,executiveThemeKey(location.pathname));}catch{return defaultExecutiveTheme;}
  });
  function chooseExecutiveTheme(id){
    if(role!=="owner")return;
    try{setExecutiveTheme(saveExecutiveTheme(localStorage,executiveThemeKey(location.pathname),id));}
    catch{setExecutiveTheme(id);}
  }
  useTheme(role==="owner"?{theme:executiveTheme}:session?.brand,role);
  const [offlineEditStatus,setOfflineEditStatus]=useState(null);
  useEffect(()=>{
    if(role!=="admin"||!session||!window.NW_OFFLINE_SYNC)return;
    let live=true;const sync=window.NW_OFFLINE_SYNC;
    const read=()=>sync.status().then(row=>{if(live)setOfflineEditStatus(row?{blocked:row.blocked}:null);}).catch(()=>{});
    const changed=e=>{read();if(e.detail==="synced")load().catch(()=>{});};
    read();window.addEventListener("buildzy-offline-sync",changed);const timer=setInterval(read,5000);
    return()=>{live=false;clearInterval(timer);window.removeEventListener("buildzy-offline-sync",changed);};
  },[role,!!session]);
  const load = async () => {
    const data = await api(
      role === "owner" ? "/owner/stores" : "/admin/settings",
    );
    if(role==="admin")rememberAdminBrand(data?.brand);
    set(role === "owner" ? true : data);
    explain("");
  };
  useEffect(() => {
    const lost = (e) => {
      if(role==="admin")rememberAdminBrand(null);
      set(null);
      explain(e.detail);
    };
    window.addEventListener("access-lost", lost);
    load()
      .catch((e) => {if(role==="admin"&&[401,403].includes(e.status))rememberAdminBrand(null);explain(e.status === 401 ? "" : e.message);})
      .finally(() => mark(true));
    return () => window.removeEventListener("access-lost", lost);
  }, [role]);
  useEffect(() => {
    if (!session || role === "owner") return;
    // Refresh access separately so an in-progress form keeps its original revision.
    const verify = () => api("/admin/access").then(status => {if(status?.renewalOnly && !session.renewalOnly) return load();}).catch(() => {});
    verify();
    const t = setInterval(verify, 30000);
    window.addEventListener("focus", verify);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", verify);
    };
  }, [!!session, session?.renewalOnly, role]);
  async function logout() {
    try {
      await api("/auth/" + role + "/logout", "POST");
      if(role==="admin")rememberAdminBrand(null);
      set(null);
      explain("Signed out.");
    } catch (e) {
      explain(e.message);
    }
  }
  if (!ready) return <PortalLoading role={role} theme={executiveTheme} merchant={role==="admin"?cachedAdminBrand():null}/>;
  if (!session) return <LoginPage role={role} theme={role==="owner"?executiveTheme:cachedAdminBrand()?.theme} reason={reason} onLogin={async () => {
    if (role === "admin") {
      if(new URLSearchParams(location.search).has("subscriptionPayment")){setTabLocation("plan");}else if(new URLSearchParams(location.search).get("developer_auth")==="1"){setTabLocation("developerCenter");}else{if (!local && currentPath() !== "/admin") { location.replace("/admin#dashboard"); return; }
      setTabLocation("dashboard");}
    }
    await load();
  }} />;
  if(role==="admin"&&session.staff)return <><div className="wrap"><MobileAppControl role="admin"/></div><StaffWorkspace session={session} logout={logout}/></>;
  if(session.renewalOnly) return <div className="bzWorkspace bzRenewalWorkspace" data-bz-role="admin"><PortalAtmosphere/><div className="bzRenewalBrand"><PortalBrand role="admin" theme={session.brand?.theme}/></div><main className="wrap"><WorkspaceRibbon role="admin" section="Active plan"/><h1>Renew your plan</h1><MerchantPlans settings={session}/><button onClick={logout}>Sign out</button></main></div>;
  return (
    <>
      <Message text={reason} />
      {role==="admin"&&offlineEditStatus&&<div className="wrap" role="status"><p className="feedback">{offlineEditStatus.blocked?"Saved edit needs review: "+offlineEditStatus.blocked:"Saved on this device · Sync pending"}</p>{offlineEditStatus.blocked&&<button onClick={async()=>{try{await window.NW_OFFLINE_SYNC.discard();await load();}catch(e){explain(e.message);}}}>Discard saved edit</button>}</div>}
      <Dashboard settings={session} refresh={load} logout={logout} {...(role==="owner"?{executiveTheme,chooseExecutiveTheme}:{})} />
    </>
  );
}