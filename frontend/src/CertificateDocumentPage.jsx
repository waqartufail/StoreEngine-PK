import {manualSectionScope} from "./manualSectionScope.mjs";
import {renderCertificatePdf,downloadCertificatePdf} from "./certificatePdfRenderer.mjs";
import React,{useEffect,useRef,useState} from "react";
import {api} from "./ui";
import CertificateDesign from "./CertificateDesign";
import {certificationCatalog} from "../../checkout-service/manualCertification.mjs";
import {certificateLanguages,defaultCertificateLanguage,requireCertificateLanguage,issuedCertificateLocale} from "../../checkout-service/certificateLocales.mjs";
import "./certificateDocument.css";
const path=id=>"/admin/certificate-document?"+new URLSearchParams({id});
export default function CertificateDocumentPage(){
 const params=new URLSearchParams(location.search),guideScreen=params.get("guideScreen"),guideProvider=params.get("guideProvider")||"";
 const guideScope=guideScreen?manualSectionScope(guideScreen,guideProvider):null;
 const allowedKey=key=>!guideScreen||!!guideScope?.certificateKeys.includes(key);
 const visibleRows=status=>status.issued.filter(r=>!r.revoked_at&&allowedKey(r.policy_key));
 const visiblePolicies=status=>(status.policies||[]).filter(p=>allowedKey(p.key));
 const back=location.pathname+"?"+new URLSearchParams({manual:guideScreen||"dashboard",title:params.get("guideTitle")||guideScreen||"Dashboard",lang:params.get("guideLang")||"en",role:"admin",...(guideProvider?{provider:params.get("guideInstance")||guideProvider}:{})});
 const [reload,setReload]=useState(0),autoStarted=useRef(false);
 const fromProfile=params.get("fromProfile")==="1",requestedId=params.get("id");
 const [language,setLanguage]=useState(defaultCertificateLanguage),[rows,setRows]=useState(null),[policies,setPolicies]=useState([]),[rechecking,setRechecking]=useState(false),[selected,setSelected]=useState(""),[record,setRecord]=useState(null),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const paper=useRef(null),epoch=useRef(0),recheckEpoch=useRef(0);
 useEffect(()=>{
  let active=true;
  const lost=()=>{active=false;++epoch.current;++recheckEpoch.current;setRows(null);setPolicies([]);setSelected("");setRecord(null);setBusy(false);setMessage("Sign in again to access issued certificates.");};
  window.addEventListener("access-lost",lost);
  api("/admin/certification-status").then(status=>{if(active&&Array.isArray(status?.issued)){const available=visibleRows(status);setRows(available);setPolicies(visiblePolicies(status));setSelected(previous=>available.some(r=>r.id===previous)?previous:available.find(r=>r.id===requestedId)?.id||(fromProfile?"":available[0]?.id||""));}}).catch(e=>{if(active)setMessage(e.message)});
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
 const policy=record&&certificationCatalog.find(p=>p.key===record.policyKey);
 const locale=issuedCertificateLocale(record?.language||defaultCertificateLanguage);
 const chooseLanguage=value=>setLanguage(requireCertificateLanguage(value));
 const chooseRecord=value=>{if(value===selected)return;++epoch.current;setRecord(null);setSelected(value);};
 async function recheck(){
  if(rechecking||busy)return;
  setRechecking(true);setMessage("");
  const run=++recheckEpoch.current;
  ++epoch.current;setRecord(null);
  try{
   const status=await api("/admin/certification-recheck","POST",{language});
   if(run!==recheckEpoch.current)return;
   const available=visibleRows(status);setRows(available);setPolicies(visiblePolicies(status));setSelected(previous=>available.some(r=>r.id===previous)?previous:available[0]?.id||"");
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
   const latest=await api(path(selected,language));
   if(run!==epoch.current)return;
   if(JSON.stringify(latest)!==JSON.stringify(record))throw Error("Certificate changed. Reopen the document before exporting.");
   if(!paper.current)throw Error("Certificate document unavailable.");
   await document.fonts?.ready;
   const images=Array.from(paper.current.querySelectorAll("img"));
   await Promise.all(images.map(img=>img.decode()));
   if(run!==epoch.current)return;
   if(!paper.current.querySelector("[data-artwork-status=ready]")||paper.current.querySelector("[data-logo-status]:not([data-logo-status=loaded])")||images.some(img=>!img.complete||!img.naturalWidth))throw Error("Certificate artwork unavailable. Reload before exporting.");
   if(mode==="print")window.print();
   else {
    const pdf=await renderCertificatePdf(latest,paper.current);
    if(run!==epoch.current)return;
    // Recheck the registry after rendering as well, before starting the download.
    const confirmed=await api(path(selected,language));
    if(run!==epoch.current)return;
    if(JSON.stringify(confirmed)!==JSON.stringify(latest))throw Error("Certificate changed. Reopen it before downloading.");
    downloadCertificatePdf(pdf,confirmed);
    setMessage("Certificate PDF download started.");
   }
  }catch(e){if(run===epoch.current){setRecord(null);setMessage(e.message||"Certificate could not be exported.");}}
  finally{if(run===epoch.current)setBusy(false)}
 }
 useEffect(()=>{if(fromProfile&&record&&!busy&&!autoStarted.current){autoStarted.current=true;exportDocument("download");}},[fromProfile,record,busy]);
 return <main className="bzManualPage bzCertificateDocumentPage"><section className="bzCertificateDocumentControls"><h1>Certificate PDF export{guideScope?" — "+guideScope.moduleName:""}</h1><p>Only certificates already issued by Buildzy can be exported. Issued certificates always retain their original language.</p><label>Certificate <select aria-label="Certificate" value={selected} onChange={e=>chooseRecord(e.target.value)} disabled={!rows?.length||busy||rechecking}><option value="">Select an issued certificate</option>{rows?.map(r=><option key={r.id} value={r.id}>{r.title}{r.provider?" — "+r.provider:""} · {r.id}</option>)}</select></label>{!fromProfile&&<label>Language for NEW certificates only <select aria-label="New certificate language" value={language} disabled={busy||rechecking} onChange={e=>chooseLanguage(e.target.value)}>{Object.entries(certificateLanguages).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>}{!fromProfile&&<button type="button" disabled={busy||rechecking||!rows} onClick={recheck}>{rechecking?"Rechecking…":"Issue eligible certificates"}</button>}{rows?.length===0&&<p>No issued certificates yet. Complete the required learning and verification first.</p>}{policies.filter(p=>!fromProfile&&(guideScreen||p.key==="products")).map(p=><div key={p.key} className="panel"><strong>{p.title}</strong><p>{p.completed}/{p.total??"—"} required checklist steps · {p.issued?"Issued":p.eligible?"Ready for issuance":"Not eligible yet"}</p>{p.testPilot&&<p>DEV test certificate only.</p>}{p.blockers?.map(b=><p key={b}>{b}</p>)}</div>)}{busy&&<p role="status">Loading or validating certificate…</p>}{message&&<p role="alert">{message}</p>}{selected&&!record&&!busy&&!rechecking&&<button type="button" onClick={()=>setReload(n=>n+1)}>Reload certificate</button>}<button type="button" disabled={!record||!policy||busy||rechecking} onClick={()=>exportDocument("download")}>Download PDF</button><button type="button" disabled={!record||!policy||busy||rechecking} onClick={()=>exportDocument("print")}>{locale.print}</button><p><a href={fromProfile?location.pathname+"#profile":back}>{fromProfile?"Back to My Profile":"Back to Manual Guide"}</a></p></section>{record&&policy&&<div className="bzCertificateDocumentPaper" ref={paper}><CertificateDesign key={record.id+":"+record.language} policy={policy} provider={record.provider} recipient={record.recipient} store={record.store} environment={record.environment} language={record.language} documentRecord={record}/></div>}</main>;
}
