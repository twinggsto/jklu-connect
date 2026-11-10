-- ============================================================================
-- JKLU CONNECT — Migration 07: Career Opportunities & Referrals (Tables 26–29 & Notes)
-- File: supabase/migrations/20261109000007_careers_and_referrals.sql
-- Tables Created:
--   26. public.opportunities
--   27. public.job_applications
--   28. public.referral_requests
--   28B. public.referral_internal_notes (Private Alumni Reviewer Notes)
--   29. public.referral_status_history
-- Invariants:
--   - opportunity_type, opportunity_status, job_application_status, referral_status enums
--   - Opportunities: only active Alumni or AAL2 Admin can create;
--     creators CANNOT approve or publish their own opportunities; moderation requires AAL2 Admin
--   - Job applications: active Student or Alumni applicant only; initial status strictly DRAFT or SUBMITTED;
--     applicants cannot assign reviewer_id; reviewer assignment restricted to owner/admin;
--     opportunity must be APPROVED_PUBLISHED and within deadline; resume path must belong to applicant
--   - Referral requests: active Student applicant, active Alumni reviewer; initial status strictly REQUESTED;
--     opportunity must have referral_available = TRUE; max_referral_slots enforced transactionally with FOR UPDATE
--   - Referral state machine: Alumni transitions strictly enforced (REQUESTED -> REVIEWING -> ACCEPTED
--     -> SUBMITTED_TO_EMPLOYER -> EMPLOYER_ACCEPTED -> HIRED); permanent lock on HIRED;
--     EMPLOYER_ACCEPTED retains referral lock while permitting transition to HIRED
--   - Alumni notes privacy: private reviewer notes stored in dedicated table referral_internal_notes
--     with strict RLS; student-visible history receives only public_response_note
--   - Append-only immutability on referral_status_history
--   - Immediate suspension enforcement: all SELECT branches require active caller status
--   - RLS enabled & forced on all tables; immediate access revocation via app_internal.is_caller_active()
-- ============================================================================

-- 1. Create Cluster Enums
CREATE TYPE opportunity_type AS ENUM (
    'INTERNSHIP', 'FULL_TIME', 'PART_TIME', 'RESEARCH_PROJECT', 'CO_OP'
);

CREATE TYPE opportunity_status AS ENUM (
    'PENDING_APPROVAL', 'APPROVED_PUBLISHED', 'CHANGES_REQUESTED', 'REJECTED', 'CLOSED', 'EXPIRED'
);

CREATE TYPE job_application_status AS ENUM (
    'DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'DECLINED', 'WITHDRAWN', 'CLOSED_EXPIRED'
);

CREATE TYPE referral_status AS ENUM (
    'REQUESTED', 'REVIEWING', 'ACCEPTED', 'SUBMITTED_TO_EMPLOYER', 
    'EMPLOYER_ACCEPTED', 'HIRED', 
    'DECLINED', 'WITHDRAWN', 'REJECTED_BY_EMPLOYER', 'EXPIRED'
);

-- 2. Table 26: opportunities
CREATE TABLE public.opportunities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    title VARCHAR(150) NOT NULL,
    organization VARCHAR(150) NOT NULL,
    location VARCHAR(100) NOT NULL,
    opportunity_type opportunity_type NOT NULL,
    description TEXT NOT NULL,
    requirements TEXT NOT NULL,
    application_deadline DATE NOT NULL,
    external_apply_url VARCHAR(500),
    referral_available BOOLEAN NOT NULL DEFAULT FALSE,
    max_referral_slots INT NOT NULL DEFAULT 5 CHECK (max_referral_slots BETWEEN 0 AND 50),
    status opportunity_status NOT NULL DEFAULT 'PENDING_APPROVAL',
    rejection_reason TEXT,
    approved_by_admin_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_opportunities_status_deadline ON public.opportunities(status, application_deadline);
CREATE INDEX idx_opportunities_creator ON public.opportunities(creator_id);

