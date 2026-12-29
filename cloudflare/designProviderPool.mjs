// Fixed endpoints, models and capabilities. No merchant-provided endpoint or automatic paid-model switch.
import {openAIDesignConfig,generateOpenAIDesign} from "./openAIDesign.mjs";
const definitions=[
 {id:"qwen",label:"Cloudflare Qwen",model:"@cf/qwen/qwen3.8-27b",vision:true},
 {id:"gemini",label:"Google Gemini",model:"gemini-3.1-flash-lite",vision:true,secret:"BUILDZY_GEMINI_API_KEY"},
 {id:"groq",label:"Groq",model:"openai/gpt-oss-20b",vision:false,secret:"BUILDZY_GROQ_API_KEY",url:"https://api.groq.com/openai/v1/chat/completions"},
 {id:"openrouter",label:"OpenRouter",model:"openrouter/free",vision:false,secret:"BUILDZY_OPENROUTER_API_KEY",url:"https://openrouter.ai/api/v1/chat/completions"},
 {id:"openai",label:"OpenAI",model:"gpt-5.4-mini",vision:true,paid:true},
];
export const designPoolSelected=env=>env.WORKSPACE_DESIGN_AI_PROVIDER==="pool";
const validKey=(key)=>typeof key==="string"&&/^[A-Za-z0-9_.-]{16,512}$/.test(key.trim());
const circuit=new WeakMap();
const outcome=new WeakMap();
function state(map,env){
 if(!map.has(env))map.set(env,new Map());
 return map.get(env);
}
function config(env,item){
 if(item.id==="qwen")return typeof env.AI?.run==="function"?{}:null;
 if(item.paid)return env.WORKSPACE_DESIGN_ALLOW_PAID_OPENAI==="true"?openAIDesignConfig({...env,WORKSPACE_DESIGN_AI_PROVIDER:"openai"}):null;
 return validKey(env[item.secret])?{key:env[item.secret].trim()}:null;
}
export function designPoolStatus(env,executive=false){
 const now=Date.now(),blocked=state(circuit,env),seen=state(outcome,env);
 return definitions.map(entry=>{const {secret,url,...item}=entry;return {...item,configured:!!config(env,entry),
   ...(executive?{...(secret?{secret}:{}),...(seen.has(item.id)?{last:seen.get(item.id)}:{}),coolingDown:(blocked.get(item.id)||0)>now}:{})
 };});
}
const failure=(code,retry=0)=>Object.assign(new Error(code),{code,retry});
const retrySeconds=(value)=>{const n=Number(value);return Number.isFinite(n)&&n>0?Math.min(n,3600):0;};
async function requestJSON(url,headers,payload,ms){
 let res;
 try{res=await fetch(url,{method:"POST",redirect:"manual",signal:AbortSignal.timeout(ms),headers:{"Content-Type":"application/json",...headers},body:JSON.stringify(payload)});}
 catch{throw failure("unavailable");}
 if(res.status===429)throw failure("quota",retrySeconds(res.headers.get("Retry-After")));
 if([401,403,404].includes(res.status))throw failure("configuration");
 if(res.status===400){
  let code;try{code=(await res.json())?.error?.code;}catch{}
  if(["content_policy_violation","content_filter","prompt_blocked"].includes(code))throw failure("refused");
  throw failure("configuration");
 }
 if(!res.ok)throw failure("unavailable");
 try{return await res.json();}catch{throw failure("invalid-output");}
}
function timed(promise,ms){
 let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(failure("unavailable")),ms);})]).finally(()=>clearTimeout(timer));
}
async function run(env,item,credentials,system,brief,image,ms){
 const content=image?[{type:"text",text:brief},{type:"image_url",image_url:{url:image}}]:brief;
 const messages=[{role:"system",content:system},{role:"user",content}];
 if(item.id==="qwen"){
  const data=await timed(env.AI.run(item.model,{messages,temperature:.2,max_tokens:2800,reasoning_effort:"low"}),ms);
  if(data?.choices?.[0]?.message?.refusal||data?.choices?.[0]?.finish_reason==="content_filter")throw failure("refused");
  return data?.choices?.[0]?.message?.content??data?.response;
 }
 if(item.id==="gemini"){
  const parts=[{text:brief}];
  if(image){
   const [,mimeType,data]=/^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(image)||[];
   if(!mimeType)throw failure("invalid-output");
   parts.push({inlineData:{mimeType,data}});
  }
  const data=await requestJSON("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",
   {"x-goog-api-key":credentials.key},{systemInstruction:{parts:[{text:system}]},contents:[{role:"user",parts}],
    generationConfig:{temperature:.2,maxOutputTokens:5000,responseMimeType:"application/json"}},ms);
  if(data.promptFeedback?.blockReason||data.candidates?.some(x=>x.finishReason==="SAFETY"))throw failure("refused");
  return data.candidates?.[0]?.content?.parts?.filter(x=>!x.thought).map(x=>x.text||"").join("");
 }
 if(item.paid)return generateOpenAIDesign(credentials,system,brief,image,ms);
 const payload={model:item.model,messages,temperature:.2,max_completion_tokens:5000,response_format:{type:"json_object"}};
 if(item.id==="openrouter"){delete payload.max_completion_tokens;payload.max_tokens=5000;}
 const data=await requestJSON(item.url,{Authorization:"Bearer "+credentials.key},payload,ms);
 if(data.choices?.[0]?.message?.refusal||data.choices?.[0]?.finish_reason==="content_filter")throw failure("refused");
 return data.choices?.[0]?.message?.content;
}
const codeFor=(err)=>err?.code==="design-refused"?"refused":
 ["unavailable","quota","configuration","invalid-output","refused"].includes(err?.code)?err.code:
 ["design-provider-quota","design-provider-billing"].includes(err?.code)||err?.status===429||/quota|rate.limit|neurons/i.test(String(err?.message||""))?"quota":
 ["design-provider-auth","design-provider-model"].includes(err?.code)?"configuration":"unavailable";
