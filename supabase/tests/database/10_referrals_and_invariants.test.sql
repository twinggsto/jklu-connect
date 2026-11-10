BEGIN;
SELECT plan(10);

-- 1. Setup test identities
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
VALUES 
  ('22222222-1111-1111-1111-111111111111', 'alumni_ref@jklu.edu.in', 'pwd', NOW(), '{"app_role":"ALUMNI"}', '{"full_name":"Alumni Referrer"}'),
  ('22222222-1111-1111-1111-222222222222', 'student_ref@jklu.edu.in', 'pwd', NOW(), '{"app_role":"STUDENT"}', '{"full_name":"Student Applicant"}'),
  ('22222222-1111-1111-1111-333333333333', 'admin_ref@jklu.edu.in', 'pwd', NOW(), '{"app_role":"ADMIN"}', '{"full_name":"Admin Reviewer"}')
ON CONFLICT (id) DO NOTHING;

UPDATE public.users SET is_active = true, account_status = 'ACTIVE' 
WHERE id IN ('22222222-1111-1111-1111-111111111111', '22222222-1111-1111-1111-222222222222');

UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'ADMIN' 
WHERE id = '22222222-1111-1111-1111-333333333333';

-- Setup test opportunity starting in PENDING_APPROVAL
INSERT INTO public.opportunities (
    id, creator_id, title, organization, location, opportunity_type, 
    description, requirements, application_deadline, referral_available, status
) VALUES (
    'cccccccc-0000-0000-0000-000000000001',
    '22222222-1111-1111-1111-111111111111',
    'Cloud Architect',
    'Enterprise Corp',
    'Remote',
    'FULL_TIME',
    'Cloud infrastructure',
    'AWS, Terraform',
    CURRENT_DATE + 30,
    true,
    'PENDING_APPROVAL'
);

-- Approve opportunity to APPROVED_PUBLISHED
UPDATE public.opportunities 
SET status = 'APPROVED_PUBLISHED' 
WHERE id = 'cccccccc-0000-0000-0000-000000000001';

-- TEST 1 & 2: Tables exist
SELECT has_table('public', 'referral_requests', 'referral_requests table exists');
SELECT has_table('public', 'referral_status_history', 'referral_status_history table exists');

-- TEST 3: Create initial referral request
INSERT INTO public.referral_requests (
    id, opportunity_id, student_id, alumni_id, resume_storage_path, statement_of_purpose, status
) VALUES (
    'cccccccc-0000-0000-0000-000000000002',
    'cccccccc-0000-0000-0000-000000000001',
    '22222222-1111-1111-1111-222222222222',
    '22222222-1111-1111-1111-111111111111',
    'application-resumes/22222222-1111-1111-1111-222222222222/resume.pdf',
    'Excited to apply for Cloud Architect position',
    'REQUESTED'
);

SELECT results_eq(
    $$ SELECT status::text FROM public.referral_requests WHERE id = 'cccccccc-0000-0000-0000-000000000002' $$,
    $$ VALUES ('REQUESTED') $$,
    'Referral request starts in REQUESTED'
);

-- TEST 4: Duplicate active referral for same student and opportunity is rejected
SELECT throws_ok(
    $$ INSERT INTO public.referral_requests (
           id, opportunity_id, student_id, alumni_id, resume_storage_path, statement_of_purpose, status
       ) VALUES (
           'cccccccc-0000-0000-0000-000000000003',
           'cccccccc-0000-0000-0000-000000000001',
           '22222222-1111-1111-1111-222222222222',
           '22222222-1111-1111-1111-111111111111',
           'application-resumes/22222222-1111-1111-1111-222222222222/resume2.pdf',
           'Second attempt',
           'REQUESTED'
       ) $$,
    '23505',
    NULL,
    'Duplicate active referral for same student-opportunity violates uq_active_referral_per_student_opp'
);

-- TEST 5: Progression to REVIEWING and ACCEPTED under alumni auth
SELECT lives_ok(
    $$ SET LOCAL "request.jwt.claims" = '{"sub":"22222222-1111-1111-1111-111111111111", "role":"authenticated"}';
       UPDATE public.referral_requests SET status = 'REVIEWING' WHERE id = 'cccccccc-0000-0000-0000-000000000002';
       UPDATE public.referral_requests SET status = 'ACCEPTED' WHERE id = 'cccccccc-0000-0000-0000-000000000002'; $$,
    'Referral progresses from REQUESTED -> REVIEWING -> ACCEPTED'
);

-- TEST 6: Progress to EMPLOYER_ACCEPTED under alumni auth
SELECT lives_ok(
    $$ SET LOCAL "request.jwt.claims" = '{"sub":"22222222-1111-1111-1111-111111111111", "role":"authenticated"}';
       UPDATE public.referral_requests SET status = 'SUBMITTED_TO_EMPLOYER' WHERE id = 'cccccccc-0000-0000-0000-000000000002';
       UPDATE public.referral_requests SET status = 'EMPLOYER_ACCEPTED' WHERE id = 'cccccccc-0000-0000-0000-000000000002'; $$,
    'Referral progresses to EMPLOYER_ACCEPTED'
);

-- TEST 7: EMPLOYER_ACCEPTED lock is retained - cannot transition to DECLINED
SELECT throws_ok(
    $$ SET LOCAL "request.jwt.claims" = '{"sub":"22222222-1111-1111-1111-111111111111", "role":"authenticated"}';
       UPDATE public.referral_requests SET status = 'DECLINED' WHERE id = 'cccccccc-0000-0000-0000-000000000002'; $$,
    '55000',
    NULL,
    'Referral in EMPLOYER_ACCEPTED cannot be declined (permanent lock)'
);

-- TEST 8: EMPLOYER_ACCEPTED progresses to HIRED
SELECT lives_ok(
    $$ SET LOCAL "request.jwt.claims" = '{"sub":"22222222-1111-1111-1111-111111111111", "role":"authenticated"}';
       UPDATE public.referral_requests SET status = 'HIRED' WHERE id = 'cccccccc-0000-0000-0000-000000000002'; $$,
    'EMPLOYER_ACCEPTED progresses to terminal HIRED status'
);

-- TEST 9: HIRED is terminal
SELECT throws_ok(
    $$ SET LOCAL "request.jwt.claims" = '{"sub":"22222222-1111-1111-1111-111111111111", "role":"authenticated"}';
       UPDATE public.referral_requests SET status = 'ACCEPTED' WHERE id = 'cccccccc-0000-0000-0000-000000000002'; $$,
    '55000',
    NULL,
    'HIRED is terminal and cannot transition to other status'
);

-- TEST 10: Referral status history is recorded
SELECT results_eq(
    $$ SELECT count(*)::integer >= 4 FROM public.referral_status_history WHERE referral_id = 'cccccccc-0000-0000-0000-000000000002' $$,
    $$ VALUES (true) $$,
    'Referral status history records transitions'
);

SELECT * FROM finish();
ROLLBACK;
