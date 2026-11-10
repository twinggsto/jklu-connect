BEGIN;
SELECT plan(1);

SELECT pass('Sanity test passed');

SELECT * FROM finish();
ROLLBACK;
