// Whitelisted, declarative design data. No merchant-supplied CSS or HTML.
import {isTemplatePattern} from "../../checkout-service/templateArtwork.mjs";
export const studioTargets={
 website:["Entire website",".bzUniversalStore"],
 home:["Home page",".bzUniversalStore[data-page=home]"],
 product:["Product details page",".bzUniversalStore[data-page=product]"],
 receipt:["Order confirmation",".bzUniversalStore[data-page=receipt]"],
 header:["Header","[data-section=header]"],
 hero:["Hero banner","[data-section=hero]"],
 collections:["Category showcase","[data-section=collections]"],
 featured:["Featured products","[data-section=featured]"],
 catalog:["Product listing","[data-section=catalog]"],
 story:["Store story","[data-section=story]"],
 newsletter:["Newsletter",".welcomeOffer"],
 footer:["Footer","[data-section=footer]"],
 filters:["Catalog filters",".bzCatalogFilters"],
 card:["Product card",".bzIndependentCard"],
 gallery:["Product photo gallery",".detailGrid > section:first-child"],
 details:["Product information",".detailGrid > section.panel"],
 suggestions:["Suggested products",".suggestions"],
 bag:["Shopping bag",".drawer[data-mode=bag]"],
 checkout:["Checkout",".drawer[data-mode=checkout]"],
  ...Object.fromEntries(["customer","shipping","discounts","payment","review"].map(k=>["journey-"+k,["Checkout "+k,"[data-journey="+k+"]"]])),
  "customer-portal":["Customer account","[data-section=customer-portal]"],
  "customer-order":["Customer order detail","[data-section=customer-order]"],
  "receipt-content":["Confirmation content",".bzJourneyReceipt"],
  "receipt-number":["Order number",".bzJourneyReceipt .orderNumber"],
  "receipt-message":["Confirmation message",".bzJourneyReceipt > p:not(.orderNumber)"],
 "header-logo":["Header logo","[data-section=header] .logo"],
 "header-name":["Header store name","[data-section=header] .brand > span"],
 "header-menu":["Header navigation","[data-section=header] .nav"],
 "header-search":["Header search","[data-section=header] .bzCatalogSearch"],
 "header-language":["Language selector","[data-section=header] .storeLang"],
 "header-bag":["Bag button","[data-section=header] .storeBagButton"],
 "hero-kicker":["Hero kicker",".heroText > .eyebrow"],
 "hero-heading":["Hero title",".heroText > h1"],
 "hero-description":["Hero description",".heroText > p"],
 "hero-button":["Hero action",".heroText > .cta"],
 "hero-search":["Hero search",".heroText > .bzCatalogSearch"],
 "catalog-heading":["Catalog heading","#catalog > .head"],
 "catalog-search":["Catalog search","#catalog > .head .bzCatalogSearch"],
 "catalog-results":["Catalog results",".bzCatalogResults"],
 "card-photo":["Product card image",".bzIndependentCard > .photo"],
 ...Object.fromEntries(["meta","name","unit","description","promo","variant","buy","share"].map(k=>["card-"+k,["Card "+k,".bzIndependentCard .bzCardElement[data-element="+k+"]"]])),
 "card-price":["Card price",".bzIndependentCard .cardBuy > strong"],
 "card-button":["Card purchase button",".bzIndependentCard .bzCardAction"],
 "footer-name":["Footer store name",".foot .footName"],
 "footer-message":["Footer message",".foot > p"],
 "footer-links":["Footer links",".foot nav[aria-label=Categories]"],
 "footer-social":["Footer social links",".foot nav[aria-label='Social media']"],
 "product-title":["Product title",".detailGrid .panel > h1"],
 "product-price":["Product price",".detailGrid .panel > h2"],
 "product-button":["Product add to bag",".detailGrid .panel > button.cta"],
 "product-variant":["Product variant",".detailGrid .panel > label"],
 "checkout-form":["Checkout fields",".drawer[data-mode=checkout] .bzJourneyForm"],
 "checkout-summary":["Order summary",".drawer[data-mode=checkout] .bzCheckoutSummary"],
 "checkout-breadcrumb":["Checkout breadcrumb",".bzCheckoutBreadcrumb"],
 "bag-summary":["Bag summary",".drawer[data-mode=bag] .bzCheckoutSummary"],
 "bag-items":["Bag items",".drawer[data-mode=bag] .bzCheckoutMain"],
 "journey-payment-methods":["Payment selection",".bzCheckoutMethods"],
 "checkout-submit":["Place order button",".drawer[data-mode=checkout] form > button.cta"]
};
const containers=new Set(["website","home","product","receipt","header","hero","collections","featured","catalog","story","newsletter","footer","filters","card","gallery","details","suggestions","bag","checkout"]);
export const studioFields=[
 ["canvasLayout","Custom content layout","choice",["flow","grid","free"]],["canvasHeight","Free canvas height (px)","number",120,1600],["canvasX","Horizontal position (%)","number",0,100],["canvasY","Vertical position (%)","number",0,100],["canvasW","Element width (%)","number",5,100],["canvasH","Element height (%)","number",5,100],["canvasLayer","Element layer","number",0,30],["gridColumn","Grid start column (1–12)","number",1,12],["gridSpan","Grid width (columns)","number",1,12],["gridRow","Grid start row","number",1,60],["gridRows","Grid height (rows)","number",1,12],
 ["minHeight","Minimum height (px)","number",0,900],["paddingX","Horizontal padding (px)","number",0,100],["paddingY","Vertical padding (px)","number",0,100],["lineHeight","Line height (%)","number",100,250],["letterSpacing","Letter spacing (px)","number",0,8],
 ["flexDirection","Content direction","choice",["row","column"]],["justify","Content distribution","choice",["start","center","end","space-between"]],["itemsAlign","Cross-axis alignment","choice",["start","center","end","stretch"]],["wrap","Wrap content","choice",["wrap","nowrap"]],
 ["colorToken","Background color token","choice",["primary","surface","accent"]],["textToken","Text color token","choice",["primary","text","accent"]],["radiusToken","Use global radius","choice",["on"]],["spacingToken","Use global padding","choice",["on"]],
 ["background","Background type","choice",["theme","solid","gradient","image"]],
 ["color","Background color","color"],["color2","Gradient second color","color"],
 ["image","Background image HTTPS URL","url"],
 ["fit","Background image fit","choice",["cover","contain","auto"]],
 ["position","Background position","choice",["center","top","bottom","left","right"]],
 ["repeat","Background repeat","choice",["no-repeat","repeat"]],
 ["overlay","Dark overlay %","number",0,90],
 ["banner","Separate banner image HTTPS URL","url"],["bannerFit","Banner fit","choice",["contain","cover"]],
 ["bannerHeight","Banner height (px; empty = natural)","number",80,700],
 ["bannerPosition","Banner placement","choice",["above","below"]],
 ["width","Width %","number",20,100],["maxWidth","Maximum width (px)","number",240,1920],
 ["padding","Inner spacing (px)","number",0,100],["margin","Vertical spacing (px)","number",0,100],
 ["gap","Content gap (px)","number",0,60],["radius","Corner radius (px)","number",0,60],
 ["borderWidth","Border width (px)","number",0,8],["borderColor","Border color","color"],
 ["shadow","Shadow","choice",["none","soft","strong"]],
 ["textColor","Text color","color"],["font","Font family","choice",["system","serif","sans-serif","monospace"]],
 ["fontSize","Font size (px)","number",10,72],["weight","Font weight","choice",["400","500","600","700","800"]],
 ["align","Text alignment","choice",["left","center","right"]],
 ["placement","Horizontal placement","choice",["left","center","right"]],
 ["order","Content order","number",0,30],
 ["visibility","Visibility","choice",["show","hide"]]
];
const bannerTargets=new Set(["header","hero","collections","featured","catalog","story","newsletter","footer","product","receipt","bag","checkout"]);
const canOrder=k=>/^(hero-|footer-)/.test(k)||/^card-(meta|name|unit|description|promo|variant|buy|share)$/.test(k)||["header-logo","header-name","header-menu","header-search","header-language","header-bag","card-price","card-button"].includes(k);
const canHide=k=>!["website","home","product","receipt","header","catalog","card","card-photo","card-name","card-buy","card-price","card-button","card-variant","header-bag","details","product-title","product-price","product-button","product-variant","bag","checkout","checkout-form","checkout-submit"].includes(k);
export function targetFields(k){
 const container=containers.has(k)||k.startsWith("journey-")||["customer-portal","customer-order","receipt-content"].includes(k)||/^(block-|page-)/.test(k);
 return studioFields.filter(([key])=>{
  
  if(["canvasLayout","canvasHeight"].includes(key))return k.startsWith("block-");
  if(["canvasX","canvasY","canvasW","canvasH","canvasLayer"].includes(key))return k.startsWith("element-");
  if(["gridColumn","gridSpan","gridRow","gridRows"].includes(key))return k.startsWith("element-");
  if(key==="background")return true;
  if(key.startsWith("banner"))return bannerTargets.has(k)||k.startsWith("journey-")||/^(block-|page-)/.test(k);
  if(key==="order")return canOrder(k)||k.startsWith("element-");
  if(key==="visibility")return canHide(k)&&!k.startsWith("journey-")&&!["customer-portal","customer-order","receipt-content","receipt-number"].includes(k)&&!k.startsWith("page-");
  if(["flexDirection","justify","itemsAlign","wrap"].includes(key))return k.startsWith("block-")||["header-menu","footer-links","footer-social","card-buy"].includes(k);
  if(key==="gap")return container;
  return true;
 });
}

