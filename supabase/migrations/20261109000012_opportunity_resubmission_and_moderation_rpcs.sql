-- ============================================================================
-- JKLU CONNECT — Migration 12: Opportunity Resubmission & Moderation RPCs
-- File: supabase/migrations/20261109000012_opportunity_resubmission_and_moderation_rpcs.sql
-- Purpose:
--   - Additive forward-only migration for Milestone 5 (Careers & Referrals).
--   - Implements Contract 20: resubmit_opportunity() for creators to resubmit
--     opportunities after CHANGES_REQUESTED feedback.
--   - Implements Contract 19: moderate_opportunity() for AAL2 Administrators.
--   - Implements Contract 22: request_job_referral() & update_referral_status() RPCs.
--   - Updates app_internal.guard_opportunity_moderation_columns() to allow
--     creator transition from CHANGES_REQUESTED -> PENDING_APPROVAL while
--     maintaining strict creator self-approval prohibition and AAL2 admin controls.
-- ============================================================================

-- 1. Update Guard Trigger Function for Opportunity Moderation Columns
CREATE OR REPLACE FUNCTION app_internal.guard_opportunity_moderation_columns()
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

    IF NOT v_is_trusted_system THEN
        -- 1. Prohibit creator self-approval: creators cannot approve or publish their own opportunities
        IF (v_caller_uid = OLD.creator_id OR NEW.approved_by_admin_id = OLD.creator_id) 
           AND (NEW.status = 'APPROVED_PUBLISHED' OR (OLD.approved_by_admin_id IS NULL AND NEW.approved_by_admin_id IS NOT NULL)) THEN
            RAISE EXCEPTION 'CREATOR_CANNOT_APPROVE_OWN_OPPORTUNITY: Opportunity creators cannot approve or publish their own opportunities'
                USING ERRCODE = '42501';
        END IF;

        -- 2. Immutability of approval metadata: once approved, approval actor and timestamp cannot be altered independently
        IF OLD.status = 'APPROVED_PUBLISHED' AND NEW.status = 'APPROVED_PUBLISHED' THEN
            IF OLD.approved_by_admin_id IS NOT NULL AND NEW.approved_by_admin_id IS DISTINCT FROM OLD.approved_by_admin_id THEN
                RAISE EXCEPTION 'APPROVAL_METADATA_IMMUTABLE: approved_by_admin_id cannot be modified once approved'
                    USING ERRCODE = '42501';
            END IF;
            IF OLD.approved_at IS NOT NULL AND NEW.approved_at IS DISTINCT FROM OLD.approved_at THEN
                RAISE EXCEPTION 'APPROVAL_METADATA_IMMUTABLE: approved_at timestamp cannot be modified once approved'
                    USING ERRCODE = '42501';
            END IF;
        END IF;

        -- 3. Check moderation privileges
        IF (OLD.status <> NEW.status 
            OR OLD.approved_by_admin_id IS DISTINCT FROM NEW.approved_by_admin_id 
            OR OLD.approved_at IS DISTINCT FROM NEW.approved_at
            OR OLD.rejection_reason IS DISTINCT FROM NEW.rejection_reason) THEN
            
            -- Allow creator to close an already published opportunity when filled
            IF v_caller_uid = OLD.creator_id AND OLD.status = 'APPROVED_PUBLISHED' AND NEW.status = 'CLOSED' THEN
                -- Retain existing approval metadata
                NEW.approved_by_admin_id := OLD.approved_by_admin_id;
                NEW.approved_at := OLD.approved_at;

            -- Allow creator to resubmit an opportunity after CHANGES_REQUESTED
            ELSIF v_caller_uid = OLD.creator_id AND OLD.status = 'CHANGES_REQUESTED' AND NEW.status = 'PENDING_APPROVAL' THEN
                -- Clear previous rejection metadata on resubmission
                NEW.approved_by_admin_id := NULL;
                NEW.approved_at := NULL;
                NEW.rejection_reason := NULL;

            ELSE
                -- All other status / moderation changes require an active Administrator with AAL2 MFA
                IF NOT (app_internal.is_admin(v_caller_uid) AND (auth.jwt()->>'aal' = 'aal2')) THEN
                    RAISE EXCEPTION 'UNAUTHORIZED_STATUS_MUTATION: Moderating opportunity status requires Administrator role with AAL2 MFA.'
                        USING ERRCODE = '42501';
                END IF;

                -- Approval Workflow
                IF NEW.status = 'APPROVED_PUBLISHED' AND OLD.status <> 'APPROVED_PUBLISHED' THEN
                    -- Reject attempts to attribute approval to another user
                    IF NEW.approved_by_admin_id IS NOT NULL AND NEW.approved_by_admin_id <> v_caller_uid THEN
                        RAISE EXCEPTION 'APPROVAL_ATTRIBUTION_FORBIDDEN: Cannot attribute opportunity approval to another user'
                            USING ERRCODE = '42501';
                    END IF;

                    -- Reject attempts to supply a fabricated approval timestamp
                    IF NEW.approved_at IS NOT NULL AND abs(extract(epoch from (NEW.approved_at - NOW()))) > 5 THEN
                        RAISE EXCEPTION 'FABRICATED_TIMESTAMP_FORBIDDEN: Client cannot supply a fabricated approval timestamp'
                            USING ERRCODE = '42501';
                    END IF;

                    -- System authority sets approval metadata to authenticated actor and current database time
                    NEW.approved_by_admin_id := v_caller_uid;
                    NEW.approved_at := NOW();
                    NEW.rejection_reason := NULL;

                -- Rejection & Changes Requested Workflow
                ELSIF NEW.status IN ('REJECTED', 'CHANGES_REQUESTED') THEN
                    IF NEW.rejection_reason IS NULL OR length(trim(NEW.rejection_reason)) < 5 THEN
                        RAISE EXCEPTION 'REJECTION_REASON_REQUIRED: A documented rejection reason (min 5 characters) is required when rejecting an opportunity'
                            USING ERRCODE = 'P0002';
                    END IF;
                    NEW.approved_by_admin_id := NULL;
                    NEW.approved_at := NULL;

                -- Other transitions: do not allow supplying approval metadata if not approving
                ELSIF NEW.status <> 'APPROVED_PUBLISHED' AND (NEW.approved_by_admin_id IS NOT NULL OR NEW.approved_at IS NOT NULL) THEN
                    IF OLD.status <> 'APPROVED_PUBLISHED' THEN
                        RAISE EXCEPTION 'APPROVAL_METADATA_FORBIDDEN: Approval metadata can only be set when approving an opportunity'
                            USING ERRCODE = '42501';
                    END IF;
                END IF;
            END IF;
        END IF;
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;

