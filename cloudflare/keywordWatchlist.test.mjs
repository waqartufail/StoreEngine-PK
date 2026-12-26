import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {searchConsole} from "./searchConsole.mjs";

test("Keyword watchlists reject stale inserts and updates per store, including legacy rows", async t => {
  const sql = new DatabaseSync(":memory:");
  t.after(() => sql.close());
  const db = {
    prepare(query) {
      const statement = sql.prepare(query);
      return {
        bind(...args) {
          return {first: () => statement.get(...args), run: () => ({meta: statement.run(...args)})};
        },
        run: () => ({meta: statement.run()})
      };
    }
  };
  const property = "https://tea.example/";
  const env = {DB:db, GSC_CLIENT_ID:"example", GSC_CLIENT_SECRET:"fixture",
    GSC_ENCRYPTION_SECRET:crypto.randomUUID(), PAGES_ORIGIN:property};
  const original = globalThis.fetch;
  t.after(() => {globalThis.fetch = original;});
  globalThis.fetch = async url => {
    if (url === "https://oauth2.googleapis.com/token") return Response.json({
      access_token:"test", refresh_token:"fixture", expires_in:3600,
      scope:"https://www.googleapis.com/auth/webmasters.readonly"
    });
    assert.equal(url, "https://www.googleapis.com/webmasters/v3/sites");
    return Response.json({siteEntry:[{siteUrl:property, permissionLevel:"siteOwner"}]});
  };
  const call = (id, body = {}) => searchConsole(env,{id},"POST",{action:"keywordSettings",...body});
  const save = (id, name, revision) => call(id,{save:true,keywords:[name],property,revision});
  for (const id of [1,2]) await call(id,{action:"connect",code:"synthetic"});
  const concurrent = async revision => {
    const attempts = await Promise.allSettled([save(1,"tea",revision),save(1,"milk",revision)]);
    const ok = attempts.filter(a => a.status === "fulfilled");
    assert.equal(ok.length,1);
    assert.equal(attempts.find(a => a.status === "rejected").reason.status,409);
    assert.deepEqual(await call(1),ok[0].value);
    return ok[0].value.revision;
  };
  const first = await concurrent("");
  await save(2,"separate","");
  const second = await concurrent(first);
  await assert.rejects(save(1,"old",first),{status:409});
  await assert.rejects(save(1,"old",undefined),{status:409});
  await assert.rejects(save(2,"other",second),{status:409});
  assert.deepEqual((await call(2)).keywords,["separate"]);
  const old = JSON.stringify({property,keywords:["legacy"]});
  sql.prepare("UPDATE gsc_keywords SET settings=? WHERE store_id=?").run(old,"1");
  const legacy = await call(1);
  assert.deepEqual(legacy.keywords,["legacy"]);
  await save(1,"next",legacy.revision);
  await assert.rejects(save(1,"stale",legacy.revision),{status:409});
  assert.deepEqual((await call(1)).keywords,["next"]);
});
