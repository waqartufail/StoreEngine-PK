import {CertificateFrame,CertificateMedal,CertificateRibbon} from "./CertificateArtwork";
import {CertificateProviderMark,CertificateProviderArtwork,providerIdentity} from "./CertificateProviderArtwork";
import React from "react";
import BuildzyLogo from "./BuildzyLogo";
import {Package,LayoutDashboard,ClipboardList,Users,Palette,ShoppingCart,Search,Megaphone,Truck,CreditCard,ChartNoAxesCombined,Globe,Code,Store,Award} from "lucide-react";
import "./certificateDesign.css";
const styles={home:[LayoutDashboard,"Workspace"],products:[Package,"Product catalog • Inventory"],sales:[ClipboardList,"Orders • Customers • CRM"],customers:[Users,"Customer relationships"],design:[Palette,"Launch Studio • Store Designer"],channels:[ShoppingCart,"Commerce integration"],seo:[Search,"Search optimization"],marketing:[Megaphone,"Campaigns • Growth"],shipping:[Truck,"Shipping • Tax"],payments:[CreditCard,"Payment integration"],analytics:[ChartNoAxesCombined,"Analytics • Reporting"],domains:[Globe,"Custom domain • Deployment"],developers:[Code,"API • SDK • Webhooks"],settings:[Store,"Store configuration"]};
const providers={amazon:"Amazon",tiktok:"TikTok Shop",meta:"Facebook & Instagram",google:"Google Merchant Center",ebay:"eBay",daraz:"Daraz",safepay:"Safepay",jazzcash:"JazzCash",easypaisa:"Easypaisa",stripe:"Stripe",paypal:"PayPal",adyen:"Adyen",razorpay:"Razorpay",paytabs:"PayTabs",payu:"PayU",cashfree:"Cashfree",telr:"Telr",hyperpay:"HyperPay",moyasar:"Moyasar"};
// This renderer is a preview until a trusted certificate registry issues records.
export default function CertificateDesign({policy,provider="",recipient="Sample recipient",store="Sample store",environment="DEV"}){
 const [Symbol,caption]=styles[policy.id]||[Award,"Achievement"];
 const identity=providerIdentity(policy.id,provider);
 const name=identity?.[0]||providers[provider]||provider;
 const env=["DEV","QA","PROD"].includes(environment)?environment:"UNVERIFIED";
 return <article className={"bzCertificate bzCertificateV2 bzCertificate-"+policy.id} data-provider={identity?provider:undefined} aria-label="Certificate design preview"><CertificateFrame variant={provider||policy.id}/><header><BuildzyLogo theme="royal" subtitle="BUILD · CUSTOMIZE · LAUNCH"/><strong>{env!=="PROD"?"— "+env:""}</strong></header><CertificateMedal>{identity?<CertificateProviderMark kind={policy.id} id={provider}/>:<Symbol size={64}/>}</CertificateMedal><main><h2>CERTIFICATE OF ACHIEVEMENT</h2><p>Design preview presented to</p><h3>{recipient}</h3>{name&&<div className="bzCertificateProvider">{identity?<CertificateProviderMark kind={policy.id} id={provider}/>:name}</div>}<CertificateRibbon>{policy.title}</CertificateRibbon><p>{caption}{name?" · "+name:""}</p>{identity?<CertificateProviderArtwork kind={policy.id} id={provider}/>:<div className="bzCertificateArtwork" aria-hidden="true"><Symbol size={96}/><Award size={55}/></div>}<p>Store: {store}</p></main><footer>DESIGN PREVIEW — NOT AN ISSUED CERTIFICATE {env!=="PROD"?" · "+env+" ENVIRONMENT":""}</footer></article>;
}
