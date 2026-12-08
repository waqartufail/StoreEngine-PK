import React from "react";
import {Search,X} from "lucide-react";
import "./storefrontPolish.css";
export default function TemplateSearchField({label="Search templates",value,onChange,placeholder="Search template name or business"}){
 return <div className="bzTemplateSearchField"><label className="bzTemplateSearchLabel">{label}<span className="bzTemplateSearchControl"><Search aria-hidden="true" size={18}/><input className="bzTemplateSearchInput" type="search" value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} autoComplete="off"/></span></label>{value&&<button className="bzTemplateSearchClear" type="button" aria-label="Clear template search" onClick={()=>onChange("")}><X size={15}/></button>}</div>;
}
