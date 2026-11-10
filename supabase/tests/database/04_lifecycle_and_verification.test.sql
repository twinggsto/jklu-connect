BEGIN;
SELECT plan(10);

-- Tables
SELECT has_table('public', 'alumni_verifications', 'Table alumni_verifications exists');
SELECT has_table('public', 'completion_records', 'Table completion_records exists');
SELECT has_table('public', 'completion_import_batches', 'Table completion_import_batches exists');
SELECT has_table('public', 'completion_staged_records', 'Table completion_staged_records exists');
SELECT has_table('public', 'lifecycle_transition_events', 'Table lifecycle_transition_events exists');

-- Primary keys
SELECT col_is_pk('public', 'alumni_verifications', 'id', 'alumni_verifications pk on id');
SELECT col_is_pk('public', 'completion_records', 'id', 'completion_records pk on id');
SELECT col_is_pk('public', 'completion_import_batches', 'id', 'completion_import_batches pk on id');
SELECT col_is_pk('public', 'completion_staged_records', 'id', 'completion_staged_records pk on id');
SELECT col_is_pk('public', 'lifecycle_transition_events', 'id', 'lifecycle_transition_events pk on id');

SELECT * FROM finish();
ROLLBACK;
