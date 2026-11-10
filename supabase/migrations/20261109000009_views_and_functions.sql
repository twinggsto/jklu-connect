-- ============================================================================
-- JKLU CONNECT — Migration 09: Views & Database Functions
-- File: supabase/migrations/20261109000009_views_and_functions.sql
-- Components Created:
--   - public.profile_directory_view WITH (security_invoker = false)
--   - public.get_user_contact_details (audited contact privacy RPC)
--   - public.book_mentorship_session (atomic session booking RPC with row locks & timezone support)
--   - public.cancel_mentorship_session (secure session cancellation RPC)
--   - public.complete_mentorship_session (controlled session completion RPC)
-- Invariants:
--   - Core internal helpers (app_internal.is_admin, is_unblocked_with, is_caller_active)
--     are canonically established in Migration 01 for sequential RLS policy resolution.
--   - profile_directory_view runs with security_invoker = false to project approved public fields,
--     enforcing active caller status and consent while keeping email and phone strictly private
--   - All SECURITY DEFINER functions declare explicit SET search_path = ''
--   - book_mentorship_session locks request, student, and mentor rows FOR UPDATE;
--     enforces request status = 'ACCEPTED'; checks <= 2 active bookings and mentor capacity;
--     evaluates availability in mentor's configured local timezone; relies on GiST exclusion
--   - Function execute privileges revoked from PUBLIC/anon; granted to authenticated
-- ============================================================================

-- 1. Public Directory Projection View (security_invoker = false)
-- Security Definer projection view: returns approved, non-sensitive columns.
-- Keeps email, phone_number, and internal flags strictly private from directory readers.
CREATE OR REPLACE VIEW public.profile_directory_view
WITH (security_invoker = false)
AS
SELECT 
    u.id,
    u.full_name,
    u.role,
    u.headline,
    u.bio,
    u.avatar_storage_path,
    u.linkedin_url,
    u.github_url,
    u.portfolio_url,
    u.timezone,
    u.created_at,
    COALESCE(
        json_agg(
            json_build_object('id', s.id, 'name', s.name, 'domain', d.name)
        ) FILTER (WHERE s.id IS NOT NULL), 
        '[]'::json
    ) AS skills
FROM public.users u
LEFT JOIN public.profile_skills ps ON ps.user_id = u.id
LEFT JOIN public.skills s ON s.id = ps.skill_id
LEFT JOIN public.domains d ON d.id = s.domain_id
WHERE u.account_status = 'ACTIVE' 
  AND u.is_active = TRUE
  AND u.directory_visibility_consent = TRUE
  AND app_internal.is_caller_active() = TRUE
  AND app_internal.is_unblocked_with(auth.uid(), u.id) = TRUE
GROUP BY u.id;

REVOKE ALL ON public.profile_directory_view FROM PUBLIC, anon;
GRANT SELECT ON public.profile_directory_view TO authenticated;

