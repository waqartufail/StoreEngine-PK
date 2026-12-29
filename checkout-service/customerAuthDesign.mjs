// Shared safe customer authentication appearance, independent per store.
const defaults={signin:{title:"Welcome back",subtitle:"Sign in to your account",button:"Sign in",switchText:"Create customer account"},signup:{title:"Create your account",subtitle:"Join our store and manage your orders",button:"Create account",switchText:"Already registered? Sign in"}};
const choice=(value,values,fallback)=>values.includes(value)?value:fallback;
const text=(v,fallback,max)=>typeof v==="string"?v.slice(0,max):fallback;
const color=(v)=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:"";
function image(v){if(typeof v!=="string"||v.length>2048||/[\s"'\\{}<>]/.test(v))return "";try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password?u.href:"";}catch{return "";}}
export function cleanCustomerAuth(raw){
 const result={googleEnabled:raw?.googleEnabled===true,enabled:raw?.enabled!==false,allowGuest:raw?.enabled===false||raw?.allowGuest!==false,presentation:choice(raw?.presentation,["popup","page"],"popup")};
 for(const mode of ["signin","signup"]){
  const x=raw?.[mode]||{},d=defaults[mode];
  result[mode]={title:text(x.title,d.title,100),subtitle:text(x.subtitle,d.subtitle,240),button:text(x.button,d.button,60),switchText:text(x.switchText,d.switchText,90),layout:choice(x.layout,["center","split","banner"],"center"),surface:choice(x.surface,["theme","solid","gradient","glass"],"theme"),background:color(x.background),background2:color(x.background2),textColor:color(x.textColor),buttonColor:color(x.buttonColor),buttonTextColor:color(x.buttonTextColor),image:image(x.image),width:choice(String(x.width),["360","420","480","560","680","760"],"480"),radius:choice(String(x.radius),["0","8","16","24","32"],"16"),align:choice(x.align,["left","center"],"left"),showLogo:x.showLogo!==false};
 }
 return result;
}
export function requiresCustomerLogin(raw){const a=cleanCustomerAuth(raw);return a.enabled&&!a.allowGuest;}
export function googleCustomerAllowed(raw,provider){return provider!=="google.com"||cleanCustomerAuth(raw).googleEnabled;}
export function authStyle(raw){
 const x=raw;
 const bg=x.surface==="gradient"?"linear-gradient(135deg,"+(x.background||"var(--surface)")+", "+(x.background2||"var(--soft)")+")":x.surface==="glass"?"linear-gradient(135deg,color-mix(in srgb,"+(x.background||"var(--surface)")+" 88%,transparent),color-mix(in srgb,"+(x.background2||"var(--soft)")+" 92%,transparent))":x.background||"var(--surface)";
 return {"--bz-auth-width":x.width+"px","--bz-auth-radius":x.radius+"px","--bz-auth-bg":bg,"--bz-auth-ink":x.textColor||undefined,"--bz-auth-button":x.buttonColor||undefined,"--bz-auth-button-ink":x.buttonTextColor||undefined};
}

// Canvas may override appearance only. Account enablement, guest checkout,
// Google, and verification still follow the existing store authentication rules.
export function cleanCanvasAccountAppearance(raw){
 const result={};
 for(const mode of ["signin","signup"]){
  const x=raw?.[mode];if(!x||typeof x!=="object"||Array.isArray(x))continue;
  const normalized=cleanCustomerAuth({[mode]:x})[mode];
  for(const key of ["title","button","switchText"])if(!normalized[key].trim())normalized[key]=defaults[mode][key];
  result[mode]={...normalized,presentation:choice(x.presentation,["popup","page"],"popup")};
 }
 return result;
}
export function customerAuthAppearance(legacy,canvas,mode){
 const auth=cleanCustomerAuth(legacy);
 return cleanCanvasAccountAppearance(canvas)[mode]||{...auth[mode],presentation:auth.presentation};
}