-- Guard Trigger: Enforce opportunity creation invariants
-- Every newly inserted opportunity must strictly begin in PENDING_APPROVAL.
-- Rejects non-null approved_by_admin_id or approved_at on insert for all creators (Alumni and Admin).
CREATE OR REPLACE FUNCTION app_internal.guard_opportunity_creation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    -- 1. Invariant: Initial status must strictly be PENDING_APPROVAL for all creators
    IF NEW.status <> 'PENDING_APPROVAL' THEN
        RAISE EXCEPTION 'INVALID_INITIAL_STATUS: All new opportunities must begin in PENDING_APPROVAL status'
            USING ERRCODE = 'P0003';
    END IF;

    -- 2. Invariant: Approval columns cannot be set on creation
    IF NEW.approved_by_admin_id IS NOT NULL OR NEW.approved_at IS NOT NULL THEN
        RAISE EXCEPTION 'APPROVAL_METADATA_FORBIDDEN: Newly created opportunities cannot supply approval metadata on creation'
            USING ERRCODE = '42501';
    END IF;

    -- 3. Invariant: Rejection reason cannot be set on creation
    IF NEW.rejection_reason IS NOT NULL THEN
        RAISE EXCEPTION 'REJECTION_REASON_FORBIDDEN: Newly created opportunities cannot supply rejection reason on creation'
            USING ERRCODE = '42501';
    END IF;

    NEW.created_at := NOW();
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_opportunity_insert
    BEFORE INSERT ON public.opportunities
    FOR EACH ROW EXECUTE FUNCTION app_internal.guard_opportunity_creation();

-- Guard Trigger: Restrict status/moderation column modification to Admin with AAL2
-- Enforces:
--   1. Opportunity creators cannot approve, publish, or moderate their own opportunities.
--   2. When approved/published, approved_by_admin_id is set strictly to auth.uid() and approved_at to NOW().
--   3. Client cannot supply fabricated approver ID or timestamp.
--   4. Approval metadata is immutable once approved.
--   5. Rejection workflow requires documented reason.
--   6. Creators can close their own published opportunities when filled.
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
           AND (NEW.status = 'APPROVED_PUBLISHED' OR NEW.approved_by_admin_id IS NOT NULL) THEN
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

                -- Rejection Workflow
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

CREATE TRIGGER trg_guard_opportunity_columns
    BEFORE UPDATE ON public.opportunities
    FOR EACH ROW EXECUTE FUNCTION app_internal.guard_opportunity_moderation_columns();

-- 3. Table 27: job_applications
CREATE TABLE public.job_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE RESTRICT,
    applicant_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    reviewer_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    resume_storage_path VARCHAR(500) NOT NULL,
    cover_note TEXT,
    status job_application_status NOT NULL DEFAULT 'SUBMITTED',
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_active_application_per_user_opp ON public.job_applications(opportunity_id, applicant_id)
    WHERE status IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED');

CREATE INDEX idx_job_apps_opportunity ON public.job_applications(opportunity_id);
CREATE INDEX idx_job_apps_applicant ON public.job_applications(applicant_id);

-- Guard Trigger: Validate job application creation preconditions, initial status, and reviewer assignment
CREATE OR REPLACE FUNCTION app_internal.guard_job_application_creation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_applicant RECORD;
    v_opp RECORD;
