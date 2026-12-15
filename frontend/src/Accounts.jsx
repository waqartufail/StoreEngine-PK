import {visiblePoll} from "../local/polling.mjs";
const requiresEmailVerificationForEmailManagement=()=>!["storeengine-dev-web.pages.dev","storeengine-qa-web.pages.dev"].includes(globalThis.location?.hostname);
import AuthEmailManagement from "./AuthEmailManagement";
import {readExecutiveNavigation,saveExecutiveNavigation} from "./executiveNavigation.mjs";
import PortalGoogleLogin from "./PortalGoogleLogin";
import PasswordRecovery from "./PasswordRecovery";
import WorkspaceHelp from "./WorkspaceHelp";
import {ManualGuideMenu} from "./ManualGuide";
import AIProviderSettings from "./AIProviderSettings";
import {ExecutiveAppMarketplace} from "./AppMarketplace";
import {ExecutivePlatformSupport} from "./PlatformSupport";
import DatabaseBackups from "./DatabaseBackups";
import PortalMfaChallenge from "./PortalMfaChallenge";
import SystemHealth from "./SystemHealth";
import GlobalMarkets from "./GlobalMarkets";
import {requiresEmailVerification,firebasePassword,sendVerificationEmail} from "../local/checkoutClient";
import PaymentGateway from "./PaymentGateway";
import Profile,{PortalActions,useProfile} from "./Profile";
import {ExecutiveGoogleLogin,executiveUrl,ExecutiveTeam,FeeEditor,feeText} from "./ExecutiveTools";
import { ExecutiveBusinessTemplates } from "./BusinessTemplates";
import {ExecutiveChannelRequests} from "./ChannelDirectory";
import ExecutivePlans from "./ExecutivePlans";
import ExecutiveUserTree from "./ExecutiveUserTree";
import ExecutivePaymentMethods from "./ExecutivePaymentMethods";
import {ExecutiveDomains} from "./CustomDomains";
import { builtInPlans } from "./planTerms";
import { themes } from "./themes";
import BuildzyLogo from "./BuildzyLogo";
import {PortalBrand,PortalAtmosphere,WorkspaceRibbon} from "./PortalBrand";
import { executiveThemeStyle, defaultExecutiveTheme } from "./executiveTheme.js";
import { Store, LayoutDashboard, CreditCard, Paintbrush, Users, Settings2, LogOut, ExternalLink, ShieldAlert, Trash2, PanelLeft } from "lucide-react";
import "./dashboard.css";
import OwnerGoogle from "./OwnerGoogle";
import { link, local } from "./navigation";
import React, { useEffect, useRef, useState } from "react";
import { api, Header, Field, Select, Message, useAction } from "./ui";
export function LoginPage({ role, onLogin, reason , theme}) {
  const a = useAction();
  const admin = role === "admin";
  const [register,setRegister]=useState(false),[challenge,setChallenge]=useState(null),[code,setCode]=useState(""),[recover,setRecover]=useState(null),[inviteCode,setInviteCode]=useState("");
  const [registrationMarkets,setRegistrationMarkets]=useState(null),[marketError,setMarketError]=useState("");
  const mode=admin?(register?"register":"merchant"):"executive";
  const demo = local && role === "owner" && !window.NW_LOCAL.checkoutOrigin;
  const firebase = local && Boolean(window.NW_LOCAL.checkoutOrigin) && window.NATUR_WALA_AUTH_MODE === "firebase";
  useEffect(()=>{if(!admin||!register||!firebase)return;let live=true;setRegistrationMarkets(null);setMarketError("");api("/registration-markets").then(rows=>{if(live)setRegistrationMarkets(rows);}).catch(()=>{if(live)setMarketError("Unable to load available business countries. Refresh before registering.");});return()=>{live=false;};},[admin,register,firebase]);
  async function resetPassword(e) {
    const form = e.currentTarget.closest("form");
    const email = form?.elements.namedItem("email")?.value?.trim();
    await a.run(async () => {
      const result = await api("/auth/password-reset", "POST", { email });
      a.setMessage(result.message);
    });
  }
  async function createStaffLogin(e){const form=e.currentTarget.closest("form"),body=Object.fromEntries(new FormData(form));await a.run(async()=>{await api("/auth/staff/invite","POST",{email:body.email,inviteCode:body.inviteCode});const token=await firebasePassword("signUp",body.email,body.password);await sendVerificationEmail(token);a.setMessage(requiresEmailVerification()?"Verify your email, then sign in with your invitation code.":"Staff sign-in created. Sign in with your invitation code.");});}
  async function submit(e, signup) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    await a.run(async () => {
      if (signup) {
        const registration=await api("/auth/signup", "POST", body);
        form.reset();
        setRegister(false);
        const days=Number.isSafeInteger(registration?.trialDays)?registration.trialDays:14;
        const message=registration?.planSelectionRequired?(registration.verificationRequired?"Verify your email, then sign in to choose your Buildzy plan.":"Registration complete. Sign in to choose your Buildzy plan."):firebase&&registration?.approvalRequired===false
          ?registration.verificationRequired
            ?"Verify your email, then sign in to start your "+days+"-day free trial."
            :"Your "+days+"-day free trial is active. Sign in to manage your store."
          :firebase&&registration?.verificationRequired
            ?"Verify your email, then sign in once to request Executive approval."
            :"Registration received. Your store is pending approval.";
        a.setMessage(message);
      } else {
        const result=await api("/auth/" + role + "/login", "POST", body);if(result?.mfaRequired){setChallenge(result);form.reset();return;}
        await onLogin();
      }
    });
  }
  return (
    <main className="premiumAuth" data-auth={mode}>
      <section className="authScene" aria-label={admin?"Merchant workspace":"Executive office"}>
        <div className="authSceneBrand"><BuildzyLogo theme={theme} subtitle={admin?"BUSINESS WORKSPACE":"EXECUTIVE WORKSPACE"}/></div>
        <div className="authArchitecture" aria-hidden="true"><i/><i/><i/><i/><i/><span/><b/></div>
        <div className="authSceneCopy"><div className="authSceneKicker">{mode==="executive"?"STRATEGY & GROWTH":mode==="register"?"START YOUR BUSINESS ONLINE":"YOUR BUSINESS, YOUR VISION"}</div>
          <h1>{mode==="executive"?"Lead with vision.":mode==="register"?"Bring your vision to life.":"Your vision. Your store."}</h1>
          <p>{mode==="executive"?"Manage your platform, support your merchants, and build for the future.":mode==="register"?"Every business starts with an idea. Create your online store and grow at your own pace.":"Manage your products, connect with customers, and grow your business in one place."}</p>
        </div>
        <div className="authSceneFoot"><span>BUILD · MANAGE · GROW</span><span>{mode==="executive"?"Executive access":mode==="register"?"New merchant registration":"Merchant access"}</span></div>
      </section>
      <section className="authWorkspace">
        <div className="authFormFrame">
          <div className="authMiniBrand"><BuildzyLogo theme={theme}/></div>
          <Message text={a.message || reason} />
          {(!admin || !register) && <section className="panel authFormCard">
            <div className="authFormKicker">{admin?"STORE MANAGEMENT":"EXECUTIVE ACCESS"}</div>
            <h2>{admin ? "Welcome back" : "Executive sign in"}</h2>{admin&&firebase&&<a href="/admin.html?publisher=1#/admin">Independent developer portal</a>}
            <p className="muted">{admin?"Sign in to manage your online store.":"Sign in to manage your platform."}</p>
            {demo && (
              <p className="muted">
                Offline Executive login is filled in. Choose Sign in to open the
                dashboard.
              </p>
            )}
            {recover!==null?<PasswordRecovery initialEmail={recover} onBack={()=>setRecover(null)}/>:challenge?<PortalMfaChallenge role={role} challenge={challenge} onSuccess={onLogin} onCancel={()=>setChallenge(null)}/>:<form className="form" onSubmit={(e) => submit(e, false)}>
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
              {admin&&firebase&&<><Field label="Staff invitation code (first sign-in only)" name="inviteCode" maxLength="64" autoComplete="off" value={inviteCode} onChange={e=>setInviteCode(e.target.value)}/><button type="button" className="secondary" disabled={a.busy} onClick={createStaffLogin}>Create invited staff sign-in</button></>}
              <button disabled={a.busy} className="cta">
                Sign in
              </button>
              {firebase && <button type="button" className="secondary" disabled={a.busy} onClick={e=>{setRecover(e.currentTarget.closest("form")?.elements.namedItem("email")?.value||"");a.setMessage("");}}>
                Forgot password? Send reset email
              </button>}
            </form>}
            {recover===null&&!challenge&&(firebase?<PortalGoogleLogin role={role} onSuccess={onLogin} inviteCode={inviteCode} disabled={a.busy}/>:!admin?<ExecutiveGoogleLogin onSuccess={onLogin}/>:null)}
            {admin && <button type="button" className="authSwitch" disabled={a.busy} onClick={()=>{a.setMessage("");setRegister(true);}}>New here? Create your store →</button>}
          </section>}
          {admin && register && (
            <section className="panel authFormCard">
              <div className="authFormKicker">STORE REGISTRATION</div>
              <h2>Create your store</h2>
              <p className="muted">
                {firebase?(requiresEmailVerification()?"Verify your email, then sign in to choose your Buildzy plan.":"Create your store, sign in and choose your Buildzy plan. Eligible tiers offer a free trial."):"The Executive reviews registrations before your store opens."}
              </p>
              <form className="form" onSubmit={(e) => submit(e, true)}>
                {firebase&&<><label>Business country<select name="businessCountry" required disabled={!registrationMarkets?.length}>{(registrationMarkets||[]).map(m=><option key={m.country} value={m.country}>{m.name} — {m.currency}</option>)}</select></label><Message text={marketError||(!registrationMarkets?"Loading business countries…":!registrationMarkets.length?"New registrations are temporarily closed.":"")}/></>}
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
                {firebase && <Field label="Custom store link (optional, e.g. my-store)" name="slug" minLength="3" maxLength="60" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="Auto-generated from store name"/>}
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
                <button disabled={a.busy||firebase&&!registrationMarkets?.length} className="cta">
                  {firebase?"Create your store":"Request approval"}
                </button>
              </form>
              <button type="button" className="authSwitch" disabled={a.busy} onClick={()=>{a.setMessage("");setRegister(false);}}>Already have an account? Sign in →</button>
            </section>
          )}
        </div>
      </section>
    </main>
  );
}
function executiveStoreStatus(s){return s.status==="Active"&&s.planSelectionRequired===true?"Awaiting plan selection":s.status==="Active"&&s.expiresAt&&Date.parse(s.expiresAt)<=Date.now()?"Expired":s.status==="Inactive"?"Suspended":s.status;}
function executiveStoreExpiry(s){return s.planSelectionRequired===true&&!s.plan?"Not assigned yet":s.expiresAt?new Date(s.expiresAt).toLocaleString():"No expiry recorded";}
function StoreSummary({store:s}){
 const status=executiveStoreStatus(s);
 const format=value=>value?new Date(value).toLocaleString():"Not recorded";
 return <div className="executiveStoreSummary"><div className="executiveStoreTitle"><strong>{s.name}</strong><span className={"executivePresence "+(s.adminOnline?"online":"offline")}><i aria-hidden="true"/>{s.adminOnline?"Active · Online":"Offline"}</span></div>
 <small>{s.adminName} · {s.email}</small><small>Store ID {s.id} · {s.slug} · Business country: {s.businessCountry||"PK"}</small>
 {!s.adminOnline&&<small>Last logout: {format(s.lastLogoutAt)}{s.lastSeenAt&&" · Last seen: "+format(s.lastSeenAt)}</small>}
 <div className="executiveStoreMeta"><span>Store status <b>{status}</b></span><span>Plan <b>{s.plan||"Unassigned"}</b></span><span>Expiry <b>{executiveStoreExpiry(s)}</b></span></div>
 {s.requestedPlan&&<div className="executiveStoreRequest">Requested plan · {s.requestedPlan} · {feeText(s.requestedFee)}{s.requestedPayment&&<small>Payment · {s.requestedPayment.label} · Ref: {s.requestedPayment.reference} · Submitted {format(s.requestedPayment.requestedAt)}</small>}</div>}</div>;
}
function StoreLifecycleConfirmation({request,canConfirm,onCancel,onConfirm}){
 const dialog=useRef(null),cancelButton=useRef(null),[confirmationName,setName]=useState(""),[confirmationSlug,setSlug]=useState("");
 const {action}=request,suspend=action==="Suspend",resume=action==="Resume",deletion=action==="Delete",assignment=action==="Activate"||action==="Set plan";
 const heading=({Suspend:"Suspend store?",Resume:"Resume store?",Activate:"Activate store?","Set plan":"Assign subscription plan?",Reject:"Reject store?",Delete:"Permanently delete store?"})[action];
 const confirmLabel=({Suspend:"Confirm suspension",Resume:"Confirm resume",Activate:"Confirm activation","Set plan":"Confirm plan assignment",Reject:"Confirm rejection",Delete:"Confirm permanent deletion"})[action];
 const ready=canConfirm&&(!assignment||!!request.selectedPlan)&&(!deletion||confirmationName===request.name&&confirmationSlug===request.slug);
 useEffect(()=>{
  const element=dialog.current,previous=document.activeElement;
  element.showModal();cancelButton.current?.focus();
  return()=>{if(element.open)element.close();if(previous?.isConnected)previous.focus();};
 },[]);
 return <dialog ref={dialog} className="bzStoreLifecycleDialog" aria-labelledby="bzStoreLifecycleTitle" aria-describedby="bzStoreLifecycleDescription" onCancel={event=>{event.preventDefault();onCancel();}}>
  <div className="bzStoreLifecycleInner">
   <div className="bzStoreLifecycleHeading"><ShieldAlert aria-hidden="true" size={26}/><h2 id="bzStoreLifecycleTitle">{heading}</h2></div>
   <div className="bzStoreLifecycleIdentity"><strong>{request.name}</strong><small>Store ID {request.id} · {request.slug}</small></div>
   <p id="bzStoreLifecycleDescription">{suspend?"Storefront and Admin access will stop until this store is resumed.":resume?"Restore Storefront and Admin access, subject to the existing subscription validity.":deletion?"This permanently removes products, orders, settings and customer data from the active database. This cannot be undone through Buildzy.":assignment?"The selected subscription will start today. The existing expiry will be replaced and Admin sessions invalidated.":"Store access will be revoked. Existing store data is retained."}</p>
   <div className="bzStoreLifecycleSummary"><div><span>Current plan</span><strong>{request.plan||"Unassigned"}</strong></div><div><span>Existing expiry</span><strong>{executiveStoreExpiry(request)}</strong></div>{assignment&&<div><span>New plan</span><strong>{request.selectedPlan}</strong></div>}</div>
   {(suspend||resume)&&<ul><li>Subscription plan and expiry preserved</li><li>Products, orders and store settings retained</li><li>{suspend?"Existing Admin sessions will be invalidated.":"Admin must sign in again; expired subscriptions remain restricted."}</li></ul>}
   {deletion&&<div className="bzStoreLifecycleTyped"><label>Type exact store name<input autoComplete="off" value={confirmationName} onChange={e=>setName(e.target.value)} placeholder={request.name}/></label><label>Type exact store link slug<input autoComplete="off" value={confirmationSlug} onChange={e=>setSlug(e.target.value)} placeholder={request.slug}/></label><small>Cloudflare D1 backups may retain prior snapshots. Both values must match exactly.</small></div>}
   {!canConfirm&&<p role="alert">Store data or permissions changed. Cancel and refresh before trying again.</p>}
   <div className="bzStoreLifecycleButtons"><button ref={cancelButton} type="button" className="secondary" onClick={onCancel}>Cancel</button><button type="button" className={suspend||deletion||action==="Reject"?"remove":"cta"} disabled={!ready} onClick={()=>onConfirm(confirmationName,confirmationSlug)}>{confirmLabel}</button></div>
  </div>
 </dialog>;
}
export function Owner({ logout, executiveTheme=defaultExecutiveTheme, chooseExecutiveTheme }) {
  const [initialNavigation]=useState(()=>{try{return readExecutiveNavigation(window.sessionStorage,!requiresEmailVerificationForEmailManagement());}catch{return {page:"Approvals",storeId:null};}});
  const [page,setPage]=useState(initialNavigation.page);
  const [executiveAccess,setExecutiveAccess]=useState(null);
  useEffect(()=>{let live=true;const read=()=>api("/owner/access").then(v=>{if(live)setExecutiveAccess(v);}).catch(()=>{if(live)setExecutiveAccess(null);});const timer=visiblePoll(read,30000,{immediate:true,focus:false});return()=>{live=false;timer();};},[]);
  const canExecutive=key=>!!executiveAccess&&(executiveAccess.primary||executiveAccess.permissions?.includes(key));
  const primaryExecutive=executiveAccess?.primary===true;
  const [directory,setDirectory]=useState(null),[directoryError,setDirectoryError]=useState("");
  const [history,setHistory]=useState([]),[historyNext,setHistoryNext]=useState(null),[historyRole,setHistoryRole]=useState(""),[historyError,setHistoryError]=useState(""),[historyBusy,setHistoryBusy]=useState(false);
  async function readHistory(role=historyRole,before=null){setHistoryBusy(true);setHistoryError("");try{const q=new URLSearchParams({role});if(before)q.set("before",String(before));const v=await api("/owner/activity-history?"+q);setHistory(old=>before?[...old,...v.rows]:v.rows);setHistoryNext(v.next);}catch(e){setHistoryError(e.message);}finally{setHistoryBusy(false);}}
  const directoryVisible=page==="User presence" && canExecutive("activity.read");
  useEffect(()=>{
    let live=true;
    if(!directoryVisible){setDirectory(null);setDirectoryError("");}
    const read=()=>api(directoryVisible?"/owner/presence":"/owner/presence?heartbeat=1")
      .then(v=>{if(live&&directoryVisible){setDirectory(v);setDirectoryError("");}})
      .catch(e=>{if(live&&directoryVisible){setDirectory(null);setDirectoryError(e.message);}});
    const stop=visiblePoll(read,30000,{immediate:true});
    return()=>{live=false;stop();};
  },[directoryVisible]);
  const [storeId,setStoreId]=useState(initialNavigation.storeId);
  const [lifecycleConfirmation,setLifecycleConfirmation]=useState(null);
  useEffect(()=>{try{saveExecutiveNavigation(window.sessionStorage,{page,storeId},!requiresEmailVerificationForEmailManagement());}catch{}},[page,storeId]);
  const [storeQuery,setStoreQuery]=useState(()=>{try{return sessionStorage.getItem("buildzy.executive.storeQuery")||"";}catch{return "";}}),[storeFilter,setStoreFilter]=useState(()=>{try{return sessionStorage.getItem("buildzy.executive.storeFilter")||"all";}catch{return "all";}});
  useEffect(()=>{try{sessionStorage.setItem("buildzy.executive.storeQuery",storeQuery);sessionStorage.setItem("buildzy.executive.storeFilter",storeFilter);}catch{}},[storeQuery,storeFilter]);
  const [availablePlans,setAvailablePlans]=useState([]);
  const selectedStore=storeId;
  const account=useProfile("owner");
  const [menuOpen,setMenuOpen]=useState(false);
  const generation=useRef(0),polling=useRef(false);
  const [storePresenceError,setStorePresenceError]=useState("");
  const [stores, setStores] = useState(null),
    [plans, setPlans] = useState({});
  const a = useAction();
  const [custom,setCustom] = useState([]);
  const filteredStores=(stores||[]).filter(s=>(storeFilter==="all"||executiveStoreStatus(s)===storeFilter)&&[s.name,s.adminName,s.email,s.slug,s.id,s.businessCountry,s.plan].some(value=>String(value??"").toLowerCase().includes(storeQuery.trim().toLowerCase()))).sort((x,y)=>Number(y.status==="Pending")-Number(x.status==="Pending")||y.id-x.id);
  const storeStatuses=[...new Set(["Active","Pending","Suspended","Expired","Rejected","AwaitingVerification","Awaiting plan selection",...(stores||[]).map(executiveStoreStatus).filter(Boolean)])];
  const load = async (includePlans=true) => {
    const ticket=++generation.current;
    let list;try{list=await api("/owner/stores");}catch(e){if(ticket===generation.current)setStorePresenceError(e.message);throw e;}
    if(ticket===generation.current){setStores(list);setStorePresenceError("");}
    if(includePlans){const [plans,fees]=await Promise.all([api("/owner/plans"),api("/owner/fees")]);if(ticket===generation.current){setCustom(plans);setAvailablePlans(fees.map(p=>p.name));}}
  };
  useEffect(() => {
    let active=true,first=true;
    const update=async()=>{if(!active||document.hidden||polling.current)return;polling.current=true;try{await load(first);first=false;}catch(e){if(active)a.setMessage(e.message);throw e;}finally{polling.current=false;}};
    const timer=visiblePoll(update,30000,{immediate:true,focus:true});
    return ()=>{active=false;generation.current++;timer();};
  }, []);
  const confirmationStore=stores?.find(s=>s.id===lifecycleConfirmation?.id);
  const deleteEligible=s=>!!s&&primaryExecutive&&s.status!=="Active"&&!s.requestedPlan&&!s.requestedPayment;
  const lifecycleCanConfirm=!!lifecycleConfirmation&&!!confirmationStore&&!a.busy&&!storePresenceError&&(lifecycleConfirmation.action==="Delete"?deleteEligible(confirmationStore):canExecutive("stores.lifecycle"))&&page==="Approvals"&&selectedStore===lifecycleConfirmation.id&&confirmationStore.status===lifecycleConfirmation.status&&confirmationStore.name===lifecycleConfirmation.name&&confirmationStore.slug===lifecycleConfirmation.slug&&confirmationStore.plan===lifecycleConfirmation.plan&&confirmationStore.expiresAt===lifecycleConfirmation.expiresAt&&confirmationStore.planSelectionRequired===lifecycleConfirmation.planSelectionRequired&&confirmationStore.requestedPlan===lifecycleConfirmation.requestedPlan&&JSON.stringify(confirmationStore.requestedPayment||null)===lifecycleConfirmation.requestedPayment;
  function approvalPlan(s){const preferred=plans[s.id]||s.requestedPlan||s.plan;return availablePlans.includes(preferred)?preferred:availablePlans[0]||"";}
  function openLifecycle(s,action){
    const selectedPlan=approvalPlan(s);
    setLifecycleConfirmation({id:s.id,name:s.name,slug:s.slug,status:s.status,plan:s.plan,expiresAt:s.expiresAt,planSelectionRequired:s.planSelectionRequired,requestedPlan:s.requestedPlan,requestedFee:s.requestedFee,requestedPayment:JSON.stringify(s.requestedPayment||null),selectedPlan,action});
  }
  function decide(s,action){
    if(a.busy||storePresenceError||!canExecutive("stores.lifecycle"))return;
    openLifecycle(s,action);
  }
  function permanentlyDelete(s){
    if(a.busy||storePresenceError||!deleteEligible(s))return;
    openLifecycle(s,"Delete");
  }
  function confirmLifecycle(confirmationName,confirmationSlug){
    if(!lifecycleCanConfirm)return;
    const request=lifecycleConfirmation;
    if(request.action==="Delete"&&(confirmationName!==request.name||confirmationSlug!==request.slug))return;
    setLifecycleConfirmation(null);
    void a.run(async()=>{
      if(request.action==="Delete"){
        await api("/owner/stores/"+request.id,"DELETE",{action:"Delete",confirmationName,confirmationSlug});
        setStoreId(null);await load();
        a.setMessage(request.name+" permanently deleted from the active database. Cloudflare D1 backups may retain prior snapshots.");
      }else{
        await api("/owner/stores/"+request.id,"PUT",{action:request.action,plan:request.action==="Suspend"||request.action==="Resume"?request.plan:request.selectedPlan,
          ...(["Set plan","Activate"].includes(request.action) ? {expectedStore:{
            id:request.id,plan:request.plan,status:request.status,expiresAt:request.expiresAt,
            requestedPlan:request.requestedPlan,requestedFee:request.requestedFee
          }} : {})
        });
        await load();
        a.setMessage(request.name+" updated.");
      }
    });
  }
  const executiveSections = [
    {key:"Approvals",label:"Stores & approvals",Icon:LayoutDashboard},
    {key:"Global Markets",label:"Global markets",Icon:Settings2},{key:"Platform Support",label:"Merchant support",Icon:Users},
    {key:"Channel Requests",label:"Channel requests",Icon:Settings2},
    {key:"Plans & fees",label:"Plans & fees",Icon:CreditCard},
    {key:"Payment gateway",label:"Payment gateways",Icon:CreditCard},
    {key:"Custom domains",label:"Custom domains",Icon:Settings2},
    {key:"Business Templates",label:"Template studio",Icon:Paintbrush},
    {key:"Application Marketplace",label:"Application marketplace",Icon:Settings2},
    {key:"AI Provider",label:"AI provider",Icon:Settings2},
    ...(!requiresEmailVerificationForEmailManagement()? [{key:"Email Management",label:"Email management",Icon:Settings2}]:[]),
    {key:"Executive accounts",label:"Executive team",Icon:Users},{key:"User presence",label:"User presence",Icon:Users},
    {key:"Google settings",label:"Google settings",Icon:Settings2},
    {key:"System Health",label:"System health & recovery",Icon:Settings2},
    {key:"Database Backups",label:"Database backup & recovery",Icon:Settings2},

  ];
  const sectionPermissions={"Plans & fees":"plans.manage","Payment gateway":"payments.manage","Platform Support":"support.manage","Application Marketplace":"marketplace.review","AI Provider":"ai.manage","User presence":"activity.read"};
  const primarySections=new Set(["Executive accounts","Database Backups","Email Management"]);
  const canOpenSection=key=>primarySections.has(key)?primaryExecutive:sectionPermissions[key]?canExecutive(sectionPermissions[key]):key==="Payment methods"?canExecutive("payments.manage"):true;
  const permittedPage=canOpenSection(page);
  useEffect(()=>{if(executiveAccess&&!canOpenSection(page)){setPage("Approvals");setStoreId(null);}},[executiveAccess,page]);
  return (
    <div className="executiveShell executiveWorkspace bzWorkspace" data-bz-role="owner" data-executive-theme={executiveTheme} style={executiveThemeStyle(executiveTheme)}>
      <PortalAtmosphere/>
      {lifecycleConfirmation&&<StoreLifecycleConfirmation request={lifecycleConfirmation} canConfirm={lifecycleCanConfirm} onCancel={()=>setLifecycleConfirmation(null)} onConfirm={confirmLifecycle}/>}
      <aside className="executiveRail">
        <PortalBrand role="owner" theme={executiveTheme} open={menuOpen} onToggle={()=>setMenuOpen(v=>!v)} controls="executive-navigation"/>
        <nav id="executive-navigation" className="executiveNavigation" data-open={menuOpen} aria-label="Executive sections">
          {executiveSections.filter(({key})=>canOpenSection(key)).map(({key,label,Icon})=><button aria-pressed={page===key} key={key} onClick={()=>{setPage(key);setStoreId(null);setMenuOpen(false);}}><Icon size={18}/>{label}</button>)}
          <div className="executiveNavDivider"/>
          <a href={link("/admin")}><ExternalLink size={17}/>Admin portal</a>

        </nav>
      </aside>
      <main className="executiveContent wrap">
        <div className="portalHeaderRow"><WorkspaceRibbon role="owner" section={page==="Approvals"?"Store approvals":page}/><PortalActions theme={executiveTheme} onTheme={chooseExecutiveTheme} profile={account.profile} onProfile={()=>{setStoreId(null);setPage("My profile");}} logout={logout}/></div>
        <div className="head bzManualHeadingRow bzManualHeadingWithRefresh">
          <h1>{page==="Approvals"?(selectedStore!==null?"Store details":"Store approvals"):page}</h1>
          <button className="secondary bzManualHeadingRefresh" disabled={a.busy} aria-busy={a.busy} onClick={() => a.run(load)}>
            Refresh
          </button>
          <ManualGuideMenu role="owner" screen={page} title={page}/>
        </div>
        <Message text={a.message} />
        <WorkspaceHelp role="owner" screen={page} title={page}
          labels={Object.fromEntries(executiveSections.map(x=>[x.key,x.label]))}
          onNavigate={screen=>{if(screen==="My profile"||executiveSections.some(item=>item.key===screen&&canOpenSection(screen))){setPage(screen);setStoreId(null);setMenuOpen(false);}}}/>
        {!permittedPage?<p role="status">Checking Executive permissions…</p>:<>
        {page==="My profile" && <Profile account={account}/>}
        {page==="Global Markets"&&<GlobalMarkets/>}{page==="Platform Support"&&<ExecutivePlatformSupport/>}
        {page==="Channel Requests"&&<ExecutiveChannelRequests/>}
        {page==="User presence"&&<section className="panel form"><h2>Online users & last activity</h2><section className="panel form"><h3>Session activity history</h3><label>Role<select value={historyRole} disabled={historyBusy} onChange={e=>{setHistoryRole(e.target.value);readHistory(e.target.value);}}><option value="">All roles</option>{["executive","admin","staff","customer"].map(role=><option key={role}>{role}</option>)}</select></label><button type="button" disabled={historyBusy} onClick={()=>readHistory()}>Load / refresh history</button><Message text={historyError}/><div className="bzGrowthTableScroll"><table className="bzGrowthTable"><thead><tr><th>Date / time</th><th>User</th><th>Role</th><th>Store</th><th>Event</th></tr></thead><tbody>{history.map(r=><tr key={r.id}><td>{new Date(r.at).toLocaleString()}</td><td>{r.actor}</td><td>{r.role}</td><td>{r.storeName||r.storeId||"Platform"}</td><td>{r.event}</td></tr>)}</tbody></table></div>{historyNext&&<button type="button" disabled={historyBusy} onClick={()=>readHistory(historyRole,historyNext)}>Load more</button>}<small>Session observations are not exact login times. Inactivity is not an explicit logout.</small></section><Message text={directoryError?"Presence unknown — connection failed: "+directoryError:""}/>{!directory&&!directoryError&&<p>Loading presence…</p>}{directory&&<>{[["Executives",directory.executives||[]],["Store Admins",directory.admins||[]],["Staff / sub-users",directory.staff||[]],["Store customers",directory.customers||[]]].map(([label,rows])=><div key={label}><h3>{label}</h3><div className="bzGrowthTableScroll"><table className="bzGrowthTable"><thead><tr><th>Name / Email</th><th>Store</th><th>Role</th><th>Presence</th><th>Last online</th></tr></thead><tbody>{rows.map((u,i)=><tr key={i}><td>{u.name&&<strong>{u.name} · </strong>}{u.email}</td><td>{u.storeId??"Platform"}</td><td>{u.roleName||label}</td><td><span className={"executivePresence "+(u.online?"online":"offline")}><i aria-hidden="true"/>{directoryError?"Unknown":u.online?"Online":"Offline"}</span>{u.status&&<small> · {u.status}</small>}</td><td>{u.lastSeenAt?new Date(u.lastSeenAt).toLocaleString():"Not recorded"}</td></tr>)}</tbody></table></div>{!rows.length&&<p>No records available.</p>}</div>)}</>}</section>}{page==="Plans & fees" && <ExecutivePlans plans={custom} reload={load}/>}
        {["Payment gateway","Payment methods"].includes(page) && <PaymentGateway role="owner" methods={<ExecutivePaymentMethods/>}/>}
        {page==="Custom domains" && <ExecutiveDomains/>}
        {page==="Business Templates" && <ExecutiveBusinessTemplates/>}{page==="Application Marketplace"&&<ExecutiveAppMarketplace/>}{page==="AI Provider"&&<AIProviderSettings/>}
        {page==="Email Management"&&primaryExecutive&&!requiresEmailVerificationForEmailManagement()&&<AuthEmailManagement/>}
        {page==="Executive accounts" && <ExecutiveTeam/>}
        {page==="Google settings" && <OwnerGoogle/>}
        {page==="System Health" && <SystemHealth/>}{page==="Database Backups" && <DatabaseBackups/>}
        {page==="Themes & Appearance" && <section className="panel executiveThemeGallery">
          <div className="businessTemplateStudioHeading"><div><h2>Executive theme gallery</h2><p className="muted">Choose any of the 25 gradient and frosted-glass themes. This changes only your Executive workspace and is remembered in this browser.</p></div>
          <button type="button" className="secondary" onClick={()=>chooseExecutiveTheme(defaultExecutiveTheme)}>Reset to default</button></div>
          <p role="status">Active theme: <strong>{themes.find(t=>t.id===executiveTheme)?.name}</strong></p>
          <div className="themeGrid">{themes.map(t=><button type="button" key={t.id} className={"themeChoice "+(t.id===executiveTheme?"selected":"")} aria-pressed={t.id===executiveTheme} style={{"--gallery-a":t.colors[0],"--gallery-b":t.colors[1],"--gallery-c":t.colors[2]}} onClick={()=>chooseExecutiveTheme(t.id)}>
            <span className="swatches">{t.colors.map((c,i)=><i key={i} style={{background:c}}/>)}</span><span><b>{t.name}</b><small>{t.desc}</small></span>
          </button>)}</div>
        </section>}
        {page==="Approvals" && <section className="panel bzExecutiveStores">
          {storePresenceError&&<div className="bzExecutiveStoreError" role="alert"><strong>Store data could not be refreshed.</strong><span>{storePresenceError} {stores!==null?"Last confirmed data retained; account and store changes are disabled until refresh succeeds.":""}</span><button type="button" className="secondary" disabled={a.busy} onClick={()=>a.run(()=>load())}>Retry stores</button></div>}
          {selectedStore===null?<><h2>Registered stores ({stores?.length ?? "…"})</h2>
          <div className="bzExecutiveStoreFilters"><label>Search stores<input type="search" value={storeQuery} onChange={e=>setStoreQuery(e.target.value)} placeholder="Store, Admin, email, ID or plan"/></label><label>Store status<select value={storeFilter} onChange={e=>setStoreFilter(e.target.value)}><option value="all">All statuses</option>{storeStatuses.map(status=><option key={status}>{status}</option>)}</select></label><button type="button" className="secondary" onClick={()=>{setStoreQuery("");setStoreFilter("all");}} disabled={!storeQuery&&storeFilter==="all"}>Clear filters</button></div>
          {stores===null&&!storePresenceError&&<p role="status">Loading stores…</p>}
          {stores!==null&&<p className="bzExecutiveStoreCount" role="status">Showing {filteredStores.length} of {stores.length} stores</p>}
          <div className="executiveStoreCards">{filteredStores.map(s=><button type="button" className="executiveStoreCard" key={s.id} onClick={()=>{setStoreId(s.id);window.scrollTo(0,0);}}>
            <StoreSummary store={s}/><span className="executiveStoreOpen">View store details →</span>
          </button>)}</div>{stores?.length===0&&<p>No stores have registered yet.</p>}{!!stores?.length&&!filteredStores.length&&<p>No matching stores.</p>}</>:<>
          <button type="button" className="secondary" onClick={()=>setStoreId(null)}>← Back to stores</button>
          {(()=>{const s=stores?.find(x=>x.id===selectedStore);return s?<article className="executiveStoreDetail"><StoreSummary store={s}/><ExecutiveUserTree key={s.id} store={s} stale={!!storePresenceError} busy={a.busy||!!storePresenceError||!primaryExecutive} onAdmin={status=>{if(primaryExecutive&&!storePresenceError&&confirm("Set primary Admin account to "+status+"? Store data will be retained."))a.run(async()=>{await api("/owner/admin-status","PUT",{storeId:s.id,status,confirm:true});await load(false);});}} onStaff={(u,action)=>{if(primaryExecutive&&!storePresenceError&&confirm(action+" "+u.name+"?"))a.run(async()=>{await api("/owner/staff-status","PUT",{storeId:s.id,staffId:u.id,revision:s.staffRevision,action,confirm:true});++generation.current;setStores(old=>old.map(x=>x.id!==s.id?x:{...x,staff:(x.staff||[]).filter(v=>action!=="Delete"||v.id!==u.id).map(v=>v.id===u.id?{...v,online:false,status:action==="Suspend"?"Suspended":action==="Activate"?"Active":"Revoked"}:v)}));await load(false);});}}/>
                          <div className="actions">
                <Select
                  label="Approval plan"
                  value={approvalPlan(s)}
                  values={availablePlans}
                  onChange={(e) =>
                    setPlans({ ...plans, [s.id]: e.target.value })
                  }
                />
                {(s.status === "Active" ? (s.planSelectionRequired===true?["Activate","Suspend","Reject"]:["Set plan","Suspend","Reject"]) : s.status==="Inactive"&&s.plan?["Resume","Activate","Reject"]:s.status==="AwaitingVerification"?["Reject"]:["Activate","Reject"]).map((action) => (
                  <button
                    key={action}
                    className={
                      action === "Activate"
                        ? "cta"
                        : action === "Reject"
                          ? "remove"
                          : "secondary"
                    }
                    disabled={a.busy||!!storePresenceError||!canExecutive("stores.lifecycle")||(["Activate","Set plan"].includes(action)&&!approvalPlan(s))}
                    onClick={() => decide(s, action)}
                  >
                    {action}
                  </button>
                ))}
                <button className="remove executiveDelete" disabled={a.busy||!!storePresenceError||!primaryExecutive||s.status==="Active"||!!s.requestedPlan||!!s.requestedPayment} onClick={()=>permanentlyDelete(s)} title="Permanently delete store, orders and products"><Trash2 size={15}/> Delete permanently</button>
              </div>

          </article>:<p>{stores===null?"Loading store details…":"Store unavailable or removed."}</p>;})()}</>}
        </section>}
        </>}
      </main>
    </div>
  );
}
