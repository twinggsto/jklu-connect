BEGIN;
SELECT plan(6);

-- TEST 1: Table exists
SELECT has_table('public', 'administrative_audit_logs', 'administrative_audit_logs table exists');
SELECT col_is_pk('public', 'administrative_audit_logs', 'id', 'administrative_audit_logs pk on id');

-- TEST 2: Insert audit log entry
INSERT INTO public.administrative_audit_logs (
    id, actor_id, action_type, target_entity, target_id, metadata
) VALUES (
    'ffffffff-0000-0000-0000-000000000001',
    NULL,
    'USER_SUSPENDED',
    'USER',
    'ffffffff-1111-1111-1111-111111111111',
    '{"reason":"Policy violation"}'::jsonb
);

SELECT results_eq(
    $$ SELECT action_type FROM public.administrative_audit_logs WHERE id = 'ffffffff-0000-0000-0000-000000000001' $$,
    $$ VALUES ('USER_SUSPENDED'::varchar(100)) $$,
    'Audit record inserted successfully'
);

-- TEST 3: UPDATE on audit log is blocked by prevent_audit_log_mutation trigger
SELECT throws_ok(
    $$ UPDATE public.administrative_audit_logs 
       SET action_type = 'TAMPERED' 
       WHERE id = 'ffffffff-0000-0000-0000-000000000001' $$,
    '55000',
    NULL,
    'Audit log UPDATE is blocked by immutability trigger'
);

-- TEST 4: DELETE on audit log is blocked by prevent_audit_log_mutation trigger
SELECT throws_ok(
    $$ DELETE FROM public.administrative_audit_logs 
       WHERE id = 'ffffffff-0000-0000-0000-000000000001' $$,
    '55000',
    NULL,
    'Audit log DELETE is blocked by immutability trigger'
);

-- TEST 5: RLS is enabled and forced on administrative_audit_logs
SELECT results_eq(
    $$ SELECT relrowsecurity AND relforcerowsecurity FROM pg_class WHERE relname = 'administrative_audit_logs' $$,
    $$ VALUES (true) $$,
    'RLS is enabled and forced on administrative_audit_logs'
);

SELECT * FROM finish();
ROLLBACK;