export function cleanPages(raw){
 const out={};
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return out;
 for(const [id,v] of Object.entries(raw).slice(0,25)){
  if(!/^page-[a-z0-9-]{1,64}$/.test(id)||!v||typeof v!=="object")continue;
  out[id]={title:typeof v.title==="string"?v.title.slice(0,100):"New page",published:v.published===true,nav:v.nav!==false,seo:{title:typeof v.seo?.title==="string"?v.seo.title.slice(0,120):"",description:typeof v.seo?.description==="string"?v.seo.description.slice(0,320):"",noindex:v.seo?.noindex===true}};
 }
 return out;
}
export function cleanSectionContent(raw){
 if(!Array.isArray(raw))return [];
 const ids=new Set();
 return raw.slice(0,30).flatMap(v=>{
  if(!v||!/^element-[a-z0-9-]{1,80}$/.test(v.id)||ids.has(v.id)||!["text","image","video","button","products"].includes(v.kind))return [];
  ids.add(v.id);
  const out={id:v.id,kind:v.kind};
  if(v.kind==="text")out.text=typeof v.text==="string"?v.text.slice(0,4000):"";
  if(v.kind==="image"||v.kind==="video"){out.url=cleanStudioUrl(v.url);out.alt=typeof v.alt==="string"?v.alt.slice(0,150):"";}
  if(v.kind==="button"){out.label=typeof v.label==="string"?v.label.slice(0,80):"";out.url=cleanStudioUrl(v.url);}
  if(v.kind==="products")out.ids=(typeof v.ids==="string"?v.ids:"").split(",").map(x=>x.trim()).filter(x=>/^\d{1,12}$/.test(x)).slice(0,30).join(",");
  return [out];
 });
}
export function cleanPageSection(v,pages){return typeof v==="string"&&Object.hasOwn(pages,v)?v:"home";}

