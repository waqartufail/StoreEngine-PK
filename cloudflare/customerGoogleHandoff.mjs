const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
const bytes=s=>Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));
const valid=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
const hash=async s=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const key=verifier=>crypto.subtle.importKey("raw",bytes(verifier),"AES-GCM",false,["encrypt","decrypt"]);
export function handoffOrigin(value){try{const u=new URL(value);if(u.protocol==="https:"&&u.origin===value&&!u.port)return u.origin;}catch{}return null;}
export async function customerGoogleHandoff(db,{operation,storeId,origin,verifier,code,token,allowed,now=Date.now()}){
 if(!allowed||!handoffOrigin(origin)||!valid(verifier))fail("Invalid Google sign-in request.",403);
 await db.prepare("CREATE TABLE IF NOT EXISTS customer_google_handoff (code_hash TEXT PRIMARY KEY,store_id INTEGER NOT NULL,return_origin TEXT NOT NULL,verifier_hash TEXT NOT NULL,ciphertext TEXT NOT NULL,iv TEXT NOT NULL,expires_at INTEGER NOT NULL)").run();
 if(operation==="issue"){
  if(typeof token!=="string"||token.length>16000||!token)fail("Invalid identity.");
  const code=random(),iv=crypto.getRandomValues(new Uint8Array(12)),encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv},await key(verifier),new TextEncoder().encode(token));
  await db.prepare("DELETE FROM customer_google_handoff WHERE expires_at<=?").bind(now).run();
  await db.prepare("INSERT INTO customer_google_handoff VALUES(?,?,?,?,?,?,?)").bind(await hash(code),storeId,origin,await hash(verifier),hex(encrypted),hex(iv),now+90000).run();
  return {code};
 }
 if(operation!=="redeem"||!valid(code))fail("Invalid Google sign-in code.");
 const row=await db.prepare("DELETE FROM customer_google_handoff WHERE code_hash=? AND store_id=? AND return_origin=? AND verifier_hash=? AND expires_at>? RETURNING ciphertext,iv").bind(await hash(code),storeId,origin,await hash(verifier),now).first();
 if(!row)fail("Google sign-in expired or already used. Try again.",401);
 try{return {firebaseIdToken:new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes(row.iv)},await key(verifier),bytes(row.ciphertext)))};}catch{fail("Google sign-in could not be recovered.",401);}
}
