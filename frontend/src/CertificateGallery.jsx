import {certificateLanguages,defaultCertificateLanguage,requireCertificateLanguage,certificateLocale} from "../../checkout-service/certificateLocales.mjs";
import React from "react";
import CertificateDesign from "./CertificateDesign";
import {certificateProviderIds,providerIdentity} from "./CertificateProviderArtwork";
import {certificatePolicies} from "../../checkout-service/manualCertification.mjs";
export const certificateDesignCatalog=certificatePolicies.flatMap(policy=>policy.perProvider?(certificateProviderIds[policy.id]||[]).map(provider=>({policy,provider})): [{policy,provider:""}]);
export default function CertificateGallery(){
 const [category,setCategory]=React.useState("all");
 const [selected,setSelected]=React.useState("");
 const [language,setLanguage]=React.useState(defaultCertificateLanguage);
 const locale=certificateLocale(language);
 const rows=certificateDesignCatalog.filter(({policy})=>category==="all"||(category==="general"?!policy.perProvider:policy.id===category));
 const id=({policy,provider})=>policy.id+(provider?":"+provider:"");
 return <main className="bzManualPage"><h1>Buildzy Certificate Design Catalog</h1><p>{certificateDesignCatalog.length} design previews. No certificate has been issued or verified by this gallery.</p><label>Certificate language <select value={language} onChange={e=>setLanguage(requireCertificateLanguage(e.target.value))}>{Object.entries(certificateLanguages).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>Category <select value={category} onChange={e=>{setCategory(e.target.value);setSelected("")}}><option value="all">All</option><option value="general">General achievements</option><option value="channels">Commerce Channels</option><option value="payments">Payment Gateways</option></select></label><label>Certificate <select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">All designs in category</option>{rows.map(r=><option key={id(r)} value={id(r)}>{locale.titles[r.policy.id]||r.policy.title}{r.provider?" — "+(providerIdentity(r.policy.id,r.provider)?.[0]||r.provider):""}</option>)}</select></label>{rows.filter(r=>!selected||id(r)===selected).map(r=><CertificateDesign key={id(r)} policy={r.policy} provider={r.provider} environment="DEV" language={language}/>)}</main>
}
