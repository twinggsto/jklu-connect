BEGIN;
SELECT plan(10);

-- 1. authenticated has execution on the three approved RLS helpers
SELECT results_eq(
    $$ SELECT has_function_privilege('authenticated', 'app_internal.is_admin(uuid)', 'EXECUTE') $$,
    $$ VALUES (true) $$,
    'authenticated has EXECUTE on app_internal.is_admin(uuid)'
);

SELECT results_eq(
    $$ SELECT has_function_privilege('authenticated', 'app_internal.is_unblocked_with(uuid, uuid)', 'EXECUTE') $$,
    $$ VALUES (true) $$,
    'authenticated has EXECUTE on app_internal.is_unblocked_with(uuid, uuid)'
);

SELECT results_eq(
    $$ SELECT has_function_privilege('authenticated', 'app_internal.is_caller_active()', 'EXECUTE') $$,
    $$ VALUES (true) $$,
    'authenticated has EXECUTE on app_internal.is_caller_active()'
);

-- 2. anon has NO execute on app_internal functions
SELECT results_eq(
    $$ SELECT has_function_privilege('anon', 'app_internal.is_admin(uuid)', 'EXECUTE') $$,
    $$ VALUES (false) $$,
    'anon does NOT have EXECUTE on app_internal.is_admin(uuid)'
);

SELECT results_eq(
    $$ SELECT has_function_privilege('anon', 'app_internal.is_caller_active()', 'EXECUTE') $$,
    $$ VALUES (false) $$,
    'anon does NOT have EXECUTE on app_internal.is_caller_active()'
);

SELECT results_eq(
    $$ SELECT has_function_privilege('anon', 'app_internal.guard_connection_request_transitions()', 'EXECUTE') $$,
    $$ VALUES (false) $$,
    'anon does NOT have EXECUTE on trigger function guard_connection_request_transitions'
);

-- 3. authenticated has NO execute on internal trigger functions
SELECT results_eq(
    $$ SELECT has_function_privilege('authenticated', 'app_internal.guard_connection_request_transitions()', 'EXECUTE') $$,
    $$ VALUES (false) $$,
    'authenticated does NOT have EXECUTE on internal trigger guard_connection_request_transitions'
);

SELECT results_eq(
    $$ SELECT has_function_privilege('authenticated', 'app_internal.prevent_lifecycle_event_mutation()', 'EXECUTE') $$,
    $$ VALUES (false) $$,
    'authenticated does NOT have EXECUTE on internal trigger prevent_lifecycle_event_mutation'
);

-- 4. service_role has NO execute on internal trigger functions
SELECT results_eq(
    $$ SELECT has_function_privilege('service_role', 'app_internal.guard_connection_request_transitions()', 'EXECUTE') $$,
    $$ VALUES (false) $$,
    'service_role does NOT have EXECUTE on internal trigger guard_connection_request_transitions'
);

SELECT results_eq(
    $$ SELECT has_function_privilege('service_role', 'app_internal.prevent_lifecycle_event_mutation()', 'EXECUTE') $$,
    $$ VALUES (false) $$,
    'service_role does NOT have EXECUTE on internal trigger prevent_lifecycle_event_mutation'
);

SELECT * FROM finish();
ROLLBACK;
