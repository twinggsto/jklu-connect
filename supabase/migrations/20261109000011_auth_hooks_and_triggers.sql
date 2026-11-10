-- ============================================================================
-- JKLU CONNECT — Migration 11: Authentication Lifecycle Hooks & Escalation Guards
-- File: supabase/migrations/20261109000011_auth_hooks_and_triggers.sql
-- Components Created:
--   - app_internal.process_user_email_confirmation (idempotent, server-side verified lifecycle)
--   - public.handle_new_user (auth.users AFTER INSERT trigger)
--   - public.handle_auth_user_confirmed (auth.users AFTER UPDATE OF email_confirmed_at trigger)
--   - public.approve_alumni_verification (atomic, audited admin verification RPC with AAL2)
--   - public.guard_user_protected_columns (anti-tampering trigger for role/status/email/is_active)
-- Invariants:
--   - Role derived strictly from trusted auth raw_app_meta_data->>'app_role'
--   - Student requires institutional @jklu.edu.in email and eligible active enrolment
--     (ENROLLED, BACKLOG, ON_LEAVE) for activation; withdrawn/transferred/ambiguous remain PENDING
--   - Atomic conditional roster linking prevents race conditions and duplicate claim
--   - Normal Alumni remains PENDING_ALUMNI_VERIFICATION until AAL2 Admin approves
--   - Pre-approved demo Alumni honestly audited with actor_id = NULL (system provenance)
--   - All SECURITY DEFINER functions declare explicit SET search_path = ''
--   - Protected-column guard uses reliable trusted system checks, completely eliminating
--     vulnerable session-role checks and blocking administrator self-demotion/self-mutation
-- ============================================================================

