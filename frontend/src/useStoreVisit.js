import { useEffect, useRef } from "react";
import { freshId } from "./freshId";
import { api } from "./ui";

export function useStoreVisit(slug,allowed=true) {
  const memory = useRef({});
  useEffect(() => {
    if (!slug || !allowed || window.NW_LOCAL?.preview || window.NW_LOCAL?.simulated) return;
    const key = "store-visit:" + slug;
    let id = memory.current[slug] ||= freshId();
    try {
      id = sessionStorage.getItem(key) || id;
      sessionStorage.setItem(key, id);
    } catch {}
    let pending = false;
    async function pulse() {
      if (document.hidden || pending) return;
      pending = true;
      try { await api("/stores/" + slug + "/traffic", "POST", { id,analyticsConsent:true }); }
      catch { /* Store browsing stays available during a metrics outage. */ }
      finally { pending = false; }
    }
    pulse();
    const timer = setInterval(pulse, 30000);
    document.addEventListener("visibilitychange", pulse);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", pulse); };
  }, [slug,allowed]);
}
