import { serviceClient, serviceOrigin } from "./checkoutClient";
import { request } from "./api";
import { accounts } from "./storage";

const offline = location.protocol === "file:";
const service = offline ? "" : serviceOrigin();
if (!offline && !service) {
  document.getElementById("root").textContent = "Portal setup incomplete. Set the shared checkout address in central-config.js.";
} else {
  window.NW_LOCAL = {request: service ? serviceClient(service,true) : request,
    checkoutOrigin: service, multiStore: Boolean(service), accounts, template: __NW_TEMPLATE__};
  require("./private-root.jsx");
}
