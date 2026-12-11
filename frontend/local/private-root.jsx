import CertificateDocumentPage from "../src/CertificateDocumentPage";
import CertificateGallery from "../src/CertificateGallery";
import React from "react";
import ManualGuidePage from "../src/ManualGuide";
import { createRoot } from "react-dom/client";
import { Admin, AccountPortal } from "../src/Management";
import { Owner } from "../src/Accounts";
import { currentPath } from "../src/navigation";
import "../src/style.css";
import "../src/adminTables.css";
const subscribe = (fn) => {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
};
function App() {
  React.useSyncExternalStore(subscribe, currentPath);
  if(__NW_ROLE__==="admin"&&new URLSearchParams(location.search).get("certificateDocument")==="1")return <CertificateDocumentPage/>;
  if(new URLSearchParams(location.search).get("certificatePreview")==="1")return <CertificateGallery/>;
  if(new URLSearchParams(location.search).has("manual"))return <ManualGuidePage/>;
  return (
    <AccountPortal
      role={__NW_ROLE__}
      Dashboard={__NW_ROLE__ === "owner" ? Owner : Admin}
    />
  );
}
createRoot(document.getElementById("root")).render(<App />);