BEGIN
    -- 1. Initial status must strictly be DRAFT or SUBMITTED
    IF NEW.status NOT IN ('DRAFT', 'SUBMITTED') THEN
        RAISE EXCEPTION 'INVALID_INITIAL_STATUS: New job applications must begin in DRAFT or SUBMITTED status'
            USING ERRCODE = 'P0003';
    END IF;

    -- 2. Reviewer assignment authorization on creation
    IF NEW.reviewer_id IS NOT NULL THEN
        -- Only opportunity owner or AAL2 Admin inserting application can specify a reviewer
        IF NOT (
            EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = NEW.opportunity_id AND o.creator_id = auth.uid())
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
            OR (auth.role() IS NULL AND session_user = 'postgres')
            OR (auth.role() = 'service_role')
        ) THEN
            RAISE EXCEPTION 'CANNOT_ASSIGN_REVIEWER: Applicants cannot assign a reviewer; reviewers are assigned by the opportunity owner or administrator'
                USING ERRCODE = '42501';
        END IF;

        -- Reviewer eligibility: proposed reviewer must be an active Alumni or Administrator (never a Student)
        IF NOT EXISTS (
            SELECT 1 FROM public.users u
            WHERE u.id = NEW.reviewer_id
              AND u.role IN ('ALUMNI', 'ADMIN')
              AND u.account_status = 'ACTIVE'
              AND u.is_active = TRUE
        ) THEN
            RAISE EXCEPTION 'INELIGIBLE_REVIEWER: Proposed reviewer must be an active Alumni or Administrator'
                USING ERRCODE = '42501';
        END IF;
    END IF;

    -- 3. Validate applicant eligibility
    SELECT role, account_status, is_active INTO v_applicant 
    FROM public.users WHERE id = NEW.applicant_id;

    IF NOT FOUND OR v_applicant.account_status <> 'ACTIVE' OR NOT COALESCE(v_applicant.is_active, FALSE) THEN
        RAISE EXCEPTION 'ACCOUNT_INACTIVE: Applicant account must be active' USING ERRCODE = 'P0001';
    END IF;

    IF v_applicant.role NOT IN ('STUDENT', 'ALUMNI') THEN
        RAISE EXCEPTION 'INELIGIBLE_APPLICANT: Only Students or Alumni can apply for opportunities' 
            USING ERRCODE = '42501';
    END IF;

    -- 4. Validate opportunity status and application deadline
    SELECT status, application_deadline INTO v_opp 
    FROM public.opportunities WHERE id = NEW.opportunity_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'OPPORTUNITY_NOT_FOUND: Referenced opportunity does not exist' USING ERRCODE = 'P0002';
    END IF;

    IF v_opp.status <> 'APPROVED_PUBLISHED' THEN
        RAISE EXCEPTION 'OPPORTUNITY_NOT_PUBLISHED: Applications are only accepted for approved and published opportunities' 
            USING ERRCODE = 'P0003';
    END IF;

    IF v_opp.application_deadline < CURRENT_DATE THEN
        RAISE EXCEPTION 'DEADLINE_EXPIRED: The application deadline for this opportunity has passed' 
            USING ERRCODE = 'P0004';
    END IF;

    -- 5. Ensure resume storage path belongs strictly to the applicant
    IF NEW.resume_storage_path NOT LIKE ('application-resumes/' || NEW.applicant_id::text || '/%')
       AND NEW.resume_storage_path NOT LIKE (NEW.applicant_id::text || '/%') THEN
        RAISE EXCEPTION 'RESUME_PATH_FORBIDDEN: Resume path must reside within the applicant storage directory' 
            USING ERRCODE = '42501';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_job_application_insert
    BEFORE INSERT ON public.job_applications
    FOR EACH ROW EXECUTE FUNCTION app_internal.guard_job_application_creation();

