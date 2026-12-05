-- Cloudflare D1 storage for the existing StoreEngine checkout API.
-- Run once against the intended D1 database. No DROP statements are used.
CREATE TABLE IF NOT EXISTS workspace_meta (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  revision INTEGER NOT NULL,
  chunk_count INTEGER NOT NULL,
  write_token TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS workspace_chunks (
  chunk_no INTEGER PRIMARY KEY,
  content TEXT NOT NULL
);

-- A guarded write aborts the whole D1 batch if another Worker changed the
-- workspace since it was read. This protects stock on concurrent checkouts.
CREATE TABLE IF NOT EXISTS workspace_guard (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  write_token TEXT NOT NULL
);

CREATE TRIGGER IF NOT EXISTS workspace_guard_insert
BEFORE INSERT ON workspace_guard
WHEN NEW.write_token <> (SELECT write_token FROM workspace_meta WHERE id = 1)
BEGIN
  SELECT RAISE(ABORT, 'workspace_conflict');
END;

CREATE TRIGGER IF NOT EXISTS workspace_guard_update
BEFORE UPDATE ON workspace_guard
WHEN NEW.write_token <> (SELECT write_token FROM workspace_meta WHERE id = 1)
BEGIN
  SELECT RAISE(ABORT, 'workspace_conflict');
END;

CREATE TABLE IF NOT EXISTS auth_sessions (
  token_hash TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('executive', 'admin')),
  store_id INTEGER,
  session_version INTEGER,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS auth_sessions_expiry
ON auth_sessions(expires_at);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_end INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_presence (
 token_hash TEXT PRIMARY KEY,
 store_id INTEGER NOT NULL,
 session_version INTEGER NOT NULL,
 last_seen INTEGER NOT NULL,
 last_logout INTEGER
);

CREATE INDEX IF NOT EXISTS admin_presence_store_version ON admin_presence(store_id,session_version);
CREATE INDEX IF NOT EXISTS auth_sessions_store_role ON auth_sessions(store_id,role);
