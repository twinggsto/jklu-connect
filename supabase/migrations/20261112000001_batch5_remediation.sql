-- ============================================================================
-- JKLU CONNECT — Batch 5 Remediation Migration
-- File: supabase/migrations/20261112000001_batch5_remediation.sql
-- Description:
--   1. RLS policy on public.users allowing active users to read peer profiles
--   2. Institutional Student Verification RPC (admin_verify_student_enrolment)
--   3. Mentorship session confirmation & double-booking error standardization
--   4. Notification triggers deep linking & confirmation alerts
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Row Level Security on public.users for peer profiles
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Allow active users read active peer profiles" ON public.users;
CREATE POLICY "Allow active users read active peer profiles"
ON public.users FOR SELECT
TO authenticated
USING (
    app_internal.is_caller_active()
    AND account_status NOT IN ('SUSPENDED', 'DEACTIVATED')
    AND (
        auth.uid() = id
        OR app_internal.is_unblocked_with(auth.uid(), id)
    )
);

-- ----------------------------------------------------------------------------
-- 2. Admin Verify Student Enrolment RPC
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_verify_student_enrolment(
    p_student_id UUID,
    p_decision TEXT,
    p_reason TEXT,
    p_roll_number TEXT DEFAULT NULL,
    p_programme_id UUID DEFAULT NULL,
    p_semester INT DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
    v_student RECORD;
    v_trimmed_reason TEXT := TRIM(COALESCE(p_reason, ''));
    v_decision TEXT := UPPER(TRIM(COALESCE(p_decision, '')));
    v_enrolment RECORD;
    v_programme_id UUID;
    v_cohort_id UUID;
    v_roll_no TEXT;
    v_sem INT;
    v_email_confirmed BOOLEAN := FALSE;
BEGIN
    IF v_admin_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be signed in' USING ERRCODE = '28000';
    END IF;

    -- Verify caller is active Administrator with AAL2 MFA
    IF NOT (app_internal.is_admin(v_admin_id) AND (auth.jwt()->>'aal' = 'aal2')) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Verifying student enrollment requires Administrator role with AAL2 MFA'
            USING ERRCODE = '42501';
    END IF;

    -- Validate decision
    IF v_decision NOT IN ('APPROVE', 'REJECT', 'REQUEST_CORRECTION') THEN
        RAISE EXCEPTION 'INVALID_DECISION: Decision must be APPROVE, REJECT, or REQUEST_CORRECTION'
            USING ERRCODE = '22023';
    END IF;

    -- Validate reason (min 5 characters)
    IF LENGTH(v_trimmed_reason) < 5 THEN
        RAISE EXCEPTION 'REASON_REQUIRED: A documented administrative reason of at least 5 characters is required'
            USING ERRCODE = '22023';
    END IF;

    -- Query target student record
    SELECT * INTO v_student
    FROM public.users
    WHERE id = p_student_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'STUDENT_NOT_FOUND: Student user record not found' USING ERRCODE = 'P0002';
    END IF;

    IF v_student.role <> 'STUDENT' THEN
        RAISE EXCEPTION 'INVALID_USER_ROLE: Target user is not a Student (role: %)', v_student.role
            USING ERRCODE = '22023';
    END IF;

    -- Check email confirmation in user_emails or auth.users
    SELECT EXISTS (
        SELECT 1 FROM public.user_emails
        WHERE user_id = p_student_id AND email = v_student.email AND verified_at IS NOT NULL
    ) INTO v_email_confirmed;

    IF NOT v_email_confirmed THEN
        SELECT (email_confirmed_at IS NOT NULL) INTO v_email_confirmed
        FROM auth.users
        WHERE id = p_student_id;
    END IF;

    IF v_decision = 'APPROVE' THEN
        IF NOT v_email_confirmed THEN
            RAISE EXCEPTION 'EMAIL_NOT_CONFIRMED: Student institutional email must be confirmed before enrollment approval'
                USING ERRCODE = 'P0003';
        END IF;

        -- Find or link student enrolment record
        SELECT * INTO v_enrolment
        FROM public.student_enrolments
        WHERE user_id = p_student_id OR official_email = v_student.email
        LIMIT 1
        FOR UPDATE;

        IF FOUND THEN
            v_roll_no := COALESCE(NULLIF(TRIM(p_roll_number), ''), v_enrolment.roll_number, 'ROSTER-' || substr(p_student_id::text, 1, 8));
            v_programme_id := COALESCE(p_programme_id, v_enrolment.programme_id);
            v_sem := COALESCE(p_semester, v_enrolment.current_semester, 1);

            UPDATE public.student_enrolments
            SET user_id = p_student_id,
                official_email = v_student.email,
                roll_number = v_roll_no,
                programme_id = v_programme_id,
                current_semester = v_sem,
                is_institutionally_verified = TRUE,
                verified_by_admin_id = v_admin_id,
                verified_at = NOW(),
                updated_at = NOW()
            WHERE id = v_enrolment.id;
        ELSE
            -- Select default programme and cohort
            v_programme_id := COALESCE(p_programme_id, '20000000-0000-4000-a000-000000000001');
            SELECT id INTO v_cohort_id
            FROM public.academic_cohorts
            WHERE programme_id = v_programme_id
            ORDER BY expected_graduation_year DESC
            LIMIT 1;

            IF v_cohort_id IS NULL THEN
                v_cohort_id := '40000000-0000-4000-a000-000000000004';
            END IF;

            v_roll_no := COALESCE(NULLIF(TRIM(p_roll_number), ''), 'ROSTER-' || substr(p_student_id::text, 1, 8));
            v_sem := COALESCE(p_semester, 1);

            INSERT INTO public.student_enrolments (
                user_id, official_email, roll_number, cohort_id, programme_id,
                current_semester, enrolment_status, is_institutionally_verified,
                verified_by_admin_id, verified_at, start_date, created_at, updated_at
            ) VALUES (
                p_student_id, v_student.email, v_roll_no, v_cohort_id, v_programme_id,
                v_sem, 'ENROLLED', TRUE,
                v_admin_id, NOW(), CURRENT_DATE, NOW(), NOW()
            );
        END IF;

        -- Transition student user account to ACTIVE
        UPDATE public.users
        SET account_status = 'ACTIVE',
            is_active = TRUE,
            updated_at = NOW()
        WHERE id = p_student_id;

        -- Record lifecycle transition event
        INSERT INTO public.lifecycle_transition_events (
            user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason, actor_id
        ) VALUES (
            p_student_id, 'ENROLMENT_VERIFIED', v_student.account_status, 'ACTIVE',
            v_student.account_status::text, 'ACTIVE', v_trimmed_reason, v_admin_id
        ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;

        -- Record administrative audit log
        INSERT INTO public.administrative_audit_logs (
            actor_id, action_type, target_entity, target_id, metadata
        ) VALUES (
            v_admin_id, 'APPROVE_STUDENT_ENROLMENT', 'users', p_student_id,
            jsonb_build_object(
                'student_email', v_student.email,
                'reason', v_trimmed_reason,
                'roll_number', v_roll_no
            )
        );

        -- Send targeted notification to student
        PERFORM public.internal_create_notification(
            p_student_id,
            'Student Enrollment Verified',
            'Your institutional student enrollment has been officially verified by university administration. Welcome to JKLU CONNECT!',
            '/dashboard'
        );

        RETURN jsonb_build_object(
            'success', true,
            'decision', 'APPROVE',
            'student_id', p_student_id,
            'status', 'ACTIVE'
        );

    ELSIF v_decision = 'REJECT' THEN
        -- Transition user account to DEACTIVATED
        UPDATE public.users
        SET account_status = 'DEACTIVATED',
            is_active = FALSE,
            updated_at = NOW()
        WHERE id = p_student_id;

        -- Record lifecycle transition event
        INSERT INTO public.lifecycle_transition_events (
            user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason, actor_id
        ) VALUES (
            p_student_id, 'ENROLMENT_REJECTED', v_student.account_status, 'DEACTIVATED',
            v_student.account_status::text, 'DEACTIVATED', v_trimmed_reason, v_admin_id
        ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;

        -- Record administrative audit log
        INSERT INTO public.administrative_audit_logs (
            actor_id, action_type, target_entity, target_id, metadata
        ) VALUES (
            v_admin_id, 'REJECT_STUDENT_ENROLMENT', 'users', p_student_id,
            jsonb_build_object('student_email', v_student.email, 'reason', v_trimmed_reason)
        );

        -- Send notification to student
        PERFORM public.internal_create_notification(
            p_student_id,
            'Enrollment Verification Rejected',
            'Your student enrollment verification was rejected: ' || v_trimmed_reason,
            '/profile'
        );

        RETURN jsonb_build_object(
            'success', true,
            'decision', 'REJECT',
            'student_id', p_student_id,
            'status', 'DEACTIVATED'
        );

    ELSIF v_decision = 'REQUEST_CORRECTION' THEN
        -- Record administrative audit log
        INSERT INTO public.administrative_audit_logs (
            actor_id, action_type, target_entity, target_id, metadata
        ) VALUES (
            v_admin_id, 'REQUEST_STUDENT_CORRECTION', 'users', p_student_id,
            jsonb_build_object('student_email', v_student.email, 'reason', v_trimmed_reason)
        );

        -- Send notification to student
        PERFORM public.internal_create_notification(
            p_student_id,
            'Enrollment Correction Requested',
            'University administration requested corrections on your student record: ' || v_trimmed_reason || '. Please update your profile.',
            '/profile'
        );

        RETURN jsonb_build_object(
            'success', true,
            'decision', 'REQUEST_CORRECTION',
            'student_id', p_student_id,
            'status', v_student.account_status
        );
    END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_verify_student_enrolment(UUID, TEXT, TEXT, TEXT, UUID, INT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 3. Mentorship Session Confirmation (Enforce participants only; disallow Admin)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.confirm_mentorship_session(p_session_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_session RECORD;
    v_is_mentor BOOLEAN;
    v_is_student BOOLEAN;
    v_is_admin BOOLEAN;
    v_mentor_user_id UUID;
BEGIN
    IF v_caller_uid IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be signed in' USING ERRCODE = '28000';
    END IF;

    IF NOT app_internal.is_caller_active() THEN
        RAISE EXCEPTION 'ACCOUNT_INACTIVE: Caller account is not active' USING ERRCODE = 'P0001';
    END IF;

    v_is_admin := app_internal.is_admin(v_caller_uid);
    IF v_is_admin THEN
        RAISE EXCEPTION 'ADMIN_FORBIDDEN: Admin cannot confirm mentorship sessions on behalf of participants'
            USING ERRCODE = '42501';
    END IF;

    SELECT * INTO v_session FROM public.mentorship_sessions WHERE id = p_session_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'SESSION_NOT_FOUND: Mentorship session not found' USING ERRCODE = 'P0002';
    END IF;

    v_is_student := (v_caller_uid = v_session.student_id);
    SELECT EXISTS (
        SELECT 1 FROM public.mentor_profiles mp WHERE mp.id = v_session.mentor_id AND mp.user_id = v_caller_uid
    ) INTO v_is_mentor;

    IF NOT (v_is_mentor OR v_is_student) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Only session participants can confirm a session' USING ERRCODE = '42501';
    END IF;

    IF v_session.status <> 'SCHEDULED' THEN
        RAISE EXCEPTION 'INVALID_SESSION_STATE: Only SCHEDULED sessions can be confirmed' USING ERRCODE = 'P0003';
    END IF;

    UPDATE public.mentorship_sessions
    SET status = 'CONFIRMED',
        updated_at = NOW()
    WHERE id = p_session_id;

    -- Notify counterpart participant
    IF v_is_mentor THEN
        PERFORM public.internal_create_notification(
            v_session.student_id,
            'Mentorship Session Confirmed',
            'Your mentor has confirmed your scheduled mentorship session.',
            '/sessions?tab=sessions'
        );
    ELSIF v_is_student THEN
        SELECT user_id INTO v_mentor_user_id FROM public.mentor_profiles WHERE id = v_session.mentor_id;
        IF v_mentor_user_id IS NOT NULL THEN
            PERFORM public.internal_create_notification(
                v_mentor_user_id,
                'Mentorship Session Confirmed',
                'The student has confirmed their attendance for your upcoming session.',
                '/sessions?tab=sessions'
            );
        END IF;
    END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.confirm_mentorship_session(uuid) TO authenticated;

-- ----------------------------------------------------------------------------
-- 4. Standardize Double-Booking Rejection with SLOT_UNAVAILABLE in book_mentorship_session
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.book_mentorship_session(p_request_id uuid, p_session_start timestamp with time zone)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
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
        RAISE EXCEPTION 'SLOT_UNAVAILABLE: This time slot has already been booked. Please choose another time.'
            USING ERRCODE = '23P01';
END;
$$;

GRANT EXECUTE ON FUNCTION public.book_mentorship_session(uuid, timestamp with time zone) TO authenticated;

-- ----------------------------------------------------------------------------
-- 5. Enhanced Notification Triggers Deep Links
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_connection_request_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.status = 'PENDING' THEN
            PERFORM public.internal_create_notification(
                NEW.recipient_id,
                'New Connection Request',
                'You received a new connection request.',
                '/requests?tab=received'
            );
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'ACCEPTED' THEN
            PERFORM public.internal_create_notification(
                NEW.sender_id,
                'Connection Request Accepted',
                'Your connection request was accepted.',
                '/requests?tab=connections'
            );
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_mentorship_request_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_mentor_user_id UUID;
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.status = 'PENDING' THEN
            SELECT user_id INTO v_mentor_user_id 
            FROM public.mentor_profiles 
            WHERE id = NEW.mentor_id;

            IF v_mentor_user_id IS NOT NULL THEN
                PERFORM public.internal_create_notification(
                    v_mentor_user_id,
                    'New Mentorship Request',
                    'You have received a new mentorship request for topic: ' || NEW.topic,
                    '/sessions?tab=requests'
                );
            END IF;
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.status IS DISTINCT FROM NEW.status THEN
            IF NEW.status = 'ACCEPTED' THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Mentorship Request Accepted',
                    'Your mentorship request for topic "' || NEW.topic || '" was accepted.',
                    '/sessions?tab=requests'
                );
            ELSIF NEW.status = 'DECLINED' THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Mentorship Request Declined',
                    'Your mentorship request for topic "' || NEW.topic || '" was declined.',
                    '/sessions?tab=requests'
                );
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_mentorship_session_notifications()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    v_mentor_user_id UUID;
BEGIN
    SELECT user_id INTO v_mentor_user_id
    FROM public.mentor_profiles
    WHERE id = NEW.mentor_id;

    IF (TG_OP = 'INSERT') THEN
        PERFORM public.internal_create_notification(
            NEW.student_id,
            'Mentorship Session Scheduled',
            'Your mentorship session is scheduled for ' || to_char(NEW.scheduled_start_at, 'Mon DD, YYYY at HH24:MI'),
            '/sessions?tab=sessions'
        );
        IF v_mentor_user_id IS NOT NULL THEN
            PERFORM public.internal_create_notification(
                v_mentor_user_id,
                'Mentorship Session Scheduled',
                'You have a mentorship session scheduled for ' || to_char(NEW.scheduled_start_at, 'Mon DD, YYYY at HH24:MI'),
                '/sessions?tab=sessions'
            );
        END IF;
    ELSIF (TG_OP = 'UPDATE') THEN
        IF (OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'CONFIRMED') THEN
            PERFORM public.internal_create_notification(
                NEW.student_id,
                'Mentorship Session Confirmed',
                'Your upcoming mentorship session has been confirmed.',
                '/sessions?tab=sessions'
            );
        ELSIF (OLD.status != 'CANCELLED' AND NEW.status IN ('CANCELLED_BY_STUDENT', 'CANCELLED_BY_MENTOR')) THEN
            PERFORM public.internal_create_notification(
                NEW.student_id,
                'Mentorship Session Cancelled',
                'Your mentorship session scheduled for ' || to_char(NEW.scheduled_start_at, 'Mon DD, YYYY at HH24:MI') || ' has been cancelled.',
                '/sessions?tab=sessions'
            );
            IF v_mentor_user_id IS NOT NULL THEN
                PERFORM public.internal_create_notification(
                    v_mentor_user_id,
                    'Mentorship Session Cancelled',
                    'The mentorship session scheduled for ' || to_char(NEW.scheduled_start_at, 'Mon DD, YYYY at HH24:MI') || ' has been cancelled.',
                    '/sessions?tab=sessions'
                );
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_job_application_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_creator_id UUID;
    v_opp_title VARCHAR(150);
BEGIN
    SELECT creator_id, title INTO v_creator_id, v_opp_title
    FROM public.opportunities
    WHERE id = NEW.opportunity_id;

    IF TG_OP = 'INSERT' THEN
        IF NEW.status = 'SUBMITTED' AND v_creator_id IS NOT NULL THEN
            PERFORM public.internal_create_notification(
                v_creator_id,
                'New Job Application',
                'A new application was submitted for "' || COALESCE(v_opp_title, 'your opportunity') || '".',
                '/careers?tab=applications'
            );
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.status IS DISTINCT FROM NEW.status THEN
            IF NEW.status = 'SHORTLISTED' THEN
                PERFORM public.internal_create_notification(
                    NEW.applicant_id,
                    'Application Shortlisted',
                    'Your application for "' || COALESCE(v_opp_title, 'the opportunity') || '" has been shortlisted!',
                    '/careers?tab=applications'
                );
            ELSIF NEW.status = 'DECLINED' THEN
                PERFORM public.internal_create_notification(
                    NEW.applicant_id,
                    'Application Status Update',
                    'Your application for "' || COALESCE(v_opp_title, 'the opportunity') || '" was declined.',
                    '/careers?tab=applications'
                );
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_referral_request_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_opp_title VARCHAR(150);
BEGIN
    SELECT title INTO v_opp_title
    FROM public.opportunities
    WHERE id = NEW.opportunity_id;

    IF TG_OP = 'INSERT' THEN
        IF NEW.status = 'REQUESTED' THEN
            PERFORM public.internal_create_notification(
                NEW.alumni_id,
                'New Referral Request',
                'A student requested an employee referral for "' || COALESCE(v_opp_title, 'an opportunity') || '".',
                '/careers?tab=referrals'
            );
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.status IS DISTINCT FROM NEW.status THEN
            IF NEW.status = 'REVIEWING' THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Referral In Review',
                    'Your referral request for "' || COALESCE(v_opp_title, 'the opportunity') || '" is being reviewed.',
                    '/careers?tab=referrals'
                );
            ELSIF NEW.status = 'ACCEPTED' THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Referral Request Accepted',
                    'Your referral request for "' || COALESCE(v_opp_title, 'the opportunity') || '" was accepted by the alumni reviewer!',
                    '/careers?tab=referrals'
                );
            ELSIF NEW.status = 'SUBMITTED_TO_EMPLOYER' THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Referral Submitted to Employer',
                    'Your referral for "' || COALESCE(v_opp_title, 'the opportunity') || '" has been forwarded to the employer!',
                    '/careers?tab=referrals'
                );
            ELSIF NEW.status = 'EMPLOYER_ACCEPTED' THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Employer Accepted Referral',
                    'The employer has accepted your referral for "' || COALESCE(v_opp_title, 'the opportunity') || '"!',
                    '/careers?tab=referrals'
                );
            ELSIF NEW.status = 'HIRED' THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Congratulations on Your New Role!',
                    'You were marked as hired for "' || COALESCE(v_opp_title, 'the opportunity') || '"! Best of luck!',
                    '/careers?tab=referrals'
                );
            ELSIF NEW.status = 'DECLINED' THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Referral Request Declined',
                    'Your referral request for "' || COALESCE(v_opp_title, 'the opportunity') || '" was declined.',
                    '/careers?tab=referrals'
                );
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;
