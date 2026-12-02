import React,{useEffect,useState} from "react";
import {Globe,Lock,ShieldCheck} from "lucide-react";
import {api,Field,Message,useAction} from "./ui";
import {feeText} from "./ExecutiveTools";
const merchantPath="/admin/custom-domains", executivePath="/owner/custom-domains";
function useDomainData(path){
 const [data,setData]=useState(null),a=useAction();
 async function load(){const next=await api(path);setData(next);return next;}
 useEffect(()=>{let live=true;const read=()=>api(path).then(d=>{if(live)setData(d);}).catch(e=>{if(live)a.setMessage(e.message);});read();const timer=setInterval(read,12000);return()=>{live=false;clearInterval(timer);};},[path]);
 function update(b){return a.run(async()=>{const next=await api(path,"PUT",b);setData(next);a.setMessage("Saved successfully.");});}
 return {data,update,a,load};
}
export function MerchantDomains({configure=false,onUnlock}){
 const {data,update,a}=useDomainData(merchantPath);
 const [method,setMethod]=useState(""),[reference,setReference]=useState(""),[hostname,setHostname]=useState("");
 const license=data?.license, unlocked=license?.status==="Approved", pending=license?.status==="Pending";
 const selected=data?.paymentMethods?.find(x=>x.kind===method)||data?.paymentMethods?.[0];
 const domain=data?.domain;
 const canPay=Number.isFinite(data?.fee)&&data.fee>0&&Boolean(selected)&&(data.routingReady||data.testMode);
 useEffect(()=>{if(data)onUnlock?.(unlocked);},[unlocked,!!data]);
 return <section className="panel domainPanel">
 <div className="domainHeading"><Globe size={27}/><div><h2>Custom Domain</h2><p>Connect your own domain to your storefront. Your Admin stays on Store Engine.</p></div></div>
 {!data?<p>Loading domain settings…</p>:!unlocked?<div className="domainPay">
 <div className="domainPrice"><Lock size={22}/><div><small>ONE-TIME ADD-ON · LOCKED</small><h3>{feeText(data.fee)}</h3><p>No monthly add-on fee. Your normal store plan still applies.</p></div></div>
 {pending?<p role="status">Payment verification pending · {feeText(license.fee)} · {license.label} · Reference: {license.reference}</p>:<>
 {license?.status==="Rejected"&&<p>Previous payment request was rejected. Please verify the transaction and submit again.</p>}
 {data.testMode?<p className="domainNotice">TEST MODE — Do not transfer real money. Enter a simulated transaction reference for Executive approval.</p>:!data.routingReady&&<p className="domainNotice">Domain infrastructure is not configured yet. Purchases are currently unavailable.</p>}
 {canPay?<form className="form" onSubmit={e=>{e.preventDefault();update({action:"Purchase",fee:data.fee,paymentMethod:selected.kind,paymentReference:reference.trim()});}}>
 <h3>{data.testMode?"Test one-time payment":"Pay one-time domain fee"}</h3>
 <p>Amount payable: <strong>{feeText(data.fee)}</strong> · No monthly add-on fee.</p>
 <label>Payment method<select value={selected.kind} onChange={e=>setMethod(e.target.value)}>{data.paymentMethods.map(p=><option key={p.kind} value={p.kind}>{p.label}</option>)}</select></label>
 {!data.testMode&&<div className="planPaymentInstructions">{selected.kind==="card"?<a className="secondary" href={selected.checkoutUrl} target="_blank" rel="noopener noreferrer">Open secure payment page</a>:<p><strong>{selected.accountName}</strong><span>{selected.accountNumber}</span></p>}{selected.instructions&&<p>{selected.instructions}</p>}</div>}
 <Field label="Transaction reference" required minLength={4} maxLength={120} value={reference} onChange={e=>setReference(e.target.value)}/>
 <button className="cta" disabled={a.busy}>{data.testMode?"Submit test payment for approval":"Submit payment for Executive verification"}</button>
 <small>Never enter card details or CVV. Only Executive can approve the payment.</small>
 </form>:<div className="domainNotice" role="status"><strong>Payment not available yet</strong><p>{!data.routingReady&&!data.testMode?"Custom domain infrastructure is not ready. Do not transfer money.":!(Number.isFinite(data.fee)&&data.fee>0)?"Executive must publish a positive one-time domain fee in Custom domains.":!selected?"Executive must enable a platform payment method in Payment methods.":"Refresh to retrieve the current payment options."}</p></div>}
 </>}
 </div>:<>
 <p className="domainUnlocked"><ShieldCheck size={19}/> Unlocked · One-time payment {feeText(license.fee)} · No renewal fee</p>
 {!configure?<p>Open Domain Configuration in the left menu to connect your domain.</p>:domain?<div className="form">
 <h3>{domain.hostname}</h3><p>Status: {domain.status==="Active"?"Connected":"Awaiting DNS / SSL verification"}</p>
 {domain.status==="Active"?<a className="cta" href={"https://"+domain.hostname} target="_blank" rel="noopener noreferrer">Open custom domain ↗</a>:<>
 <p>Add these DNS records with your domain provider. The CNAME must be DNS-only during initial validation.</p>
 <div className="domainRecord"><b>CNAME</b><code>{domain.hostname}</code><code>{data.dnsTarget||"Target not configured — contact Executive"}</code></div>
 <div className="domainRecord"><b>TXT</b><code>{"_storeengine."+domain.hostname}</code><code>{domain.verificationToken}</code></div>
 <p>Executive will register your hostname in Cloudflare and verify its DNS and SSL before activation.</p></>}
 <small>Contact Executive to disconnect or change the hostname. Your paid unlock is retained.</small>
 </div>:<form className="form" onSubmit={e=>{e.preventDefault();update({action:"Configure",hostname});}}>
 <Field label="Custom subdomain" placeholder="www.yourshop.com" required maxLength={253} value={hostname} onChange={e=>setHostname(e.target.value)}/>
 <small>Use www or shop subdomain. Root/apex domains are not supported in this first version.</small>
 <button className="cta" disabled={a.busy}>Save domain & generate DNS records</button>
 </form>}
 </>}
 <Message text={a.message}/></section>;
}
export function ExecutiveDomains(){
 const {data,update,a}=useDomainData(executivePath);
 const [fee,setFee]=useState("");
 useEffect(()=>{if(data?.fee!=null)setFee(String(data.fee));},[data?.fee]);
 return <section className="panel domainPanel"><h2>Custom Domain · One-time Add-on</h2>
 <form className="form" onSubmit={e=>{e.preventDefault();update({action:"Price",fee:Number(fee)});}}>
 <Field label="One-time unlock fee (PKR)" type="number" min=".01" max="10000000" step=".01" required value={fee} onChange={e=>setFee(e.target.value)}/>
 <button className="cta" disabled={a.busy}>Publish one-time fee</button>
 </form>
 <p>Uses your existing platform Payment Methods. Pricing changes affect new requests only.</p>
 {data?.testMode&&<p className="domainNotice">TEST MODE — Admin can submit a simulated payment even without configured bank or wallet accounts. Do not transfer real money.</p>}
 <p className="domainNotice">Cloudflare routing: {data?.routingReady?"Configured (verify each hostname)":"Not configured"}. CNAME target: {data?.dnsTarget||"Not set"}.</p>
 <h3>Merchant payment & domain requests</h3>
 {data?.stores?.map(s=><article className="domainRequest" key={s.id}>
 <h3>{s.name}</h3><p>{s.license.status} · {feeText(s.license.fee)} · {s.license.label}</p><p>Transaction reference: <code>{s.license.reference}</code></p>
 {s.license.status==="Pending"&&<div className="domainButtons">
 <button className="cta" disabled={a.busy} onClick={()=>window.confirm(data.testMode?"Approve this simulated test payment? No real money should have been transferred.":"Confirm you received this exact one-time payment?")&&update({action:"Approve",shopId:s.id,requestId:s.license.requestId,confirmPayment:true})}>Verify payment & unlock</button>
 <button className="secondary" disabled={a.busy} onClick={()=>update({action:"Reject",shopId:s.id,requestId:s.license.requestId})}>Reject</button></div>}
 {s.domain&&<><p>{s.domain.hostname} · {s.domain.status}</p><small>Register this hostname in the configured Cloudflare SaaS zone. Ensure its SSL is active and the merchant has added both DNS records.</small>
 <div className="domainButtons">{s.domain.status==="Pending"&&<button className="cta" disabled={a.busy||!data.routingReady} onClick={()=>update({action:"Activate",shopId:s.id,requestId:s.domain.requestId})}>Verify DNS & SSL, activate</button>}
 <button className="secondary" disabled={a.busy} onClick={()=>window.confirm("Disconnect this domain? Remove its Cloudflare custom hostname separately. The paid license remains unlocked.")&&update({action:"Disconnect",shopId:s.id,requestId:s.domain.requestId})}>Disconnect domain</button></div></>}
 </article>)}
 {data&&!data.stores.length&&<p>No requests yet.</p>}<Message text={a.message}/></section>;
}
