import ConnectionStatus from "./ConnectionStatus";
import React, { useEffect, useState } from "react";
import { api, Field, Message, useAction } from "./ui";
export default function OwnerGoogle({canEdit=false}) {
  const [id, setId] = useState(""),
    [loaded, setLoaded] = useState(false),[savedId,setSavedId]=useState(""),[authOrigin,setAuthOrigin]=useState("");
  const a = useAction();
  useEffect(() => {
    a.run(async () => {
      const v = await api("/owner/google");
      setId(v.clientId);setSavedId(v.clientId);const cfg=await api("/auth/owner/google");setAuthOrigin(cfg.authOrigin||"");
      setLoaded(true);
    });
  }, []);
  return (
    <section className="panel">
      <div className="bzConnectionHeading"><h2>Platform Google sign-in</h2><ConnectionStatus loaded={loaded||!!a.message} configured={!!savedId} settingsUnknown={!loaded&&!!a.message}/></div>
      {!canEdit&&<p>Only the Primary Executive can change these settings.</p>}
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!canEdit) return;
          a.run(async () => {
            await api("/owner/google", "PUT", { clientId: id.trim(), expectedClientId: savedId });
            setSavedId(id.trim());a.setMessage("Platform Google settings saved.");
          });
        }}
      >
        <Field
          label="Google web client ID"
          disabled={!canEdit || !loaded || a.busy}
          value={id}
          onChange={(e) => setId(e.target.value)}
          placeholder="…apps.googleusercontent.com"
        />
        <p>
          One Google project serves all stores. Custom-domain customer sign-in uses the centralized platform gateway. Authorize only the platform origin in Google OAuth and Firebase for this environment.
        </p>
        <label>Central authentication origin<input readOnly value={authOrigin||"Unavailable"}/></label><p>Actual Google connectivity requires a real sign-in test from a verified merchant domain.</p><button className="cta" disabled={!canEdit || !loaded || a.busy}>
          Save Google settings
        </button>
      </form>
      <Message text={a.message} />
    </section>
  );
}
