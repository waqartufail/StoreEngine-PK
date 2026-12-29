// Safepay hosted checkout may append ?tracker= to an existing query value.
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const trackerPattern=/^track_[a-zA-Z0-9-]{1,100}$/;
export function parseSafepayReturn(search){
 const q=new URLSearchParams(search);
 if(q.getAll("buildzyPayment").length!==1||q.getAll("tracker").length>1)return null;
 const raw=q.get("buildzyPayment")||"",parts=raw.split("?");
 if(parts.length>2||!uuid.test(parts[0]))return null;
 const nested=new URLSearchParams(parts[1]||"");
 if(nested.getAll("tracker").length>1)return null;
 const outer=q.get("tracker")||"",inner=nested.get("tracker")||"";
 if(parts.length===2&&!inner)return null;
 if(outer&&inner&&outer!==inner)return null;
 const tracker=outer||inner;
 if(tracker&&!trackerPattern.test(tracker))return null;
 return {paymentId:parts[0],tracker};
}