-- Guard Trigger: Enforce job application workflow transitions and identity immutability
CREATE OR REPLACE FUNCTION app_internal.guard_job_application_transitions()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    -- Identities must never be modified
    IF OLD.opportunity_id <> NEW.opportunity_id OR OLD.applicant_id <> NEW.applicant_id THEN
        RAISE EXCEPTION 'CANNOT_MUTATE_IDENTITIES: opportunity_id and applicant_id are immutable'
            USING ERRCODE = '42501';
    END IF;

    -- Created timestamp is immutable
    IF OLD.created_at <> NEW.created_at THEN
        RAISE EXCEPTION 'CANNOT_MUTATE_TIMESTAMP: created_at is immutable'
            USING ERRCODE = '42501';
    END IF;

    -- Reviewer assignment protection: only opportunity creator or Admin with AAL2 can assign/change reviewer
    IF OLD.reviewer_id IS DISTINCT FROM NEW.reviewer_id THEN
        IF NOT (
            EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = OLD.opportunity_id AND o.creator_id = auth.uid())
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        ) THEN
            RAISE EXCEPTION 'UNAUTHORIZED_REVIEWER_ASSIGNMENT: Only the opportunity owner or administrator can assign or change the reviewer'
                USING ERRCODE = '42501';
        END IF;

        -- Reviewer eligibility: proposed reviewer must be an active Alumni or Administrator (never a Student)
        IF NEW.reviewer_id IS NOT NULL THEN
            IF NOT EXISTS (
                SELECT 1 FROM public.users u
                WHERE u.id = NEW.reviewer_id
                  AND u.role IN ('ALUMNI', 'ADMIN')
                  AND u.account_status = 'ACTIVE'
                  AND u.is_active = TRUE
            ) THEN
                RAISE EXCEPTION 'INELIGIBLE_REVIEWER: Proposed reviewer must be an active Alumni or Administrator'
                    USING ERRCODE = '42501';
            END IF;
        END IF;
    END IF;

    -- Terminal states cannot be transitioned
    IF OLD.status IN ('DECLINED', 'WITHDRAWN', 'CLOSED_EXPIRED') AND OLD.status <> NEW.status THEN
        RAISE EXCEPTION 'TERMINAL_APPLICATION_LOCKED: Cannot transition application from terminal status %', OLD.status
            USING ERRCODE = 'P0003';
    END IF;

    -- Applicant privileges
    IF auth.uid() = OLD.applicant_id AND NOT app_internal.is_admin(auth.uid()) THEN
        IF OLD.status = 'DRAFT' THEN
            IF NEW.status NOT IN ('DRAFT', 'SUBMITTED', 'WITHDRAWN') THEN
                RAISE EXCEPTION 'UNAUTHORIZED: Draft application can only be submitted or withdrawn'
                    USING ERRCODE = '42501';
            END IF;
        ELSE
            -- After submission, applicant can ONLY withdraw
            IF NEW.status <> 'WITHDRAWN' AND OLD.status <> NEW.status THEN
                RAISE EXCEPTION 'UNAUTHORIZED: Applicant cannot alter application status once submitted'
                    USING ERRCODE = '42501';
            END IF;
            IF OLD.resume_storage_path <> NEW.resume_storage_path OR OLD.cover_note IS DISTINCT FROM NEW.cover_note THEN
                RAISE EXCEPTION 'CANNOT_MUTATE_SUBMITTED_CONTENT: Resume and cover note cannot be edited after submission'
                    USING ERRCODE = '42501';
            END IF;
        END IF;
    END IF;

    -- Reviewer / Opportunity Creator / Admin privileges
    IF (auth.uid() = OLD.reviewer_id OR EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = OLD.opportunity_id AND o.creator_id = auth.uid()) OR app_internal.is_admin(auth.uid())) AND auth.uid() <> OLD.applicant_id THEN
        IF OLD.status <> NEW.status THEN
            NEW.reviewed_at := NOW();
        END IF;
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_job_applications
    BEFORE UPDATE ON public.job_applications
    FOR EACH ROW EXECUTE FUNCTION app_internal.guard_job_application_transitions();

-- 4. Table 28: referral_requests
CREATE TABLE public.referral_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE RESTRICT,
    student_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    alumni_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    resume_storage_path VARCHAR(500) NOT NULL,
    statement_of_purpose TEXT NOT NULL,
    status referral_status NOT NULL DEFAULT 'REQUESTED',
    public_response_note TEXT,
    responded_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Permanent lock on active and successful states; released only on terminal non-successful outcomes
CREATE UNIQUE INDEX uq_active_referral_per_student_opp ON public.referral_requests(opportunity_id, student_id)
    WHERE status IN ('REQUESTED', 'REVIEWING', 'ACCEPTED', 'SUBMITTED_TO_EMPLOYER', 'EMPLOYER_ACCEPTED', 'HIRED');

CREATE INDEX idx_referrals_opportunity ON public.referral_requests(opportunity_id);
CREATE INDEX idx_referrals_student ON public.referral_requests(student_id);
CREATE INDEX idx_referrals_alumni ON public.referral_requests(alumni_id);

-- Guard Trigger: Validate referral request creation, initial status strictly REQUESTED, and transactional slot capacity
CREATE OR REPLACE FUNCTION app_internal.guard_referral_request_creation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_student RECORD;
    v_alumni RECORD;
    v_opp RECORD;
    v_active_count INT;
