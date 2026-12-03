import React,{useState,useId} from "react";
import {descriptionSuggestions} from "./seoDescription.js";
import {Field} from "./ui";
export default function SeoFields({value={},onChange,fallback="",context}){
 const descriptionId=useId();
 const [suggestions,setSuggestions]=useState([]);
 function generate(){const rows=descriptionSuggestions(context||{record:{name:fallback}});setSuggestions(rows);const index=rows.indexOf(value.description);update("description",rows[(index+1)%rows.length]||"");}
 const update=(key,v)=>onChange({...value,[key]:v});
 return <fieldset className="form"><legend>Search engine optimization (SEO)</legend>
 <Field label="SEO title (optional)" value={value.title||""} maxLength={120} onChange={e=>update("title",e.target.value)}/><small>{(value.title||"").length}/120 · Aim for about 50–60 characters.</small>
 <div><label htmlFor={descriptionId}>Meta description</label><div style={{position:"relative",minWidth:0}}><textarea id={descriptionId} rows={5} maxLength={320} value={value.description||""} style={{width:"100%",boxSizing:"border-box",paddingTop:"48px"}} onChange={e=>update("description",e.target.value)}/><button type="button" className="secondary" style={{position:"absolute",top:"8px",right:"8px",fontSize:"12px",minHeight:"30px",padding:"4px 10px"}} onClick={generate}>✦ Auto Generate</button></div></div>{suggestions.length>0&&<label>Suggested descriptions<select value={suggestions.includes(value.description)?value.description:""} onChange={e=>{if(e.target.value)update("description",e.target.value);}}><option value="">Choose a suggestion</option>{suggestions.map((v,i)=><option key={v} value={v}>{i+1}. {v}</option>)}</select></label>}<small>Generated from store or product information. Review before saving. No ranking guarantee.</small><small>{(value.description||"").length}/320 · Aim for about 150–160 characters.</small>
 <label className="check"><input type="checkbox" checked={!!value.noindex} onChange={e=>update("noindex",e.target.checked)}/> Request search engines not to index this page</label>
 <div className="panel"><small>Search result preview (illustrative)</small><h3 style={{color:"#2563eb"}}>{value.title||fallback||"Page title"}</h3><p>{value.description||"A description may be generated from the page content."}</p></div>
 <small>Search engines may rewrite snippets. Noindex is a crawler instruction, not access control.</small></fieldset>;
}
