// Do not multiply Worker CPU failures with retries or block unrelated endpoints.
// DEV and QA use a same-origin gateway. Production retains its existing route.
const testEnvironment = host => host==="storeengine-dev-web.pages.dev"||host.endsWith(".storeengine-dev-web.pages.dev")?"dev":host==="storeengine-qa-web.pages.dev"||host.endsWith(".storeengine-qa-web.pages.dev")?"qa":"";
const jsonError=(message,status=503)=>Response.json({message},{status,headers:{"Cache-Control":"no-store"}});
export async function onRequest({request,env}){
 const url=new URL(request.url), environment=testEnvironment(url.hostname);
 if(!environment){
  if(!env.API)return jsonError("API service binding missing.");
  return env.API.fetch(request);
 }
 const canonical="https://storeengine-"+environment+"-web.pages.dev";
 const origin=request.headers.get("Origin");
 if(origin&&origin!==url.origin)return jsonError("Unknown Pages origin.",403);
 const mediaHead=request.method==="HEAD"&&/^\/api\/media\/[a-f0-9]{64}$/.test(url.pathname);
 if(!mediaHead&&!["GET","POST","PUT","PATCH","DELETE","OPTIONS"].includes(request.method))return jsonError("Method unavailable.",405);
 if(!mediaHead&&!["GET","OPTIONS"].includes(request.method)&&request.headers.get("X-NW-Request")!=="portal"&&!/^\/api\/(?:v1\/|developer\/(?:token|sandbox)$)/.test(url.pathname)&&!(environment==="dev"&&request.method==="POST"&&(/^(?:\/api\/stores\/[a-z0-9-]+\/payment-webhook|\/api\/developer\/marketplace-subscription-webhook)$/.test(url.pathname))))return jsonError("Missing request header.",403);
 if(!env.API)return jsonError("Buildzy "+environment.toUpperCase()+" API binding missing. Set API to storeengine-api-"+environment+" in Pages bindings.");
 const health=url.pathname==="/api/connection-health";
 if(health&&request.method!=="GET")return jsonError("Method unavailable.",405);
 const upstream=new URL(health?"/health":url.pathname+url.search,canonical);
 const headers=new Headers(request.headers);
 headers.delete("Cookie");headers.delete("Host");headers.set("Origin",canonical);
 headers.set("X-Buildzy-Expected-Environment",environment);
 if(health)headers.delete("Authorization");
 try{
  const send=()=>env.API.fetch(new Request(upstream,{method:request.method,headers,...(request.cf?{cf:request.cf}:{}),...(request.body?{body:request.body,duplex:"half"}:{}),redirect:"manual"}));
  const response=await send();
  if(health){
   const data=await response.json().catch(()=>null);
   if(response.status===503&&response.headers.get("X-Buildzy-Environment")===environment&&data?.code==="D1_DAILY_QUOTA"){
    const seconds=Number(response.headers.get("Retry-After"));
    const retry=Number.isInteger(seconds)&&seconds>=1&&seconds<=86400?seconds:Math.ceil((86400000-Date.now()%86400000)/1000);
    return Response.json({code:"D1_DAILY_QUOTA",message:"Daily database capacity reached."},{status:503,headers:{"Retry-After":String(retry),"Cache-Control":"no-store"}});
   }
   if(!response.ok&&response.headers.get("X-Buildzy-Environment")===environment)return jsonError(data?.message||"Worker database unavailable.",503);
   if(response.headers.get("X-Buildzy-Environment")!==environment)return jsonError("API binding points to the wrong environment or Worker version. Deploy the matching Worker first.",503);
   if(!response.ok||data?.status!=="ok"||data.initialized!==true)return jsonError(data?.message||"Worker database is not initialized or healthy.");
   return Response.json({status:"ok",environment,worker:"storeengine-api-"+environment,database:data.database,initialized:true},{headers:{"Cache-Control":"no-store"}});
  }
  const h=new Headers(response.headers);if(!/^\/api\/media\/[a-f0-9]{64}$/.test(url.pathname))h.set("Cache-Control","no-store");
  // Do not follow or expose arbitrary redirects from an upstream API.
  if(response.status>=300&&response.status<400)return jsonError("Unexpected API redirect.");
  if(request.method==="GET"&&["/api/admin/settings","/api/auth/owner/google"].includes(url.pathname)){const body=await response.arrayBuffer();h.delete("Content-Length");h.delete("Content-Encoding");return new Response(body,{status:response.status,headers:h});}
  return new Response(response.body,{status:response.status,headers:h});
 }catch(e){console.error("Buildzy upstream failure",environment,url.pathname.replace(/\\d+/g,":id"),String(e?.message||e).slice(0,180));return jsonError("Buildzy "+environment.toUpperCase()+" Worker could not be reached through the API binding.");}
}
