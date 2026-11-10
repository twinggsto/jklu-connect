-- ============================================================================
-- JKLU CONNECT — Migration 06: Mentorship Engine Cluster (Tables 20–25)
-- File: supabase/migrations/20261109000006_mentorship_engine.sql
-- Tables Created:
--   20. public.mentor_profiles
--   21. public.mentor_availabilities
--   22. public.mentorship_requests
--   23. public.mentorship_sessions
--   24. public.session_status_history
--   25. public.session_feedback
-- Invariants:
--   - mentorship_request_status and session_status enums
--   - Single active request per student-mentor pair (uq_pending_mentorship_req)
--   - Exact one-sided 15-minute post-session mentor buffer:
--       precomputed buffered_slot TSTZRANGE WITH && (synced via trigger trg_sync_session_slots)
--   - Exact student non-overlap without mentor buffer:
--       precomputed scheduled_slot TSTZRANGE WITH && (synced via trigger trg_sync_session_slots)
--   - Mentorship request initial-state enforcement: requests must strictly begin in PENDING
--   - Guard trigger on mentorship_requests enforcing state machine & identity immutability
--   - Guard trigger on mentorship_sessions restricting mutations:
--       * Core session identity, mentor, student, request, and times are immutable
--       * Session duration strictly 45 minutes
--       * Participants cannot directly set NO_SHOW or IN_PROGRESS prematurely
--       * Completion timing: cannot mark COMPLETED before scheduled_end_at
--       * Cancellation requires appropriate participant role and mandatory reason if < 24h
--       * Automatic append-only history logging in session_status_history
--   - Column privileges on mentorship_sessions explicitly revoke broad table-level UPDATE
--     from authenticated, allowing direct update only for meeting_link
--   - Protection of mentor-generated metrics: average_rating and total_reviews are revoked from
--     authenticated UPDATE; ratings automatically recalculated via trigger on feedback insertion
--   - Feedback privacy & integrity: is_public defaults strictly to FALSE; requires explicit
--     affirmative feedback text; validates matching student and mentor on completed session
--   - RLS enabled & forced on all tables; immediate access revocation via app_internal.is_caller_active()
-- ============================================================================

-- 1. Create Enums
CREATE TYPE mentorship_request_status AS ENUM (
    'PENDING', 'ALTERNATIVE_PROPOSED', 'ACCEPTED', 'SCHEDULED', 
    'DECLINED', 'CANCELLED', 'EXPIRED', 'COMPLETED', 'FEEDBACK_SUBMITTED'
);

CREATE TYPE session_status AS ENUM (
    'SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 
    'CANCELLED_BY_STUDENT', 'CANCELLED_BY_MENTOR', 'NO_SHOW'
);

-- 2. Table 20: mentor_profiles
CREATE TABLE public.mentor_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE RESTRICT,
    is_accepting_mentees BOOLEAN NOT NULL DEFAULT TRUE,
    max_active_mentees INT NOT NULL DEFAULT 3 CHECK (max_active_mentees BETWEEN 1 AND 10),
    mentorship_topics TEXT[] NOT NULL DEFAULT '{}',
    custom_intro TEXT,
    average_rating NUMERIC(3,2) NOT NULL DEFAULT 5.00 CHECK (average_rating BETWEEN 1.00 AND 5.00),
    total_reviews INT NOT NULL DEFAULT 0 CHECK (total_reviews >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_mentor_profiles_user ON public.mentor_profiles(user_id);
CREATE INDEX idx_mentor_profiles_accepting ON public.mentor_profiles(is_accepting_mentees);

-- Guard Trigger: Protect system-calculated mentor metrics from direct manipulation
CREATE OR REPLACE FUNCTION app_internal.guard_mentor_profile_metrics()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF (OLD.average_rating IS DISTINCT FROM NEW.average_rating OR OLD.total_reviews IS DISTINCT FROM NEW.total_reviews) THEN
        IF current_setting('app.rating_sync_in_progress', true) IS DISTINCT FROM 'true' THEN
            RAISE EXCEPTION 'CANNOT_MUTATE_METRICS: average_rating and total_reviews are system-calculated metrics and cannot be directly modified'
                USING ERRCODE = '42501';
        END IF;
    END IF;
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_mentor_metrics
    BEFORE UPDATE ON public.mentor_profiles
    FOR EACH ROW EXECUTE FUNCTION app_internal.guard_mentor_profile_metrics();

-- Explicit column privilege lockdown on mentor_profiles
REVOKE ALL ON public.mentor_profiles FROM PUBLIC, anon;
REVOKE UPDATE ON public.mentor_profiles FROM authenticated;
GRANT SELECT ON public.mentor_profiles TO authenticated;
GRANT UPDATE (
    is_accepting_mentees,
    max_active_mentees,
    mentorship_topics,
    custom_intro,
    updated_at
) ON public.mentor_profiles TO authenticated;

-- 3. Table 21: mentor_availabilities
CREATE TABLE public.mentor_availabilities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mentor_id UUID NOT NULL REFERENCES public.mentor_profiles(id) ON DELETE RESTRICT,
    day_of_week INT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_time_window CHECK (start_time < end_time)
);

