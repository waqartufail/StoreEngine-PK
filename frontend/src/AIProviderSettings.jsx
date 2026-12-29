import React,{useEffect,useState} from "react";
import {api,Message,useAction} from "./ui";
import "./aiProviderSettings.css";

const path="/owner/ai-provider";
export default function AIProviderSettings(){
 const a=useAction(),[d,D]=useState(null),[result,setResult]=useState(null);
 const load=async()=>D(await api(path));
 useEffect(()=>{a.run(load);},[]);
 const probe=(operation,label,provider)=>{
  if(!confirm("Run one synthetic "+label+" test? It uses provider quota and may incur charges."))return;
  const slot=provider||operation;
  a.run(async()=>{
   setResult({operation:slot,text:"Testing…"});
   try{
    const response=await api(path,"POST",{operation,confirm:true,...(provider?{provider}:{})});
    D(response);
    setResult({operation:slot,text:"Connection: "+response.probe});
   }catch(e){
    setResult({operation:slot,text:"Connection failed: "+e.message});
    await load();
   }
  });
 };
 const blocked=a.busy||d?.used>=d?.platformLimit;
 const status=operation=>result?.operation===operation?<p role="status">{result.text}</p>:null;
 return <section className="panel form">
  <h2>AI provider configuration and diagnostics</h2>
  <Message text={a.message}/>
  <button type="button" disabled={a.busy} onClick={()=>a.run(load)}>Refresh status</button>
  {d&&<>
   <p>Daily tenant quota: {d.tenantLimit} · Platform usage: {d.used}/{d.platformLimit}</p>
   {Array.isArray(d.designProviders)&&<>
    <h3>Buildzy Design provider pool</h3>
    <p>Configured free-tier providers are tried automatically. Credentials alone do not verify that an account is on its free tier. Paid OpenAI is disabled unless explicitly enabled on this Worker.</p>
    <p>Provider results below are recent for this Worker instance; diagnostics are available in Worker logs. No store prompts, screenshots or credentials are shown.</p>
    <ul className="bzAIProviderList" aria-label="Buildzy Design providers" role="list">{d.designProviders.map(p=><li className="bzAIProviderRow" key={p.id}>
     <div className="bzAIProviderDetails">
      <strong>{p.label}</strong>
      <span className="bzAIProviderMeta">{p.vision?"Text & screenshots":"Text only"} · {p.configured?"Configured":p.paid?"Disabled":p.secret?"Missing API key":"Missing Workers AI binding"}</span>
      {!p.configured&&!p.paid&&p.secret&&<code>{p.secret}</code>}
      {p.last&&<small>Last test or request: {p.last.outcome}</small>}
      {p.coolingDown&&<small>Temporarily paused</small>}
      {status(p.id)}
     </div>
     {p.configured&&<button className="bzAIProviderTest" type="button" disabled={blocked} onClick={()=>probe("probe-design-pool",p.label,p.id)}>Test {p.label}</button>}
    </li>)}</ul>
   </>}
   {d.designProvider==="OpenAI"&&<>
    <h3>Buildzy Design with OpenAI</h3>
    <p>Used by Launch Studio → Buildzy AI. This connection does not require Workers AI, AI_CENTER_ENABLED, or AI_CENTER_MODEL.</p>
    <p>Model: {d.designModel}. {d.designConfigured?"API key detected. Run the test to verify OpenAI accepts it.":"API key not detected. Deploy BUILDZY_OPENAI_API_KEY as a secret on this environment’s Cloudflare API Worker. Never enter the key here or in chat."}</p>
    <button type="button" disabled={blocked||!d.designConfigured} onClick={()=>probe("probe-design","OpenAI Design")}>Test OpenAI Design connection</button>
    {status("probe-design")}
   </>}
   <h3>Buildzy Help Assistant</h3>
   <p>Guidance model: {d.helpConfigured===undefined?"Not reported by this deployment":d.helpConfigured?d.helpModel:"Not configured"}</p>
   <button type="button" disabled={blocked||!d.helpConfigured} onClick={()=>probe("probe-help","Help Assistant")}>Test Help AI connection</button>
   {status("probe-help")}
   <h3>Merchant AI Center (Cloudflare Workers AI)</h3>
   <p>AI_CENTER_ENABLED and AI_CENTER_MODEL apply to the Merchant AI Center only. Merchant features require separate opt-in.</p>
   <p>Binding: {d.binding?"Available":"Missing"} · Activation: {d.enabled?"Enabled":"Disabled"} · Configuration: {d.configured?"Ready":"Not configured"}</p>
   <p>Model: {d.model||"Not set"}</p>
   <button type="button" disabled={blocked||!d.configured} onClick={()=>probe("probe","Merchant AI Center")}>Test Merchant AI Center connection</button>
   {status("probe")}
  </>}
 </section>;
}
