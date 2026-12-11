import React from "react";
import {CanvasCopy,CanvasTextButton} from "./CanvasInlineCopy";
import {canvasCartRows} from "../../checkout-service/buildzyCanvas.mjs";
import {paletteTokens} from "../../checkout-service/canvasAppearance.mjs";

export function CanvasCartSummary({config,fmt,count,subtotal,shipping,tax,discounts,total,t=s=>s,shippingLabel,chargesNote,children,action,estimated=false}){
 const {fill,ink}=paletteTokens(config.appearance);
 return <aside className="bzCheckoutSummary bzCanvasCartSummary" data-section="checkout-summary" data-canvas-hover={config.hover}
   style={{background:fill,color:ink}}>
  <div className="bzCanvasSummaryContents">
   <h3 className="bzCanvasEffectTarget"><CanvasCopy field="summaryTitle">{config.summaryTitle||t("Order summary")}</CanvasCopy></h3>
   {children}
   <dl className="bzCanvasCartTotals">
    {config.rows.map(k=><div key={k} data-summary-row={k}><dt>{t(canvasCartRows[k])}</dt><dd>{k==="quantity"?count:k==="subtotal"?fmt(subtotal):k==="shipping"?fmt(shipping):k==="tax"?fmt(tax):(discounts>0?"−":"")+fmt(discounts)}</dd></div>)}
    <div data-summary-row="total"><dt>{t(estimated?"Estimated total":"Total")}</dt><dd>{fmt(total)}</dd></div>
   </dl>
   {shippingLabel&&<small className="shippingCityNote">{shippingLabel}</small>}
   {chargesNote}
   {action}
  </div>
 </aside>;
}

export function CanvasCartPreview({config,flow,money,product,onEdit,editCopy}){
 const [qty,setQty]=React.useState(1);
 const placement=config.layout==="default"?(flow.entry==="drawer"&&flow.mode==="one"?"right-drawer":"page"):config.layout;
 const page=placement==="page",subtotal=product.salePrice*qty,shipping=150,tax=50,discounts=100;
 return <section className="bzVisualNative bzVisualCartPreview" data-cart-preview={placement} aria-label="Cart preview">
   <small>SAMPLE CART · DEMO AMOUNTS</small><h2><CanvasCopy field="title">{config.title||"Your bag"}</CanvasCopy> ({qty})</h2>
   {editCopy&&<CanvasTextButton edit={editCopy} label="Edit cart text"/>}
   {onEdit&&<button type="button" className="secondary" onClick={onEdit}>Edit cart layout & summary</button>}
   <div className="bzCanvasCartGrid" data-cart-summary={page?config.summary:"bottom"}>
    <div className="bzCanvasCartPreviewItem">
     {product.imageUrl&&<img src={product.imageUrl} alt=""/>}
     <strong>{product.name}</strong>{config.showUnitPrice&&<small>{money(product.salePrice)} each</small>}
     <div><button type="button" aria-label="Decrease sample quantity" disabled={qty<=1} onClick={()=>setQty(qty-1)}>−</button> {qty} <button type="button" aria-label="Increase sample quantity" onClick={()=>setQty(qty+1)}>+</button></div>
     {config.showAmount&&<b>{money(subtotal)}</b>}
    </div>
    <CanvasCartSummary {...{config,subtotal,shipping,tax,discounts}} fmt={money} count={qty} total={subtotal+shipping+tax-discounts} estimated action={<button type="button" className="cta" disabled>Checkout</button>}/>
   </div>
 </section>;
}
