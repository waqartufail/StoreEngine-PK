-- Run in the SQL Editor of the Supabase project you own.
-- The first run returns the application role's password. Save it in your deployment secrets.
-- Subsequent runs return NULL and keep the current password and store data.
CREATE OR REPLACE FUNCTION pg_temp.setup_naturwala() RETURNS text LANGUAGE plpgsql AS $setup$
DECLARE pw text;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'naturwala_app') THEN
        pw := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
        EXECUTE format('CREATE ROLE naturwala_app LOGIN PASSWORD %L', pw);
    END IF;
    GRANT naturwala_app TO postgres;
    CREATE SCHEMA IF NOT EXISTS naturwala AUTHORIZATION naturwala_app;
    REVOKE ALL ON SCHEMA naturwala FROM PUBLIC;
    ALTER ROLE naturwala_app IN DATABASE postgres SET search_path TO naturwala;
    RETURN pw;
END $setup$;
SELECT pg_temp.setup_naturwala() AS app_password;
