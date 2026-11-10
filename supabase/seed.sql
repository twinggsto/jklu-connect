-- ============================================================================
-- JKLU CONNECT — Reference Data Seeding (Local Development Only)
-- File: supabase/seed.sql
-- Inserts ONLY structural reference data:
--   - Academic Institutes, Programmes, Versions, and Cohorts
--   - Unlinked Student Enrolment Rosters (user_id = NULL)
--   - Industry Domains and Professional Skills
-- NOTE: Never inserts directly into auth.users or public.users.
-- User provisioning is handled by scripts/provision-local-personas.ts
-- All statements use idempotent ON CONFLICT clauses.
-- ============================================================================

-- 1. Academic Institutes
INSERT INTO public.academic_institutes (id, code, name, is_active)
VALUES
  ('10000000-0000-4000-a000-000000000001', 'IET', 'Institute of Engineering & Technology', TRUE),
  ('10000000-0000-4000-a000-000000000002', 'IM',  'Institute of Management', TRUE),
  ('10000000-0000-4000-a000-000000000003', 'IOD', 'Institute of Design', TRUE)
ON CONFLICT (id) DO UPDATE SET
  code = EXCLUDED.code,
  name = EXCLUDED.name,
  is_active = EXCLUDED.is_active;

-- 2. Academic Programmes (Strictly representing the 3 institutional categories with no specialization splits)
INSERT INTO public.academic_programmes (id, institute_id, code, name, degree_level, duration_semesters, verification_status, is_active)
VALUES
  ('20000000-0000-4000-a000-000000000001', '10000000-0000-4000-a000-000000000001', 'IET', 'Institute of Engineering & Technology', 'UNDERGRADUATE', 8, 'INSTITUTIONALLY_VERIFIED', TRUE),
  ('20000000-0000-4000-a000-000000000002', '10000000-0000-4000-a000-000000000002', 'IM',  'Institute of Management', 'UNDERGRADUATE', 6, 'INSTITUTIONALLY_VERIFIED', TRUE),
  ('20000000-0000-4000-a000-000000000003', '10000000-0000-4000-a000-000000000003', 'IOD', 'Institute of Design',     'UNDERGRADUATE', 8, 'INSTITUTIONALLY_VERIFIED', TRUE)
ON CONFLICT (id) DO UPDATE SET
  institute_id = EXCLUDED.institute_id,
  code = EXCLUDED.code,
  name = EXCLUDED.name,
  degree_level = EXCLUDED.degree_level,
  duration_semesters = EXCLUDED.duration_semesters,
  verification_status = EXCLUDED.verification_status,
  is_active = EXCLUDED.is_active;

-- 3. Programme Versions
INSERT INTO public.programme_versions (id, programme_id, version_label, effective_start_year, effective_end_year, total_credits_required, is_current)
VALUES
  ('30000000-0000-4000-a000-000000000001', '20000000-0000-4000-a000-000000000001', 'V2016', 2016, 2020, 160, FALSE),
  ('30000000-0000-4000-a000-000000000002', '20000000-0000-4000-a000-000000000001', 'V2020', 2020, 2022, 160, FALSE),
  ('30000000-0000-4000-a000-000000000003', '20000000-0000-4000-a000-000000000001', 'V2022', 2022, 2024, 160, FALSE),
  ('30000000-0000-4000-a000-000000000004', '20000000-0000-4000-a000-000000000001', 'V2024', 2024, NULL, 160, TRUE),
  ('30000000-0000-4000-a000-000000000011', '20000000-0000-4000-a000-000000000002', 'V2024', 2024, NULL, 120, TRUE),
  ('30000000-0000-4000-a000-000000000021', '20000000-0000-4000-a000-000000000003', 'V2024', 2024, NULL, 160, TRUE)
ON CONFLICT (id) DO UPDATE SET
  programme_id = EXCLUDED.programme_id,
  version_label = EXCLUDED.version_label,
  effective_start_year = EXCLUDED.effective_start_year,
  effective_end_year = EXCLUDED.effective_end_year,
  total_credits_required = EXCLUDED.total_credits_required,
  is_current = EXCLUDED.is_current;

-- 4. Academic Cohorts
INSERT INTO public.academic_cohorts (id, programme_version_id, programme_id, admission_year, expected_graduation_year, cohort_label, is_active)
VALUES
  ('40000000-0000-4000-a000-000000000001', '30000000-0000-4000-a000-000000000001', '20000000-0000-4000-a000-000000000001', 2016, 2020, 'BTECH_CSE_2016', TRUE),
  ('40000000-0000-4000-a000-000000000002', '30000000-0000-4000-a000-000000000002', '20000000-0000-4000-a000-000000000001', 2020, 2024, 'BTECH_CSE_2020', TRUE),
  ('40000000-0000-4000-a000-000000000003', '30000000-0000-4000-a000-000000000003', '20000000-0000-4000-a000-000000000001', 2022, 2026, 'BTECH_CSE_2022', TRUE),
  ('40000000-0000-4000-a000-000000000004', '30000000-0000-4000-a000-000000000004', '20000000-0000-4000-a000-000000000001', 2024, 2028, 'BTECH_CSE_2024', TRUE),
  ('40000000-0000-4000-a000-000000000011', '30000000-0000-4000-a000-000000000011', '20000000-0000-4000-a000-000000000002', 2020, 2023, 'IM_2020', TRUE),
  ('40000000-0000-4000-a000-000000000012', '30000000-0000-4000-a000-000000000011', '20000000-0000-4000-a000-000000000002', 2022, 2025, 'IM_2022', TRUE),
  ('40000000-0000-4000-a000-000000000013', '30000000-0000-4000-a000-000000000011', '20000000-0000-4000-a000-000000000002', 2024, 2027, 'IM_2024', TRUE),
  ('40000000-0000-4000-a000-000000000021', '30000000-0000-4000-a000-000000000021', '20000000-0000-4000-a000-000000000003', 2020, 2024, 'IOD_2020', TRUE),
  ('40000000-0000-4000-a000-000000000022', '30000000-0000-4000-a000-000000000021', '20000000-0000-4000-a000-000000000003', 2022, 2026, 'IOD_2022', TRUE),
  ('40000000-0000-4000-a000-000000000023', '30000000-0000-4000-a000-000000000021', '20000000-0000-4000-a000-000000000003', 2024, 2028, 'IOD_2024', TRUE)
