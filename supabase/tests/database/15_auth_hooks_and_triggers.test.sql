BEGIN;
SELECT plan(8);

-- TEST 1: Auth hook functions exist
SELECT has_function('public', 'handle_new_user', ARRAY[]::text[], 'Function public.handle_new_user() exists');
SELECT has_function('public', 'handle_auth_user_confirmed', ARRAY[]::text[], 'Function public.handle_auth_user_confirmed() exists');
SELECT has_function('app_internal', 'process_user_email_confirmation', ARRAY['uuid'], 'Function app_internal.process_user_email_confirmation(uuid) exists');
SELECT has_function('public', 'guard_user_protected_columns', ARRAY[]::text[], 'Function public.guard_user_protected_columns() exists');

-- TEST 2: Functions are SECURITY DEFINER with empty search_path
SELECT results_eq(
    $$ SELECT prosecdef AND proconfig = ARRAY['search_path=""'] FROM pg_proc JOIN pg_namespace n ON pg_proc.pronamespace = n.oid WHERE proname = 'handle_new_user' AND n.nspname = 'public' $$,
    $$ VALUES (true) $$,
    'handle_new_user is SECURITY DEFINER with empty search_path'
);

SELECT results_eq(
    $$ SELECT prosecdef AND proconfig = ARRAY['search_path=""'] FROM pg_proc JOIN pg_namespace n ON pg_proc.pronamespace = n.oid WHERE proname = 'process_user_email_confirmation' AND n.nspname = 'app_internal' $$,
    $$ VALUES (true) $$,
    'process_user_email_confirmation is SECURITY DEFINER with empty search_path'
);

-- TEST 3: Triggers are installed on auth.users and public.users
SELECT results_eq(
    $$ SELECT count(*)::integer FROM pg_trigger WHERE tgname IN ('on_auth_user_created', 'trg_on_auth_user_confirmed') $$,
    $$ VALUES (2) $$,
    'Auth triggers on_auth_user_created and trg_on_auth_user_confirmed are installed on auth.users'
);

SELECT results_eq(
    $$ SELECT count(*)::integer FROM pg_trigger WHERE tgname = 'trg_guard_user_columns' $$,
    $$ VALUES (1) $$,
    'trg_guard_user_columns is installed on public.users'
);

SELECT * FROM finish();
ROLLBACK;
