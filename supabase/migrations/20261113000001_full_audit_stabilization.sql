-- ============================================================================
-- JKLU CONNECT — Full System Audit & Stabilization Migration
-- Migration: 20261113000001_full_audit_stabilization.sql
-- ============================================================================

-- 1. Fix handle_mentorship_session_notifications to prevent 22P02 enum crash
-- Old code checked: OLD.status != 'CANCELLED'
-- Since session_status does not have 'CANCELLED', only 'CANCELLED_BY_STUDENT'
-- and 'CANCELLED_BY_MENTOR', PostgreSQL threw: invalid input value for enum session_status: "CANCELLED".
CREATE OR REPLACE FUNCTION public.handle_mentorship_session_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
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
        ELSIF (OLD.status NOT IN ('CANCELLED_BY_STUDENT', 'CANCELLED_BY_MENTOR') AND NEW.status IN ('CANCELLED_BY_STUDENT', 'CANCELLED_BY_MENTOR')) THEN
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

-- 2. Hardening: Set explicit search_path on public.get_network_city_distribution()
ALTER FUNCTION public.get_network_city_distribution() SET search_path = 'public', 'pg_temp';

-- 3. Security & Data Privacy: Encapsulate peer profile visibility in app_internal.can_read_peer_profile
-- Enforces legitimate institutional relationship boundaries to prevent bulk email/phone data scraping
-- while preserving seamless relational foreign-key resolution and preventing RLS recursion.
CREATE OR REPLACE FUNCTION app_internal.can_read_peer_profile(p_caller_id UUID, p_target_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $$
BEGIN
    IF p_caller_id IS NULL OR p_target_id IS NULL THEN
        RETURN FALSE;
    END IF;

    -- 1. Same user
    IF p_caller_id = p_target_id THEN
        RETURN TRUE;
    END IF;

    -- 2. Must not be blocked
    IF NOT app_internal.is_unblocked_with(p_caller_id, p_target_id) THEN
        RETURN FALSE;
    END IF;

    -- 3. Mutual connections
    IF EXISTS (
        SELECT 1 FROM public.connections c
        WHERE c.user_one_id = LEAST(p_caller_id, p_target_id)
          AND c.user_two_id = GREATEST(p_caller_id, p_target_id)
    ) THEN
        RETURN TRUE;
    END IF;

    -- 4. Connection requests (pending or historical)
    IF EXISTS (
        SELECT 1 FROM public.connection_requests cr
        WHERE (cr.sender_id = p_caller_id AND cr.recipient_id = p_target_id)
           OR (cr.recipient_id = p_caller_id AND cr.sender_id = p_target_id)
    ) THEN
        RETURN TRUE;
    END IF;

    -- 5. Active mentor offering mentorship
    IF EXISTS (
        SELECT 1 FROM public.mentor_profiles mp
        WHERE mp.user_id = p_target_id
          AND mp.is_accepting_mentees = TRUE
    ) THEN
        RETURN TRUE;
    END IF;

    -- 6. Mentorship sessions
    IF EXISTS (
        SELECT 1 FROM public.mentorship_sessions ms
        JOIN public.mentor_profiles mp ON mp.id = ms.mentor_id
        WHERE (ms.student_id = p_caller_id AND mp.user_id = p_target_id)
           OR (mp.user_id = p_caller_id AND ms.student_id = p_target_id)
    ) THEN
        RETURN TRUE;
    END IF;

    -- 6. Mentorship requests
    IF EXISTS (
        SELECT 1 FROM public.mentorship_requests mr
        JOIN public.mentor_profiles mp ON mp.id = mr.mentor_id
        WHERE (mr.student_id = p_caller_id AND mp.user_id = p_target_id)
           OR (mp.user_id = p_caller_id AND mr.student_id = p_target_id)
    ) THEN
        RETURN TRUE;
    END IF;

    -- 7. Published opportunity creator
    IF EXISTS (
        SELECT 1 FROM public.opportunities o
        WHERE o.creator_id = p_target_id
          AND o.status = 'APPROVED_PUBLISHED'
    ) THEN
        RETURN TRUE;
    END IF;

    -- 8. Job applications
    IF EXISTS (
        SELECT 1 FROM public.job_applications ja
        JOIN public.opportunities o ON o.id = ja.opportunity_id
        WHERE (ja.applicant_id = p_target_id AND o.creator_id = p_caller_id)
           OR (ja.applicant_id = p_caller_id AND o.creator_id = p_target_id)
    ) THEN
        RETURN TRUE;
    END IF;

    -- 9. Referral requests
    IF EXISTS (
        SELECT 1 FROM public.referral_requests rr
        WHERE (rr.student_id = p_caller_id AND rr.alumni_id = p_target_id)
           OR (rr.alumni_id = p_caller_id AND rr.student_id = p_target_id)
    ) THEN
        RETURN TRUE;
    END IF;

    RETURN FALSE;
END;
$$;

GRANT USAGE ON SCHEMA app_internal TO authenticated;
GRANT EXECUTE ON FUNCTION app_internal.can_read_peer_profile(UUID, UUID) TO authenticated;

ALTER POLICY "Allow active users read active peer profiles"
ON public.users
USING (
    app_internal.is_caller_active()
    AND (account_status <> ALL (ARRAY['SUSPENDED'::public.account_status, 'DEACTIVATED'::public.account_status]))
    AND app_internal.can_read_peer_profile(auth.uid(), id)
);

-- 4. Public Landing Page Metrics RPC
-- Provides aggregated, privacy-safe metrics for public visitor consumption without requiring
-- direct access to public.users table or leaking individual user records.
CREATE OR REPLACE FUNCTION public.get_public_landing_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $$
DECLARE
    v_total_alumni INT;
    v_verified_alumni INT;
    v_active_mentors INT;
    v_ratio_pct INT := 100;
BEGIN
    SELECT COUNT(*) INTO v_total_alumni FROM public.users WHERE role = 'ALUMNI';
    SELECT COUNT(*) INTO v_verified_alumni FROM public.users WHERE role = 'ALUMNI' AND account_status = 'ACTIVE' AND is_active = TRUE;
    SELECT COUNT(*) INTO v_active_mentors FROM public.mentor_profiles mp JOIN public.users u ON u.id = mp.user_id WHERE u.account_status = 'ACTIVE' AND u.is_active = TRUE AND mp.is_accepting_mentees = TRUE;

    IF v_total_alumni > 0 THEN
        v_ratio_pct := ROUND((v_verified_alumni::NUMERIC / v_total_alumni::NUMERIC) * 100);
    END IF;

    RETURN jsonb_build_object(
        'verified_alumni_ratio', v_ratio_pct || '%',
        'total_alumni', v_total_alumni,
        'verified_alumni', v_verified_alumni,
        'active_mentors', v_active_mentors,
        'total_institutes', 3
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_landing_stats() TO anon, authenticated;
