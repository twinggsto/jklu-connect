BEGIN;
SELECT plan(13);

-- 1. Setup test identities
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
VALUES 
  ('11111111-1111-1111-1111-111111111111', 'm1@jklu.edu.in', 'pwd', NOW(), '{"app_role":"ALUMNI"}', '{"full_name":"Mentor 1"}'),
  ('22222222-2222-2222-2222-222222222222', 'm2@jklu.edu.in', 'pwd', NOW(), '{"app_role":"ALUMNI"}', '{"full_name":"Mentor 2"}'),
  ('33333333-3333-3333-3333-333333333333', 's1@jklu.edu.in', 'pwd', NOW(), '{"app_role":"STUDENT"}', '{"full_name":"Student 1"}'),
  ('44444444-4444-4444-4444-444444444444', 's2@jklu.edu.in', 'pwd', NOW(), '{"app_role":"STUDENT"}', '{"full_name":"Student 2"}')
ON CONFLICT (id) DO NOTHING;

-- Ensure users are active
UPDATE public.users SET is_active = true, account_status = 'ACTIVE' 
WHERE id IN ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444444');

-- Setup mentor profiles
INSERT INTO public.mentor_profiles (id, user_id, mentorship_topics, custom_intro)
VALUES 
  ('aaaa1111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', ARRAY['Career'], 'Intro 1'),
  ('bbbb2222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', ARRAY['Resume'], 'Intro 2')
ON CONFLICT (id) DO NOTHING;

-- TEST 1: A valid 45-minute session populates both range columns
INSERT INTO public.mentorship_sessions (
    id, mentor_id, student_id, scheduled_start_at, scheduled_end_at, status, meeting_link
) VALUES (
    'aaaaaaaa-0000-0000-0000-000000000001',
    'aaaa1111-1111-1111-1111-111111111111',
    '33333333-3333-3333-3333-333333333333',
    '2026-11-10 10:00:00+00',
    '2026-11-10 10:45:00+00',
    'SCHEDULED',
    'https://meet.jit.si/session-1'
);

SELECT results_eq(
    $$ SELECT scheduled_slot = tstzrange('2026-11-10 10:00:00+00'::timestamptz, '2026-11-10 10:45:00+00'::timestamptz, '[)')
       FROM public.mentorship_sessions WHERE id = 'aaaaaaaa-0000-0000-0000-000000000001' $$,
    $$ VALUES (true) $$,
    'Trigger populates scheduled_slot correctly on insert'
);

SELECT results_eq(
    $$ SELECT buffered_slot = tstzrange('2026-11-10 10:00:00+00'::timestamptz, '2026-11-10 11:00:00+00'::timestamptz, '[)')
       FROM public.mentorship_sessions WHERE id = 'aaaaaaaa-0000-0000-0000-000000000001' $$,
    $$ VALUES (true) $$,
    'Trigger populates buffered_slot correctly (including 15-minute post-session buffer)'
);

-- TEST 2: Second session for same mentor overlapping with buffered range (10:50 - 11:35) is rejected
SELECT throws_ok(
    $$ INSERT INTO public.mentorship_sessions (
           id, mentor_id, student_id, scheduled_start_at, scheduled_end_at, status
       ) VALUES (
           'aaaaaaaa-0000-0000-0000-000000000002',
           'aaaa1111-1111-1111-1111-111111111111',
           '44444444-4444-4444-4444-444444444444',
           '2026-11-10 10:50:00+00',
           '2026-11-10 11:35:00+00',
           'SCHEDULED'
       ) $$,
    '23P01',
    NULL,
    'Mentor exclusion constraint rejects session overlapping within 15-minute mentor buffer'
);

-- TEST 3: Second session starting exactly at 11:00 (15 min after prior session end 10:45) is accepted
SELECT lives_ok(
    $$ INSERT INTO public.mentorship_sessions (
           id, mentor_id, student_id, scheduled_start_at, scheduled_end_at, status
       ) VALUES (
           'aaaaaaaa-0000-0000-0000-000000000003',
           'aaaa1111-1111-1111-1111-111111111111',
           '44444444-4444-4444-4444-444444444444',
           '2026-11-10 11:00:00+00',
           '2026-11-10 11:45:00+00',
           'SCHEDULED'
       ) $$,
    'Session beginning exactly 15 minutes after prior session end is accepted'
);

