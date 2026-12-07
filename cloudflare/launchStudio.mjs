// Store-scoped launch draft. Product creation, progress and final publication share the
// same optimistic workspace transaction as the ordinary admin routes.
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const txt=(x,max)=>typeof x==="string"?x.trim().slice(0,max):"";
const id=x=>typeof x==="string"&&/^[a-zA-Z0-9-]{16,80}$/.test(x);
const image=x=>{if(!x)return "";if(typeof x==="string"&&x.length<=1398104&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(x))return x;try{const u=new URL(x);if(u.protocol==="https:"&&!u.username&&!u.password&&u.href.length<=8192)return u.href;}catch{}fail("Choose an uploaded image or HTTPS image URL.");};
const choice=(x,a,d)=>a.includes(x)?x:d;
export const launchSteps=["business","design","products","experience","launch"];
export function normalizeLaunchDraft(b={}){
 if(!b||typeof b!=="object"||Array.isArray(b))fail("Invalid launch draft.");
 const identity=b.identity||{},flow=b.flow||{},confirmation=b.confirmation||{},auth=b.auth||{};
 const parts=["icon","date","items","summary","address","status","tracking","continue","account"];
 const summary=["savings","zeroShipping"];
 return {step:choice(b.step,launchSteps,"business"),substep:choice(b.substep,["cart","shipping","payment","receipt","auth"],"cart"),identity:{name:txt(identity.name,100),title:txt(identity.title,120),industry:txt(identity.industry,100),intro:txt(identity.intro,1000),logo:image(identity.logo)},template:txt(b.template,100),flow:{entry:"bag",mode:choice(flow.mode,["one","sequential"],"sequential"),layout:choice(flow.layout,["split","full","centered"],"split"),summaryPosition:choice(flow.summaryPosition,["right","left","bottom"],"right"),itemsStyle:choice(flow.itemsStyle,["table","cards","compact"],"table"),thumbnail:choice(flow.thumbnail,["none","small","medium","large"],"small"),summaryExtras:Object.fromEntries(summary.map(k=>[k,flow.summaryExtras?.[k]===true])),coupon:flow.coupon!==false,gift:flow.gift!==false,header:flow.header!==false,footer:flow.footer===true,breadcrumb:choice(flow.breadcrumb,["arrow","text","numbered","progress","none"],"arrow")},confirmation:{mode:choice(confirmation.mode,["page","popup","inline"],"page"),layout:choice(confirmation.layout,["full","centered"],"full"),heading:txt(confirmation.heading,120),message:txt(confirmation.message,1000),parts:Object.fromEntries(parts.map(k=>[k,typeof confirmation.parts?.[k]==="boolean"?confirmation.parts[k]:["icon","summary","tracking","continue"].includes(k)]))},auth:{enabled:auth.enabled!==false,allowGuest:auth.enabled===false||auth.allowGuest!==false,presentation:choice(auth.presentation,["popup","page"],"popup"),googleEnabled:auth.googleEnabled===true},productDraft:cleanDraftProduct(b.productDraft),productStage:choice(b.productStage,["basic","details"],"basic"),editingProductId:Number.isSafeInteger(b.editingProductId)&&b.editingProductId>0?b.editingProductId:null,productRequest:id(b.productRequest)?b.productRequest:""};
}
function cleanDraftProduct(p){if(!p||typeof p!=="object")return null;const v={};for(const k of ["name","category","description","price","stock","weightKg","netQuantity","netUnit","sku","details","disclosures","imageUrl"])v[k]=txt(String(p[k]??""),["details","disclosures"].includes(k)?5000:k==="description"?2000:k==="imageUrl"?1398104:160);v.imageUrl=image(v.imageUrl);v.gallery=Array.isArray(p.gallery)?p.gallery.slice(0,12).map(image).filter(Boolean):[];return v;}
function productPayload(raw){const p=cleanDraftProduct(raw);if(!p||!p.name||!p.category||!p.price||!p.stock||!p.weightKg||!Number.isFinite(Number(p.price))||Number(p.price)<=0||!Number.isSafeInteger(Number(p.stock))||Number(p.stock)<0||!Number.isFinite(Number(p.weightKg))||Number(p.weightKg)<=0)fail("Complete product name, category, price, stock and shipping weight.");return {...p,price:Number(p.price),stock:Number(p.stock),weightKg:Number(p.weightKg),netQuantity:p.netQuantity?Number(p.netQuantity):null,netUnit:p.netQuantity?p.netUnit:"",details:p.details||p.description,shippingCharge:0,promoKind:"None",promoValue:0,promoLabel:"",published:false,productType:"physical",variants:[],version:0};}
function initial(shop){let raw={};try{raw=JSON.parse(shop.brand.homepage?.layout||"{}");}catch{}return {revision:0,status:"draft",draft:normalizeLaunchDraft({identity:{name:shop.brand.name,title:shop.brand.browserTitle,logo:shop.brand.logo,intro:shop.brand.homepage?.storyText},template:shop.lastTemplate||"",flow:raw.journey?.guest,confirmation:raw.journey?.confirmation,auth:shop.brand.homepage?.customerAuth}),products:[],receipts:[]};}
function view(shop,s){return {revision:s.revision,status:s.status,draft:s.draft,products:s.products.flatMap(r=>{const p=shop.products.find(p=>p.id===r.id);return p?[{id:p.id,name:p.name,category:p.category,price:p.price,stock:p.stock,imageUrl:p.imageUrl,version:p.version,published:p.published,changed:p.version!==r.version}]:[];}),existingCount:shop.products.filter(p=>p.published!==false).length,launchedAt:s.launchedAt||""};}
export function launchAction(state,shop,method,b,route,env){
 const s=shop.launchStudio||initial(shop),query=new URLSearchParams(),call=(section,verb,body={},arg)=>route(state,["admin",section,...(arg===undefined?[]:[String(arg)])],query,verb,body,shop);
 if(method==="GET")return view(shop,s);
 if(b.action==="product"&&id(b.requestId)&&s.receipts.some(x=>x.requestId===b.requestId)){return view(shop,s);}
 if(!Number.isSafeInteger(b.revision)||b.revision!==s.revision)fail("Launch draft changed in another tab. Reload Launch Studio.",409);
 if(b.action==="restart"){if(s.status!=="launched")fail("Finish the current draft first.",409);shop.launchStudio={...initial(shop),revision:s.revision+1};return view(shop,shop.launchStudio);}
 if(s.status==="launched")fail("This journey is finished. Start a refinement journey first.",409);
 if(b.action==="save"){s.draft=normalizeLaunchDraft(b.draft);}
 else if(b.action==="product"){
  if(s.draft.editingProductId||b.draft?.editingProductId)fail("Finish editing the selected product instead of adding a duplicate.");if(!id(b.requestId)||s.products.length>=200)fail("Invalid product request or launch catalog limit (200).");
  const p=call("products","POST",productPayload(b.product));s.products.push({id:p.id,version:p.version});s.receipts.push({requestId:b.requestId,id:p.id});s.draft=normalizeLaunchDraft({...b.draft,productDraft:null,productStage:"basic",editingProductId:null,productRequest:""});
 }else if(b.action==="editProduct"){
  const r=s.products.find(x=>x.id===b.productId),p=shop.products.find(x=>x.id===b.productId);if(!r||!p||p.version!==r.version||p.published!==false)fail("Product changed outside Launch Studio. Manage it in Products.",409);
  const updated=call("products","PUT",{...p,...productPayload(b.product),version:p.version},p.id);r.version=updated.version;s.draft=normalizeLaunchDraft({...b.draft,productDraft:null,productStage:"basic",editingProductId:null,productRequest:""});
 }else if(b.action==="removeProduct"){
  const r=s.products.find(x=>x.id===b.productId),p=shop.products.find(x=>x.id===b.productId);if(!r||!p||p.version!==r.version||p.published!==false)fail("Product changed outside Launch Studio. Manage it in Products.",409);
  query.set("version",String(p.version));call("products","DELETE",{},p.id);s.products=s.products.filter(x=>x.id!==p.id);
 }else if(b.action==="launch"){
  if(b.confirm!==true||b.storeVersion!==shop.version)fail("Confirm the latest store settings before publishing.",409);
  const d=normalizeLaunchDraft(b.draft);if(d.productDraft?.name||d.editingProductId)fail("Save or clear your unfinished product first.");if(!d.identity.name||!d.identity.title||!d.identity.industry)fail("Complete business identity.");
  if(!d.template)fail("Choose a business template or keep the current design.");if(d.auth.enabled&&!d.auth.allowGuest&&(!env?.FIREBASE_API_KEY||!env?.FIREBASE_PROJECT_ID))fail("Customer authentication is unavailable. Allow guest checkout before launch.",409);
  if(!s.products.length&&!shop.products.some(p=>p.published!==false))fail("Add at least one product.");
  if(!shop.config.payments.some(p=>p.enabled&&(p.kind==="cod"||p.kind==="online"&&p.details?.trim()||p.kind==="card"&&p.url)))fail("Enable a usable payment method in Payment settings (sandbox-only gateways do not qualify for launch).");
  if(!shop.config.shipping||!shop.config.defaultShipper||!shop.config.couriers.some(c=>c.enabled&&c.name===shop.config.defaultShipper))fail("Enable and save a default courier or manual delivery service.");
  for(const r of s.products){const p=shop.products.find(p=>p.id===r.id);if(!p||p.version!==r.version||p.published!==false)fail("A draft product changed outside Launch Studio. Review Products before launch.",409);}
  const existingAuth=shop.brand.homepage?.customerAuth;const existingStory=shop.brand.homepage?.storyText;
  if(d.template!=="current"&&d.template!==shop.lastTemplate)call("templates","PUT",{id:d.template,action:"Apply",version:shop.version});
  let layout={};try{layout=JSON.parse(shop.brand.homepage?.layout||"{}");}catch{}
  const prev=layout.journey||{};layout.journey={...prev,guest:{...prev.guest,...d.flow,signIn:d.auth.enabled},signed:{...prev.signed,...d.flow,signIn:d.auth.enabled},confirmation:{...prev.confirmation,...d.confirmation}};
  call("brand","PUT",{...shop.brand,name:d.identity.name,browserTitle:d.identity.title,logo:d.identity.logo,homepage:{...shop.brand.homepage,...(d.identity.intro?{storyText:d.identity.intro}:existingStory?{storyText:existingStory}:{}),layout:JSON.stringify(layout),customerAuth:{...shop.brand.homepage?.customerAuth,...existingAuth,...d.auth}},version:shop.version});
  for(const r of s.products){const p=shop.products.find(p=>p.id===r.id);const result=call("products","PUT",{...p,published:true,version:p.version},p.id);r.version=result.version;}
  s.draft=d;s.status="launched";s.launchedAt=new Date().toISOString();
 }else fail("Unknown launch action.");
 s.revision++;shop.launchStudio=s;return view(shop,s);
}
