import React from "react";
import {CertificateFrame,CertificateMedal,CertificateRibbon} from "./CertificateArtwork";
import {CertificateProviderMark,providerIdentity} from "./CertificateProviderArtwork";
import CertificateApprovedScene from "./CertificateApprovedScene";
import {certificateSceneAsset} from "./certificateSceneAssets.mjs";
import BuildzyLogo from "./BuildzyLogo";
import {Package,LayoutDashboard,ClipboardList,Palette,ShoppingCart,Search,Megaphone,Truck,CreditCard,ChartNoAxesCombined,Globe,Code,Award} from "lucide-react";
import "./certificateDesign.css";
const styles={
 home:[LayoutDashboard,"Workspace setup • Navigation • Productivity"],
 products:[Package,"Product catalog • Inventory"],
 sales:[ClipboardList,"Orders • Customers • CRM"],
 design:[Palette,"Launch Studio • Store Designer"],
 channels:[ShoppingCart,"Commerce integration"],
 seo:[Search,"SEO • Product visibility • Organic growth"],
 marketing:[Megaphone,"Marketing • Campaigns • Conversion • Growth"],
 shipping:[Truck,"Fulfillment • Shipping • Tax compliance"],
 payments:[CreditCard,"Payment integration"],
 analytics:[ChartNoAxesCombined,"Analytics • Reporting • Insights • Performance"],
 domains:[Globe,"Front end • Custom domain • Deployment"],
 developers:[Code,"API • SDK • Webhooks"]
};
// Preview only. The certificate registry must authorize issuance independently.
export default function CertificateDesign({policy,provider="",recipient="Sample recipient",store="Sample store",environment="DEV"}){
 const [Symbol,caption]=styles[policy.id]||[Award,"Achievement"];
 const identity=providerIdentity(policy.id,provider);
 const name=identity?.[0]||provider;
 const env=["DEV","QA","PROD"].includes(environment)?environment:"UNVERIFIED";
 const asset=certificateSceneAsset(policy.id,provider);
 const side=asset?.layout==="side";
 const scene=<CertificateApprovedScene key={asset?.id||"missing"} asset={asset} title={policy.title+(name?" — "+name:"")}/>;
 return <article className={"bzCertificate bzCertificateV2 bzCertificate-"+policy.id} data-provider={identity?provider:undefined} data-scene-layout={side?"side":"strip"} aria-label="Certificate design preview">
  <CertificateFrame variant={asset?.id||policy.id}/>
  <header className="bzCertBrand"><BuildzyLogo theme="royal" subtitle="BUILD · CUSTOMIZE · LAUNCH"/>{env!=="PROD"&&<strong>— {env}</strong>}</header>
  <div className="bzCertHeadingGrid">
   <CertificateMedal>{identity?<CertificateProviderMark kind={policy.id} id={provider} placement="medal"/>:<Symbol size={64}/>}</CertificateMedal>
   <div className="bzCertHeadingCopy"><h2>CERTIFICATE OF ACHIEVEMENT</h2><p>Design preview presented to</p><h3>{recipient}</h3>{name&&<div className="bzCertificateProvider">{identity?<CertificateProviderMark kind={policy.id} id={provider} placement="heading"/>:name}</div>}<p>{caption}{name?" · "+name:""}</p></div>
   {side&&scene}
  </div>
  <CertificateRibbon>{policy.title}</CertificateRibbon>
  {!side&&scene}
  <p className="bzCertStore">Store: {store}</p>
  <footer>DESIGN PREVIEW — NOT AN ISSUED CERTIFICATE {env!=="PROD"?" · "+env+" ENVIRONMENT":""}</footer>
 </article>;
}