-- TEST 4: Student exclusion - overlapping session for same student with different mentor is rejected
SELECT throws_ok(
    $$ INSERT INTO public.mentorship_sessions (
           id, mentor_id, student_id, scheduled_start_at, scheduled_end_at, status
       ) VALUES (
           'aaaaaaaa-0000-0000-0000-000000000004',
           'bbbb2222-2222-2222-2222-222222222222',
           '33333333-3333-3333-3333-333333333333',
           '2026-11-10 10:30:00+00',
           '2026-11-10 11:15:00+00',
           'SCHEDULED'
       ) $$,
    '23P01',
    NULL,
    'Student exclusion constraint rejects overlapping session across different mentors'
);

-- TEST 5: Student constraint does NOT impose mentor 15-minute buffer on student
-- Student 1 ends at 10:45 with Mentor 1. Student 1 starts at 10:50 with Mentor 2 (non-overlapping student slot).
SELECT lives_ok(
    $$ INSERT INTO public.mentorship_sessions (
           id, mentor_id, student_id, scheduled_start_at, scheduled_end_at, status
       ) VALUES (
           'aaaaaaaa-0000-0000-0000-000000000005',
           'bbbb2222-2222-2222-2222-222222222222',
           '33333333-3333-3333-3333-333333333333',
           '2026-11-10 10:50:00+00',
           '2026-11-10 11:35:00+00',
           'SCHEDULED'
       ) $$,
    'Student constraint does not impose 15-minute buffer on student across different mentors'
);

-- TEST 6: Non-overlapping sessions remain valid
SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.mentorship_sessions WHERE status = 'SCHEDULED' $$,
    $$ VALUES (3) $$,
    'Three valid non-overlapping sessions are stored'
);

-- TEST 7: Updating the schedule remains blocked by session immutability guard
SELECT throws_ok(
    $$ UPDATE public.mentorship_sessions 
       SET scheduled_start_at = '2026-11-10 12:00:00+00', scheduled_end_at = '2026-11-10 12:45:00+00'
       WHERE id = 'aaaaaaaa-0000-0000-0000-000000000001' $$,
    '42501',
    NULL,
    'Session schedule modification is blocked by guard trigger'
);

-- TEST 8: Updating meeting_link is allowed
SELECT lives_ok(
    $$ UPDATE public.mentorship_sessions 
       SET meeting_link = 'https://meet.jit.si/session-updated'
       WHERE id = 'aaaaaaaa-0000-0000-0000-000000000001' $$,
    'Updating meeting_link is permitted'
);

-- TEST 9: Updating meeting_link preserves scheduled_slot
SELECT results_eq(
    $$ SELECT scheduled_slot = tstzrange('2026-11-10 10:00:00+00'::timestamptz, '2026-11-10 10:45:00+00'::timestamptz, '[)')
       FROM public.mentorship_sessions WHERE id = 'aaaaaaaa-0000-0000-0000-000000000001' $$,
    $$ VALUES (true) $$,
    'Meeting link update preserves scheduled_slot'
);

-- TEST 10: Updating meeting_link preserves buffered_slot
SELECT results_eq(
    $$ SELECT buffered_slot = tstzrange('2026-11-10 10:00:00+00'::timestamptz, '2026-11-10 11:00:00+00'::timestamptz, '[)')
       FROM public.mentorship_sessions WHERE id = 'aaaaaaaa-0000-0000-0000-000000000001' $$,
    $$ VALUES (true) $$,
    'Meeting link update preserves buffered_slot'
);

-- TEST 11: Check that ex_no_overlapping_mentor_sessions index exists and uses column buffered_slot
SELECT results_eq(
    $$ SELECT count(*)::integer FROM pg_constraint WHERE conname = 'ex_no_overlapping_mentor_sessions' AND contype = 'x' $$,
    $$ VALUES (1) $$,
    'ex_no_overlapping_mentor_sessions exclusion constraint is active'
);

-- TEST 12: Check that ex_no_overlapping_student_sessions index exists and uses column scheduled_slot
SELECT results_eq(
    $$ SELECT count(*)::integer FROM pg_constraint WHERE conname = 'ex_no_overlapping_student_sessions' AND contype = 'x' $$,
    $$ VALUES (1) $$,
    'ex_no_overlapping_student_sessions exclusion constraint is active'
);

SELECT * FROM finish();
ROLLBACK;
