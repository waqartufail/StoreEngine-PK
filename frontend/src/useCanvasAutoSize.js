import {useLayoutEffect} from "react";

const slotsFor=el=>Array.from(el.children).filter(child=>child.hasAttribute("data-canvas-slot"));
const px=(style,key,n)=>{const value=n+"px";if(style.getPropertyValue(key)!==value)style.setProperty(key,value);};
const read=(slot,key)=>parseFloat(slot.style.getPropertyValue("--bz-canvas-"+key))||0;

function fit(el){
  const slots=slotsFor(el);
  // Phone layouts are already in normal flow. Clear measurements so switching
  // back to desktop never uses a height calculated at the previous width.
  if(!slots.length||getComputedStyle(slots[0]).position!=="absolute"){
    el.style.removeProperty("--bz-canvas-content-height");
    for(const slot of slots)slot.style.removeProperty("--bz-canvas-fit-top");
    return;
  }
  const boxes=slots.map(slot=>({
    slot,top:read(slot,"top"),left:read(slot,"left"),right:read(slot,"left")+read(slot,"width"),
    height:slot.offsetHeight,
  })).sort((a,b)=>a.top-b.top);
  const placed=[];
  let height=0;
  for(const box of boxes){
    let y=box.top;
    // Only controls sharing horizontal space need to make room for one
    // another. Keep side-by-side controls at their original vertical position.
    for(const prior of placed){
      if(prior.left<box.right&&box.left<prior.right)y=Math.max(y,prior.bottom+12);
    }
    px(box.slot.style,"--bz-canvas-fit-top",y);
    const bottom=y+box.height;
    placed.push({...box,bottom});
    height=Math.max(height,bottom);
  }
  px(el.style,"--bz-canvas-content-height",height+16);
}

export function useCanvasAutoSize(ref,enabled){
  // React updates authored positions without changing an element's size.
  useLayoutEffect(()=>{if(enabled&&ref.current)fit(ref.current);});
  useLayoutEffect(()=>{
    const el=ref.current;
    if(!enabled||!el)return;
    let frame=0;
    const update=()=>{
      if(frame)return;
      frame=requestAnimationFrame(()=>{frame=0;fit(el);});
    };
    const resized=new ResizeObserver(update);
    const observe=()=>{
      resized.disconnect();
      resized.observe(el);
      for(const slot of slotsFor(el))resized.observe(slot);
      update();
    };
    const changed=new MutationObserver(observe);
    changed.observe(el,{childList:true});
    observe();
    window.addEventListener("resize",update);
    return ()=>{
      cancelAnimationFrame(frame);
      changed.disconnect();
      resized.disconnect();
      window.removeEventListener("resize",update);
    };
  },[ref,enabled]);
}