CREATE INDEX idx_mentor_avail_mentor ON public.mentor_availabilities(mentor_id, day_of_week);

-- 4. Table 22: mentorship_requests
CREATE TABLE public.mentorship_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    mentor_id UUID NOT NULL REFERENCES public.mentor_profiles(id) ON DELETE RESTRICT,
    topic VARCHAR(150) NOT NULL,
    goals TEXT NOT NULL,
    proposed_duration_weeks INT NOT NULL CHECK (proposed_duration_weeks BETWEEN 2 AND 12),
    status mentorship_request_status NOT NULL DEFAULT 'PENDING',
    mentor_response_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    responded_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_pending_mentorship_req ON public.mentorship_requests(student_id, mentor_id) 
    WHERE status IN ('PENDING', 'ALTERNATIVE_PROPOSED', 'ACCEPTED');

CREATE INDEX idx_mentorship_req_student ON public.mentorship_requests(student_id);
CREATE INDEX idx_mentorship_req_mentor ON public.mentorship_requests(mentor_id);

-- Guard Trigger: Require new mentorship requests to strictly begin in PENDING status
CREATE OR REPLACE FUNCTION app_internal.guard_mentorship_request_creation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_student RECORD;
    v_mentor RECORD;
BEGIN
    -- 1. Initial status must strictly be PENDING
    IF NEW.status <> 'PENDING' THEN
        RAISE EXCEPTION 'INVALID_INITIAL_STATUS: New mentorship requests must begin in PENDING status'
            USING ERRCODE = 'P0003';
    END IF;

    -- 2. Verify student identity and active status
    SELECT role, account_status, is_active INTO v_student 
    FROM public.users WHERE id = NEW.student_id;

    IF NOT FOUND OR v_student.account_status <> 'ACTIVE' OR NOT COALESCE(v_student.is_active, FALSE) THEN
        RAISE EXCEPTION 'ACCOUNT_INACTIVE: Student account must be active' USING ERRCODE = 'P0001';
    END IF;

    IF v_student.role <> 'STUDENT' THEN
        RAISE EXCEPTION 'INELIGIBLE_STUDENT: Only Students can initiate mentorship requests' 
            USING ERRCODE = '42501';
    END IF;

    -- 3. Verify mentor profile exists and is accepting mentees
    SELECT is_accepting_mentees INTO v_mentor 
    FROM public.mentor_profiles WHERE id = NEW.mentor_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'MENTOR_NOT_FOUND: Referenced mentor profile does not exist' USING ERRCODE = 'P0002';
    END IF;

    IF NOT v_mentor.is_accepting_mentees THEN
        RAISE EXCEPTION 'MENTOR_NOT_ACCEPTING: Mentor is currently not accepting new mentees' USING ERRCODE = 'P0005';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_mentorship_request_insert
    BEFORE INSERT ON public.mentorship_requests
    FOR EACH ROW EXECUTE FUNCTION app_internal.guard_mentorship_request_creation();

