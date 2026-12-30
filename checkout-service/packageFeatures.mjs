import {planLimits,builtinChannels,defaultChannelAllowed} from "./tierLimits.mjs";
import {isTier} from "./planPresentation.mjs";
import {navigationPages,navigationKey,pageRoutes} from "./packageNavigation.mjs";
const parentFeatures=[{"key":"products","label":"Products & inventory"},{"key":"sales","label":"Orders & POS"},{"key":"customers","label":"Customers & CRM"},{"key":"design","label":"Design Studio"},{"key":"seo","label":"SEO"},{"key":"marketing","label":"Marketing"},{"key":"shipping","label":"Shipping & tax"},{"key":"payments","label":"Payments"},{"key":"analytics","label":"Analytics & reports"},{"key":"channels","label":"Commerce channels"},{"key":"domains","label":"Custom domains"},{"key":"developers","label":"Developer tools & AI"},{"key":"staff","label":"Staff accounts"},{"key":"mobile","label":"Mobile app"},{"key":"certificates","label":"Certificates"}];
const groups={"products":"products details warehouses inventory variants categories stock inventory-transfer supplier-procurement supplier-api supplier-api-orders","sales":"orders manual-orders draft-orders fraud pos","customers":"customers crm support wholesale","design":"brand templates design-recovery design-schedule launch-studio fonts import-public","seo":"seo search-console search-analytics","marketing":"promotions campaigns newsletter newsletter-rule subscribers campaign-report abandoned marketing marketing-automation marketing-providers growth affiliates gift-cards","shipping":"shipping couriers courier-fulfillment market-rules market-commerce","payments":"payment-gateway payment-gateway-catalog payment-providers payment-history payment-reconciliation sandbox-payments bank-integration billing-integration payout-providers account-payouts account-enumeration exchange-rates","analytics":"reports traffic performance-reports financial-reports custom-reports retention-report acquisition-recovery acquisition-spend advertising-spend","channels":"marketplaces marketplace-read marketplace-oauth marketplace-replenishment marketplace-operations-review google-merchant google-catalog-sync channel-requests channel-orders channel-finance-sync channel-listing-create channel-price-policy channel-reconciliation channel-reservations channel-stock-ledger amazon-finance amazon-order-sync amazon-orders amazon-writes daraz-payouts daraz-writes ebay-payout-reconciliation ebay-sandbox-writes ebay-stock-sync meta-catalog-sync meta-checkout meta-order-report other-order-sync tiktok-writes","domains":"custom-domains regional-custom-domains slug","developers":"public-api webhooks developer-center app-marketplace app-marketplace-subscriptions ai-center","staff":"staff-access staff-workspace","mobile":"mobile-app mobile-push","certificates":"certificate-document certification-status certification-recheck"};
export const packageFeatures=[...parentFeatures.flatMap(p=>[p,...groups[p.key].split(" ").map(section=>({key:p.key+"."+section,parent:p.key,label:section.split("-").map(w=>w[0].toUpperCase()+w.slice(1)).join(" ")}))]),...navigationPages.map(page=>({key:navigationKey(page),parent:"navigation",label:page,scope:"navigation"}))];
export function routeSubFeature(api){const section=api.replace(/^\/api(?=\/)/,'').split('/')[2],parent=routeFeature(api);return parent?parent+'.'+section:null;}
export function routeFeature(api){const section=api.replace(/^\/api(?=\/)/,"").split("/")[2];return Object.keys(groups).find(k=>groups[k].split(" ").includes(section))||null;}
const scaleOnly=new Set(["developers.ai-center","navigation.aiCenter","navigation.launchStudioAI","channels.amazon-orders","channels.amazon-order-sync","channels.amazon-writes","channels.tiktok-writes","channels.ebay-stock-sync","channels.ebay-sandbox-writes","shipping.market-rules","shipping.market-commerce","domains.regional-custom-domains","navigation.markets","channels.channel-finance-sync","channels.amazon-finance","channels.daraz-payouts","channels.ebay-payout-reconciliation","payments.bank-integration","payments.payout-providers","payments.account-payouts","payments.account-enumeration"]);
const momentumOnly=new Set(["products.supplier-api","products.supplier-api-orders","channels.marketplace-replenishment","design.launch-studio","navigation.launchStudio","navigation.launchStudioJourney","design.design-recovery","staff","staff.staff-access","staff.staff-workspace","navigation.staffAccess","products.supplier-procurement"]);
const apexOnly=new Set(["channels.channel-requests","navigation.channel-custom","navigation.channel-new","developers.public-api","developers.webhooks","developers.developer-center","navigation.publicApi","navigation.webhooks","navigation.developerCenter","design.design-schedule","navigation.designSchedule"]);
export function defaultTierGrant(plan,key){if(!isTier(plan))return true;if(key.startsWith("navigation.channel-")&&!defaultChannelAllowed(plan,key.slice(19)))return false;const rank=["Launch","Momentum","Scale","Apex"].indexOf(plan);const level=k=>apexOnly.has(k)?3:scaleOnly.has(k)?2:momentumOnly.has(k)?1:0;const route=key.startsWith("navigation.")?pageRoutes[key.slice(11)]:null;return rank>=Math.max(level(key),route?level(route):0);}
// Only static tier defaults are shared. Policy overrides and channel limits
// are applied to a fresh object for each request, including after revocation.
const tierDefaults=new Map();
function defaultGrants(plan){
 const key=["Launch","Momentum","Scale","Apex"].includes(plan)?plan:null;
 if(key && tierDefaults.has(key))return {...tierDefaults.get(key)};
 const defaults=Object.fromEntries(packageFeatures.map(f=>[f.key,defaultTierGrant(plan,f.key)]));
 if(!key)return defaults;
 tierDefaults.set(key,Object.freeze(defaults));
 return {...defaults};
}
export function packageGrants(rows,plan){
 const grants=defaultGrants(plan);
 // Preserve the first matching row when callers supply duplicate settings.
 for(let i=rows.length-1;i>=0;i--){
  const row=rows[i];
  if(row.plan===plan && typeof row.feature==="string" && Object.hasOwn(grants,row.feature))
   grants[row.feature]=row.enabled!==0;
 }
 const l=planLimits(plan);if(l){const enabled=builtinChannels.filter(c=>grants["navigation.channel-"+c]);const explicit=enabled.filter(c=>rows.some(r=>r.plan===plan&&r.feature==="navigation.channel-"+c&&r.enabled!==0));const allowed=new Set([...explicit,...enabled.filter(c=>!explicit.includes(c))].slice(0,l.channels));for(const c of builtinChannels)grants["navigation.channel-"+c]=allowed.has(c);if(!l.customChannels){grants["navigation.channel-custom"]=false;grants["navigation.channel-new"]=false;grants["channels.channel-requests"]=false;}}return grants;}
export function featureAllowed(grants,key){return !key||(grants?.[key]!==false&&(!key.includes('.')||grants?.[key.split('.')[0]]!==false));}
export function routeAllowed(grants,api){return featureAllowed(grants,routeSubFeature(api));}

// Delegated staff endpoints must enforce both the staff entitlement and the underlying module.
export function staffModuleFeature(method,view,action){return method==="GET"?({catalog:"products.products",inventory:"products.warehouses",orders:"sales.orders",customers:"customers.customers",reports:"analytics.reports",finance:"analytics.financial-reports",marketing:"marketing.marketing"}[view||"catalog"]||null):({editProduct:"products.products",stock:"products.products",createProduct:"products.products",transfer:"products.warehouses",status:"sales.orders",tracking:"sales.orders",tags:"customers.customers"}[action]||null);}
export function mediaAllowed(grants){return ["design","products","marketing"].some(k=>featureAllowed(grants,k));}
