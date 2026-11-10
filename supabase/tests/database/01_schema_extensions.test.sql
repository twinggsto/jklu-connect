BEGIN;
SELECT plan(10);

-- 1. Test extensions
SELECT has_extension('uuid-ossp', 'Extension uuid-ossp should be installed');
SELECT has_extension('pgcrypto', 'Extension pgcrypto should be installed');
SELECT has_extension('btree_gist', 'Extension btree_gist should be installed');

-- 2. Test schemas
SELECT has_schema('public', 'Schema public should exist');
SELECT has_schema('app_internal', 'Schema app_internal should exist');

-- 3. Test app_internal core functions
SELECT has_function('app_internal', 'is_admin', ARRAY['uuid'], 'Function app_internal.is_admin(uuid) should exist');
SELECT has_function('app_internal', 'is_unblocked_with', ARRAY['uuid', 'uuid'], 'Function app_internal.is_unblocked_with(uuid, uuid) should exist');
SELECT has_function('app_internal', 'is_caller_active', ARRAY[]::text[], 'Function app_internal.is_caller_active() should exist');

-- 4. Test search_path security on SECURITY DEFINER functions
SELECT results_eq(
    $$ SELECT prosecdef AND proconfig = ARRAY['search_path=""'] FROM pg_proc JOIN pg_namespace n ON pg_proc.pronamespace = n.oid WHERE proname = 'is_admin' AND n.nspname = 'app_internal' $$,
    $$ VALUES (true) $$,
    'app_internal.is_admin must be SECURITY DEFINER with empty search_path'
);

SELECT results_eq(
    $$ SELECT prosecdef AND proconfig = ARRAY['search_path=""'] FROM pg_proc JOIN pg_namespace n ON pg_proc.pronamespace = n.oid WHERE proname = 'is_caller_active' AND n.nspname = 'app_internal' $$,
    $$ VALUES (true) $$,
    'app_internal.is_caller_active must be SECURITY DEFINER with empty search_path'
);

SELECT * FROM finish();
ROLLBACK;
