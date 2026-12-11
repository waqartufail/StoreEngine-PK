import {renderCertificatePdf,downloadCertificatePdf} from "./certificatePdfRenderer.mjs";
import React,{useEffect,useRef,useState} from "react";
import {api} from "./ui";
import CertificateDesign from "./CertificateDesign";
import {certificationCatalog} from "../../checkout-service/manualCertification.mjs";
import {certificateLanguages,defaultCertificateLanguage,requireCertificateLanguage,issuedCertificateLocale} from "../../checkout-service/certificateLocales.mjs";
import "./certificateDocument.css";
const path=(id,language)=>"/admin/certificate-document?"+new URLSearchParams({id,language});
export default function CertificateDocumentPage(){
 const [language,setLanguage]=useState(defaultCertificateLanguage),[rows,setRows]=useState(null),[selected,setSelected]=useState(""),[record,setRecord]=useState(null),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const paper=useRef(null),epoch=useRef(0);
 useEffect(()=>{
  let active=true;
  const lost=()=>{++epoch.current;setRows(null);setSelected("");setRecord(null);setBusy(false);setMessage("Sign in again to access issued certificates.");};
  window.addEventListener("access-lost",lost);
  api("/admin/certification-status").then(status=>{if(active&&Array.isArray(status?.issued))setRows(status.issued.filter(r=>!r.revoked_at));}).catch(e=>{if(active)setMessage(e.message)});
  return()=>{active=false;++epoch.current;window.removeEventListener("access-lost",lost)};
 },[]);
 useEffect(()=>{
  const run=++epoch.current;
  setRecord(null);setMessage("");setBusy(false);
  if(!selected)return;
  setBusy(true);
  api(path(selected,language)).then(data=>{if(run===epoch.current&&data?.id===selected&&data.language===language)setRecord(data);}).catch(e=>{if(run===epoch.current)setMessage(e.message)}).finally(()=>{if(run===epoch.current)setBusy(false)});
  return()=>{++epoch.current};
 },[selected,language]);
 const policy=record&&certificationCatalog.find(p=>p.key===record.policyKey);
 const locale=issuedCertificateLocale(language);
 const chooseLanguage=value=>{++epoch.current;setRecord(null);setLanguage(requireCertificateLanguage(value));};
 const chooseRecord=value=>{++epoch.current;setRecord(null);setSelected(value);};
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
 return <main className="bzManualPage bzCertificateDocumentPage"><section className="bzCertificateDocumentControls"><h1>Certificate PDF export</h1><p>Only certificates already issued by Buildzy can be exported. Select a language, then download the PDF file directly or print it.</p><label>Certificate <select value={selected} onChange={e=>chooseRecord(e.target.value)} disabled={!rows?.length||busy}><option value="">Select an issued certificate</option>{rows?.map(r=><option key={r.id} value={r.id}>{r.title}{r.provider?" — "+r.provider:""} · {r.id}</option>)}</select></label><label>Certificate language <select value={language} disabled={busy} onChange={e=>chooseLanguage(e.target.value)}>{Object.entries(certificateLanguages).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>{rows?.length===0&&<p>No issued certificates yet. Complete the required learning and verification first.</p>}{busy&&<p role="status">Loading or validating certificate…</p>}{message&&<p role="alert">{message}</p>}<button type="button" disabled={!record||!policy||busy} onClick={()=>exportDocument("download")}>Download PDF</button><button type="button" disabled={!record||!policy||busy} onClick={()=>exportDocument("print")}>{locale.print}</button><p><a href={location.pathname+"?manual=dashboard&role=admin"}>Back to Manual Guide</a></p></section>{record&&policy&&<div className="bzCertificateDocumentPaper" ref={paper}><CertificateDesign key={record.id+":"+record.language} policy={policy} provider={record.provider} recipient={record.recipient} store={record.store} environment={record.environment} language={record.language} documentRecord={record}/></div>}</main>;
}
