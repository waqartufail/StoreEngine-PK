import React,{useState} from "react";
import {certificateSceneUrl} from "./certificateSceneAssets.mjs";
export default function CertificateApprovedScene({asset,title}){
 const [status,setStatus]=useState("loading");
 const src=certificateSceneUrl(asset,window.location.href);
 if(!src)return <div className="bzCertSceneMissing" role="status">No approved illustration for this certificate.</div>;
 return <figure className={"bzCertApprovedScene bzCertApprovedScene-"+asset.layout} data-artwork-status={status}>
 {status!=="error"&&<img src={src} alt={title+" — approved decorative illustration"} width={asset.width} height={asset.height} onLoad={()=>setStatus("ready")} onError={()=>setStatus("error")} decoding="async"/>}
 {status==="error"&&<figcaption className="bzCertSceneMissing" role="status">Approved artwork asset not installed. Design preview only.</figcaption>}
 </figure>;
}
