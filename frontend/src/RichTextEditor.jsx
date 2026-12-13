import React,{useRef,useLayoutEffect,useState} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import "./richText.css";
const prefix="<!--buildzy-rich-v1-->";
export const isRichText=v=>typeof v==="string"&&v.startsWith(prefix);
const tags=new Set("P DIV SPAN BR B STRONG I EM U S STRIKE H1 H2 H3 H4 H5 H6 UL OL LI BLOCKQUOTE HR A IMG TABLE THEAD TBODY TR TH TD FONT".split(" "));
const fonts=["Arial","Georgia","Verdana","Tahoma","Times New Roman","Courier New"];
const safeUrl=v=>{try{const u=new URL(v);return u.protocol==="https:"?u.href:"";}catch{return "";}};
export function cleanRich(html,{allowImages=true}={}){
 const doc=new DOMParser().parseFromString(html,"text/html"),out=document.createElement("div");
 function copy(n,parent){if(n.nodeType===3){parent.append(document.createTextNode(n.textContent));return;}if(n.nodeType!==1)return;const tag=n.tagName;if(["SCRIPT","STYLE","IFRAME","OBJECT","SVG","MATH","TEMPLATE"].includes(tag))return;if(!tags.has(tag)){for(const child of n.childNodes)copy(child,parent);return;}
 const el=document.createElement(tag.toLowerCase());if(tag==="A"){const url=safeUrl(n.getAttribute("href"));if(url){el.href=url;el.target="_blank";el.rel="noopener noreferrer";}}if(tag==="IMG"){if(!allowImages)return;const url=safeUrl(n.getAttribute("src"));if(!url)return;el.src=url;el.alt=n.getAttribute("alt")||"";el.referrerPolicy="no-referrer";}
 if(tag==="OL"&&/^\d{1,9}$/.test(n.getAttribute("start")||""))el.setAttribute("start",n.getAttribute("start"));
 for(const k of ["color","backgroundColor"]){const v=n.style[k];if(/^(#[0-9a-f]{3,8}|rgba?\([\d., %]+\)|[a-z]+)$/i.test(v))el.style[k]=v;}
 if(["left","center","right","justify"].includes(n.style.textAlign))el.style.textAlign=n.style.textAlign;
 if(fonts.includes(n.style.fontFamily.replace(/["']/g,"")))el.style.fontFamily=n.style.fontFamily;
 if(/^(1[0-9]|2[0-9]|3[0-6])px$/.test(n.style.fontSize))el.style.fontSize=n.style.fontSize;
 if(["bold","normal","700"].includes(n.style.fontWeight))el.style.fontWeight=n.style.fontWeight;
 if(["italic","normal"].includes(n.style.fontStyle))el.style.fontStyle=n.style.fontStyle;
 if(["underline","line-through"].includes(n.style.textDecoration))el.style.textDecoration=n.style.textDecoration;
 if(tag==="FONT"){const color=n.getAttribute("color")||"";if(/^#[0-9a-f]{6}$/i.test(color))el.style.color=color;const face=n.getAttribute("face");if(fonts.includes(face))el.style.fontFamily=face;const size=Number(n.getAttribute("size"));if(size>=1&&size<=7)el.style.fontSize=[10,13,16,18,24,32,36][size-1]+"px";}
 for(const child of n.childNodes)copy(child,el);parent.append(el);}
 for(const n of doc.body.childNodes)copy(n,out);return out.innerHTML;
}
export function RichContent({value,allowImages=true}){return <div className="formattedDetails bzRichContent" dangerouslySetInnerHTML={{__html:cleanRich(value.slice(prefix.length),{allowImages})}}/>;}
export default function RichTextEditor({value="",onChange,legacy,maxLength=16000,label="Full product description",allowTable=true,allowLinks=true,allowImages=true}){
 const box=useRef(null),last=useRef(null),range=useRef(null),[notice,setNotice]=useState(""),[full,setFull]=useState(false);
 useLayoutEffect(()=>{if(value===last.current)return;const html=isRichText(value)?value.slice(prefix.length):value?renderToStaticMarkup(legacy):"";box.current.innerHTML=cleanRich(html,{allowImages});last.current=value;range.current=null;},[value]);
 function save(){const next=prefix+cleanRich(box.current.innerHTML,{allowImages});if(next.length>maxLength){setNotice("Formatted content exceeds "+maxLength+" characters. Reduce content before saving.");return;}setNotice("");last.current=next;onChange(next);}
 function remember(){const s=window.getSelection();if(s?.rangeCount&&box.current.contains(s.anchorNode)&&box.current.contains(s.focusNode))range.current=s.getRangeAt(0).cloneRange();}
 function command(name,arg){box.current.focus();if(range.current){const s=window.getSelection();s.removeAllRanges();s.addRange(range.current);}document.execCommand(name,false,arg);remember();save();}
 const button=(name,cmd,arg)=> <button key={name} type="button" title={name} aria-label={name} onMouseDown={e=>e.preventDefault()} onClick={()=>command(cmd,arg)}>{name}</button>;
 function urlCommand(cmd){const url=safeUrl(window.prompt("HTTPS URL")||"");if(url)command(cmd,url);}
 return <div className={"bzRichEditor"+(full?" bzRichFull":"")}><div className="bzRichLabel">{label}</div><div className="bzRichToolbar" role="toolbar" aria-label="Text formatting">
 <select aria-label="Paragraph style" defaultValue="p" onChange={e=>command("formatBlock",e.target.value)}>{["p","h1","h2","h3","h4","h5","h6","blockquote"].map(t=><option key={t} value={t}>{t==="p"?"Normal text":t==="blockquote"?"Quote":t.toUpperCase()}</option>)}</select>
 <select aria-label="Font" defaultValue="Arial" onChange={e=>command("fontName",e.target.value)}>{fonts.map(f=><option key={f}>{f}</option>)}</select>
 <select aria-label="Font size" defaultValue="3" onChange={e=>command("fontSize",e.target.value)}>{[10,13,16,18,24,32,36].map((n,i)=><option key={n} value={i+1}>{n}px</option>)}</select>
 {button("Undo","undo")}{button("Redo","redo")}{button("B","bold")}{button("I","italic")}{button("U","underline")}{button("Strike","strikeThrough")}
 <label title="Text color">A<input aria-label="Text color" type="color" onChange={e=>command("foreColor",e.target.value)}/></label><label title="Highlight">Highlight<input aria-label="Highlight" type="color" onChange={e=>command("hiliteColor",e.target.value)}/></label>
 {button("Left","justifyLeft")}{button("Center","justifyCenter")}{button("Right","justifyRight")}{button("Justify","justifyFull")}{button("• List","insertUnorderedList")}{button("1. List","insertOrderedList")}{button("Indent","indent")}{button("Outdent","outdent")}
 {allowLinks&&<><button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>urlCommand("createLink")}>Link</button>{button("Unlink","unlink")}{allowImages&&<button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>urlCommand("insertImage")}>Image</button>}</>}
 {allowTable&&button("Table","insertHTML","<table><tbody><tr><th>Heading</th><th>Heading</th></tr><tr><td>Text</td><td>Text</td></tr></tbody></table><p><br></p>")}{button("Line","insertHorizontalRule")}{button("Clear","removeFormat")}<button type="button" onClick={()=>setFull(!full)}>{full?"Exit full screen":"Full screen"}</button></div>
 <div ref={box} className="bzRichContent bzRichInput" role="textbox" aria-label={label} aria-multiline="true" contentEditable suppressContentEditableWarning onInput={save} onMouseUp={remember} onKeyUp={remember} onBlur={remember} onPaste={e=>{e.preventDefault();const html=e.clipboardData.getData("text/html");if(html)command("insertHTML",cleanRich(html,{allowImages}));else command("insertText",e.clipboardData.getData("text/plain"));}} onDrop={e=>e.preventDefault()}/>
 <small role="status">{notice||"Rich text editor"}</small></div>;
}
