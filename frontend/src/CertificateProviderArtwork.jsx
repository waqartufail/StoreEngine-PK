import React from "react";
import ChannelIcon from "./ChannelIcon";
import socialPaths from "./socialIcons.json";
import {paymentCertificateLogos,paymentCertificateLogo} from "./paymentCertificateLogos.mjs";
import {Package,ShoppingBag,Smartphone,Video,Camera,Globe,RefreshCw,Barcode,Truck,ShieldCheck,CreditCard,Wallet,Lock,Building2,Receipt,CheckCircle,Link2,ShoppingCart} from "lucide-react";
const channels={
amazon:["Amazon","#ff9900",Package,Truck,"Inventory • Fulfillment"],
tiktok:["TikTok Shop","#fe2c55",Video,ShoppingBag,"Social commerce"],
facebook:["Facebook","#1877f2",ShoppingBag,ShoppingCart,"Catalog • Website checkout"],
instagram:["Instagram","#df397c",Camera,ShoppingBag,"Social catalog • Shopping"],
google:["Google Merchant Center","#4285f4",ShoppingBag,Barcode,"Product feeds • Catalog"],
ebay:["eBay","#0064d2",Barcode,Package,"Listings • Inventory"],
daraz:["Daraz","#f85606",ShoppingBag,Truck,"Marketplace • Fulfillment"]
};
const payments={
safepay:["Safepay","#6643d8",ShieldCheck,CreditCard,"Secure checkout"],
jazzcash:["JazzCash","#d9252c",Smartphone,Wallet,"Mobile payments"],
easypaisa:["Easypaisa","#009c43",Wallet,Smartphone,"Digital wallet"],
stripe:["Stripe","#635bff",CreditCard,Receipt,"Card processing"],
paypal:["PayPal","#003087",Wallet,Globe,"Digital payments"],
adyen:["Adyen","#0abf53",CreditCard,Globe,"Payment processing"],
razorpay:["Razorpay","#2463eb",CreditCard,Smartphone,"Online payments"],
paytabs:["PayTabs","#6e3f9c",CreditCard,Lock,"Payment gateway"],
payu:["PayU","#75a800",Wallet,CheckCircle,"Online payments"],
cashfree:["Cashfree","#6936d3",Receipt,Wallet,"Payment processing"],
telr:["Telr","#008b80",CreditCard,Globe,"Payment gateway"],
hyperpay:["HyperPay","#6235a5",CreditCard,ShieldCheck,"Payment gateway"],
moyasar:["Moyasar","#286cb4",CreditCard,Receipt,"Online payments"]
};
export const certificateProviderIds={channels:Object.keys(channels),payments:Object.keys(paymentCertificateLogos)};
if(certificateProviderIds.payments.some(id=>!Object.hasOwn(payments,id))||Object.keys(payments).length!==certificateProviderIds.payments.length)throw Error("CERT-08: provider identity and logo mapping mismatch.");
export function certificateProviderLogo(kind,id){return kind==="payments"?paymentCertificateLogo(id):null;}
export function providerIdentity(kind,id){
 const catalog=kind==="channels"?channels:kind==="payments"?payments:null;
 return catalog&&Object.hasOwn(catalog,id)?catalog[id]:null;
}
// Existing local channel marks are brand-inspired, not official licensed assets.
// Payment identities use readable brand-name typography with original decorative icons.
export function CertificateProviderMark({kind,id}){
 const identity=providerIdentity(kind,id);if(!identity)return null;
 const [name,color,Icon]=identity;
 return <span className="bzCertProviderMark" style={{"--provider-color":color}}>{kind==="channels"?(["facebook","instagram"].includes(id)?<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill={color} d={socialPaths[id]}/></svg>:<ChannelIcon channel={id}/>):<Icon size={30} aria-hidden="true"/>}<span>{name}</span></span>;
}
export function CertificateProviderArtwork({kind,id}){
 const identity=providerIdentity(kind,id);if(!identity)return null;
 const [name,color,First,Second,caption]=identity;
 return <div className={"bzCertProviderScene bzCertScene-"+kind} style={{"--provider-color":color}} aria-label={name+" "+caption}><div className="bzCertSceneNode"><First size={54}/></div><div className="bzCertSceneLink"><RefreshCw size={30}/><span>{caption}</span></div><div className="bzCertSceneNode"><Second size={54}/></div></div>;
}
