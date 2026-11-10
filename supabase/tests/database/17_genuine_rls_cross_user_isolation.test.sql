BEGIN;
SELECT plan(18);

-- Setup test identities as superuser (postgres)
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
VALUES 
  ('11111111-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'usera@jklu.edu.in', 'pwd', NOW(), '{"app_role":"STUDENT"}', '{"full_name":"User A"}'),
  ('22222222-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'userb@jklu.edu.in', 'pwd', NOW(), '{"app_role":"STUDENT"}', '{"full_name":"User B"}'),
  ('33333333-cccc-cccc-cccc-cccccccccccc', 'userc@jklu.edu.in', 'pwd', NOW(), '{"app_role":"STUDENT"}', '{"full_name":"User C"}'),
  ('44444444-dddd-dddd-dddd-dddddddddddd', 'admind@jklu.edu.in', 'pwd', NOW(), '{"app_role":"ADMIN"}', '{"full_name":"Admin D"}')
ON CONFLICT (id) DO NOTHING;

-- Active Student User A
UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'STUDENT', directory_visibility_consent = false
WHERE id = '11111111-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

-- Active Student User B (private directory)
UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'STUDENT', directory_visibility_consent = false
WHERE id = '22222222-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

-- Suspended User C
UPDATE public.users SET is_active = false, account_status = 'SUSPENDED', role = 'STUDENT'
WHERE id = '33333333-cccc-cccc-cccc-cccccccccccc';

-- Admin User D
UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'ADMIN'
WHERE id = '44444444-dddd-dddd-dddd-dddddddddddd';

-- Setup test contact consent between A and B
INSERT INTO public.contact_sharing_consents (id, grantor_user_id, grantee_user_id, share_email, share_phone)
VALUES ('ffffffff-aaaa-bbbb-0000-000000000001', '11111111-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-bbbb-bbbb-bbbb-bbbbbbbbbbbb', true, false)
ON CONFLICT (id) DO NOTHING;

-- Setup test audit log
INSERT INTO public.administrative_audit_logs (id, actor_id, action_type, target_entity, target_id, metadata)
VALUES ('ffffffff-dddd-0000-0000-000000000001', '44444444-dddd-dddd-dddd-dddddddddddd', 'AUDIT_INIT', 'SYSTEM', NULL, '{}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 1. ROLE: anon TESTS
-- ============================================================================

-- Switch to anon
SET LOCAL ROLE anon;
SET LOCAL "request.jwt.claims" = '{"role":"anon"}';

-- TEST 1: anon cannot read users (permission denied 42501)
SELECT throws_ok(
    $$ SELECT count(*)::integer FROM public.users $$,
    '42501',
    NULL,
    '[anon] Cannot read public.users (permission denied)'
);

-- TEST 2: anon cannot insert into public.users (permission denied 42501)
SELECT throws_ok(
    $$ INSERT INTO public.users (id, role, account_status, full_name, email)
       VALUES (gen_random_uuid(), 'STUDENT', 'ACTIVE', 'Anon Hacker', 'hacker@jklu.edu.in') $$,
    '42501',
    NULL,
    '[anon] Direct insert into users is rejected (permission denied)'
);

-- TEST 3: anon can read public academic institutes
SELECT lives_ok(
    $$ SELECT count(*)::integer FROM public.academic_institutes $$,
    '[anon] Can read public academic institutes'
);

-- ============================================================================
-- 2. ROLE: authenticated (USER A) TESTS
-- ============================================================================

SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claims" = '{"sub":"11111111-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "role":"authenticated", "aal":"aal1"}';

-- TEST 4: User A can read their own profile
SELECT results_eq(
    $$ SELECT email::text FROM public.users WHERE id = '11111111-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
    $$ VALUES ('usera@jklu.edu.in') $$,
    '[authenticated User A] Can read own user profile'
);

-- TEST 5: User A CANNOT read User B private profile
SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.users WHERE id = '22222222-bbbb-bbbb-bbbb-bbbbbbbbbbbb' $$,
    $$ VALUES (0) $$,
    '[authenticated User A] Cross-user isolation: Cannot read User B profile'
);

-- TEST 6: User A can update own profile headline
SELECT lives_ok(
    $$ UPDATE public.users SET headline = 'Software Engineer at Tech' WHERE id = '11111111-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
    '[authenticated User A] Owner can update own permitted profile fields'
);

-- TEST 7: User A CANNOT update User B profile (RLS blocks row modification)
SELECT results_eq(
    $$ WITH upd AS (
           UPDATE public.users SET headline = 'Hacked by A' WHERE id = '22222222-bbbb-bbbb-bbbb-bbbbbbbbbbbb' RETURNING 1
       ) SELECT count(*)::integer FROM upd $$,
    $$ VALUES (0) $$,
    '[authenticated User A] Cross-user isolation: Cannot update User B profile (0 rows affected)'
);

-- TEST 8: User A CANNOT delete User B profile
SELECT results_eq(
    $$ WITH del AS (
           DELETE FROM public.users WHERE id = '22222222-bbbb-bbbb-bbbb-bbbbbbbbbbbb' RETURNING 1
       ) SELECT count(*)::integer FROM del $$,
    $$ VALUES (0) $$,
    '[authenticated User A] Cross-user isolation: Cannot delete User B profile (0 rows affected)'
);

-- TEST 9: User A can read contact sharing consent where User A is grantor
SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.contact_sharing_consents WHERE id = 'ffffffff-aaaa-bbbb-0000-000000000001' $$,
    $$ VALUES (1) $$,
    '[authenticated User A] Grantor can read contact sharing consent record'
);