-- Guard Trigger: Enforce mentorship request state machine and identity immutability
CREATE OR REPLACE FUNCTION app_internal.guard_mentorship_request_transitions()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    -- Identities must never be modified
    IF OLD.student_id <> NEW.student_id OR OLD.mentor_id <> NEW.mentor_id THEN
        RAISE EXCEPTION 'CANNOT_MUTATE_IDENTITIES: student_id and mentor_id are immutable'
            USING ERRCODE = '42501';
    END IF;

    -- Created timestamp is immutable
    IF OLD.created_at <> NEW.created_at THEN
        RAISE EXCEPTION 'CANNOT_MUTATE_TIMESTAMP: created_at is immutable'
            USING ERRCODE = '42501';
    END IF;

    -- Terminal states cannot be transitioned
    IF OLD.status IN ('DECLINED', 'CANCELLED', 'EXPIRED', 'COMPLETED', 'FEEDBACK_SUBMITTED') AND OLD.status <> NEW.status THEN
        RAISE EXCEPTION 'TERMINAL_STATE_LOCKED: Cannot transition request from terminal status %', OLD.status
            USING ERRCODE = 'P0003';
    END IF;

    -- Student privileges
    IF auth.uid() = OLD.student_id AND NOT app_internal.is_admin(auth.uid()) THEN
        IF OLD.status = 'PENDING' AND NEW.status NOT IN ('PENDING', 'CANCELLED') THEN
            RAISE EXCEPTION 'UNAUTHORIZED: Student can only cancel a pending request'
                USING ERRCODE = '42501';
        END IF;
        IF OLD.status = 'ALTERNATIVE_PROPOSED' AND NEW.status NOT IN ('ALTERNATIVE_PROPOSED', 'ACCEPTED', 'CANCELLED') THEN
            RAISE EXCEPTION 'UNAUTHORIZED: Student can only accept or cancel proposed alternative'
                USING ERRCODE = '42501';
        END IF;
    END IF;

    -- Mentor privileges
    IF EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.id = OLD.mentor_id AND mp.user_id = auth.uid()) AND NOT app_internal.is_admin(auth.uid()) THEN
        IF OLD.status = 'PENDING' AND NEW.status NOT IN ('ACCEPTED', 'DECLINED', 'ALTERNATIVE_PROPOSED') THEN
            RAISE EXCEPTION 'UNAUTHORIZED: Mentor can only accept, decline, or propose alternative'
                USING ERRCODE = '42501';
        END IF;
        NEW.responded_at := NOW();
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_mentorship_requests
    BEFORE UPDATE ON public.mentorship_requests
    FOR EACH ROW EXECUTE FUNCTION app_internal.guard_mentorship_request_transitions();

-- 5. Table 23: mentorship_sessions
CREATE TABLE public.mentorship_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mentorship_request_id UUID REFERENCES public.mentorship_requests(id) ON DELETE RESTRICT,
    mentor_id UUID NOT NULL REFERENCES public.mentor_profiles(id) ON DELETE RESTRICT,
    student_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    scheduled_start_at TIMESTAMPTZ NOT NULL,
    scheduled_end_at TIMESTAMPTZ NOT NULL,
    scheduled_slot TSTZRANGE,
    buffered_slot TSTZRANGE,
    meeting_link VARCHAR(500),
    status session_status NOT NULL DEFAULT 'SCHEDULED',
    cancellation_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_session_times CHECK (scheduled_start_at < scheduled_end_at)
);

-- Ensure range slots are populated for compatibility
CREATE OR REPLACE FUNCTION app_internal.sync_mentorship_session_slots()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    NEW.scheduled_slot := tstzrange(NEW.scheduled_start_at, NEW.scheduled_end_at, '[)');
    NEW.buffered_slot := tstzrange(NEW.scheduled_start_at, NEW.scheduled_end_at + interval '15 minutes', '[)');
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_sync_session_slots
    BEFORE INSERT OR UPDATE OF scheduled_start_at, scheduled_end_at ON public.mentorship_sessions
    FOR EACH ROW EXECUTE FUNCTION app_internal.sync_mentorship_session_slots();

-- Dual GiST Exclusion Constraints
-- Invariant 1: Mentor calendar buffer defense (Exact one-sided 15-minute post-session gap via precomputed buffered_slot)
ALTER TABLE public.mentorship_sessions ADD CONSTRAINT ex_no_overlapping_mentor_sessions 
    EXCLUDE USING gist (
        mentor_id WITH =, 
        buffered_slot WITH &&
    ) 
    WHERE (status IN ('SCHEDULED', 'CONFIRMED', 'IN_PROGRESS'));