export function validStudioTarget(k,blocks={},pages={}){return Object.hasOwn(studioTargets,k)||(/^block-[a-z0-9-]{1,80}$/.test(k)&&Object.hasOwn(blocks,k))||(/^page-[a-z0-9-]{1,64}$/.test(k)&&Object.hasOwn(pages,k))||(/^element-[a-z0-9-]{1,80}$/.test(k)&&Object.values(blocks).some(b=>Array.isArray(b?.content)&&b.content.some(v=>v?.id===k)));}
export function cleanStudioUrl(v){
 if(isTemplatePattern(v))return v;
 if(typeof v!=="string"||v.length>2048||/[\s"'\\{}<>]/.test(v))return "";
 try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password?u.href:"";}catch{return "";}
}
export function cleanStudio(raw,blocks={},pages={}){
 const out={};
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return out;
 for(const [k,entry] of Object.entries(raw)){
  if(!validStudioTarget(k,blocks,pages)||!entry||typeof entry!=="object")continue;
  const result={};
  for(const device of ["base","tablet","mobile"]){
   const row=entry[device];if(!row||typeof row!=="object")continue;
   const next={};
   for(const [key,,type,low,high] of targetFields(k)){
    const v=row[key];if(v===""||v===undefined||v===null)continue;
    if(type==="choice"&&low.includes(String(v))&&v!=="video")next[key]=String(v);
    if(type==="color"&&typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v))next[key]=v;
    if(type==="url"){const u=cleanStudioUrl(v);if(u)next[key]=u;}
    if(type==="number"&&/^\d+$/.test(String(v))&&Number(v)>=low&&Number(v)<=high)next[key]=Number(v);
   }
   // Banners are normal-flow images; only base banner content is editable.
   if(device!=="base")for(const k of ["banner","bannerPosition"])delete next[k];
   if(Object.keys(next).length)result[device]=next;
  }
  if(Object.keys(result).length)out[k]=result;
 }
 return out;
}
function declarations(s,k,tokens={}){
 const d=[];
 const set=(key,value)=>d.push(key+":"+value+"!important");
 if(s.background==="theme")set("background","revert");
 if(s.background==="solid")set("background",s.color||"#ffffff");
 if(s.background==="gradient")set("background","linear-gradient(135deg,"+(s.color||"#ffffff")+","+(s.color2||"#000000")+")");
 if(s.background==="image"&&s.image){
  const overlay=(s.overlay??0)/100;
  set("background-image","linear-gradient(rgba(0,0,0,"+overlay+"),rgba(0,0,0,"+overlay+")),url("+JSON.stringify(s.image)+")");
  set("background-size",s.fit||"cover");set("background-position",s.position||"center");set("background-repeat",s.repeat||"no-repeat");
 }
 if(s.width!==undefined){set("width",s.width+"%");set("max-width","100%");set("box-sizing","border-box");}
 if(s.maxWidth!==undefined)set("max-width","min(100%,"+s.maxWidth+"px)");
 if(s.padding!==undefined)set("padding",s.padding+"px");
 if(s.margin!==undefined)set("margin-block",s.margin+"px");
 if(s.gap!==undefined)set("gap",s.gap+"px");
 if(s.radius!==undefined)set("border-radius",s.radius+"px");
 if(s.borderWidth!==undefined){set("border-width",s.borderWidth+"px");set("border-style",s.borderWidth?"solid":"none");}
 if(s.borderColor)set("border-color",s.borderColor);
 if(s.shadow)set("box-shadow",s.shadow==="none"?"none":s.shadow==="soft"?"0 4px 18px #0002":"0 10px 35px #0005");
 if(s.textColor)set("color",s.textColor);
 if(s.font)set("font-family",s.font==="system"?"system-ui":s.font);
 if(s.fontSize!==undefined)set("font-size",s.fontSize+"px");
 if(s.weight)set("font-weight",s.weight);
 if(s.align)set("text-align",s.align);
 if(s.placement){set("margin-inline-start",s.placement==="left"?"0":"auto");set("margin-inline-end",s.placement==="right"?"0":"auto");}
 if(s.minHeight!==undefined)set("min-height",s.minHeight+"px");
 if(s.paddingX!==undefined)set("padding-inline",s.paddingX+"px");
 if(s.paddingY!==undefined)set("padding-block",s.paddingY+"px");
 if(s.lineHeight!==undefined)set("line-height",s.lineHeight+"%");
 if(s.letterSpacing!==undefined)set("letter-spacing",s.letterSpacing+"px");
 if(s.flexDirection){set("display","flex");set("flex-direction",s.flexDirection);}
 if(s.justify)set("justify-content",s.justify==="start"?"flex-start":s.justify==="end"?"flex-end":s.justify);
 if(s.itemsAlign)set("align-items",s.itemsAlign==="start"?"flex-start":s.itemsAlign==="end"?"flex-end":s.itemsAlign);
 if(s.wrap)set("flex-wrap",s.wrap);
 if(s.colorToken&&tokens[s.colorToken])set("background-color",tokens[s.colorToken]);
 if(s.textToken&&tokens[s.textToken])set("color",tokens[s.textToken]);
 if(s.radiusToken==="on"&&tokens.radius!==undefined)set("border-radius",tokens.radius+"px");
 if(s.spacingToken==="on"&&tokens.spacing!==undefined)set("padding",tokens.spacing+"px");
 if(s.order!==undefined)set("order",s.order);
 if(s.visibility==="hide")set("display","none");
 if(s.visibility==="show")set("display",["hero","catalog"].includes(k)?"grid":["header","card","header-menu","card-variant","card-buy","card-share","footer-links","footer-social"].includes(k)?"flex":"revert");
 return d.join(";");
}
function selector(k){
 if(k==="website"||["home","product","receipt"].includes(k))return studioTargets[k][1];
 if(k.startsWith("page-"))return ".bzUniversalStore[data-page="+k+"]";
 if(k.startsWith("element-"))return ".bzUniversalStore [data-studio-element="+k+"]";
 return ".bzUniversalStore "+(studioTargets[k]?.[1]||("[data-section="+k+"]"));
}
export function studioCss(raw,blocks={},pages={},rawTokens={}){
 const clean=cleanStudio(raw,blocks,pages),tokens=cleanDesignTokens(rawTokens);
 const groups={base:[],tablet:[],mobile:[]};
 for(const [k,entry] of Object.entries(clean)){
  const base=entry.base||{}, tablet={...base,...entry.tablet}, mobile={...tablet,...entry.mobile};
  for(const [device,s] of [["base",base],["tablet",tablet],["mobile",mobile]]){
   if(device!=="base"&&!entry[device])continue;
   const sel=selector(k),d=declarations(s,k,tokens);
   if(d)groups[device].push(sel+"{"+d+"}");
   if(s.order!==undefined&&k.startsWith("hero-"))groups[device].push(".bzUniversalStore .heroText{display:flex!important;flex-direction:column!important}");
   if(s.order!==undefined&&k.startsWith("footer-"))groups[device].push(".bzUniversalStore .foot{display:flex!important;flex-direction:column!important}");
   if(s.bannerHeight!==undefined||s.bannerFit)groups[device].push(".bzUniversalStore .bzStudioBanner[data-target="+k+"] img{"+(s.bannerHeight!==undefined?"height:"+s.bannerHeight+"px;":"")+(s.bannerFit?"object-fit:"+s.bannerFit+";":"")+"}");
  }
 }
 for(const [id,b] of Object.entries(blocks)){if(!/^block-[a-z0-9-]{1,80}$/.test(id))continue;const parent=".bzUniversalStore [data-section="+id+"] .bzCustomContents";for(const device of ["base","tablet","mobile"]){const resolve=k=>({...clean[k]?.base,...(device!=="base"?clean[k]?.tablet:{}),...(device==="mobile"?clean[k]?.mobile:{})});const mode=resolve(id).canvasLayout;if(mode==="free"){const height=resolve(id).canvasHeight||480;groups[device].push(parent+"{display:block!important;position:relative!important;height:"+height+"px!important;min-height:"+height+"px!important;overflow:hidden!important;isolation:isolate!important}");for(const [index,v] of (b.content||[]).entries()){if(!/^element-[a-z0-9-]{1,80}$/.test(v.id))continue;const s=visualBox({canvasY:Math.min(index*25,75),...resolve(v.id)});groups[device].push(parent+" > [data-studio-element="+v.id+"]{position:absolute!important;left:"+s.canvasX+"%!important;top:"+s.canvasY+"%!important;width:"+s.canvasW+"%!important;height:"+s.canvasH+"%!important;z-index:"+s.canvasLayer+"!important;min-width:0!important;max-width:none!important;max-height:none!important;margin:0!important;overflow:auto!important;transform:none!important}");}continue;}const reset=parent+" > .bzCustomContent{position:relative!important;left:auto!important;top:auto!important;height:auto!important;z-index:auto!important;overflow:visible!important}";if(device!=="base"&&["grid","flow"].includes(mode)){groups[device].push(parent+"{height:auto!important;min-height:0!important;overflow:visible!important}");groups[device].push(reset);}const grid=mode==="grid";if(!grid){if(mode==="flow"){groups[device].push(parent+"{display:block!important}");groups[device].push(parent+" > .bzCustomContent{width:auto!important;max-width:100%!important}");}continue;}groups[device].push(parent+"{display:grid!important;grid-template-columns:repeat(12,minmax(0,1fr))!important;grid-auto-rows:minmax(24px,auto)!important;overflow:visible!important}");for(const v of b.content||[]){if(!/^element-[a-z0-9-]{1,80}$/.test(v.id))continue;const s=resolve(v.id),col=s.gridColumn||1,span=Math.min(s.gridSpan||12,13-col),row=s.gridRow||"auto",rows=s.gridRows||1;groups[device].push(parent+" > [data-studio-element="+v.id+"]{grid-column:"+(s.gridColumn?col:"auto")+" / span "+span+"!important;grid-row:"+row+" / span "+rows+"!important;min-width:0!important;position:relative!important;width:auto!important;transform:none!important}");}}}
 return groups.base.join("\n")+"\n@media(max-width:1024px){"+groups.tablet.join("\n")+"}\n@media(max-width:600px){"+groups.mobile.join("\n")+"}";
}
export function universalTargets(design={}){
 const out=Object.fromEntries(Object.entries(studioTargets).map(([id,[name,selector]])=>[id,{name,selector,category:targetCategory(id)}]));
 for(const [id,p] of Object.entries(design.pages||{}))if(/^page-[a-z0-9-]{1,64}$/.test(id))out[id]={name:"Page: "+p.title,selector:".bzUniversalStore[data-page="+id+"]",category:"Custom pages"};
 for(const [id,b] of Object.entries(design.blocks||{}))if(/^block-[a-z0-9-]{1,80}$/.test(id)){out[id]={name:b.title||"Custom section",selector:"[data-section="+id+"]",category:"Custom sections"};for(const v of b.content||[])if(/^element-[a-z0-9-]{1,80}$/.test(v.id))out[v.id]={name:(b.title||"Section")+" / "+v.kind,selector:"[data-studio-element="+v.id+"]",category:"Custom sections"};}
 return out;
}
export function targetCategory(id){if(/^(bag|checkout|journey-|receipt|customer-)/.test(id))return "Checkout & account";if(/^(product|gallery|details|suggestions)/.test(id))return "Product details";if(/^(card|catalog|filters|featured|collections)/.test(id))return "Catalog & products";if(/^(header|footer|newsletter)/.test(id))return "Header & footer";if(/^(hero|story|home)/.test(id))return "Home page";return "Website";}
export function filterUniversalTargets(targets,search="",category="All"){const q=search.trim().toLowerCase();return Object.entries(targets).filter(([id,t])=>(category==="All"||category===t.category)&&(!q||(id+" "+t.name+" "+t.category).toLowerCase().includes(q)));}
export function copyTargetStyle(design,from,to,device){if(!["base","tablet","mobile"].includes(device)||!validStudioTarget(from,design.blocks,design.pages)||!validStudioTarget(to,design.blocks,design.pages)||from===to)return design;const source=design.studio?.[from]?.[device];if(!source)return design;const valid=cleanStudio({[to]:{[device]:source}},design.blocks,design.pages)[to]?.[device];if(!valid)return design;return {...design,studio:{...design.studio,[to]:{...design.studio?.[to],[device]:{...design.studio?.[to]?.[device],...valid}}}};}

