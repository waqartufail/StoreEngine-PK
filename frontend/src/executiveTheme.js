import { themes } from "./themes.js";
export const defaultExecutiveTheme = "glacier";
export function executiveTheme(id) {
  return themes.find(t=>t.id===id)||themes.find(t=>t.id===defaultExecutiveTheme);
}
export function executiveThemeKey(pathname) {
  return "storeengine.executive.theme:"+pathname.slice(0,pathname.lastIndexOf("/")+1);
}
export function readExecutiveTheme(storage,key) {
  try{return executiveTheme(storage?.getItem(key)).id;}catch{return defaultExecutiveTheme;}
}
export function saveExecutiveTheme(storage,key,id) {
  const selected=executiveTheme(id).id;
  try{storage?.setItem(key,selected);}catch{}
  return selected;
}
export function executiveThemeStyle(id) {
  const theme=executiveTheme(id);
  const dark=["midnight","royal","neon"].includes(theme.id);
  const vars={...theme.vars,ink:dark?"#f5f7ff":"#142a3c",muted:dark?"#c7cedd":"#43586a"};
  return Object.fromEntries(Object.entries(vars).map(([k,v])=>["--"+k,v]));
}
