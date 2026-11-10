BEGIN;
SELECT plan(17);

-- 1. Setup test identities
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
VALUES 
  ('11111111-2222-3333-4444-555555555551', 'creator@jklu.edu.in', 'pwd', NOW(), '{"app_role":"ALUMNI"}', '{"full_name":"Creator"}'),
  ('11111111-2222-3333-4444-555555555552', 'admin_a@jklu.edu.in', 'pwd', NOW(), '{"app_role":"ADMIN"}', '{"full_name":"Admin A"}'),
  ('11111111-2222-3333-4444-555555555553', 'admin_b@jklu.edu.in', 'pwd', NOW(), '{"app_role":"ADMIN"}', '{"full_name":"Admin B"}'),
  ('11111111-2222-3333-4444-555555555554', 'student_s@jklu.edu.in', 'pwd', NOW(), '{"app_role":"STUDENT"}', '{"full_name":"Student S"}')
ON CONFLICT (id) DO NOTHING;

UPDATE public.users SET is_active = true, account_status = 'ACTIVE' 
WHERE id = '11111111-2222-3333-4444-555555555551';

UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'ADMIN' 
WHERE id IN ('11111111-2222-3333-4444-555555555552', '11111111-2222-3333-4444-555555555553');

UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'STUDENT' 
WHERE id = '11111111-2222-3333-4444-555555555554';

-- TEST 1 & 2: Table exists and PK
SELECT has_table('public', 'opportunities', 'opportunities table exists');
SELECT col_is_pk('public', 'opportunities', 'id', 'opportunities pk on id');

-- TEST 3: New opportunity starts in PENDING_APPROVAL
INSERT INTO public.opportunities (
    id, creator_id, title, organization, location, opportunity_type, 
    description, requirements, application_deadline, status
) VALUES (
    'bbbbbbbb-0000-0000-0000-000000000001',
    '11111111-2222-3333-4444-555555555551',
    'Software Engineer',
    'Acme Corp',
    'Jaipur',
    'FULL_TIME',
    'Build distributed systems',
    'PostgreSQL, Node.js',
    CURRENT_DATE + 30,
    'PENDING_APPROVAL'
);

SELECT results_eq(
    $$ SELECT status::text FROM public.opportunities WHERE id = 'bbbbbbbb-0000-0000-0000-000000000001' $$,
    $$ VALUES ('PENDING_APPROVAL') $$,
    'New opportunity begins in PENDING_APPROVAL'
);

-- TEST 4: Cannot insert opportunity directly in APPROVED_PUBLISHED status
SELECT throws_ok(
    $$ INSERT INTO public.opportunities (
           id, creator_id, title, organization, location, opportunity_type, 
           description, requirements, application_deadline, status
       ) VALUES (
           'bbbbbbbb-0000-0000-0000-000000000002',
           '11111111-2222-3333-4444-555555555551',
           'Bypassed Job',
           'Acme Corp',
           'Jaipur',
           'FULL_TIME',
           'Desc',
           'Reqs',
           CURRENT_DATE + 30,
           'APPROVED_PUBLISHED'
       ) $$,
    'P0003',
    NULL,
    'Inserting opportunity in APPROVED_PUBLISHED status is blocked by creation guard'
);

-- TEST 5: Creator self-approval on update is prohibited
SELECT throws_ok(
    $$ SET LOCAL "request.jwt.claims" = '{"sub":"11111111-2222-3333-4444-555555555551", "role":"authenticated", "aal":"aal2"}';
       UPDATE public.opportunities 
       SET status = 'APPROVED_PUBLISHED'
       WHERE id = 'bbbbbbbb-0000-0000-0000-000000000001'; $$,
    '42501',
    NULL,
    'Creator self-approval is blocked by moderation guard'
);

-- TEST 6: Legitimate AAL2 Admin can approve opportunity
SELECT lives_ok(
    $$ SET LOCAL "request.jwt.claims" = '{"sub":"11111111-2222-3333-4444-555555555552", "role":"authenticated", "aal":"aal2"}';
       UPDATE public.opportunities 
       SET status = 'APPROVED_PUBLISHED'
       WHERE id = 'bbbbbbbb-0000-0000-0000-000000000001'; $$,
    'AAL2 Admin approval succeeds'
);

-- TEST 7: Attribution is set to acting admin
SELECT results_eq(
    $$ SELECT approved_by_admin_id FROM public.opportunities WHERE id = 'bbbbbbbb-0000-0000-0000-000000000001' $$,
    $$ VALUES ('11111111-2222-3333-4444-555555555552'::uuid) $$,
    'approved_by_admin_id is securely attributed to acting admin'
);

-- TEST 8: Database-generated approved_at is verified
SELECT ok(
    (SELECT approved_at IS NOT NULL FROM public.opportunities WHERE id = 'bbbbbbbb-0000-0000-0000-000000000001'),
    'approved_at is populated by database clock timestamp on approval'
);

