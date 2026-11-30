import {ExecutiveGoogleLogin,executiveUrl,ExecutiveTeam,FeeEditor,feeText} from "./ExecutiveTools";
import { ExecutiveBusinessTemplates } from "./BusinessTemplates";
import ExecutivePlans from "./ExecutivePlans";
import { builtInPlans } from "./planTerms";
import { Store } from "lucide-react";
import "./dashboard.css";
import OwnerGoogle from "./OwnerGoogle";
import { link, local } from "./navigation";
import React, { useEffect, useRef, useState } from "react";
import { api, Header, Field, Select, Message, useAction } from "./ui";
export function LoginPage({ role, onLogin, reason }) {
  const a = useAction();
  const admin = role === "admin";
  const demo = local && role === "owner" && !window.NW_LOCAL.checkoutOrigin;
  const firebase = local && Boolean(window.NW_LOCAL.checkoutOrigin) && window.NATUR_WALA_AUTH_MODE === "firebase";
  async function resetPassword(e) {
    const form = e.currentTarget.closest("form");
    const email = form?.elements.namedItem("email")?.value?.trim();
    await a.run(async () => {
      const result = await api("/auth/password-reset", "POST", { email });
      a.setMessage(result.message);
    });
  }
  async function submit(e, signup) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    await a.run(async () => {
      if (signup) {
        await api("/auth/signup", "POST", body);
        form.reset();
        a.setMessage(
          firebase ? "Registration received. Check your email for a Firebase verification link. Your store is pending Executive approval." :
            "Registration received. Your store is pending owner approval.",
        );
      } else {
        await api("/auth/" + role + "/login", "POST", body);
        await onLogin();
      }
    });
  }
  return (
    <div className={admin?"":"executiveShell"}>
      <header className="engineIdentity"><span className="engineMark" aria-hidden="true"><Store size={28}/></span><strong>{admin?"E-Com Store Engine":"Store Engine"}</strong></header>
      <main className="wrap">
        <h1>{admin ? "Store administration" : "Platform executive"}</h1>
        <Message text={a.message || reason} />
        <div className="authGrid">
          <section className="panel">
            <h2>{admin ? "Admin login" : "Executive login"}</h2>
            {demo && (
              <p className="muted">
                Offline Executive login is filled in. Choose Sign in to open the
                dashboard.
              </p>
            )}
            <form className="form" onSubmit={(e) => submit(e, false)}>
              <Field
                label="Email"
                name="email"
                defaultValue={demo ? window.NW_LOCAL.accounts[role].email : ""}
                type="email"
                autoComplete="username"
                required
              />
              <Field
                label="Password"
                name="password"
                defaultValue={
                  demo ? window.NW_LOCAL.accounts[role].password : ""
                }
                type="password"
                autoComplete="current-password"
                required
              />
              <button disabled={a.busy} className="cta">
                Sign in
              </button>
              {firebase && <button type="button" className="secondary" disabled={a.busy} onClick={resetPassword}>
                Forgot password? Send reset email
              </button>}
            </form>
            <ExecutiveGoogleLogin onSuccess={async()=>{if(admin) location.assign(executiveUrl()); else await onLogin();}}/>
          </section>
          {admin && (
            <section className="panel">
              <h2>Create a store</h2>
              <p className="muted">
                The owner reviews registrations before opening a store.
              </p>
              <form className="form" onSubmit={(e) => submit(e, true)}>
                <Field
                  label="Admin name"
                  name="adminName"
                  required
                  maxLength="100"
                />
                <Field
                  label="Store name"
                  name="name"
                  required
                  maxLength="100"
                />
                <Field label="Admin email" name="email" type="email" required />
                <Field
                  label="New password (12 characters minimum)"
                  name="password"
                  type="password"
                  minLength="12"
                  maxLength="128"
                  autoComplete="new-password"
                  required
                />
                <button disabled={a.busy} className="cta">
                  Request approval
                </button>
              </form>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
export function Owner({ logout }) {
  const [page,setPage]=useState("Approvals");
  const generation=useRef(0);
  const [stores, setStores] = useState(null),
    [plans, setPlans] = useState({});
  const a = useAction();
  const [custom,setCustom] = useState([]);
  const load = async () => {
    const ticket=++generation.current;
    const list=await api("/owner/stores");
    if(ticket===generation.current) setStores(list);
    const plans=await api("/owner/plans");
    if(ticket===generation.current)setCustom(plans);
  };
  useEffect(() => {
    const update=()=>{if(!document.hidden)load().catch(e=>a.setMessage(e.message));};
    update();const timer=setInterval(update,5000);window.addEventListener("focus",update);
    document.addEventListener("visibilitychange",update);
    return ()=>{generation.current++;clearInterval(timer);window.removeEventListener("focus",update);document.removeEventListener("visibilitychange",update);};
  }, []);
  async function decide(s, action) {
    const plan = plans[s.id] || s.requestedPlan || s.plan || "Trial";
    if (
      !window.confirm(
        (action === "Activate" || action === "Set plan")
          ? "Start " + s.name + " on " + plan + " starting today?"
          : action + " " + s.name + "?",
      )
    )
      return;
    await a.run(async () => {
      await api("/owner/stores/" + s.id, "PUT", { action, plan });
      await load();
      a.setMessage(s.name + " updated.");
    });
  }
  return (
    <div className="executiveShell">
      <Header brand={{name:"Store Engine"}}>
        <a href={link("/admin")}>Admin portal</a>
        <button onClick={logout}>Sign out</button>
      </Header>
      <main className="wrap">
        <div className="eyebrow">EXECUTIVE WORKSPACE</div>
        <div className="head">
          <h1>{page==="Approvals"?"Store approvals":page}</h1>
          <button className="secondary" onClick={() => a.run(load)}>
            Refresh
          </button>
        </div>
        <Message text={a.message} />
        <nav className="execTabs" aria-label="Executive sections">{["Approvals","Plans & fees","Business Templates","Executive accounts","Google settings"].map(key=><button aria-pressed={page===key} key={key} onClick={()=>setPage(key)}>{key}</button>)}</nav>
        {page==="Plans & fees" && <><FeeEditor custom={custom}/><ExecutivePlans plans={custom} reload={load}/></>}
        {page==="Business Templates" && <ExecutiveBusinessTemplates/>}
        {page==="Executive accounts" && <ExecutiveTeam/>}
        {page==="Google settings" && <OwnerGoogle/>}
        {page==="Approvals" && <section className="panel">
          <h2>Registered stores ({stores?.length ?? "…"})</h2>
          {stores?.slice().sort((x,y)=>Number(y.status==="Pending")-Number(x.status==="Pending") || y.id-x.id).map((s) => (
            <article className="row ownerRow" key={s.id}>
              <div>
                <b>{s.name}</b>
                <small>
                  {s.adminName} · {s.email} · Store ID {s.id}
                </small>
                <small>{s.slug}</small>
                <span className="statusPill">
                  {s.status === "Active" &&
                  s.expiresAt &&
                  new Date(s.expiresAt) <= new Date()
                    ? "Expired"
                    : s.status}
                </span>{" "}
                {s.plan}
                {s.requestedPlan && <p>Requested plan · {s.requestedPlan} · {feeText(s.requestedFee)}</p>}
                {s.expiresAt && (
                  <small>
                    Expires {new Date(s.expiresAt).toLocaleString()}
                  </small>
                )}
              </div>
              <div className="actions">
                <Select
                  label="Approval plan"
                  value={plans[s.id] || s.requestedPlan || s.plan || "Trial"}
                  values={[...builtInPlans,...custom.map(p=>p.name)]}
                  onChange={(e) =>
                    setPlans({ ...plans, [s.id]: e.target.value })
                  }
                />
                {(s.status === "Active" ? ["Set plan","Deactivate","Reject"] : ["Activate","Reject"]).map((action) => (
                  <button
                    key={action}
                    className={
                      action === "Activate"
                        ? "cta"
                        : action === "Reject"
                          ? "remove"
                          : "secondary"
                    }
                    disabled={a.busy}
                    onClick={() => decide(s, action)}
                  >
                    {action}
                  </button>
                ))}
              </div>
            </article>
          ))}
          {stores?.length===0 && (
            <p className="muted">No stores have registered yet.</p>
          )}
        </section>}
      </main>
    </div>
  );
}
