import test from "node:test";
import assert from "node:assert/strict";
import {seed,executiveRoute} from "./engine.mjs";

const conflict = e => e.status === 409;
test("Store confirmation cannot reapply a stale assignment or revoke sessions twice", () => {
  const state=seed();
  state.stores=[{id:1,status:"Active",plan:"Launch",sessionVersion:1,tierOnboarding:true}];
  const shop=state.stores[0], expectedStore={id:1,status:"Active",plan:"Launch"};
  const apply=()=>executiveRoute(state,["owner","stores","1"],"PUT",{action:"Set plan",plan:"Scale",expectedStore});
  apply();
  assert.equal(shop.plan,"Scale");
  const after=structuredClone(shop);
  assert.throws(apply,conflict);
  assert.deepEqual(shop,after);
});
test("Tier edit rejects concurrent price and description changes and accepts a fresh edit", () => {
  const state=seed();
  const read=()=>executiveRoute(state,["owner","fees"],"GET",{}).find(p=>p.name==="Scale");
  const edit=(expectedTier,fee,description)=>executiveRoute(state,["owner","plans"],"PUT",{
    action:"Edit",name:"Scale",days:30,fee,freeDays:3,description,expectedTier
  });
  const original=read();
  edit(original,1100,"First");
  const first=read();
  assert.throws(()=>edit(original,900,"Stale"),conflict);
  assert.deepEqual(read(),first);
  edit(first,1100,"Second");
  assert.throws(()=>edit(first,1200,"Old"),conflict);
  assert.equal(read().description,"Second");
});
