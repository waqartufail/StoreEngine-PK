import React,{useEffect,useId,useMemo,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {ArrowUp, X} from "lucide-react";
import {BuildzyMark} from "./BuildzyLogo";
import {api} from "./ui";
import {isPrivateHelpQuestion,matchWorkspaceGuide,workspaceGuides} from "./workspaceHelp.mjs";
import {hasActionableReferenceSteps,localDesignPlan,referenceForProvider} from "./workspaceReferences.mjs";
import "./workspaceHelp.css";

const actionCopy={
 en:{placeholder:"Ask how to do something in Buildzy",here:"Guide me on this screen",reset:"Clear chat",ask:"Send question",close:"Close Buildzy Help",privacy:"Don't enter passwords, payment details or customer information.",unmatched:"I couldn’t find a verified guide for that question. Tell me what you want to do and name the screen or button, or choose a topic below.",blocked:"Please remove private information and ask again in general terms. Nothing was sent to the AI provider.",ai:"Use AI for this chat",consent:"The provider receives your question, the previous question if any, and your screen. Keep sensitive details out; store records are never sent.",waiting:"Putting together your Buildzy steps…",providerFallback:"AI wasn’t available. I checked the built-in guides instead.",source:"Buildzy guide",aiSource:"AI answer · Based on Buildzy guides",english:"These steps are available in English.",exit:"If you’re in Canvas, use Exit Studio before switching screens.",onPage:"Open this screen"},
 roman:{placeholder:"Buildzy mein kya karna hai?",here:"Is screen ki help",reset:"Chat clear karein",ask:"Sawal bhejein",close:"Buildzy Help band karein",privacy:"Password, payment details ya customer ki private information na likhein.",unmatched:"Is sawal ke liye verified guide nahi mili. Batayein kya karna hai aur screen ya button ka naam likhein, ya neeche se topic choose karein.",blocked:"Private details hata kar general sawal poochein. AI provider ko kuch nahi bheja gaya.",ai:"Is chat ke liye AI use karein",consent:"AI ko yeh sawal, aik pichla sawal aur aapki screen bheji jati hai. Private details na likhein; store records nahi bheje jate.",waiting:"Buildzy ke steps tayyar kar raha hoon…",providerFallback:"AI available nahi thi, is liye built-in guides check ki hain.",source:"Buildzy guide",aiSource:"AI ka jawab · Buildzy guides par mabni",english:"Is guide ke steps filhaal English mein hain.",exit:"Agar Canvas khula hai to dusri screen ke liye pehle Exit Studio use karein.",onPage:"Ye screen kholein"}
};
const starters={admin:["firstProduct","csv","canvas","checkoutSetup"],owner:["manual:Global Markets","manual:Platform Support","manual:AI Provider"]};
export default function WorkspaceHelp({role="admin",screen,title,labels={},allowed,onNavigate,insideCanvas=false,canvasPage}){
 const [open,setOpen]=useState(false),[question,setQuestion]=useState(""),[language,setLanguage]=useState("en"),[messages,setMessages]=useState([]);
 const [ai,setAi]=useState(false),[consent,setConsent]=useState(false),[pending,setPending]=useState(false);
 const launcher=useRef(null),input=useRef(null),thread=useRef(null),request=useRef(0),serial=useRef(0),panel=useId(),heading=useId(),privacy=useId();
 const docs=useMemo(()=>workspaceGuides(role,allowed),[role,allowed]);
 const current=docs.find(d=>d.screen===screen),t=actionCopy[language];
 const name=d=>d.id.startsWith("manual:")?(labels[d.screen]||d.title):d.title;
 const topics=[...new Set([current,...(starters[role]||[]).map(id=>docs.find(d=>d.id===id)),...docs].filter(Boolean))].slice(0,4);
 const choices=topics.map(d=><button key={d.id} type="button" onClick={()=>show(d)}>{name(d)}</button>);
 useEffect(()=>{if(open)input.current?.focus();},[open]);

 useEffect(()=>{if(thread.current)thread.current.scrollTop=thread.current.scrollHeight;},[messages,pending,open]);
 useEffect(()=>{if(!open||role!=="admin")return;let live=true;
  api("/admin/workspace-help").then(r=>{if(live)setAi(r?.aiAvailable===true);}).catch(()=>{if(live)setAi(false);});
  return()=>{live=false;};
 },[open,role]);
 useEffect(()=>()=>{request.current++;},[]);
 function push(text,kind,doc,answer=null,aiMatched=false,fallback=false,askTopics=false){
  const id=++serial.current;setMessages(old=>[...old,{id,text,kind,doc,answer,aiMatched,fallback,askTopics,language}].slice(-20));
 }
 function show(doc){if(!doc||pending)return;push("", "answer",doc);}
 function close(){setOpen(false);launcher.current?.focus();}
 function clear(){request.current++;setPending(false);setMessages([]);setQuestion("");setConsent(false);input.current?.focus();}
 async function submit(e){
  e.preventDefault();
  const text=question.trim();if(!text||pending)return;
  setQuestion("");
  if(isPrivateHelpQuestion(referenceForProvider(text))){push(t.blocked,"answer");return;}
  const previous=[...messages].reverse().find(m=>m.kind==="question")?.text;
  push(text,"question");
  const plan=role==="admin"?localDesignPlan(text,language):null;
  const local=plan?null:matchWorkspaceGuide(text,screen,docs,labels);
  if(!(consent&&ai)){push(plan||local?"":t.unmatched,"answer",local,plan,false,false,!(plan||local));return;}
  const token=++request.current;setPending(true);
  let answer=null,fallback=false;
  try{
   const result=await api("/admin/workspace-help","POST",{question:text,previous,screen,page:insideCanvas?canvasPage:undefined,language,confirm:true});
   const generated=result?.status==="answered"?result.answer:null;
   answer=generated&&(!plan||hasActionableReferenceSteps(generated))?generated:null;
   if(answer&&plan?.links.length)answer={...answer,links:plan.links};
   // A valid but clarification-only response is replaced without showing an AI outage.
   fallback=!answer&&result?.status!=="reference-fallback"&&!generated;
  }catch{fallback=true;}
  if(token!==request.current)return;
  setPending(false);
  const displayed=answer||plan;
  push(displayed||local?"":t.unmatched,"answer",answer?null:local,displayed,Boolean(answer),fallback,!(displayed||local));
 }
 return createPortal(<div className="bzHelp" data-canvas={insideCanvas||undefined}>
  <button ref={launcher} type="button" className="bzHelpLaunch" aria-expanded={open} aria-controls={open?panel:undefined} aria-label="Buildzy Help" onClick={()=>open?close():setOpen(true)}>
   <span className="bzHelpMark"><BuildzyMark theme="royal" className="bzHelpBrandLogo"/></span><span className="bzHelpLabel">Help</span>
  </button>
  {open&&<section id={panel} className="bzHelpPanel" role="dialog" aria-labelledby={heading} onKeyDown={e=>{if(e.key==="Escape"){e.stopPropagation();close();}}}>
   <header className="bzHelpHeader"><div className="bzHelpMark"><BuildzyMark theme="royal" className="bzHelpBrandLogo"/></div><div><h2 id={heading}>Buildzy Help Assistant</h2><p>{title||"Buildzy Workspace"}</p></div><button type="button" aria-label={t.close} title={t.close} onClick={close}><X size={20}/></button></header>
   <div className="bzHelpTools"><label>Language <select value={language} onChange={e=>setLanguage(e.target.value)}><option value="en">English</option><option value="roman">Roman Urdu</option></select></label><button type="button" onClick={clear}>{t.reset}</button></div>
   <div ref={thread} role="log" aria-label="Help conversation" className="bzHelpThread" aria-live="polite">
    {!messages.length&&<div className="bzHelpWelcome"><strong>{language==="roman"?"Aaj kya karna hai?":"What would you like to do?"}</strong>
     <p>{language==="roman"?"Sawal poochein ya neeche se topic choose karein.":"Ask a question or choose a topic to get step-by-step help."}</p>
     {current&&<button type="button" onClick={()=>show(current)}>{t.here}</button>}
     <div className="bzHelpTopics">{choices}</div></div>}
    {messages.map(m=>{
     const copy=actionCopy[m.language],steps=m.doc&&(m.language==="roman"&&m.doc.roman?m.doc.roman:m.doc.en);
     const canNavigate=m.doc&&screen!==m.doc.screen&&onNavigate&&(!insideCanvas||m.doc.screen==="canvas");
     const related=m.answer?.guideIds.map(id=>docs.find(d=>d.id===id)).filter(Boolean)||[];
     const next=related.find(d=>d.screen!==screen);
     const canOpenNext=next&&onNavigate&&!insideCanvas;
     return <article key={m.id} className="bzHelpMsg" data-kind={m.kind}>
      {m.fallback&&<p>{copy.providerFallback}</p>}
      {m.doc&&<><small>{m.aiMatched?copy.aiSource:copy.source}</small><h3>{name(m.doc)}</h3>{m.language==="roman"&&!m.doc.roman&&<p>{copy.english}</p>}
       <ol>{steps.map((step,i)=><li key={i}>{step}</li>)}</ol>
       {canNavigate&&<button type="button" onClick={()=>{onNavigate(m.doc.screen);close();}}>{copy.onPage}</button>}
       {insideCanvas&&m.doc.screen!=="canvas"&&<p>{copy.exit}</p>}</>}
      {m.answer&&<><small>{m.aiMatched?copy.aiSource:copy.source}</small><h3>{m.answer.title}</h3><p>{m.answer.intro}</p>
       {m.answer.steps.length>0&&<ol>{m.answer.steps.map((step,i)=><li key={i}>{step}</li>)}</ol>}
       {m.answer.next&&<p>{m.answer.next}</p>}
       {!!m.answer.links.length&&<div className="bzHelpTopics" aria-label="Design references">{m.answer.links.map(link=><a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">{link.title}</a>)}</div>}
       {canOpenNext&&<button type="button" onClick={()=>{onNavigate(next.screen);close();}}>{copy.onPage} · {next.screen==="canvas"?"Buildzy Canvas":labels[next.screen]||name(next)}</button>}
       {!!related.length&&<div className="bzHelpTopics" aria-label="Related Buildzy guides">{related.map(d=><button key={d.id} type="button" onClick={()=>show(d)}>{name(d)}</button>)}</div>}
      </>}
      {m.text&&<p>{m.text}</p>}{m.askTopics&&<div className="bzHelpTopics">{choices}</div>}
     </article>;
    })}
    {pending&&<p role="status">{t.waiting}</p>}
   </div>
   <form className="bzHelpForm" onSubmit={submit}>
    <div className="bzHelpComposer"><input ref={input} aria-label={t.placeholder} aria-describedby={privacy} placeholder={t.placeholder} maxLength={500} value={question} onChange={e=>setQuestion(e.target.value)}/>
    <button type="submit" aria-label={t.ask} disabled={pending||!question.trim()}><ArrowUp size={20}/></button></div>
    <small id={privacy}>{t.privacy}</small>
    {ai&&<label className="bzHelpConsent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>{t.ai}<small>{t.consent}</small></span></label>}
   </form>
  </section>}
 </div>,document.body);
}