export async function routeDesign(env,{storeId,allowed,system,brief,image,parse,reserveFirst,reserveFallback,quotaStatus="design-pool-unavailable",ignoreCooldown=false,now=Date.now()}){
 const candidates=definitions.filter(p=>allowed.includes(p.id)&&(!image||p.vision)&&config(env,p));
 if(!candidates.length)return {status:image?"reference-image-unavailable":"design-pool-unavailable"};
 const order=candidates.filter(p=>!p.paid);
 const slot=((Number(storeId)||0)+Math.floor(now/86400000))%Math.max(1,order.length);
 const sequence=[...order.slice(slot),...order.slice(0,slot),...candidates.filter(p=>p.paid)];
 const quiet=state(circuit,env),last=state(outcome,env),deadline=Date.now()+39_000;
 let calls=0;
 for(const item of sequence){
  const remaining=deadline-Date.now();
  if(remaining<1200)break;
  if(!ignoreCooldown&&Date.now()<(quiet.get(item.id)||0))continue;
  if(calls++===0)await reserveFirst();
  else if(!await reserveFallback())return {status:quotaStatus};
  try{
   const body=await run(env,item,config(env,item),system,brief,image,Math.min(remaining,sequence.length>1?10_000:32_000));
   // The shared design contract explicitly uses an empty sections object to decline a prompt.
   let declined=body;
   if(typeof body==="string"&&body.length<12000){try{declined=JSON.parse(body.trim().replace(/^```(?:json)?\s*|\s*```$/gi,""));}catch{}}
   if(declined&&typeof declined==="object"&&!declined.title&&Array.isArray(declined.sections)&&!declined.sections.length)throw failure("refused");
   const proposal=parse(body);
   if(!proposal)throw failure("invalid-output");
   last.set(item.id,{outcome:"Passed",at:new Date().toISOString()});quiet.delete(item.id);
   console.info("Buildzy design provider",{provider:item.id,result:"passed"});
   return {proposal,provider:item.label,model:item.model};
  }catch(err){
   const code=codeFor(err);
   last.set(item.id,{outcome:code,at:new Date().toISOString()});
   console.info("Buildzy design provider",{provider:item.id,result:code});
   // Never relay a safety refusal to another model.
   if(code==="refused")return {status:"design-refused"};
   if(code!=="invalid-output")quiet.set(item.id,Date.now()+1000*Math.max(err?.retry||0,code==="quota"?60:code==="configuration"?180:20));
  }
 }
 return {status:"design-pool-unavailable"};
}
