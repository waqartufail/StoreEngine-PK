import { serviceClient, serviceOrigin } from "./checkoutClient";
import { transaction } from "./storage";
import { publicRequest } from "./commerce";
import { validSlug } from "../src/pagesLocation";
import React from "react";
import {createRoot} from "react-dom/client";
import StoreStatus from "../src/StoreStatus";
import "../src/style.css";

function start() {
  const offline = location.protocol === "file:";
  const origin = offline ? "" : serviceOrigin();
  if (!offline && !origin) throw Error("Store setup incomplete. Set the shared checkout address in central-config.js.");
  const url = new URL(location.href);
  const match = url.hash.match(/^#\/store\/([^/]+)(?:\/|$)/);
  const selected = url.searchParams.get("store") ?? match?.[1];
  if (selected !== undefined && !validSlug(selected)) throw Error("Invalid store link.");
  if (selected) {
    url.searchParams.set("store", selected);
    if (match && match[1] !== selected) url.hash = "";
    history.replaceState(null,"",url);
  }
  window.NW_LOCAL = {
    slug: selected, published: !offline, multiStore: true, strictStore: true,
    checkoutOrigin: origin, scope: "StoreEngine.Platform:" + origin + ":" + new URL(".", url).pathname,
    request: origin ? serviceClient(origin) : publicRequest(transaction),
  };
  require("./store-root.jsx");
}
try { start(); } catch (e) { createRoot(document.getElementById("root")).render(React.createElement(StoreStatus,{mode:"unavailable"})); }
