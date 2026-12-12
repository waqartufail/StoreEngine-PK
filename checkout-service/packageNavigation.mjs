// Shared menu metadata: sidebar and Executive entitlement tree use the same ordering.
export const adminModules=[
 {id:"home",name:"Overview",items:["dashboard","plan","plans"]},
 {id:"launch",name:"Launch Studio",items:["launchStudio"]},
 {id:"products",name:"Products",items:["products","details","warehouses"]},
 {id:"channels",name:"Commerce Channels",items:["commerceChannels"]},
 {id:"sales",name:"Order Management",items:["orders","manualOrders","fraud","pos"]},
 {id:"customers",name:"Customers & CRM",items:["customers","support","wholesale"]},
 {id:"design",name:"Store Designer",items:["headerDesigner","designer","journey","customerAuth","menu","store","businessTemplates","hero","collections","featured","collectionDesigner","wishlistDesigner","productDiscovery","siteAppearance","sectionAnimations","designSchedule","mobileTesting","catalog","story","footer","languages"]},
 {id:"seo",name:"SEO",items:["storeSeo","productSeo","categorySeo","collectionSeo","technicalSeo","redirectSeo","robotsSeo","analyticsSeo","tagManager","keywordTracking","bulkSeo","searchConsole","performanceSeo","healthSeo","blogSeo"]},
 {id:"marketing",name:"Marketing",items:["promotions","campaigns","newsletter","campaignReport","abandoned","marketingAutomation","growthRewards","giftCards"]},
 {id:"shipping",name:"Shipping & Tax",items:["shipping","markets"]},
 {id:"payments",name:"Payments",items:["payments"]},
 {id:"analytics",name:"Analytics & Reporting",items:["salesReports","profitLoss","productPerformance","acquisitionReports","conversionReports","averageOrderValue","trafficSources","abandonedReports","returningCustomers","customReportBuilder","traffic","cookieConsent"]},
 {id:"domains",name:"Custom Domain",items:["domainPayment","domainConfig"]},
 {id:"developers",name:"Developer Tools",items:["appMarketplace","developerCenter","publicApi","webhooks","aiCenter"]},
 {id:"settings",name:"Store Settings",items:["publish","profile","staffAccess","platformSupport","mobileApp"]}
];

export const adminTabLabels = {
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
  plan: "Active plan",plans:"Plans",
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

export const studioTabs={ai:"launchStudioAI",canvas:"launchStudio",journey:"launchStudioJourney"};
export const adminMenuGroups=adminModules.map(m=>({...m,items:m.id==="launch"?Object.values(studioTabs):m.items}));
export const corePages=new Set(["dashboard","plan","plans","profile"]);
export const channelNames={google:"Google Merchant Center",meta:"Facebook & Instagram",amazon:"Amazon",tiktok:"TikTok Shop",ebay:"eBay",daraz:"Daraz",custom:"Custom channels",new:"Add Channel"};
export const paymentNames={safepay:"Safepay",stripe:"Stripe",paypal:"PayPal",adyen:"Adyen",jazzcash:"JazzCash",easypaisa:"Easypaisa",razorpay:"Razorpay",paytabs:"PayTabs",payu:"PayU",cashfree:"Cashfree",telr:"Telr",hyperpay:"HyperPay",moyasar:"Moyasar",custom:"Custom gateways",new:"Add Gateway"};
export const navigationKey=page=>"navigation."+page;
export const channelPage=id=>"channel-"+(Object.hasOwn(channelNames,id)?id:"custom");
export const paymentPage=id=>"payment-"+(Object.hasOwn(paymentNames,id)?id:"custom");
export const navigationPages=[...adminMenuGroups.flatMap(m=>m.items).filter(p=>!corePages.has(p)),...Object.keys(channelNames).map(channelPage),...Object.keys(paymentNames).map(paymentPage)];
// These pages have a dedicated or shared API entitlement in addition to navigation visibility.
export const pageRoutes={products:"products.products",details:"products.details",warehouses:"products.warehouses",orders:"sales.orders",manualOrders:"sales.manual-orders",fraud:"sales.fraud",pos:"sales.pos",customers:"customers.customers",support:"customers.support",wholesale:"customers.wholesale",launchStudio:"design.launch-studio",launchStudioAI:"developers.ai-center",launchStudioJourney:"design.launch-studio",designer:"design.brand",journey:"design.brand",customerAuth:"design.brand",menu:"design.brand",store:"design.brand",businessTemplates:"design.templates",hero:"design.brand",collections:"design.brand",featured:"design.brand",collectionDesigner:"design.brand",wishlistDesigner:"design.brand",productDiscovery:"design.brand",siteAppearance:"design.brand",sectionAnimations:"design.brand",designSchedule:"design.design-schedule",mobileTesting:"design.brand",catalog:"design.brand",story:"design.brand",footer:"design.brand",languages:"design.brand",headerDesigner:"design.brand",storeSeo:"seo.seo",productSeo:"seo.seo",categorySeo:"seo.seo",collectionSeo:"seo.seo",technicalSeo:"seo.seo",redirectSeo:"seo.seo",robotsSeo:"seo.seo",analyticsSeo:"seo.seo",tagManager:"seo.seo",keywordTracking:"seo.seo",bulkSeo:"seo.seo",searchConsole:"seo.search-console",performanceSeo:"seo.seo",healthSeo:"seo.seo",blogSeo:"seo.seo",promotions:"marketing.promotions",campaigns:"marketing.campaigns",newsletter:"marketing.newsletter",campaignReport:"marketing.campaign-report",abandoned:"marketing.abandoned",marketingAutomation:"marketing.marketing-automation",growthRewards:"marketing.growth",giftCards:"marketing.gift-cards",shipping:"shipping.shipping",markets:"shipping.market-rules",payments:"payments.payment-providers",salesReports:"analytics.financial-reports",profitLoss:"analytics.financial-reports",productPerformance:"analytics.performance-reports",acquisitionReports:"analytics.performance-reports",conversionReports:"analytics.performance-reports",averageOrderValue:"analytics.performance-reports",trafficSources:"analytics.performance-reports",abandonedReports:"analytics.performance-reports",returningCustomers:"analytics.retention-report",customReportBuilder:"analytics.custom-reports",traffic:"analytics.traffic",cookieConsent:"analytics.traffic",domainPayment:"domains.custom-domains",domainConfig:"domains.custom-domains",appMarketplace:"developers.app-marketplace",developerCenter:"developers.developer-center",publicApi:"developers.public-api",webhooks:"developers.webhooks",aiCenter:"developers.ai-center",staffAccess:"staff.staff-access",mobileApp:"mobile.mobile-app",commerceChannels:"channels.marketplaces"};
const groupKey=page=>adminMenuGroups.find(m=>m.items.includes(page))?.id;
export function navigationAllowed(grants,page){
 if(corePages.has(page))return true;
 const parent=page.startsWith("channel-")?"commerceChannels":page.startsWith("payment-")?"payments":null;
 if(parent&&!navigationAllowed(grants,parent))return false;
 const group=groupKey(page),root=group==="launch"?"design":page==="staffAccess"?"staff":page==="mobileApp"?"mobile":group;
 const route=pageRoutes[page],routeRoot=route?.split(".")[0];
 return grants?.[navigationKey(page)]!==false&&(!root||grants?.[root]!==false)&&(!route||grants?.[route]!==false&&grants?.[routeRoot]!==false);
}
