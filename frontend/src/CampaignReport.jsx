import React,{useState} from "react";
import {api,Message,useAction} from "./ui";

const columns=["Campaign","Popup clicks","Redemptions","Cancelled","Orders per click (%)","Order value (PKR)","Discount (PKR)"];
const cells=r=>[r.code,r.clicks,r.redemptions,r.cancelled,r.conversion??"—",r.orderValue,r.discount];
function download(rows){
 const csv=[columns,...rows.map(cells)].map(row=>row.map(value=>{
  const s=String(value);
  return '"'+(/^[=+@\-\s]/.test(s)?"'":"")+s.replaceAll('"','""')+'"';
 }).join(",")).join("\r\n");
 const a=document.createElement("a");
 a.href=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}));
 a.download="campaign-report.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
export default function CampaignReport(){
 const [report,setReport]=useState(null),a=useAction();
 return <section className="panel form"><h2>Campaign performance</h2>
 <small>UTC dates. Clicks count consented popup coupon selections for up to 366 days. Orders per click uses non-cancelled coupon orders, including codes entered elsewhere. This ratio can exceed 100%. Totals exclude cancellations.</small>
 <form className="form" onChange={()=>setReport(null)} onSubmit={event=>{
  event.preventDefault();const params=new URLSearchParams(new FormData(event.currentTarget));setReport(null);
  a.run(async()=>setReport(await api("/admin/campaign-report?"+params)));
 }}>
 <label>Campaign code<input name="code" disabled={a.busy} maxLength={64}/></label>
 <label>From<input name="from" type="date" disabled={a.busy}/></label>
 <label>Through<input name="to" type="date" disabled={a.busy}/></label>
 <button disabled={a.busy}>Load campaign report</button></form>
 <Message text={a.message}/>{report?.length===0&&<p>No matching campaigns.</p>}
 {!!report?.length&&<><button type="button" onClick={()=>download(report)}>Export CSV</button>
 <div className="warehouseTableScroll"><table className="warehouseStockTable campaignPerformanceTable"><thead><tr>{columns.map(c=><th key={c}>{c}</th>)}</tr></thead>
 <tbody>{report.map(r=><tr key={r.code}>{cells(r).map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody></table></div></>}
 </section>;
}
