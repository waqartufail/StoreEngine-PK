import {parseProductTags,productTagChoices,productTagKey} from "../../checkout-service/productTags.mjs";
import InventoryTools, {Barcode,printBarcode} from "./InventoryTools";
import NetSize from "./NetSize";
import { CoverPhoto } from "./ProductMedia";
import React, { useState } from "react";
import { api, Field, Select, Message, useAction, money } from "./ui";
const blank = {
  name: "",
  description: "",
  category: "General",
  tagText: "",
  price: "",
  stock: 0,
  sku: "",
  barcode: "",
  published: true,
  productType:"physical",publishAt:"",bundleItems:[],customFields:[],
  variants: [],
  variantOptionName: "",
  variantPlaceholder: "",
  defaultVariantId: "",
  costPrice: 0,
  lowStockThreshold: 5,
  netQuantity: "",
  netUnit: "g",
  weightKg: 0.5,
  shippingCharge: 0,
  imageUrl: "",
  promoKind: "None",
  promoValue: 0,
  promoLabel: "",
  version: 0,
};
export default function Products({ products, reload }) {
  const [p, set] = useState({ ...blank }),
    [name, find] = useState(""),
    [stock, filter] = useState("All");
  const a = useAction();
  const availableTags=productTagChoices(products);
  const [mediaBusy, setMediaBusy] = useState(false);
  function edit(row) {
    setMediaBusy(false);
    set({
      ...row,
      tagText:(row.tags || []).join(", "),
      sku: row.sku ?? "",
      barcode: row.barcode ?? "",
      published: row.published !== false,
      productType:row.productType||"physical",publishAt:row.publishAt||"",bundleItems:row.bundleItems||[],customFields:row.customFields||[],
      variants: row.variants || [],
      variantOptionName: row.variantOptionName || "",
      variantPlaceholder: row.variantPlaceholder || "",
      defaultVariantId: row.defaultVariantId || "",
      costPrice: row.costPrice ?? 0,
      lowStockThreshold: row.lowStockThreshold ?? 5,
      netQuantity: row.netQuantity ?? "",
      netUnit: row.netUnit || "g",
    });
    document
      .querySelector("#product-editor")
      ?.scrollIntoView({ block: "start" });
  }
  function field(key, label, props = {}) {
    return (
      <Field
        label={label}
        value={p[key]}
        {...props}
        onChange={(e) => set({ ...p, [key]: e.target.value })}
      />
    );
  }
  async function save(e) {
    e.preventDefault();
    if (mediaBusy) return;
    await a.run(async () => {
      const {tagText,...fields}=p;
      const payload = {
        ...fields,
        tags:parseProductTags(tagText),
        netQuantity: p.netQuantity === "" ? null : Number(p.netQuantity),
        netUnit: p.netQuantity === "" ? "" : p.netUnit,
      };
      for (const k of [
        "price",
        "stock",
        "costPrice",
        "lowStockThreshold",
        "weightKg",
        "shippingCharge",
        "promoValue",
      ])
        payload[k] = Number(payload[k]);
      payload.bundleItems=(p.bundleItems||[]).map(i=>({productId:Number(i.productId),quantity:Number(i.quantity)}));
      payload.defaultVariantId = p.variants?.some(v=>v.id===p.defaultVariantId) ? p.defaultVariantId : "";
      payload.variants = (p.variants || []).map(v=>({...v,stock:Number(v.stock)}));
      if(payload.variants.length) payload.stock = payload.variants.reduce((sum,v)=>sum+v.stock,0);
      await api(
        "/admin/products" + (p.id ? "/" + p.id : ""),
        p.id ? "PUT" : "POST",
        payload,
      );
      await reload();
      edit(blank);
      a.setMessage("Product saved.");
    });
  }
  async function remove(row) {
    if (!confirm("Remove " + row.name + " from the store catalog?")) return;
    await a.run(async () => {
      await api(
        "/admin/products/" + row.id + "?version=" + row.version,
        "DELETE",
      );
      if (p.id === row.id) edit(blank);
      await reload();
      a.setMessage("Product removed.");
    });
  }
  const filtered = products.filter(
    (x) =>
      x.name.toLowerCase().includes(name.toLowerCase()) &&
      (stock === "All" || (stock === "Low Stock" ? x.stock > 0 && x.stock <= (x.lowStockThreshold ?? 5) : (stock === "In Stock") === (x.stock > 0))),
  );
  return (
    <>
      <Message text={a.message} />
      <style>{`.productAdditionLayout{display:grid;grid-template-columns:minmax(0,1fr);gap:18px;width:100%}.productAdditionLayout>section{min-width:0}.productAdditionForm{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;align-items:start}.productAdditionForm>*,.productAdditionColumn>*{min-width:0;max-width:100%}.productAdditionColumn{display:grid;gap:12px;align-content:start;min-width:0}.productAdditionWide{grid-column:1/-1;min-width:0}.productAdditionForm .productSaveActions{gap:14px!important;column-gap:14px!important;row-gap:14px!important}.productAdditionForm .productSaveActions>button{margin:0}.productCompactPair,.productVariantColumns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-items:end;min-width:0}.productCompactPair>*{min-width:0}.productCompactPair input,.productCompactPair select{width:100%;min-width:0;box-sizing:border-box;padding-inline:8px}.productVariantColumns{grid-template-columns:repeat(3,minmax(0,1fr))}.productVariantColumns>*{min-width:0}.productBarcodeAction{align-self:center;display:flex;align-items:center}.productBarcodePreview{min-height:78px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-width:0}.productBarcodePreview svg{max-height:64px;width:100%}.productBarcodePreview button{font-size:12px;padding:4px 10px;min-height:28px}.productPublication{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px}.productPublication .check{display:flex;align-items:center;gap:8px}.productBarcodeArrow{color:var(--accent);font-size:24px;line-height:1;animation:barcodeArrowUp 1s ease-in-out infinite}@keyframes barcodeArrowUp{0%,100%{transform:translateY(2px);opacity:.65}50%{transform:translateY(-4px);opacity:1}}@media(prefers-reduced-motion:reduce){.productBarcodeArrow{animation:none}}.productAdditionForm .productCustomFieldRow{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:12px;align-items:end;padding-right:12px;box-sizing:border-box}.productAdditionForm .productCustomFieldRow>.remove{justify-self:end;width:auto;margin:0 2px 0 0}.productAdditionForm .productVariantColumns>label{min-width:0;width:100%;box-sizing:border-box}.productAdditionForm .productVariantColumns>label input{display:block;width:100%;box-sizing:border-box;margin-inline:0}.productAdditionForm .productVariantColumns>.variantRemoveAligned{grid-column:3;justify-self:end;max-width:100%;width:auto;min-width:0;margin:0;box-sizing:border-box}@media(max-width:680px){.productAdditionForm .productVariantColumns>.variantRemoveAligned{grid-column:1}}.productAdditionLayout .productRow{width:100%}.productAdditionLayout .adminFilters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end;gap:12px}@media(max-width:900px){.productAdditionForm{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}}@media(max-width:680px){.productAdditionForm,.productAdditionLayout .adminFilters,.productVariantColumns,.productAdditionForm .productCustomFieldRow{grid-template-columns:minmax(0,1fr)}.productPublication{align-items:flex-start}.productBarcodeArrow{align-self:center}}`}</style>
      <div className="productAdditionLayout">
        <section id="product-editor" className="panel">
          <h3>{p.id ? "Edit product" : "Add a product"}</h3>
          <form className="form productAdditionForm" onSubmit={save}>
            {field("name","Product name",{required:true,maxLength:160})}
            <div className="productAdditionColumn">{p.productType==="bundle"?<p>Stock calculated from bundle components</p>:!p.variants?.length?field("stock","Stock quantity",{type:"number",min:0,required:true}):<p>Total variant stock: {p.variants.reduce((sum,v)=>sum+Number(v.stock),0)}</p>}</div>
            <div className="productCompactPair">{field("netQuantity","Net quantity",{type:"number",min:p.netUnit==="pcs"?"1":".001",max:"10000000",step:p.netUnit==="pcs"?"1":".001",placeholder:p.netUnit==="pcs"?"e.g. 12":"e.g. 250"})}<Select label="Product unit" values={["g","ml","pcs"]} value={p.netUnit} onChange={e=>set(old=>({...old,netUnit:e.target.value}))}/></div>
            {field("description","Description")}
            {field("sku","SKU",{maxLength:80})}
            {field("weightKg","Packed shipping weight (kg)",{type:"number",step:".001",min:".001",required:true})}
            <div className="productAdditionColumn">{field("category","Category",{required:true,maxLength:1000,placeholder:"Honey, Gifts, Pantry"})}<small>Separate categories with commas.</small></div>
            <div className="productBarcodeAction"><button type="button" className="secondary" onClick={()=>set(old=>({...old,barcode:"BZ-"+crypto.randomUUID().replaceAll("-","").slice(0,16).toUpperCase()}))}>Generate barcode</button></div>
            <div className="productBarcodePreview" id="product-barcode" aria-live="polite">{p.barcode&&<><Barcode value={p.barcode}/><button type="button" className="secondary" onClick={()=>printBarcode(p.barcode)}>Print barcode</button></>}</div>
            <div className="productCompactPair">{field("price","Price (PKR)",{type:"number",step:".01",min:".01",required:true})}{field("costPrice","Cost price (PKR)",{type:"number",min:0,step:".01",required:true})}</div>
            <div className="productCompactPair">{field("lowStockThreshold","Low stock threshold",{type:"number",min:0,step:1,required:true})}{field("shippingCharge","Shipping charge (PKR)",{type:"number",step:".01",min:0,required:true})}</div>
            <div className="productPublication"><span className="productBarcodeArrow" aria-hidden="true">↑</span><label className="check"><input type="checkbox" checked={p.published!==false} onChange={e=>set(old=>({...old,published:e.target.checked}))}/> Published on storefront</label></div>
<fieldset className="productAdditionWide"><legend>Product tags</legend>
  <div className="productTwoColumns">
    {field("tagText","Product tags",{maxLength:1000,placeholder:"Most Selling, Summer Picks"})}
    {availableTags.length>0&&<label>Reuse a tag<select value="" onChange={e=>{const tag=e.target.value;if(tag)set(old=>{const parts=old.tagText.split(",").map(x=>x.trim()).filter(Boolean);return parts.some(x=>productTagKey(x)===productTagKey(tag))?old:{...old,tagText:[...parts,tag].join(", ")};});}}><option value="">Choose an existing tag</option>{availableTags.map(tag=><option key={tag} value={tag}>{tag}</option>)}</select></label>}
  </div>
  <button type="button" className="secondary" aria-pressed={p.tagText.split(",").some(t=>productTagKey(t)==="limited edition")} onClick={()=>set(old=>{
    const tags=old.tagText.split(",").map(t=>t.trim()).filter(Boolean);
    const marked=tags.some(t=>productTagKey(t)==="limited edition");
    return {...old,tagText:(marked?tags.filter(t=>productTagKey(t)!=="limited edition"):[...tags,"Limited Edition"]).join(", ")};
  })}>Limited Edition tag</button>
  <small>Separate tags with commas. Use the same tag on several products to group them or show a matching product-card badge in Canvas.</small>
</fieldset>
<fieldset className="productAdditionWide productAdvancedSettings"><legend>Advanced product settings</legend>
  <div className="productTwoColumns"><label>Product type<select value={p.productType} onChange={e=>set(old=>({...old,productType:e.target.value,bundleItems:[],variants:e.target.value==="bundle"?[]:old.variants}))}><option value="physical">Physical product</option><option value="bundle">Product bundle</option><option value="digital">Digital product</option></select></label>
  <Field label="Publish at (local time; optional)" type="datetime-local" value={p.publishAt?new Date(Date.parse(p.publishAt)-new Date(p.publishAt).getTimezoneOffset()*60000).toISOString().slice(0,16):""} onChange={e=>set(old=>({...old,publishAt:e.target.value?new Date(e.target.value).toISOString():""}))}/></div>
  <small>Published products appear automatically at the scheduled time. Hidden products stay hidden.</small>
  {p.productType==="digital"&&<p>Digital products require online payment. Admin sends the file or access manually after payment verification. No shipping charge for digital items.</p>}
  {p.productType==="bundle"&&<div className="form"><small>Bundle stock is calculated from physical non-variant component stock.</small>{p.bundleItems.map((item,i)=><div className="pair" key={i}><label>Component<select required value={item.productId} onChange={e=>set(old=>({...old,bundleItems:old.bundleItems.map((row,j)=>j===i?{...row,productId:Number(e.target.value)}:row)}))}><option value="">Select product</option>{products.filter(x=>x.id!==p.id&&(!x.productType||x.productType==="physical")&&!x.variants?.length).map(x=><option key={x.id} value={x.id}>{x.name} ({x.stock} available)</option>)}</select></label><Field label="Units per bundle" type="number" min="1" max="100" required value={item.quantity} onChange={e=>set(old=>({...old,bundleItems:old.bundleItems.map((row,j)=>j===i?{...row,quantity:e.target.value}:row)}))}/><button type="button" className="remove" onClick={()=>set(old=>({...old,bundleItems:old.bundleItems.filter((_,j)=>j!==i)}))}>Remove component</button></div>)}<button type="button" className="secondary" disabled={p.bundleItems.length>=20} onClick={()=>set(old=>({...old,bundleItems:[...old.bundleItems,{productId:"",quantity:1}]}))}>Add bundle component</button></div>}
  <h4>Custom fields / specifications</h4>{p.customFields.map((f,i)=><div className="productCustomFieldRow" key={i}>{["label","value"].map(k=><Field key={k} label={k==="label"?"Field name":"Value"} required maxLength={k==="label"?80:1000} value={f[k]} onChange={e=>set(old=>({...old,customFields:old.customFields.map((row,j)=>j===i?{...row,[k]:e.target.value}:row)}))}/>)}<button type="button" className="remove" onClick={()=>set(old=>({...old,customFields:old.customFields.filter((_,j)=>j!==i)}))}>Remove field</button></div>)}<button type="button" className="secondary" disabled={p.customFields.length>=20} onClick={()=>set(old=>({...old,customFields:[...old.customFields,{label:"",value:""}]}))}>Add custom field</button>
</fieldset>
<fieldset className="productAdditionWide" disabled={p.productType==="bundle"}><legend>Product variants</legend>
              <div className="productTwoColumns">{field("variantOptionName","Variant dropdown label",{maxLength:80,placeholder:"e.g. Flavor, Size, Packaging"})}{field("variantPlaceholder","Default dropdown text",{maxLength:120,placeholder:"e.g. Select your flavor"})}</div>
              <small>Customize the dropdown label and initial prompt for this product. Leave blank for a generic option selector. Customers must select an available variant.</small>
              <small>Each combination has its own SKU and stock. All variants use the product price.</small>
              {!!p.variants?.length&&<label>Default variant
                <select value={p.defaultVariantId||""} onChange={e=>{const defaultVariantId=e.target.value;set(old=>({...old,defaultVariantId}));}}>
                  <option value="">Let the customer choose</option>
                  {p.variants.map((v,i)=><option key={v.id} value={v.id}>{v.label||"Variant "+(i+1)}{Number(v.stock)>0?"":" (out of stock)"}</option>)}
                </select>
                <small>Customers choose an option if the default is out of stock.</small>
              </label>}
              {(p.variants || []).map((v,i)=><div key={v.id} className="panel form productVariantRow">
                <div className="productVariantColumns">
                {["label","sku","stock"].map(k=><Field key={k} label={k==="label"?(p.variantOptionName.trim()||"Variant")+" value":k==="sku"?"Variant SKU":"Variant stock"} value={v[k]} required type={k==="stock"?"number":"text"} min={k==="stock"?0:undefined} onChange={e=>set(old=>({...old,variants:old.variants.map((row,j)=>j===i?{...row,[k]:e.target.value}:row)}))}/>)}
                <Field label="Variant image URL (optional)" type="url" maxLength={800} value={v.imageUrl||""} onChange={e=>{const imageUrl=e.target.value;set(old=>({...old,variants:old.variants.map((row,j)=>j===i?{...row,imageUrl}:row)}))}}/>
                <button type="button" className="secondary variantRemoveAligned" onClick={()=>set(old=>({...old,defaultVariantId:old.defaultVariantId===v.id?"":old.defaultVariantId,variants:old.variants.filter(row=>row.id!==v.id)}))}>Remove variant</button>
                </div>
              </div>)}
              <button type="button" className="secondary" disabled={(p.variants || []).length>=100} onClick={()=>set(old=>({...old,variants:[...(old.variants || []),{id:crypto.randomUUID(),label:"",sku:"",stock:0}]}))}>Add variant</button>
            </fieldset>
            <small className="productAdditionWide">Estimated gross profit per unit (before other expenses): {money(Number(p.price || 0) - (p.promoKind === "Percent" ? Number(p.price || 0) * Number(p.promoValue || 0) / 100 : p.promoKind === "Fixed" ? Number(p.promoValue || 0) : 0) - Number(p.costPrice || 0))}</small>
            <div className="productAdditionWide"><CoverPhoto
              key={p.id || "new"}
              value={p.imageUrl}
              onBusy={setMediaBusy}
              onChange={(imageUrl) =>
                set((current) => ({ ...current, imageUrl }))
              }
            />
            <Field label="Flip card video URL (optional HTTPS MP4 or WebM)" type="url" maxLength={800} value={p.cardVideo||""} onChange={e=>set({...p,cardVideo:e.target.value})}/>
            </div>
            <div className="productAdditionWide pair productSaveActions">
            <button className="cta" disabled={a.busy || mediaBusy}>
              Save product
            </button>
            {p.id && (
              <button
                type="button"
                className="secondary"
                onClick={() => edit(blank)}
              >
                Cancel editing
              </button>
            )}
            </div>
          </form>
          {p.id && <section><h4>Inventory movement history</h4>{!(p.inventoryHistory || []).length && <p className="muted">No recorded movements yet.</p>}{[...(p.inventoryHistory || [])].reverse().map((m,i) => <div className="row" key={i}><small>{new Date(m.at).toLocaleString()} · {m.reason} · {m.before} → {m.after} ({m.delta > 0 ? "+" : ""}{m.delta})</small></div>)}</section>}
        </section>
        <section className="panel">
          <h3>
            Product stock ({filtered.length} / {products.length})
          </h3>
          <div className="adminFilters pair">
            <Field
              label="Product Name"
              placeholder="Search product"
              value={name}
              onChange={(e) => find(e.target.value)}
            />
            <Select
              label="Stock status"
              values={["All", "In Stock", "Out of Stock", "Low Stock"]}
              value={stock}
              onChange={(e) => filter(e.target.value)}
            />
            <button
              className="cta"
              onClick={() => {
                find("");
                filter("All");
              }}
            >
              Clear filters
            </button>
          </div>
          {filtered.map((x) => (
            <div className="row productRow" key={x.id} onClick={() => edit(x)}>
              <button
                className="record"
                onClick={(e) => {
                  e.stopPropagation();
                  edit(x);
                }}
              >
                <b>{x.name}</b>
                <NetSize product={x} />
                {x.sku && <small>SKU: {x.sku}</small>}
                {!!x.tags?.length&&<small>Tags: {x.tags.join(", ")}</small>}
                {x.published===false && <small>Hidden from storefront</small>}
                {x.publishAt && Date.parse(x.publishAt)>Date.now() && <small>Scheduled: {new Date(x.publishAt).toLocaleString()}</small>}
                {x.productType && x.productType!=="physical" && <small>Type: {x.productType}</small>}
                <small>Gross profit/unit: {money(Number(x.salePrice ?? x.price) - Number(x.costPrice ?? 0))}</small>
                {x.promoLabel && (
                  <small>
                    {x.promoLabel} · <del>{money(x.price)}</del>
                  </small>
                )}
                <small>
                  {money(x.salePrice)} · Stock {x.stock} · Packed {x.weightKg}{" "}
                  kg · Shipping {money(x.shippingCharge)}
                </small>
                <span className="statusPill">
                  {x.stock ? (x.stock <= (x.lowStockThreshold ?? 5) ? "Low Stock" : "In Stock") : "Out of Stock"}
                </span>
              </button>
              <button
                className="remove"
                disabled={a.busy}
                onClick={(e) => {
                  e.stopPropagation();
                  remove(x);
                }}
              >
                Remove
              </button>
            </div>
          ))}
          {!filtered.length && (
            <p className="muted">No products match these filters.</p>
          )}
        </section>
        <InventoryTools products={products} reload={reload} onEdit={edit}/>
      </div>
    </>
  );
}
