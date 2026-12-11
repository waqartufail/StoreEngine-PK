import React, {useState,useEffect} from "react";
import {api,Field,Message,useAction} from "./ui";
export default function ExecutivePlans({plans,reload}) {
  const [name,setName] = useState(""), [days,setDays] = useState(30);
  const a=useAction();
  const [features,setFeatures]=useState(null),[featureError,setFeatureError]=useState(""),[saving,setSaving]=useState(false);
  useEffect(()=>{let live=true;api("/owner/package-features").then(data=>{if(live)setFeatures(data)}).catch(e=>{if(live)setFeatureError(e.message)});return()=>{live=false};},[plans]);
  async function toggle(plan,feature,enabled){setSaving(true);setFeatureError("");try{setFeatures(await api("/owner/package-features","PUT",{plan,feature,enabled}));}catch(e){setFeatureError(e.message);}finally{setSaving(false);}}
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
    <button className="cta" disabled={a.busy}>Save plan</button></form><Message text={a.message}/><section className="panel form"><h2>Feature Permissions</h2><p>Choose which features each subscription package provides. Changes apply to active subscriptions.</p><Message text={featureError}/>{features&&<div className="bzGrowthTableScroll"><table className="bzGrowthTable"><thead><tr><th>Feature</th>{features.plans.map(p=><th key={p.name}>{p.name==="Trial"?"Free Trial":p.name}</th>)}</tr></thead><tbody>{features.features.map(f=><tr key={f.key}><td>{f.label}</td>{features.plans.map(p=><td key={p.name}><input type="checkbox" aria-label={p.name+" "+f.label} checked={p.features[f.key]} disabled={saving} onChange={e=>toggle(p.name,f.key,e.target.checked)}/></td>)}</tr>)}</tbody></table></div>}</section></section>;
}
