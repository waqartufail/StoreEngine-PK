export async function exchangeGoogleToken(accessToken,{apiKey,origin,fetcher=fetch}={}){
 if(typeof apiKey!=="string"||!apiKey.trim()||typeof accessToken!=="string"||!accessToken.trim())throw Error("Google sign-in is not configured or was cancelled.");
 let response;try{response=await fetcher("https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key="+encodeURIComponent(apiKey),{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",signal:AbortSignal.timeout(25000),body:JSON.stringify({postBody:new URLSearchParams({access_token:accessToken,providerId:"google.com"}).toString(),requestUri:origin,returnSecureToken:true})});}catch{throw Error("Google authentication service is unreachable. Try again.");}
 const data=await response.json().catch(()=>({}));
 if(!response.ok||typeof data.idToken!=="string"||!data.idToken||data.needConfirmation)throw Error("Google sign-in could not be completed. Use your existing sign-in method or contact support to check account linking and provider configuration.");
 return data.idToken;
}
