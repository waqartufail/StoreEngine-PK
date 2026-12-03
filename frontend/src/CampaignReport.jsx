import React,{useState} from "react";
import {api,Message,useAction} from "./ui";
export default function CampaignReport(){
 const [report,setReport]=useState(null),a=useAction();
 return <section className="panel form"><h2>Campaign performance</h2><small>Order-based redemptions, not visit-to-order conversion or settled revenue. Cancelled orders excluded from value and discount totals.</small><button type="button" className="secondary" disabled={a.busy} onClick={()=>a.run(async()=>setReport(await api("/admin/campaign-report")))}>Load campaign report</button><Message text={a.message}/>{report&&<div className="warehouseTableScroll"><table className="warehouseStockTable campaignPerformanceTable"><thead><tr><th>Campaign</th><th>Redemptions</th><th>Cancelled</th><th>Order value (PKR)</th><th>Discount (PKR)</th></tr></thead><tbody>{report.map(r=><tr key={r.code||r.couponCode}><td><strong style={{color:"var(--ink)",overflowWrap:"anywhere"}}>{r.couponCode||r.code||"—"}</strong></td><td>{r.redemptions}</td><td>{r.cancelled}</td><td>{r.orderValue.toLocaleString()}</td><td>{r.discount.toLocaleString()}</td></tr>)}</tbody></table></div>}</section>;
}
