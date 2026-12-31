import assert from "node:assert/strict";
export function loginProviderMock(){
 const keys=new Map(),curve={name:"ECDH",namedCurve:"P-256"},bytes=s=>new TextEncoder().encode(s),decode=s=>Buffer.from(s,"base64"),encode=b=>Buffer.from(b).toString("base64");
 return async (url,opts,provider)=>{
   assert.equal(opts.cache,"no-store");
   const data=JSON.parse(opts.body);
   if(String(url).endsWith("/auth/login-challenge")){
     assert.deepEqual(data,{});
     const pair=await crypto.subtle.generateKey(curve,true,["deriveBits"]),id=crypto.randomUUID();
     keys.set(id,pair.privateKey);
     return Response.json({id,publicKey:encode(await crypto.subtle.exportKey("raw",pair.publicKey))});
   }
   assert.ok(String(url).endsWith("/auth/login-exchange"));
   assert.deepEqual(Object.keys(data).sort(),["ciphertext","id","iv","publicKey"]);
   const id=data.id,privateKey=keys.get(id);keys.delete(id);
   const publicKey=await crypto.subtle.importKey("raw",decode(data.publicKey),curve,false,[]);
   const bits=await crypto.subtle.deriveBits({name:"ECDH",public:publicKey},privateKey,256);
   const raw=await crypto.subtle.importKey("raw",bits,"HKDF",false,["deriveKey"]);
   const key=await crypto.subtle.deriveKey({name:"HKDF",hash:"SHA-256",salt:bytes(id),info:bytes("Buildzy login v1")},raw,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
   const credentials=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:decode(data.iv),additionalData:bytes("request:"+id)},key,decode(data.ciphertext))));
   assert.ok(!opts.body.includes(credentials.password));
   const response=await provider(credentials);
   const result=response.ok?await response.json():{error:response.status===429?"rate":response.status===400?"invalid":"unavailable"};
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const ciphertext=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:bytes("response:"+id)},key,bytes(JSON.stringify(result)));
   return Response.json({iv:encode(iv),ciphertext:encode(ciphertext)});
 };
}
