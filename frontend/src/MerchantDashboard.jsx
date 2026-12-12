import {navigationAllowed} from "../../checkout-service/packageNavigation.mjs";
import {featureAllowed} from "../../checkout-service/packageFeatures.mjs";
import {AnalyticsTable} from "./AnalyticsTable";
import React, { useEffect, useState } from "react";
import { Activity, ArrowUpRight, Box, CreditCard, PackageCheck, ShieldCheck, Truck, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { api,money } from "./ui";

function useReport(path,slug) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true, pending = false;
    async function load() {
      if (document.hidden || pending) return;
      pending = true;
      try { const result = await api(path); if (active) { setData(result); setError(""); } }
      catch(e) { if (active) setError(e.message); }
      finally { pending = false; }
    }
    load();
    const origin = window.NW_LOCAL?.checkoutOrigin;
    const events = origin && slug ? new EventSource(origin+"/api/stores/"+encodeURIComponent(slug)+"/events") : null;
    if(events) events.onmessage=load;
    const timer = setInterval(load, 8000);
    window.addEventListener("focus", load);
    document.addEventListener("visibilitychange", load);
    return () => { active = false; events?.close(); clearInterval(timer); window.removeEventListener("focus",load); document.removeEventListener("visibilitychange",load); };
  }, [path,slug]);
  return {data,error};
}

function Tile({ label, icon: Icon, go, children, controls }) {
  return <article className="metricTile"><button className="metricBody" onClick={go}>
    <span className="metricLabel"><span className="metricIcon"><Icon size={19}/></span>{label}<ArrowUpRight size={16} className="metricArrow"/></span>
    {children}</button>{controls}</article>;
}
function CarouselTile({slides, ...props}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const length = slides.length;
  useEffect(() => {
    if (paused || length < 2) return;
    const timer = setInterval(() => setIndex(i => (i+1)%length), 4400);
    return () => clearInterval(timer);
  }, [paused,length]);
  const i = index % length;
  return <Tile {...props} controls={length > 1 && <div className="slideControls" role="group" aria-label={props.label+" slides"}>
    <button aria-label={"Previous "+props.label+" slide"} onClick={()=>setIndex((i+length-1)%length)}><ChevronLeft size={16}/></button>
    <span>{i+1} / {length}</span>
    <button aria-label={(paused?"Play ":"Pause ")+props.label+" slides"} onClick={()=>setPaused(!paused)}>{paused?<Play size={14}/>:<Pause size={14}/>}</button>
    <button aria-label={"Next "+props.label+" slide"} onClick={()=>setIndex((i+1)%length)}><ChevronRight size={16}/></button>
    </div>}>{slides[i]}</Tile>;
}
const number = value => value?.toLocaleString() ?? "…";
const planName = plan => ["Launch","Momentum","Scale","Apex"].includes(plan)?plan:plan?"Previous subscription":"Unassigned";
export function Overview({settings,go,packageAccess}) {
  const allowed=page=>packageAccess!=null&&navigationAllowed(packageAccess,page);
  const {data,error} = useReport("/admin/overview",settings.brand.slug);
  const products = data?.products || [];
  const enabled = list => list.filter(x=>x.enabled).map(x=>x.name).join(" · ") || "None enabled";
  return <>{error && <p role="alert">{error}</p>}<div className="metricGrid">
    {allowed("orders")&&<Tile label="Total orders" icon={PackageCheck} go={()=>go("orders")}><strong>{number(data?.totalOrders)}</strong><small>View order status</small></Tile>}
    {allowed("products")&&<CarouselTile label="Products" icon={Box} go={()=>go("products")} slides={products.length ? products.map(p=><React.Fragment key={p.id}><strong>{p.name}</strong><small>Available stock · {number(p.stock)}</small></React.Fragment>) : [<strong key="empty">{data?"No products yet":"…"}</strong>]}/>}
    {allowed("traffic")&&<CarouselTile label="Traffic" icon={Activity} go={()=>go("traffic")} slides={["Current traffic","Maximum traffic"].map((label,i)=><React.Fragment key={label}><strong>{number(i?data?.maximum:data?.current)}</strong><small>{label} · active sessions</small></React.Fragment>)}/>}
    {allowed("shipping")&&<Tile label="Courier" icon={Truck} go={()=>go("shipping")}><strong>{enabled(settings.config.couriers)}</strong><small>Enabled courier services</small></Tile>}
    {allowed("payments")&&<Tile label="Payment" icon={CreditCard} go={()=>go("payments")}><strong>{enabled(settings.config.payments)}</strong><small>Enabled payment methods</small></Tile>}
    <Tile label="Plans" icon={ShieldCheck} go={()=>go("plans")}><strong>{planName(settings.plan)}</strong><small>{settings.expiresAt?"Expires "+new Date(settings.expiresAt).toLocaleDateString():"View plan details"}</small></Tile>
  </div>{allowed("customReportBuilder")&&featureAllowed(packageAccess,"analytics.custom-reports")&&<PinnedReports key={settings.brand.slug} go={go}/>}</>;
}

