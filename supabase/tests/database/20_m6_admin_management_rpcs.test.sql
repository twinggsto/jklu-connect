-- ============================================================================
-- JKLU CONNECT — Test 20: M6 Admin Management, Suspension & Metrics RPC Tests
-- File: supabase/tests/database/20_m6_admin_management_rpcs.test.sql
-- ============================================================================

BEGIN;
SELECT plan(20);

-- 1. Check RPC function existence
SELECT has_function('public', 'admin_suspend_account', ARRAY['uuid', 'text'], 'admin_suspend_account(uuid, text) exists');
SELECT has_function('public', 'admin_reinstate_account', ARRAY['uuid', 'text'], 'admin_reinstate_account(uuid, text) exists');
SELECT has_function('public', 'reject_alumni_verification', ARRAY['uuid', 'text'], 'reject_alumni_verification(uuid, text) exists');
SELECT has_function('public', 'get_admin_dashboard_metrics', ARRAY[]::text[], 'get_admin_dashboard_metrics() exists');

-- Setup test identities
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
VALUES 
    ('11111111-3333-4444-5555-666666666661', 'm6_admin_one@jklu.edu.in', 'pwd', NOW(), '{"app_role":"ADMIN"}', '{"full_name":"Admin One"}'),
    ('11111111-3333-4444-5555-666666666662', 'm6_admin_two@jklu.edu.in', 'pwd', NOW(), '{"app_role":"ADMIN"}', '{"full_name":"Admin Two"}'),
    ('11111111-3333-4444-5555-666666666663', 'm6_student_target@jklu.edu.in', 'pwd', NOW(), '{"app_role":"STUDENT"}', '{"full_name":"Student Target"}'),
    ('11111111-3333-4444-5555-666666666664', 'm6_alumni_applicant@jklu.edu.in', 'pwd', NOW(), '{"app_role":"ALUMNI"}', '{"full_name":"Alumni Applicant"}')
ON CONFLICT (id) DO NOTHING;

UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'ADMIN', full_name = 'Admin One'
WHERE id = '11111111-3333-4444-5555-666666666661';

UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'ADMIN', full_name = 'Admin Two'
WHERE id = '11111111-3333-4444-5555-666666666662';

UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'STUDENT', full_name = 'Student Target'
WHERE id = '11111111-3333-4444-5555-666666666663';

-- Provision verified student enrolment for target student
INSERT INTO public.student_enrolments (
    user_id, official_email, roll_number, cohort_id, programme_id, current_semester,
    enrolment_status, is_institutionally_verified
) VALUES (
    '11111111-3333-4444-5555-666666666663',
    'm6_student_target@jklu.edu.in',
    '2022BTECH999',
    (SELECT id FROM public.academic_cohorts LIMIT 1),
    (SELECT id FROM public.academic_programmes LIMIT 1),
    4,
    'ENROLLED',
    true
) ON CONFLICT DO NOTHING;

UPDATE public.users SET is_active = false, account_status = 'PENDING_ALUMNI_VERIFICATION', role = 'ALUMNI', full_name = 'Alumni Applicant'
WHERE id = '11111111-3333-4444-5555-666666666664';

-- Provision alumni verification for testing
INSERT INTO public.alumni_verifications (
    id, user_id, document_storage_path, document_sha256, claimed_programme_id,
    claimed_graduation_year, claimed_roll_number, verification_status
) VALUES (
    'a1a2a3a4-b1b2-c1c2-d1d2-e1e2e3e4e5e6',
    '11111111-3333-4444-5555-666666666664',
    'verification-documents/m6_test_doc.pdf',
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    (SELECT id FROM public.academic_programmes LIMIT 1),
    2022,
    '2018BTECH001',
    'SUBMITTED'
) ON CONFLICT (user_id) DO UPDATE SET
    verification_status = 'SUBMITTED',
    rejection_reason = NULL;

-- ----------------------------------------------------------------------------
-- 2. Non-admin / AAL1 access tests
-- ----------------------------------------------------------------------------
-- Student caller (non-admin)
SELECT throws_matching(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-3333-4444-5555-666666666663","role":"authenticated","aal":"aal1"}', true);
       SELECT public.admin_suspend_account('11111111-3333-4444-5555-666666666664'::uuid, 'Violated university conduct rules');
    $$,
    'UNAUTHORIZED',
    'Non-admin caller cannot suspend accounts'
);

SELECT throws_matching(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-3333-4444-5555-666666666663","role":"authenticated","aal":"aal1"}', true);
       SELECT public.get_admin_dashboard_metrics();
    $$,
    'UNAUTHORIZED',
    'Non-admin caller cannot query admin dashboard metrics'
);

-- Admin caller without AAL2 (aal1)
SELECT throws_matching(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-3333-4444-5555-666666666661","role":"authenticated","aal":"aal1"}', true);
       SELECT public.admin_suspend_account('11111111-3333-4444-5555-666666666663'::uuid, 'Violated university conduct rules');
    $$,
    'UNAUTHORIZED',
    'Admin without AAL2 cannot suspend accounts'
);

