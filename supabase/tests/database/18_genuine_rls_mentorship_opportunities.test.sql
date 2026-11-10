BEGIN;
SELECT plan(8);

-- Setup test identities as superuser (postgres)
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
VALUES 
  ('55555555-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'student_a@jklu.edu.in', 'pwd', NOW(), '{"app_role":"STUDENT"}', '{"full_name":"Student A"}'),
  ('55555555-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'student_b@jklu.edu.in', 'pwd', NOW(), '{"app_role":"STUDENT"}', '{"full_name":"Student B"}'),
  ('55555555-1111-1111-1111-111111111111', 'mentor_m@jklu.edu.in', 'pwd', NOW(), '{"app_role":"ALUMNI"}', '{"full_name":"Mentor M"}')
ON CONFLICT (id) DO NOTHING;

UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'STUDENT'
WHERE id IN ('55555555-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-bbbb-bbbb-bbbb-bbbbbbbbbbbb');

UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'ALUMNI'
WHERE id = '55555555-1111-1111-1111-111111111111';

INSERT INTO public.mentor_profiles (id, user_id, mentorship_topics, custom_intro)
VALUES ('55555555-0000-0000-0000-111111111111', '55555555-1111-1111-1111-111111111111', ARRAY['Career'], 'Mentor M')
ON CONFLICT (id) DO NOTHING;

-- Session between Student A and Mentor M
INSERT INTO public.mentorship_sessions (
    id, mentor_id, student_id, scheduled_start_at, scheduled_end_at, status, meeting_link
) VALUES (
    '55555555-0000-0000-0000-222222222222',
    '55555555-0000-0000-0000-111111111111',
    '55555555-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    NOW() + INTERVAL '1 day',
    NOW() + INTERVAL '1 day 45 minutes',
    'SCHEDULED',
    'https://meet.jit.si/session-a'
) ON CONFLICT (id) DO NOTHING;

-- Pending Opportunity by Mentor M (Alumni)
INSERT INTO public.opportunities (
    id, creator_id, title, organization, location, opportunity_type, 
    description, requirements, application_deadline, status
) VALUES (
    '55555555-0000-0000-0000-333333333333',
    '55555555-1111-1111-1111-111111111111',
    'ML Intern',
    'AI Labs',
    'Jaipur',
    'INTERNSHIP',
    'Deep Learning',
    'PyTorch',
    CURRENT_DATE + 30,
    'PENDING_APPROVAL'
) ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- Switch to Student A
-- ============================================================================
SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claims" = '{"sub":"55555555-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "role":"authenticated", "aal":"aal1"}';

-- TEST 1: Student A can read own mentorship session
SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.mentorship_sessions WHERE id = '55555555-0000-0000-0000-222222222222' $$,
    $$ VALUES (1) $$,
    '[Student A] Participant can read own mentorship session'
);

-- TEST 2: Student A can update meeting link on own session
SELECT lives_ok(
    $$ UPDATE public.mentorship_sessions SET meeting_link = 'https://meet.jit.si/updated-a' WHERE id = '55555555-0000-0000-0000-222222222222' $$,
    '[Student A] Participant can update meeting link on own session'
);

-- TEST 3: Student A (Student role) CANNOT insert opportunities (RLS check fails)
SELECT throws_ok(
    $$ INSERT INTO public.opportunities (
           id, creator_id, title, organization, location, opportunity_type,
           description, requirements, application_deadline, status
       ) VALUES (
           gen_random_uuid(), '55555555-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Student Job', 'Org', 'Loc',
           'INTERNSHIP', 'Desc', 'Reqs', CURRENT_DATE + 30, 'PENDING_APPROVAL'
       ) $$,
    '42501',
    NULL,
    '[Student A] Student role cannot create opportunities (RLS WITH CHECK violation)'
);

-- ============================================================================
-- Switch to Student B (Unrelated Student)
-- ============================================================================
SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claims" = '{"sub":"55555555-bbbb-bbbb-bbbb-bbbbbbbbbbbb", "role":"authenticated", "aal":"aal1"}';

-- TEST 4: Student B CANNOT read Student A mentorship session (0 rows returned)
SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.mentorship_sessions WHERE id = '55555555-0000-0000-0000-222222222222' $$,
    $$ VALUES (0) $$,
    '[Student B] Cross-user isolation: Cannot read Student A mentorship session'
);

-- TEST 5: Student B CANNOT update Student A mentorship session (0 rows affected)
SELECT results_eq(
    $$ WITH upd AS (
           UPDATE public.mentorship_sessions SET meeting_link = 'https://meet.jit.si/hacked' WHERE id = '55555555-0000-0000-0000-222222222222' RETURNING 1
       ) SELECT count(*)::integer FROM upd $$,
    $$ VALUES (0) $$,
    '[Student B] Cross-user isolation: Cannot update Student A session meeting link (0 rows affected)'
);

-- TEST 6: Student B CANNOT read unapproved opportunity in PENDING_APPROVAL (0 rows returned)
SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.opportunities WHERE id = '55555555-0000-0000-0000-333333333333' $$,
    $$ VALUES (0) $$,
    '[Student B] Cannot read opportunities in PENDING_APPROVAL'
);

-- ============================================================================
-- Switch to Mentor M (Creator of Opportunity)
-- ============================================================================
SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claims" = '{"sub":"55555555-1111-1111-1111-111111111111", "role":"authenticated", "aal":"aal1"}';

-- TEST 7: Creator can read their own pending opportunity
SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.opportunities WHERE id = '55555555-0000-0000-0000-333333333333' $$,
    $$ VALUES (1) $$,
    '[Mentor M] Creator can read own opportunity in PENDING_APPROVAL'
);

-- TEST 8: Mentor M can read session where they are mentor
SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.mentorship_sessions WHERE id = '55555555-0000-0000-0000-222222222222' $$,
    $$ VALUES (1) $$,
    '[Mentor M] Mentor can read mentorship session'
);

SELECT * FROM finish();
ROLLBACK;
