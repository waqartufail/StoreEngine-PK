import {manualSectionScope} from "./manualSectionScope.mjs";
import {renderCertificatePdf,downloadCertificatePdf} from "./certificatePdfRenderer.mjs";
import React,{useEffect,useRef,useState} from "react";
import {api,useTheme} from "./ui";
import {CertificateMedal} from "./CertificateArtwork";
import {BuildzyMark} from "./BuildzyLogo";
import {PortalBrand} from "./PortalBrand";
import {Award,Download,ClipboardList,Target,Lock} from "lucide-react";
import CertificateDesign from "./CertificateDesign";
import {certificationCatalog} from "../../checkout-service/manualCertification.mjs";
import {certificateLanguages,defaultCertificateLanguage,requireCertificateLanguage,issuedCertificateLocale} from "../../checkout-service/certificateLocales.mjs";
import "./certificateDocument.css";
const path=id=>"/admin/certificate-document?"+new URLSearchParams({id});
export default function CertificateDocumentPage({embedded=false}){
 const params=new URLSearchParams(location.search),guideScreen=params.get("guideScreen"),guideProvider=params.get("guideProvider")||"";
 const guideScope=guideScreen?manualSectionScope(guideScreen,guideProvider):null;
 const allowedKey=key=>!guideScreen||!!guideScope?.certificateKeys.includes(key);
 const visibleRows=status=>status.issued.filter(r=>!r.revoked_at&&allowedKey(r.policy_key));
 const visiblePolicies=status=>(status.policies||[]).filter(p=>allowedKey(p.key)&&(!fromProfile||status.issued.some(r=>r.id===requestedId&&!r.revoked_at&&r.policy_key===p.key)));
 const back=location.pathname+"?"+new URLSearchParams({manual:guideScreen||"dashboard",title:params.get("guideTitle")||guideScreen||"Dashboard",lang:params.get("guideLang")||"en",role:"admin",...(guideProvider?{provider:params.get("guideInstance")||guideProvider}:{})});
 const [reload,setReload]=useState(0),[brand,setBrand]=useState(null),[identity,setIdentity]=useState({}),[policyKey,setPolicyKey]=useState("");
 useTheme(brand||{theme:"royal"},"admin");
 useEffect(()=>{let live=true;api("/admin/settings").then(s=>{if(live)setBrand(s.brand)}).catch(()=>{});return()=>{live=false}},[]);
 const fromProfile=params.get("fromProfile")==="1",requestedId=params.get("id");
 const [language,setLanguage]=useState(defaultCertificateLanguage),[rows,setRows]=useState(null),[policies,setPolicies]=useState([]),[rechecking,setRechecking]=useState(false),[selected,setSelected]=useState(""),[record,setRecord]=useState(null),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const paper=useRef(null),epoch=useRef(0),recheckEpoch=useRef(0);
 useEffect(()=>{
  let active=true;
  const lost=()=>{active=false;++epoch.current;++recheckEpoch.current;setRows(null);setPolicies([]);setSelected("");setRecord(null);setBusy(false);setMessage("Sign in again to access issued certificates.");};
  window.addEventListener("access-lost",lost);
  api("/admin/certification-status").then(status=>{if(active&&Array.isArray(status?.issued)){const available=visibleRows(status);setRows(available);setIdentity({recipient:status.recipient,store:status.store,environment:status.environment});setPolicies(visiblePolicies(status));setPolicyKey(previous=>previous||available.find(r=>r.id===requestedId)?.policy_key||visiblePolicies(status)[0]?.key||"");setSelected(previous=>available.some(r=>r.id===previous)?previous:available.find(r=>r.id===requestedId)?.id||(fromProfile?"":available.find(r=>r.policy_key===visiblePolicies(status)[0]?.key)?.id||""));}}).catch(e=>{if(active)setMessage(e.message)});
  return()=>{active=false;++epoch.current;++recheckEpoch.current;window.removeEventListener("access-lost",lost)};
 },[]);
 useEffect(()=>{
  const run=++epoch.current;
  setRecord(null);setMessage("");setBusy(false);
  if(!selected)return;
  setBusy(true);
  api(path(selected)).then(data=>{if(run!==epoch.current)return;if(data?.id!==selected||!certificationCatalog.some(p=>p.key===data.policyKey))throw Error("Certificate document response is invalid. Reload certificate.");setRecord(data);}).catch(e=>{if(run===epoch.current)setMessage(e.message)}).finally(()=>{if(run===epoch.current)setBusy(false)});
  return()=>{++epoch.current};
 },[selected,reload]);
 const activePolicy=policies.find(p=>p.key===(record?.policyKey||policyKey));
 const policy=record&&certificationCatalog.find(p=>p.key===record.policyKey);
 const issuedRow=activePolicy?.issued;
 const total=activePolicy?.total,completed=activePolicy?.completed,percent=total?Math.floor(completed*100/total):null;
 const locale=issuedCertificateLocale(record?.language||defaultCertificateLanguage);
 const chooseLanguage=value=>setLanguage(requireCertificateLanguage(value));
 const chooseRecord=value=>{if(value===selected)return;++epoch.current;setRecord(null);setSelected(value);};
 async function recheck(){
  if(rechecking||busy||!activePolicy?.eligible||issuedRow)return;
  setRechecking(true);setMessage("");
  const run=++recheckEpoch.current;
  ++epoch.current;setRecord(null);
  try{
   const status=await api("/admin/certification-recheck","POST",{language,policyKey:activePolicy.key});
   if(run!==recheckEpoch.current)return;
   const available=visibleRows(status);setRows(available);setPolicies(visiblePolicies(status));setSelected(available.find(r=>r.policy_key===activePolicy.key)?.id||"");
   setReload(n=>n+1);
   setMessage(available.length?"Issued certificate selected. Loading preview…":"Saved checklist progress rechecked.");
  }catch(e){if(run===recheckEpoch.current)setMessage(e.message);}
  finally{setRechecking(false);}
 }
 async function exportDocument(mode){
  if(!record||!policy||busy)return;
  const run=++epoch.current;
  setBusy(true);setMessage("");
  try{
   // Revalidate ownership and revocation immediately before export.
   const latest=await api(path(selected));
   if(run!==epoch.current)return;
   if(JSON.stringify(latest)!==JSON.stringify(record))throw Error("Certificate changed. Reopen the document before exporting.");
   if(!paper.current)throw Error("Certificate document unavailable.");
   await document.fonts?.ready;
   const images=Array.from(paper.current.querySelectorAll("img"));
   await Promise.all(images.map(img=>img.decode()));
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   if(run!==epoch.current)return;
   if(!paper.current.querySelector("[data-artwork-status=ready]")||paper.current.querySelector("[data-logo-status]:not([data-logo-status=loaded])")||images.some(img=>!img.complete||!img.naturalWidth))throw Error("Certificate artwork unavailable. Reload before exporting.");
   if(mode==="print")window.print();
   else {
    const pdf=await renderCertificatePdf(latest,paper.current);
    if(run!==epoch.current)return;
    // Recheck the registry after rendering as well, before starting the download.
    const confirmed=await api(path(selected));
    if(run!==epoch.current)return;
    if(JSON.stringify(confirmed)!==JSON.stringify(latest))throw Error("Certificate changed. Reopen it before downloading.");
    downloadCertificatePdf(pdf,confirmed);
    setMessage("Certificate PDF download started.");
   }
  }catch(e){if(run===epoch.current){setRecord(null);setMessage(e.message||"Certificate could not be exported.");}}
  finally{if(run===epoch.current)setBusy(false)}
 }
 return <main className={"bzCertificateDocumentPage bzCertificateDetailPage"+(embedded?" bzCertificateEmbedded":" bzManualPage")}>
 {!embedded&&<header><PortalBrand role="admin" theme={brand?.theme||"royal"}/><a href={fromProfile?location.pathname+"#profile":back}>{fromProfile?"Back to My Profile":"Back to Manual Guide"}</a></header>}
 {!embedded&&<div className="bzManualHeadingRow"><h1>Certificate Details</h1></div>}
 {embedded&&<a className="bzCertificateBack" href={fromProfile?location.pathname+"?certificateList=1#profile":back}>{fromProfile?"Back to certificates":"Back to Manual Guide"}</a>}
 {rows===null&&!message&&<p role="status">Loading certificate details…</p>}{rows!==null&&!activePolicy&&<p>No certificate available in this scope.</p>}
 {!fromProfile&&policies.length>1&&<label>Certificate <select value={policyKey} onChange={e=>{const key=e.target.value;setPolicyKey(key);chooseRecord(rows?.find(r=>r.policy_key===key)?.id||"");}}>{policies.map(p=><option key={p.key} value={p.key}>{p.title}{p.provider?" — "+p.provider:""}</option>)}</select></label>}
 {activePolicy&&<><section className="panel bzCertificateHero"><div className="bzCertificateHeroBadge" aria-hidden="true"><CertificateMedal><BuildzyMark theme="royal"/></CertificateMedal></div><div><h2>{record?.title||activePolicy.title}{activePolicy.provider?" — "+activePolicy.provider:""}</h2><p>Buildzy certificate of achievement</p><strong>{percent===null?"Coverage verification pending":percent+"% Complete"}</strong></div><div className="bzCertificateHeroAction">{record?<button type="button" disabled={busy||rechecking} onClick={()=>exportDocument("download")}><Download size={18}/> Download PDF</button>:!issuedRow&&!fromProfile?<><label>Issue language<select aria-label="New certificate language" value={language} disabled={busy||rechecking} onChange={e=>chooseLanguage(e.target.value)}>{Object.entries(certificateLanguages).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><small>Language is permanently locked after issuance.</small><button type="button" disabled={!activePolicy.eligible||busy||rechecking} onClick={recheck}>{rechecking?"Generating…":"Generate Certificate"}</button></>:null}</div></section>
 <div className="bzCertificateDetailGrid"><section className="panel"><h2><ClipboardList size={20}/> Certificate Details</h2><dl>{[["Certificate name",record?.title||activePolicy.title],["Recipient",record?.recipient||identity.recipient],["Recipient role","Store Admin"],["Store",record?.store||identity.store],["Completion",percent===null?"Not verified":percent+"%"],["Certificate ID",record?.id||"Assigned on issuance"],["Issue language",record?certificateLanguages[record.language]+" (Locked)":certificateLanguages[language]],["Status",issuedRow?"Issued":activePolicy.eligible?"Ready to issue":"Not eligible yet"]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v||"—"}</dd></div>)}</dl></section>
 <section className="panel"><h2><Target size={20}/> Achievement Progress</h2><div className="bzCertificatePercent">{percent===null?"—":percent+"%"}</div><p>{total===null?"Required coverage not approved":completed+" of "+total+" steps completed"}</p>{total>0&&<progress value={completed} max={total}/>}<div className="bzCertificateStats">{[["Total steps",total],["Completed",total===null?null:completed],["Remaining",total===null?null:total-completed]].map(([k,v])=><div key={k}><strong>{v??"—"}</strong><span>{k}</span></div>)}</div>{activePolicy.blockers?.map(b=><p key={b}>{b}</p>)}{identity.environment!=="PROD"&&<p>Test certificate · {identity.environment}</p>}</section></div></>}
 {busy&&<p role="status">Loading or validating certificate…</p>}{message&&<p role="alert">{message}</p>}{selected&&!record&&!busy&&!rechecking&&<button type="button" onClick={()=>setReload(n=>n+1)}>Reload certificate</button>}
 {record&&policy&&<div className="bzCertificateDocumentPaper profileCertificateRender" ref={paper} aria-hidden="true"><CertificateDesign key={record.id+":"+record.language} policy={policy} provider={record.provider} recipient={record.recipient} store={record.store} environment={record.environment} language={record.language} documentRecord={record}/></div>}
 </main>;
}
