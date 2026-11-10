-- ============================================================================
-- JKLU CONNECT — Migration 08: Governance, Moderation, Audit & Notifications (Tables 30–34)
-- File: supabase/migrations/20261109000008_governance_and_audit.sql
-- Tables Created:
--   30. public.administrative_audit_logs
--   31. public.reports
--   32. public.moderation_actions
--   33. public.notifications
--   34. public.notification_outbox
-- Invariants:
--   - report_status, moderation_action_type, outbox_status enums
--   - actor_id in administrative_audit_logs is nullable to represent system-initiated actions
--     honestly without falsifying audit records by attributing actions to users
--   - Append-only immutability on administrative_audit_logs and moderation_actions
--   - Guard trigger on notifications ensuring only is_read can be updated
--   - Unique outbox reference notification_id and unique idempotency_key
--   - RLS enabled & forced on all tables; administrative access restricted to AAL2 MFA
-- ============================================================================

-- 1. Create Enums
CREATE TYPE report_status AS ENUM ('PENDING', 'UNDER_INVESTIGATION', 'RESOLVED', 'DISMISSED');

CREATE TYPE moderation_action_type AS ENUM (
    'WARNING_ISSUED', 'CONTENT_REMOVED', 'ACCOUNT_SUSPENDED', 'ACCOUNT_TERMINATED', 'DISMISSED'
);

CREATE TYPE outbox_status AS ENUM ('PENDING', 'CLAIMED', 'SENT', 'FAILED', 'DISCARDED');

-- 2. Table 30: administrative_audit_logs
CREATE TABLE public.administrative_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    action_type VARCHAR(100) NOT NULL,
    target_entity VARCHAR(100) NOT NULL,
    target_id UUID,
    metadata JSONB DEFAULT '{}'::jsonb,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_actor ON public.administrative_audit_logs(actor_id);
CREATE INDEX idx_audit_logs_action ON public.administrative_audit_logs(action_type);
CREATE INDEX idx_audit_logs_target ON public.administrative_audit_logs(target_entity, target_id);
CREATE INDEX idx_audit_logs_created ON public.administrative_audit_logs(created_at DESC);

REVOKE UPDATE, DELETE ON public.administrative_audit_logs FROM PUBLIC, authenticated, anon;

CREATE OR REPLACE FUNCTION app_internal.prevent_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    RAISE EXCEPTION 'CANNOT_MUTATE_AUDIT_LOG: administrative_audit_logs is strictly append-only' 
        USING ERRCODE = '55000';
END;
$$;

CREATE TRIGGER trg_audit_immutable
    BEFORE UPDATE OR DELETE ON public.administrative_audit_logs
    FOR EACH ROW EXECUTE FUNCTION app_internal.prevent_audit_log_mutation();

-- 3. Table 31: reports
CREATE TABLE public.reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    reported_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    reason VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    evidence_url VARCHAR(500),
    status report_status NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reports_reporter ON public.reports(reporter_id);
CREATE INDEX idx_reports_reported ON public.reports(reported_user_id);
CREATE INDEX idx_reports_status ON public.reports(status);

-- 4. Table 32: moderation_actions
CREATE TABLE public.moderation_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES public.reports(id) ON DELETE RESTRICT,
    admin_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    action_type moderation_action_type NOT NULL,
    internal_notes TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_mod_actions_report ON public.moderation_actions(report_id);
CREATE INDEX idx_mod_actions_admin ON public.moderation_actions(admin_id);

REVOKE UPDATE, DELETE ON public.moderation_actions FROM PUBLIC, authenticated, anon;

CREATE OR REPLACE FUNCTION app_internal.prevent_moderation_action_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    RAISE EXCEPTION 'CANNOT_MUTATE_MODERATION_ACTION: moderation_actions is strictly append-only' 
        USING ERRCODE = '55000';
END;
$$;

CREATE TRIGGER trg_moderation_immutable
    BEFORE UPDATE OR DELETE ON public.moderation_actions
    FOR EACH ROW EXECUTE FUNCTION app_internal.prevent_moderation_action_mutation();