-- Invariant 2: Student non-overlap defense (No overlap across any mentors, strictly without mentor buffer via precomputed scheduled_slot)
ALTER TABLE public.mentorship_sessions ADD CONSTRAINT ex_no_overlapping_student_sessions 
    EXCLUDE USING gist (
        student_id WITH =, 
        scheduled_slot WITH &&
    ) 
    WHERE (status IN ('SCHEDULED', 'CONFIRMED', 'IN_PROGRESS'));

CREATE INDEX idx_sessions_mentor ON public.mentorship_sessions(mentor_id, status);
CREATE INDEX idx_sessions_student ON public.mentorship_sessions(student_id, status);

-- Guard Trigger: Restrict mentorship session mutations and enforce state machine
CREATE OR REPLACE FUNCTION app_internal.guard_mentorship_session_transitions()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_is_admin BOOLEAN;
    v_is_mentor BOOLEAN;
    v_is_student BOOLEAN;
BEGIN
    v_is_admin := app_internal.is_admin(v_caller_uid) AND (auth.jwt()->>'aal' = 'aal2');
    v_is_student := (v_caller_uid = OLD.student_id);
    SELECT EXISTS (
        SELECT 1 FROM public.mentor_profiles mp WHERE mp.id = OLD.mentor_id AND mp.user_id = v_caller_uid
    ) INTO v_is_mentor;

    -- 1. Core session fields are immutable
    IF OLD.id <> NEW.id 
       OR OLD.mentorship_request_id IS DISTINCT FROM NEW.mentorship_request_id
       OR OLD.mentor_id <> NEW.mentor_id 
       OR OLD.student_id <> NEW.student_id 
       OR OLD.scheduled_start_at <> NEW.scheduled_start_at 
       OR OLD.scheduled_end_at <> NEW.scheduled_end_at 
       OR OLD.created_at <> NEW.created_at THEN
        RAISE EXCEPTION 'CANNOT_MUTATE_SESSION_CORE: Session identity, mentor, student, request, and scheduled timings are immutable'
            USING ERRCODE = '42501';
    END IF;

    -- 2. Session duration invariant: exactly 45 minutes
    IF (NEW.scheduled_end_at - NEW.scheduled_start_at) <> INTERVAL '45 minutes' THEN
        RAISE EXCEPTION 'INVALID_SESSION_DURATION: Mentorship sessions must be exactly 45 minutes'
            USING ERRCODE = 'P0002';
    END IF;

    -- 3. Terminal state locks (participants cannot transition from terminal; admin override permitted with AAL2)
    IF OLD.status IN ('COMPLETED', 'CANCELLED_BY_STUDENT', 'CANCELLED_BY_MENTOR', 'NO_SHOW') 
       AND OLD.status <> NEW.status 
       AND NOT v_is_admin THEN
        RAISE EXCEPTION 'TERMINAL_SESSION_LOCKED: Cannot transition session from terminal status %', OLD.status
            USING ERRCODE = 'P0003';
    END IF;

    -- 4. State transition rules
    IF OLD.status <> NEW.status THEN
        -- Prohibit direct participant transition to NO_SHOW (AAL2 Admin only)
        IF NEW.status = 'NO_SHOW' AND NOT v_is_admin THEN
            RAISE EXCEPTION 'UNAUTHORIZED_STATUS: Marking session as NO_SHOW requires Administrator role with AAL2 MFA'
                USING ERRCODE = '42501';
        END IF;

        -- Prohibit transition to IN_PROGRESS before scheduled start time
        IF NEW.status = 'IN_PROGRESS' AND NOW() < OLD.scheduled_start_at THEN
            RAISE EXCEPTION 'SESSION_NOT_STARTED: Cannot transition session to IN_PROGRESS before scheduled start time'
                USING ERRCODE = 'P0002';
        END IF;

        -- Prohibit transition to COMPLETED before scheduled end time
        IF NEW.status = 'COMPLETED' AND NOW() < OLD.scheduled_end_at AND NOT v_is_admin THEN
            RAISE EXCEPTION 'SESSION_NOT_ENDED: Sessions cannot be marked COMPLETED before their scheduled end time'
                USING ERRCODE = 'P0002';
        END IF;

        -- Cancellation workflow
        IF NEW.status IN ('CANCELLED_BY_STUDENT', 'CANCELLED_BY_MENTOR') THEN
            IF NEW.status = 'CANCELLED_BY_STUDENT' AND NOT (v_is_student OR v_is_admin) THEN
                RAISE EXCEPTION 'UNAUTHORIZED_CANCELLATION: Only the student or admin can cancel as student'
                    USING ERRCODE = '42501';
            END IF;
            IF NEW.status = 'CANCELLED_BY_MENTOR' AND NOT (v_is_mentor OR v_is_admin) THEN
                RAISE EXCEPTION 'UNAUTHORIZED_CANCELLATION: Only the mentor or admin can cancel as mentor'
                    USING ERRCODE = '42501';
            END IF;

            -- Require reason if cancelling within 24 hours of start
            IF NOW() >= (OLD.scheduled_start_at - INTERVAL '24 hours') THEN
                IF NEW.cancellation_reason IS NULL OR length(trim(NEW.cancellation_reason)) < 5 THEN
                    RAISE EXCEPTION 'CANCELLATION_REASON_REQUIRED: A detailed reason (min 5 characters) is required when cancelling within 24 hours of session start'
                        USING ERRCODE = 'P0002';
                END IF;
            END IF;
        END IF;

        -- Automatic append-only audit in session_status_history
        INSERT INTO public.session_status_history (
            session_id, previous_status, new_status, changed_by_user_id, reason
        ) VALUES (
            NEW.id, OLD.status, NEW.status, COALESCE(v_caller_uid, OLD.student_id), NEW.cancellation_reason
        );
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_mentorship_sessions
    BEFORE UPDATE ON public.mentorship_sessions
    FOR EACH ROW EXECUTE FUNCTION app_internal.guard_mentorship_session_transitions();

