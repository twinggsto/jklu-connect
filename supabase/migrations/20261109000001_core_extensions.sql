-- ============================================================================
-- JKLU CONNECT — Migration 01: Core Extensions & Private Internal Schema
-- File: supabase/migrations/20261109000001_core_extensions.sql
-- Invariants:
--   1. Extensions uuid-ossp, pgcrypto, and btree_gist enabled.
--   2. Schema app_internal created and isolated from PostgREST exposure.
--   3. Public and anonymous access to app_internal revoked.
--   4. Minimal usage and execution permissions granted to authenticated (service_role ungranted).
--   5. Core internal helper functions declared canonically for early RLS resolution.
-- ============================================================================

-- 1. Enable Core PostgreSQL Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- 2. Create Isolated Internal Schema
CREATE SCHEMA IF NOT EXISTS app_internal;

-- 3. Restrict Schema Access & Set Global Default Function Privileges
REVOKE ALL ON SCHEMA app_internal FROM PUBLIC, anon, service_role;
GRANT USAGE ON SCHEMA app_internal TO authenticated;

-- Revoke global default EXECUTE privilege on functions created by postgres from PUBLIC
-- (PostgreSQL global default grants EXECUTE to PUBLIC; schema-specific revokes cannot remove privileges inherited from global defaults)
ALTER DEFAULT PRIVILEGES FOR ROLE postgres REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- Revoke Supabase public-schema default function grants from API roles
-- Ensures future functions created by postgres in public do not automatically receive API-role execution privileges
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated, service_role;

-- Revoke app_internal default function grants from API roles
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA app_internal REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated, service_role;

-- 4. Canonical Definitions of Core Internal Helper Functions
-- Allows subsequent migrations (Tables 1-34) to attach RLS policies referencing
-- app_internal helper functions without forward-reference syntax errors.
SET check_function_bodies = off;

-- Helper: Verify Administrator Status
CREATE OR REPLACE FUNCTION app_internal.is_admin(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF p_user_id IS NULL THEN
        RETURN FALSE;
    END IF;
    RETURN EXISTS (
        SELECT 1 FROM public.users 
        WHERE id = p_user_id AND role = 'ADMIN' AND account_status = 'ACTIVE' AND is_active = TRUE
    );
END;
$$;

-- Helper: Verify Bidirectional Unblocked State
CREATE OR REPLACE FUNCTION app_internal.is_unblocked_with(p_user_a UUID, p_user_b UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF p_user_a IS NULL OR p_user_b IS NULL THEN
        RETURN TRUE;
    END IF;
    RETURN NOT EXISTS (
        SELECT 1 FROM public.user_blocks
        WHERE (blocker_id = p_user_a AND blocked_id = p_user_b)
           OR (blocker_id = p_user_b AND blocked_id = p_user_a)
    );
END;
$$;

-- Helper: Verify Active Status of Current Caller
CREATE OR REPLACE FUNCTION app_internal.is_caller_active()
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN FALSE;
    END IF;
    RETURN EXISTS (
        SELECT 1 FROM public.users
        WHERE id = auth.uid() AND account_status = 'ACTIVE' AND is_active = TRUE
    );
END;
$$;

SET check_function_bodies = on;

-- 5. Lock Down Function Privileges
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app_internal FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION app_internal.is_admin(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION app_internal.is_unblocked_with(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION app_internal.is_caller_active() TO authenticated;