BEGIN
    -- 1. Initial status must strictly be REQUESTED
    IF NEW.status <> 'REQUESTED' THEN
        RAISE EXCEPTION 'INVALID_INITIAL_STATUS: New referral requests must begin in REQUESTED status'
            USING ERRCODE = 'P0003';
    END IF;

    -- 2. Validate student applicant
    SELECT role, account_status, is_active INTO v_student FROM public.users WHERE id = NEW.student_id;
    IF NOT FOUND OR v_student.account_status <> 'ACTIVE' OR NOT COALESCE(v_student.is_active, FALSE) THEN
        RAISE EXCEPTION 'ACCOUNT_INACTIVE: Student account must be active' USING ERRCODE = 'P0001';
    END IF;
    IF v_student.role <> 'STUDENT' THEN
        RAISE EXCEPTION 'INELIGIBLE_STUDENT: Referral requests can only be initiated by Students' 
            USING ERRCODE = '42501';
    END IF;

    -- 3. Validate alumni reviewer
    SELECT role, account_status, is_active INTO v_alumni FROM public.users WHERE id = NEW.alumni_id;
    IF NOT FOUND OR v_alumni.account_status <> 'ACTIVE' OR NOT COALESCE(v_alumni.is_active, FALSE) THEN
        RAISE EXCEPTION 'ACCOUNT_INACTIVE: Alumni reviewer account must be active' USING ERRCODE = 'P0001';
    END IF;
    IF v_alumni.role <> 'ALUMNI' THEN
        RAISE EXCEPTION 'INELIGIBLE_ALUMNI: Referral requests must target an Alumni reviewer' 
            USING ERRCODE = '42501';
    END IF;

    -- 4. Lock opportunity row and validate referral availability & capacity
    SELECT status, application_deadline, referral_available, max_referral_slots INTO v_opp 
    FROM public.opportunities 
    WHERE id = NEW.opportunity_id 
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'OPPORTUNITY_NOT_FOUND: Referenced opportunity does not exist' USING ERRCODE = 'P0002';
    END IF;

    IF v_opp.status <> 'APPROVED_PUBLISHED' THEN
        RAISE EXCEPTION 'OPPORTUNITY_NOT_PUBLISHED: Referrals are only available for published opportunities' 
            USING ERRCODE = 'P0003';
    END IF;

    IF v_opp.application_deadline < CURRENT_DATE THEN
        RAISE EXCEPTION 'DEADLINE_EXPIRED: The application deadline for this opportunity has passed' 
            USING ERRCODE = 'P0004';
    END IF;

    IF NOT v_opp.referral_available THEN
        RAISE EXCEPTION 'REFERRALS_NOT_AVAILABLE: Referrals are not offered for this opportunity' 
            USING ERRCODE = 'P0005';
    END IF;

    -- Enforce max_referral_slots transactionally
    SELECT COUNT(*) INTO v_active_count 
    FROM public.referral_requests 
    WHERE opportunity_id = NEW.opportunity_id 
      AND status IN ('REQUESTED', 'REVIEWING', 'ACCEPTED', 'SUBMITTED_TO_EMPLOYER', 'EMPLOYER_ACCEPTED', 'HIRED');

    IF v_active_count >= v_opp.max_referral_slots THEN
        RAISE EXCEPTION 'MAX_REFERRAL_SLOTS_REACHED: Maximum referral slots reached for this opportunity' 
            USING ERRCODE = 'P0005';
    END IF;

    -- 5. Ensure resume storage path belongs strictly to the student applicant
    IF NEW.resume_storage_path NOT LIKE ('application-resumes/' || NEW.student_id::text || '/%')
       AND NEW.resume_storage_path NOT LIKE (NEW.student_id::text || '/%') THEN
        RAISE EXCEPTION 'RESUME_PATH_FORBIDDEN: Resume path must reside within the student storage directory' 
            USING ERRCODE = '42501';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_referral_request_insert
    BEFORE INSERT ON public.referral_requests
    FOR EACH ROW EXECUTE FUNCTION app_internal.guard_referral_request_creation();