-- Explicit column privilege lockdown on mentorship_sessions
-- Explicitly revokes broad table-level UPDATE from authenticated; direct update permitted only for meeting_link
REVOKE ALL ON public.mentorship_sessions FROM PUBLIC, anon;
REVOKE UPDATE ON public.mentorship_sessions FROM authenticated;
GRANT SELECT ON public.mentorship_sessions TO authenticated;
GRANT UPDATE (meeting_link) ON public.mentorship_sessions TO authenticated;

-- 6. Table 24: session_status_history
CREATE TABLE public.session_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.mentorship_sessions(id) ON DELETE RESTRICT,
    previous_status session_status,
    new_status session_status NOT NULL,
    changed_by_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_session_history_session ON public.session_status_history(session_id);

REVOKE UPDATE, DELETE ON public.session_status_history FROM PUBLIC, authenticated, anon;

CREATE OR REPLACE FUNCTION app_internal.prevent_session_history_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    RAISE EXCEPTION 'CANNOT_MUTATE_SESSION_HISTORY: session_status_history is strictly append-only' 
        USING ERRCODE = '55000';
END;
$$;

CREATE TRIGGER trg_session_history_immutable
    BEFORE UPDATE OR DELETE ON public.session_status_history
    FOR EACH ROW EXECUTE FUNCTION app_internal.prevent_session_history_mutation();

-- 7. Table 25: session_feedback
CREATE TABLE public.session_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL UNIQUE REFERENCES public.mentorship_sessions(id) ON DELETE RESTRICT,
    student_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    mentor_id UUID NOT NULL REFERENCES public.mentor_profiles(id) ON DELETE RESTRICT,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    feedback_text TEXT,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_session_feedback_mentor ON public.session_feedback(mentor_id);
CREATE INDEX idx_session_feedback_student ON public.session_feedback(student_id);

REVOKE UPDATE ON public.session_feedback FROM PUBLIC, authenticated, anon;

