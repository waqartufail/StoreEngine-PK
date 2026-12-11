import React,{useId,useRef,useState} from "react";
import {Compass} from "lucide-react";
import {canvasFinderAnswers,canvasFinderLimit,canvasFinderTargets,canvasLink} from "../../checkout-service/buildzyCanvas.mjs";
import "./canvasProductFinder.css";
import {CanvasCopy} from "./CanvasInlineCopy";

export function CanvasProductFinder({config,heading,preview=false,resolve=()=>null}){
 const id=useId(),[choice,setChoice]=useState(""),first=useRef(null),result=useRef(null);
 const answers=canvasFinderAnswers(config),active=answers.find(a=>a.id===choice);
 if(answers.length<2||!config.question.trim())return preview?<p className="bzFinderHint">Add a question and at least two answers with recommendations.</p>:null;
 const target=active?resolve(active):null;
 function choose(next){
   setChoice(next);
   requestAnimationFrame(()=>{if(next)result.current?.focus({preventScroll:true});else first.current?.focus({preventScroll:true});});
 }
 return <div className="bzProductFinder">
   {heading}
   <h3 id={id}><Compass aria-hidden="true" size={21}/> <CanvasCopy field="finder.question">{config.question.trim()}</CanvasCopy></h3>
   <div className="bzFinderOptions" role="group" aria-labelledby={id}>
     {answers.map((answer,index)=><button key={answer.id} type="button" ref={index===0?first:null} aria-pressed={choice===answer.id} onClick={()=>choose(answer.id)}><CanvasCopy field={"finder.answers."+answer.id+".label"}>{answer.label.trim()}</CanvasCopy></button>)}
   </div>
   {active&&<div className="bzFinderResult" ref={result} tabIndex={-1} aria-label="Finder recommendation">
     <h4><CanvasCopy field={"finder.answers."+active.id+".title"}>{active.title.trim()||target?.title||"Your recommendation"}</CanvasCopy></h4>
     {active.description.trim()&&<p><CanvasCopy field={"finder.answers."+active.id+".description"}>{active.description.trim()}</CanvasCopy></p>}
     {target?.href&&<a href={target.href} className="cta" onClick={preview?e=>e.preventDefault():undefined}><CanvasCopy field={"finder.answers."+active.id+".action"}>{active.action.trim()||"View recommendation"}</CanvasCopy></a>}
     {!target?.href&&active.target!=="none"&&<p className="bzFinderHint">This recommendation link is not available.</p>}
     <button type="button" className="secondary" onClick={()=>choose("")}>Start over</button>
   </div>}
 </div>;
}

export function CanvasFinderEditor({config,Input,Select,Source,catalog=[],shelves=[],onChange}){
 const answers=config.answers||[],products=Object.fromEntries(catalog.filter(p=>p.published!==false&&Number.isSafeInteger(p.id)).map(p=>[String(p.id),p.name])),
  shelfNames=Object.fromEntries(shelves.map(s=>[s.id,s.label||"Product shelf"]));
 const update=(key,value)=>onChange({...config,[key]:value});
 const updateRow=(i,key,value)=>update("answers",answers.map((row,n)=>i===n?{...row,[key]:value}:row));
 function move(i,by){
  const next=[...answers],j=i+by;
  if(j<0||j>=next.length)return;
  [next[i],next[j]]=[next[j],next[i]];update("answers",next);
 }
 return <fieldset className="bzCanvasAppearanceControls">
   <legend>Finder question and answers</legend>
   <p>Set one question, then tell shoppers what to try for each answer. Add at least two complete choices for this control to appear on your storefront.</p>
   <Input label="Finder question" value={config.question} edit={v=>update("question",v)} maxLength={140}/>
   {answers.map((row,i)=>{
     const n=i+1;
     return <fieldset className="bzCanvasAppearanceControls" key={row.id}>
       <legend>Answer {n}</legend>
       <Input label={"Answer "+n+" label"} value={row.label} edit={v=>updateRow(i,"label",v)} maxLength={64}/>
       <Input label={"Answer "+n+" recommendation title"} value={row.title} edit={v=>updateRow(i,"title",v)} maxLength={100}/>
       <label>Answer {n} recommendation text<textarea value={row.description} rows={3} maxLength={360} onChange={e=>updateRow(i,"description",e.target.value)}/></label>
       <Select label={"Answer "+n+" destination"} value={row.target} choices={canvasFinderTargets} edit={v=>updateRow(i,"target",v)}/>
       {row.target==="product"&&<Select label={"Answer "+n+" product"} value={row.productId||""} choices={{"":"Choose a product",...products}} edit={v=>updateRow(i,"productId",Number(v)||0)}/>}
       {row.target==="shelf"&&<Select label={"Answer "+n+" shelf"} value={row.shelfId} choices={{"":"Choose a shelf on this page",...shelfNames}} edit={v=>updateRow(i,"shelfId",v)}/>}
       {row.target==="link"&&<Source label={"Answer "+n+" recommendation link"} value={row.href} edit={v=>updateRow(i,"href",v)} validator={canvasLink} inputType="text" hint="Use HTTPS or a page anchor like #catalog."/>}
       {row.target!=="none"&&<Input label={"Answer "+n+" link text"} value={row.action} edit={v=>updateRow(i,"action",v)} maxLength={40} placeholder="View recommendation"/>}
       <div className="bzVisualTabs">
         <button type="button" disabled={!i} aria-label={"Move answer "+n+" up"} onClick={()=>move(i,-1)}>↑</button>
         <button type="button" disabled={n===answers.length} aria-label={"Move answer "+n+" down"} onClick={()=>move(i,1)}>↓</button>
         <button type="button" onClick={()=>update("answers",answers.filter((_,j)=>i!==j))}>Remove answer {n}</button>
       </div>
     </fieldset>;
   })}
   <button type="button" disabled={answers.length>=canvasFinderLimit} onClick={()=>update("answers",[...answers,{id:"answer-"+crypto.randomUUID().slice(0,12),label:"",title:"",description:"",target:"none",productId:0,shelfId:"",href:"",action:""}])}>Add finder answer</button>
 </fieldset>;
}
