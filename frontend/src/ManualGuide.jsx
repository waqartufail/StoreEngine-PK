import {visiblePoll} from "../local/polling.mjs";
import {manualSectionScope} from "./manualSectionScope.mjs";
import {manualLanguages,normalizeManualLanguage,manualLanguageTag,manualDirection,buildGuideLocalePlan,acceptGuideTranslations,resolveGuideLocale,checklistLabels} from "./manualChecklistLocale.mjs";
import ManualLearningProgress from "./ManualLearningProgress";
import {paymentCertificationGuides} from "./paymentCertificationGuides.mjs";
import {baseManualGuides as guides} from "./baseManualGuides.mjs";
import {manualCertificationCandidates,resolveManualGuideMapping} from "./manualCertificationCoverage.mjs";
import {marketplaceManual} from "./marketplaceManualFull.mjs";
import {PortalBrand} from "./PortalBrand";
import {fullProductManual} from "./productManualFull.mjs";
import {detailLabels} from "./manualGuideDetails.mjs";
import {additionalWords,translatePublicSteps} from "./manualGuideLocales.mjs";
import {extraGuides,paymentGuides} from "./manualGuideContent.mjs";
import React,{useEffect,useRef,useState} from "react";
import {api,useTheme} from "./ui";
import "./manualGuide.css";
const languages=manualLanguages;
const words={en:{language:"Language",open:"Open",guide:"Manual Guide",setup:"Setup checklist",verified:"Actual connectivity: not verified by this checklist",save:"Saving…",intro:"Follow these steps in order. Tick a step only after completing it.",unavailable:"Detailed instructions for this screen are not yet available.",error:"Progress could not be saved. Retry."},ur:{language:"زبان",open:"کھولیں",guide:"رہنمائی",setup:"سیٹ اپ کی فہرست",verified:"اصل کنکشن کی تصدیق اس فہرست سے نہیں ہوتی",save:"محفوظ ہو رہا ہے",intro:"ترتیب سے مراحل مکمل کریں اور مکمل ہونے پر نشان لگائیں۔",unavailable:"اس اسکرین کی تفصیلی رہنمائی ابھی دستیاب نہیں۔",error:"پیش رفت محفوظ نہیں ہوئی۔ دوبارہ کوشش کریں۔"},roman:{language:"Language",open:"Open",guide:"Manual Guide",setup:"Setup checklist",verified:"Is checklist se actual connectivity verify nahi hoti",save:"Save ho raha hai",intro:"Steps tarteeb se complete karein aur phir checkbox select karein.",unavailable:"Is screen ki detailed guide abhi available nahi.",error:"Progress save nahi hui. Dobara try karein."}};
Object.assign(words,additionalWords);
const brandTaglines={en:"BUILD · CUSTOMIZE · LAUNCH",roman:"BANAYEIN · SAJAYEIN · LAUNCH KAREIN",ur:"بنائیں · اپنی مرضی سے سجائیں · شروع کریں",ar:"أنشئ · خصّص · أطلق",hi:"बनाएँ · अनुकूलित करें · शुरू करें",fr:"CRÉER · PERSONNALISER · LANCER",es:"CREAR · PERSONALIZAR · LANZAR",zh:"构建 · 定制 · 发布"};
const prerequisiteLabels={en:"Pre-requisites",roman:"Pre-requisites",ur:"پیشگی ضروریات",ar:"المتطلبات المسبقة",hi:"पूर्व आवश्यकताएँ",fr:"Prérequis",es:"Requisitos previos",zh:"先决条件"};
const channelNames={amazon:"Amazon",meta:"Facebook & Instagram",tiktok:"TikTok Shop",ebay:"eBay",daraz:"Daraz",google:"Google Merchant Center"};
function GuideReference({screen,provider="",title,step=0,children}){
 const u=new URL(location.href);u.searchParams.set("manual",screen);u.searchParams.set("title",title);if(provider)u.searchParams.set("provider",provider);else u.searchParams.delete("provider");u.hash="guide-step-"+step;
 return <a href={u.href}>{children||title+" — Step "+(step+1)}</a>;
}
function MarketplacePrerequisites({provider,index,lang}){
 const roman=lang==="roman",shared=!provider||provider==="shared";
 const oauth=shared&&index===1;
 const refs=oauth?["amazon","meta","tiktok","ebay","daraz"]:shared&&index===4?Object.keys(channelNames):[];
 if(!oauth&&!refs.length&&!(shared&&[0,2,3].includes(index))&&!(provider&&index>0))return null;
 return <aside className="bzManualPrerequisites"><strong>{prerequisiteLabels[lang]}</strong>
 {oauth?<><p>{roman?"Pehle apne respective channel ki guide mein seller account aur application registration / authorization ki tayari complete karein. Manual API connection optional hai; OAuth khud connection establish karta hai. Executive ka approved OAuth app aur region availability required hain.":"First complete seller account and applicable application preparation in your channel guide. Manual API credential connection is an alternative, not a mandatory prerequisite for OAuth itself. The Executive-approved OAuth application and regional availability are required."}</p><ul>{refs.map(id=><li key={id}><GuideReference screen="commerceChannels" provider={id} title={channelNames[id]} step={0}/></li>)}</ul></>:shared&&index===0?<p>{roman?"Feed export se pehle published catalog ready hona chahiye.":"A published catalog is required before feed export."}</p>:shared&&index===2?<p>{roman?"Supplier replenishment se pehle relevant stock aur warehouse allocation ready karein.":"Relevant stock and warehouse allocations must be ready before supplier replenishment."}</p>:shared&&index===3?<p><GuideReference screen="commerceChannels" title="Marketplace & Product Feeds" step={2}/></p>:refs.length?<ul>{refs.map(id=><li key={id}><GuideReference screen="commerceChannels" provider={id} title={channelNames[id]} step={0}/></li>)}</ul>:<p>{roman?"Is channel ke previous setup steps pehle complete karein.":"Complete the preceding setup steps for this channel first."} <GuideReference screen="commerceChannels" provider={provider} title={channelNames[provider]||provider} step={index-1}/></p>}
 </aside>;
}
function readLanguage(){try{return normalizeManualLanguage(localStorage.getItem("bz.manual.language"))}catch{return "en"}}
export function ManualGuideMenu({screen,title,role="admin",provider=""}){
 const [open,setOpen]=useState(false),[sub,setSub]=useState(false),[lang,setLang]=useState(readLanguage),[left,setLeft]=useState(true);const root=useRef(null);
 useEffect(()=>{const close=e=>{if(!root.current?.contains(e.target)){setOpen(false);setSub(false)}};document.addEventListener("pointerdown",close);return()=>document.removeEventListener("pointerdown",close)},[]);
 useEffect(()=>{setOpen(false);setSub(false)},[screen,provider]);
 const choose=l=>{setLang(l);setSub(false);try{localStorage.setItem("bz.manual.language",l)}catch{}};
 const href=()=>{const u=new URL(location.href);u.hash="";u.search="";u.searchParams.set("manual",screen);u.searchParams.set("title",title||screen);u.searchParams.set("lang",normalizeManualLanguage(lang));u.searchParams.set("role",role);u.searchParams.set("theme",document.documentElement.dataset.storeTheme||"royal");if(provider)u.searchParams.set("provider",provider);return u.href};
 return <div className="bzManualBar"><div className="bzManualMenu" ref={root} onKeyDown={e=>{if(e.key==="Escape"){setOpen(false);setSub(false);root.current?.querySelector("button")?.focus()}}}><button className="secondary" type="button" aria-expanded={open} onClick={()=>{setOpen(!open);setSub(false)}}>▤ Manual Guide ▾</button>{open&&<div className="bzManualDropdown"><div className="bzManualLanguage" onMouseEnter={e=>{setLeft(e.currentTarget.getBoundingClientRect().right+190>window.innerWidth);setSub(true)}} onMouseLeave={()=>setSub(false)}><button type="button" aria-expanded={sub} onClick={e=>{setLeft(e.currentTarget.getBoundingClientRect().right+190>window.innerWidth);setSub(!sub)}}>Language · {languages[lang]||"English"} ▸</button>{sub&&<div className={"bzManualSub "+(left?"left":"right")}>{Object.entries(languages).map(([k,v])=><button type="button" key={k} onClick={()=>choose(k)}>{v}{lang===k?" ✓":""}</button>)}</div>}</div><button type="button" onClick={()=>{const url=new URL(href());if(url.origin!==location.origin)return;const tab=window.open(url.href,"_blank");if(tab)setOpen(false);else window.alert("Allow pop-ups to open the manual guide.");}}>Open ↗</button></div>}</div></div>
}
export default function ManualGuidePage(){
 // Same-origin new tabs inherit a snapshot of sessionStorage from their opener.
 // Sever the opener after navigation so the guide cannot navigate the portal.
 useEffect(()=>{try{window.opener=null}catch{}},[]);
 const q=new URLSearchParams(location.search),screen=q.get("manual")||"dashboard",title=q.get("title")||screen,role=q.get("role")==="owner"?"owner":"admin",provider=q.get("provider")||"",lang=normalizeManualLanguage(q.get("lang")),w=words[lang],key=screen+(provider?":"+provider:"");
 const [brand,setBrand]=useState(null);
 useTheme(brand||{theme:q.get("theme")||"royal"},role);
 useEffect(()=>{if(role!=="admin")return;let active=true;api("/admin/settings").then(d=>{if(active&&d?.brand)setBrand(d.brand)}).catch(()=>{});return()=>{active=false}},[role]);
 const [state,setState]=useState(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[providers,setProviders]=useState([]);
 useEffect(()=>{if(role!=="admin"||screen!=="payments")return;let active=true;const load=()=>api("/admin/payment-providers").then(rows=>{if(active)setProviders(rows)}).catch(()=>{if(active)setProviders([])});const timer=visiblePoll(load,30000,{immediate:true,focus:true});return()=>{active=false;timer();window.removeEventListener("focus",load)}},[role,screen]);
 const selected=providers.find(p=>p.id===provider),specific=selected?.configurationAllowed&&paymentGuides[selected.adapterId];
 const paymentAdapter=selected?.adapterId||provider;
 const paymentDetail=screen==="payments"&&Object.hasOwn(paymentCertificationGuides,paymentAdapter)?paymentCertificationGuides[paymentAdapter]:null;
 const marketDetail=screen==="commerceChannels"&&Object.hasOwn(marketplaceManual,provider||"shared")?marketplaceManual[provider||"shared"]:null;
 const detailedGuide=paymentDetail||marketDetail;
 const mappingProvider=screen==="payments"?(paymentDetail?paymentAdapter:""):screen==="commerceChannels"?(provider==="shared"?"":provider):"";
 const mapping=role==="admin"&&(!provider||screen!=="payments"||paymentDetail)?resolveManualGuideMapping(screen,mappingProvider,selected?.id||"",selected?.environment||""):null;
 const base=Object.hasOwn(guides,screen)?guides[screen]:[],extra=specific||(!base.length&&Object.hasOwn(extraGuides,screen)?extraGuides[screen]:null),steps=detailedGuide?detailedGuide.map(d=>({en:d.title,roman:d.title,ur:d.title})):screen==="products"?fullProductManual.map(d=>({en:d.title,roman:d.title})):extra?extra.map(en=>({en,ur:en,roman:en})):base;
 const fullProduct=screen==="products"?fullProductManual:null;
 const labels=detailLabels[lang],cl=checklistLabels(lang);
 const localeMapping=mapping&&mapping.steps.length===steps.length&&mapping.steps.every((entry,i)=>entry.title===steps[i].en)?mapping:null;
 const localePlan=buildGuideLocalePlan({steps,details:detailedGuide||fullProduct||[],mapping:localeMapping,lang});
 const signature=localePlan.signature;
 const [translated,setTranslated]=useState(null),[translationError,setTranslationError]=useState(false),[translating,setTranslating]=useState(false);
 const translationEpoch=useRef(0),translationLock=useRef(false);
 const currentTranslation=resolveGuideLocale(localePlan,translated);
 useEffect(()=>{
  ++translationEpoch.current;translationLock.current=false;setTranslationError(false);setTranslating(false);
  return()=>{++translationEpoch.current;translationLock.current=false};
 },[signature]);
 async function translateMissing(){
  if(translationLock.current||!localePlan.requests.length)return;
  translationLock.current=true;
  const epoch=++translationEpoch.current;
  setTranslationError(false);setTranslating(true);
  // Begin the browser translator directly from the button gesture.
  try{
   const values=await translatePublicSteps(localePlan.requests.map(r=>r.en),lang);
   if(epoch===translationEpoch.current)setTranslated(acceptGuideTranslations(localePlan,values));
  }catch{if(epoch===translationEpoch.current)setTranslationError(true);}
  finally{if(epoch===translationEpoch.current){translationLock.current=false;setTranslating(false);}}
 }
 const showText=(id,original)=>{const value=currentTranslation.text[id];return <span lang={value?.language||"en"} dir={value?.language==="en"?"ltr":undefined}>{value?.text||original}</span>};
 const originalText=(id)=>{const value=currentTranslation.text[id];return value?.source==="machine"?<details><summary>{cl.original}</summary><p lang="en" dir="ltr">{value.original}</p></details>:null};
 const progressLock=useRef(false),progressEpoch=useRef(0),progressMounted=useRef(false);
 useEffect(()=>{
  if(role!=="admin")return;
  progressMounted.current=true;
  const refresh=async()=>{
   if(progressLock.current)return;
   const epoch=++progressEpoch.current;
   try{const next=await api("/admin/manual-progress");if(progressMounted.current&&epoch===progressEpoch.current){setState(next);setError("");}}
   catch(e){if(progressMounted.current&&epoch===progressEpoch.current){setState(null);setError(e.message||w.error);}}
  };
  const lost=()=>{++progressEpoch.current;setState(null);};
  refresh();
  window.addEventListener("focus",refresh);
  window.addEventListener("pageshow",refresh);
  window.addEventListener("access-lost",lost);
  return()=>{progressMounted.current=false;++progressEpoch.current;window.removeEventListener("focus",refresh);window.removeEventListener("pageshow",refresh);window.removeEventListener("access-lost",lost);};
 },[role]);
 useEffect(()=>{const jump=()=>{if(/^#guide-step-[0-9]+$/.test(location.hash))document.getElementById(location.hash.slice(1))?.scrollIntoView({block:"start"})};jump();window.addEventListener("hashchange",jump);return()=>window.removeEventListener("hashchange",jump)},[screen,provider,steps.length]);
 const guideProvider=screen==="payments"?(selected?.adapterId||provider):screen==="commerceChannels"?provider:"";
 const guideScope=role==="admin"?manualSectionScope(screen,guideProvider):null;
 const certificationCandidates=guideScope?manualCertificationCandidates(screen,guideProvider==="shared"?"":guideProvider):[];
 const mappingAligned=!!mapping&&mapping.steps.length===steps.length&&mapping.steps.every((entry,i)=>entry.title===steps[i].en);
 const providerSummary=state?.providerProgress;
 const activeProviderScope=screen==="payments"&&provider?providerSummary?.payments?.find(p=>p.instance===selected?.id&&p.environment===selected?.environment):screen==="commerceChannels"&&provider&&provider!=="meta"&&provider!=="shared"?providerSummary?.channels?.find(p=>p.provider===provider):null;
 const providerRestricted=screen==="payments"&&!!provider||screen==="commerceChannels"&&!!provider&&!["meta","shared"].includes(provider);
 const readStepKey=i=>mappingAligned?mapping.steps[i].progressKey:!mapping&&!providerRestricted?key+":"+i:null;
 const stepKey=i=>providerRestricted&&(!activeProviderScope?.allowed||(screen==="payments"&&!selected?.configurationAllowed))?null:readStepKey(i);
 const checked=state?.steps||{},count=steps.filter((_,i)=>{const k=readStepKey(i);return k&&checked[k]===true}).length;
 async function toggle(i,value){
  const k=stepKey(i),storeId=state?.storeId;
  if(!k||!Number.isSafeInteger(storeId)||progressLock.current)return;
  progressLock.current=true;
  const epoch=++progressEpoch.current;
  setBusy(true);setError("");
  try{
   const next=await api("/admin/manual-progress","PUT",{key:k,completed:value,expectedStoreId:storeId});
   if(progressMounted.current&&epoch===progressEpoch.current)setState(next);
  }catch(e){
   // A network failure can occur after the transaction commits. Discard stale
   // displayed marks and reread the authoritative tenant snapshot on retry.
   if(progressMounted.current&&epoch===progressEpoch.current){setState(null);setError(e.message||w.error);}
  }finally{progressLock.current=false;if(progressMounted.current)setBusy(false);}
 }
 return <main className="bzManualPage" lang={manualLanguageTag(lang)} dir={manualDirection(lang)}><header><PortalBrand role={role} theme={brand?.theme||q.get("theme")||"royal"} subtitle={brandTaglines[lang]} workspaceLabel={w.guide}/><select aria-label={w.language} value={lang} onChange={e=>{const next=normalizeManualLanguage(e.target.value);try{localStorage.setItem("bz.manual.language",next)}catch{}const u=new URL(location.href);u.searchParams.set("lang",next);location.assign(u.href)}}>{Object.entries(languages).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></header><h1>{title}</h1>{role==="admin"&&state&&state.certificateAccess!==true&&guideScope?.certificateKeys.length>0&&<p>Certificates are disabled for your current package.</p>}{role==="admin"&&state?.certificateAccess===true&&guideScope?.certificateKeys.length>0&&<p><a href={location.pathname+"?"+new URLSearchParams({certificateDocument:"1",guideScreen:screen,guideProvider,guideInstance:screen==="payments"?selected?.id||"":"",guideTitle:title,guideLang:lang})}>Generate Certificate / View issued certificates — {guideScope.moduleName}</a></p>}{role==="admin"&&<ManualLearningProgress data={state?.learningProgress} screen={screen} provider={guideProvider} instance={selected?.id||""} lang={lang}/> }{certificationCandidates.length>0&&<aside className="panel" aria-label="Certification checklist coverage"><strong>Certification checklist coverage</strong><p>Manual progress is not certificate eligibility. Field-level and language audit pending.</p>{certificationCandidates.map(c=><p key={c.policyKey}>{c.policyKey} — {c.requiredCandidates.length} candidate steps · {c.missingGuides.length?"Required guide missing":"Audit pending"}</p>)}</aside>}{paymentDetail&&!selected?.configurationAllowed&&<p>Guide preview only. Add an enabled provider configuration before recording this provider-specific checklist.</p>}{state?.country&&<p>Business country: {state.country}</p>}{providerRestricted&&activeProviderScope&&!activeProviderScope.allowed&&<p>Provider disabled or unavailable. Saved progress is retained but cannot be updated.</p>}{screen==="payments"&&provider&&paymentDetail&&<p>Sandbox and live checklist marks are separate. Older unscoped marks are retained but do not count toward either environment.</p>}{providerSummary&&["payments","commerceChannels"].includes(screen)&&<section className="panel" aria-label={cl.providerProgress}><h2>{cl.providerProgress}</h2><p>{cl.learningOnly}</p>{(screen==="payments"?providerSummary.payments:providerSummary.channels).filter(p=>!guideScope?.specific||(screen==="payments"?p.instance===selected?.id:p.provider===provider||(provider==="meta"&&["facebook","instagram"].includes(p.provider)))).map(p=><div key={p.instance||p.provider} className="bzManualField"><strong>{p.name||p.provider}{p.environment?" · "+p.environment:""}</strong><p>{p.completed}/{p.total} · {p.percent===null?cl.unavailable:p.percent+"%"}{!p.allowed?" · "+cl.disabled:""}</p>{p.total>0&&<progress max={p.total} value={p.completed}/>}<p><GuideReference screen={screen} provider={p.instance||p.provider} title={p.name||p.provider}>{cl.openProvider}</GuideReference></p></div>)}{screen==="payments"&&!providerSummary.payments.length&&<p>No supported payment provider configuration has been added yet.</p>}</section>}{selected&&<section className="panel"><h2>{selected.name}</h2><p>{selected.connectionStatus}</p><p>{!selected.configurationAllowed?"Disabled for business country":!selected.credentialsConfigured?"Not configured":selected.guideConnection?.status==="authenticated"?(selected.guideConnection.environment==="sandbox"?"Sandbox credentials authenticated":"Live credentials authenticated")+" — payment processing not verified":selected.guideConnection?.status==="failed"?"Last connection test failed":"Actual authentication not verified"}</p>{selected.guideConnection?.checkedAt&&<p>Last tested: {new Date(selected.guideConnection.checkedAt).toLocaleString()}</p>}</section>}{screen==="commerceChannels"&&provider==="meta"&&<aside className="panel"><strong>Separate channel checklists</strong><p><GuideReference screen="commerceChannels" provider="facebook" title="Facebook"/> · <GuideReference screen="commerceChannels" provider="instagram" title="Instagram"/></p></aside>}{currentTranslation.fallbackCount>0&&lang!=="en"&&<div role="status"><p>{cl.fallback} ({currentTranslation.fallbackCount})</p>{localePlan.requests.length>0&&<button type="button" disabled={translating} onClick={translateMissing}>{translating?(w.translating||cl.retry):cl.retry}</button>}{translationError&&<p>{w.fallback||cl.fallback}</p>}</div>}{currentTranslation.machineCount>0&&<p role="status">{cl.machine}</p>}{mapping&&!mappingAligned&&<p role="alert">{cl.mappingMismatch}</p>}{screen==="products"&&role==="admin"&&<p>Expanded product checklist uses a new progress version. Previous marks are retained separately and are not counted as completion of the expanded guide.</p>}<p>{w.intro}</p><button type="button" className="secondary" onClick={()=>window.print()}>{w.print||"Print / Save PDF"}</button>{error&&<><p role="alert">{error}</p><button type="button" className="secondary" disabled={busy} onClick={()=>location.reload()}>{cl.reload}</button></>}{steps.length===0?<p>{w.unavailable}</p>:<section className="panel"><h2>{w.setup}</h2>{role==="admin"&&<><progress max={steps.length} value={count}/><p>{count}/{steps.length} · {Math.floor(count/steps.length*100)}%</p></>}{steps.map((s,i)=>{const rule=mappingAligned?mapping.steps[i].mandatoryRule:null;const heading=currentTranslation.text["step:"+i]?.text||s.en;return <section className="bzManualStep" id={"guide-step-"+i} key={i} data-checklist-step={mappingAligned?mapping.steps[i].id:undefined}><label className="bzManualStepHeading">{role==="admin"&&<input type="checkbox" aria-label={labels[0]+" "+(i+1)+" — "+heading} checked={!!checked[readStepKey(i)]} disabled={!Number.isSafeInteger(state?.storeId)||busy||!stepKey(i)} onChange={e=>toggle(i,e.target.checked)}/>}<h3>{labels[0]} {i+1} — {showText("step:"+i,s.en)}</h3></label>{originalText("step:"+i)}{rule&&<aside className="bzManualField" data-mandatory-mode={rule.actionMode}><strong>{mapping.certificateScope?cl.requiredCertificate:cl.requiredGuide}</strong><p>{showText("rule:"+i,rule.acceptance)}</p>{originalText("rule:"+i)}<small>{cl[rule.actionMode]}</small></aside>}{marketDetail&&<MarketplacePrerequisites provider={provider} index={i} lang={lang}/>}{(detailedGuide||fullProduct)?<div className="bzManualStepBody">{(detailedGuide||fullProduct)[i].fields.map((field,j)=><section className="bzManualField" key={j}><h4>{j+1} <span lang="en" dir="ltr">{field.name}</span></h4><p className="bzManualInstruction"><span>{j+1}.1</span> {showText("field:"+i+":"+j,field.en)}</p>{originalText("field:"+i+":"+j)}{field.url&&<p className="bzManualInstruction"><a lang="en" dir="ltr" href={field.url} target="_blank" rel="noopener noreferrer">{field.url}</a></p>}<p className="bzManualInlineExample"><strong>{labels[1]}:</strong> <span lang="en" dir="ltr">{field.example}</span></p></section>)}</div>:<div className="bzManualStepBody"><p className="bzManualInstruction"><span>1.1</span> {showText("step:"+i,s.en)}</p></div>}</section>})}{busy&&<p role="status">{w.save}</p>}{["payments","shipping","commerceChannels","analyticsSeo","searchConsole","aiCenter"].includes(screen)&&<p>{w.verified}</p>}</section>}</main>
}
