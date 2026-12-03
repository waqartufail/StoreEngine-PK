import React,{useEffect,useState} from "react";
import {Globe,Lock,ShieldCheck} from "lucide-react";
import {api,Field,Message,useAction} from "./ui";
import {feeText} from "./ExecutiveTools";
const merchantPath="/admin/custom-domains", executivePath="/owner/custom-domains";
function useDomainData(path){
 const [data,setData]=useState(null),a=useAction();
 async function load(){const next=await api(path);setData(next);return next;}
 useEffect(()=>{let live=true;const read=()=>api(path).then(d=>{if(live)setData(d);}).catch(e=>{if(live)a.setMessage(e.message);});read();const timer=setInterval(read,12000);return()=>{live=false;clearInterval(timer);};},[path]);
 function update(b){return a.run(async()=>{const next=await api(path,"PUT",b);setData(next);a.setMessage(b.action==="Connect"?(next.domain?.status==="Active"?"Domain connected successfully.":"Hostname registered. SSL is pending; check again after propagation."):"Saved successfully.");});}
 return {data,update,a,load};
}
export function MerchantDomains({configure=false,onUnlock}){
 const {data,update,a}=useDomainData(merchantPath);
 const [method,setMethod]=useState(""),[reference,setReference]=useState(""),[hostname,setHostname]=useState(""),[editing,setEditing]=useState(false);
 const license=data?.license, unlocked=license?.status==="Approved", pending=license?.status==="Pending";
 const selected=data?.paymentMethods?.find(x=>x.kind===method)||data?.paymentMethods?.[0];
 const domain=data?.domain;
 const canPay=Number.isFinite(data?.fee)&&data.fee>0&&Boolean(selected)&&data.routingReady;
 useEffect(()=>{if(data)onUnlock?.(unlocked);},[unlocked,!!data]);
 useEffect(()=>{setEditing(false);setHostname(domain?.hostname||"");},[domain?.requestId]);
 return <section className="panel domainPanel">
 <div className="domainHeading"><Globe size={27}/><div><h2>Custom Domain</h2><p>Connect your own domain to your storefront. Your Admin stays on Store Engine.</p></div></div>
 {!data?<p>Loading domain settings…</p>:!unlocked?<div className="domainPay">
 <div className="domainPrice"><Lock size={22}/><div><small>ONE-TIME ADD-ON · LOCKED</small><h3>{feeText(data.fee)}</h3><p>No monthly add-on fee. Your normal store plan still applies.</p></div></div>
 {pending?<p role="status">Payment verification pending · {feeText(license.fee)} · {license.label} · Reference: {license.reference}</p>:<>
 {license?.status==="Rejected"&&<p>Previous payment request was rejected. Please verify the transaction and submit again.</p>}
 {!data.routingReady&&<p className="domainNotice">Domain infrastructure is not configured yet. Purchases are currently unavailable.</p>}
 {canPay?<form className="form" onSubmit={e=>{e.preventDefault();update({action:"Purchase",fee:data.fee,paymentMethod:selected.kind,paymentReference:reference.trim()});}}>
 <h3>Pay one-time domain fee</h3>
 <p>Amount payable: <strong>{feeText(data.fee)}</strong> · No monthly add-on fee.</p>
 <label>Payment method<select value={selected.kind} onChange={e=>setMethod(e.target.value)}>{data.paymentMethods.map(p=><option key={p.kind} value={p.kind}>{p.label}</option>)}</select></label>
 {<div className="planPaymentInstructions">{(selected.kind==="card"||selected.type==="hosted")?<a className="secondary" href={selected.checkoutUrl} target="_blank" rel="noopener noreferrer">Open secure payment page</a>:<p><strong>{selected.accountName}</strong><span>{selected.accountNumber}</span></p>}{selected.instructions&&<p>{selected.instructions}</p>}</div>}
 <Field label="Transaction reference" required minLength={4} maxLength={120} value={reference} onChange={e=>setReference(e.target.value)}/>
 <button className="cta" disabled={a.busy}>Submit payment for Executive verification</button>
 <small>Never enter card details or CVV. Only Executive can approve the payment.</small>
 </form>:<div className="domainNotice" role="status"><strong>Payment not available yet</strong><p>{!data.routingReady?"Custom domain infrastructure is not ready. Do not transfer money.":!(Number.isFinite(data.fee)&&data.fee>0)?"Executive must publish a positive one-time domain fee in Custom domains.":!selected?"Executive must enable a platform payment method in Payment Gateways.":"Refresh to retrieve the current payment options."}</p></div>}
 </>}
 </div>:<>
 <p className="domainUnlocked"><ShieldCheck size={19}/> Unlocked · One-time payment {feeText(license.fee)} · No renewal fee</p>
 {!configure?<p>Open Domain Configuration in the left menu to connect your domain.</p>:domain?<div className="form">
 <h3>{domain.hostname}</h3><p>Status: {domain.status==="Active"?"Connected":"Awaiting DNS / SSL verification"}</p>
 {domain.status==="Active"?<a className="cta" href={"https://"+domain.hostname} target="_blank" rel="noopener noreferrer">Open custom domain ↗</a>:<>
 <p>Add these DNS records with your domain provider. The CNAME must be DNS-only during initial validation.</p>
 <div className="domainRecord"><b>CNAME</b><code>{domain.hostname}</code><code>{data.dnsTarget||"Target not configured — contact Executive"}</code></div>
 <div className="domainRecord"><b>TXT</b><code>{"_storeengine."+domain.hostname}</code><code>{domain.verificationToken}</code></div>
 <p>After adding both records, click Connect domain. Buildzy will verify ownership, register the hostname and check SSL. If SSL is pending, use the same button again.</p><button type="button" className="cta" disabled={a.busy||!data.routingReady} onClick={()=>update({action:"Connect",requestId:domain.requestId})}>{domain.cloudflareId?"Check DNS & SSL / activate":"Connect domain"}</button>{!data.routingReady&&<p className="domainNotice">Platform hosting setup is incomplete. Contact Executive once; no per-store manual activation is required after setup.</p>}</>}
 <small>Your one-time paid unlock is retained when you change the hostname.</small>
 <button type="button" className="secondary" disabled={a.busy} onClick={()=>{setHostname(domain.hostname);setEditing(!editing);}}>{editing?"Cancel edit":"Update domain name"}</button>
 {editing&&<form className="form" onSubmit={e=>{e.preventDefault();if(window.confirm("Change the hostname? The old domain will stop serving this store immediately. The new domain requires fresh DNS and SSL verification. Your paid license remains unlocked."))update({action:"UpdateHostname",hostname,requestId:domain.requestId});}}>
 <Field label="New custom hostname" required maxLength={253} value={hostname} onChange={e=>setHostname(e.target.value)}/>
 <small>Add the new DNS records, then connect the domain here. The existing Store Engine link remains available.</small>
 <button className="cta" disabled={a.busy||hostname.trim().toLowerCase().replace(/\.$/,"")===domain.hostname}>Save updated hostname</button>
 </form>}
 </div>:<form className="form" onSubmit={e=>{e.preventDefault();update({action:"Configure",hostname});}}>
 <Field label="Custom subdomain" placeholder="www.yourshop.com" required maxLength={253} value={hostname} onChange={e=>setHostname(e.target.value)}/>
 <small>Use www or shop subdomain. Root/apex domains are not supported in this first version.</small>
 <button className="cta" disabled={a.busy}>Continue · generate DNS records</button>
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
 <p className="domainNotice">Cloudflare routing: {data?.routingReady?"Configured (verify each hostname)":"Not configured"}. CNAME target: {data?.dnsTarget||"Not set"}. {!data?.routingReady&&"Domain activation and new purchases are blocked until platform infrastructure is configured."}</p>
 <h3>Merchant payment & domain requests</h3>
 {data?.stores?.map(s=><article className="domainRequest" key={s.id}>
 <h3>{s.name}</h3><p>{s.license.status} · {feeText(s.license.fee)} · {s.license.label}</p><p>Transaction reference: <code>{s.license.reference}</code></p>
 {s.license.method==="domain-test"&&<p className="domainNotice">Historical simulated payment — not proof of funds. {s.license.status==="Pending"?"Reject this request and ask the merchant to submit a real payment.":"Existing records are retained for review; no new simulated payments are accepted."}</p>}
 {s.license.status==="Pending"&&<div className="domainButtons">
 <button className="cta" disabled={a.busy||s.license.method==="domain-test"} onClick={()=>window.confirm("Confirm you received this exact one-time payment?")&&update({action:"Approve",shopId:s.id,requestId:s.license.requestId,confirmPayment:true})}>Verify payment & unlock</button>
 <button className="secondary" disabled={a.busy} onClick={()=>update({action:"Reject",shopId:s.id,requestId:s.license.requestId})}>Reject</button></div>}
 {s.domain&&<><p><strong>{s.domain.hostname}</strong> · {s.domain.status}</p>
 {s.domain.status==="Pending"&&<section className="domainNotice" aria-label="Executive domain verification checklist">
 <h4>Executive setup checklist — {s.domain.hostname}</h4>
 <ul>
 {!data.routingReady&&<><li>One-time platform setup: add a platform-owned DNS zone in Cloudflare and enable Cloudflare for SaaS. Use a separate SaaS zone for each environment to avoid sending QA traffic to MAIN.</li>
 <li>In that zone, create a proxied originless AAAA record (100::), set it as the SaaS fallback origin, and configure the SaaS Worker route per the official guide. Create a proxied customer CNAME target.</li>
 <li>Open the correct Worker → Settings → Variables and Secrets. Set the following missing or invalid bindings: <ul>{(data.setup?.missing||["CUSTOM_DOMAIN_API_HOST","CUSTOM_DOMAIN_TARGET","CUSTOM_DOMAIN_ZONE_ID","CUSTOM_DOMAIN_TEMPLATE_URL","CUSTOM_DOMAIN_TOKEN"]).map(name=><li key={name}><code>{name}</code> — {({CUSTOM_DOMAIN_API_HOST:"canonical environment Worker hostname, without https://",CUSTOM_DOMAIN_TARGET:"platform-owned SaaS CNAME target, hostname only",CUSTOM_DOMAIN_ZONE_ID:"ID of the environment SaaS zone",CUSTOM_DOMAIN_TEMPLATE_URL:"HTTPS environment Pages URL ending /domain-storefront.html",CUSTOM_DOMAIN_TOKEN:"zone-scoped SSL and Certificates Write API token, saved as Secret"})[name]}</li>)}</ul></li>
 <li>Save/deploy the Worker settings and refresh this panel. Persist non-secret bindings in the environment Wrangler configuration to prevent later deploys from removing them.</li></>}
 <li>Merchant can now register <strong>{s.domain.hostname}</strong> directly using Connect domain after adding DNS records. Manual registration is only a fallback.</li>
 <li>Ask this merchant to add the exact DNS records below at their authoritative DNS provider (customer CNAME must be DNS-only).</li>
 <li>Complete any additional ownership or certificate validation records shown by Cloudflare. Wait until both hostname and SSL status are Active.</li>
 <li>Merchant can check DNS and SSL and activate directly. Executive controls below remain available as a fallback.</li>
 </ul>
 <div className="domainRecord"><b>CNAME</b><code>{s.domain.hostname}</code><code>{data.dnsTarget||"Not configured — complete platform setup first"}</code></div>
 <div className="domainRecord"><b>TXT</b><code>{"_storeengine."+s.domain.hostname}</code><code>{s.domain.verificationToken}</code></div>
 <p><strong>{!data.routingReady?"Verify disabled — complete the missing Worker bindings first.":s.domain.checkedAt?"Readiness check passed — activation will recheck DNS and SSL.":"Verify disabled — complete setup and run the DNS & SSL readiness check."}</strong></p>
 <a href="https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/start/advanced-settings/worker-as-origin/" target="_blank" rel="noopener noreferrer">Cloudflare Worker fallback setup</a>
 </section>}
 <div className="domainButtons">{s.domain.status==="Pending"&&<><button className="secondary" disabled={a.busy||!data.routingReady} onClick={()=>update({action:"Check",shopId:s.id,requestId:s.domain.requestId})}>Check DNS & SSL readiness</button><button className="cta" disabled={a.busy||!data.routingReady||!s.domain.checkedAt} onClick={()=>update({action:"Activate",shopId:s.id,requestId:s.domain.requestId})}>Verify DNS & SSL, activate</button></>}
 <button className="secondary" disabled={a.busy} onClick={()=>window.confirm("Disconnect this domain? Remove its Cloudflare custom hostname separately. The paid license remains unlocked.")&&update({action:"Disconnect",shopId:s.id,requestId:s.domain.requestId})}>Disconnect domain</button></div></>}
 {!!s.retiredDomains?.length&&<section className="domainNotice"><h4>Previous hostnames — Cloudflare cleanup required</h4>{s.retiredDomains.map(old=><div key={old.requestId}><p><strong>{old.hostname}</strong> — no longer routes to this store.</p><p>Remove the old Custom Hostname from the correct Cloudflare SaaS zone and ask the merchant to remove its obsolete CNAME/TXT records. Do not delete the platform zone or active hostname.</p><button type="button" className="secondary" disabled={a.busy} onClick={()=>window.confirm("Confirm that the old custom hostname has been removed from Cloudflare and its obsolete DNS records have been addressed.")&&update({action:"ConfirmCleanup",shopId:s.id,requestId:old.requestId,confirmCleanup:true})}>Confirm old hostname cleanup</button></div>)}</section>}
 </article>)}
 {data&&!data.stores.length&&<p>No requests yet.</p>}<Message text={a.message}/></section>;
}
