import React, {useState} from "react";
import { api, Field, ImageField, Message, useAction } from "./ui";
import { normalizeCoupon, validCoupons, validMarketingPopup } from "./marketingRules.js";
const blankPopup = {enabled:false,title:"Exclusive offer",message:"",image:"",button:"Shop now",coupon:"",pages:["home"],frequency:"session"};
export default function MarketingSettings({settings,refresh}) {
  const [coupons,setCoupons] = useState(()=>settings.config.coupons || []);
  const [popup,setPopup] = useState(()=>({...blankPopup,...settings.brand.homepage?.marketingPopup}));
  const [version,setVersion]=useState(settings.version);
  const a = useAction();
  const patch = (key,value)=>setPopup(p=>({...p,[key]:value}));
  const change = (index,key,value)=>setCoupons(rows=>rows.map((r,i)=>i===index?{...r,[key]:value}:r));
  async function save(e) {
    e.preventDefault();
    await a.run(async()=>{
      if (!validCoupons(coupons) || !validMarketingPopup(popup)) throw Error("Check all coupon amounts, unique codes and popup fields.");
      const saved=await api("/admin/marketing","PUT",{version,coupons,popup});
      setVersion(saved.version);
      await refresh();
      a.setMessage("Marketing settings saved.");
    });
  }
  return <section className="panel marketingAdmin"><h2>Marketing campaigns & checkout coupons</h2>
    <form className="form" onSubmit={save}>
      <fieldset><legend>Checkout coupon codes</legend>
      <p className="muted">Coupons apply to the discounted product subtotal, not shipping. One checkout coupon or newsletter offer per order. Expiry is inclusive, Pakistan time.</p>
      {coupons.map((c,i)=><fieldset key={i} className="marketingCoupon"><legend>Coupon {i+1}</legend>
        <label className="check"><input type="checkbox" checked={c.enabled} onChange={e=>change(i,"enabled",e.target.checked)}/>Enabled</label>
        <Field label="Coupon code" value={c.code} required maxLength={32} pattern="[A-Z0-9_\\-]{3,32}" onChange={e=>change(i,"code",normalizeCoupon(e.target.value))}/>
        <label>Discount type<select value={c.kind} onChange={e=>change(i,"kind",e.target.value)}><option value="Percent">Percentage</option><option value="Fixed">Fixed PKR</option></select></label>
        <Field label={c.kind==="Percent"?"Discount (%)":"Discount (PKR)"} type="number" min=".01" max={c.kind==="Percent"?100:10000000} step=".01" required value={Number.isNaN(c.value)?"":c.value} onChange={e=>change(i,"value",e.target.valueAsNumber)}/>
        <Field label="Minimum order subtotal (PKR)" type="number" min="0" max="10000000" step=".01" required value={Number.isNaN(c.minimum)?"":c.minimum} onChange={e=>change(i,"minimum",e.target.valueAsNumber)}/>
        <Field label="Last valid date (optional)" type="date" value={c.expires} onChange={e=>change(i,"expires",e.target.value)}/>
        <button className="remove" type="button" onClick={()=>{if(popup.coupon===c.code)patch("coupon","");setCoupons(rows=>rows.filter((_,j)=>i!==j));}}>Remove coupon</button>
      </fieldset>)}
      <button type="button" className="secondary" disabled={coupons.length>=30} onClick={()=>setCoupons(rows=>[...rows,{code:"",kind:"Percent",value:10,minimum:0,expires:"",enabled:true}])}>Add coupon</button>
      </fieldset>
      <fieldset><legend>Promotional popup</legend>
        <label className="check"><input type="checkbox" checked={popup.enabled} onChange={e=>patch("enabled",e.target.checked)}/>Enable promotional popup</label>
        <Field label="Campaign heading" maxLength={100} value={popup.title} onChange={e=>patch("title",e.target.value)}/>
        <label>Campaign message<textarea rows={3} maxLength={1000} value={popup.message} onChange={e=>patch("message",e.target.value)}/></label>
        <Field label="Banner image HTTPS URL" value={popup.image.startsWith("data:")?"":popup.image} onChange={e=>patch("image",e.target.value.trim())}/>
        <ImageField label="Upload promotion image" value={popup.image} onChange={v=>patch("image",v)} error={a.setMessage}/>
        {popup.image && <button type="button" className="remove" onClick={()=>patch("image","")}>Remove image</button>}
        <Field label="Action button label" maxLength={60} value={popup.button} onChange={e=>patch("button",e.target.value)}/>
        <label>Advertised coupon<select value={popup.coupon} onChange={e=>patch("coupon",e.target.value)}><option value="">None</option>{coupons.filter(c=>c.enabled && c.code).map((c,i)=><option key={i} value={c.code}>{c.code}</option>)}</select></label>
        <p>Show popup on:</p>
        {[["home","Home / catalog"],["product","Product details"],["checkout","Checkout"]].map(([id,label])=><label className="check" key={id}><input type="checkbox" checked={popup.pages.includes(id)} onChange={e=>patch("pages",e.target.checked?[...popup.pages,id]:popup.pages.filter(p=>p!==id))}/>{label}</label>)}
        <label>Display frequency<select value={popup.frequency} onChange={e=>patch("frequency",e.target.value)}><option value="session">Once per browser session</option><option value="visit">Each selected page visit</option></select></label>
        <div className="marketingPreview">{popup.image && <img src={popup.image} alt="Campaign preview"/>}<h3>{popup.title}</h3><p>{popup.message}</p>{popup.coupon && <strong>{popup.coupon}</strong>}<span className="cta">{popup.button||"Shop now"}</span></div>
      </fieldset>
      <Message text={a.message}/><button className="cta" disabled={a.busy}>Save marketing settings</button>
    </form>
  </section>;
}
