BEGIN;
SELECT plan(13);

-- 1. Check applied count in schema_migrations
SELECT results_eq(
    $$ SELECT count(*)::integer FROM supabase_migrations.schema_migrations $$,
    $$ VALUES (14) $$,
    'Exactly 14 migrations are recorded as applied in schema_migrations'
);

-- 2. Verify all versions 01 through 14 in chronological order
SELECT results_eq(
    $$ SELECT version FROM supabase_migrations.schema_migrations ORDER BY version $$,
    $$ VALUES 
        ('20261109000001'),
        ('20261109000002'),
        ('20261109000003'),
        ('20261109000004'),
        ('20261109000005'),
        ('20261109000006'),
        ('20261109000007'),
        ('20261109000008'),
        ('20261109000009'),
        ('20261109000010'),
        ('20261109000011'),
        ('20261109000012'),
        ('20261109000013'),
        ('20261109000014')
    $$,
    'All 14 migrations are applied in strict sequential order'
);

-- 3. Confirm all critical tables from migrations 06-11 exist
SELECT has_table('public', 'mentor_profiles', 'mentor_profiles table exists');
SELECT has_table('public', 'mentorship_requests', 'mentorship_requests table exists');
SELECT has_table('public', 'mentorship_sessions', 'mentorship_sessions table exists');
SELECT has_table('public', 'session_feedback', 'session_feedback table exists');
SELECT has_table('public', 'opportunities', 'opportunities table exists');
SELECT has_table('public', 'job_applications', 'job_applications table exists');
SELECT has_table('public', 'referral_requests', 'referral_requests table exists');
SELECT has_table('public', 'administrative_audit_logs', 'administrative_audit_logs table exists');
SELECT has_view('public', 'profile_directory_view', 'profile_directory_view view exists');
SELECT has_table('storage', 'buckets', 'storage.buckets table exists');
SELECT results_eq(
    $$ SELECT count(*)::integer FROM storage.buckets WHERE id IN ('profile-avatars', 'verification-documents', 'application-resumes') $$,
    $$ VALUES (3) $$,
    'Storage buckets profile-avatars, verification-documents, application-resumes exist'
);

SELECT * FROM finish();
ROLLBACK;
