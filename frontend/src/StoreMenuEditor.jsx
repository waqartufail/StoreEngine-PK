import React, { useState } from "react";
import { storeCategories } from "./categories";
import {
  bagDisplayOptions, blankMenuItem, menuAlignments, menuDensities, menuDestinations,
  menuPlacements, menuStyles, menuValidationError, readStoreMenu, menuColorModes, menuGradientDirections, readMenuAppearance,
} from "./menuConfig";

export default function StoreMenuEditor({ savedMenu, products = [], busy, save, headerLayout="inline", pages={}, draftMenu, onDraftChange }) {
  const [localMenu, setLocalMenu] = useState(() => readStoreMenu(savedMenu));
  const [notice, setNotice] = useState("");
  const [localRow,setLocalRow]=useState(headerLayout);
  const embedded=!!onDraftChange;
  const menu=embedded?draftMenu:localMenu;
  const rowLayout=embedded?draftMenu.row:localRow;
  const setMenu=edit=>embedded?onDraftChange(edit):setLocalMenu(edit);
  const setRowLayout=row=>embedded?onDraftChange(old=>({...old,row})):setLocalRow(row);
  const categories = storeCategories(products);
  const appearance=readMenuAppearance(menu.appearance);
  const updateAppearance=(key,value)=>setMenu(old=>({...old,appearance:{...readMenuAppearance(old.appearance),[key]:value}}));
  const color=(name,key)=> <label className="menuEditorSwatch">{name}
    <span><input type="color" aria-label={name} value={appearance[key]||"#ffffff"} onChange={e=>updateAppearance(key,e.target.value)}/><code>{appearance[key]||"Auto"}</code></span>
  </label>;

  function update(key, value) { setMenu(old => ({ ...old, [key]: value })); }
  function setList(parent, edit) {
    setMenu(old => ({ ...old, items: parent === null ? edit(old.items) : old.items.map((item, i) =>
      i === parent ? { ...item, children: edit(item.children || []) } : item) }));
  }
  function change(parent, index, patch) {
    setList(parent, list => list.map((item, i) => i === index ? { ...item, ...patch } : item));
  }
  function add(parent = null) {
    setList(parent, list => list.length >= 20 ? list : [...list, blankMenuItem()]);
  }
  function remove(parent, index) {
    setList(parent, list => list.filter((_, i) => i !== index));
  }
  function move(parent, index, delta) {
    setList(parent, list => {
      if (index + delta < 0 || index + delta >= list.length) return list;
      const copy = [...list];
      [copy[index], copy[index + delta]] = [copy[index + delta], copy[index]];
      return copy;
    });
  }
  const select = (name, choices, value, onChange) =>
    <label>{name}<select aria-label={name} value={value} onChange={e => onChange(e.target.value)}>
      {Object.entries(choices).map(([key, text]) => <option value={key} key={key}>{text}</option>)}
    </select></label>;

  function itemEditor(item, index, parent = null) {
    const nested = parent !== null;
    const options = nested ? Object.fromEntries(Object.entries(menuDestinations).filter(([kind]) => kind !== "group")) : menuDestinations;
    const choices = item.kind === "category" ? categories.map(name => [name, name]) :
      item.kind === "product" ? products.map(product => [String(product.id), product.name]) : item.kind==="page"?Object.entries(pages).filter(([,p])=>p.published).map(([id,p])=>[id,p.title]):[];
    if (["category", "product", "page"].includes(item.kind) && item.value && !choices.some(([value]) => value === item.value))
      choices.unshift([item.value, item.value + " (saved)"]);
    return <fieldset className="menuEditorRow" key={(nested ? "sub-" + parent : "root") + "-" + index}>
      <legend>{nested ? "Submenu item" : item.kind === "group" ? "Dropdown group" : "Menu link"} {index + 1}</legend>
      <div className="menuEditorFields">
        <label>Display name<input maxLength={60} value={item.label} onChange={e => change(parent, index, { label: e.target.value })} placeholder="Menu label"/></label>
        {select("Opens", options, item.kind, kind => change(parent, index, { ...blankMenuItem(kind), label: item.label }))}
        {item.kind === "external" ? <label>Website URL (HTTPS)<input type="url" maxLength={2048} value={item.value} placeholder="https://example.com" onChange={e => change(parent, index, { value: e.target.value })}/></label>
          : ["category", "product", "page"].includes(item.kind) ? <label>{item.kind === "category" ? "Category" : item.kind==="page"?"Custom page":"Product"}
            <select value={item.value} onChange={e => change(parent, index, { value: e.target.value })}>
              <option value="">Choose {item.kind}</option>
              {choices.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select></label> : <span className="menuEditorHint">{item.kind === "group" ? "Dropdown with nested links" : "No extra destination needed"}</span>}
      <div className="menuEditorRowActions">
        <button type="button" className="secondary" disabled={index === 0} onClick={() => move(parent, index, -1)} aria-label="Move menu item up">↑ Up</button>
        <button type="button" className="secondary" disabled={index === (parent === null ? menu.items.length : menu.items[parent].children.length) - 1} onClick={() => move(parent, index, 1)} aria-label="Move menu item down">↓ Down</button>
        <button type="button" className="remove" onClick={() => remove(parent, index)}>Remove</button>
      </div></div>
      {item.kind === "group" && !nested && <div className="menuEditorChildren">
        <h4>{item.label || "Dropdown"} — submenu links</h4>
        {(item.children || []).map((child, subIndex) => itemEditor(child, subIndex, index))}
        <button type="button" className="secondary" disabled={(item.children || []).length >= 20} onClick={() => add(index)}>+ Add submenu link</button>
      </div>}
    </fieldset>;
  }

  function submit(e) {
    e.preventDefault();
    const issue = menuValidationError(menu);
    if (issue) { setNotice(issue); return; }
    setNotice("");
    save(menu,rowLayout);
  }

  const fields=<>



      <label className="check menuEditorEnabled">Show menu on storefront<input type="checkbox" checked={menu.enabled} onChange={e => update("enabled", e.target.checked)}/></label>
      <div className="menuEditorOptions">
        {select("Menu design", menuStyles, menu.style, value => update("style", value))}
        {select("Placement", menuPlacements, menu.placement, value => update("placement", value))}{menu.placement==="top"&&select("Header menu row",{inline:"Same header line","two-row":"Separate row below logo"},rowLayout,setRowLayout)}
        {select("Alignment", menuAlignments, menu.alignment, value => update("alignment", value))}
        {select("Spacing", menuDensities, menu.density, value => update("density", value))}
        {select("Bag / Cart button", bagDisplayOptions, menu.bagDisplay, value => update("bagDisplay", value))}
      </div>
      {embedded&&<fieldset className="menuEditorAppearance">
        <legend>Menu colors</legend>
        {select("Menu background",menuColorModes,appearance.mode,v=>updateAppearance("mode",v))}
        {appearance.mode==="solid"&&color("Menu background color","start")}
        {appearance.mode==="gradient"&&<>
          {color("Gradient start color","start")}{color("Gradient end color","end")}
          {select("Gradient direction",menuGradientDirections,appearance.direction,v=>updateAppearance("direction",v))}
        </>}
        {color("Menu text color","text")}
        {appearance.text&&<button type="button" className="secondary" onClick={()=>updateAppearance("text","")}>Reset text to auto</button>}
      </fieldset>}
      {!embedded&&<div className="menuEditorSample" data-style={menu.style} data-align={menu.alignment} data-density={menu.density}>
        <small>Design preview</small>
        <div>{menu.items.map((item, index) => <span key={index}>{item.label || "New link"}{item.kind === "group" ? " ▾" : ""}</span>)}</div>
      </div>}
      <div className="menuEditorHeading"><h3>Menu links ({menu.items.length})</h3>
        <button className="secondary" type="button" disabled={menu.items.length >= 20} onClick={() => add()}>+ Add menu link</button>
        <button className="secondary" type="button" disabled={menu.items.length >= 20} onClick={() => setList(null, list => [...list, blankMenuItem("group")])}>+ Add dropdown</button>
      </div>
      {menu.items.map((item, index) => itemEditor(item, index))}
  </>;
  if(embedded)return <div className="menuEditor bzCanvasMenuEditor">{fields}</div>;
  return <section className="panel menuEditor">
    <h2>Store menu setup</h2>
    <p className="muted">Choose where the menu appears, its style and the links it contains.</p>
    <form onSubmit={submit} className="form">{fields}
      {notice && <p role="alert" className="statusPill">{notice}</p>}
      <button className="cta" disabled={busy}>Save menu</button>
    </form>
  </section>;
}
