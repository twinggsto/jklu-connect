-- ============================================================================
-- JKLU CONNECT — Migration 04: Completion Ingestion & Lifecycle Cluster (Tables 9–12)
-- File: supabase/migrations/20261109000004_completion_and_lifecycle.sql
-- Tables Created:
--   9.  public.completion_import_batches
--   10. public.completion_staged_records
--   11. public.completion_records
--   12. public.lifecycle_transition_events
-- Invariants:
--   - staging_row_status and lifecycle_event_type enums
--   - Deduplication unique index uq_lifecycle_transition_dedup on (user_id, from_status, to_status, trigger_reason)
--   - Append-only immutability on lifecycle_transition_events (REVOKE UPDATE/DELETE + Guard Trigger)
--   - Authoritative Student-to-Alumni conversion trigger on completion_records insertion
--     recording GRADUATION_CONVERTED in lifecycle history
--   - Immediate suspension enforcement on completion and lifecycle SELECT policies
--   - RLS enabled & forced on all tables; admin operations require AAL2 MFA
-- ============================================================================

-- 1. Create Cluster Enums
CREATE TYPE staging_row_status AS ENUM ('PENDING', 'VALID', 'INVALID', 'COMMITTED');

CREATE TYPE lifecycle_event_type AS ENUM (
    'EMAIL_CONFIRMED', 
    'ENROLMENT_LINKED', 
    'ALUMNI_VERIFIED', 
    'GRADUATION_CONVERTED', 
    'ACCOUNT_SUSPENDED', 
    'ACCOUNT_DEACTIVATED',
    'PRIMARY_EMAIL_MIGRATED'
);

-- 2. Table 9: completion_import_batches
CREATE TABLE public.completion_import_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uploaded_by_admin_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    filename VARCHAR(255) NOT NULL,
    file_sha256 CHAR(64) NOT NULL,
    total_records INT NOT NULL CHECK (total_records >= 0),
    valid_records INT NOT NULL DEFAULT 0,
    error_records INT NOT NULL DEFAULT 0,
    dry_run_completed_at TIMESTAMPTZ,
    committed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Table 10: completion_staged_records
CREATE TABLE public.completion_staged_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID NOT NULL REFERENCES public.completion_import_batches(id) ON DELETE RESTRICT,
    row_number INT NOT NULL,
    roll_number VARCHAR(50),
    programme_code VARCHAR(30),
    graduation_year INT,
    raw_row_data JSONB NOT NULL,
    validation_status staging_row_status NOT NULL DEFAULT 'PENDING',
    validation_error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_staged_batch_status ON public.completion_staged_records(batch_id, validation_status);

-- 4. Table 11: completion_records
CREATE TABLE public.completion_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID NOT NULL REFERENCES public.completion_import_batches(id) ON DELETE RESTRICT,
    enrolment_id UUID NOT NULL UNIQUE REFERENCES public.student_enrolments(id) ON DELETE RESTRICT,
    completion_date DATE NOT NULL,
    degree_awarded VARCHAR(150) NOT NULL,
    cgpa NUMERIC(4,2) CHECK (cgpa BETWEEN 0.00 AND 10.00),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Table 12: lifecycle_transition_events
CREATE TABLE public.lifecycle_transition_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    event_type lifecycle_event_type,
    previous_role user_role,
    new_role user_role,
    previous_status account_status,
    new_status account_status,
    from_status TEXT,
    to_status TEXT,
    trigger_reason TEXT,
    actor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Deduplication index preventing duplicate lifecycle events under repeated webhook/trigger invocations
CREATE UNIQUE INDEX IF NOT EXISTS uq_lifecycle_transition_dedup 
    ON public.lifecycle_transition_events (user_id, from_status, to_status, trigger_reason);

CREATE INDEX idx_lifecycle_user ON public.lifecycle_transition_events(user_id, created_at DESC);

-- Append-only immutability defenses
REVOKE UPDATE, DELETE ON public.lifecycle_transition_events FROM PUBLIC, authenticated, anon;

CREATE OR REPLACE FUNCTION app_internal.prevent_lifecycle_event_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    RAISE EXCEPTION 'CANNOT_MUTATE_LIFECYCLE_EVENT: lifecycle_transition_events is strictly append-only' 
        USING ERRCODE = '55000';
END;
$$;

CREATE TRIGGER trg_lifecycle_immutable
    BEFORE UPDATE OR DELETE ON public.lifecycle_transition_events
    FOR EACH ROW EXECUTE FUNCTION app_internal.prevent_lifecycle_event_mutation();