-- Guard Trigger: Enforce referral workflow, progression to HIRED, permanent lock invariant, and history logging
CREATE OR REPLACE FUNCTION app_internal.guard_referral_request_transitions()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    -- Identities must never be modified
    IF OLD.opportunity_id <> NEW.opportunity_id OR OLD.student_id <> NEW.student_id OR OLD.alumni_id <> NEW.alumni_id THEN
        RAISE EXCEPTION 'CANNOT_MUTATE_IDENTITIES: opportunity_id, student_id, and alumni_id are immutable'
            USING ERRCODE = '42501';
    END IF;

    -- Created timestamp is immutable
    IF OLD.created_at <> NEW.created_at THEN
        RAISE EXCEPTION 'CANNOT_MUTATE_TIMESTAMP: created_at is immutable'
            USING ERRCODE = '42501';
    END IF;

    -- Permanent Referral Lock Invariant: HIRED status is strictly terminal and permanently locked (applies to ALL actors)
    IF OLD.status = 'HIRED' AND NEW.status <> 'HIRED' THEN
        RAISE EXCEPTION 'HIRED_REFERRAL_LOCKED: Referral in HIRED status is terminal and permanently locked'
            USING ERRCODE = '55000';
    END IF;

    -- Permanent Successful Referral Lock: EMPLOYER_ACCEPTED can ONLY transition to HIRED (applies to ALL actors, including Admins)
    IF OLD.status = 'EMPLOYER_ACCEPTED' AND NEW.status <> 'HIRED' AND NEW.status <> 'EMPLOYER_ACCEPTED' THEN
        RAISE EXCEPTION 'EMPLOYER_ACCEPTED_LOCKED: Successful referral in EMPLOYER_ACCEPTED status is permanently locked and can only progress to HIRED. It cannot be transitioned to %, withdrawn, or rejected.', NEW.status
            USING ERRCODE = '55000';
    END IF;

    -- Unsuccessful terminal states cannot be transitioned
    IF OLD.status IN ('DECLINED', 'WITHDRAWN', 'REJECTED_BY_EMPLOYER', 'EXPIRED') AND OLD.status <> NEW.status THEN
        RAISE EXCEPTION 'TERMINAL_REFERRAL_LOCKED: Closed referral cannot be transitioned from %', OLD.status
            USING ERRCODE = 'P0003';
    END IF;

    -- Student privileges: student can ONLY withdraw, and strictly before successful outcome
    IF auth.uid() = OLD.student_id AND NOT app_internal.is_admin(auth.uid()) THEN
        IF OLD.status IN ('EMPLOYER_ACCEPTED', 'HIRED') THEN
            RAISE EXCEPTION 'WITHDRAWAL_FORBIDDEN: Cannot withdraw a referral that has reached a successful outcome'
                USING ERRCODE = '42501';
        END IF;
        IF NEW.status <> 'WITHDRAWN' AND OLD.status <> NEW.status THEN
            RAISE EXCEPTION 'UNAUTHORIZED: Student can only withdraw a referral request'
                USING ERRCODE = '42501';
        END IF;
    END IF;

    -- Alumni reviewer state machine enforcement: prevents arbitrary jumps; allows progression to HIRED
    IF auth.uid() = OLD.alumni_id AND NOT app_internal.is_admin(auth.uid()) THEN
        IF OLD.status <> NEW.status THEN
            -- Validate permitted transitions
            IF OLD.status = 'REQUESTED' AND NEW.status NOT IN ('REVIEWING', 'DECLINED') THEN
                RAISE EXCEPTION 'INVALID_REFERRAL_TRANSITION: From REQUESTED, reviewer can only move to REVIEWING or DECLINED'
                    USING ERRCODE = 'P0003';
            ELSIF OLD.status = 'REVIEWING' AND NEW.status NOT IN ('ACCEPTED', 'DECLINED') THEN
                RAISE EXCEPTION 'INVALID_REFERRAL_TRANSITION: From REVIEWING, reviewer can only move to ACCEPTED or DECLINED'
                    USING ERRCODE = 'P0003';
            ELSIF OLD.status = 'ACCEPTED' AND NEW.status NOT IN ('SUBMITTED_TO_EMPLOYER', 'DECLINED') THEN
                RAISE EXCEPTION 'INVALID_REFERRAL_TRANSITION: From ACCEPTED, referral can only move to SUBMITTED_TO_EMPLOYER or DECLINED'
                    USING ERRCODE = 'P0003';
            ELSIF OLD.status = 'SUBMITTED_TO_EMPLOYER' AND NEW.status NOT IN ('EMPLOYER_ACCEPTED', 'REJECTED_BY_EMPLOYER') THEN
                RAISE EXCEPTION 'INVALID_REFERRAL_TRANSITION: From SUBMITTED_TO_EMPLOYER, outcome must be EMPLOYER_ACCEPTED or REJECTED_BY_EMPLOYER'
                    USING ERRCODE = 'P0003';
            ELSIF OLD.status = 'EMPLOYER_ACCEPTED' AND NEW.status <> 'HIRED' THEN
                RAISE EXCEPTION 'INVALID_REFERRAL_TRANSITION: From EMPLOYER_ACCEPTED, referral can only progress to HIRED'
                    USING ERRCODE = 'P0003';
            END IF;

            NEW.responded_at := NOW();
        END IF;
    END IF;

    -- Automatically log status transition to referral_status_history with public response note
    IF OLD.status <> NEW.status THEN
        INSERT INTO public.referral_status_history (
            referral_id, previous_status, new_status, changed_by_user_id, notes
        ) VALUES (
            NEW.id, OLD.status, NEW.status, auth.uid(), NEW.public_response_note
        );
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_referral_requests
    BEFORE UPDATE ON public.referral_requests
    FOR EACH ROW EXECUTE FUNCTION app_internal.guard_referral_request_transitions();

