import {availablePlanNames} from "../../checkout-service/planCatalog.mjs";
export const builtInPlans = ["Trial", "Monthly", "Yearly", "Lifetime"];
export function planExpiry(name, custom, now = new Date()) {
  const term = custom?.find(p => p.name === name);
  if (!term && !builtInPlans.includes(name)) throw Object.assign(Error("Choose a configured plan."),{status:400});
  if (name === "Lifetime" && !term?.days) return null;
  const d = new Date(now);
  if (term || name === "Trial") d.setUTCDate(d.getUTCDate() + (term?.days ?? 14));
  else {
    const day = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + (name === "Yearly" ? 12 : 1));
    const end = new Date(d);
    end.setUTCMonth(end.getUTCMonth()+1,0);
    d.setUTCDate(Math.min(day,end.getUTCDate()));
  }
  return d.toISOString();
}

export function planPrices(state) {
  const fees = state.planFees || [];
  return availablePlanNames(state).map(name=>({
    name, fee: name === "Trial" ? 0 : fees.find(item=>item.name === name)?.fee ?? null,
    days: state.customPlans?.find(p=>p.name===name)?.days??(name==="Trial"?14:null),description:state.planDescriptions?.find(p=>p.name===name)?.description||"",
  }));
}