-- 1. Secure, Idempotent Lifecycle Function in app_internal
CREATE OR REPLACE FUNCTION app_internal.process_user_email_confirmation(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_auth_email TEXT;
    v_auth_confirmed_at TIMESTAMPTZ;
    v_app_meta JSONB;
    v_app_role public.user_role;
    v_current_status public.account_status;
    v_roster_count INT;
    v_enrolment_id UUID;
    v_linked_count INT;
BEGIN
    -- 1. Derive trusted parameters directly from internal auth record
    SELECT email, email_confirmed_at, raw_app_meta_data 
    INTO v_auth_email, v_auth_confirmed_at, v_app_meta
    FROM auth.users 
    WHERE id = p_user_id;

    IF v_auth_email IS NULL OR v_auth_confirmed_at IS NULL THEN
        RETURN; -- User does not exist or email is not confirmed
    END IF;

    -- 2. Query application record
    SELECT role, account_status INTO v_app_role, v_current_status 
    FROM public.users 
    WHERE id = p_user_id;

    -- 3. Idempotency guard: if already ACTIVE, avoid duplicate processing
    IF v_current_status = 'ACTIVE' THEN
        RETURN;
    END IF;

    -- 4. Route based on verified application role
    IF v_app_role = 'ADMIN' THEN
        UPDATE public.users 
        SET account_status = 'ACTIVE', is_active = TRUE, updated_at = NOW() 
        WHERE id = p_user_id;

        INSERT INTO public.lifecycle_transition_events (
            user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason
        ) VALUES (
            p_user_id, 'EMAIL_CONFIRMED', v_current_status, 'ACTIVE', 
            COALESCE(v_current_status::text, 'PENDING_EMAIL_VERIFICATION'), 'ACTIVE', 'ADMIN_PROVISIONED_CONFIRMED'
        ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;

    ELSIF v_app_role = 'ALUMNI' THEN
        -- Check for explicit trusted operator demo pre-approval flag
        IF (v_app_meta->>'is_demo_preapproved') = 'true' THEN
            UPDATE public.users 
            SET account_status = 'ACTIVE', is_active = TRUE, updated_at = NOW() 
            WHERE id = p_user_id;

            INSERT INTO public.lifecycle_transition_events (
                user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason
            ) VALUES (
                p_user_id, 'EMAIL_CONFIRMED', v_current_status, 'ACTIVE', 
                COALESCE(v_current_status::text, 'PENDING_EMAIL_VERIFICATION'), 'ACTIVE', 'ALUMNI_DEMO_PREAPPROVED'
            ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;

            -- Audit log records system provisioning with honest provenance (actor_id = NULL)
            INSERT INTO public.administrative_audit_logs (
                actor_id, action_type, target_entity, target_id, metadata
            ) VALUES (
                NULL, 'DEMO_ALUMNI_PREAPPROVED', 'users', p_user_id, 
                jsonb_build_object('system_action', true, 'provenance', 'OPERATOR_DEMO_PREAPPROVED')
            );
        ELSE
            -- Normal Alumni Registration: Email confirmation retains PENDING_ALUMNI_VERIFICATION
            UPDATE public.users 
            SET account_status = 'PENDING_ALUMNI_VERIFICATION', is_active = FALSE, updated_at = NOW() 
            WHERE id = p_user_id;

            INSERT INTO public.lifecycle_transition_events (
                user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason
            ) VALUES (
                p_user_id, 'EMAIL_CONFIRMED', v_current_status, 'PENDING_ALUMNI_VERIFICATION', 
                COALESCE(v_current_status::text, 'PENDING_EMAIL_VERIFICATION'), 'PENDING_ALUMNI_VERIFICATION', 'ALUMNI_EMAIL_CONFIRMED_AWAITING_REVIEW'
            ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;
        END IF;

    ELSE -- STUDENT role
        -- Invariant: Student activation strictly requires @jklu.edu.in institutional email domain
        IF v_auth_email NOT LIKE '%@jklu.edu.in' THEN
            UPDATE public.users 
            SET account_status = 'PENDING_ENROLMENT_VERIFICATION', is_active = FALSE, updated_at = NOW() 
            WHERE id = p_user_id;

            INSERT INTO public.lifecycle_transition_events (
                user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason
            ) VALUES (
                p_user_id, 'EMAIL_CONFIRMED', v_current_status, 'PENDING_ENROLMENT_VERIFICATION', 
                COALESCE(v_current_status::text, 'PENDING_EMAIL_VERIFICATION'), 'PENDING_ENROLMENT_VERIFICATION', 'NON_INSTITUTIONAL_EMAIL_STUDENT'
            ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;
            RETURN;
        END IF;

        -- Invariant: Roster matching strictly matches eligible non-withdrawn enrolments.
        -- Includes active students (ENROLLED, BACKLOG, ON_LEAVE) as well as previously completed
        -- students (COMPLETED) if an authoritative completion_records entry exists.
        SELECT COUNT(*) INTO v_roster_count
        FROM public.student_enrolments se
        WHERE se.official_email = v_auth_email 
          AND se.user_id IS NULL 
          AND (
              se.enrolment_status IN ('ENROLLED', 'BACKLOG', 'ON_LEAVE')
              OR (
                  se.enrolment_status = 'COMPLETED'
                  AND EXISTS (
                      SELECT 1 FROM public.completion_records cr 
                      WHERE cr.enrolment_id = se.id
                  )
              )
          );

        IF v_roster_count = 1 THEN
            -- Select and lock candidate enrolment row
            SELECT se.id INTO v_enrolment_id
            FROM public.student_enrolments se
            WHERE se.official_email = v_auth_email 
              AND se.user_id IS NULL 
              AND (
                  se.enrolment_status IN ('ENROLLED', 'BACKLOG', 'ON_LEAVE')
                  OR (
                      se.enrolment_status = 'COMPLETED'
                      AND EXISTS (
                          SELECT 1 FROM public.completion_records cr 
                          WHERE cr.enrolment_id = se.id
                      )
                  )
              )
            FOR UPDATE;

            -- Atomic conditional link
            UPDATE public.student_enrolments 
            SET user_id = p_user_id, 
                is_institutionally_verified = TRUE, 
                verified_at = NOW(), 
                updated_at = NOW()
            WHERE id = v_enrolment_id 
              AND user_id IS NULL;

            GET DIAGNOSTICS v_linked_count = ROW_COUNT;

            IF v_linked_count = 1 THEN
                -- Check if student already graduated (authoritative completion record exists)
                IF EXISTS (
                    SELECT 1 FROM public.completion_records cr 
                    WHERE cr.enrolment_id = v_enrolment_id
                ) THEN
                    -- Authoritative completion record converts user to ALUMNI
                    UPDATE public.users 
                    SET role = 'ALUMNI',
                        account_status = 'ACTIVE', 
                        is_active = TRUE, 
                        updated_at = NOW() 
                    WHERE id = p_user_id;

                    INSERT INTO public.lifecycle_transition_events (
                        user_id, event_type, previous_role, new_role, previous_status, new_status,
                        from_status, to_status, trigger_reason
                    ) VALUES (
                        p_user_id, 'GRADUATION_CONVERTED', 'STUDENT', 'ALUMNI',
                        v_current_status, 'ACTIVE', 
                        COALESCE(v_current_status::text, 'PENDING_EMAIL_VERIFICATION'), 'ACTIVE', 
                        'ROSTER_MATCHED_WITH_EXISTING_COMPLETION'
                    ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;
                ELSE
                    -- Standard active student activation
                    UPDATE public.users 
                    SET account_status = 'ACTIVE', 
                        is_active = TRUE, 
                        updated_at = NOW() 
                    WHERE id = p_user_id;

                    INSERT INTO public.lifecycle_transition_events (
                        user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason
                    ) VALUES (
                        p_user_id, 'ENROLMENT_LINKED', v_current_status, 'ACTIVE', 
                        COALESCE(v_current_status::text, 'PENDING_EMAIL_VERIFICATION'), 'ACTIVE', 
                        'EMAIL_CONFIRMED_AND_ROSTER_MATCHED'
                    ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;
                END IF;
            ELSE
                UPDATE public.users 
                SET account_status = 'PENDING_ENROLMENT_VERIFICATION', is_active = FALSE, updated_at = NOW() 
                WHERE id = p_user_id;

                INSERT INTO public.lifecycle_transition_events (
                    user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason
                ) VALUES (
                    p_user_id, 'EMAIL_CONFIRMED', v_current_status, 'PENDING_ENROLMENT_VERIFICATION', 
                    COALESCE(v_current_status::text, 'PENDING_EMAIL_VERIFICATION'), 'PENDING_ENROLMENT_VERIFICATION', 
                    'ROSTER_LINK_RACE_CONDITION'
                ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;
            END IF;

        ELSIF v_roster_count > 1 THEN
            -- Ambiguous multiple matches: hold in PENDING for administrative manual resolution
            UPDATE public.users 
            SET account_status = 'PENDING_ENROLMENT_VERIFICATION', is_active = FALSE, updated_at = NOW() 
            WHERE id = p_user_id;

            INSERT INTO public.lifecycle_transition_events (
                user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason
            ) VALUES (
                p_user_id, 'EMAIL_CONFIRMED', v_current_status, 'PENDING_ENROLMENT_VERIFICATION', 
                COALESCE(v_current_status::text, 'PENDING_EMAIL_VERIFICATION'), 'PENDING_ENROLMENT_VERIFICATION', 
                'AMBIGUOUS_ROSTER_DUPLICATE_RECORDS'
            ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;
        ELSE
            -- No eligible enrolment found (withdrawn, transferred, or unlisted)
            UPDATE public.users 
            SET account_status = 'PENDING_ENROLMENT_VERIFICATION', is_active = FALSE, updated_at = NOW() 
            WHERE id = p_user_id;

            INSERT INTO public.lifecycle_transition_events (
                user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason
            ) VALUES (
                p_user_id, 'EMAIL_CONFIRMED', v_current_status, 'PENDING_ENROLMENT_VERIFICATION', 
                COALESCE(v_current_status::text, 'PENDING_EMAIL_VERIFICATION'), 'PENDING_ENROLMENT_VERIFICATION', 
                'EMAIL_CONFIRMED_UNMATCHED_ROSTER'
            ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;
        END IF;
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION app_internal.process_user_email_confirmation(UUID) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION app_internal.process_user_email_confirmation(UUID) TO postgres;

-- 2. Auth Trigger: handle_new_user on AFTER INSERT ON auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_role public.user_role;
    v_full_name VARCHAR(150);
BEGIN
    -- Derive role from trusted app_metadata (defaults to STUDENT)
    v_role := COALESCE(NEW.raw_app_meta_data->>'app_role', 'STUDENT')::public.user_role;
    v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));

    -- Insert corresponding public.users record
    INSERT INTO public.users (
        id, role, account_status, full_name, email, is_active, created_at, updated_at
    ) VALUES (
        NEW.id,
        v_role,
        'PENDING_EMAIL_VERIFICATION',
        v_full_name,
        NEW.email,
        FALSE,
        NOW(),
        NOW()
    );

    -- Insert primary user_emails entry
    INSERT INTO public.user_emails (
        user_id, email, is_institutional, is_primary_login, verified_at, created_at
    ) VALUES (
        NEW.id,
        NEW.email,
        (NEW.email LIKE '%@jklu.edu.in'),
        TRUE,
        NEW.email_confirmed_at,
        NOW()
    );

    -- If user is pre-confirmed (e.g. demo provisioning script), execute lifecycle confirmation immediately
    IF NEW.email_confirmed_at IS NOT NULL THEN
        PERFORM app_internal.process_user_email_confirmation(NEW.id);
    END IF;

    RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated, service_role;

-- 3. Auth Trigger: trg_on_auth_user_confirmed on AFTER UPDATE OF email_confirmed_at ON auth.users
CREATE OR REPLACE FUNCTION public.handle_auth_user_confirmed()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL THEN
        PERFORM app_internal.process_user_email_confirmation(NEW.id);

        UPDATE public.user_emails 
        SET verified_at = NEW.email_confirmed_at 
        WHERE user_id = NEW.id AND email = NEW.email;
    END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_on_auth_user_confirmed
    AFTER UPDATE OF email_confirmed_at ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_auth_user_confirmed();

REVOKE ALL ON FUNCTION public.handle_auth_user_confirmed() FROM PUBLIC, anon, authenticated, service_role;

-- 4. Atomic Alumni Approval RPC
CREATE OR REPLACE FUNCTION public.approve_alumni_verification(p_verification_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
    v_verification RECORD;
BEGIN
    IF v_admin_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be authenticated' USING ERRCODE = '28000';
    END IF;

    -- Verify caller is active Administrator with AAL2 MFA
    IF NOT (app_internal.is_admin(v_admin_id) AND (auth.jwt()->>'aal' = 'aal2')) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Approving alumni verification requires Administrator role with AAL2 MFA'
            USING ERRCODE = '42501';
    END IF;

    -- Query target verification record
    SELECT * INTO v_verification 
    FROM public.alumni_verifications 
    WHERE id = p_verification_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'VERIFICATION_NOT_FOUND: Alumni verification record not found' USING ERRCODE = 'P0002';
    END IF;

    IF v_verification.verification_status NOT IN ('SUBMITTED', 'UNDER_REVIEW') THEN
        RAISE EXCEPTION 'INVALID_VERIFICATION_STATE: Verification has already been processed' USING ERRCODE = 'P0003';
    END IF;

    -- Atomic transition: approve verification record
    UPDATE public.alumni_verifications 
    SET verification_status = 'APPROVED',
        admin_reviewer_id = v_admin_id,
        reviewed_at = NOW(),
        updated_at = NOW()
    WHERE id = p_verification_id;

    -- Activate alumni user account
    UPDATE public.users 
    SET account_status = 'ACTIVE',
        is_active = TRUE,
        updated_at = NOW()
    WHERE id = v_verification.user_id;

    -- Log lifecycle transition
    INSERT INTO public.lifecycle_transition_events (
        user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason, actor_id
    ) VALUES (
        v_verification.user_id, 'ALUMNI_VERIFIED', 'PENDING_ALUMNI_VERIFICATION', 'ACTIVE',
        'PENDING_ALUMNI_VERIFICATION', 'ACTIVE', 'ADMIN_APPROVED_VERIFICATION', v_admin_id
    ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;

    -- Record administrative audit log
    INSERT INTO public.administrative_audit_logs (
        actor_id, action_type, target_entity, target_id, metadata
    ) VALUES (
        v_admin_id, 'APPROVE_ALUMNI_VERIFICATION', 'alumni_verifications', p_verification_id,
        jsonb_build_object('alumni_user_id', v_verification.user_id)
    );
END;
$$;

REVOKE ALL ON FUNCTION public.approve_alumni_verification(UUID) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.approve_alumni_verification(UUID) TO authenticated;

-- 5. Anti-Tampering Trigger for Protected Columns on public.users
-- Completely replaces vulnerable role checks with reliable session_user / JWT role detection.
-- Prevents ordinary users from modifying role, account_status, email, or is_active.
-- Prevents administrators from demoting or altering their own role/status.
CREATE OR REPLACE FUNCTION public.guard_user_protected_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_caller_role TEXT := auth.role();
    v_caller_uid UUID := auth.uid();
    v_is_trusted_system BOOLEAN;
BEGIN
    v_is_trusted_system := (v_caller_role IS NULL AND session_user = 'postgres') 
                        OR (v_caller_role = 'service_role');

    IF (OLD.role <> NEW.role 
        OR OLD.account_status <> NEW.account_status 
        OR OLD.email <> NEW.email
        OR OLD.is_active <> NEW.is_active) THEN
        
        IF NOT v_is_trusted_system THEN
            -- Ordinary users cannot modify their own protected identity columns
            IF NOT (app_internal.is_admin(v_caller_uid) AND (auth.jwt()->>'aal' = 'aal2')) THEN
                RAISE EXCEPTION 'UNAUTHORIZED_COLUMN_MUTATION: Modifying role, account_status, email, or is_active requires verified Administrator privilege with AAL2 MFA.' 
                    USING ERRCODE = '42501';
            END IF;

            -- Administrators cannot alter or demote their own role or account status directly
            IF v_caller_uid = OLD.id AND (OLD.role <> NEW.role OR OLD.account_status <> NEW.account_status) THEN
                RAISE EXCEPTION 'SELF_MUTATION_RESTRICTED: Administrators cannot modify their own administrative role or account status.'
                    USING ERRCODE = '42501';
            END IF;
        END IF;
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_guard_user_columns
    BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION public.guard_user_protected_columns();

REVOKE ALL ON FUNCTION public.guard_user_protected_columns() FROM PUBLIC, anon, authenticated, service_role;

-- ============================================================================
-- 6. Comprehensive app_internal Schema & Function Privilege Hardening
-- ============================================================================
-- Ensure PUBLIC, anon, and service_role retain ZERO privileges in app_internal
REVOKE ALL ON SCHEMA app_internal FROM PUBLIC, anon, service_role;
GRANT USAGE ON SCHEMA app_internal TO authenticated, postgres;

-- Revoke all function execution from PUBLIC, anon, authenticated, and service_role across app_internal
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app_internal FROM PUBLIC, anon, authenticated, service_role;

-- Global default privilege revocation for the migration function-creation role (postgres)
-- (PostgreSQL global defaults grant EXECUTE to PUBLIC; schema-specific revokes cannot remove privileges inherited from global defaults)
ALTER DEFAULT PRIVILEGES FOR ROLE postgres REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- Revoke Supabase public-schema default function grants from API roles
-- Ensures future functions created by postgres in public do not automatically receive API-role execution privileges
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated, service_role;

-- Revoke app_internal default function grants from API roles
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA app_internal REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated, service_role;

-- Grant authenticated execution strictly to RLS helper functions actually referenced by authenticated policies
GRANT EXECUTE ON FUNCTION app_internal.is_admin(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION app_internal.is_unblocked_with(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION app_internal.is_caller_active() TO authenticated;

-- Ensure migration owner postgres retains execution on all internal functions
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA app_internal TO postgres;

-- Strictly revoke direct execution on internal lifecycle function from all API roles
REVOKE ALL ON FUNCTION app_internal.process_user_email_confirmation(UUID) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION app_internal.process_user_email_confirmation(UUID) TO postgres;

-- ============================================================================
-- 7. Explicit Revocations on Public Trigger Functions
-- ============================================================================
-- Table triggers run under trigger owner / system authority; client roles must have zero direct EXECUTE
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.handle_auth_user_confirmed() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.guard_user_protected_columns() FROM PUBLIC, anon, authenticated, service_role;