-- 5. Dedicated Table 28B: referral_internal_notes (Alumni Private Notes)
CREATE TABLE public.referral_internal_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    referral_id UUID NOT NULL REFERENCES public.referral_requests(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    note_text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_referral_notes_referral ON public.referral_internal_notes(referral_id);

-- 6. Table 29: referral_status_history
CREATE TABLE public.referral_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    referral_id UUID NOT NULL REFERENCES public.referral_requests(id) ON DELETE RESTRICT,
    previous_status referral_status,
    new_status referral_status NOT NULL,
    changed_by_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    notes TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_referral_history_referral ON public.referral_status_history(referral_id);

REVOKE UPDATE, DELETE ON public.referral_status_history FROM PUBLIC, authenticated, anon;

CREATE OR REPLACE FUNCTION app_internal.prevent_referral_history_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    RAISE EXCEPTION 'CANNOT_MUTATE_REFERRAL_HISTORY: referral_status_history is strictly append-only' 
        USING ERRCODE = '55000';
END;
$$;

CREATE TRIGGER trg_referral_history_immutable
    BEFORE UPDATE OR DELETE ON public.referral_status_history
    FOR EACH ROW EXECUTE FUNCTION app_internal.prevent_referral_history_mutation();

-- ============================================================================
-- Row Level Security (RLS) Configuration
-- ============================================================================

ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities FORCE ROW LEVEL SECURITY;

ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications FORCE ROW LEVEL SECURITY;

ALTER TABLE public.referral_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_requests FORCE ROW LEVEL SECURITY;

ALTER TABLE public.referral_internal_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_internal_notes FORCE ROW LEVEL SECURITY;

ALTER TABLE public.referral_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_status_history FORCE ROW LEVEL SECURITY;

-- opportunities Policies
-- Immediate suspension check: creator must be active to view their opportunities
CREATE POLICY "Allow active authenticated users read published opportunities"
    ON public.opportunities FOR SELECT
    TO authenticated
    USING (
        (app_internal.is_caller_active() AND (status = 'APPROVED_PUBLISHED' OR creator_id = auth.uid()))
        OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    );

CREATE POLICY "Allow active alumni or admin create opportunities"
    ON public.opportunities FOR INSERT
    TO authenticated
    WITH CHECK (
        creator_id = auth.uid()
        AND app_internal.is_caller_active()
        AND (
            EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'ALUMNI')
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
        AND status = 'PENDING_APPROVAL'
        AND approved_by_admin_id IS NULL
        AND approved_at IS NULL
    );

CREATE POLICY "Allow active creator or admin update opportunities"
    ON public.opportunities FOR UPDATE
    TO authenticated
    USING (
        (creator_id = auth.uid() AND app_internal.is_caller_active())
        OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    )
    WITH CHECK (
        (creator_id = auth.uid() AND app_internal.is_caller_active())
        OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    );

CREATE POLICY "Allow active creator or admin delete opportunities"
    ON public.opportunities FOR DELETE
    TO authenticated
    USING (
        (creator_id = auth.uid() AND app_internal.is_caller_active())
        OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    );

-- job_applications Policies
CREATE POLICY "Allow active applicant, creator, or eligible reviewer read applications"
    ON public.job_applications FOR SELECT
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            applicant_id = auth.uid()
            OR EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.creator_id = auth.uid())
            OR (
                reviewer_id IS NOT NULL 
                AND reviewer_id = auth.uid()
                AND EXISTS (
                    SELECT 1 FROM public.users u 
                    WHERE u.id = auth.uid() 
                      AND u.role IN ('ALUMNI', 'ADMIN')
                      AND u.account_status = 'ACTIVE' 
                      AND u.is_active = TRUE
                )
            )
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

