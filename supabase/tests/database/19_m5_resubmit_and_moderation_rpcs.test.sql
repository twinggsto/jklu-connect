-- ============================================================================
-- JKLU CONNECT — Test 19: M5 Opportunity Resubmission & Moderation RPC Tests
-- File: supabase/tests/database/19_m5_resubmit_and_moderation_rpcs.test.sql
-- ============================================================================

BEGIN;
SELECT plan(15);

-- 1. Check RPC function existence
SELECT has_function('public', 'resubmit_opportunity', ARRAY['uuid'], 'resubmit_opportunity(uuid) exists');
SELECT has_function('public', 'moderate_opportunity', ARRAY['uuid', 'public.opportunity_status', 'text'], 'moderate_opportunity(uuid, opportunity_status, text) exists');
SELECT has_function('public', 'request_job_referral', ARRAY['uuid', 'uuid', 'text', 'text'], 'request_job_referral exists');
SELECT has_function('public', 'update_referral_status', ARRAY['uuid', 'public.referral_status', 'text'], 'update_referral_status exists');

-- Setup test identities
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
VALUES 
  ('11111111-2222-3333-4444-555555555551', 'creator@jklu.edu.in', 'pwd', NOW(), '{"app_role":"ALUMNI"}', '{"full_name":"Creator"}'),
  ('11111111-2222-3333-4444-555555555552', 'admin_a@jklu.edu.in', 'pwd', NOW(), '{"app_role":"ADMIN"}', '{"full_name":"Admin A"}'),
  ('11111111-2222-3333-4444-555555555554', 'student_s@jklu.edu.in', 'pwd', NOW(), '{"app_role":"STUDENT"}', '{"full_name":"Student S"}')
ON CONFLICT (id) DO NOTHING;

UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'ALUMNI' 
WHERE id = '11111111-2222-3333-4444-555555555551';

UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'ADMIN' 
WHERE id = '11111111-2222-3333-4444-555555555552';

UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'STUDENT' 
WHERE id = '11111111-2222-3333-4444-555555555554';

DO $$
DECLARE
    v_alumni_id UUID := '11111111-2222-3333-4444-555555555551';
    v_opp_id UUID := 'cccccccc-0000-0000-0000-000000000001';
BEGIN
    DELETE FROM public.administrative_audit_logs WHERE target_id = v_opp_id;
    DELETE FROM public.opportunities WHERE id = v_opp_id;
    INSERT INTO public.opportunities (
        id, creator_id, title, organization, location, opportunity_type,
        description, requirements, application_deadline, status
    ) VALUES (
        v_opp_id, v_alumni_id, 'Lead Systems Architect', 'JKLU Tech Labs',
        'Jaipur', 'FULL_TIME', 'Design microservices and cloud architecture',
        'Degree in CS and 3+ years experience', CURRENT_DATE + INTERVAL '30 days',
        'PENDING_APPROVAL'
    );
END;
$$;

-- 2. Non-admin or non-AAL2 calling moderate_opportunity is rejected
SELECT throws_matching(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-2222-3333-4444-555555555554","role":"authenticated","aal":"aal1"}', true);
       SELECT public.moderate_opportunity(
           'cccccccc-0000-0000-0000-000000000001'::uuid,
           'APPROVED_PUBLISHED'::public.opportunity_status,
           'Looks good'
       );
    $$,
    'UNAUTHORIZED: Moderating opportunities requires Administrator role with AAL2 MFA',
    'Student without admin/AAL2 is rejected from moderating opportunities'
);

-- 3. AAL2 Admin moderating with CHANGES_REQUESTED and short note (< 5 chars) is rejected
SELECT throws_matching(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-2222-3333-4444-555555555552","role":"authenticated","aal":"aal2"}', true);
       SELECT public.moderate_opportunity(
           'cccccccc-0000-0000-0000-000000000001'::uuid,
           'CHANGES_REQUESTED'::public.opportunity_status,
           'bad'
       );
    $$,
    'REJECTION_REASON_REQUIRED',
    'Rejection / Changes Requested with reason < 5 chars rejected with REJECTION_REASON_REQUIRED'
);