ON CONFLICT (id) DO UPDATE SET
  programme_version_id = EXCLUDED.programme_version_id,
  programme_id = EXCLUDED.programme_id,
  admission_year = EXCLUDED.admission_year,
  expected_graduation_year = EXCLUDED.expected_graduation_year,
  cohort_label = EXCLUDED.cohort_label,
  is_active = EXCLUDED.is_active;

-- 5. Unlinked Student Enrolments (Pre-loaded university rosters awaiting user signup)
-- student.demo@jklu.edu.in is pre-loaded so when student persona is provisioned, handle_new_user() links it.
INSERT INTO public.student_enrolments (
  id, user_id, official_email, roll_number, cohort_id, programme_id, current_semester, enrolment_status, is_institutionally_verified, start_date
) VALUES
  ('50000000-0000-4000-a000-000000000001', NULL, 'student.demo@jklu.edu.in',      '2022BTECH001', '40000000-0000-4000-a000-000000000003', '20000000-0000-4000-a000-000000000001', 5, 'ENROLLED', FALSE, '2022-08-01'),
  ('50000000-0000-4000-a000-000000000002', NULL, 'unlinked.student1@jklu.edu.in', '2022BTECH002', '40000000-0000-4000-a000-000000000003', '20000000-0000-4000-a000-000000000001', 5, 'ENROLLED', FALSE, '2022-08-01'),
  ('50000000-0000-4000-a000-000000000003', NULL, 'unlinked.student2@jklu.edu.in', '2024BTECH015', '40000000-0000-4000-a000-000000000004', '20000000-0000-4000-a000-000000000001', 1, 'ENROLLED', FALSE, '2024-08-01'),
  ('50000000-0000-4000-a000-000000000011', NULL, 'student.im@jklu.edu.in',        '2024IM001',    '40000000-0000-4000-a000-000000000013', '20000000-0000-4000-a000-000000000002', 1, 'ENROLLED', FALSE, '2024-08-01'),
  ('50000000-0000-4000-a000-000000000021', NULL, 'student.iod@jklu.edu.in',       '2024IOD001',   '40000000-0000-4000-a000-000000000023', '20000000-0000-4000-a000-000000000003', 1, 'ENROLLED', FALSE, '2024-08-01')
ON CONFLICT (id) DO UPDATE SET
  official_email = EXCLUDED.official_email,
  roll_number = EXCLUDED.roll_number,
  cohort_id = EXCLUDED.cohort_id,
  programme_id = EXCLUDED.programme_id,
  current_semester = EXCLUDED.current_semester,
  enrolment_status = EXCLUDED.enrolment_status;

-- 6. Professional Domains
INSERT INTO public.domains (id, name, description)
VALUES
  ('60000000-0000-4000-a000-000000000001', 'Software Engineering & Technology', 'Full-stack development, cloud architecture, backend systems, and mobile engineering.'),
  ('60000000-0000-4000-a000-000000000002', 'Data Science & Artificial Intelligence', 'Machine learning, data analytics, predictive modeling, and deep learning systems.'),
  ('60000000-0000-4000-a000-000000000003', 'Product Management & UX Design', 'Product lifecycle management, user research, wireframing, and interaction design.'),
  ('60000000-0000-4000-a000-000000000004', 'Business Strategy & Consulting', 'Corporate development, strategy, consulting, and technological transformation.')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description;

-- 7. Skills
INSERT INTO public.skills (id, domain_id, name)
VALUES
  ('70000000-0000-4000-a000-000000000001', '60000000-0000-4000-a000-000000000001', 'TypeScript'),
  ('70000000-0000-4000-a000-000000000002', '60000000-0000-4000-a000-000000000001', 'React'),
  ('70000000-0000-4000-a000-000000000003', '60000000-0000-4000-a000-000000000001', 'PostgreSQL'),
  ('70000000-0000-4000-a000-000000000004', '60000000-0000-4000-a000-000000000001', 'Cloud Architecture & AWS'),
  ('70000000-0000-4000-a000-000000000005', '60000000-0000-4000-a000-000000000001', 'System Design & Distributed Systems'),
  ('70000000-0000-4000-a000-000000000006', '60000000-0000-4000-a000-000000000002', 'Python'),
  ('70000000-0000-4000-a000-000000000007', '60000000-0000-4000-a000-000000000002', 'Machine Learning'),
  ('70000000-0000-4000-a000-000000000008', '60000000-0000-4000-a000-000000000003', 'UI/UX Design'),
  ('70000000-0000-4000-a000-000000000009', '60000000-0000-4000-a000-000000000003', 'Product Strategy'),
  ('70000000-0000-4000-a000-000000000010', '60000000-0000-4000-a000-000000000004', 'Financial Modeling')
ON CONFLICT (id) DO UPDATE SET
  domain_id = EXCLUDED.domain_id,
  name = EXCLUDED.name;
