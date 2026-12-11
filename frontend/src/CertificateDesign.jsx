import {certificateLocale,defaultCertificateLanguage} from "../../checkout-service/certificateLocales.mjs";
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
export default function CertificateDesign({policy,provider="",recipient="Sample recipient",store="Sample store",environment="DEV",language=defaultCertificateLanguage}){
 const locale=certificateLocale(language);
 const [Symbol]=styles[policy.id]||[Award];
 const caption=locale.captions[policy.id]||locale.achievement;
 const localizedTitle=locale.titles[policy.id]||policy.title;
 const identity=providerIdentity(policy.id,provider);
 const name=identity?.[0]||provider;
 const env=["DEV","QA","PROD"].includes(environment)?environment:"UNVERIFIED";
 const asset=certificateSceneAsset(policy.id,provider);
 const side=asset?.layout==="side";
 const scene=<CertificateApprovedScene key={asset?.id||"missing"} asset={asset} title={localizedTitle+(name?" — "+name:"")}/>;
 return <article className={"bzCertificate bzCertificateV2 bzCertificate-"+policy.id} data-provider={identity?provider:undefined} data-scene-layout={side?"side":"strip"} lang={locale.language} dir={locale.dir} aria-label={locale.previewLabel}>
  <CertificateFrame variant={asset?.id||policy.id}/>
  <header className="bzCertBrand"><BuildzyLogo theme="royal" subtitle={locale.tagline}/>{env!=="PROD"&&<strong>— {env}</strong>}</header>
  <div className="bzCertHeadingGrid">
   <CertificateMedal>{identity?<CertificateProviderMark kind={policy.id} id={provider} placement="medal"/>:<Symbol size={64}/>}</CertificateMedal>
   <div className="bzCertHeadingCopy"><h2>{locale.heading}</h2><p>{locale.presentedTo}</p><h3><bdi>{recipient}</bdi></h3>{name&&<div className="bzCertificateProvider">{identity?<CertificateProviderMark kind={policy.id} id={provider} placement="heading"/>:<bdi>{name}</bdi>}</div>}<p>{caption}{name&&<> · <bdi>{name}</bdi></>}</p></div>
   {side&&scene}
  </div>
  <CertificateRibbon>{localizedTitle}</CertificateRibbon>
  {!side&&scene}
  <p className="bzCertStore">{locale.store}: <bdi>{store}</bdi></p>
  <footer>{locale.previewNotice}{env!=="PROD"&&<> · <bdi>{env}</bdi> {locale.environment}</>}</footer>
 </article>;
}