export function cleanDesignTokens(raw){const out={};for(const k of ["primary","surface","accent","text"]){const v=raw?.[k];if(typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v))out[k]=v;}for(const [k,max] of [["radius",60],["spacing",100]]){const v=raw?.[k];if(v!==""&&v!=null&&/^\d+$/.test(String(v))&&Number(v)<=max)out[k]=Number(v);}return out;}
export function cleanStylePresets(raw){if(!Array.isArray(raw))return [];const seen=new Set();return raw.slice(0,20).flatMap(p=>{if(!p||typeof p.id!=="string"||!/^preset-[a-z0-9-]{1,80}$/.test(p.id)||seen.has(p.id)||typeof p.name!=="string"||!p.name.trim())return [];const row={};for(const [k,,type,low,high] of studioFields){const v=p.style?.[k];if(["banner","bannerPosition","image","order","visibility"].includes(k)||v==null||v==="")continue;if(type==="color"&&typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v))row[k]=v;if(type==="choice"&&low.includes(String(v)))row[k]=String(v);if(type==="number"&&/^\d+$/.test(String(v))&&Number(v)>=low&&Number(v)<=high)row[k]=Number(v);}if(!Object.keys(row).length)return [];seen.add(p.id);return [{id:p.id,name:p.name.trim().slice(0,60),style:row}];});}

