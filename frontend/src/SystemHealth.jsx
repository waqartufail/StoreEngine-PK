import {visiblePoll} from "../local/polling.mjs";
import React,{useEffect,useState} from "react";
import {Activity,RefreshCw,Code2,ClipboardCheck,Server,CheckCircle2,XCircle} from "lucide-react";
import {api} from "./ui";
function QuotaMeter({title,values}){
 if(!values)return null;
 const alert=values.level!=="normal";
 return <article className="panel" style={{minWidth:0}}>
  <h4>{title}</h4>
  {alert&&<strong role="alert" style={{color:values.level==="warning"?"#b45309":"#dc2626"}}>
   {values.level==="exhausted"?"Budget reached":values.level==="critical"?"Critical ? 90% or more":"Warning ? 75% or more"}
  </strong>}
  {["rowsRead","rowsWritten"].map(key=>{
   const count=values[key],limit=values.limit[key],label=key==="rowsRead"?"Rows read":"Rows written";
   return <div key={key} style={{marginTop:12}}>
    <small>{label} ? {(100*count/limit).toFixed(1)}%</small>
    <progress aria-label={title+" "+label} max={limit} value={Math.min(count,limit)} style={{display:"block",width:"100%",accentColor:alert?"#dc7623":"#16806c"}}/>
    <span>{count.toLocaleString()} / {limit.toLocaleString()}</span>
    <small style={{display:"block"}}>{Math.max(0,limit-count).toLocaleString()} remaining</small>
   </div>;
  })}
 </article>;
}
function QuotaPanel({quota,label,stale}){
 if(!quota)return null;
 const expired=Date.parse(quota.resetAt)<=Date.now();
 if(expired)return <p role="status">The UTC day changed. Refresh for current usage.</p>;
 const observed=quota.observed;
 return <section aria-label="Daily D1 usage">
  <h3>Daily D1 usage</h3>
  <small>{quota.date} UTC ? Resets {new Date(quota.resetAt).toLocaleString()}</small>
  {quota.quotaHit&&<p className="feedback" role="alert">D1 rejected a request for daily capacity today. Pause live testing until reset.</p>}
  {(stale||quota.source==="stale")&&<p role="alert">Last known values. Usage may have changed.</p>}
  {quota.account?<><div className="metricGrid">
    <QuotaMeter title="Shared free allowance" values={quota.account}/>
    <QuotaMeter title={label+" planning budget"} values={quota.environment}/>
   </div>
   <small>Cloudflare Analytics ? {new Date(quota.checkedAt).toLocaleString()} ? Figures may lag. Planning budgets do not block orders.</small></>:
   <p role="status">{quota.source==="unconfigured"?"Account analytics has not been configured.":"Account analytics is unavailable."} Remaining capacity is unknown.</p>}
  <details open={!quota.account}>
   <summary>Partial Worker observations</summary>
   <p>{observed.rowsRead.toLocaleString()} rows read ? {observed.rowsWritten.toLocaleString()} written ? {observed.measured} of {observed.queries} statements supplied metadata.</p>
   <small>This Worker instance only. Counts can reset when it restarts and exclude other instances and scheduled jobs.</small>
   {observed.level!=="normal"&&<p role="alert">Observed requests alone reached at least 75% of the planning budget.</p>}
  </details>
 </section>;
}
export default function SystemHealth(){
 const [data,setData]=useState(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 useEffect(()=>{let active=true,pending=false;
 const read=async()=>{if(pending||document.hidden)return;pending=true;setBusy(true);try{const d=await api("/owner/system-health");if(active){setData(d);setError("");}}catch(e){if(active){
  if(e.status===401||e.status===403)setData(null);
  setError(e.code==="D1_DAILY_QUOTA"?"Daily D1 capacity reached. Retry after 00:00 UTC.":"Live health check unavailable. Last report may be stale.");
 }}finally{pending=false;if(active)setBusy(false);}};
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
 {!error&&<p role="status">{!data?"Checking service…":healthy?"Operational":"Service degraded"}</p>}
 {(error||data?.alert?.severity&&data.alert.severity!=="normal")&&<p className="feedback" role="alert">{error||data.alert.message}</p>}
 <small>Critical alerts are displayed in this Executive screen. External notifications are not configured.</small>
 <div className="metricGrid">{[["Environment",environmentValue],["Database",databaseValue],["Detected incidents",data?.history?.incidents],["Observed recoveries",data?.history?.recoveries]].map(([label,value])=><article className="panel" key={label}><small>{label}</small><h3>{value??"—"}</h3></article>)}</div>
 <QuotaPanel quota={data?.quota} label={environment?.label||"Environment"} stale={!!error}/>
 <p>Last live check: {data?.checkedAt?new Date(data.checkedAt).toLocaleString():"—"}</p><p>Last scheduled observation: {data?.history?.checked_at?new Date(data.history.checked_at).toLocaleString():"Not recorded"}</p>
 <small>Health checks monitor this environment only. Scheduled observations every five minutes in DEV and QA; counters do not represent every outage. Automatic read retries do not replay financial or inventory mutations.</small>
 </section>;
}