-- Guard Trigger: Validate feedback integrity and participant matching
CREATE OR REPLACE FUNCTION app_internal.guard_session_feedback_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_session RECORD;
BEGIN
    SELECT * INTO v_session FROM public.mentorship_sessions WHERE id = NEW.session_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'SESSION_NOT_FOUND: Referenced mentorship session does not exist' 
            USING ERRCODE = 'P0002';
    END IF;

    IF v_session.status <> 'COMPLETED' THEN
        RAISE EXCEPTION 'SESSION_NOT_COMPLETED: Feedback can only be submitted for COMPLETED sessions' 
            USING ERRCODE = 'P0003';
    END IF;

    IF NEW.student_id <> v_session.student_id OR NEW.mentor_id <> v_session.mentor_id THEN
        RAISE EXCEPTION 'PARTICIPANT_MISMATCH: Feedback student_id and mentor_id must match the completed session participants'
            USING ERRCODE = '42501';
    END IF;

    IF auth.uid() <> v_session.student_id AND NOT app_internal.is_admin(auth.uid()) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Only the student who completed the session can submit feedback' 
            USING ERRCODE = '42501';
    END IF;

    IF NEW.is_public = TRUE AND (NEW.feedback_text IS NULL OR length(trim(NEW.feedback_text)) < 5) THEN
        RAISE EXCEPTION 'PUBLIC_FEEDBACK_TEXT_REQUIRED: Feedback marked for public directory display (is_public = TRUE) must include descriptive feedback text of at least 5 characters' 
            USING ERRCODE = 'P0002';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_session_feedback
    BEFORE INSERT ON public.session_feedback
    FOR EACH ROW EXECUTE FUNCTION app_internal.guard_session_feedback_integrity();

-- Trigger: Automatically recalculate and sync mentor profile ratings on feedback insertion or deletion
CREATE OR REPLACE FUNCTION app_internal.sync_mentor_profile_ratings()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_mentor_id UUID;
    v_avg NUMERIC(3,2);
    v_count INT;
BEGIN
    IF TG_OP = 'DELETE' THEN
        v_mentor_id := OLD.mentor_id;
    ELSE
        v_mentor_id := NEW.mentor_id;
    END IF;

    SELECT ROUND(AVG(rating)::numeric, 2), COUNT(*) 
    INTO v_avg, v_count
    FROM public.session_feedback
    WHERE mentor_id = v_mentor_id;

    PERFORM set_config('app.rating_sync_in_progress', 'true', true);

    UPDATE public.mentor_profiles
    SET average_rating = COALESCE(v_avg, 5.00),
        total_reviews = v_count,
        updated_at = NOW()
    WHERE id = v_mentor_id;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    ELSE
        RETURN NEW;
    END IF;
END;
$$;

CREATE TRIGGER trg_sync_mentor_ratings
    AFTER INSERT OR DELETE ON public.session_feedback
    FOR EACH ROW EXECUTE FUNCTION app_internal.sync_mentor_profile_ratings();

-- ============================================================================
-- Row Level Security (RLS) Configuration
-- ============================================================================

ALTER TABLE public.mentor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentor_profiles FORCE ROW LEVEL SECURITY;

ALTER TABLE public.mentor_availabilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentor_availabilities FORCE ROW LEVEL SECURITY;

ALTER TABLE public.mentorship_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_requests FORCE ROW LEVEL SECURITY;

ALTER TABLE public.mentorship_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_sessions FORCE ROW LEVEL SECURITY;

ALTER TABLE public.session_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_status_history FORCE ROW LEVEL SECURITY;

ALTER TABLE public.session_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_feedback FORCE ROW LEVEL SECURITY;

-- mentor_profiles Policies
CREATE POLICY "Allow active authenticated read mentor_profiles"
    ON public.mentor_profiles FOR SELECT
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            is_accepting_mentees = TRUE 
            OR user_id = auth.uid() 
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

CREATE POLICY "Allow alumni insert own mentor_profile"
    ON public.mentor_profiles FOR INSERT
    TO authenticated
    WITH CHECK (
        user_id = auth.uid() 
        AND app_internal.is_caller_active()
        AND EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'ALUMNI')
    );

CREATE POLICY "Allow alumni update own mentor_profile"
    ON public.mentor_profiles FOR UPDATE
    TO authenticated
    USING (
        (user_id = auth.uid() AND app_internal.is_caller_active())
        OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    )
    WITH CHECK (
        (user_id = auth.uid() AND app_internal.is_caller_active())
        OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    );

