-- ============================================================================
-- JKLU CONNECT — Migration 13: Admin Management, Suspension & Metrics RPCs
-- File: supabase/migrations/20261109000013_admin_management_rpcs.sql
-- Components Created:
--   - ALTER TYPE lifecycle_event_type ADD VALUE 'ACCOUNT_REINSTATED'
--   - public.admin_suspend_account (atomic account suspension with AAL2, audit log, & last-admin defense)
--   - public.admin_reinstate_account (atomic account reinstatement with AAL2, verification check, & audit log)
--   - public.reject_alumni_verification (atomic alumni rejection with AAL2 & documented reason)
--   - public.get_admin_dashboard_metrics (real-time platform operational metrics with AAL2)
-- Invariants:
--   - All administrative actions require app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2')
--   - Accidental self-suspension is strictly prevented
--   - Accidental suspension of the last active administrator is strictly prevented
--   - Sensitive account status changes require documented reason >= 5 characters
--   - All administrative mutations produce immutable records in public.administrative_audit_logs
-- ============================================================================

-- 1. Extend lifecycle_event_type enum
ALTER TYPE lifecycle_event_type ADD VALUE IF NOT EXISTS 'ACCOUNT_REINSTATED';

-- 2. Atomic Account Suspension RPC (Contract 25)
CREATE OR REPLACE FUNCTION public.admin_suspend_account(
    p_user_id UUID,
    p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
    v_target RECORD;
    v_admin_count INT;
    v_trimmed_reason TEXT := TRIM(COALESCE(p_reason, ''));
BEGIN
    IF v_admin_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be signed in' USING ERRCODE = '28000';
    END IF;

    -- Verify caller is active Administrator with AAL2 MFA
    IF NOT (app_internal.is_admin(v_admin_id) AND (auth.jwt()->>'aal' = 'aal2')) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Suspending user accounts requires Administrator role with AAL2 MFA'
            USING ERRCODE = '42501';
    END IF;

    -- Validate reason length (min 5 characters)
    IF LENGTH(v_trimmed_reason) < 5 THEN
        RAISE EXCEPTION 'REASON_REQUIRED: A documented reason of at least 5 characters is required'
            USING ERRCODE = '22023';
    END IF;

    -- Query target user with row lock
    SELECT * INTO v_target
    FROM public.users
    WHERE id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'USER_NOT_FOUND: User does not exist' USING ERRCODE = 'P0002';
    END IF;

    -- Prevent self-suspension
    IF v_admin_id = p_user_id THEN
        RAISE EXCEPTION 'SELF_SUSPENSION_PREVENTED: Administrators cannot suspend their own account'
            USING ERRCODE = '42501';
    END IF;

    -- If target is an Admin, ensure target is not the last active administrator
    IF v_target.role = 'ADMIN' THEN
        SELECT COUNT(*) INTO v_admin_count
        FROM public.users
        WHERE role = 'ADMIN' 
          AND account_status = 'ACTIVE' 
          AND is_active = TRUE;

        IF v_admin_count <= 1 AND v_target.account_status = 'ACTIVE' THEN
            RAISE EXCEPTION 'CANNOT_SUSPEND_LAST_ADMIN: Cannot suspend the last active administrator'
                USING ERRCODE = '55000';
        END IF;
    END IF;

    -- Check if already suspended
    IF v_target.account_status = 'SUSPENDED' THEN
        RAISE EXCEPTION 'ALREADY_SUSPENDED: User account is already suspended'
            USING ERRCODE = 'P0003';
    END IF;

    -- Update target user to SUSPENDED
    UPDATE public.users
    SET account_status = 'SUSPENDED',
        is_active = FALSE,
        updated_at = NOW()
    WHERE id = p_user_id;

    -- Record lifecycle transition
    INSERT INTO public.lifecycle_transition_events (
        user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason, actor_id
    ) VALUES (
        p_user_id, 'ACCOUNT_SUSPENDED', v_target.account_status, 'SUSPENDED',
        v_target.account_status, 'SUSPENDED', v_trimmed_reason, v_admin_id
    ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;

    -- Record administrative audit log
    INSERT INTO public.administrative_audit_logs (
        actor_id, action_type, target_entity, target_id, metadata
    ) VALUES (
        v_admin_id, 'SUSPEND_USER_ACCOUNT', 'users', p_user_id,
        jsonb_build_object(
            'reason', v_trimmed_reason,
            'previous_status', v_target.account_status,
            'target_role', v_target.role,
            'target_email', v_target.email
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'user_id', p_user_id,
        'account_status', 'SUSPENDED'
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_suspend_account(UUID, TEXT) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.admin_suspend_account(UUID, TEXT) TO authenticated;

-- 3. Atomic Account Reinstatement RPC
CREATE OR REPLACE FUNCTION public.admin_reinstate_account(
    p_user_id UUID,
    p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
    v_target RECORD;
    v_trimmed_reason TEXT := TRIM(COALESCE(p_reason, ''));
    v_restored_status public.account_status;
    v_is_active BOOLEAN := TRUE;
    v_has_approved_verif BOOLEAN := FALSE;
    v_has_enrolment BOOLEAN := FALSE;
BEGIN
    IF v_admin_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be signed in' USING ERRCODE = '28000';
    END IF;

    -- Verify caller is active Administrator with AAL2 MFA
    IF NOT (app_internal.is_admin(v_admin_id) AND (auth.jwt()->>'aal' = 'aal2')) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Reinstating user accounts requires Administrator role with AAL2 MFA'
            USING ERRCODE = '42501';
    END IF;

    -- Validate reason length (min 5 characters)
    IF LENGTH(v_trimmed_reason) < 5 THEN
        RAISE EXCEPTION 'REASON_REQUIRED: A documented reason of at least 5 characters is required'
            USING ERRCODE = '22023';
    END IF;

    -- Query target user with row lock
    SELECT * INTO v_target
    FROM public.users
    WHERE id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'USER_NOT_FOUND: User does not exist' USING ERRCODE = 'P0002';
    END IF;

    IF v_target.account_status NOT IN ('SUSPENDED', 'DEACTIVATED') THEN
        RAISE EXCEPTION 'NOT_SUSPENDED: User account is not currently suspended or deactivated'
            USING ERRCODE = 'P0003';
    END IF;

    -- Determine appropriate restored status based on role and verification
    IF v_target.role = 'ADMIN' THEN
        v_restored_status := 'ACTIVE';
        v_is_active := TRUE;
    ELSIF v_target.role = 'ALUMNI' THEN
        SELECT EXISTS (
            SELECT 1 FROM public.alumni_verifications 
            WHERE user_id = p_user_id AND verification_status = 'APPROVED'
        ) INTO v_has_approved_verif;

        IF v_has_approved_verif THEN
            v_restored_status := 'ACTIVE';
            v_is_active := TRUE;
        ELSE
            v_restored_status := 'PENDING_ALUMNI_VERIFICATION';
            v_is_active := FALSE;
        END IF;
    ELSIF v_target.role = 'STUDENT' THEN
        SELECT EXISTS (
            SELECT 1 FROM public.student_enrolments 
            WHERE user_id = p_user_id AND is_institutionally_verified = TRUE
        ) INTO v_has_enrolment;

        IF v_has_enrolment THEN
            v_restored_status := 'ACTIVE';
            v_is_active := TRUE;
        ELSE
            v_restored_status := 'PENDING_ENROLMENT_VERIFICATION';
            v_is_active := FALSE;
        END IF;
    ELSE
        v_restored_status := 'ACTIVE';
        v_is_active := TRUE;
    END IF;

    -- Update target user to restored status
    UPDATE public.users
    SET account_status = v_restored_status,
        is_active = v_is_active,
        updated_at = NOW()
    WHERE id = p_user_id;

    -- Record lifecycle transition
    INSERT INTO public.lifecycle_transition_events (
        user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason, actor_id
    ) VALUES (
        p_user_id, 'ACCOUNT_REINSTATED', v_target.account_status, v_restored_status,
        v_target.account_status, v_restored_status, v_trimmed_reason, v_admin_id
    ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;

    -- Record administrative audit log
    INSERT INTO public.administrative_audit_logs (
        actor_id, action_type, target_entity, target_id, metadata
    ) VALUES (
        v_admin_id, 'REINSTATE_USER_ACCOUNT', 'users', p_user_id,
        jsonb_build_object(
            'reason', v_trimmed_reason,
            'previous_status', v_target.account_status,
            'restored_status', v_restored_status,
            'target_role', v_target.role,
            'target_email', v_target.email
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'user_id', p_user_id,
        'account_status', v_restored_status
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_reinstate_account(UUID, TEXT) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.admin_reinstate_account(UUID, TEXT) TO authenticated;

-- 4. Atomic Alumni Verification Rejection RPC
CREATE OR REPLACE FUNCTION public.reject_alumni_verification(
    p_verification_id UUID,
    p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
    v_verification RECORD;
    v_trimmed_reason TEXT := TRIM(COALESCE(p_reason, ''));
BEGIN
    IF v_admin_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be signed in' USING ERRCODE = '28000';
    END IF;

    -- Verify caller is active Administrator with AAL2 MFA
    IF NOT (app_internal.is_admin(v_admin_id) AND (auth.jwt()->>'aal' = 'aal2')) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Rejecting alumni verification requires Administrator role with AAL2 MFA'
            USING ERRCODE = '42501';
    END IF;

    -- Validate reason (min 5 characters)
    IF LENGTH(v_trimmed_reason) < 5 THEN
        RAISE EXCEPTION 'REJECTION_REASON_REQUIRED: A documented rejection reason of at least 5 characters is required'
            USING ERRCODE = '22023';
    END IF;

    -- Query target verification record
    SELECT * INTO v_verification 
    FROM public.alumni_verifications 
    WHERE id = p_verification_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'VERIFICATION_NOT_FOUND: Alumni verification record not found' USING ERRCODE = 'P0002';
    END IF;

    IF v_verification.verification_status NOT IN ('SUBMITTED', 'UNDER_REVIEW') THEN
        RAISE EXCEPTION 'INVALID_VERIFICATION_STATE: Verification has already been processed' USING ERRCODE = 'P0003';
    END IF;

    -- Atomic transition: reject verification record
    UPDATE public.alumni_verifications 
    SET verification_status = 'REJECTED',
        rejection_reason = v_trimmed_reason,
        admin_reviewer_id = v_admin_id,
        reviewed_at = NOW(),
        updated_at = NOW()
    WHERE id = p_verification_id;

    -- Record administrative audit log
    INSERT INTO public.administrative_audit_logs (
        actor_id, action_type, target_entity, target_id, metadata
    ) VALUES (
        v_admin_id, 'REJECT_ALUMNI_VERIFICATION', 'alumni_verifications', p_verification_id,
        jsonb_build_object(
            'reason', v_trimmed_reason,
            'alumni_user_id', v_verification.user_id,
            'claimed_roll_number', v_verification.claimed_roll_number
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'verification_id', p_verification_id,
        'verification_status', 'REJECTED'
    );
END;
$$;

REVOKE ALL ON FUNCTION public.reject_alumni_verification(UUID, TEXT) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.reject_alumni_verification(UUID, TEXT) TO authenticated;

-- 5. Real-Time Admin Dashboard Metrics Aggregator
CREATE OR REPLACE FUNCTION public.get_admin_dashboard_metrics()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
    v_total_users INT;
    v_student_count INT;
    v_alumni_count INT;
    v_admin_count INT;
    v_active_users INT;
    v_suspended_users INT;
    v_pending_verifications INT;
    v_pending_opportunities INT;
    v_total_opportunities INT;
    v_total_applications INT;
    v_total_referrals INT;
    v_total_sessions INT;
    v_total_audit_events INT;
BEGIN
    IF v_admin_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be signed in' USING ERRCODE = '28000';
    END IF;

    -- Verify caller is active Administrator with AAL2 MFA
    IF NOT (app_internal.is_admin(v_admin_id) AND (auth.jwt()->>'aal' = 'aal2')) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Admin metrics require Administrator role with AAL2 MFA'
            USING ERRCODE = '42501';
    END IF;

    SELECT COUNT(*) INTO v_total_users FROM public.users;
    SELECT COUNT(*) INTO v_student_count FROM public.users WHERE role = 'STUDENT';
    SELECT COUNT(*) INTO v_alumni_count FROM public.users WHERE role = 'ALUMNI';
    SELECT COUNT(*) INTO v_admin_count FROM public.users WHERE role = 'ADMIN';
    SELECT COUNT(*) INTO v_active_users FROM public.users WHERE account_status = 'ACTIVE';
    SELECT COUNT(*) INTO v_suspended_users FROM public.users WHERE account_status = 'SUSPENDED';
    SELECT COUNT(*) INTO v_pending_verifications FROM public.alumni_verifications WHERE verification_status IN ('SUBMITTED', 'UNDER_REVIEW');
    SELECT COUNT(*) INTO v_pending_opportunities FROM public.opportunities WHERE status = 'PENDING_APPROVAL';
    SELECT COUNT(*) INTO v_total_opportunities FROM public.opportunities;
    SELECT COUNT(*) INTO v_total_applications FROM public.job_applications;
    SELECT COUNT(*) INTO v_total_referrals FROM public.referral_requests;
    SELECT COUNT(*) INTO v_total_sessions FROM public.mentorship_sessions;
    SELECT COUNT(*) INTO v_total_audit_events FROM public.administrative_audit_logs;

    RETURN jsonb_build_object(
        'total_users', v_total_users,
        'student_count', v_student_count,
        'alumni_count', v_alumni_count,
        'admin_count', v_admin_count,
        'active_users', v_active_users,
        'suspended_users', v_suspended_users,
        'pending_verifications', v_pending_verifications,
        'pending_opportunities', v_pending_opportunities,
        'total_opportunities', v_total_opportunities,
        'total_applications', v_total_applications,
        'total_referrals', v_total_referrals,
        'total_sessions', v_total_sessions,
        'total_audit_events', v_total_audit_events
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_dashboard_metrics() FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_metrics() TO authenticated;
