-- ============================================================================
-- JKLU CONNECT — Migration 03: Identity, Users & Enrolments Cluster (Tables 5–8)
-- File: supabase/migrations/20261109000003_identity_and_users.sql
-- Tables Created:
--   5. public.users
--   6. public.user_emails
--   7. public.student_enrolments
--   8. public.alumni_verifications
-- Invariants:
--   - Foreign keys to auth.users(id) and academic hierarchy
--   - directory_visibility_consent defaults strictly to FALSE
--   - Composite foreign key fk_enrolment_cohort_programme (cohort_id, programme_id)
--   - Partial unique indexes on user_emails (is_primary_login) and student_enrolments (active roll)
--   - Column-level UPDATE privileges on public.users restrict direct mutations of protected columns
--     (role, account_status, email, is_active) to trusted system / admin execution
--   - Profile privacy: direct SELECT on public.users is restricted to own row or AAL2 Admin;
--     directory queries project non-sensitive attributes through public.profile_directory_view
--   - Immediate suspension enforcement across all identity cluster policies
-- ============================================================================

-- 1. Create Identity Enums
CREATE TYPE user_role AS ENUM ('STUDENT', 'ALUMNI', 'ADMIN');

CREATE TYPE account_status AS ENUM (
    'PENDING_EMAIL_VERIFICATION', 
    'PENDING_ENROLMENT_VERIFICATION', 
    'PENDING_ALUMNI_VERIFICATION', 
    'ACTIVE', 
    'SUSPENDED', 
    'DEACTIVATED'
);

CREATE TYPE enrolment_status AS ENUM (
    'ENROLLED', 'ON_LEAVE', 'BACKLOG', 'TRANSFERRED', 'WITHDRAWN', 'COMPLETED'
);

CREATE TYPE verification_status AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED');

-- 2. Table 5: users
CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT,
    role user_role NOT NULL,
    account_status account_status NOT NULL DEFAULT 'PENDING_EMAIL_VERIFICATION',
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone_number VARCHAR(20),
    avatar_storage_path VARCHAR(500),
    bio TEXT,
    headline VARCHAR(255),
    linkedin_url VARCHAR(255),
    github_url VARCHAR(255),
    portfolio_url VARCHAR(255),
    timezone VARCHAR(50) NOT NULL DEFAULT 'Asia/Kolkata',
    directory_visibility_consent BOOLEAN NOT NULL DEFAULT FALSE,
    contact_sharing_default BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_role_status ON public.users(role, account_status);
CREATE INDEX idx_users_directory ON public.users(directory_visibility_consent, account_status);

-- 3. Table 6: user_emails
CREATE TABLE public.user_emails (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    email VARCHAR(255) NOT NULL UNIQUE,
    is_institutional BOOLEAN NOT NULL DEFAULT FALSE,
    is_primary_login BOOLEAN NOT NULL DEFAULT FALSE,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_one_primary_email_per_user ON public.user_emails(user_id) WHERE is_primary_login = TRUE;
CREATE INDEX idx_user_emails_user ON public.user_emails(user_id);

-- 4. Table 7: student_enrolments
CREATE TABLE public.student_enrolments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    official_email VARCHAR(255),
    roll_number VARCHAR(50) NOT NULL,
    cohort_id UUID NOT NULL,
    programme_id UUID NOT NULL,
    current_semester INT NOT NULL CHECK (current_semester BETWEEN 1 AND 12),
    enrolment_status enrolment_status NOT NULL DEFAULT 'ENROLLED',
    is_institutionally_verified BOOLEAN NOT NULL DEFAULT FALSE,
    verified_by_admin_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    verified_at TIMESTAMPTZ,
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_enrolment_cohort_programme FOREIGN KEY (cohort_id, programme_id) 
        REFERENCES public.academic_cohorts(id, programme_id) ON DELETE RESTRICT
);

CREATE UNIQUE INDEX uq_active_student_enrolment ON public.student_enrolments(roll_number) 
    WHERE enrolment_status IN ('ENROLLED', 'BACKLOG', 'ON_LEAVE');

CREATE INDEX idx_enrolments_user ON public.student_enrolments(user_id);
CREATE INDEX idx_enrolments_cohort ON public.student_enrolments(cohort_id, enrolment_status);
CREATE INDEX idx_enrolments_email ON public.student_enrolments(official_email);