-- ============================================================================
-- 3. ROLE: authenticated (USER B) TESTS
-- ============================================================================

SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claims" = '{"sub":"22222222-bbbb-bbbb-bbbb-bbbbbbbbbbbb", "role":"authenticated", "aal":"aal1"}';

-- TEST 10: User B can read contact sharing consent where User B is grantee
SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.contact_sharing_consents WHERE id = 'ffffffff-aaaa-bbbb-0000-000000000001' $$,
    $$ VALUES (1) $$,
    '[authenticated User B] Grantee can read contact sharing consent record'
);

-- ============================================================================
-- 4. ROLE: authenticated (SUSPENDED USER C) TESTS
-- ============================================================================

SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claims" = '{"sub":"33333333-cccc-cccc-cccc-cccccccccccc", "role":"authenticated", "aal":"aal1"}';

-- TEST 11: Suspended User C is denied reading own profile by RLS
SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.users WHERE id = '33333333-cccc-cccc-cccc-cccccccccccc' $$,
    $$ VALUES (0) $$,
    '[Suspended User C] Suspended user cannot read users table'
);

-- TEST 12: Suspended User C is denied updating own profile (is_caller_active = false)
SELECT results_eq(
    $$ WITH upd AS (
           UPDATE public.users SET headline = 'Suspended Update' WHERE id = '33333333-cccc-cccc-cccc-cccccccccccc' RETURNING 1
       ) SELECT count(*)::integer FROM upd $$,
    $$ VALUES (0) $$,
    '[Suspended User C] Suspended user cannot update profile (0 rows affected)'
);

-- TEST 13: Suspended User C cannot read contact consents
SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.contact_sharing_consents $$,
    $$ VALUES (0) $$,
    '[Suspended User C] Suspended user cannot read contact consents'
);

-- TEST 14: Suspended User C is not active per is_caller_active()
SELECT results_eq(
    $$ SELECT app_internal.is_caller_active() $$,
    $$ VALUES (false) $$,
    '[Suspended User C] is_caller_active() evaluates to false'
);

-- ============================================================================
-- 5. ROLE: authenticated (ADMIN D with AAL1 vs AAL2) TESTS
-- ============================================================================

-- Admin with AAL1 (insufficient MFA)
SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claims" = '{"sub":"44444444-dddd-dddd-dddd-dddddddddddd", "role":"authenticated", "aal":"aal1"}';

-- TEST 15: Admin with AAL1 cannot read administrative audit logs (requires aal2)
SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.administrative_audit_logs $$,
    $$ VALUES (0) $$,
    '[Admin with AAL1] Audit logs access denied without AAL2 MFA (0 rows returned)'
);

-- TEST 16: Admin with AAL1 cannot read other users private profile
SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.users WHERE id = '11111111-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
    $$ VALUES (0) $$,
    '[Admin with AAL1] User read override requires AAL2 MFA (0 rows returned)'
);

-- Admin with AAL2 (verified MFA)
SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claims" = '{"sub":"44444444-dddd-dddd-dddd-dddddddddddd", "role":"authenticated", "aal":"aal2"}';

-- TEST 17: Admin with AAL2 can read administrative audit logs
SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.administrative_audit_logs WHERE id = 'ffffffff-dddd-0000-0000-000000000001' $$,
    $$ VALUES (1) $$,
    '[Admin with AAL2] Audit logs access granted with AAL2 MFA'
);

-- TEST 18: Admin with AAL2 can read any user profile
SELECT results_eq(
    $$ SELECT email::text FROM public.users WHERE id = '11111111-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
    $$ VALUES ('usera@jklu.edu.in') $$,
    '[Admin with AAL2] Full administrative profile read access granted with AAL2 MFA'
);

SELECT * FROM finish();
ROLLBACK;
