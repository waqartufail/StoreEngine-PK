import React,{useState} from "react";
import {CreditCard,Wallet,Landmark,Truck} from "lucide-react";
import {paymentCertificateLogo} from "./paymentCertificateLogos.mjs";
import "./paymentIdentity.css";

// Use the allowlisted asset map, never a merchant-controlled URL.
// Names are presentation only; API adapters are resolved by stable ID.
export function paymentIdentityAsset(adapterId,label){
 const id=typeof adapterId==="string"?adapterId.toLowerCase():"";
 const direct=paymentCertificateLogo(id);if(direct)return direct;
 if(id&&!["online","card","manual","hosted","gateway"].includes(id))return null;
 const name=String(label||"").trim().toLowerCase();
 return paymentCertificateLogo(name)||null;
}
export default function PaymentIdentity({adapterId,label,size="medium"}){
 const asset=paymentIdentityAsset(adapterId,label),[failed,setFailed]=useState("");
 const url=asset?"/"+asset.directory+"/"+asset.file:"";
 const Fallback=adapterId==="bank"?Landmark:adapterId==="cod"?Truck:adapterId==="online"||adapterId==="manual"?Wallet:CreditCard;
 return <span className="bzPaymentIdentity" data-size={size}><span className="bzPaymentLogo" aria-hidden="true">{url&&failed!==url?<img src={url} alt="" loading="eager" onError={()=>setFailed(url)}/>:<Fallback size={size==="small"?16:22}/>}</span><span className="bzPaymentIdentityName">{label||asset?.name||"Payment gateway"}</span></span>;
}