-- 4. AAL2 Admin requesting changes with valid note succeeds
SELECT lives_ok(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-2222-3333-4444-555555555552","role":"authenticated","aal":"aal2"}', true);
       SELECT public.moderate_opportunity(
           'cccccccc-0000-0000-0000-000000000001'::uuid,
           'CHANGES_REQUESTED'::public.opportunity_status,
           'Please specify clear compensation brackets and office location.'
       );
    $$,
    'AAL2 Admin can request changes with documented feedback via moderate_opportunity RPC'
);

-- 5. Verify opportunity status changed to CHANGES_REQUESTED and rejection_reason set
SELECT results_eq(
    $$ SELECT status::text, rejection_reason FROM public.opportunities WHERE id = 'cccccccc-0000-0000-0000-000000000001' $$,
    $$ VALUES ('CHANGES_REQUESTED', 'Please specify clear compensation brackets and office location.') $$,
    'Opportunity transitioned to CHANGES_REQUESTED with recorded feedback'
);

-- 6. Non-creator attempting resubmit_opportunity is rejected
SELECT throws_matching(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-2222-3333-4444-555555555554","role":"authenticated","aal":"aal1"}', true);
       SELECT public.resubmit_opportunity('cccccccc-0000-0000-0000-000000000001'::uuid);
    $$,
    'UNAUTHORIZED: Only the opportunity creator can resubmit',
    'Non-creator cannot resubmit opportunity'
);

-- 7. Opportunity Creator calling resubmit_opportunity succeeds
SELECT lives_ok(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-2222-3333-4444-555555555551","role":"authenticated","aal":"aal1"}', true);
       SELECT public.resubmit_opportunity('cccccccc-0000-0000-0000-000000000001'::uuid);
    $$,
    'Creator can resubmit opportunity via resubmit_opportunity RPC'
);

-- 8. Verify opportunity status transitioned to PENDING_APPROVAL and rejection_reason cleared
SELECT results_eq(
    $$ SELECT status::text, rejection_reason FROM public.opportunities WHERE id = 'cccccccc-0000-0000-0000-000000000001' $$,
    $$ VALUES ('PENDING_APPROVAL', NULL::text) $$,
    'Resubmitted opportunity status is PENDING_APPROVAL and rejection_reason is cleared'
);

-- 9. Verify administrative audit log recorded the resubmission
SELECT results_eq(
    $$ SELECT action_type, target_entity, target_id FROM public.administrative_audit_logs 
       WHERE target_id = 'cccccccc-0000-0000-0000-000000000001' AND action_type = 'OPPORTUNITY_RESUBMITTED' $$,
    $$ VALUES ('OPPORTUNITY_RESUBMITTED'::varchar(100), 'OPPORTUNITY'::varchar(100), 'cccccccc-0000-0000-0000-000000000001'::uuid) $$,
    'Audit log recorded OPPORTUNITY_RESUBMITTED action'
);

-- 10. Resubmitting an opportunity already in PENDING_APPROVAL fails
SELECT throws_matching(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-2222-3333-4444-555555555551","role":"authenticated","aal":"aal1"}', true);
       SELECT public.resubmit_opportunity('cccccccc-0000-0000-0000-000000000001'::uuid);
    $$,
    'INVALID_STATUS: Can only resubmit opportunities in CHANGES_REQUESTED status',
    'Resubmitting an opportunity not in CHANGES_REQUESTED fails with INVALID_STATUS'
);

-- 11. AAL2 Admin approving the opportunity succeeds
SELECT lives_ok(
    $$ 
       SELECT set_config('request.jwt.claims', '{"sub":"11111111-2222-3333-4444-555555555552","role":"authenticated","aal":"aal2"}', true);
       SELECT public.moderate_opportunity(
           'cccccccc-0000-0000-0000-000000000001'::uuid,
           'APPROVED_PUBLISHED'::public.opportunity_status,
           'Approved after salary range clarification'
       );
    $$,
    'AAL2 Admin can approve resubmitted opportunity'
);

-- 12. Verify status is APPROVED_PUBLISHED with valid admin id and timestamp
SELECT results_eq(
    $$ SELECT status::text, approved_by_admin_id FROM public.opportunities WHERE id = 'cccccccc-0000-0000-0000-000000000001' $$,
    $$ VALUES ('APPROVED_PUBLISHED', '11111111-2222-3333-4444-555555555552'::uuid) $$,
    'Approved opportunity has APPROVED_PUBLISHED status and approved_by_admin_id set'
);

SELECT * FROM finish();
ROLLBACK;
