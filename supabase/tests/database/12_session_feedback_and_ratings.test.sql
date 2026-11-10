BEGIN;
SELECT plan(10);

-- 1. Setup test identities
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
VALUES 
  ('44444444-1111-1111-1111-111111111111', 'm_fb@jklu.edu.in', 'pwd', NOW(), '{"app_role":"ALUMNI"}', '{"full_name":"Mentor FB"}'),
  ('44444444-1111-1111-1111-222222222222', 's_fb@jklu.edu.in', 'pwd', NOW(), '{"app_role":"STUDENT"}', '{"full_name":"Student FB"}')
ON CONFLICT (id) DO NOTHING;

UPDATE public.users SET is_active = true, account_status = 'ACTIVE' 
WHERE id IN ('44444444-1111-1111-1111-111111111111', '44444444-1111-1111-1111-222222222222');

INSERT INTO public.mentor_profiles (id, user_id, mentorship_topics, custom_intro)
VALUES ('44444444-aaaa-1111-1111-111111111111', '44444444-1111-1111-1111-111111111111', ARRAY['Interview Prep'], 'Intro')
ON CONFLICT (id) DO NOTHING;

-- Create completed mentorship session
INSERT INTO public.mentorship_sessions (
    id, mentor_id, student_id, scheduled_start_at, scheduled_end_at, status
) VALUES (
    'eeeeeeee-0000-0000-0000-000000000001',
    '44444444-aaaa-1111-1111-111111111111',
    '44444444-1111-1111-1111-222222222222',
    NOW() - INTERVAL '2 hours',
    NOW() - INTERVAL '1 hour 15 minutes',
    'COMPLETED'
);

-- TEST 1: Table exists
SELECT has_table('public', 'session_feedback', 'session_feedback table exists');
SELECT col_is_pk('public', 'session_feedback', 'id', 'session_feedback pk on id');

-- TEST 2: Initial mentor ratings (default 5.00, 0 reviews)
SELECT results_eq(
    $$ SELECT average_rating, total_reviews FROM public.mentor_profiles WHERE id = '44444444-aaaa-1111-1111-111111111111' $$,
    $$ VALUES (5.00::numeric(3,2), 0) $$,
    'Mentor initially has default 5.00 average and 0 total_reviews'
);

-- TEST 3: Rating outside 1-5 violates check constraint
SELECT throws_ok(
    $$ INSERT INTO public.session_feedback (
           id, session_id, student_id, mentor_id, rating, feedback_text
       ) VALUES (
           'eeeeeeee-0000-0000-0000-000000000002',
           'eeeeeeee-0000-0000-0000-000000000001',
           '44444444-1111-1111-1111-222222222222',
           '44444444-aaaa-1111-1111-111111111111',
           6,
           'Invalid 6 stars'
       ) $$,
    '23514',
    NULL,
    'Rating > 5 violates check constraint'
);

-- TEST 4: Direct mutation of mentor rating metrics is blocked by guard trigger
SELECT throws_ok(
    $$ UPDATE public.mentor_profiles 
       SET average_rating = 4.00, total_reviews = 10
       WHERE id = '44444444-aaaa-1111-1111-111111111111' $$,
    '42501',
    NULL,
    'Direct mutation of rating metrics is blocked by trg_guard_mentor_metrics'
);

-- TEST 5: Legitimate feedback insertion succeeds
SELECT lives_ok(
    $$ INSERT INTO public.session_feedback (
           id, session_id, student_id, mentor_id, rating, feedback_text, is_public
       ) VALUES (
           'eeeeeeee-0000-0000-0000-000000000003',
           'eeeeeeee-0000-0000-0000-000000000001',
           '44444444-1111-1111-1111-222222222222',
           '44444444-aaaa-1111-1111-111111111111',
           4,
           'Great session on system design',
           true
       ) $$,
    'Feedback insertion succeeds on completed session'
);

-- TEST 6: Trigger recalculates mentor average_rating and total_reviews
SELECT results_eq(
    $$ SELECT average_rating, total_reviews FROM public.mentor_profiles WHERE id = '44444444-aaaa-1111-1111-111111111111' $$,
    $$ VALUES (4.00::numeric(3,2), 1) $$,
    'Trigger automatically recalculated average_rating to 4.00 and total_reviews to 1'
);

-- TEST 7: Duplicate feedback on same session violates unique constraint
SELECT throws_ok(
    $$ INSERT INTO public.session_feedback (
           id, session_id, student_id, mentor_id, rating, feedback_text
       ) VALUES (
           'eeeeeeee-0000-0000-0000-000000000004',
           'eeeeeeee-0000-0000-0000-000000000001',
           '44444444-1111-1111-1111-222222222222',
           '44444444-aaaa-1111-1111-111111111111',
           5,
           'Duplicate feedback'
       ) $$,
    '23505',
    NULL,
    'Duplicate feedback on same session violates session_feedback_session_id_key'
);

-- TEST 8: Deletion of feedback recalculates ratings back to baseline
SELECT lives_ok(
    $$ DELETE FROM public.session_feedback WHERE id = 'eeeeeeee-0000-0000-0000-000000000003' $$,
    'Feedback deletion succeeds'
);

-- TEST 9: Recalculated to default after delete
SELECT results_eq(
    $$ SELECT average_rating, total_reviews FROM public.mentor_profiles WHERE id = '44444444-aaaa-1111-1111-111111111111' $$,
    $$ VALUES (5.00::numeric(3,2), 0) $$,
    'After feedback deletion, mentor metrics reset to baseline (5.00, 0)'
);

SELECT * FROM finish();
ROLLBACK;