function chartRows(days, group, month, year) {
  const rows = new Map();
  const add = key => rows.set(key, {key,visits:0,peak:0});
  if (group === "Date" && month) {
    const [y,m] = month.split("-").map(Number);
    for(let d=1; d<=new Date(Date.UTC(y,m,0)).getUTCDate(); d++) add(month+"-"+String(d).padStart(2,"0"));
  }
  if(group==="Month") for(let m=1;m<=12;m++) add(year+"-"+String(m).padStart(2,"0"));
  for(const day of days) {
    const key = day.date.slice(0,group==="Year"?4:group==="Month"?7:10);
    if(group==="Year" && !rows.has(key)) add(key);
    const row = rows.get(key);
    if(row) {row.visits+=day.visits; row.peak=Math.max(row.peak,day.peak);}
  }
  return [...rows.values()].sort((a,b)=>a.key.localeCompare(b.key));
}
export function TrafficReport() {
  const {data,error} = useReport("/admin/traffic");
  const today = new Date().toISOString();
  const [group,setGroup] = useState("Date"), [month,setMonth] = useState(today.slice(0,7)), [year,setYear] = useState(today.slice(0,4));
  const [style,setStyle]=useState("Bar");
  const rows = chartRows(data?.days || [],group,month,year);
  const max = Math.max(1,...rows.map(r=>r.visits));
  const points=rows.map((r,i)=>({x:24+(rows.length===1?276:i*552/Math.max(1,rows.length-1)),y:186-r.visits/max*166,r}));
  const path=points.map((p,i)=>(i?"L":"M")+p.x+","+p.y).join(" ");
  const years = [...new Set([today.slice(0,4),...(data?.days||[]).map(d=>d.date.slice(0,4))])].sort().reverse();
  return <section className="panel trafficReport bzAnalyticsWorkspace"><h2>Storefront traffic</h2>
    <p>Current sessions <b>{number(data?.current)}</b> · All-time peak <b>{number(data?.maximum)}</b></p>
    <div className="chartFilters"><label>Group by<select value={group} onChange={e=>setGroup(e.target.value)}>{["Date","Month","Year"].map(v=><option key={v}>{v}</option>)}</select></label>
    {group==="Date" && <><label>Month<select value={month.slice(5)} onChange={e=>setMonth(month.slice(0,4)+"-"+e.target.value)}>{Array.from({length:12},(_,i)=>String(i+1).padStart(2,"0")).map((v,i)=><option key={v} value={v}>{new Intl.DateTimeFormat("en",{month:"long",timeZone:"UTC"}).format(new Date(Date.UTC(2026,i,1)))}</option>)}</select></label><label>Year<select value={month.slice(0,4)} onChange={e=>setMonth(e.target.value+month.slice(4))}>{years.map(y=><option key={y}>{y}</option>)}</select></label></>}
    {group==="Month" && <label>Year<select value={year} onChange={e=>setYear(e.target.value)}>{years.map(y=><option key={y}>{y}</option>)}</select></label>}<label>Graph style<select value={style} onChange={e=>setStyle(e.target.value)}>{["Bar","Line","Area","Scatter"].map(v=><option key={v}>{v}</option>)}</select></label></div>
    {error && <p role="alert">{error}</p>}
    {!data ? <p>Waiting for traffic data…</p> : !rows.some(r=>r.visits) ? <p>No visits recorded for this period.</p> :
      <>{style==="Bar"?<div className="visitChart" role="img" aria-label={"Store visits by "+group.toLowerCase()+". Exact counts in the table below."}>{rows.map(r=><div key={r.key} title={r.key+" · "+r.visits+" visits"} style={{height:(r.visits/max*100)+"%"}}/>)}</div>:<svg className="trafficStyleChart" viewBox="0 0 600 200" role="img" aria-label={style+" chart of store visits by "+group.toLowerCase()}>{[20,61.5,103,144.5,186].map(y=><line key={y} x1="24" x2="576" y1={y} y2={y} stroke="var(--line)"/>)}{style==="Area"&&<path d={path+" L"+points.at(-1).x+",186 L"+points[0].x+",186 Z"} fill="var(--accent)" opacity=".2"/>}{style!=="Scatter"&&<path d={path} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round"/>}{points.map(({x,y,r})=><circle key={r.key} cx={x} cy={y} r={style==="Scatter"?4:3} fill="var(--accent)"><title>{r.key+" · "+r.visits+" visits"}</title></circle>)}</svg>}
      <div className="chartAxis"><span>{rows[0].key}</span><span>{rows.at(-1).key}</span></div>
      <details><summary>View traffic counts</summary><AnalyticsTable headers={[group,"Visits","Peak active"]} rows={rows.map(r=>[r.key,r.visits,r.peak])}/></details></>}
    <p className="muted">Active sessions viewed this store within 90 seconds. After 30 minutes of inactivity or at midnight UTC, a returning session counts as a new visit.</p>
    {window.NW_LOCAL && !window.NW_LOCAL.checkoutOrigin && <p>Connect the checkout service to measure visits across devices on GitHub Pages.</p>}
  </section>;
}

function PinnedReports({go}){const [rows,S]=useState([]),[error,E]=useState("");useEffect(()=>{let live=true;api("/admin/custom-reports/dashboard").then(r=>{if(live)S(r);}).catch(e=>{if(live)E(e.message);});return()=>{live=false;};},[]);if(!rows.length&&!error)return null;return <section className="panel form"><h2>Custom report dashboard</h2>{error&&<p role="alert">{error}</p>}<div className="metricGrid">{rows.map(r=><Tile key={r.id} label={r.name} icon={Activity} go={()=>go("customReportBuilder")}>{r.total?r.metrics.map(k=><small key={k}>{k}: {r.total[k]==null?"Unavailable":["orders","customers","units","expenseCount"].includes(k)?r.total[k]:money(r.total[k]/100)}</small>):<small>Run saved version or enable a schedule to populate this tile.</small>}<small>{r.from} – {r.to}</small>{r.generatedAt&&<small>Generated {new Date(r.generatedAt).toLocaleString()}</small>}</Tile>)}</div></section>;}