-- 5. Table 33: notifications
CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    title VARCHAR(150) NOT NULL,
    body TEXT NOT NULL,
    action_url VARCHAR(255),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_read ON public.notifications(user_id, is_read, created_at DESC);

-- Guard Trigger: Restrict notification mutation to is_read toggle only
CREATE OR REPLACE FUNCTION app_internal.guard_notification_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF (OLD.user_id <> NEW.user_id OR OLD.title <> NEW.title OR OLD.body <> NEW.body OR OLD.action_url IS DISTINCT FROM NEW.action_url OR OLD.created_at <> NEW.created_at) THEN
        RAISE EXCEPTION 'CANNOT_MUTATE_NOTIFICATION_CONTENT: Only is_read status can be updated'
            USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_notifications
    BEFORE UPDATE ON public.notifications
    FOR EACH ROW EXECUTE FUNCTION app_internal.guard_notification_mutation();

-- 6. Table 34: notification_outbox
CREATE TABLE public.notification_outbox (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notification_id UUID NOT NULL UNIQUE REFERENCES public.notifications(id) ON DELETE RESTRICT,
    payload JSONB NOT NULL,
    status outbox_status NOT NULL DEFAULT 'PENDING',
    attempts INT NOT NULL DEFAULT 0,
    last_error TEXT,
    idempotency_key VARCHAR(100) NOT NULL UNIQUE,
    claimed_at TIMESTAMPTZ,
    lease_expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    scheduled_for TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    sent_at TIMESTAMPTZ
);

CREATE INDEX idx_outbox_queue ON public.notification_outbox(status, scheduled_for) 
    WHERE status IN ('PENDING', 'CLAIMED');

-- ============================================================================
-- Row Level Security (RLS) Configuration
-- ============================================================================

ALTER TABLE public.administrative_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.administrative_audit_logs FORCE ROW LEVEL SECURITY;

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports FORCE ROW LEVEL SECURITY;

ALTER TABLE public.moderation_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_actions FORCE ROW LEVEL SECURITY;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications FORCE ROW LEVEL SECURITY;

ALTER TABLE public.notification_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_outbox FORCE ROW LEVEL SECURITY;

-- administrative_audit_logs Policies
CREATE POLICY "Allow admin read audit logs"
    ON public.administrative_audit_logs FOR SELECT
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));

-- reports Policies
CREATE POLICY "Allow active reporter or admin read reports"
    ON public.reports FOR SELECT
    TO authenticated
    USING (
        (reporter_id = auth.uid() AND app_internal.is_caller_active())
        OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    );

CREATE POLICY "Allow active user create report"
    ON public.reports FOR INSERT
    TO authenticated
    WITH CHECK (
        reporter_id = auth.uid()
        AND app_internal.is_caller_active()
    );

CREATE POLICY "Allow admin update reports"
    ON public.reports FOR UPDATE
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    WITH CHECK (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));

-- moderation_actions Policies
CREATE POLICY "Allow admin read moderation_actions"
    ON public.moderation_actions FOR SELECT
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));

CREATE POLICY "Allow admin insert moderation_actions"
    ON public.moderation_actions FOR INSERT
    TO authenticated
    WITH CHECK (
        admin_id = auth.uid()
        AND app_internal.is_admin(auth.uid()) 
        AND (auth.jwt()->>'aal' = 'aal2')
    );

-- notifications Policies
CREATE POLICY "Allow active recipient read own notifications"
    ON public.notifications FOR SELECT
    TO authenticated
    USING (
        user_id = auth.uid() 
        AND app_internal.is_caller_active()
    );

CREATE POLICY "Allow active recipient update is_read status"
    ON public.notifications FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid() AND app_internal.is_caller_active())
    WITH CHECK (user_id = auth.uid() AND app_internal.is_caller_active());

CREATE POLICY "Allow active recipient delete own notification"
    ON public.notifications FOR DELETE
    TO authenticated
    USING (user_id = auth.uid() AND app_internal.is_caller_active());

-- notification_outbox Policies
CREATE POLICY "Allow admin read notification_outbox"
    ON public.notification_outbox FOR SELECT
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));