-- mentor_availabilities Policies
CREATE POLICY "Allow active authenticated read mentor_availabilities"
    ON public.mentor_availabilities FOR SELECT
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            is_active = TRUE
            OR EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.id = mentor_id AND mp.user_id = auth.uid())
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

CREATE POLICY "Allow mentor manage own availabilities"
    ON public.mentor_availabilities FOR ALL
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.id = mentor_id AND mp.user_id = auth.uid())
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    )
    WITH CHECK (
        app_internal.is_caller_active()
        AND (
            EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.id = mentor_id AND mp.user_id = auth.uid())
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

-- mentorship_requests Policies
CREATE POLICY "Allow active participants read mentorship_requests"
    ON public.mentorship_requests FOR SELECT
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            student_id = auth.uid()
            OR EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.id = mentor_id AND mp.user_id = auth.uid())
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

CREATE POLICY "Allow active student insert mentorship_requests"
    ON public.mentorship_requests FOR INSERT
    TO authenticated
    WITH CHECK (
        student_id = auth.uid()
        AND status = 'PENDING'
        AND app_internal.is_caller_active()
        AND EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'STUDENT')
    );

CREATE POLICY "Allow active participants update mentorship_requests"
    ON public.mentorship_requests FOR UPDATE
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            student_id = auth.uid() 
            OR EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.id = mentor_id AND mp.user_id = auth.uid())
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    )
    WITH CHECK (
        app_internal.is_caller_active()
        AND (
            student_id = auth.uid() 
            OR EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.id = mentor_id AND mp.user_id = auth.uid())
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

CREATE POLICY "Allow active student cancel pending mentorship_requests"
    ON public.mentorship_requests FOR DELETE
    TO authenticated
    USING (
        student_id = auth.uid() 
        AND status = 'PENDING'
        AND app_internal.is_caller_active()
    );

-- mentorship_sessions Policies
CREATE POLICY "Allow active participants read mentorship_sessions"
    ON public.mentorship_sessions FOR SELECT
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            student_id = auth.uid()
            OR EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.id = mentor_id AND mp.user_id = auth.uid())
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

-- Note: Direct table UPDATE on mentorship_sessions is revoked from authenticated for status/timings.
-- Only meeting_link can be updated via column grant, while status transitions occur via dedicated RPCs.
CREATE POLICY "Allow active participants update session meeting link"
    ON public.mentorship_sessions FOR UPDATE
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            student_id = auth.uid()
            OR EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.id = mentor_id AND mp.user_id = auth.uid())
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    )
    WITH CHECK (
        app_internal.is_caller_active()
        AND (
            student_id = auth.uid()
            OR EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.id = mentor_id AND mp.user_id = auth.uid())
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

-- session_status_history Policies
CREATE POLICY "Allow active participants read session_status_history"
    ON public.session_status_history FOR SELECT
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            EXISTS (
                SELECT 1 FROM public.mentorship_sessions ms 
                JOIN public.mentor_profiles mp ON mp.id = ms.mentor_id
                WHERE ms.id = session_id AND (ms.student_id = auth.uid() OR mp.user_id = auth.uid())
            )
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

-- session_feedback Policies
CREATE POLICY "Allow active users read session_feedback"
    ON public.session_feedback FOR SELECT
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            is_public = TRUE
            OR student_id = auth.uid()
            OR EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.id = mentor_id AND mp.user_id = auth.uid())
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

CREATE POLICY "Allow active student insert session_feedback"
    ON public.session_feedback FOR INSERT
    TO authenticated
    WITH CHECK (
        student_id = auth.uid()
        AND app_internal.is_caller_active()
        AND EXISTS (
            SELECT 1 FROM public.mentorship_sessions ms 
            WHERE ms.id = session_id 
              AND ms.status = 'COMPLETED' 
              AND ms.student_id = auth.uid()
              AND ms.mentor_id = session_feedback.mentor_id
        )
    );

CREATE POLICY "Allow admin delete inappropriate feedback"
    ON public.session_feedback FOR DELETE
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));
