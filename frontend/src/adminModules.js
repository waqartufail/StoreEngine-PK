// Navigation metadata only. Backend authorization remains mandatory for future staff roles.
export const adminModules=[
 {id:"home",name:"Overview",items:["dashboard","plan"]},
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
export const pagePermissions=Object.freeze(Object.fromEntries(adminModules.flatMap(m=>m.items.map(page=>[page,"admin."+m.id+"."+page]))));
export const modulePermission=id=>"admin."+id;