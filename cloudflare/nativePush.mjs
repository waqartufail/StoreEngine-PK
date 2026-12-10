// Native FCM/APNs transport. Only fixed provider URLs; generic alert, no order PII.
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const bytes=new TextEncoder(),b64=v=>btoa(String.fromCharCode(...v)).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
const pem=s=>Uint8Array.from(atob(s.replace(/-----[^-]+-----/g,"").replace(/\s/g,"")),c=>c.charCodeAt(0));
const jwt=async(header,claims,key,algorithm)=>{const body=b64(bytes.encode(JSON.stringify(header)))+"."+b64(bytes.encode(JSON.stringify(claims)));return body+"."+b64(new Uint8Array(await crypto.subtle.sign(algorithm,key,bytes.encode(body))));};
const validRole=r=>["merchant","customer"].includes(r);
export function nativeEndpoint(platform,role,token){if(!validRole(role)||typeof token!=="string")fail("Invalid native device.");if(platform==="android"&&/^[A-Za-z0-9:_-]{20,4096}$/.test(token))return "native:android:"+role+":"+token;if(platform==="ios"&&/^[a-f0-9]{32,256}$/i.test(token)&&token.length%2===0)return "native:ios:"+role+":"+token.toLowerCase();fail("Invalid native device token.");}
function parse(endpoint){const m=/^native:(android|ios):(merchant|customer):(.+)$/.exec(endpoint);if(!m||nativeEndpoint(m[1],m[2],m[3])!==endpoint)fail("Invalid native device.");return {platform:m[1],role:m[2],token:m[3]};}
function fcm(env){try{const a=JSON.parse(env.MOBILE_FCM_SERVICE_ACCOUNT||"");return a.project_id===env.FIREBASE_PROJECT_ID&&/^[a-z0-9-]{4,80}$/.test(a.project_id)&&typeof a.client_email==="string"&&typeof a.private_key==="string"?a:null;}catch{return null;}}
function apns(env,role){const topic=role==="merchant"?env.MOBILE_APNS_MERCHANT_TOPIC:env.MOBILE_APNS_CUSTOMER_TOPIC;return /^[A-Z0-9]{10}$/.test(env.MOBILE_APNS_TEAM_ID||"")&&/^[A-Z0-9]{10}$/.test(env.MOBILE_APNS_KEY_ID||"")&&typeof env.MOBILE_APNS_PRIVATE_KEY==="string"&&/^com\.buildzy\.mobile(?:\.[a-z0-9]+)*\.(merchant|customer)$/.test(topic||"")?topic:null;}
export function nativeInfo(env){return {android:!!fcm(env),ios:!!apns(env,"merchant")||!!apns(env,"customer")};}
export function nativeConfigured(env,endpoint){const d=parse(endpoint);return d.platform==="android"?!!fcm(env):!!apns(env,d.role);}
const alert={title:"Buildzy",body:"An update is available. Open your app to view current information."};
export async function sendNativePush(env,endpoint,fetcher=fetch,now=Date.now()){
 const d=parse(endpoint),time=Math.floor(now/1000),opts={redirect:"error",signal:AbortSignal.timeout(8000)};
 if(d.platform==="android"){const a=fcm(env);if(!a)fail("FCM not configured.",503);
 const key=await crypto.subtle.importKey("pkcs8",pem(a.private_key),{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
 const assertion=await jwt({alg:"RS256",typ:"JWT"},{iss:a.client_email,scope:"https://www.googleapis.com/auth/firebase.messaging",aud:"https://oauth2.googleapis.com/token",iat:time,exp:time+300},key,"RSASSA-PKCS1-v1_5");
 const auth=await fetcher("https://oauth2.googleapis.com/token",{...opts,method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion})});const authBody=await auth.json().catch(()=>null);if(!auth.ok||typeof authBody?.access_token!=="string")return 503;
 const r=await fetcher("https://fcm.googleapis.com/v1/projects/"+a.project_id+"/messages:send",{...opts,method:"POST",headers:{Authorization:"Bearer "+authBody.access_token,"Content-Type":"application/json"},body:JSON.stringify({message:{token:d.token,notification:alert,android:{priority:"normal",notification:{tag:"buildzy-update"}}}})});if(r.status===404){const error=await r.json().catch(()=>null);return error?.error?.details?.some(x=>x.errorCode==="UNREGISTERED")?410:503;}return r.status;
 }
 const topic=apns(env,d.role);if(!topic)fail("APNs not configured.",503);
 const key=await crypto.subtle.importKey("pkcs8",pem(env.MOBILE_APNS_PRIVATE_KEY),{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);
 const token=await jwt({alg:"ES256",kid:env.MOBILE_APNS_KEY_ID},{iss:env.MOBILE_APNS_TEAM_ID,iat:time},key,{name:"ECDSA",hash:"SHA-256"});
 const host=env.MOBILE_APNS_SANDBOX==="true"?"https://api.sandbox.push.apple.com":"https://api.push.apple.com";
 const r=await fetcher(host+"/3/device/"+d.token,{...opts,method:"POST",headers:{authorization:"bearer "+token,"apns-topic":topic,"apns-push-type":"alert","apns-priority":"10","apns-expiration":String(time+300),"content-type":"application/json"},body:JSON.stringify({aps:{alert,sound:"default"}})});return r.status;
}
