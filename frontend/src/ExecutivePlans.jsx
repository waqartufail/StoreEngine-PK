import PackagePermissionTree from "./PackagePermissionTree";
import React, {useState,useEffect} from "react";
import {api,Field,Message,useAction} from "./ui";
export default function ExecutivePlans({plans,reload}) {
  const [name,setName] = useState(""), [days,setDays] = useState(30),[fee,setFee]=useState(""),[description,setDescription]=useState(""),[unlimited,setUnlimited]=useState(false),[editing,setEditing]=useState(false),[catalog,setCatalog]=useState([]);

  const readCatalog=async()=>setCatalog(await api("/owner/fees"));
  useEffect(()=>{readCatalog().catch(e=>a.setMessage(e.message));},[]);
  const reset=()=>{setName("");setDays(30);setUnlimited(false);setFee("");setDescription("");setEditing(false);};
  const edit=p=>{setName(p.name);setDays(p.days??(p.name==="Yearly"?365:30));setUnlimited(p.name==="Lifetime"&&!p.days);setFee(p.fee??"");setDescription(p.description||"");setEditing(true);};
  const remove=p=>{if(!window.confirm("Delete unused plan "+p.name+"?"))return;a.run(async()=>{await api("/owner/plans","DELETE",{name:p.name,confirm:true});await reload();await readCatalog();reset();a.setMessage("Plan deleted.");});};
  const a=useAction();
  async function save(e) {
    e.preventDefault();
    await a.run(async()=>{
      await api("/owner/plans","PUT",{action:editing?"Edit":"Add",name,days:unlimited&&name==="Lifetime"?null:Number(days),description,...(fee!==""?{fee:Number(fee)}:{})});
      await reload();await readCatalog();reset();
      a.setMessage("Plan saved. Select it beside a store to assign it.");
    });
  }
  return <section className="panel"><h2>Subscription plans</h2>
    <div className="bzGrowthTableScroll"><table className="bzGrowthTable"><thead><tr><th>Plan</th><th>Duration</th><th>Price (PKR)</th><th>Description</th><th>Actions</th></tr></thead><tbody>{catalog.map(p=><tr key={p.name}><td>{p.name==="Trial"?"Free Trial":p.name}</td><td>{p.days?p.days+" days":p.name==="Lifetime"?"No expiry":p.name==="Yearly"?"1 year":"1 month"}</td><td>{p.fee==null?"Not configured":p.fee.toLocaleString()}</td><td>{p.description||"—"}</td><td><div className="actions"><button type="button" disabled={a.busy} onClick={()=>edit(p)}>Edit</button>{<button type="button" className="remove" disabled={a.busy} onClick={()=>remove(p)}>Delete</button>}</div></td></tr>)}</tbody></table></div>
    <h3>{editing?"Edit plan":"Add plan"}</h3><p className="muted">Changes to price and duration apply to future assignments and renewals; existing expiry dates remain unchanged. Plans assigned to stores or pending requests cannot be deleted.</p><form onSubmit={save} className="form executivePlanEdit"><Field label="Plan name" required maxLength={60} value={name} readOnly={editing} onChange={e=>setName(e.target.value)}/>
    {name==="Lifetime"&&<label><input type="checkbox" checked={unlimited} onChange={e=>setUnlimited(e.target.checked)}/> No expiry</label>}{!(name==="Lifetime"&&unlimited)&&<Field label="Duration in days" type="number" min="1" max="3650" required value={days} onChange={e=>setDays(e.target.value)}/>}
    <Field label="Plan fee (PKR)" type="number" min="0" max="10000000" step=".01" required={!editing} readOnly={name==="Trial"} value={name==="Trial"?0:fee} onChange={e=>setFee(e.target.value)}/>
    <label>Description<textarea rows={3} maxLength={2000} value={description} onChange={e=>setDescription(e.target.value)}/></label>
    <div className="actions"><button className="cta" disabled={a.busy}>{editing?"Save changes":"Add plan"}</button><button type="button" onClick={reset}>New / Clear</button></div></form><Message text={a.message}/><PackagePermissionTree plans={plans}/></section>;
}