-- 5. Table 8: alumni_verifications
CREATE TABLE public.alumni_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE RESTRICT,
    document_storage_path VARCHAR(500) NOT NULL,
    document_sha256 CHAR(64) NOT NULL,
    claimed_programme_id UUID NOT NULL REFERENCES public.academic_programmes(id) ON DELETE RESTRICT,
    claimed_graduation_year INT NOT NULL CHECK (claimed_graduation_year >= 2010),
    claimed_roll_number VARCHAR(50) NOT NULL,
    verification_status verification_status NOT NULL DEFAULT 'SUBMITTED',
    admin_reviewer_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    rejection_reason TEXT,
    reviewed_at TIMESTAMPTZ,
    document_purged_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alumni_verifications_status ON public.alumni_verifications(verification_status);
CREATE INDEX idx_alumni_verifications_hash ON public.alumni_verifications(document_sha256);

-- ============================================================================
-- Table-Level and Column-Level Privilege Grants on public.users
-- ============================================================================

-- Restrict direct UPDATE privileges: explicitly revoke broad table-level UPDATE
-- from authenticated so default schema grants cannot defeat column-level restrictions.
-- Protected columns (role, account_status, email, is_active) are kept completely
-- inaccessible through ordinary authenticated table UPDATE.
REVOKE ALL ON public.users FROM PUBLIC, anon;
REVOKE UPDATE ON public.users FROM authenticated;
GRANT SELECT ON public.users TO authenticated;
GRANT UPDATE (
    full_name,
    phone_number,
    avatar_storage_path,
    bio,
    headline,
    linkedin_url,
    github_url,
    portfolio_url,
    timezone,
    directory_visibility_consent,
    contact_sharing_default,
    updated_at
) ON public.users TO authenticated;

-- ============================================================================
-- Row Level Security (RLS) Configuration
-- ============================================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users FORCE ROW LEVEL SECURITY;

ALTER TABLE public.user_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_emails FORCE ROW LEVEL SECURITY;

ALTER TABLE public.student_enrolments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_enrolments FORCE ROW LEVEL SECURITY;

ALTER TABLE public.alumni_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alumni_verifications FORCE ROW LEVEL SECURITY;

-- users Policies:
-- Invariant: Direct SELECT on public.users returns ONLY the user's own profile row.
-- Suspended or deactivated callers cannot read their profile.
-- Administrators with AAL2 can read any user record.
-- General directory discovery is projected via public.profile_directory_view.
CREATE POLICY "Allow users read own profile or admin"
    ON public.users FOR SELECT
    TO authenticated
    USING (
        (auth.uid() = id AND account_status NOT IN ('SUSPENDED', 'DEACTIVATED'))
        OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    );

CREATE POLICY "Allow active users update own profile fields or admin"
    ON public.users FOR UPDATE
    TO authenticated
    USING (
        (auth.uid() = id AND app_internal.is_caller_active())
        OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    )
    WITH CHECK (
        (auth.uid() = id AND app_internal.is_caller_active())
        OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    );

-- user_emails Policies
CREATE POLICY "Allow active users read own emails or admin"
    ON public.user_emails FOR SELECT
    TO authenticated
    USING (
        (user_id = auth.uid() AND app_internal.is_caller_active())
        OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    );

CREATE POLICY "Allow admin manage user_emails"
    ON public.user_emails FOR ALL
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    WITH CHECK (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));

-- student_enrolments Policies
CREATE POLICY "Allow active students read own enrolment or admin"
    ON public.student_enrolments FOR SELECT
    TO authenticated
    USING (
        (user_id = auth.uid() AND app_internal.is_caller_active())
        OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    );

CREATE POLICY "Allow admin manage student_enrolments"
    ON public.student_enrolments FOR ALL
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    WITH CHECK (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));

-- alumni_verifications Policies
CREATE POLICY "Allow alumni read own verification or admin"
    ON public.alumni_verifications FOR SELECT
    TO authenticated
    USING (
        (user_id = auth.uid() AND EXISTS (
            SELECT 1 FROM public.users u 
            WHERE u.id = auth.uid() AND u.account_status NOT IN ('SUSPENDED', 'DEACTIVATED')
        ))
        OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    );

CREATE POLICY "Allow alumni insert own verification during onboarding"
    ON public.alumni_verifications FOR INSERT
    TO authenticated
    WITH CHECK (
        user_id = auth.uid() 
        AND verification_status = 'SUBMITTED'
        AND EXISTS (
            SELECT 1 FROM public.users u 
            WHERE u.id = auth.uid() AND u.account_status IN ('PENDING_ALUMNI_VERIFICATION', 'ACTIVE')
        )
    );

CREATE POLICY "Allow admin manage alumni_verifications"
    ON public.alumni_verifications FOR UPDATE
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    WITH CHECK (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));
