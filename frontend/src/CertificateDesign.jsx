import {certificateQrMatrix} from "../../checkout-service/certificateQr.mjs";
import {certificateLocale,issuedCertificateLocale,defaultCertificateLanguage} from "../../checkout-service/certificateLocales.mjs";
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
export default function CertificateDesign({policy,provider="",recipient="Sample recipient",store="Sample store",environment="DEV",language=defaultCertificateLanguage,documentRecord=null}){
 const issued=!!documentRecord;
 const qr=issued&&documentRecord.verificationUrl?certificateQrMatrix(documentRecord.verificationUrl):null;
 const locale=issued?issuedCertificateLocale(language):certificateLocale(language);
 if(issued&&(documentRecord.language!==language||documentRecord.policyId!==policy.id||documentRecord.provider!==provider||documentRecord.recipient!==recipient||documentRecord.store!==store||documentRecord.environment!==environment||!documentRecord.id||!documentRecord.issuedAt))throw Error("Invalid certificate document record");
 const [Symbol]=styles[policy.id]||[Award];
 const caption=locale.captions[policy.id]||locale.achievement;
 const localizedTitle=locale.titles[policy.id]||policy.title;
 const identity=providerIdentity(policy.id,provider);
 const name=identity?.[0]||provider;
 const env=["DEV","QA","PROD"].includes(environment)?environment:"UNVERIFIED";
 const asset=certificateSceneAsset(policy.id,provider);
 const side=asset?.layout==="side";
 const scene=<CertificateApprovedScene key={asset?.id||"missing"} asset={asset} title={localizedTitle+(name?" — "+name:"")}/>;
 return <article className={"bzCertificate bzCertificateV2 bzCertificate-"+policy.id} data-provider={identity?provider:undefined} data-scene-layout={side?"side":"strip"} lang={locale.language} dir={locale.dir} aria-label={issued?locale.heading:locale.previewLabel}>
  <CertificateFrame variant={asset?.id||policy.id}/>
  <header className="bzCertBrand"><BuildzyLogo theme="royal" subtitle={locale.tagline}/>{env!=="PROD"&&<strong>— {env}</strong>}</header>
  <div className="bzCertHeadingGrid">
   <CertificateMedal>{identity?<CertificateProviderMark kind={policy.id} id={provider} placement="medal"/>:<Symbol size={64}/>}</CertificateMedal>
   <div className="bzCertHeadingCopy"><h2>{locale.heading}</h2><p>{issued?locale.awardedTo:locale.presentedTo}</p><h3><bdi>{recipient}</bdi></h3>{name&&<div className="bzCertificateProvider">{identity?<CertificateProviderMark kind={policy.id} id={provider} placement="heading"/>:<bdi>{name}</bdi>}</div>}<p>{caption}{name&&<> · <bdi>{name}</bdi></>}</p></div>
   {side&&scene}
  </div>
  <CertificateRibbon>{localizedTitle}</CertificateRibbon>
  {!side&&scene}
  <p className="bzCertStore">{locale.store}: <bdi>{store}</bdi></p>
  {issued&&<div className="bzCertIssuedDetails"><p>{locale.issuedBy}</p><p>{locale.certificateId}: <bdi dir="ltr">{documentRecord.id}</bdi></p><p>{locale.issueDate}: <bdi>{new Intl.DateTimeFormat(language,{dateStyle:"long",timeZone:"UTC"}).format(new Date(documentRecord.issuedAt))}</bdi></p><small>{locale.endorsementNotice}</small>{qr&&<a className="bzCertVerificationQr" href={documentRecord.verificationUrl} target="_blank" rel="noopener noreferrer" aria-label="Verify certificate ID"><svg viewBox="0 0 49 49" role="img" aria-label="Certificate verification QR code" shapeRendering="crispEdges"><rect width="49" height="49" fill="white"/><path fill="#111" d={qr.flatMap((row,y)=>row.map((v,x)=>v?"M"+(x+4)+" "+(y+4)+"h1v1h-1z":"")).join("")}/></svg><span>Verify ID</span></a>}</div>}
  <footer>{issued?(env!=="PROD"?locale.testNotice:locale.issuedBy):locale.previewNotice}{env!=="PROD"&&<> · <bdi>{env}</bdi> {locale.environment}</>}</footer>
 </article>;
}
