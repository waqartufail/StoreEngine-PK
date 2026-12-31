import {loginProviderMock} from "./loginProviderMock.mjs";
const envelope=loginProviderMock();
import {test} from "node:test";
import assert from "node:assert/strict";
import {serviceClient} from "./checkoutClient.js";
const origin="https://storeengine-dev-web.pages.dev";
for(const path of ["/auth/signup","/owner/executives"])for(const status of [0,409,429,503]){
 test(path+" manual retry after identity created and portal interruption "+status,async t=>{
 const props={location:new URL(origin+"/admin.html"),NATUR_WALA_AUTH_MODE:"firebase",sessionStorage:{getItem:()=>null}};
 for(const [name,value] of Object.entries(props)){const old=Object.getOwnPropertyDescriptor(globalThis,name);Object.defineProperty(globalThis,name,{value,configurable:true});t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name];});}
 const post=serviceClient(origin,true),form={email:"new@example.test",password:"fixture-password-12345",name:"A",adminName:"B"};
 let identities=0,writes=0,requests=0;
 t.mock.method(globalThis,"fetch",async (url,opts)=>{
 const data=JSON.parse(opts.body);
 if(String(url).includes(":signUp?")){
 if(identities)return Response.json({error:{message:"EMAIL_EXISTS"}},{status:400});
 identities++;return Response.json({idToken:"fixture",localId:"created"});
 }
 if(String(url).includes("/api/auth/login-"))return envelope(url,opts,data=>data.password==="different-identity"?Response.json({idToken:"changed",localId:"other"}):data.password===form.password?Response.json({idToken:"verified",localId:"created"}):Response.json({error:{message:"INVALID_PASSWORD"}},{status:400}));
 assert.equal(url,origin+"/api"+path);assert.ok(!Object.hasOwn(data,"password"));requests++;
 if(requests===1){if(!status)throw Error("offline");return Response.json({message:"Interrupted"},{status});}
 assert.equal(data.firebaseIdToken,"verified");writes++;return Response.json({saved:true});
 });
 await assert.rejects(post(path,"POST",form));assert.equal(requests,1);
 await assert.rejects(post(path,"POST",{...form,password:"incorrect-credential"}));assert.equal(requests,1);
 await assert.rejects(post(path,"POST",{...form,password:"different-identity"}),/Account changed/);assert.equal(requests,1);
 const result=await post(path,"POST",form);assert.equal(result.saved,true);assert.equal(identities,1);assert.equal(writes,1);
 await assert.rejects(post(path,"POST",form));assert.equal(writes,1);
 });
}