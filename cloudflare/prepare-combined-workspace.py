#!/usr/bin/env python3
"""Offline recovery: generate DEV/QA SQL only. Never connects to a cloud database."""
import argparse
import copy
import json
import os
import sqlite3
import uuid
from pathlib import Path

def load(folder, env):
    with sqlite3.connect(":memory:") as db:
        db.executescript((folder / f"{env}-db.sql").read_text())
        rows = db.execute("SELECT chunk_no, content FROM workspace_chunks ORDER BY chunk_no").fetchall()
        count = db.execute("SELECT chunk_count FROM workspace_meta WHERE id=1").fetchone()[0]
        assert len(rows) == count and [r[0] for r in rows] == list(range(count)), "Incomplete backup"
        return json.loads("".join(r[1] for r in rows))

def quote(s):
    return "'" + s.replace("'", "''") + "'"

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("backup_dir", type=Path)
    args = parser.parse_args()
    folder = args.backup_dir.expanduser().resolve()
    os.umask(0o077)
    sources = {e: load(folder, e) for e in ("prod", "dev", "qa")}
    ids = {"naturewalaco": 3, "chai-shai": 1, "naturewala-co": 4, "tytra125": 2}
    stores = [(e, s) for e, d in sources.items() for s in d["stores"]]
    assert len(stores) == 4 and {s["slug"] for _, s in stores} == set(ids), "Unexpected source stores"
    assert len({s["email"].strip().lower() for _, s in stores}) == 4, "Duplicate admin email"
    aliases = {}
    for _, s in stores:
        for slug in {s["slug"], *s.get("slugAliases", [])}:
            assert slug not in aliases, "Conflicting slug or alias: " + slug
            aliases[slug] = s["slug"]
    outputs = {}
    for env in ("dev", "qa"):
        data = copy.deepcopy(sources["prod"])
        data["origin"] = f"https://storeengine-{env}-web.pages.dev"
        data["stores"] = []
        # Preserve destination Executive identities/profiles, not production credentials.
        for k in ("executive", "executives", "executiveProfiles", "googleClientId"):
            if k in sources[env]:
                data[k] = copy.deepcopy(sources[env][k])
            elif k != "executive":
                data.pop(k, None)
        for account in [data["executive"], *data.get("executives", [])]:
            if isinstance(account, dict):
                account.pop("identity", None)
        for origin, original in stores:
            s = copy.deepcopy(original)
            s["id"] = ids[s["slug"]]
            s["sessionVersion"] = s.get("sessionVersion", 0) + 1
            s.pop("identity", None)
            s.pop("postExSecret", None)
            s["autoPostEx"] = False
            if origin != env:
                s.pop("domainAddon", None)
            # Disable external payment and messaging actions in recovered test stores.
            cfg = s.get("config", {})
            for p in cfg.get("payments", []):
                if p.get("kind") != "cod":
                    p["enabled"] = False
                    p["url"] = ""
                    p["qr"] = ""
            for p in cfg.get("couriers", []):
                p["apiUrl"] = ""
            if isinstance(cfg.get("whatsApp"), dict):
                cfg["whatsApp"]["enabled"] = False
            for p in s.get("paymentProviders", []):
                p["requestedEnabled"] = False
            if isinstance(s.get("gatewayConfig"), dict):
                s["gatewayConfig"]["requestedEnabled"] = False
                s["gatewayConfig"]["environment"] = "sandbox"
            data["stores"].append(s)
        data["nextStore"] = max(5, *(d.get("nextStore", 1) for d in sources.values()))
        for collection, counter in (("products", "nextProduct"), ("orders", "nextOrder")):
            data[counter] = max([1] + [d.get(counter, 1) for d in sources.values()] +
                [i["id"] + 1 for s in data["stores"] for i in s.get(collection, [])])
        for p in data.get("planPaymentMethods", []):
            if isinstance(p, dict):
                p["enabled"] = False
        raw = json.dumps(data, ensure_ascii=True, separators=(",", ":"))
        chunks = [raw[i:i+180000] for i in range(0, len(raw), 180000)]
        assert 0 < len(chunks) <= 40, f"Workspace requires {len(chunks)} chunks; maximum 40"
        token = str(uuid.uuid4())
        sql = [
            "DELETE FROM auth_sessions;",
            "DELETE FROM admin_presence;",
            "DELETE FROM rate_limits;",
            "DELETE FROM workspace_guard;",
            "DELETE FROM workspace_chunks;",
            f"UPDATE workspace_meta SET revision=revision+1, chunk_count={len(chunks)}, write_token={quote(token)} WHERE id=1;",
        ]
        # D1 SQL text statements are limited to 100 KB; each fragment is
        # at most 40k ASCII characters (80k even if every quote doubles).
        # Append fragments to form the same larger bound-value rows.
        for i, chunk in enumerate(chunks):
            parts = [chunk[j:j+40000] for j in range(0, len(chunk), 40000)]
            sql.append(f"INSERT INTO workspace_chunks (chunk_no, content) VALUES ({i}, {quote(parts[0])});")
            for part in parts[1:]:
                sql.append(f"UPDATE workspace_chunks SET content=content||{quote(part)} WHERE chunk_no={i};")
        assert all(len(statement.encode("utf-8")) < 100000 for statement in sql)
        # Rehearse import against original target backup locally before writing output.
        with sqlite3.connect(":memory:") as db:
            db.executescript((folder / f"{env}-db.sql").read_text())
            db.executescript("\n".join(sql))
            restored = json.loads("".join(r[0] for r in db.execute("SELECT content FROM workspace_chunks ORDER BY chunk_no")))
            assert restored == data
            assert db.execute("SELECT chunk_count FROM workspace_meta WHERE id=1").fetchone()[0] == len(chunks)
            assert db.execute("SELECT count(*) FROM auth_sessions").fetchone()[0] == 0
        counts = (len(data["stores"]), sum(len(s.get("products", [])) for s in data["stores"]), sum(len(s.get("orders", [])) for s in data["stores"]))
        assert counts == (4,6,5), f"Unexpected counts: {counts}"
        outputs[env] = ("\n".join(sql) + "\n", counts)
    for env, (sql, counts) in outputs.items():
        target = folder / f"combined-{env}.sql"
        with target.open("x") as f:
            f.write(sql)
        print(f"{env.upper()}: {counts[0]} stores, {counts[1]} products, {counts[2]} orders; local SQL validation passed.")
        print(target)
    print("FILES READY. No remote database modified.")

if __name__ == "__main__":
    main()
