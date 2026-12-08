import ConnectionStatus from "./ConnectionStatus";
import React, { useEffect, useState } from "react";
import { api, Field, Message, useAction } from "./ui";
export default function OwnerGoogle() {
  const [id, setId] = useState(""),
    [loaded, setLoaded] = useState(false),[savedId,setSavedId]=useState("");
  const a = useAction();
  useEffect(() => {
    a.run(async () => {
      const v = await api("/owner/google");
      setId(v.clientId);setSavedId(v.clientId);
      setLoaded(true);
    });
  }, []);
  return (
    <section className="panel">
      <div className="bzConnectionHeading"><h2>Platform Google sign-in</h2><ConnectionStatus loaded={loaded||!!a.message} configured={!!savedId} settingsUnknown={!loaded&&!!a.message}/></div>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          a.run(async () => {
            await api("/owner/google", "PUT", { clientId: id.trim() });
            setSavedId(id.trim());a.setMessage("Platform Google settings saved.");
          });
        }}
      >
        <Field
          label="Google web client ID"
          disabled={!loaded || a.busy}
          value={id}
          onChange={(e) => setId(e.target.value)}
          placeholder="…apps.googleusercontent.com"
        />
        <p>
          One Google project serves all stores. Each merchant can enable Google
          for newsletter signup in Promotions.
        </p>
        <button className="cta" disabled={!loaded || a.busy}>
          Save Google settings
        </button>
      </form>
      <Message text={a.message} />
    </section>
  );
}
