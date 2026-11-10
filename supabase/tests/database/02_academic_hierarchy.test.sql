BEGIN;
SELECT plan(10);

-- Check tables
SELECT has_table('public', 'academic_institutes', 'Table academic_institutes exists');
SELECT has_table('public', 'academic_programmes', 'Table academic_programmes exists');
SELECT has_table('public', 'programme_versions', 'Table programme_versions exists');
SELECT has_table('public', 'academic_cohorts', 'Table academic_cohorts exists');
SELECT has_table('public', 'student_enrolments', 'Table student_enrolments exists');

-- Check primary keys
SELECT col_is_pk('public', 'academic_institutes', 'id', 'academic_institutes pk on id');
SELECT col_is_pk('public', 'academic_programmes', 'id', 'academic_programmes pk on id');
SELECT col_is_pk('public', 'programme_versions', 'id', 'programme_versions pk on id');
SELECT col_is_pk('public', 'academic_cohorts', 'id', 'academic_cohorts pk on id');
SELECT col_is_pk('public', 'student_enrolments', 'id', 'student_enrolments pk on id');

SELECT * FROM finish();
ROLLBACK;