-- ============================================================================
-- Student-to-Alumni Lifecycle Transition Trigger
-- ============================================================================

CREATE OR REPLACE FUNCTION app_internal.handle_completion_record_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_enrolment RECORD;
    v_user RECORD;
    v_batch_admin_id UUID;
BEGIN
    -- 1. Fetch enrolment details
    SELECT * INTO v_enrolment 
    FROM public.student_enrolments 
    WHERE id = NEW.enrolment_id;

    IF NOT FOUND THEN
        RETURN NEW;
    END IF;

    -- 2. Mark enrolment status as COMPLETED
    UPDATE public.student_enrolments 
    SET enrolment_status = 'COMPLETED',
        end_date = COALESCE(end_date, NEW.completion_date),
        updated_at = NOW()
    WHERE id = NEW.enrolment_id;

    -- 3. If enrolment is linked to an existing user, execute authoritative graduation conversion
    IF v_enrolment.user_id IS NOT NULL THEN
        SELECT role, account_status INTO v_user 
        FROM public.users 
        WHERE id = v_enrolment.user_id;

        SELECT uploaded_by_admin_id INTO v_batch_admin_id
        FROM public.completion_import_batches
        WHERE id = NEW.batch_id;

        IF v_user.role = 'STUDENT' THEN
            -- Transition user role from STUDENT to ALUMNI
            UPDATE public.users 
            SET role = 'ALUMNI',
                updated_at = NOW()
            WHERE id = v_enrolment.user_id;

            -- Record authoritative GRADUATION_CONVERTED in lifecycle audit
            INSERT INTO public.lifecycle_transition_events (
                user_id,
                event_type,
                previous_role,
                new_role,
                previous_status,
                new_status,
                from_status,
                to_status,
                trigger_reason,
                actor_id,
                metadata
            ) VALUES (
                v_enrolment.user_id,
                'GRADUATION_CONVERTED',
                'STUDENT',
                'ALUMNI',
                v_user.account_status,
                v_user.account_status,
                'STUDENT',
                'ALUMNI',
                'AUTHORITATIVE_COMPLETION_RECORD_INGESTED',
                v_batch_admin_id,
                jsonb_build_object(
                    'completion_record_id', NEW.id,
                    'enrolment_id', NEW.enrolment_id,
                    'degree_awarded', NEW.degree_awarded,
                    'completion_date', NEW.completion_date
                )
            ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_on_completion_record_created
    AFTER INSERT ON public.completion_records
    FOR EACH ROW EXECUTE FUNCTION app_internal.handle_completion_record_created();

-- ============================================================================
-- Row Level Security (RLS) Configuration
-- ============================================================================

ALTER TABLE public.completion_import_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.completion_import_batches FORCE ROW LEVEL SECURITY;

ALTER TABLE public.completion_staged_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.completion_staged_records FORCE ROW LEVEL SECURITY;

ALTER TABLE public.completion_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.completion_records FORCE ROW LEVEL SECURITY;

ALTER TABLE public.lifecycle_transition_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lifecycle_transition_events FORCE ROW LEVEL SECURITY;

-- completion_import_batches Policies
CREATE POLICY "Allow admin read completion_import_batches"
    ON public.completion_import_batches FOR SELECT
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));

CREATE POLICY "Allow admin manage completion_import_batches"
    ON public.completion_import_batches FOR ALL
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    WITH CHECK (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));

-- completion_staged_records Policies
CREATE POLICY "Allow admin read completion_staged_records"
    ON public.completion_staged_records FOR SELECT
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));

CREATE POLICY "Allow admin manage completion_staged_records"
    ON public.completion_staged_records FOR ALL
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    WITH CHECK (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));

-- completion_records Policies
CREATE POLICY "Allow active users read own completion record or admin"
    ON public.completion_records FOR SELECT
    TO authenticated
    USING (
        (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        OR (
            app_internal.is_caller_active()
            AND EXISTS (
                SELECT 1 FROM public.student_enrolments e 
                WHERE e.id = enrolment_id AND e.user_id = auth.uid()
            )
        )
    );

CREATE POLICY "Allow admin manage completion_records"
    ON public.completion_records FOR ALL
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    WITH CHECK (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));

-- lifecycle_transition_events Policies
CREATE POLICY "Allow active users read own lifecycle events or admin"
    ON public.lifecycle_transition_events FOR SELECT
    TO authenticated
    USING (
        (user_id = auth.uid() AND app_internal.is_caller_active())
        OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    );
