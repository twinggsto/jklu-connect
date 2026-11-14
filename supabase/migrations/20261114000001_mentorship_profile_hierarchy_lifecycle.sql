-- Migration: 20261114000001_mentorship_profile_hierarchy_lifecycle.sql
-- Modules:
-- 1. Mentorship Session Timing, Join Access, Completion & Feedback
-- 2. Profile Ownership & Role-Specific Profiles
-- 3. Admin Academic Hierarchy, Batch Analytics & Roll Number Allocator

-- -----------------------------------------------------------------------------
-- 1. ENUM & SCHEMA EXTENSIONS
-- -----------------------------------------------------------------------------

-- 1.1 Add AWAITING_COMPLETION to session_status enum
DO $$
BEGIN
    ALTER TYPE public.session_status ADD VALUE IF NOT EXISTS 'AWAITING_COMPLETION';
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- 1.2 Extend mentorship_sessions with completed_at and completed_by
ALTER TABLE public.mentorship_sessions
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completed_by UUID REFERENCES public.users(id) ON DELETE SET NULL;

-- 1.3 Extend session_feedback with structured rating categories & suggestions
ALTER TABLE public.session_feedback
  ADD COLUMN IF NOT EXISTS communication_rating INT CHECK (communication_rating BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS helpfulness_rating INT CHECK (helpfulness_rating BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS relevance_rating INT CHECK (relevance_rating BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS suggestions TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 1.4 Extend users with role-specific profile fields (projects, experience, company, degree, achievements, mentorship_interests)
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS company VARCHAR(255),
  ADD COLUMN IF NOT EXISTS degree VARCHAR(255),
  ADD COLUMN IF NOT EXISTS projects TEXT,
  ADD COLUMN IF NOT EXISTS experience TEXT,
  ADD COLUMN IF NOT EXISTS achievements TEXT,
  ADD COLUMN IF NOT EXISTS mentorship_interests TEXT;

GRANT UPDATE (company, degree, projects, experience, achievements, mentorship_interests, current_city, location_visibility_consent) ON public.users TO authenticated;

-- 1.5 Create roll_number_sequences table for atomic, collision-safe roll sequence generation
CREATE TABLE IF NOT EXISTS public.roll_number_sequences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    programme_id UUID NOT NULL REFERENCES public.academic_programmes(id) ON DELETE CASCADE,
    admission_year INT NOT NULL,
    prefix VARCHAR(20) NOT NULL,
    last_sequence INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_roll_seq_programme_year UNIQUE (programme_id, admission_year)
);

ALTER TABLE public.roll_number_sequences ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "Allow admin manage roll_number_sequences" ON public.roll_number_sequences;
    CREATE POLICY "Allow admin manage roll_number_sequences"
        ON public.roll_number_sequences
        FOR ALL
        TO authenticated
        USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        WITH CHECK (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- -----------------------------------------------------------------------------
-- 2. MENTORSHIP SESSION TIMING, TRANSITIONS & JOIN ACCESS
-- -----------------------------------------------------------------------------

-- 2.1 Update guard_mentorship_session_transitions
CREATE OR REPLACE FUNCTION app_internal.guard_mentorship_session_transitions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_is_admin BOOLEAN;
    v_is_mentor BOOLEAN;
    v_is_student BOOLEAN;
BEGIN
    -- Duration invariant check on both INSERT and UPDATE: exactly 45 minutes
    IF (NEW.scheduled_end_at - NEW.scheduled_start_at) <> INTERVAL '45 minutes' THEN
        RAISE EXCEPTION 'INVALID_SESSION_DURATION: Mentorship sessions must be exactly 45 minutes'
            USING ERRCODE = 'P0002';
    END IF;

    -- If INSERT, duration invariant validated, return NEW
    IF TG_OP = 'INSERT' THEN
        RETURN NEW;
    END IF;

    -- For UPDATE:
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

    -- 2. Terminal state locks (participants cannot transition from terminal; admin override permitted with AAL2)
    IF OLD.status IN ('COMPLETED', 'CANCELLED_BY_STUDENT', 'CANCELLED_BY_MENTOR', 'NO_SHOW') 
       AND OLD.status <> NEW.status 
       AND NOT v_is_admin THEN
        RAISE EXCEPTION 'TERMINAL_SESSION_LOCKED: Cannot transition session from terminal status %', OLD.status
            USING ERRCODE = 'P0003';
    END IF;

    -- 3. State transition rules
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

        -- Prohibit transition to AWAITING_COMPLETION before scheduled end time
        IF NEW.status = 'AWAITING_COMPLETION' AND NOW() < OLD.scheduled_end_at THEN
            RAISE EXCEPTION 'SESSION_NOT_ENDED: Cannot transition session to AWAITING_COMPLETION before scheduled end time'
                USING ERRCODE = 'P0002';
        END IF;

        -- Prohibit transition to COMPLETED before scheduled end time (unless AAL2 admin override)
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
            session_id, from_status, to_status, changed_by, reason
        ) VALUES (
            NEW.id, OLD.status, NEW.status, v_caller_uid, NEW.cancellation_reason
        );
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE TRIGGER trg_guard_mentorship_sessions
    BEFORE INSERT OR UPDATE ON public.mentorship_sessions
    FOR EACH ROW EXECUTE FUNCTION app_internal.guard_mentorship_session_transitions();

-- 2.2 Update complete_mentorship_session
CREATE OR REPLACE FUNCTION public.complete_mentorship_session(p_session_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_session RECORD;
    v_is_student BOOLEAN;
    v_is_mentor BOOLEAN;
    v_is_admin BOOLEAN;
    v_mentor_user_id UUID;
BEGIN
    IF v_caller_uid IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be signed in' USING ERRCODE = '28000';
    END IF;

    IF NOT app_internal.is_caller_active() THEN
        RAISE EXCEPTION 'ACCOUNT_INACTIVE: Caller account is not active' USING ERRCODE = 'P0001';
    END IF;

    SELECT * INTO v_session FROM public.mentorship_sessions WHERE id = p_session_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'SESSION_NOT_FOUND: Mentorship session not found' USING ERRCODE = 'P0002';
    END IF;

    -- Idempotent handling: If already completed, return immediately without duplicate events
    IF v_session.status = 'COMPLETED' THEN
        RETURN;
    END IF;

    v_is_student := (v_caller_uid = v_session.student_id);
    SELECT EXISTS (
        SELECT 1 FROM public.mentor_profiles mp WHERE mp.id = v_session.mentor_id AND mp.user_id = v_caller_uid
    ) INTO v_is_mentor;
    v_is_admin := app_internal.is_admin(v_caller_uid) AND (auth.jwt()->>'aal' = 'aal2');

    -- An administrator cannot arbitrarily complete sessions on behalf of participants unless moderate override is used
    IF NOT (v_is_student OR v_is_mentor) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Only the student or assigned alumni mentor can complete this session' USING ERRCODE = '42501';
    END IF;

    IF v_session.status IN ('CANCELLED_BY_STUDENT', 'CANCELLED_BY_MENTOR', 'NO_SHOW') THEN
        RAISE EXCEPTION 'INVALID_SESSION_STATE: Cancelled sessions cannot be completed' USING ERRCODE = 'P0003';
    END IF;

    IF NOW() < v_session.scheduled_end_at THEN
        RAISE EXCEPTION 'SESSION_NOT_ENDED: Mentorship sessions cannot be marked COMPLETED before their scheduled end time.'
            USING ERRCODE = 'P0002';
    END IF;

    UPDATE public.mentorship_sessions 
    SET status = 'COMPLETED',
        completed_at = NOW(),
        completed_by = v_caller_uid,
        updated_at = NOW()
    WHERE id = p_session_id;

    -- Update parent request to COMPLETED
    IF v_session.mentorship_request_id IS NOT NULL THEN
        UPDATE public.mentorship_requests 
        SET status = 'COMPLETED',
            updated_at = NOW()
        WHERE id = v_session.mentorship_request_id;
    END IF;

    -- Send notification to the counterpart participant
    IF v_is_student THEN
        -- Student completed the session -> notify mentor
        SELECT user_id INTO v_mentor_user_id FROM public.mentor_profiles WHERE id = v_session.mentor_id;
        IF v_mentor_user_id IS NOT NULL THEN
            PERFORM public.internal_create_notification(
                v_mentor_user_id,
                'Mentorship Session Completed',
                'Your mentee has marked your mentorship session as completed.',
                '/sessions?tab=completed'
            );
        END IF;
    ELSIF v_is_mentor THEN
        -- Mentor completed the session -> notify student
        PERFORM public.internal_create_notification(
            v_session.student_id,
            'Mentorship Session Completed',
            'Your mentor has marked your session as completed. Please share your feedback!',
            '/sessions?tab=completed'
        );
    END IF;

    RETURN;
END;
$function$;

-- 2.3 Create get_session_meeting_access
CREATE OR REPLACE FUNCTION public.get_session_meeting_access(p_session_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_session RECORD;
    v_is_student BOOLEAN;
    v_is_mentor BOOLEAN;
    v_is_admin BOOLEAN;
    v_now TIMESTAMPTZ := NOW();
BEGIN
    IF v_caller_uid IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be signed in' USING ERRCODE = '28000';
    END IF;

    IF NOT app_internal.is_caller_active() THEN
        RAISE EXCEPTION 'ACCOUNT_INACTIVE: Caller account is not active' USING ERRCODE = 'P0001';
    END IF;

    SELECT * INTO v_session FROM public.mentorship_sessions WHERE id = p_session_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'SESSION_NOT_FOUND: Mentorship session not found' USING ERRCODE = 'P0002';
    END IF;

    v_is_student := (v_caller_uid = v_session.student_id);
    SELECT EXISTS (
        SELECT 1 FROM public.mentor_profiles mp WHERE mp.id = v_session.mentor_id AND mp.user_id = v_caller_uid
    ) INTO v_is_mentor;
    v_is_admin := app_internal.is_admin(v_caller_uid) AND (auth.jwt()->>'aal' = 'aal2');

    IF NOT (v_is_student OR v_is_mentor OR v_is_admin) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Only session participants can access the meeting link' USING ERRCODE = '42501';
    END IF;

    -- Terminal check
    IF v_session.status IN ('CANCELLED_BY_STUDENT', 'CANCELLED_BY_MENTOR', 'NO_SHOW') THEN
        RAISE EXCEPTION 'SESSION_CANCELLED: This session has been cancelled' USING ERRCODE = 'P0003';
    END IF;

    -- Strict Early Join Prevention:
    IF v_now < v_session.scheduled_start_at THEN
        RAISE EXCEPTION 'SESSION_NOT_STARTED: Your session starts at % (IST). Early joining is prohibited.', 
            to_char(v_session.scheduled_start_at AT TIME ZONE 'Asia/Kolkata', 'HH12:MI AM')
            USING ERRCODE = 'P0002';
    END IF;

    -- Post-end Join Prevention:
    IF v_now >= v_session.scheduled_end_at THEN
        -- If session not completed yet, update to AWAITING_COMPLETION
        IF v_session.status IN ('SCHEDULED', 'CONFIRMED', 'IN_PROGRESS') THEN
            UPDATE public.mentorship_sessions
            SET status = 'AWAITING_COMPLETION',
                updated_at = NOW()
            WHERE id = v_session.id;
        END IF;

        RAISE EXCEPTION 'SESSION_JOIN_CLOSED: Session scheduled duration has elapsed. Session is now awaiting completion.'
            USING ERRCODE = 'P0002';
    END IF;

    -- Within the 45-minute window: Transition to IN_PROGRESS if SCHEDULED/CONFIRMED
    IF v_session.status IN ('SCHEDULED', 'CONFIRMED') THEN
        UPDATE public.mentorship_sessions
        SET status = 'IN_PROGRESS',
            updated_at = NOW()
        WHERE id = v_session.id;
        v_session.status := 'IN_PROGRESS';
    END IF;

    RETURN jsonb_build_object(
        'session_id', v_session.id,
        'meeting_link', v_session.meeting_link,
        'status', v_session.status,
        'scheduled_start_at', v_session.scheduled_start_at,
        'scheduled_end_at', v_session.scheduled_end_at,
        'server_time', v_now
    );
END;
$function$;

-- 2.4 Create submit_mentorship_feedback
CREATE OR REPLACE FUNCTION public.submit_mentorship_feedback(
    p_session_id UUID,
    p_rating INT,
    p_communication_rating INT DEFAULT NULL,
    p_helpfulness_rating INT DEFAULT NULL,
    p_relevance_rating INT DEFAULT NULL,
    p_feedback_text TEXT DEFAULT NULL,
    p_suggestions TEXT DEFAULT NULL,
    p_is_public BOOLEAN DEFAULT FALSE
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_session RECORD;
    v_mentor_user_id UUID;
    v_feedback_id UUID;
    v_now TIMESTAMPTZ := NOW();
BEGIN
    IF v_caller_uid IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be signed in' USING ERRCODE = '28000';
    END IF;

    IF NOT app_internal.is_caller_active() THEN
        RAISE EXCEPTION 'ACCOUNT_INACTIVE: Caller account is not active' USING ERRCODE = 'P0001';
    END IF;

    SELECT * INTO v_session FROM public.mentorship_sessions WHERE id = p_session_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'SESSION_NOT_FOUND: Mentorship session not found' USING ERRCODE = 'P0002';
    END IF;

    IF v_session.status <> 'COMPLETED' THEN
        RAISE EXCEPTION 'SESSION_NOT_COMPLETED: Feedback can only be submitted once the session is in COMPLETED status' USING ERRCODE = 'P0003';
    END IF;

    -- Only the student who booked the session can submit feedback
    IF v_caller_uid <> v_session.student_id THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Only the student who attended the session can submit feedback' USING ERRCODE = '42501';
    END IF;

    -- Validate overall rating
    IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
        RAISE EXCEPTION 'INVALID_RATING: Overall rating must be an integer between 1 and 5' USING ERRCODE = '22003';
    END IF;

    -- Validate sub-ratings if provided
    IF p_communication_rating IS NOT NULL AND (p_communication_rating < 1 OR p_communication_rating > 5) THEN
        RAISE EXCEPTION 'INVALID_RATING: Communication rating must be between 1 and 5' USING ERRCODE = '22003';
    END IF;
    IF p_helpfulness_rating IS NOT NULL AND (p_helpfulness_rating < 1 OR p_helpfulness_rating > 5) THEN
        RAISE EXCEPTION 'INVALID_RATING: Helpfulness rating must be between 1 and 5' USING ERRCODE = '22003';
    END IF;
    IF p_relevance_rating IS NOT NULL AND (p_relevance_rating < 1 OR p_relevance_rating > 5) THEN
        RAISE EXCEPTION 'INVALID_RATING: Relevance rating must be between 1 and 5' USING ERRCODE = '22003';
    END IF;

    -- Validate public feedback length
    IF p_is_public AND (p_feedback_text IS NULL OR length(trim(p_feedback_text)) < 5) THEN
        RAISE EXCEPTION 'PUBLIC_FEEDBACK_TEXT_REQUIRED: Feedback marked for public directory display requires at least 5 characters of written review.' USING ERRCODE = 'P0002';
    END IF;

    -- Upsert feedback (enforcing unique per session)
    INSERT INTO public.session_feedback (
        session_id,
        student_id,
        mentor_id,
        rating,
        communication_rating,
        helpfulness_rating,
        relevance_rating,
        feedback_text,
        suggestions,
        is_public,
        submitted_at,
        updated_at
    ) VALUES (
        v_session.id,
        v_caller_uid,
        v_session.mentor_id,
        p_rating,
        p_communication_rating,
        p_helpfulness_rating,
        p_relevance_rating,
        trim(p_feedback_text),
        trim(p_suggestions),
        COALESCE(p_is_public, false),
        v_now,
        v_now
    )
    ON CONFLICT (session_id) DO UPDATE SET
        rating = EXCLUDED.rating,
        communication_rating = EXCLUDED.communication_rating,
        helpfulness_rating = EXCLUDED.helpfulness_rating,
        relevance_rating = EXCLUDED.relevance_rating,
        feedback_text = EXCLUDED.feedback_text,
        suggestions = EXCLUDED.suggestions,
        is_public = EXCLUDED.is_public,
        updated_at = v_now
    RETURNING id INTO v_feedback_id;

    -- Notify the mentor
    SELECT user_id INTO v_mentor_user_id FROM public.mentor_profiles WHERE id = v_session.mentor_id;
    IF v_mentor_user_id IS NOT NULL THEN
        PERFORM public.internal_create_notification(
            v_mentor_user_id,
            'Mentorship Feedback Received',
            format('Your student mentee has submitted a %s-star review for your completed mentorship session.', p_rating),
            '/sessions?tab=completed'
        );
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'feedback_id', v_feedback_id,
        'session_id', v_session.id,
        'rating', p_rating,
        'submitted_at', v_now
    );
END;
$function$;

-- -----------------------------------------------------------------------------
-- 3. ADMIN ACADEMIC HIERARCHY, BATCH ANALYTICS & ROLL ALLOCATOR
-- -----------------------------------------------------------------------------

-- 3.1 Create admin_get_next_roll_number
CREATE OR REPLACE FUNCTION public.admin_get_next_roll_number(
    p_programme_id UUID,
    p_admission_year INT
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_programme RECORD;
    v_prefix TEXT;
    v_existing_max INT := 0;
    v_seq_record RECORD;
    v_next_seq INT;
    v_suggested_roll TEXT;
    v_regex TEXT;
BEGIN
    IF v_caller_uid IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be authenticated' USING ERRCODE = '28000';
    END IF;

    IF NOT (app_internal.is_admin(v_caller_uid) AND (auth.jwt()->>'aal' = 'aal2')) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Administrator role with verified AAL2 MFA is required.' USING ERRCODE = '42501';
    END IF;

    SELECT * INTO v_programme FROM public.academic_programmes WHERE id = p_programme_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'PROGRAMME_NOT_FOUND: Academic programme not found' USING ERRCODE = 'P0002';
    END IF;

    -- Authoritative institutional prefix based on programme code / category
    IF v_programme.code = 'IET' THEN
        v_prefix := 'BTECH';
    ELSIF v_programme.code = 'IM' THEN
        v_prefix := 'BBA';
    ELSIF v_programme.code = 'IOD' THEN
        v_prefix := 'BDES';
    ELSE
        v_prefix := regexp_replace(upper(v_programme.code), '[^A-Z]', '', 'g');
    END IF;

    -- Format pattern: ^[YEAR][PREFIX]([0-9]{3,})$
    v_regex := '^' || p_admission_year::TEXT || v_prefix || '([0-9]+)$';

    -- Scan existing roll numbers across student_enrolments
    SELECT COALESCE(MAX(
        CASE 
            WHEN substring(se.roll_number from v_regex) ~ '^[0-9]+$' 
            THEN substring(se.roll_number from v_regex)::INT 
            ELSE 0 
        END
    ), 0) INTO v_existing_max
    FROM public.student_enrolments se;

    -- Also check alumni
    SELECT GREATEST(v_existing_max, COALESCE(MAX(
        CASE 
            WHEN substring(av.claimed_roll_number from v_regex) ~ '^[0-9]+$' 
            THEN substring(av.claimed_roll_number from v_regex)::INT 
            ELSE 0 
        END
    ), 0)) INTO v_existing_max
    FROM public.alumni_verifications av;

    -- Check last_sequence in roll_number_sequences table
    SELECT * INTO v_seq_record 
    FROM public.roll_number_sequences 
    WHERE programme_id = p_programme_id AND admission_year = p_admission_year;

    IF FOUND THEN
        v_next_seq := GREATEST(v_existing_max + 1, v_seq_record.last_sequence + 1);
    ELSE
        v_next_seq := v_existing_max + 1;
    END IF;

    v_suggested_roll := p_admission_year::TEXT || v_prefix || lpad(v_next_seq::TEXT, 3, '0');

    RETURN jsonb_build_object(
        'programme_id', p_programme_id,
        'programme_code', v_programme.code,
        'programme_name', v_programme.name,
        'admission_year', p_admission_year,
        'prefix', v_prefix,
        'next_sequence', v_next_seq,
        'suggested_roll_number', v_suggested_roll
    );
END;
$function$;

-- 3.2 Create admin_allocate_next_roll_number
CREATE OR REPLACE FUNCTION public.admin_allocate_next_roll_number(
    p_programme_id UUID,
    p_admission_year INT
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_preview JSONB;
    v_allocated_roll TEXT;
    v_seq INT;
    v_prefix TEXT;
BEGIN
    IF v_caller_uid IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be authenticated' USING ERRCODE = '28000';
    END IF;

    IF NOT (app_internal.is_admin(v_caller_uid) AND (auth.jwt()->>'aal' = 'aal2')) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Administrator role with verified AAL2 MFA is required.' USING ERRCODE = '42501';
    END IF;

    -- Get next sequence details
    v_preview := public.admin_get_next_roll_number(p_programme_id, p_admission_year);
    v_allocated_roll := v_preview->>'suggested_roll_number';
    v_seq := (v_preview->>'next_sequence')::INT;
    v_prefix := v_preview->>'prefix';

    -- Atomic sequence reservation with row-lock
    INSERT INTO public.roll_number_sequences (
        programme_id, admission_year, prefix, last_sequence, updated_at
    ) VALUES (
        p_programme_id, p_admission_year, v_prefix, v_seq, NOW()
    )
    ON CONFLICT (programme_id, admission_year) DO UPDATE SET
        last_sequence = GREATEST(public.roll_number_sequences.last_sequence, v_seq),
        updated_at = NOW();

    -- Immutable administrative audit log
    INSERT INTO public.administrative_audit_logs (
        actor_id, action_type, target_entity, target_id, metadata
    ) VALUES (
        v_caller_uid,
        'ALLOCATE_ROLL_NUMBER',
        'roll_number_sequences',
        p_programme_id,
        jsonb_build_object(
            'allocated_roll_number', v_allocated_roll,
            'admission_year', p_admission_year,
            'sequence', v_seq,
            'prefix', v_prefix
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'roll_number', v_allocated_roll,
        'programme_id', p_programme_id,
        'admission_year', p_admission_year,
        'sequence', v_seq
    );
END;
$function$;

-- 3.3 Create admin_get_academic_hierarchy_batch_analytics
CREATE OR REPLACE FUNCTION public.admin_get_academic_hierarchy_batch_analytics()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_result JSONB;
BEGIN
    IF v_caller_uid IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be authenticated' USING ERRCODE = '28000';
    END IF;

    IF NOT (app_internal.is_admin(v_caller_uid) AND (auth.jwt()->>'aal' = 'aal2')) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Administrator role with verified AAL2 MFA is required.' USING ERRCODE = '42501';
    END IF;

    WITH cohort_data AS (
        SELECT 
            c.id AS cohort_id,
            c.admission_year,
            c.expected_graduation_year,
            c.cohort_label,
            p.id AS programme_id,
            p.code AS programme_code,
            p.name AS programme_name,
            p.duration_semesters,
            i.id AS institute_id,
            i.code AS institute_code,
            i.name AS institute_name,
            -- Students in this cohort
            COUNT(DISTINCT se.user_id) FILTER (WHERE se.user_id IS NOT NULL) AS registered_students,
            COUNT(DISTINCT se.user_id) FILTER (WHERE se.is_institutionally_verified = true AND u_s.account_status = 'ACTIVE') AS verified_students,
            COUNT(DISTINCT se.user_id) FILTER (WHERE se.user_id IS NOT NULL AND (se.is_institutionally_verified = false OR u_s.account_status = 'PENDING_ENROLMENT_VERIFICATION')) AS pending_students,
            COUNT(DISTINCT se.user_id) FILTER (WHERE se.enrolment_status IN ('WITHDRAWN') OR u_s.account_status = 'SUSPENDED') AS rejected_or_suspended_students,
            COUNT(se.id) FILTER (WHERE se.user_id IS NULL) AS unlinked_roster_count,
            -- Alumni associated with this cohort
            COUNT(DISTINCT av.user_id) FILTER (WHERE av.verification_status = 'APPROVED' AND u_a.account_status = 'ACTIVE') AS active_alumni,
            COUNT(DISTINCT av.user_id) FILTER (WHERE av.verification_status = 'SUBMITTED' OR av.verification_status = 'UNDER_REVIEW') AS pending_alumni,
            -- Total unique individuals (prevent double counting)
            COUNT(DISTINCT COALESCE(se.user_id, av.user_id)) FILTER (WHERE COALESCE(se.user_id, av.user_id) IS NOT NULL) AS total_unique_members
        FROM public.academic_cohorts c
        JOIN public.academic_programmes p ON c.programme_id = p.id
        JOIN public.academic_institutes i ON p.institute_id = i.id
        LEFT JOIN public.student_enrolments se ON se.cohort_id = c.id
        LEFT JOIN public.users u_s ON se.user_id = u_s.id
        LEFT JOIN public.alumni_verifications av ON av.claimed_programme_id = p.id AND (av.claimed_graduation_year = c.expected_graduation_year OR av.claimed_graduation_year = c.admission_year + (p.duration_semesters / 2))
        LEFT JOIN public.users u_a ON av.user_id = u_a.id
        GROUP BY c.id, c.admission_year, c.expected_graduation_year, c.cohort_label, p.id, p.code, p.name, p.duration_semesters, i.id, i.code, i.name
        ORDER BY i.code, p.code, c.admission_year DESC
    )
    SELECT jsonb_agg(row_to_json(cohort_data)) INTO v_result FROM cohort_data;

    RETURN COALESCE(v_result, '[]'::jsonb);
END;
$function$;

-- 3.4 Create admin_get_batch_members
CREATE OR REPLACE FUNCTION public.admin_get_batch_members(
    p_cohort_id UUID DEFAULT NULL,
    p_programme_id UUID DEFAULT NULL,
    p_admission_year INT DEFAULT NULL,
    p_role TEXT DEFAULT 'ALL',
    p_search TEXT DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_result JSONB;
    v_search TEXT := trim(COALESCE(p_search, ''));
BEGIN
    IF v_caller_uid IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be authenticated' USING ERRCODE = '28000';
    END IF;

    IF NOT (app_internal.is_admin(v_caller_uid) AND (auth.jwt()->>'aal' = 'aal2')) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Administrator role with verified AAL2 MFA is required.' USING ERRCODE = '42501';
    END IF;

    WITH members AS (
        -- Students
        SELECT 
            u.id AS user_id,
            'STUDENT' AS role,
            u.full_name,
            u.email,
            se.roll_number,
            p.id AS programme_id,
            p.code AS programme_code,
            p.name AS programme_name,
            i.code AS institute_code,
            c.id AS cohort_id,
            c.admission_year,
            c.expected_graduation_year AS graduation_year,
            se.current_semester,
            se.enrolment_status::TEXT AS status,
            se.is_institutionally_verified AS is_verified,
            se.verification_source,
            u.account_status,
            u.avatar_storage_path,
            se.created_at
        FROM public.student_enrolments se
        LEFT JOIN public.users u ON se.user_id = u.id
        JOIN public.academic_programmes p ON se.programme_id = p.id
        JOIN public.academic_institutes i ON p.institute_id = i.id
        JOIN public.academic_cohorts c ON se.cohort_id = c.id
        WHERE (p_cohort_id IS NULL OR c.id = p_cohort_id)
          AND (p_programme_id IS NULL OR p.id = p_programme_id)
          AND (p_admission_year IS NULL OR c.admission_year = p_admission_year)
          AND (p_role IN ('ALL', 'STUDENT'))
          AND (v_search = '' OR (
              u.full_name ILIKE '%' || v_search || '%' OR
              se.official_email ILIKE '%' || v_search || '%' OR
              se.roll_number ILIKE '%' || v_search || '%'
          ))

        UNION ALL

        -- Alumni
        SELECT 
            u.id AS user_id,
            'ALUMNI' AS role,
            u.full_name,
            u.email,
            av.claimed_roll_number AS roll_number,
            p.id AS programme_id,
            p.code AS programme_code,
            p.name AS programme_name,
            i.code AS institute_code,
            c.id AS cohort_id,
            c.admission_year,
            av.claimed_graduation_year AS graduation_year,
            NULL::INT AS current_semester,
            av.verification_status::TEXT AS status,
            (av.verification_status = 'APPROVED') AS is_verified,
            'ALUMNI_VERIFICATION' AS verification_source,
            u.account_status,
            u.avatar_storage_path,
            av.created_at
        FROM public.alumni_verifications av
        JOIN public.users u ON av.user_id = u.id
        JOIN public.academic_programmes p ON av.claimed_programme_id = p.id
        JOIN public.academic_institutes i ON p.institute_id = i.id
        LEFT JOIN public.academic_cohorts c ON c.programme_id = p.id AND (
            c.expected_graduation_year = av.claimed_graduation_year OR 
            c.admission_year = av.claimed_graduation_year - (p.duration_semesters / 2)
        )
        WHERE (p_cohort_id IS NULL OR c.id = p_cohort_id)
          AND (p_programme_id IS NULL OR p.id = p_programme_id)
          AND (p_admission_year IS NULL OR c.admission_year = p_admission_year OR av.claimed_graduation_year = p_admission_year)
          AND (p_role IN ('ALL', 'ALUMNI'))
          AND (v_search = '' OR (
              u.full_name ILIKE '%' || v_search || '%' OR
              u.email ILIKE '%' || v_search || '%' OR
              av.claimed_roll_number ILIKE '%' || v_search || '%'
          ))
    )
    SELECT jsonb_agg(row_to_json(members)) INTO v_result FROM members;

    RETURN COALESCE(v_result, '[]'::jsonb);
END;
$function$;

-- 4. Administrative Session Management Policies
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'mentorship_sessions' 
          AND policyname = 'Allow admin AAL2 insert mentorship_sessions'
    ) THEN
        CREATE POLICY "Allow admin AAL2 insert mentorship_sessions"
            ON public.mentorship_sessions FOR INSERT
            TO authenticated
            WITH CHECK (
                app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2')
            );
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'mentorship_sessions' 
          AND policyname = 'Allow admin AAL2 delete mentorship_sessions'
    ) THEN
        CREATE POLICY "Allow admin AAL2 delete mentorship_sessions"
            ON public.mentorship_sessions FOR DELETE
            TO authenticated
            USING (
                app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2')
            );
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'session_status_history' 
          AND policyname = 'Allow admin AAL2 delete session_status_history'
    ) THEN
        CREATE POLICY "Allow admin AAL2 delete session_status_history"
            ON public.session_status_history FOR DELETE
            TO authenticated
            USING (
                app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2')
            );
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'session_feedback' 
          AND policyname = 'Allow admin AAL2 delete session_feedback'
    ) THEN
        CREATE POLICY "Allow admin AAL2 delete session_feedback"
            ON public.session_feedback FOR DELETE
            TO authenticated
            USING (
                app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2')
            );
    END IF;
END $$;

-- 5. Table Privileges & RPC Privileges
GRANT DELETE ON public.session_status_history TO authenticated;
GRANT DELETE ON public.session_feedback TO authenticated;
GRANT INSERT, DELETE ON public.mentorship_sessions TO authenticated;

GRANT EXECUTE ON FUNCTION public.complete_mentorship_session(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_session_meeting_access(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_mentorship_feedback(uuid, int, int, int, int, text, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_next_roll_number(uuid, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_allocate_next_roll_number(uuid, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_academic_hierarchy_batch_analytics() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_batch_members(uuid, uuid, int, text, text) TO authenticated;