CREATE POLICY "Allow active student or alumni insert job application"
    ON public.job_applications FOR INSERT
    TO authenticated
    WITH CHECK (
        applicant_id = auth.uid()
        AND status IN ('DRAFT', 'SUBMITTED')
        AND reviewer_id IS NULL
        AND app_internal.is_caller_active()
    );

CREATE POLICY "Allow active applicant, creator, or eligible reviewer update job application"
    ON public.job_applications FOR UPDATE
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            applicant_id = auth.uid()
            OR EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.creator_id = auth.uid())
            OR (
                reviewer_id IS NOT NULL 
                AND reviewer_id = auth.uid()
                AND EXISTS (
                    SELECT 1 FROM public.users u 
                    WHERE u.id = auth.uid() 
                      AND u.role IN ('ALUMNI', 'ADMIN')
                      AND u.account_status = 'ACTIVE' 
                      AND u.is_active = TRUE
                )
            )
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    )
    WITH CHECK (
        app_internal.is_caller_active()
        AND (
            applicant_id = auth.uid()
            OR EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.creator_id = auth.uid())
            OR (
                reviewer_id IS NOT NULL 
                AND reviewer_id = auth.uid()
                AND EXISTS (
                    SELECT 1 FROM public.users u 
                    WHERE u.id = auth.uid() 
                      AND u.role IN ('ALUMNI', 'ADMIN')
                      AND u.account_status = 'ACTIVE' 
                      AND u.is_active = TRUE
                )
            )
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

CREATE POLICY "Allow active applicant withdraw draft application"
    ON public.job_applications FOR DELETE
    TO authenticated
    USING (
        applicant_id = auth.uid() 
        AND status IN ('DRAFT', 'SUBMITTED')
        AND app_internal.is_caller_active()
    );

-- referral_requests Policies
CREATE POLICY "Allow active student or alumni reviewer read referral requests"
    ON public.referral_requests FOR SELECT
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            student_id = auth.uid()
            OR alumni_id = auth.uid()
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

CREATE POLICY "Allow active student create referral request"
    ON public.referral_requests FOR INSERT
    TO authenticated
    WITH CHECK (
        student_id = auth.uid()
        AND status = 'REQUESTED'
        AND app_internal.is_caller_active()
    );

CREATE POLICY "Allow active alumni reviewer or student update referral request"
    ON public.referral_requests FOR UPDATE
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            alumni_id = auth.uid()
            OR student_id = auth.uid()
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    )
    WITH CHECK (
        app_internal.is_caller_active()
        AND (
            alumni_id = auth.uid()
            OR student_id = auth.uid()
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

-- referral_internal_notes Policies (Strictly inaccessible to students)
CREATE POLICY "Allow reviewer or admin read referral internal notes"
    ON public.referral_internal_notes FOR SELECT
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            author_id = auth.uid()
            OR EXISTS (
                SELECT 1 FROM public.referral_requests rr 
                WHERE rr.id = referral_id AND rr.alumni_id = auth.uid()
            )
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

CREATE POLICY "Allow reviewer insert referral internal notes"
    ON public.referral_internal_notes FOR INSERT
    TO authenticated
    WITH CHECK (
        author_id = auth.uid()
        AND app_internal.is_caller_active()
        AND EXISTS (
            SELECT 1 FROM public.referral_requests rr 
            WHERE rr.id = referral_id AND rr.alumni_id = auth.uid()
        )
    );

-- referral_status_history Policies
CREATE POLICY "Allow active referral participants read referral history"
    ON public.referral_status_history FOR SELECT
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            EXISTS (
                SELECT 1 FROM public.referral_requests rr 
                WHERE rr.id = referral_id AND (rr.student_id = auth.uid() OR rr.alumni_id = auth.uid())
            )
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );
