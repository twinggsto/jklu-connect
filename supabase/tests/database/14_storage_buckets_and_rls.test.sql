BEGIN;
SELECT plan(8);

-- TEST 1: All three storage buckets exist
SELECT results_eq(
    $$ SELECT count(*)::integer FROM storage.buckets WHERE id IN ('profile-avatars', 'verification-documents', 'application-resumes') $$,
    $$ VALUES (3) $$,
    'All three buckets exist in storage.buckets'
);

-- TEST 2: All three storage buckets are private (public = false)
SELECT results_eq(
    $$ SELECT count(*)::integer FROM storage.buckets WHERE id IN ('profile-avatars', 'verification-documents', 'application-resumes') AND public = false $$,
    $$ VALUES (3) $$,
    'All three storage buckets are strictly private (public = false)'
);

-- TEST 3: application-resumes file size limit is 2MB (2097152 bytes)
SELECT results_eq(
    $$ SELECT file_size_limit FROM storage.buckets WHERE id = 'application-resumes' $$,
    $$ VALUES (2097152::bigint) $$,
    'application-resumes has 2MB size limit'
);

-- TEST 4: application-resumes allowed mime types is application/pdf only
SELECT results_eq(
    $$ SELECT allowed_mime_types FROM storage.buckets WHERE id = 'application-resumes' $$,
    $$ VALUES (ARRAY['application/pdf']::text[]) $$,
    'application-resumes allows strictly application/pdf'
);

-- TEST 5: profile-avatars file size limit is 500KB (512000 bytes)
SELECT results_eq(
    $$ SELECT file_size_limit FROM storage.buckets WHERE id = 'profile-avatars' $$,
    $$ VALUES (512000::bigint) $$,
    'profile-avatars has 500KB size limit'
);

-- TEST 6: profile-avatars allowed mime types are image formats
SELECT results_eq(
    $$ SELECT allowed_mime_types FROM storage.buckets WHERE id = 'profile-avatars' $$,
    $$ VALUES (ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]) $$,
    'profile-avatars allows strictly jpeg, png, webp'
);

-- TEST 7: verification-documents file size limit is 5MB (5242880 bytes)
SELECT results_eq(
    $$ SELECT file_size_limit FROM storage.buckets WHERE id = 'verification-documents' $$,
    $$ VALUES (5242880::bigint) $$,
    'verification-documents has 5MB size limit'
);

-- TEST 8: Storage policies exist on storage.objects
SELECT results_eq(
    $$ SELECT count(*)::integer >= 9 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' $$,
    $$ VALUES (true) $$,
    'At least 9 storage RLS policies are active on storage.objects'
);

SELECT * FROM finish();
ROLLBACK;
