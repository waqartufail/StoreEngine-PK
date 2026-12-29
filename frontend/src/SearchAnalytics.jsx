import React,{useEffect,useState} from "react";
import {RefreshCw,ChevronDown,Search,Hash,CheckCircle2,SearchX} from "lucide-react";
import {api} from "./ui";
import "./searchAnalytics.css";

export default function SearchAnalytics({settings}){
 const [days,setDays]=useState(30),[data,setData]=useState(null),[error,setError]=useState(""),[revision,reload]=useState(0),[busy,setBusy]=useState(true);
 useEffect(()=>{
  let live=true;setBusy(true);setError("");
  api("/admin/search-analytics?days="+days).then(d=>{if(live)setData(d);}).catch(e=>{if(live)setError(e.message);}).finally(()=>{if(live)setBusy(false);});
  return()=>{live=false;};
 },[days,revision,settings.brand.slug]);
 const metrics=[
  ["Total searches",data?.total,Search],
  ["Unique terms",data?.uniqueTerms,Hash],
  ["Successful searches",data?data.total?Math.round(100*(data.total-data.misses)/data.total)+"%":"—":null,CheckCircle2],
  ["No results",data?.misses,SearchX]
 ];
 return <section className="panel form searchAnalytics">
  <div className="searchAnalyticsHeader">
   <h2>Search analytics</h2>
   <div className="searchAnalyticsControls">
    <label className="searchAnalyticsPeriod"><span>Period</span><span className="searchAnalyticsSelect"><select aria-label="Search analytics period" value={days} onChange={e=>{setData(null);setDays(Number(e.target.value));}}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option></select><ChevronDown size={16} aria-hidden="true"/></span></label>
    <button type="button" className="secondary searchAnalyticsRefresh" aria-label="Refresh search analytics" title="Refresh search analytics" disabled={busy} aria-busy={busy} onClick={()=>reload(v=>v+1)}><RefreshCw size={18} aria-hidden="true"/></button>
   </div>
  </div>
  <small>Aggregated storefront searches after a short typing pause. Unique terms are not unique visitors. Results exclude current filters. Reports are approximate; daily term and request limits apply.</small>
  <div className="searchAnalyticsMetrics" aria-busy={busy}>{metrics.map(([label,value,Icon])=><article className="searchAnalyticsMetric" key={label}><div className="searchAnalyticsMetricLabel"><span className="searchAnalyticsMetricIcon"><Icon size={18} aria-hidden="true"/></span><span>{label}</span></div><strong>{value==null?"—":typeof value==="number"?value.toLocaleString():value}</strong></article>)}</div>
  {error&&<p role="alert">{error}</p>}
  {busy&&!data?<p role="status">Loading search analytics…</p>:data&&<>
   <h3>Popular terms</h3>{data.popular.length?<div className="searchAnalyticsTable"><table><thead><tr><th>Search term</th><th>Searches</th><th>No results</th></tr></thead><tbody>{data.popular.map(row=><tr key={row.term}><td>{row.term}</td><td>{row.searches}</td><td>{row.misses}</td></tr>)}</tbody></table></div>:<p>No recorded searches yet.</p>}
   <h3>Searches with no results</h3>{data.noResults.length?<div className="searchAnalyticsTable"><table><thead><tr><th>Search term</th><th>No results</th></tr></thead><tbody>{data.noResults.map(row=><tr key={row.term}><td>{row.term}</td><td>{row.misses}</td></tr>)}</tbody></table></div>:<p>No recorded missed searches.</p>}
  </>}
  <h3>Performance benchmark</h3><p>Use PageSpeed Insights to test your public store on mobile and desktop, including Core Web Vitals when field data exists.</p><a href="https://pagespeed.web.dev/" target="_blank" rel="noopener noreferrer">Open PageSpeed Insights</a>
 </section>;
}
