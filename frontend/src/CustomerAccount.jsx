import CustomerAddresses from "./CustomerAddresses";
import React,{useEffect,useRef,useState} from "react";
import {firebasePassword,sendVerificationEmail,sendPasswordReset,firebaseSettings,requiresEmailVerification} from "../local/checkoutClient";
import {api,Field,Message,money,useAction} from "./ui";
export function customerAccountsEnabled(){return !window.NW_LOCAL?.preview&&!window.NW_LOCAL?.simulated&&Boolean(firebaseSettings().apiKey);}
function OrderSummary({order}){
 return <article className="panel form"><strong>Order #{order.id}</strong><small>{new Date(order.createdAt).toLocaleString()}</small><p>Status: <b>{order.status}</b> · {money(order.total)}</p>{order.items?.map((i,n)=><small key={n}>{i.productName} × {i.quantity} · {money(i.unitPrice*i.quantity)}</small>)}<small>Courier: {order.courier||"Not assigned"} · {order.booking||"Not booked"}</small><small>Tracking number: {order.tracking||"Not available yet"}</small>{order.trackingCode&&<small>Private tracking code: {order.trackingCode}</small>}</article>;
}
export default function CustomerAccount({slug,mode,close,account,setAccount,receipt}){
 const dialog=useRef(null),a=useAction(),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[signup,setSignup]=useState(false),[orders,setOrders]=useState(null),[id,setId]=useState(String(receipt?.id||"")),[code,setCode]=useState(receipt?.trackingCode||""),[tracked,setTracked]=useState(null);
 const path="/stores/"+slug;
 useEffect(()=>{dialog.current.showModal();},[]);
 const history=()=>a.run(async()=>setOrders(await api(path+"/customer/history","POST",{firebaseIdToken:account.token})));
 useEffect(()=>{if(account&&(mode==="account"||mode==="orders"))history();},[account,mode]);
 const login=e=>{e.preventDefault();a.run(async()=>{
  const token=await firebasePassword(signup?"signUp":"signInWithPassword",email,password);
  setPassword("");
  if(signup&&requiresEmailVerification()){await sendVerificationEmail(token);setSignup(false);a.setMessage("Check your email to verify your account, then sign in.");return;}
  try{const profile=await api(path+"/customer/account","POST",{firebaseIdToken:token});setAccount({...profile,token});}
  catch(e){if(e.status===403)await sendVerificationEmail(token);throw e;}
 });};
 return <dialog ref={dialog} className="customerAccountDialog" onClose={close} onClick={e=>{if(e.target===dialog.current)dialog.current.close();}} aria-label={mode==="tracking"&&account?"Track order":account?"Customer account":"Sign in"}><div className="actions"><h2>{!account?"Sign in":mode==="tracking"?"Track your order":mode==="orders"?"My orders":"My account"}</h2><button className="secondary" type="button" onClick={()=>dialog.current.close()}>Close</button></div><Message text={a.message}/>
 {mode==="tracking"&&account?<><form className="form" onSubmit={e=>{e.preventDefault();setTracked(null);a.run(async()=>setTracked(await api(path+"/tracking","POST",{orderId:Number(id),code:code.trim()})));}}><Field label="Order number" type="number" min="1" required value={id} onChange={e=>setId(e.target.value)}/><Field label="Private tracking code" required value={code} onChange={e=>setCode(e.target.value)}/><button className="cta" disabled={a.busy}>Track order</button></form>{tracked&&<OrderSummary order={tracked}/>}<small>Use the private code from your order confirmation. Keep it confidential.</small></>:account?<><p>{account.email}</p><div className="actions"><button className="secondary" onClick={history} disabled={a.busy}>Refresh orders</button><button className="secondary" onClick={()=>{setAccount(null);setOrders(null);}}>Sign out</button></div>{mode!=="orders"&&<CustomerAddresses slug={slug} account={account}/>}<h3>My orders</h3>{orders?.map(o=><OrderSummary order={o} key={o.id}/>)}{orders?.length===0&&<p>No orders placed while signed in.</p>}</>:<form className="form" onSubmit={login}><Field label="Email" type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/><Field label="Password" type="password" required minLength={signup?12:1} maxLength={128} autoComplete={signup?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)}/><button className="cta" disabled={a.busy}>{signup?"Create account":"Sign in"}</button><button className="secondary" type="button" onClick={()=>setSignup(!signup)}>{signup?"Already registered? Sign in":"Create customer account"}</button><button className="secondary" type="button" onClick={()=>a.run(async()=>{const r=await sendPasswordReset(email);a.setMessage(r.message);})}>Reset password</button></form>}</dialog>;
}
