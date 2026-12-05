-- Apply separately to the intended environment; never reset existing tables.
CREATE INDEX IF NOT EXISTS admin_presence_store_version ON admin_presence(store_id,session_version);
CREATE INDEX IF NOT EXISTS auth_sessions_store_role ON auth_sessions(store_id,role);
