BEGIN;
SELECT plan(8);

-- 1. Setup test identities
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
VALUES 
  ('33333333-1111-1111-1111-111111111111', 'mentor_eng@jklu.edu.in', 'pwd', NOW(), '{"app_role":"ALUMNI"}', '{"full_name":"Mentor Eng"}'),
  ('33333333-1111-1111-1111-222222222222', 'student_eng@jklu.edu.in', 'pwd', NOW(), '{"app_role":"STUDENT"}', '{"full_name":"Student Eng"}')
ON CONFLICT (id) DO NOTHING;

UPDATE public.users SET is_active = true, account_status = 'ACTIVE' 
WHERE id IN ('33333333-1111-1111-1111-111111111111', '33333333-1111-1111-1111-222222222222');

INSERT INTO public.mentor_profiles (id, user_id, mentorship_topics, custom_intro)
VALUES ('33333333-aaaa-1111-1111-111111111111', '33333333-1111-1111-1111-111111111111', ARRAY['Career Advice'], 'Hello')
ON CONFLICT (id) DO NOTHING;

-- TEST 1: Table exists
SELECT has_table('public', 'mentorship_requests', 'mentorship_requests table exists');

-- TEST 2: Valid request begins in PENDING
INSERT INTO public.mentorship_requests (
    id, student_id, mentor_id, topic, goals, proposed_duration_weeks, status
) VALUES (
    'dddddddd-0000-0000-0000-000000000001',
    '33333333-1111-1111-1111-222222222222',
    '33333333-aaaa-1111-1111-111111111111',
    'Career Planning',
    'Plan career in distributed systems',
    4,
    'PENDING'
);

SELECT results_eq(
    $$ SELECT status::text FROM public.mentorship_requests WHERE id = 'dddddddd-0000-0000-0000-000000000001' $$,
    $$ VALUES ('PENDING') $$,
    'Mentorship request starts in PENDING'
);

-- TEST 3: Duplicate pending request rejected by uq_pending_mentorship_req
SELECT throws_ok(
    $$ INSERT INTO public.mentorship_requests (
           id, student_id, mentor_id, topic, goals, proposed_duration_weeks, status
       ) VALUES (
           'dddddddd-0000-0000-0000-000000000002',
           '33333333-1111-1111-1111-222222222222',
           '33333333-aaaa-1111-1111-111111111111',
           'Second Topic',
           'Another goal',
           4,
           'PENDING'
       ) $$,
    '23505',
    NULL,
    'Duplicate pending request violates uq_pending_mentorship_req'
);

-- TEST 4: Duration outside 2-12 weeks violates check constraint
SELECT throws_ok(
    $$ INSERT INTO public.mentorship_requests (
           id, student_id, mentor_id, topic, goals, proposed_duration_weeks, status
       ) VALUES (
           'dddddddd-0000-0000-0000-000000000003',
           '33333333-1111-1111-1111-222222222222',
           '33333333-aaaa-1111-1111-111111111111',
           'Invalid Duration',
           'Too short',
           1,
           'PENDING'
       ) $$,
    '23514',
    NULL,
    'Proposed duration < 2 weeks violates check constraint'
);

-- TEST 5: Cannot insert request directly in ACCEPTED status
SELECT throws_ok(
    $$ INSERT INTO public.mentorship_requests (
           id, student_id, mentor_id, topic, goals, proposed_duration_weeks, status
       ) VALUES (
           'dddddddd-0000-0000-0000-000000000004',
           '33333333-1111-1111-1111-222222222222',
           '33333333-aaaa-1111-1111-111111111111',
           'Bypassed Topic',
           'Goals',
           4,
           'ACCEPTED'
       ) $$,
    'P0003',
    NULL,
    'Inserting request directly in ACCEPTED status is blocked by creation guard'
);

-- TEST 6: Mentor acceptance transitions to ACCEPTED
SELECT lives_ok(
    $$ UPDATE public.mentorship_requests 
       SET status = 'ACCEPTED', mentor_response_note = 'Happy to mentor you'
       WHERE id = 'dddddddd-0000-0000-0000-000000000001' $$,
    'Mentor acceptance updates status to ACCEPTED'
);

-- TEST 7: Request status after acceptance is ACCEPTED
SELECT results_eq(
    $$ SELECT status::text FROM public.mentorship_requests WHERE id = 'dddddddd-0000-0000-0000-000000000001' $$,
    $$ VALUES ('ACCEPTED') $$,
    'Request is in ACCEPTED status'
);

-- TEST 8: Once accepted, another pending request between same pair is still blocked
SELECT throws_ok(
    $$ INSERT INTO public.mentorship_requests (
           id, student_id, mentor_id, topic, goals, proposed_duration_weeks, status
       ) VALUES (
           'dddddddd-0000-0000-0000-000000000005',
           '33333333-1111-1111-1111-222222222222',
           '33333333-aaaa-1111-1111-111111111111',
           'Another Request',
           'Goals',
           4,
           'PENDING'
       ) $$,
    '23505',
    NULL,
    'Cannot open new request while prior request is active ACCEPTED'
);

SELECT * FROM finish();
ROLLBACK;
