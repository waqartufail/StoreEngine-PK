import React,{useEffect,useId,useMemo,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {ArrowUp, X} from "lucide-react";
import {BuildzyMark} from "./BuildzyLogo";
import {api} from "./ui";
import {isPrivateHelpQuestion,matchWorkspaceGuide,verifiedWorkspaceGuide,workspaceGuides} from "./workspaceHelp.mjs";
import {hasActionableReferenceSteps,localDesignPlan,referenceForProvider,helpReference} from "./workspaceReferences.mjs";
import {aiCanvasSteps,labels as draftControls,reviewedReferenceDraft,validateAICanvasDraft} from "../../checkout-service/aiCanvasDraft.mjs";
import "./workspaceHelp.css";

const aiModeCopy={
 en:{checking:"Checking Buildzy AI…",ready:"AI is off. Turn on Use AI for this chat for a tailored answer.",active:"Buildzy AI is on.",unavailable:"Buildzy AI is unavailable here. You can still use the built-in guides.",connection:"Couldn’t check Buildzy AI. Close and reopen Help to retry.",reference:"The AI did not return usable design steps. Here’s a built-in starting plan instead.",limit:"Buildzy AI’s usage limit was reached. Here’s what the built-in guides say."},
 roman:{checking:"Buildzy AI check ho rahi hai…",ready:"AI off hai. Apne sawal ke mutabiq jawab ke liye Is chat ke liye AI use karein on karein.",active:"Buildzy AI on hai.",unavailable:"Buildzy AI yahan available nahi hai. Built-in guides ab bhi use kar sakte hain.",connection:"Buildzy AI check nahi ho saki. Dobara try karne ke liye Help band karke kholein.",reference:"AI ne kaam ke design steps nahi diye. Neeche built-in starter plan hai.",limit:"Buildzy AI ki usage limit poori ho gayi hai. Neeche built-in guide hai."}
};
const designCopy={
 en:{generate:"Generate Home draft",open:"Open editable draft in Canvas",steps:"Build it yourself · Steps",needAI:"Turn on Use AI for this chat, then select Generate Home draft.",model:"AI-generated Home proposal",starter:"Reviewed Home starter · Not AI-generated",notReady:"No AI draft was generated. Describe the Home sections, theme, and style you want. You can still follow the guide below.",review:"Only the Home layout is proposed. Review images and category links; nothing has been saved or published.",unknown:"This reference URL was not inspected. The design uses your description and Buildzy controls."},
 roman:{generate:"Home draft banayein",open:"Editable draft Canvas mein kholein",steps:"Khud banayein · Steps",needAI:"Is chat ke liye AI use karein on karke Home draft banayein dabayein.",model:"AI ka banaya hua Home proposal",starter:"Reviewed Home starter · AI ne nahi banaya",notReady:"AI draft nahi bana. Home ka style, colors aur sections describe karein. Neeche se manual guide bhi use kar sakte hain.",review:"Yeh sirf Home layout ka proposal hai. Images aur category links check karein; kuch save ya publish nahi hua.",unknown:"Yeh reference URL inspect nahi hua. Design aapki description aur Buildzy controls par mabni hai."}
};
const actionCopy={
 en:{placeholder:"Ask how to do something in Buildzy",here:"Guide me on this screen",reset:"Clear chat",ask:"Send question",close:"Close Buildzy Help",privacy:"Don't enter passwords, payment details or customer information.",unmatched:"I couldn’t find a verified guide for that question. Tell me what you want to do and name the screen or button, or choose a topic below.",blocked:"Please remove private information and ask again in general terms. Nothing was sent to the AI provider.",ai:"Use AI for this chat",consent:"The provider receives your question, the previous question if any, and your screen. Keep sensitive details out; store records are never sent.",waiting:"Putting together your Buildzy steps…",providerFallback:"AI wasn’t available. I checked the built-in guides instead.",source:"Buildzy guide",aiSource:"AI answer · Based on Buildzy guides",english:"These steps are available in English.",exit:"If you’re in Canvas, use Exit Studio before switching screens.",onPage:"Open this screen"},
 roman:{placeholder:"Buildzy mein kya karna hai?",here:"Is screen ki help",reset:"Chat clear karein",ask:"Sawal bhejein",close:"Buildzy Help band karein",privacy:"Password, payment details ya customer ki private information na likhein.",unmatched:"Is sawal ke liye verified guide nahi mili. Batayein kya karna hai aur screen ya button ka naam likhein, ya neeche se topic choose karein.",blocked:"Private details hata kar general sawal poochein. AI provider ko kuch nahi bheja gaya.",ai:"Is chat ke liye AI use karein",consent:"AI ko yeh sawal, aik pichla sawal aur aapki screen bheji jati hai. Private details na likhein; store records nahi bheje jate.",waiting:"Buildzy ke steps tayyar kar raha hoon…",providerFallback:"AI available nahi thi, is liye built-in guides check ki hain.",source:"Buildzy guide",aiSource:"AI ka jawab · Buildzy guides par mabni",english:"Is guide ke steps filhaal English mein hain.",exit:"Agar Canvas khula hai to dusri screen ke liye pehle Exit Studio use karein.",onPage:"Ye screen kholein"}
};
const starters={admin:["firstProduct","csv","canvas","checkoutSetup"],owner:["manual:Global Markets","manual:Platform Support","manual:AI Provider"]};
export default function WorkspaceHelp({role="admin",screen,title,labels={},allowed,onNavigate,insideCanvas=false,canvasPage,onOpenDraft}){
 const [open,setOpen]=useState(false),[question,setQuestion]=useState(""),[language,setLanguage]=useState("en"),[messages,setMessages]=useState([]);
 const [ai,setAi]=useState("checking"),[consent,setConsent]=useState(false),[pending,setPending]=useState(false);
 const launcher=useRef(null),input=useRef(null),thread=useRef(null),request=useRef(0),serial=useRef(0),panel=useId(),heading=useId(),privacy=useId();
 const docs=useMemo(()=>workspaceGuides(role,allowed),[role,allowed]);
 const current=docs.find(d=>d.screen===screen),t=actionCopy[language];
 const checkingOptedIn=role==="admin"&&consent&&ai==="checking";
 const name=d=>d.id.startsWith("manual:")?(labels[d.screen]||d.title):d.title;
 const topics=[...new Set([current,...(starters[role]||[]).map(id=>docs.find(d=>d.id===id)),...docs].filter(Boolean))].slice(0,4);
 const choices=topics.map(d=><button key={d.id} type="button" onClick={()=>show(d)}>{name(d)}</button>);
 useEffect(()=>{if(open)input.current?.focus();},[open]);

 useEffect(()=>{if(thread.current)thread.current.scrollTop=thread.current.scrollHeight;},[messages,pending,open]);
 useEffect(()=>{if(!open||role!=="admin")return;let live=true;setAi("checking");
  api("/admin/workspace-help").then(r=>{if(live)setAi(r?.aiAvailable===true?"ready":r?.aiAvailable===false?"unavailable":"connection");}).catch(()=>{if(live)setAi("connection");});
  return()=>{live=false;};
 },[open,role]);
 useEffect(()=>()=>{request.current++;},[]);
 function push(text,kind,doc,answer=null,aiMatched=false,fallback="",askTopics=false,design=null){
  const id=++serial.current;setMessages(old=>[...old,{id,text,kind,doc,answer,aiMatched,fallback,askTopics,language,design}].slice(-20));
 }
 function show(doc){if(!doc||pending)return;push("", "answer",doc);}
 function close(){setOpen(false);launcher.current?.focus();}
 function clear(){request.current++;setPending(false);setMessages([]);setQuestion("");setConsent(false);input.current?.focus();}
 async function createDraft(){
  const text=question.trim(),d=designCopy[language];
  if(!text||pending||ai==="checking"||!onOpenDraft)return;
  if(isPrivateHelpQuestion(referenceForProvider(text))){push(t.blocked,"answer");return;}
  if(ai==="ready"&&!consent){push(d.needAI,"answer");return;}
  const previous=[...messages].reverse().find(m=>m.kind==="question")?.text;
  const reference=helpReference(text),plan=localDesignPlan(text,language);
  setQuestion("");push(text,"question");
  const token=++request.current;setPending(true);
  let proposal=null,generated=false,issue="";
  if(consent&&ai==="ready"){
    try{
      const result=await api("/admin/workspace-help","POST",{question:text,previous,screen,page:insideCanvas?canvasPage:undefined,language,confirm:true,mode:"design"});
      proposal=result?.status==="design-proposed"?validateAICanvasDraft(result.proposal):null;
      generated=!!proposal;
    }catch(e){if(e?.status===429)issue="limit";}
  }
  if(token!==request.current)return;
  setPending(false);
  proposal=proposal||reviewedReferenceDraft(reference.known?.id);
  if(proposal){
    push("","answer",null,null,false,issue,false,{proposal,generated,unknown:reference.hasUrl&&!reference.known});
  }else{
    push(d.notReady,"answer",plan?null:docs.find(x=>x.id==="canvas"),plan,false,issue);
  }
 }
 async function submit(e){
  e.preventDefault();
  const text=question.trim();if(!text||pending||checkingOptedIn)return;
  setQuestion("");
  if(isPrivateHelpQuestion(referenceForProvider(text))){push(t.blocked,"answer");return;}
  const previous=[...messages].reverse().find(m=>m.kind==="question")?.text;
  push(text,"question");
  const verified=verifiedWorkspaceGuide(text,docs,previous);
  if(verified){push("","answer",verified);return;}
  const plan=role==="admin"?localDesignPlan(text,language):null;
  const local=plan?null:matchWorkspaceGuide(text,screen,docs,labels);
  if(!(consent&&ai==="ready")){push(plan||local?"":t.unmatched,"answer",local,plan,false,false,!(plan||local));return;}
  const token=++request.current;setPending(true);
  let answer=null,fallback="";
  try{
   const result=await api("/admin/workspace-help","POST",{question:text,previous,screen,page:insideCanvas?canvasPage:undefined,language,confirm:true});
   const generated=result?.status==="answered"?result.answer:null;
   answer=generated&&(!plan||hasActionableReferenceSteps(generated))?generated:null;
   if(answer&&plan?.links.length)answer={...answer,links:plan.links};
   if(!answer)fallback=result?.status==="reference-fallback"||generated?"reference":"provider";
  }catch(e){fallback=e?.status===429?"limit":"provider";}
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
     const copy=actionCopy[m.language],designText=designCopy[m.language],steps=m.doc&&(m.language==="roman"&&m.doc.roman?m.doc.roman:m.doc.en);
     const canNavigate=m.doc&&screen!==m.doc.screen&&onNavigate&&(!insideCanvas||m.doc.screen==="canvas");
     const related=m.answer?.guideIds.map(id=>docs.find(d=>d.id===id)).filter(Boolean)||[];
     const next=related.find(d=>d.screen!==screen);
     const canOpenNext=next&&onNavigate&&!insideCanvas;
     return <article key={m.id} className="bzHelpMsg" data-kind={m.kind}>
      {m.fallback&&<p>{aiModeCopy[m.language][m.fallback]||copy.providerFallback}</p>}
      {m.doc&&<><small>{m.aiMatched?copy.aiSource:copy.source}</small><h3>{name(m.doc)}</h3>{m.language==="roman"&&!m.doc.roman&&<p>{copy.english}</p>}
       <ol>{steps.map((step,i)=><li key={i}>{step}</li>)}</ol>
       {!!m.doc.links?.length&&<div className="bzHelpTopics" aria-label="Setup resources">{m.doc.links.map(link=><a key={link.url} href={link.url.startsWith("?manual=")?link.url+"&lang="+m.language:link.url} target="_blank" rel="noopener noreferrer">{link.title}</a>)}</div>}
       {canNavigate&&<button type="button" onClick={()=>{onNavigate(m.doc.screen);close();}}>{copy.onPage}</button>}
       {insideCanvas&&m.doc.screen!=="canvas"&&<p>{copy.exit}</p>}</>}
      {m.answer&&<><small>{m.aiMatched?copy.aiSource:copy.source}</small><h3>{m.answer.title}</h3><p>{m.answer.intro}</p>
       {m.answer.steps.length>0&&<ol>{m.answer.steps.map((step,i)=><li key={i}>{step}</li>)}</ol>}
       {m.answer.next&&<p>{m.answer.next}</p>}
       {!!m.answer.links.length&&<div className="bzHelpTopics" aria-label="Design references">{m.answer.links.map(link=><a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">{link.title}</a>)}</div>}
       {canOpenNext&&<button type="button" onClick={()=>{onNavigate(next.screen);close();}}>{copy.onPage} · {next.screen==="canvas"?"Buildzy Canvas":labels[next.screen]||name(next)}</button>}
       {!!related.length&&<div className="bzHelpTopics" aria-label="Related Buildzy guides">{related.map(d=><button key={d.id} type="button" onClick={()=>show(d)}>{name(d)}</button>)}</div>}
      </>}
      {m.design&&<><small>{m.design.generated?designText.model:designText.starter}</small>
       <h3>{m.design.proposal.title}</h3><p>{designText.review}</p>
       {m.design.unknown&&<p>{designText.unknown}</p>}
       <ul>{m.design.proposal.sections.map((section,i)=><li key={i}>{draftControls[section.type]}: {section.label}</li>)}</ul>
       <button type="button" onClick={()=>{onOpenDraft?.(m.design.proposal);close();}}>{designText.open}</button>
       <details><summary>{designText.steps}</summary><ol>{aiCanvasSteps(m.design.proposal,m.language==="roman").map((step,i)=><li key={i}>{step}</li>)}</ol></details></>}
      {m.text&&<p>{m.text}</p>}{m.askTopics&&<div className="bzHelpTopics">{choices}</div>}
     </article>;
    })}
    {pending&&<p role="status">{t.waiting}</p>}
   </div>
   <form className="bzHelpForm" onSubmit={submit}>
    <div className="bzHelpComposer"><input ref={input} aria-label={t.placeholder} aria-describedby={privacy} placeholder={t.placeholder} maxLength={500} value={question} onChange={e=>setQuestion(e.target.value)}/>
    <button type="submit" aria-label={t.ask} disabled={pending||checkingOptedIn||!question.trim()}><ArrowUp size={20}/></button></div>
    {onOpenDraft&&<button type="button" className="bzHelpGenerate" onClick={createDraft} disabled={pending||ai==="checking"||!question.trim()}>{designCopy[language].generate}</button>}
    <small id={privacy}>{t.privacy}</small>
    {role==="admin"&&<small role="status">{aiModeCopy[language][ai==="ready"&&consent?"active":ai]}</small>}
    {ai==="ready"&&<label className="bzHelpConsent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>{t.ai}<small>{t.consent}</small></span></label>}
   </form>
  </section>}
 </div>,document.body);
}
