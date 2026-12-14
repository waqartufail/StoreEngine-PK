import assert from "node:assert/strict";
import {test} from "node:test";
import {readExecutiveNavigation,saveExecutiveNavigation,clearExecutiveNavigation,executiveNavigationKey} from "./executiveNavigation.mjs";
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
test("every Executive section restores after refresh, including primary-only modules",()=>{
 const s=storage();
 for(const page of ["Approvals","Global Markets","Platform Support","Channel Requests","Plans & fees","Payment gateway","Payment methods","Custom domains","Business Templates","Application Marketplace","AI Provider","Email Management","Executive accounts","User presence","Google settings","System Health","Database Backups","My profile","Themes & Appearance"]){
  saveExecutiveNavigation(s,{page,storeId:3},true);assert.deepEqual(readExecutiveNavigation(s,true),{page,storeId:page==="Approvals"?3:null});
 }
});
test("invalid data and unavailable environment fall back to approvals; logout clears selection",()=>{
 const s=storage();s.setItem(executiveNavigationKey,"bad json");assert.deepEqual(readExecutiveNavigation(s,true),{page:"Approvals",storeId:null});
 saveExecutiveNavigation(s,{page:"Email Management",storeId:42},true);assert.deepEqual(readExecutiveNavigation(s,false),{page:"Approvals",storeId:null});
 saveExecutiveNavigation(s,{page:"Database Backups"},true);clearExecutiveNavigation(s);assert.deepEqual(readExecutiveNavigation(s,true),{page:"Approvals",storeId:null});
 saveExecutiveNavigation(s,{page:"unknown",storeId:-1},true);assert.deepEqual(readExecutiveNavigation(s,true),{page:"Approvals",storeId:null});
});
