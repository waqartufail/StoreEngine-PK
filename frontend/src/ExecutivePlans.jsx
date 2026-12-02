import React, {useState} from "react";
import {api,Field,Message,useAction} from "./ui";
export default function ExecutivePlans({plans,reload}) {
  const [name,setName] = useState(""), [days,setDays] = useState(30);
  const a=useAction();
  async function save(e) {
    e.preventDefault();
    await a.run(async()=>{
      await api("/owner/plans","PUT",{name,days:Number(days)});
      await reload();setName("");setDays(30);
      a.setMessage("Plan saved. Select it beside a store to assign it.");
    });
  }
  return <section className="panel"><h2>Subscription plans</h2>
    <div className="executivePlanSummary">{[["Trial","14 days"],["Monthly","1 month"],["Yearly","1 year"],["Lifetime","No expiry"]].map(([n,d])=><div key={n}><strong>{n}</strong><span>{d}</span></div>)}</div>
    <div className="executivePlanSummary">{plans.map(p=><button type="button" key={p.name} className="secondary" onClick={()=>{setName(p.name);setDays(p.days);}}>{p.name} · {p.days} days</button>)}</div>
    <form onSubmit={save} className="form executivePlanEdit"><Field label="Custom plan name" required maxLength={60} value={name} onChange={e=>setName(e.target.value)}/>
    <Field label="Duration in days" type="number" min="1" max="3650" required value={days} onChange={e=>setDays(e.target.value)}/>
    <button className="cta" disabled={a.busy}>Save plan</button></form><Message text={a.message}/></section>;
}
