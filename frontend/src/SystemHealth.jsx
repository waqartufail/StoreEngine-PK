import {visiblePoll} from "../local/polling.mjs";
import React,{useEffect,useState} from "react";
import {Activity,RefreshCw,Code2,ClipboardCheck,Server,CheckCircle2,XCircle} from "lucide-react";
import {api} from "./ui";
export default function SystemHealth(){
 const [data,setData]=useState(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 useEffect(()=>{let active=true,pending=false;
 const read=async()=>{if(pending||document.hidden)return;pending=true;setBusy(true);try{const d=await api("/owner/system-health");if(active){setData(d);setError("");}}catch{if(active)setError("Live health check unavailable. Last report may be stale.");}finally{pending=false;if(active)setBusy(false);}};
 const refresh=()=>read();window.addEventListener("buildzy-health-refresh",refresh);window.addEventListener("online",refresh);const timer=visiblePoll(read,30000,{immediate:true,focus:false});
 return()=>{active=false;timer();window.removeEventListener("buildzy-health-refresh",refresh);window.removeEventListener("online",refresh);};
 },[]);
 const healthy=!error&&data?.live?.status==="ok";
 const environments={dev:{label:"DEV",Icon:Code2},qa:{label:"QA",Icon:ClipboardCheck},production:{label:"Production",Icon:Server},live:{label:"Production",Icon:Server}};
 const environment=environments[data?.environment?.toLowerCase()];
 const EnvironmentIcon=environment?.Icon;
 const databaseStatus=error?"unknown":data?.live?.status;
 const statusStyle={display:"inline-flex",alignItems:"center",gap:8};
 const environmentValue=environment?<span style={statusStyle}><EnvironmentIcon size={24} aria-hidden="true"/>{environment.label}</span>:"—";
 const databaseValue=databaseStatus==="ok"?<span style={statusStyle} role="img" aria-label="Database healthy" title="Database healthy"><CheckCircle2 size={30} color="#16a34a" aria-hidden="true"/></span>:databaseStatus==="unknown"?<span title="Database status unavailable" aria-label="Database status unavailable">—</span>:databaseStatus?<span style={statusStyle} role="img" aria-label="Database unhealthy" title="Database unhealthy"><XCircle size={30} color="#dc2626" aria-hidden="true"/></span>:"—";
 return <section className="panel form">
 <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}><h2><Activity size={20}/> Service health</h2><button type="button" className="secondary" style={{width:42,height:42,padding:0}} disabled={busy} title="Refresh service health" aria-label="Refresh service health" onClick={()=>window.dispatchEvent(new Event("buildzy-health-refresh"))}><RefreshCw size={18}/></button></div>
 <p role="status">{error||(!data?"Checking service…":healthy?"Operational":"Service degraded")}</p>
 {(error||data?.alert?.severity&&data.alert.severity!=="normal")&&<p className="feedback" role="alert">{error||data.alert.message}</p>}
 <small>Critical alerts are displayed in this Executive screen. External notifications are not configured.</small>
 <div className="metricGrid">{[["Environment",environmentValue],["Database",databaseValue],["Detected incidents",data?.history?.incidents],["Observed recoveries",data?.history?.recoveries]].map(([label,value])=><article className="panel" key={label}><small>{label}</small><h3>{value??"—"}</h3></article>)}</div>
 <p>Last live check: {data?.checkedAt?new Date(data.checkedAt).toLocaleString():"—"}</p><p>Last scheduled observation: {data?.history?.checked_at?new Date(data.history.checked_at).toLocaleString():"Not recorded"}</p>
 <small>Monitors this environment only. Scheduled observations every five minutes in DEV and QA; counters do not represent every outage. Automatic read retries do not replay financial or inventory mutations.</small>
 </section>;
}