-- 2. RPC: resubmit_opportunity (Contract 20)
CREATE OR REPLACE FUNCTION public.resubmit_opportunity(
    p_opportunity_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_opp RECORD;
    v_result RECORD;
BEGIN
    -- 1. Verify caller authentication and active status
    IF v_caller_uid IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be authenticated' USING ERRCODE = '42501';
    END IF;

    IF NOT app_internal.is_caller_active() THEN
        RAISE EXCEPTION 'ACCOUNT_INACTIVE: Caller account must be active' USING ERRCODE = 'P0001';
    END IF;

    -- 2. Retrieve opportunity
    SELECT * INTO v_opp
    FROM public.opportunities
    WHERE id = p_opportunity_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'OPPORTUNITY_NOT_FOUND: Referenced opportunity does not exist' USING ERRCODE = 'P0002';
    END IF;

    -- 3. Verify creator ownership
    IF v_opp.creator_id <> v_caller_uid THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Only the opportunity creator can resubmit' USING ERRCODE = '42501';
    END IF;

    -- 4. Verify status is strictly CHANGES_REQUESTED
    IF v_opp.status <> 'CHANGES_REQUESTED' THEN
        RAISE EXCEPTION 'INVALID_STATUS: Can only resubmit opportunities in CHANGES_REQUESTED status' USING ERRCODE = 'P0003';
    END IF;

    -- 5. Verify application deadline is in the future
    IF v_opp.application_deadline < CURRENT_DATE THEN
        RAISE EXCEPTION 'DEADLINE_EXPIRED: Cannot resubmit an opportunity with an expired deadline' USING ERRCODE = 'P0004';
    END IF;

    -- 6. Verify required fields are populated
    IF length(trim(COALESCE(v_opp.title, ''))) = 0
       OR length(trim(COALESCE(v_opp.organization, ''))) = 0
       OR length(trim(COALESCE(v_opp.location, ''))) = 0
       OR length(trim(COALESCE(v_opp.description, ''))) = 0
       OR length(trim(COALESCE(v_opp.requirements, ''))) = 0 THEN
        RAISE EXCEPTION 'REQUIRED_FIELDS_MISSING: All required fields must be populated before resubmission' USING ERRCODE = 'P0002';
    END IF;

    -- 7. Update status to PENDING_APPROVAL and clear rejection reason
    UPDATE public.opportunities
    SET status = 'PENDING_APPROVAL',
        rejection_reason = NULL,
        updated_at = NOW()
    WHERE id = p_opportunity_id
    RETURNING * INTO v_result;

    -- 8. Write audit record
    INSERT INTO public.administrative_audit_logs (
        actor_id, action_type, target_entity, target_id, metadata
    ) VALUES (
        v_caller_uid,
        'OPPORTUNITY_RESUBMITTED',
        'OPPORTUNITY',
        p_opportunity_id,
        jsonb_build_object(
            'previous_status', 'CHANGES_REQUESTED',
            'new_status', 'PENDING_APPROVAL',
            'resubmitted_by', v_caller_uid
        )
    );

    RETURN to_jsonb(v_result);
END;
$$;

REVOKE ALL ON FUNCTION public.resubmit_opportunity(UUID) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.resubmit_opportunity(UUID) TO authenticated;

-- 3. RPC: moderate_opportunity (Contract 19)
CREATE OR REPLACE FUNCTION public.moderate_opportunity(
    p_opportunity_id UUID,
    p_decision public.opportunity_status,
    p_moderation_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_opp RECORD;
    v_result RECORD;
BEGIN
    -- 1. Privilege Check: Must be Admin with AAL2 MFA
    IF v_caller_uid IS NULL OR NOT (app_internal.is_admin(v_caller_uid) AND (auth.jwt()->>'aal' = 'aal2')) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Moderating opportunities requires Administrator role with AAL2 MFA'
            USING ERRCODE = '42501';
    END IF;

    -- 2. Retrieve opportunity
    SELECT * INTO v_opp
    FROM public.opportunities
    WHERE id = p_opportunity_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'OPPORTUNITY_NOT_FOUND: Referenced opportunity does not exist' USING ERRCODE = 'P0002';
    END IF;

    -- 3. Prohibit creator self-approval / self-moderation
    IF v_opp.creator_id = v_caller_uid THEN
        RAISE EXCEPTION 'CREATOR_CANNOT_APPROVE_OWN_OPPORTUNITY: Opportunity creators cannot approve or moderate their own opportunities'
            USING ERRCODE = '42501';
    END IF;

    -- 4. Execute decision workflow
    IF p_decision = 'APPROVED_PUBLISHED' THEN
        UPDATE public.opportunities
        SET status = 'APPROVED_PUBLISHED',
            approved_by_admin_id = v_caller_uid,
            approved_at = NOW(),
            rejection_reason = NULL,
            updated_at = NOW()
        WHERE id = p_opportunity_id
        RETURNING * INTO v_result;

    ELSIF p_decision IN ('REJECTED', 'CHANGES_REQUESTED') THEN
        IF p_moderation_notes IS NULL OR length(trim(p_moderation_notes)) < 5 THEN
            RAISE EXCEPTION 'REJECTION_REASON_REQUIRED: A documented rejection reason (min 5 characters) is required when rejecting or requesting changes on an opportunity'
                USING ERRCODE = 'P0002';
        END IF;

        UPDATE public.opportunities
        SET status = p_decision,
            rejection_reason = p_moderation_notes,
            approved_by_admin_id = NULL,
            approved_at = NULL,
            updated_at = NOW()
        WHERE id = p_opportunity_id
        RETURNING * INTO v_result;

    ELSIF p_decision = 'CLOSED' THEN
        UPDATE public.opportunities
        SET status = 'CLOSED',
            updated_at = NOW()
        WHERE id = p_opportunity_id
        RETURNING * INTO v_result;

    ELSE
        RAISE EXCEPTION 'INVALID_DECISION: Moderation decision must be APPROVED_PUBLISHED, CHANGES_REQUESTED, REJECTED, or CLOSED'
            USING ERRCODE = 'P0003';
    END IF;

    -- 5. Write audit record
    INSERT INTO public.administrative_audit_logs (
        actor_id, action_type, target_entity, target_id, metadata
    ) VALUES (
        v_caller_uid,
        'OPPORTUNITY_MODERATED',
        'OPPORTUNITY',
        p_opportunity_id,
        jsonb_build_object(
            'decision', p_decision,
            'notes', p_moderation_notes,
            'moderated_by', v_caller_uid
        )
    );

    RETURN to_jsonb(v_result);
END;
$$;

REVOKE ALL ON FUNCTION public.moderate_opportunity(UUID, public.opportunity_status, TEXT) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.moderate_opportunity(UUID, public.opportunity_status, TEXT) TO authenticated;

-- 4. RPC: request_job_referral (Contract 22)
CREATE OR REPLACE FUNCTION public.request_job_referral(
    p_opportunity_id UUID,
    p_alumni_id UUID,
    p_resume_storage_path TEXT,
    p_statement_of_purpose TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_new_referral RECORD;
BEGIN
    -- 1. Validate authentication
    IF v_caller_uid IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be authenticated' USING ERRCODE = '42501';
    END IF;

    -- 2. Insert into referral_requests (delegates validation and locking to guard_referral_request_creation trigger)
    INSERT INTO public.referral_requests (
        opportunity_id,
        student_id,
        alumni_id,
        resume_storage_path,
        statement_of_purpose,
        status
    ) VALUES (
        p_opportunity_id,
        v_caller_uid,
        p_alumni_id,
        p_resume_storage_path,
        p_statement_of_purpose,
        'REQUESTED'
    )
    RETURNING * INTO v_new_referral;

    RETURN to_jsonb(v_new_referral);
END;
$$;

REVOKE ALL ON FUNCTION public.request_job_referral(UUID, UUID, TEXT, TEXT) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.request_job_referral(UUID, UUID, TEXT, TEXT) TO authenticated;

-- 5. RPC: update_referral_status (Contract 22)
CREATE OR REPLACE FUNCTION public.update_referral_status(
    p_referral_id UUID,
    p_new_status public.referral_status,
    p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_caller_uid UUID := auth.uid();
    v_updated_referral RECORD;
BEGIN
    -- 1. Validate authentication
    IF v_caller_uid IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be authenticated' USING ERRCODE = '42501';
    END IF;

    -- 2. Update referral_requests (delegates state machine and permanent lock enforcement to guard_referral_request_transitions trigger)
    UPDATE public.referral_requests
    SET status = p_new_status,
        public_response_note = COALESCE(p_notes, public_response_note),
        updated_at = NOW()
    WHERE id = p_referral_id
    RETURNING * INTO v_updated_referral;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'REFERRAL_NOT_FOUND: Referenced referral request does not exist' USING ERRCODE = 'P0002';
    END IF;

    RETURN to_jsonb(v_updated_referral);
END;
$$;

REVOKE ALL ON FUNCTION public.update_referral_status(UUID, public.referral_status, TEXT) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.update_referral_status(UUID, public.referral_status, TEXT) TO authenticated;
