import {brandLogoContentId} from "./authEmailLogo.mjs";
export const resetPlaceholders=Object.freeze(["%APP_NAME%","%EMAIL%","%LINK%","%ENVIRONMENT%","%LOGO%"]);
export const defaultResetTemplate=Object.freeze({subject:"Reset your %APP_NAME% password",senderName:"Buildzy Security",senderEmail:"",enabled:false,html:'<div style="background-color:#eef2f7;padding:24px;font-family:Arial,sans-serif;color:#334155"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#ffffff;margin:0 auto"><tr><td align="center" style="background-color:#101e35;padding:28px;color:#ffffff"><img src="%LOGO%" alt="Buildzy" width="80" height="80" style="display:block;margin:0 auto"><h1 style="margin:8px 0 4px;font-size:30px">%APP_NAME%</h1><p style="margin:0;color:#b8c9df;font-size:11px;letter-spacing:2px">BUILD &middot; CUSTOMIZE &middot; LAUNCH</p></td></tr><tr><td style="padding:28px"><h2 style="color:#14233c">Reset your password</h2><p>Hello,</p><p>We received a request to reset your %APP_NAME% password.</p><p style="background-color:#f3f6fa;padding:16px"><strong>Account email:</strong> %EMAIL%</p><p>Choose a new password using the secure link below.</p><p align="center" style="background-color:#2563eb;padding:16px"><a href="%LINK%" style="color:#ffffff;font-weight:bold;text-decoration:none">Reset password</a></p><p style="background-color:#fff8e8;padding:16px">If you did not request this change, ignore this email. Never share your reset link with anyone.</p><p>If the button does not work, copy this link:</p><p style="word-break:break-all">%LINK%</p><p>Regards,<br><strong>The %APP_NAME% Team</strong></p></td></tr><tr><td align="center" style="background-color:#101e35;padding:20px;color:#ffffff"><p>Your business. Your store. Your future.</p><p>Automated security notification. Please do not reply.</p></td></tr></table></div>'});
export function upgradeDefaultLogo(input){
 const previous=defaultResetTemplate.html.replace("<img src=\"%LOGO%\" alt=\"Buildzy\" width=\"80\" height=\"80\" style=\"display:block;margin:0 auto\"><h1 style=\"margin:8px 0 4px;font-size:30px\">%APP_NAME%</h1><p style=\"margin:0;color:#b8c9df;font-size:11px;letter-spacing:2px\">BUILD &middot; CUSTOMIZE &middot; LAUNCH</p>","<h1>%APP_NAME%</h1><p>BUILD MANAGE GROW</p>");
 return input?.html===previous?{...input,html:defaultResetTemplate.html}:input;
}
const fail=m=>{throw Object.assign(Error(m),{status:400});};
export const validEmail=v=>typeof v==="string"&&v.length<=254&&/^[A-Za-z0-9.!#$%&'*+/=?^_\x60{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,63}$/.test(v)&&!v.includes("..");
const tags=new Set("div table tbody thead tr td th p h1 h2 h3 strong b em i span br a hr ul ol li img".split(" "));
const attrs=new Set("style role align width height cellpadding cellspacing bgcolor href src alt".split(" "));
const allowedToken=/%[A-Z_]+%/g;
function placeholders(value){for(const token of value.match(allowedToken)||[])if(!resetPlaceholders.includes(token))fail("Unknown placeholder: "+token);}
export function validateTemplate(value){
 const {subject,html,senderName,senderEmail,enabled}=value||{};
 if(typeof subject!=="string"||!subject.trim()||subject.length>180||/[\r\n<>\x00-\x1f]/.test(subject)||(subject.includes("%LINK%")||subject.includes("%LOGO%")))fail("Enter a valid subject without the reset link.");
 if(typeof senderName!=="string"||!senderName.trim()||senderName.length>80||/[<>\r\n\x00-\x1f]/.test(senderName))fail("Enter a valid sender name.");
 if(typeof senderEmail!=="string"||senderEmail!==""&&!validEmail(senderEmail))fail("Enter a valid sender email.");
 if(typeof enabled!=="boolean"||enabled&&!senderEmail)fail("A verified sender address is required before enabling delivery.");
 if(typeof html!=="string"||!html.trim()||html.length>28000)fail("Email HTML must contain 1–28,000 characters.");
 placeholders(subject);placeholders(html);
 let end=0,links=0;
 for(const match of html.matchAll(/<[^<>]*>/g)){
  if(html.slice(end,match.index).includes("<"))fail("Invalid HTML markup.");
  end=match.index+match[0].length;
  const tag=match[0].match(/^<(\/?)([A-Za-z][A-Za-z0-9]*)([\s\S]*?)\/?>$/);
  if(!tag||!tags.has(tag[2].toLowerCase()))fail("Unsupported email HTML element.");
  const name=tag[2].toLowerCase(),tail=tag[3].trim();
  if(tag[1]){if(tail)fail("Invalid closing tag.");continue;}
  let rest=tail;const seen=new Set();
  while(rest){const attr=rest.match(/^([A-Za-z]+)\s*=\s*(?:"([^"]*)"|'([^']*)')\s*/);
   if(!attr)fail("Use quoted, approved HTML attributes.");
   const key=attr[1].toLowerCase(),v=attr[2]??attr[3];
   if(!attrs.has(key)||seen.has(key))fail("Unsupported email HTML attribute.");seen.add(key);
   if(key==="href"){if(name!=="a"||v!=="%LINK%")fail("Reset links must use the %LINK% placeholder.");links++;}
   else if(key==="src"){if(name!=="img"||v!=="%LOGO%")fail("Only the original Buildzy logo may be used as an email image.");}
   else if(key==="alt"){if(name!=="img"||v!=="Buildzy")fail("Use Buildzy as the logo alternative text.");}
   else if(key==="style"){if(!/^[a-zA-Z0-9#,:;.% \-\s]*$/.test(v)||/expression|url|behavior|@import/i.test(v)||/%[A-Z_]+%/.test(v))fail("Use basic inline email styles only.");}
   else if(!/^[A-Za-z0-9#.% -]{1,40}$/.test(v)||/%[A-Z_]+%/.test(v))fail("Invalid email HTML attribute value.");
   rest=rest.slice(attr[0].length);
  }
  if(name==="img"&&!seen.has("src"))fail("Logo source is required.");
 }
 if(html.slice(end).includes("<")||!links)fail("Include a reset button or link using href=\"%LINK%\".");
 return {subject:subject.trim(),html,senderName:senderName.trim(),senderEmail:senderEmail.trim(),enabled};
}
const escape=v=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function renderResetTemplate(input,{email,link,environment}){
 const t=validateTemplate(input),params={"%APP_NAME%":"Buildzy","%EMAIL%":email,"%LINK%":link,"%ENVIRONMENT%":String(environment).toUpperCase(),"%LOGO%":"cid:"+brandLogoContentId};
 const replace=(s,html)=>s.replace(allowedToken,k=>html?escape(params[k]):String(params[k]));
 return {subject:replace(t.subject,false),html:replace(t.html,true)};
}
