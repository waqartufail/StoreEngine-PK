export async function requestPasswordReset(email,{apiKey,fetcher=fetch}={}){
 const address=typeof email==="string"?email.trim():"";
 if(!address||address.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address))throw Error("Enter your registered email address.");
 if(typeof apiKey!=="string"||!apiKey.trim())throw Error("Firebase email/password login is not configured.");
 let response;
 try{response=await fetcher("https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key="+encodeURIComponent(apiKey),{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",body:JSON.stringify({requestType:"PASSWORD_RESET",email:address}),signal:AbortSignal.timeout(15000)});}catch{throw Error("Authentication service is unreachable. Try again.");}
 if(!response.ok){
  const code=String((await response.json().catch(()=>({}))).error?.message||"").split(" : ")[0];
  if(response.status===429||code.includes("TOO_MANY_ATTEMPTS")||code==="QUOTA_EXCEEDED")throw Error("Too many reset requests. Please try again later.");
  if(code.includes("OPERATION_NOT_ALLOWED")||code.includes("API_KEY_INVALID"))throw Error("Password recovery is not configured. Contact support.");
  if(!["EMAIL_NOT_FOUND","USER_NOT_FOUND","USER_DISABLED"].includes(code))throw Error("Password reset could not be requested. Try again.");
 }
 return {message:"If this email is associated with an eligible account, a password reset link will be sent. Check your inbox and spam folder."};
}
