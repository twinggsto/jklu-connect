-- ============================================================================
-- JKLU CONNECT — Migration 18: Academic Institute Identity Correction (IOT -> IET)
-- File: supabase/migrations/20261110000018_academic_institute_iet.sql
-- 
-- Renames the canonical Institute of Technology (IOT) to:
--   IET — Institute of Engineering & Technology
-- 
-- Canonical categories are now strictly:
--   1. IET — Institute of Engineering & Technology
--   2. IM  — Institute of Management
--   3. IOD — Institute of Design
-- 
-- Preserves existing UUID primary keys, foreign-key relationships, enrolments,
-- user IDs, roll numbers, audit history, and data integrity.
-- ============================================================================

-- 1. Update canonical Academic Institute identity
UPDATE public.academic_institutes
SET 
  code = 'IET',
  name = 'Institute of Engineering & Technology'
WHERE id = '10000000-0000-4000-a000-000000000001';

-- Also update any fallback rows that might have matched by code
UPDATE public.academic_institutes
SET 
  code = 'IET',
  name = 'Institute of Engineering & Technology'
WHERE code = 'IOT';

-- 2. Update canonical Academic Programme identity
UPDATE public.academic_programmes
SET 
  code = 'IET',
  name = 'Institute of Engineering & Technology'
WHERE id = '20000000-0000-4000-a000-000000000001';

-- Also update any fallback rows that might have matched by code
UPDATE public.academic_programmes
SET 
  code = 'IET',
  name = 'Institute of Engineering & Technology'
WHERE code = 'IOT';

-- 3. Update any staging records if present
UPDATE public.completion_staged_records
SET programme_code = 'IET'
WHERE programme_code = 'IOT';

-- 4. Update auth.users metadata if institutional_category is recorded as IOT
UPDATE auth.users
SET raw_user_meta_data = jsonb_set(raw_user_meta_data, '{institutional_category}', '"IET"')
WHERE raw_user_meta_data->>'institutional_category' = 'IOT';

-- 5. Add comment documenting canonical categories
COMMENT ON TABLE public.academic_institutes IS 'Canonical academic institutes: IET (Engineering & Technology), IM (Management), IOD (Design)';
COMMENT ON TABLE public.academic_programmes IS 'Canonical academic programmes: IET (Engineering & Technology), IM (Management), IOD (Design)';
