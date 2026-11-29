import {hash} from "./storage";
export function executiveEmails(state,primary) {
  return [primary,...(state.executives || []).map(x=>x.email)];
}
export async function newExecutive(input) {
  const email=String(input.email || "").toLowerCase().trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length>254 ||
      typeof input.password!=="string" || input.password.length<12 || input.password.length>128)
    throw Object.assign(Error("Enter a valid email and a password of 12–128 characters."),{status:400});
  return {email,identity:await hash(input.password)};
}
export function addExecutive(state,primary,entry) {
  if(executiveEmails(state,primary).includes(entry.email)) throw Object.assign(Error("Executive already exists."),{status:409});
  (state.executives ??= []).push(entry);
}
