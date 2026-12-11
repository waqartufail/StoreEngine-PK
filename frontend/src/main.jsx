import ManualGuidePage from "./ManualGuide";
import DeveloperPublisher from "./DeveloperPublisher";
import {captureMarketplaceCallback,pendingKey} from "./marketplaceOAuthReturn.mjs";
import React from "react";
import { createRoot } from "react-dom/client";
import { currentPath } from "./navigation";
import { Owner } from "./Accounts";
import { Admin, AccountPortal } from "./Management";
import Store, { Directory } from "./Store";
import "./style.css";
import "./adminTables.css";
// Capture only a matching, unexpired same-tab flow. Strip provider parameters
// before rendering admin or loading subsequent content.
try{
 const pending=JSON.parse(sessionStorage.getItem(pendingKey)||"null"),result=captureMarketplaceCallback(location.href,pending);
 if(result){sessionStorage.removeItem(pendingKey);sessionStorage.setItem(pendingKey+".return",JSON.stringify(result));history.replaceState(null,"","/admin#commerceChannels");}
 else if(location.pathname==="/oauth/marketplace/callback"){history.replaceState(null,"","/admin#commerceChannels");sessionStorage.setItem(pendingKey+".return",JSON.stringify({error:true}));}
}catch{if(location.pathname==="/oauth/marketplace/callback")history.replaceState(null,"","/admin#commerceChannels");}
function App() {
  if(new URLSearchParams(location.search).has("manual"))return <ManualGuidePage/>;
  const path = currentPath();
  if(new URLSearchParams(location.search).get("publisher")==="1"&&(path==="/admin"||path==="/admin.html"||location.pathname==="/admin.html"))return <DeveloperPublisher/>;
  if (path === "/owner" || path === "/owner.html")
    return <AccountPortal role="owner" Dashboard={Owner} />;
  if (
    path === "/admin" ||
    path === "/admin.html" ||
    /^\/admin\/orders\/\d+$/.test(path)
  )
    return <AccountPortal role="admin" Dashboard={Admin} />;
  const shop = path.match(/^\/store\/([a-z0-9-]+)(?:\/products\/(\d+))?$/);
  if (shop) return <Store slug={shop[1]} productId={shop[2]} />;
  if (path.startsWith("/store/"))
    return <main className="wrap">Store unavailable at this address.</main>;
  return <Directory />;
}
createRoot(document.getElementById("root")).render(<App />);