-- Insert additional opportunities in PENDING_APPROVAL for moderation testing
INSERT INTO public.opportunities (
    id, creator_id, title, organization, location, opportunity_type, 
    description, requirements, application_deadline, status
) VALUES 
  ('bbbbbbbb-0000-0000-0000-000000000003', '11111111-2222-3333-4444-555555555551', 'Data Scientist', 'Org', 'Loc', 'FULL_TIME', 'Desc', 'Reqs', CURRENT_DATE + 30, 'PENDING_APPROVAL'),
  ('bbbbbbbb-0000-0000-0000-000000000004', '11111111-2222-3333-4444-555555555551', 'DevOps Eng', 'Org', 'Loc', 'FULL_TIME', 'Desc', 'Reqs', CURRENT_DATE + 30, 'PENDING_APPROVAL'),
  ('bbbbbbbb-0000-0000-0000-000000000005', '11111111-2222-3333-4444-555555555551', 'QA Lead', 'Org', 'Loc', 'FULL_TIME', 'Desc', 'Reqs', CURRENT_DATE + 30, 'PENDING_APPROVAL');

-- TEST 9: AAL2 Admin transitions PENDING_APPROVAL to REJECTED with valid reason
SELECT lives_ok(
    $$ SET LOCAL "request.jwt.claims" = '{"sub":"11111111-2222-3333-4444-555555555552", "role":"authenticated", "aal":"aal2"}';
       UPDATE public.opportunities 
       SET status = 'REJECTED', rejection_reason = 'Does not meet university placement guidelines'
       WHERE id = 'bbbbbbbb-0000-0000-0000-000000000003'; $$,
    'AAL2 Admin can reject pending opportunity with documented reason'
);

-- TEST 10: REJECTED clears approval metadata
SELECT results_eq(
    $$ SELECT (approved_by_admin_id IS NULL AND approved_at IS NULL) FROM public.opportunities WHERE id = 'bbbbbbbb-0000-0000-0000-000000000003' $$,
    $$ VALUES (true) $$,
    'REJECTED transition ensures approval metadata is cleared'
);

-- TEST 11: AAL2 Admin transitions PENDING_APPROVAL to CHANGES_REQUESTED with valid reason
SELECT lives_ok(
    $$ SET LOCAL "request.jwt.claims" = '{"sub":"11111111-2222-3333-4444-555555555552", "role":"authenticated", "aal":"aal2"}';
       UPDATE public.opportunities 
       SET status = 'CHANGES_REQUESTED', rejection_reason = 'Please clarify salary range and eligibility criteria'
       WHERE id = 'bbbbbbbb-0000-0000-0000-000000000004'; $$,
    'AAL2 Admin can request changes with documented feedback'
);

-- TEST 12: CHANGES_REQUESTED clears approval metadata
SELECT results_eq(
    $$ SELECT (approved_by_admin_id IS NULL AND approved_at IS NULL) FROM public.opportunities WHERE id = 'bbbbbbbb-0000-0000-0000-000000000004' $$,
    $$ VALUES (true) $$,
    'CHANGES_REQUESTED transition ensures approval metadata is cleared'
);

-- TEST 13: Rejection with NULL reason is rejected (P0002)
SELECT throws_ok(
    $$ SET LOCAL "request.jwt.claims" = '{"sub":"11111111-2222-3333-4444-555555555552", "role":"authenticated", "aal":"aal2"}';
       UPDATE public.opportunities 
       SET status = 'REJECTED', rejection_reason = NULL
       WHERE id = 'bbbbbbbb-0000-0000-0000-000000000005'; $$,
    'P0002',
    NULL,
    'Rejection without documented reason is rejected with P0002'
);

-- TEST 14: Rejection with short reason (< 5 chars) is rejected (P0002)
SELECT throws_ok(
    $$ SET LOCAL "request.jwt.claims" = '{"sub":"11111111-2222-3333-4444-555555555552", "role":"authenticated", "aal":"aal2"}';
       UPDATE public.opportunities 
       SET status = 'CHANGES_REQUESTED', rejection_reason = 'Bad'
       WHERE id = 'bbbbbbbb-0000-0000-0000-000000000005'; $$,
    'P0002',
    NULL,
    'Changes requested with reason < 5 chars is rejected with P0002'
);

-- TEST 15: Student cannot perform moderation
SELECT throws_ok(
    $$ SET LOCAL "request.jwt.claims" = '{"sub":"11111111-2222-3333-4444-555555555554", "role":"authenticated", "aal":"aal2"}';
       UPDATE public.opportunities 
       SET status = 'APPROVED_PUBLISHED'
       WHERE id = 'bbbbbbbb-0000-0000-0000-000000000005'; $$,
    '42501',
    NULL,
    'Student role cannot perform opportunity moderation'
);

-- TEST 16: Admin without AAL2 cannot moderate
SELECT throws_ok(
    $$ SET LOCAL "request.jwt.claims" = '{"sub":"11111111-2222-3333-4444-555555555552", "role":"authenticated", "aal":"aal1"}';
       UPDATE public.opportunities 
       SET status = 'APPROVED_PUBLISHED'
       WHERE id = 'bbbbbbbb-0000-0000-0000-000000000005'; $$,
    '42501',
    NULL,
    'Admin without AAL2 MFA cannot moderate opportunity'
);

-- TEST 17: Creator can legitimately delete their own opportunity
SELECT lives_ok(
    $$ SET LOCAL "request.jwt.claims" = '{"sub":"11111111-2222-3333-4444-555555555551", "role":"authenticated"}';
       DELETE FROM public.opportunities 
       WHERE id = 'bbbbbbbb-0000-0000-0000-000000000001'; $$,
    'Creator can legitimately delete their own opportunity'
);

SELECT * FROM finish();
ROLLBACK;