export function applyStylePreset(design,id,target,device){const p=cleanStylePresets(design.stylePresets).find(x=>x.id===id);if(!p||!["base","tablet","mobile"].includes(device)||!validStudioTarget(target,design.blocks,design.pages))return design;const style=cleanStudio({[target]:{[device]:p.style}},design.blocks,design.pages)[target]?.[device];if(!style)return design;return {...design,studio:{...design.studio,[target]:{...design.studio?.[target],[device]:{...design.studio?.[target]?.[device],...style}}}};}
export function reorderCanvas(design,from,to){if(from===to)return design;const move=list=>{const next=list.filter(x=>x!==from);next.splice(list.indexOf(to),0,from);return next;};const blocks=design.blocks||{},page=id=>blocks[id]?.page||"home";if(design.order.includes(from)&&design.order.includes(to)){if(page(from)!==page(to))return design;return {...design,order:move(design.order)};}const source=Object.entries(blocks).filter(([,b])=>(b.content||[]).some(x=>x.id===from));if(source.length!==1)return design;const [sid,s]=source[0],dest=Object.hasOwn(blocks,to)?[[to,blocks[to]]]:Object.entries(blocks).filter(([,b])=>(b.content||[]).some(x=>x.id===to));if(dest.length!==1)return design;const [tid,target]=dest[0];if(page(sid)!==page(tid))return design;const items=s.content||[],item=items.find(x=>x.id===from),next=(target.content||[]).slice();if(sid===tid){if(to===tid)return design;return {...design,blocks:{...blocks,[sid]:{...s,content:move(items.map(x=>x.id)).map(k=>items.find(x=>x.id===k))}}};}if(next.length>=30||next.some(x=>x.id===from))return design;const at=to===tid?next.length:next.findIndex(x=>x.id===to);next.splice(at,0,item);return {...design,blocks:{...blocks,[sid]:{...s,content:items.filter(x=>x.id!==from)},[tid]:{...target,content:next}}};}
export function copyDeviceOverrides(design,target,from,to){if(from===to||!["base","tablet","mobile"].includes(from)||!["base","tablet","mobile"].includes(to)||!validStudioTarget(target,design.blocks,design.pages))return design;const row=design.studio?.[target]?.[from];if(!row)return design;const clean=cleanStudio({[target]:{[to]:row}},design.blocks,design.pages)[target]?.[to];if(!clean)return design;return {...design,studio:{...design.studio,[target]:{...design.studio[target],[to]:{...design.studio[target]?.[to],...clean}}}};}
function luminance(hex){const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;}
export function designAudit(design){const issues=[],add=(level,message)=>issues.push({level,message});const tokens=cleanDesignTokens(design.tokens);for(const [id,b] of Object.entries(design.blocks||{})){if(b.visible===false||b.page&&b.page!=="home"&&!design.pages?.[b.page]?.published)continue;const name=b.title||id;if(!b.title?.trim())add("warning","Custom section has no heading: "+id);for(const c of b.content||[]){if(["image","video","button"].includes(c.kind)&&!cleanStudioUrl(c.url))add("error",name+": invalid "+c.kind+" URL.");if(["image","video"].includes(c.kind)&&!c.alt?.trim())add("warning",name+": "+c.kind+" has no alternative text or description.");if(c.kind==="button"&&!c.label?.trim())add("warning",name+": button has no explicit label.");}}
for(const [id,entry] of Object.entries(cleanStudio(design.studio,design.blocks,design.pages))){const base=entry.base||{},tablet={...base,...entry.tablet};for(const [device,row] of [["base",base],["tablet",tablet],["mobile",{...tablet,...entry.mobile}]]){if(device!=="base"&&!entry[device])continue;if(row.visibility==="hide")continue;const fg=tokens[row.textToken]||row.textColor,bg=tokens[row.colorToken]||(row.background==="solid"?row.color:null);if(fg&&bg&&row.background!=="gradient"&&row.background!=="image"){const a=luminance(fg),b=luminance(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(ratio<4.5)add("warning",id+" ("+device+"): explicit color contrast "+ratio.toFixed(2)+":1 is below 4.5:1.");}if(row.fontSize!==undefined&&row.fontSize<12)add("warning",id+" ("+device+"): text smaller than 12px.");}}
if(JSON.stringify(design).length>48000)add("error","Layout exceeds 48,000 characters.");return issues;}

export function visualBox(raw={}){const n=(v,def,min,max)=>Number.isFinite(Number(v))&&v!==""&&v!=null?Math.max(min,Math.min(max,Math.round(Number(v)))):def;const w=n(raw.canvasW,50,5,100),h=n(raw.canvasH,25,5,100);return {canvasX:n(raw.canvasX,0,0,100-w),canvasY:n(raw.canvasY,0,0,100-h),canvasW:w,canvasH:h,canvasLayer:n(raw.canvasLayer,0,0,30)};}
export function updateVisualBox(design,id,device,values){if(!["base","tablet","mobile"].includes(device)||!/^element-[a-z0-9-]{1,80}$/.test(id)||!values||typeof values!=="object")return design;const owners=Object.entries(design.blocks||{}).filter(([,b])=>(b.content||[]).some(v=>v.id===id));if(owners.length!==1)return design;const [owner]=owners[0],resolve=k=>({...design.studio?.[k]?.base,...(device!=="base"?design.studio?.[k]?.tablet:{}),...(device==="mobile"?design.studio?.[k]?.mobile:{})});if(resolve(owner).canvasLayout!=="free")return design;const prior=resolve(id),next=visualBox({...prior,...Object.fromEntries(Object.entries(values).filter(([k,v])=>["canvasX","canvasY","canvasW","canvasH","canvasLayer"].includes(k)&&Number.isFinite(v)))});return {...design,studio:{...design.studio,[id]:{...design.studio?.[id],[device]:{...design.studio?.[id]?.[device],...next}}}};}