SELECT throws_matching(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-3333-4444-5555-666666666661","role":"authenticated","aal":"aal1"}', true);
       SELECT public.reject_alumni_verification('a1a2a3a4-b1b2-c1c2-d1d2-e1e2e3e4e5e6'::uuid, 'Invalid degree documentation');
    $$,
    'UNAUTHORIZED',
    'Admin without AAL2 cannot reject alumni verification'
);

-- ----------------------------------------------------------------------------
-- 3. Admin with AAL2 validations & Account Suspension
-- ----------------------------------------------------------------------------
-- Short reason validation (<5 chars)
SELECT throws_matching(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-3333-4444-5555-666666666661","role":"authenticated","aal":"aal2"}', true);
       SELECT public.admin_suspend_account('11111111-3333-4444-5555-666666666663'::uuid, 'bad');
    $$,
    'REASON_REQUIRED',
    'Suspension reason < 5 characters rejected'
);

-- Self-suspension prevention
SELECT throws_matching(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-3333-4444-5555-666666666661","role":"authenticated","aal":"aal2"}', true);
       SELECT public.admin_suspend_account('11111111-3333-4444-5555-666666666661'::uuid, 'Attempting self-suspension');
    $$,
    'SELF_SUSPENSION_PREVENTED',
    'Administrator self-suspension is strictly prevented'
);

-- Valid user suspension
SELECT lives_ok(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-3333-4444-5555-666666666661","role":"authenticated","aal":"aal2"}', true);
       SELECT public.admin_suspend_account('11111111-3333-4444-5555-666666666663'::uuid, 'Account suspended for university conduct violation');
    $$,
    'Admin with AAL2 successfully suspends target student account'
);

-- Verify target user state
SELECT results_eq(
    $$ SELECT account_status::text, is_active FROM public.users WHERE id = '11111111-3333-4444-5555-666666666663' $$,
    $$ VALUES ('SUSPENDED'::text, false) $$,
    'Target student user account is marked SUSPENDED with is_active = false'
);

-- Verify lifecycle transition record
SELECT ok(
    EXISTS (
        SELECT 1 FROM public.lifecycle_transition_events 
        WHERE user_id = '11111111-3333-4444-5555-666666666663' 
          AND event_type = 'ACCOUNT_SUSPENDED'
    ),
    'Lifecycle transition event recorded for account suspension'
);

-- Verify administrative audit log record
SELECT ok(
    EXISTS (
        SELECT 1 FROM public.administrative_audit_logs 
        WHERE target_id = '11111111-3333-4444-5555-666666666663' 
          AND action_type = 'SUSPEND_USER_ACCOUNT'
          AND actor_id = '11111111-3333-4444-5555-666666666661'
    ),
    'Administrative audit log recorded for account suspension with authentic actor attribution'
);

-- Suspending already suspended user rejected
SELECT throws_matching(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-3333-4444-5555-666666666661","role":"authenticated","aal":"aal2"}', true);
       SELECT public.admin_suspend_account('11111111-3333-4444-5555-666666666663'::uuid, 'Already suspended user');
    $$,
    'ALREADY_SUSPENDED',
    'Suspending an already suspended user is rejected'
);

-- ----------------------------------------------------------------------------
-- 4. Account Reinstatement
-- ----------------------------------------------------------------------------
SELECT lives_ok(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-3333-4444-5555-666666666661","role":"authenticated","aal":"aal2"}', true);
       SELECT public.admin_reinstate_account('11111111-3333-4444-5555-666666666663'::uuid, 'Disciplinary review cleared, student reinstated');
    $$,
    'Target student account reinstated successfully'
);

SELECT results_eq(
    $$ SELECT account_status::text, is_active FROM public.users WHERE id = '11111111-3333-4444-5555-666666666663' $$,
    $$ VALUES ('ACTIVE'::text, true) $$,
    'Target student user account is restored to ACTIVE with is_active = true'
);

-- ----------------------------------------------------------------------------
-- 5. Alumni Verification Rejection
-- ----------------------------------------------------------------------------
SELECT lives_ok(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-3333-4444-5555-666666666661","role":"authenticated","aal":"aal2"}', true);
       SELECT public.reject_alumni_verification('a1a2a3a4-b1b2-c1c2-d1d2-e1e2e3e4e5e6'::uuid, 'Document does not show degree conferral stamp');
    $$,
    'Admin with AAL2 successfully rejects alumni verification'
);

SELECT results_eq(
    $$ SELECT verification_status::text, rejection_reason FROM public.alumni_verifications WHERE id = 'a1a2a3a4-b1b2-c1c2-d1d2-e1e2e3e4e5e6' $$,
    $$ VALUES ('REJECTED'::text, 'Document does not show degree conferral stamp'::text) $$,
    'Alumni verification updated to REJECTED with documented reason recorded verbatim'
);

-- ----------------------------------------------------------------------------
-- 6. Real-Time Admin Dashboard Metrics
-- ----------------------------------------------------------------------------
SELECT ok(
    (public.get_admin_dashboard_metrics() ? 'total_users') 
    AND (public.get_admin_dashboard_metrics() ? 'student_count')
    AND (public.get_admin_dashboard_metrics() ? 'alumni_count')
    AND (public.get_admin_dashboard_metrics() ? 'admin_count'),
    'Admin dashboard metrics RPC returns valid JSON with all expected metric keys'
);

SELECT * FROM finish();
ROLLBACK;
