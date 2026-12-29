// Only a failed candidate that is still live can be rolled back to a verified predecessor.
export function rollbackAllowed({environment,candidate,current,previous,verifiedPrevious,healthyBefore,failedAfter,compatible,enabled}){
 return environment==="dev"&&enabled===true&&healthyBefore===true&&failedAfter===true&&compatible===true&&verifiedPrevious===true&&typeof candidate==="string"&&candidate.length>0&&current===candidate&&typeof previous==="string"&&previous.length>0&&previous!==candidate;
}
