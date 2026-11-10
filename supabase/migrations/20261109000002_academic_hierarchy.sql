-- ============================================================================
-- JKLU CONNECT — Migration 02: Academic Hierarchy Cluster (Tables 1–4)
-- File: supabase/migrations/20261109000002_academic_hierarchy.sql
-- Tables Created:
--   1. public.academic_institutes
--   2. public.academic_programmes
--   3. public.programme_versions
--   4. public.academic_cohorts
-- Invariants:
--   - programme_verification_status enum ('INSTITUTIONALLY_VERIFIED', 'PROVISIONAL')
--   - Composite uniqueness uq_programme_version_prog (id, programme_id)
--   - Composite foreign key fk_cohort_programme_version (programme_version_id, programme_id)
--   - Composite uniqueness uq_cohort_programme (id, programme_id)
--   - RLS enabled & forced on all tables; admin mutations require AAL2 MFA
-- ============================================================================

-- 1. Table 1: academic_institutes
CREATE TABLE public.academic_institutes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(10) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Table 2: academic_programmes
CREATE TYPE programme_verification_status AS ENUM ('INSTITUTIONALLY_VERIFIED', 'PROVISIONAL');

CREATE TABLE public.academic_programmes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institute_id UUID NOT NULL REFERENCES public.academic_institutes(id) ON DELETE RESTRICT,
    code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    degree_level VARCHAR(20) NOT NULL CHECK (degree_level IN ('UNDERGRADUATE', 'POSTGRADUATE', 'DOCTORAL')),
    duration_semesters INT NOT NULL CHECK (duration_semesters BETWEEN 2 AND 12),
    verification_status programme_verification_status NOT NULL DEFAULT 'PROVISIONAL',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Table 3: programme_versions
CREATE TABLE public.programme_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    programme_id UUID NOT NULL REFERENCES public.academic_programmes(id) ON DELETE RESTRICT,
    version_label VARCHAR(30) NOT NULL,
    effective_start_year INT NOT NULL CHECK (effective_start_year >= 2010),
    effective_end_year INT,
    total_credits_required INT NOT NULL CHECK (total_credits_required > 0),
    is_current BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_programme_version UNIQUE (programme_id, version_label),
    CONSTRAINT uq_programme_version_prog UNIQUE (id, programme_id)
);

-- 4. Table 4: academic_cohorts
CREATE TABLE public.academic_cohorts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    programme_version_id UUID NOT NULL,
    programme_id UUID NOT NULL,
    admission_year INT NOT NULL CHECK (admission_year >= 2010),
    expected_graduation_year INT NOT NULL CHECK (expected_graduation_year >= admission_year),
    cohort_label VARCHAR(50) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_cohort_programme_version FOREIGN KEY (programme_version_id, programme_id) 
        REFERENCES public.programme_versions(id, programme_id) ON DELETE RESTRICT,
    CONSTRAINT uq_cohort_programme UNIQUE (id, programme_id)
);

-- Indexes for Foreign Key Traversal
CREATE INDEX idx_academic_programmes_institute ON public.academic_programmes(institute_id);
CREATE INDEX idx_programme_versions_programme ON public.programme_versions(programme_id);
CREATE INDEX idx_academic_cohorts_version ON public.academic_cohorts(programme_version_id, programme_id);

-- ============================================================================
-- Row Level Security (RLS) Configuration
-- ============================================================================

ALTER TABLE public.academic_institutes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_institutes FORCE ROW LEVEL SECURITY;

ALTER TABLE public.academic_programmes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_programmes FORCE ROW LEVEL SECURITY;

ALTER TABLE public.programme_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programme_versions FORCE ROW LEVEL SECURITY;

ALTER TABLE public.academic_cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_cohorts FORCE ROW LEVEL SECURITY;

-- academic_institutes Policies (Public directory discovery before auth)
CREATE POLICY "Allow public read on academic_institutes"
    ON public.academic_institutes FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Allow admin manage academic_institutes"
    ON public.academic_institutes FOR ALL
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    WITH CHECK (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));

-- academic_programmes Policies (Public directory discovery before auth)
CREATE POLICY "Allow public read on academic_programmes"
    ON public.academic_programmes FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Allow admin manage academic_programmes"
    ON public.academic_programmes FOR ALL
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    WITH CHECK (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));

-- programme_versions Policies (Active authenticated members only)
CREATE POLICY "Allow active authenticated read on programme_versions"
    ON public.programme_versions FOR SELECT
    TO authenticated
    USING (app_internal.is_caller_active());

CREATE POLICY "Allow admin manage programme_versions"
    ON public.programme_versions FOR ALL
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    WITH CHECK (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));

-- academic_cohorts Policies (Active authenticated members only)
CREATE POLICY "Allow active authenticated read on academic_cohorts"
    ON public.academic_cohorts FOR SELECT
    TO authenticated
    USING (app_internal.is_caller_active());

CREATE POLICY "Allow admin manage academic_cohorts"
    ON public.academic_cohorts FOR ALL
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    WITH CHECK (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));
