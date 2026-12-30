import {useEffect,useRef,useState,useCallback} from "react";
// Progressive rendering, independent of the transport. Always retain manual fallback.
export function useProgressiveList(total,batch,enabled,key,auto=true){
 const [state,setState]=useState({key,count:batch});
 // Forget the previous expansion when filters change, including A → B → A.
 useEffect(()=>{
   setState(old=>old.key===key?old:{key,count:batch});
 },[key,batch]);
 const count=enabled?Math.min(total,state.key===key?Math.max(batch,state.count):batch):total;
 const more=enabled&&count<total;
 const sentinel=useRef(null);
 const load=useCallback(()=>setState(old=>({key,count:Math.min(total,(old.key===key?Math.max(batch,old.count):batch)+batch)})),[key,batch,total]);
 useEffect(()=>{if(!auto||!more||!sentinel.current||typeof IntersectionObserver==="undefined")return;
 const node=sentinel.current;
 const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();load();}},{rootMargin:"0px",threshold:0.1});
 observer.observe(node);return()=>observer.disconnect();
 },[auto,more,count,load]);
 return {count,more,sentinel,load};
}
