import React from "react";
import {Field} from "./ui";
export default function SeoFields({value={},onChange,fallback=""}){
 const update=(key,v)=>onChange({...value,[key]:v});
 return <fieldset className="form"><legend>Search engine optimization (SEO)</legend>
 <Field label="SEO title (optional)" value={value.title||""} maxLength={120} onChange={e=>update("title",e.target.value)}/><small>{(value.title||"").length}/120 · Aim for about 50–60 characters.</small>
 <label>Meta description<textarea rows={3} maxLength={320} value={value.description||""} onChange={e=>update("description",e.target.value)}/></label><small>{(value.description||"").length}/320 · Aim for about 150–160 characters.</small>
 <label className="check"><input type="checkbox" checked={!!value.noindex} onChange={e=>update("noindex",e.target.checked)}/> Request search engines not to index this page</label>
 <div className="panel"><small>Search result preview (illustrative)</small><h3 style={{color:"#2563eb"}}>{value.title||fallback||"Page title"}</h3><p>{value.description||"A description may be generated from the page content."}</p></div>
 <small>Search engines may rewrite snippets. Noindex is a crawler instruction, not access control.</small></fieldset>;
}