-- 2. Hardened Contact Privacy Function
CREATE OR REPLACE FUNCTION public.get_user_contact_details(target_user_id UUID)
RETURNS TABLE (
    user_id UUID,
    full_name VARCHAR,
    email VARCHAR,
    phone_number VARCHAR,
    access_granted_reason VARCHAR
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_caller_id UUID := auth.uid();
    v_caller_status public.account_status;
    v_target_status public.account_status;
    v_is_admin BOOLEAN;
    v_is_connected BOOLEAN;
    v_is_unblocked BOOLEAN;
    v_consent_email BOOLEAN := FALSE;
    v_consent_phone BOOLEAN := FALSE;
BEGIN
    IF v_caller_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be signed in' USING ERRCODE = '28000';
    END IF;

    -- Verify caller is active (both account_status = 'ACTIVE' and is_active = TRUE)
    IF NOT EXISTS (
        SELECT 1 FROM public.users 
        WHERE id = v_caller_id AND account_status = 'ACTIVE' AND is_active = TRUE
    ) THEN
        RAISE EXCEPTION 'ACCOUNT_INACTIVE: Caller account is not active' USING ERRCODE = 'P0001';
    END IF;

    -- Verify target is active (both account_status = 'ACTIVE' and is_active = TRUE)
    IF NOT EXISTS (
        SELECT 1 FROM public.users 
        WHERE id = target_user_id AND account_status = 'ACTIVE' AND is_active = TRUE
    ) THEN
        RAISE EXCEPTION 'TARGET_INACTIVE: Target user is not active' USING ERRCODE = 'P0001';
    END IF;

    -- Verify bidirectional unblocked status
    v_is_unblocked := app_internal.is_unblocked_with(v_caller_id, target_user_id);
    IF NOT v_is_unblocked THEN
        RAISE EXCEPTION 'CONTACT_ACCESS_DENIED: Block in effect' USING ERRCODE = 'P0001';
    END IF;

    -- Check if caller is Admin with AAL2
    SELECT (role = 'ADMIN' AND (auth.jwt() ->> 'aal') = 'aal2') INTO v_is_admin 
    FROM public.users WHERE id = v_caller_id;

    IF v_is_admin THEN
        INSERT INTO public.administrative_audit_logs (actor_id, action_type, target_entity, target_id, metadata)
        VALUES (v_caller_id, 'INSPECT_CONTACT_DETAILS', 'users', target_user_id, jsonb_build_object('reason', 'administrative_inspection'));

        RETURN QUERY
        SELECT u.id, u.full_name, u.email, u.phone_number, 'ADMIN_AUDITED_ACCESS'::VARCHAR
        FROM public.users u WHERE u.id = target_user_id;
        RETURN;
    END IF;

    -- Check if mutual connection exists
    SELECT EXISTS (
        SELECT 1 FROM public.connections 
        WHERE (user_one_id = LEAST(v_caller_id, target_user_id) 
           AND user_two_id = GREATEST(v_caller_id, target_user_id))
    ) INTO v_is_connected;

    -- Check explicit contact sharing consent
    SELECT share_email, share_phone INTO v_consent_email, v_consent_phone
    FROM public.contact_sharing_consents 
    WHERE grantor_user_id = target_user_id AND grantee_user_id = v_caller_id;

    IF v_is_connected AND (COALESCE(v_consent_email, false) OR COALESCE(v_consent_phone, false)) THEN
        RETURN QUERY
        SELECT 
            u.id, 
            u.full_name, 
            CASE WHEN COALESCE(v_consent_email, false) THEN u.email ELSE NULL END,
            CASE WHEN COALESCE(v_consent_phone, false) THEN u.phone_number ELSE NULL END,
            'MUTUAL_CONSENT_GRANTED'::VARCHAR
        FROM public.users u 
        WHERE u.id = target_user_id;
        RETURN;
    END IF;

    RAISE EXCEPTION 'CONTACT_ACCESS_DENIED: Mutual connection and explicit contact sharing consent required' 
        USING ERRCODE = 'P0004';
END;
$$;

REVOKE ALL ON FUNCTION public.get_user_contact_details(UUID) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.get_user_contact_details(UUID) TO authenticated;

-- 3. Atomic Mentorship Booking RPC with Row Locks, Capacity & Timezone Support
CREATE OR REPLACE FUNCTION public.book_mentorship_session(
    p_request_id UUID,
    p_session_start TIMESTAMPTZ
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_caller_id UUID := auth.uid();
    v_session_end TIMESTAMPTZ;
    v_request RECORD;
    v_mentor RECORD;
    v_mentor_tz TEXT;
    v_local_start TIMESTAMP;
    v_local_end TIMESTAMP;
    v_day_of_week INT;
    v_start_time TIME;
    v_end_time TIME;
    v_slot_valid BOOLEAN := FALSE;
    v_active_bookings INT;
    v_active_mentees INT;
    v_new_session_id UUID;
BEGIN
    IF v_caller_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be authenticated' USING ERRCODE = '28000';
    END IF;

    IF NOT app_internal.is_caller_active() THEN
        RAISE EXCEPTION 'ACCOUNT_INACTIVE: Caller account is not active' USING ERRCODE = 'P0001';
    END IF;

    -- Enforce advance notice: min 24 hours, max 14 days
    IF p_session_start < NOW() + INTERVAL '24 hours' THEN
        RAISE EXCEPTION 'BOOKING_NOTICE_VIOLATION: Sessions must be scheduled at least 24 hours in advance'
            USING ERRCODE = 'P0002';
    END IF;
    IF p_session_start > NOW() + INTERVAL '14 days' THEN
        RAISE EXCEPTION 'BOOKING_HORIZON_VIOLATION: Sessions cannot be scheduled more than 14 days in advance'
            USING ERRCODE = 'P0002';
    END IF;

    -- Duration invariant: exactly 45 minutes
    v_session_end := p_session_start + INTERVAL '45 minutes';

    -- 1. Lock and validate mentorship request FOR UPDATE
    SELECT * INTO v_request 
    FROM public.mentorship_requests 
    WHERE id = p_request_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'REQUEST_NOT_FOUND: Mentorship request not found' USING ERRCODE = 'P0002';
    END IF;

    IF v_request.student_id <> v_caller_id THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Only the student who submitted the request can book the session'
            USING ERRCODE = '42501';
    END IF;

    -- Invariant: booking strictly requires request to be in ACCEPTED status
    IF v_request.status <> 'ACCEPTED' THEN
        RAISE EXCEPTION 'INVALID_REQUEST_STATUS: Mentorship request must be in ACCEPTED state before scheduling a session'
            USING ERRCODE = 'P0003';
    END IF;

    -- Prevent concurrent duplicate booking for the same request
    IF EXISTS (
        SELECT 1 FROM public.mentorship_sessions 
        WHERE mentorship_request_id = v_request.id 
          AND status IN ('SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED')
    ) THEN
        RAISE EXCEPTION 'DUPLICATE_BOOKING: A session has already been booked for this mentorship request'
            USING ERRCODE = '23505';
    END IF;

    -- 2. Lock student record for capacity & active booking validation
    PERFORM id FROM public.users WHERE id = v_caller_id FOR UPDATE;

    SELECT COUNT(*) INTO v_active_bookings
    FROM public.mentorship_sessions
    WHERE student_id = v_caller_id 
      AND status IN ('SCHEDULED', 'CONFIRMED', 'IN_PROGRESS');

    IF v_active_bookings >= 2 THEN
        RAISE EXCEPTION 'STUDENT_BOOKING_CAP_EXCEEDED: Students cannot hold more than 2 active sessions simultaneously'
            USING ERRCODE = 'P0004';
    END IF;

    -- 3. Lock mentor profile record for capacity validation
    SELECT * INTO v_mentor 
    FROM public.mentor_profiles 
    WHERE id = v_request.mentor_id
    FOR UPDATE;

    IF NOT v_mentor.is_accepting_mentees THEN
        RAISE EXCEPTION 'MENTOR_UNAVAILABLE: Mentor is currently not accepting new mentees'
            USING ERRCODE = 'P0005';
    END IF;

    -- Enforce max_active_mentees capacity
    SELECT COUNT(DISTINCT student_id) INTO v_active_mentees
    FROM public.mentorship_sessions
    WHERE mentor_id = v_mentor.id 
      AND status IN ('SCHEDULED', 'CONFIRMED', 'IN_PROGRESS');

    IF v_active_mentees >= v_mentor.max_active_mentees AND NOT EXISTS (
        SELECT 1 FROM public.mentorship_sessions 
        WHERE mentor_id = v_mentor.id 
          AND student_id = v_caller_id 
          AND status IN ('SCHEDULED', 'CONFIRMED', 'IN_PROGRESS')
    ) THEN
        RAISE EXCEPTION 'MENTOR_CAPACITY_EXCEEDED: Mentor has reached maximum active mentees capacity'
            USING ERRCODE = 'P0005';
    END IF;

    -- 4. Calculate availability in mentor's configured local timezone
    SELECT COALESCE(NULLIF(u.timezone, ''), 'Asia/Kolkata') INTO v_mentor_tz
    FROM public.users u 
    WHERE u.id = v_mentor.user_id;

    v_local_start := p_session_start AT TIME ZONE v_mentor_tz;
    v_local_end := v_session_end AT TIME ZONE v_mentor_tz;

    IF v_local_end::DATE > v_local_start::DATE THEN
        RAISE EXCEPTION 'SESSION_SPANS_MIDNIGHT: Sessions cannot cross midnight in mentor local timezone'
            USING ERRCODE = 'P0006';
    END IF;

    v_day_of_week := EXTRACT(DOW FROM v_local_start)::INT;
    v_start_time := v_local_start::TIME;
    v_end_time := v_local_end::TIME;

    SELECT EXISTS (
        SELECT 1 FROM public.mentor_availabilities
        WHERE mentor_id = v_request.mentor_id
          AND day_of_week = v_day_of_week
          AND is_active = TRUE
          AND start_time <= v_start_time
          AND end_time >= v_end_time
    ) INTO v_slot_valid;

    IF NOT v_slot_valid THEN
        RAISE EXCEPTION 'SLOT_NOT_IN_AVAILABILITY: Selected slot falls outside mentor configured availability window in timezone %', v_mentor_tz
            USING ERRCODE = 'P0006';
    END IF;

    -- 5. Insert session row; GiST exclusion constraints enforce non-overlap & 15-minute mentor buffer
    INSERT INTO public.mentorship_sessions (
        mentorship_request_id,
        mentor_id,
        student_id,
        scheduled_start_at,
        scheduled_end_at,
        status
    ) VALUES (
        v_request.id,
        v_request.mentor_id,
        v_caller_id,
        p_session_start,
        v_session_end,
        'SCHEDULED'
    ) RETURNING id INTO v_new_session_id;

    -- 6. Transition mentorship request to SCHEDULED
    UPDATE public.mentorship_requests 
    SET status = 'SCHEDULED' 
    WHERE id = v_request.id;

    -- 7. Append audit history record
    INSERT INTO public.session_status_history (
        session_id,
        previous_status,
        new_status,
        changed_by_user_id,
        reason
    ) VALUES (
        v_new_session_id,
        NULL,
        'SCHEDULED',
        v_caller_id,
        'Session scheduled and 15-minute mentor buffer reserved'
    );

    RETURN v_new_session_id;
EXCEPTION
    WHEN exclusion_violation THEN
        RAISE EXCEPTION 'SCHEDULE_COLLISION: Selected session conflicts with an existing session or 15-minute buffer'
            USING ERRCODE = '23P01';
END;
$$;

REVOKE ALL ON FUNCTION public.book_mentorship_session(UUID, TIMESTAMPTZ) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.book_mentorship_session(UUID, TIMESTAMPTZ) TO authenticated;

-- 4. Secure Session Cancellation RPC
CREATE OR REPLACE FUNCTION public.cancel_mentorship_session(
    p_session_id UUID,
    p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_session RECORD;
    v_is_student BOOLEAN;
    v_is_mentor BOOLEAN;
    v_is_admin BOOLEAN;
    v_new_status public.session_status;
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
        RAISE EXCEPTION 'UNAUTHORIZED: Only participants or admin can cancel a session' USING ERRCODE = '42501';
    END IF;

    IF v_session.status IN ('COMPLETED', 'CANCELLED_BY_STUDENT', 'CANCELLED_BY_MENTOR', 'NO_SHOW') THEN
        RAISE EXCEPTION 'TERMINAL_SESSION_LOCKED: Cannot cancel session in terminal status %', v_session.status 
            USING ERRCODE = 'P0003';
    END IF;

    IF v_is_student THEN
        v_new_status := 'CANCELLED_BY_STUDENT';
    ELSE
        v_new_status := 'CANCELLED_BY_MENTOR';
    END IF;

    -- Update session status (the trg_guard_mentorship_sessions trigger validates 24h reason and logs history)
    UPDATE public.mentorship_sessions 
    SET status = v_new_status,
        cancellation_reason = p_reason,
        updated_at = NOW()
    WHERE id = p_session_id;

    -- Update parent request status
    IF v_session.mentorship_request_id IS NOT NULL THEN
        UPDATE public.mentorship_requests
        SET status = 'CANCELLED'
        WHERE id = v_session.mentorship_request_id;
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_mentorship_session(UUID, TEXT) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.cancel_mentorship_session(UUID, TEXT) TO authenticated;

-- 5. Controlled Session Completion RPC
CREATE OR REPLACE FUNCTION public.complete_mentorship_session(p_session_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_session RECORD;
    v_is_student BOOLEAN;
    v_is_mentor BOOLEAN;
    v_is_admin BOOLEAN;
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
        RAISE EXCEPTION 'UNAUTHORIZED: Only participants or admin can complete a session' USING ERRCODE = '42501';
    END IF;

    IF v_session.status <> 'SCHEDULED' AND v_session.status <> 'CONFIRMED' AND v_session.status <> 'IN_PROGRESS' THEN
        RAISE EXCEPTION 'INVALID_SESSION_STATE: Only active sessions can be completed' USING ERRCODE = 'P0003';
    END IF;

    -- Ordinary completion strictly requires the scheduled session end for ALL callers (including Admin).
    -- Early completion by an Administrator MUST go through the audited admin_override_session_status() RPC.
    IF NOW() < v_session.scheduled_end_at THEN
        RAISE EXCEPTION 'SESSION_NOT_ENDED: Mentorship sessions cannot be marked COMPLETED before their scheduled end time. For early administrative resolution, use admin_override_session_status.'
            USING ERRCODE = 'P0002';
    END IF;

    UPDATE public.mentorship_sessions 
    SET status = 'COMPLETED',
        updated_at = NOW()
    WHERE id = p_session_id;

    -- Update parent request to COMPLETED
    IF v_session.mentorship_request_id IS NOT NULL THEN
        UPDATE public.mentorship_requests 
        SET status = 'COMPLETED' 
        WHERE id = v_session.mentorship_request_id;
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_mentorship_session(UUID) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.complete_mentorship_session(UUID) TO authenticated;

-- 6. Mentor Session Confirmation RPC
CREATE OR REPLACE FUNCTION public.confirm_mentorship_session(p_session_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_session RECORD;
    v_is_mentor BOOLEAN;
    v_is_admin BOOLEAN;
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

    SELECT EXISTS (
        SELECT 1 FROM public.mentor_profiles mp WHERE mp.id = v_session.mentor_id AND mp.user_id = v_caller_uid
    ) INTO v_is_mentor;
    v_is_admin := app_internal.is_admin(v_caller_uid) AND (auth.jwt()->>'aal' = 'aal2');

    IF NOT (v_is_mentor OR v_is_admin) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Only the mentor or admin can confirm a session' USING ERRCODE = '42501';
    END IF;

    IF v_session.status <> 'SCHEDULED' THEN
        RAISE EXCEPTION 'INVALID_SESSION_STATE: Only SCHEDULED sessions can be confirmed' USING ERRCODE = 'P0003';
    END IF;

    UPDATE public.mentorship_sessions
    SET status = 'CONFIRMED',
        updated_at = NOW()
    WHERE id = p_session_id;
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_mentorship_session(UUID) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.confirm_mentorship_session(UUID) TO authenticated;

-- 7. Audited Administrative Session Status Override RPC
CREATE OR REPLACE FUNCTION public.admin_override_session_status(
    p_session_id UUID,
    p_target_status public.session_status,
    p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_session RECORD;
BEGIN
    IF v_caller_uid IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be signed in' USING ERRCODE = '28000';
    END IF;

    -- Caller must be verified Administrator with AAL2 MFA
    IF NOT (app_internal.is_admin(v_caller_uid) AND (auth.jwt()->>'aal' = 'aal2')) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Overriding session status requires Administrator role with AAL2 MFA'
            USING ERRCODE = '42501';
    END IF;

    -- Mandatory documented reason
    IF p_reason IS NULL OR length(trim(p_reason)) < 5 THEN
        RAISE EXCEPTION 'AUDIT_REASON_REQUIRED: A mandatory documented reason (min 5 characters) is required for admin status override'
            USING ERRCODE = 'P0002';
    END IF;

    SELECT * INTO v_session FROM public.mentorship_sessions WHERE id = p_session_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'SESSION_NOT_FOUND: Mentorship session not found' USING ERRCODE = 'P0002';
    END IF;

    -- Update session status (override reason is propagated to session_status_history via cancellation_reason)
    UPDATE public.mentorship_sessions
    SET status = p_target_status,
        cancellation_reason = p_reason,
        updated_at = NOW()
    WHERE id = p_session_id;

    -- Synchronize parent request if target status is terminal
    IF v_session.mentorship_request_id IS NOT NULL THEN
        IF p_target_status = 'COMPLETED' THEN
            UPDATE public.mentorship_requests SET status = 'COMPLETED' WHERE id = v_session.mentorship_request_id;
        ELSIF p_target_status IN ('CANCELLED_BY_STUDENT', 'CANCELLED_BY_MENTOR', 'NO_SHOW') THEN
            UPDATE public.mentorship_requests SET status = 'CANCELLED' WHERE id = v_session.mentorship_request_id;
        END IF;
    END IF;

    -- Record administrative audit log
    INSERT INTO public.administrative_audit_logs (
        actor_id, action_type, target_entity, target_id, metadata
    ) VALUES (
        v_caller_uid, 'SESSION_STATUS_OVERRIDE', 'mentorship_sessions', p_session_id,
        jsonb_build_object(
            'previous_status', v_session.status,
            'target_status', p_target_status,
            'reason', p_reason
        )
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_override_session_status(UUID, public.session_status, TEXT) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.admin_override_session_status(UUID, public.session_status, TEXT) TO authenticated;
