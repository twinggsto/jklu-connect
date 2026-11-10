BEGIN;
SELECT plan(8);

-- 1. Verify exact count of app_internal functions is 25
SELECT results_eq(
    $$ SELECT count(*)::integer FROM pg_proc JOIN pg_namespace n ON pg_proc.pronamespace = n.oid WHERE n.nspname = 'app_internal' $$,
    $$ VALUES (25) $$,
    'app_internal contains exactly 25 functions'
);

-- 2. anon has ZERO execution privileges on ANY app_internal function
SELECT results_eq(
    $$ SELECT count(*)::integer FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid 
       WHERE n.nspname = 'app_internal' AND has_function_privilege('anon', p.oid, 'EXECUTE') $$,
    $$ VALUES (0) $$,
    'anon has 0 execution privileges on all 25 app_internal functions'
);

-- 3. service_role has ZERO execution privileges on ANY app_internal function
SELECT results_eq(
    $$ SELECT count(*)::integer FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid 
       WHERE n.nspname = 'app_internal' AND has_function_privilege('service_role', p.oid, 'EXECUTE') $$,
    $$ VALUES (0) $$,
    'service_role has 0 execution privileges on all 25 app_internal functions'
);

-- 4. authenticated has execution privileges on EXACTLY 3 functions
SELECT results_eq(
    $$ SELECT count(*)::integer FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid 
       WHERE n.nspname = 'app_internal' AND has_function_privilege('authenticated', p.oid, 'EXECUTE') $$,
    $$ VALUES (3) $$,
    'authenticated has EXECUTE on exactly 3 approved app_internal functions'
);

-- 5. The exactly 3 approved functions for authenticated are is_admin, is_caller_active, and is_unblocked_with
SELECT results_eq(
    $$ SELECT proname FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid 
       WHERE n.nspname = 'app_internal' AND has_function_privilege('authenticated', p.oid, 'EXECUTE')
       ORDER BY proname $$,
    $$ VALUES ('is_admin'::name), ('is_caller_active'::name), ('is_unblocked_with'::name) $$,
    'The only app_internal functions executable by authenticated are is_admin, is_caller_active, and is_unblocked_with'
);

-- 6. All remaining 22 trigger / internal functions are NOT executable by authenticated
SELECT results_eq(
    $$ SELECT count(*)::integer FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid 
       WHERE n.nspname = 'app_internal' 
         AND proname NOT IN ('is_admin', 'is_caller_active', 'is_unblocked_with')
         AND has_function_privilege('authenticated', p.oid, 'EXECUTE') $$,
    $$ VALUES (0) $$,
    'authenticated has 0 privileges on the 22 internal trigger and helper functions'
);

-- 7. postgres has execution on all 25 functions
SELECT results_eq(
    $$ SELECT count(*)::integer FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid 
       WHERE n.nspname = 'app_internal' AND has_function_privilege('postgres', p.oid, 'EXECUTE') $$,
    $$ VALUES (25) $$,
    'postgres has EXECUTE on all 25 app_internal functions'
);

-- 8. Verify app_internal schema usage is revoked from anon and service_role
SELECT results_eq(
    $$ SELECT has_schema_privilege('anon', 'app_internal', 'USAGE') OR has_schema_privilege('service_role', 'app_internal', 'USAGE') $$,
    $$ VALUES (false) $$,
    'app_internal schema USAGE is revoked from anon and service_role'
);

SELECT * FROM finish();
ROLLBACK;
