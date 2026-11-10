-- Migration: 20261110000016_fix_enrolment_foreign_keys.sql
-- Description: Add single-column foreign key constraints from student_enrolments to academic_cohorts and academic_programmes
-- PostgREST requires direct single-column foreign keys to support resource embedding (e.g. student_enrolments -> academic_programmes, student_enrolments -> academic_cohorts).
-- Previously, only fk_enrolment_cohort_programme composite foreign key existed, causing PGRST200 schema relationship errors in Admin User Management and Institutional Roster.

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_student_enrolments_cohort'
    ) THEN
        ALTER TABLE public.student_enrolments
            ADD CONSTRAINT fk_student_enrolments_cohort
            FOREIGN KEY (cohort_id) REFERENCES public.academic_cohorts(id) ON DELETE RESTRICT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_student_enrolments_programme'
    ) THEN
        ALTER TABLE public.student_enrolments
            ADD CONSTRAINT fk_student_enrolments_programme
            FOREIGN KEY (programme_id) REFERENCES public.academic_programmes(id) ON DELETE RESTRICT;
    END IF;
END $$;
