import React, {useState,useRef} from "react";
import { api, Field, ImageField, Message, useAction } from "./ui";
import { normalizeCoupon, validCoupons, validMarketingPopup } from "./marketingRules.js";
import { moods,designs,getDesign,randomDesign,modeOf,downloadPoster } from "./promotionDesign.js";
import PromotionArtwork from "./PromotionArtwork";
const blankPopup = {enabled:false,title:"Exclusive offer",message:"",image:"",button:"Shop now",coupon:"",pages:["home"],frequency:"session"};
export default function MarketingSettings({settings,refresh,showReport=true}) {
  const [policy,setPolicy]=useState(()=>({stack:false,newsletter:true,loyalty:true,maxPercent:100,...settings.config.discountPolicy}));
  const [report,setReport]=useState(null);
  const [coupons,setCoupons] = useState(()=>settings.config.coupons || []);
  const [popup,setPopup] = useState(()=>{
    const saved=settings.brand.homepage?.marketingPopup;
    return {...blankPopup,...saved,designId:saved?.designId??randomDesign(),designMood:saved?.designMood||"Auto",designMode:modeOf(saved)};
  });
  const preview=useRef(null);
  const [exporting,setExporting]=useState(false);
  async function exportImage(){
    setExporting(true);
    try{await downloadPoster(popup);a.setMessage("Promotion image generated.");}
    catch(e){a.setMessage(e.message);}
    finally{setExporting(false);}
  }
  const [version,setVersion]=useState(settings.version);
  const a = useAction();
  const patch = (key,value)=>setPopup(p=>({...p,[key]:value}));
  const change = (index,key,value)=>setCoupons(rows=>rows.map((r,i)=>i===index?{...r,[key]:value}:r));
  async function save(e) {
    e.preventDefault();
    await a.run(async()=>{
      if (!validCoupons(coupons) || !validMarketingPopup(popup)) throw Error("Check all coupon amounts, unique codes and popup fields.");
      const saved=await api("/admin/marketing","PUT",{version,coupons,popup,discountPolicy:policy});
      setVersion(saved.version);
      await refresh();
      a.setMessage("Marketing settings saved.");
    });
  }
  return <section className="panel marketingAdmin"><h2>Marketing campaigns & checkout coupons</h2>
    {showReport&&<section className="panel form"><h3>Campaign performance</h3><small>Order-based redemption counts, not visit-to-order conversion or settled revenue. Cancelled orders are excluded from value and discount totals.</small><button type="button" className="secondary" disabled={a.busy} onClick={()=>a.run(async()=>setReport(await api("/admin/campaign-report")))}>Load campaign report</button>{report&&<div className="warehouseTableScroll"><table className="warehouseStockTable campaignPerformanceTable"><thead><tr><th>Campaign</th><th>Redemptions</th><th>Cancelled</th><th>Non-cancelled order value (PKR)</th><th>Discount (PKR)</th></tr></thead><tbody>{report.map(r=><tr key={r.code||r.couponCode}><td><strong style={{color:"var(--ink)",overflowWrap:"anywhere"}}>{r.couponCode||r.code||"—"}</strong></td><td>{r.redemptions}</td><td>{r.cancelled}</td><td>{r.orderValue.toLocaleString()}</td><td>{r.discount.toLocaleString()}</td></tr>)}</tbody></table></div>}</section>}
    <form className="form" onSubmit={save}>
      <fieldset><legend>Discount stacking policy</legend>{[["stack","Allow checkout discounts to combine"],["newsletter","Allow newsletter + coupon"],["loyalty","Allow loyalty + other discounts"]].map(([k,l])=><label className="check" key={k}><input type="checkbox" checked={policy[k]} onChange={e=>setPolicy(p=>({...p,[k]:e.target.checked}))}/>{l}</label>)}<label>Maximum combined checkout discount (%)<input type="number" min="1" max="100" value={policy.maxPercent} onChange={e=>setPolicy(p=>({...p,maxPercent:Number(e.target.value)}))}/></label></fieldset><fieldset><legend>Checkout coupon codes</legend>
      <p className="muted">Coupons apply to the discounted product subtotal, not shipping. One coupon code per order; newsletter and loyalty combination follows your stacking policy. Start and expiry dates use Pakistan time. Redemption limits include cancelled orders and are counted by coupon code in existing orders.</p>
      {coupons.map((c,i)=><fieldset key={i} className="marketingCoupon"><legend>Coupon {i+1}</legend>
        <label className="check"><input type="checkbox" checked={c.enabled} onChange={e=>change(i,"enabled",e.target.checked)}/>Enabled</label>
        <div className="promotionGrid3"><Field label="Coupon code" value={c.code} required maxLength={32} pattern="[A-Z0-9_\\-]{3,32}" onChange={e=>change(i,"code",normalizeCoupon(e.target.value))}/>
        <label>Discount type<select value={c.kind} onChange={e=>change(i,"kind",e.target.value)}><option value="Percent">Percentage</option><option value="Fixed">Fixed PKR</option><option value="BOGO">Buy X Get Y (same or different product)</option></select></label>
        <Field label={c.kind==="BOGO"?"Rule value (positive; BOGO uses quantities)":c.kind==="Percent"?"Discount (%)":"Discount (PKR)"} type="number" min=".01" max={c.kind==="Percent"?100:10000000} step=".01" required value={Number.isNaN(c.value)?"":c.value} onChange={e=>change(i,"value",e.target.valueAsNumber)}/>
        <label>Applies to<select value={c.scope||"all"} onChange={e=>change(i,"scope",e.target.value)}><option value="all">All products</option><option value="product">Specific product</option><option value="category">Category</option></select></label>{c.scope==="product"&&<Field label="Product ID" type="number" min="1" step="1" required value={c.targetProduct||""} onChange={e=>change(i,"targetProduct",e.target.valueAsNumber)}/>}{c.scope==="category"&&<Field label="Category name" required value={c.targetCategory||""} onChange={e=>change(i,"targetCategory",e.target.value)}/>}<Field label="Minimum eligible quantity" type="number" min="0" step="1" value={c.minimumQty??0} onChange={e=>change(i,"minimumQty",e.target.valueAsNumber)}/>{c.kind==="BOGO"&&<><small>Choose the qualifying product and add both paid and gift units to the bag.</small><Field label="Buy quantity" type="number" min="1" max="100" step="1" value={c.buyQty??1} onChange={e=>change(i,"buyQty",e.target.valueAsNumber)}/><Field label="Gift product ID (blank = same product)" type="number" min="1" step="1" value={c.giftProduct??""} onChange={e=>change(i,"giftProduct",e.target.value?e.target.valueAsNumber:null)}/><Field label="Free quantity" type="number" min="1" max="100" step="1" value={c.getQty??1} onChange={e=>change(i,"getQty",e.target.valueAsNumber)}/></>}<Field label="Minimum order subtotal (PKR)" type="number" min="0" max="10000000" step=".01" required value={Number.isNaN(c.minimum)?"":c.minimum} onChange={e=>change(i,"minimum",e.target.valueAsNumber)}/>
        <Field label="Start date (optional)" type="date" value={c.starts||""} onChange={e=>change(i,"starts",e.target.value)}/><Field label="Maximum discount (PKR; 0 = unlimited)" type="number" min="0" max="10000000" step=".01" value={c.maxDiscount??0} onChange={e=>change(i,"maxDiscount",e.target.valueAsNumber)}/><Field label="Total redemption limit (0 = unlimited)" type="number" min="0" max="1000000" step="1" value={c.usageLimit??0} onChange={e=>change(i,"usageLimit",e.target.valueAsNumber)}/><label className="check"><input type="checkbox" checked={!!c.automatic} onChange={e=>change(i,"automatic",e.target.checked)}/> Automatically apply when eligible</label><Field label="Limit per signed-in customer (0 = unlimited)" type="number" min="0" max="1000" step="1" value={c.customerLimit??0} onChange={e=>change(i,"customerLimit",e.target.valueAsNumber)}/><label>Customer segment<select value={c.segment||"all"} onChange={e=>change(i,"segment",e.target.value)}><option value="all">All customers</option><option value="new">New account (0 delivered orders)</option><option value="returning">Returning (1+ delivered orders)</option><option value="loyal">Loyal (3+ delivered orders)</option></select></label><Field label="Last valid date (optional)" type="date" value={c.expires} onChange={e=>change(i,"expires",e.target.value)}/>
        <button className="remove" type="button" onClick={()=>{if(popup.coupon===c.code)patch("coupon","");setCoupons(rows=>rows.filter((_,j)=>i!==j));}}>Remove coupon</button></div>
      </fieldset>)}
      <button type="button" className="secondary" disabled={coupons.length>=30} onClick={()=>setCoupons(rows=>[...rows,{code:"",kind:"Percent",value:10,minimum:0,starts:"",expires:"",maxDiscount:0,usageLimit:0,automatic:false,customerLimit:0,enabled:true}])}>Add coupon</button>
      </fieldset>
      <fieldset><legend>Promotional popup</legend>
        <label className="check"><input type="checkbox" checked={popup.enabled} onChange={e=>patch("enabled",e.target.checked)}/>Enable promotional popup</label>
        <div className="promotionGrid2"><Field label="Campaign heading" maxLength={100} value={popup.title} onChange={e=>patch("title",e.target.value)}/>
        <label>Campaign message<textarea rows={3} maxLength={1000} value={popup.message} onChange={e=>patch("message",e.target.value)}/></label></div>
        <fieldset className="smartPromotionControls"><legend>Design studio</legend>
          <p className="muted">Enter your wording. The system creates the gradient and frosted-glass artwork automatically. No design experience or paid AI service needed.</p>
          <div className="promotionGrid3"><label>Design mode<select value={popup.designMode} onChange={e=>patch("designMode",e.target.value)}>
            <option value="auto">Auto design (text only)</option>
            <option value="image">Uploaded image + glass overlay</option>
            <option value="manual">Manual preset selection (image optional)</option>
          </select></label>
          <label>Theme mood<select value={popup.designMood} onChange={e=>{const mood=e.target.value;setPopup(p=>({...p,designMood:mood,designId:randomDesign(mood,p.designId)}));}}>{moods.map(m=><option key={m}>{m}</option>)}</select></label>
          <button type="button" className="secondary" onClick={()=>setPopup(p=>({...p,designId:randomDesign(p.designMood,p.designId)}))}>✦ Regenerate design</button></div>
          <div className={"promotionGrid3 promotionDesignAssets "+(popup.designMode==="image"?"promotionImageOnly":"")}>{popup.designMode==="manual" && <label>Choose design<select value={popup.designId} onChange={e=>patch("designId",Number(e.target.value))}>{designs.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>}
          {popup.designMode!=="auto" && <>
            <Field label="Banner image HTTPS URL" value={popup.image.startsWith("data:")?"":popup.image} onChange={e=>patch("image",e.target.value.trim())}/>
            <ImageField label="Upload promotion image" value={popup.image} onChange={v=>patch("image",v)} error={a.setMessage}/>
          </>}</div>
          <small>Current design: {getDesign(popup.designId).name} · 24 available designs</small>
        </fieldset>
        <div className="promotionGrid3"><Field label="Action button label" maxLength={60} value={popup.button} onChange={e=>patch("button",e.target.value)}/>
        <label>Advertised coupon<select value={popup.coupon} onChange={e=>patch("coupon",e.target.value)}><option value="">None</option>{coupons.filter(c=>c.enabled && c.code).map((c,i)=><option key={i} value={c.code}>{c.code}</option>)}</select></label>
        <label>Display frequency<select value={popup.frequency} onChange={e=>patch("frequency",e.target.value)}><option value="session">Once per browser session</option><option value="visit">Each selected page visit</option></select></label></div>
        <p>Show popup on:</p>
        {[["home","Home / catalog"],["product","Product details"],["checkout","Checkout"]].map(([id,label])=><label className="check" key={id}><input type="checkbox" checked={popup.pages.includes(id)} onChange={e=>patch("pages",e.target.checked?[...popup.pages,id]:popup.pages.filter(p=>p!==id))}/>{label}</label>)}

        <div className="smartPromotionPreview"><PromotionArtwork campaign={popup} preview/></div>
        <div className="smartPromotionActions"><button type="button" className="secondary" onClick={()=>preview.current.showModal()}>Open full popup preview</button>
        <button type="button" className="secondary" disabled={exporting} onClick={exportImage}>{exporting?"Generating image…":"Save generated PNG image"}</button></div>
        <dialog ref={preview} className="campaignPopup smartPromotionDialog" aria-label="Promotion preview" onClick={e=>{if(e.target===preview.current)preview.current.close();}}><PromotionArtwork campaign={popup} preview onClose={()=>preview.current.close()}/></dialog>
      </fieldset>
      <Message text={a.message}/><button className="cta" disabled={a.busy}>Save marketing settings</button>
    </form>
  </section>;
}
