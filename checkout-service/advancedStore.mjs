// Store-scoped, bounded settings shared by the storefront and API.
const str=(v,n=160)=>typeof v==="string"?v.trim().slice(0,n):"";
const pick=(v,options,def)=>options.includes(v)?v:def;
const col=(v,def)=>/^#[0-9a-f]{6}$/i.test(v||"")?v:def;
export function safeStoreUrl(v){try{const u=new URL(str(v,2048));return u.protocol==="https:"&&!u.username&&!u.password?u.href:"";}catch{return "";}}
const rows=(v,n)=>Array.isArray(v)?v.slice(0,n):[];
export function cleanAdvancedStore(raw={}){
 const a=raw?.announcement||{},h=raw?.header||{},c=raw?.categories||{},f=raw?.footer||{},w=raw?.wishlist||{},b=raw?.banners||{};
 return {
 announcement:{enabled:a.enabled===true,motion:pick(a.motion,["static","scroll"],"static"),background:col(a.background,"#24462d"),color:col(a.color,"#ffffff"),messages:rows(a.messages,8).map(x=>({text:str(x?.text,240),url:safeStoreUrl(x?.url)})).filter(x=>x.text)},
 dropdownBorder:pick(raw?.dropdownBorder,["theme","none"],"theme"),
 header:{layout:pick(h.layout,["inline","two-row"],"inline"),search:pick(h.search,["existing","popup","hidden"],"existing"),mega:h.mega===true,sticky:h.sticky===true},
 categories:{enabled:c.enabled===true,columns:pick(String(c.columns),["2","3","4","5","6"],"3"),mobile:pick(String(c.mobile),["1","2","3"],"2"),ratio:pick(c.ratio,["1/1","4/3","3/4"],"1/1"),items:rows(c.items,40).map(x=>({category:str(x?.category,120),title:str(x?.title),description:str(x?.description,300),image:safeStoreUrl(x?.image),button:str(x?.button,60)})).filter(x=>x.category)},
 collections:rows(raw?.collections,8).map(x=>({title:str(x?.title),description:str(x?.description,300),category:str(x?.category,120),ids:rows(x?.ids,30).map(Number).filter(Number.isSafeInteger),columns:pick(String(x?.columns),["2","3","4","5","6"],"4"),tablet:pick(String(x?.tablet),["1","2","3","4"],"3"),mobile:pick(String(x?.mobile),["1","2","3"],"2"),enabled:x?.enabled!==false})).filter(x=>x.title),
 footer:{enabled:f.enabled===true,background:col(f.background,"#24462d"),color:col(f.color,"#ffffff"),columns:pick(String(f.columns),["2","3","4"],"4"),heading:str(f.heading),description:str(f.description,500),email:str(f.email,254),phone:str(f.phone,80),address:str(f.address,400),links:rows(f.links,24).map(x=>x?.kind==="policy"?{kind:"policy",id:str(x.id,80),label:str(x.label,80),title:str(x.title,160),body:str(x.body,16000),image:safeStoreUrl(x.image),published:x.published===true,seo:{title:str(x.seo?.title,120),description:str(x.seo?.description,320),noindex:x.seo?.noindex===true}}:{label:str(x?.label,80),url:safeStoreUrl(x?.url)}).filter(x=>x.kind==="policy"?x.id&&(x.label||x.title):x.label&&x.url),track:f.track===true,newsletter:f.newsletter===true,newsletterTitle:str(f.newsletterTitle)||"Newsletter",copyright:str(f.copyright,200)},
 wishlist:{enabled:w.enabled===true,page:w.page===true},
 typography:{body:pick(raw.typography?.body,["theme","system","serif","sans-serif","monospace"],"theme"),heading:pick(raw.typography?.heading,["theme","system","serif","sans-serif","monospace"],"theme"),size:Math.max(12,Math.min(24,Number(raw.typography?.size)||16)),weight:pick(String(raw.typography?.weight),["400","500","600","700","800"],"600")},
 consent:{enabled:raw.consent?.enabled===true,title:str(raw.consent?.title)||"Cookie preferences",message:str(raw.consent?.message,600)||"We use essential storage to keep your bag and account working. Choose whether to allow optional analytics.",background:col(raw.consent?.background,"#ffffff"),color:col(raw.consent?.color,"#222222"),buttonBackground:col(raw.consent?.buttonBackground,"#24462d"),buttonColor:col(raw.consent?.buttonColor,"#ffffff"),allowLabel:str(raw.consent?.allowLabel,48)||"Allow analytics",denyLabel:str(raw.consent?.denyLabel,48)||"Essential only"},
 notFound:{title:str(raw.notFound?.title)||"Page not found",message:str(raw.notFound?.message,600)||"The requested page is unavailable.",image:safeStoreUrl(raw.notFound?.image),button:str(raw.notFound?.button,60)||"Back to store"},
 banners:{mobile:rows(b.mobile,8).map(safeStoreUrl).filter(Boolean)}
 };
}