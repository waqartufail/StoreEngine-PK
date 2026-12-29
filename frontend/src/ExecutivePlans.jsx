import PackagePermissionTree from "./PackagePermissionTree";
import "./executivePlans.css";
import {suggestedTiers} from "../../checkout-service/planPresentation.mjs";
import React, {useState,useEffect} from "react";
import {api,Field,Message,useAction} from "./ui";
export default function ExecutivePlans({plans,reload}) {
  const [name,setName] = useState(""), [days,setDays] = useState(30),[fee,setFee]=useState(""),[description,setDescription]=useState(""),[unlimited,setUnlimited]=useState(false),[editing,setEditing]=useState(false),[catalog,setCatalog]=useState([]),[promo,setPromo]=useState(false),[promoFee,setPromoFee]=useState(""),[promoLabel,setPromoLabel]=useState("Special offer"),[free,setFree]=useState(3);

  const [expectedTier,setExpectedTier] = useState(null);
  const readCatalog=async()=>setCatalog(await api("/owner/fees"));
  useEffect(()=>{readCatalog().catch(e=>a.setMessage(e.message));},[]);
  const reset=()=>{setExpectedTier(null);setName("");setDays(30);setUnlimited(false);setFee("");setDescription("");setEditing(false);setPromo(false);setPromoFee("");setPromoLabel("Special offer");setFree(3);};
  const edit=p=>{setExpectedTier(p);setName(p.name);setDays(p.days??(p.name==="Yearly"?365:30));setUnlimited(p.name==="Lifetime"&&!p.days);setFee(p.regularFee??p.fee??"");setPromo(!!p.promotionEnabled);setPromoFee(p.promotionFee??"");setPromoLabel(p.promotionLabel||"Special offer");setFree(p.freeDays??0);setDescription(p.description||"");setEditing(true);};
  const remove=p=>{if(!window.confirm("Delete unused plan "+p.name+"?"))return;a.run(async()=>{await api("/owner/plans","DELETE",{name:p.name,confirm:true});await reload();await readCatalog();reset();a.setMessage("Plan deleted.");});};
  const a=useAction();
  async function save(e) {
    e.preventDefault();
    await a.run(async()=>{
      await api("/owner/plans","PUT",{...(editing?{expectedTier}:{}),action:editing?"Edit":"Add",name,days:unlimited&&name==="Lifetime"?null:Number(days),description,...(suggestedTiers.some(t=>t.name===name)?{freeDays:name==="Apex"?0:Number(free)}:{}),...(fee!==""?{fee:Number(fee)}:{}),...(name!=="Trial"?{promotion:{enabled:promo,...(promo?{fee:Number(promoFee),label:promoLabel}:{})}}:{})});
      await reload();await readCatalog();reset();
      a.setMessage("Plan saved. Select it beside a store to assign it.");
    });
  }
  return <section className="panel bzExecutivePlans"><h2>Subscription plans</h2>
    <div className="bzGrowthTableScroll"><table className="bzGrowthTable bzTierTable"><thead><tr><th>Plan</th><th>Duration</th><th>Free days</th><th>Regular price (PKR)</th><th>Discounted price (PKR)</th><th>Offer name</th><th>Description</th><th>Actions</th></tr></thead><tbody>{catalog.filter(p=>suggestedTiers.some(t=>t.name===p.name)).map(p=><tr key={p.name}><td>{p.name==="Trial"?"Free Trial":p.name}</td><td>{p.days?p.days+" days":p.name==="Lifetime"?"No expiry":p.name==="Yearly"?"1 year":"1 month"}</td><td>{p.freeDays||0}</td><td className="bzTierMoney">{p.promotionEnabled?<del>{p.regularFee.toLocaleString("en-PK")}</del>:p.fee==null?"Not configured":p.fee.toLocaleString("en-PK")}</td><td className="bzTierMoney">{p.promotionEnabled?<strong className="bzTierDiscount">{p.fee.toLocaleString("en-PK")}</strong>:"—"}</td><td className="bzTierOffer">{p.promotionEnabled?p.promotionLabel||"Special offer":"—"}</td><td>{p.description||"—"}</td><td><div className="actions"><button type="button" disabled={a.busy} onClick={()=>edit(p)}>Edit</button>{<button type="button" className="remove" disabled={true}>Core tier</button>}</div></td></tr>)}</tbody></table></div>
    <h3>{editing?"Edit tier":"Select a tier to configure"}</h3><div className="actions">{suggestedTiers.filter(t=>!catalog.some(p=>p.name===t.name)).map(t=><button type="button" className="secondary" key={t.name} onClick={()=>{reset();setName(t.name);setDescription(t.description);}}>Add {t.name}</button>)}</div><p className="muted">Changes to price and duration apply to future assignments and renewals; existing expiry dates remain unchanged. Plans assigned to stores or pending requests cannot be deleted.</p><form onSubmit={save} className="form executivePlanEdit bzTierEditor">{name!=="Trial"&&<div className="bzTierPromo"><div className={"bzTierPromoRow "+(promo?"bzTierPromoEnabled":"")}><label className="check bzTierPromoToggle"><input type="checkbox" checked={promo} onChange={e=>setPromo(e.target.checked)}/><span>Promotional pricing</span></label>{promo&&<><Field label="Discounted price (PKR)" type="number" min=".01" step=".01" required max={Number(fee)>0?Number(fee)-.01:undefined} value={promoFee} onChange={e=>setPromoFee(e.target.value)}/><Field label="Offer name" maxLength={80} value={promoLabel} onChange={e=>setPromoLabel(e.target.value)}/></>}</div>{promo&&<p className="muted bzTierPromoHelp">The regular price is crossed out. New purchases use the promotional price while enabled; existing recurring agreements are unchanged.</p>}</div>}<div className="bzTierFields"><Field label="Plan name" required maxLength={60} value={name} readOnly={editing} onChange={e=>setName(e.target.value)}/>
    {name==="Lifetime"&&<label><input type="checkbox" checked={unlimited} onChange={e=>setUnlimited(e.target.checked)}/> No expiry</label>}{!(name==="Lifetime"&&unlimited)&&<Field label="Duration in days" type="number" min="1" max="3650" required value={days} onChange={e=>setDays(e.target.value)}/>}
    {suggestedTiers.some(t=>t.name===name)&&<Field label="Free trial days" type="number" min="0" max="365" required readOnly={name==="Apex"} value={name==="Apex"?0:free} onChange={e=>setFree(e.target.value)}/>}
    <Field label="Regular plan fee (PKR)" type="number" min="0" max="10000000" step=".01" required={!editing} readOnly={name==="Trial"} value={name==="Trial"?0:fee} onChange={e=>setFee(e.target.value)}/>
    </div><div className="bzTierDescription"><label>Description<textarea rows={3} maxLength={2000} value={description} onChange={e=>setDescription(e.target.value)}/></label>
    </div><div className="actions"><button className="cta" disabled={a.busy||!editing||!suggestedTiers.some(t=>t.name===name)}>{editing?"Save changes":"Select a tier above"}</button><button type="button" onClick={reset}>New / Clear</button></div></form><Message text={a.message}/><PackagePermissionTree plans={plans} tierOnly/></section>;
}
