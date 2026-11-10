BEGIN;
SELECT plan(8);

-- 1. Table and Columns
SELECT has_table('public', 'users', 'Table users exists');
SELECT columns_are('public', 'users', ARRAY[
    'id', 'role', 'account_status', 'full_name', 'email', 'phone_number', 
    'avatar_storage_path', 'bio', 'headline', 'linkedin_url', 'github_url', 
    'portfolio_url', 'timezone', 'directory_visibility_consent', 
    'contact_sharing_default', 'is_active', 'created_at', 'updated_at'
], 'Users table has exact expected columns');

-- 2. Constraints
SELECT col_is_pk('public', 'users', 'id', 'users pk on id');
SELECT col_is_fk('public', 'users', 'id', 'users id references auth.users');
SELECT col_not_null('public', 'users', 'email', 'users email is not null');
SELECT col_not_null('public', 'users', 'role', 'users role is not null');
SELECT col_not_null('public', 'users', 'account_status', 'users account_status is not null');

-- 3. RLS Enabled and Forced on public.users
SELECT results_eq(
    $$ SELECT relrowsecurity AND relforcerowsecurity FROM pg_class WHERE relname = 'users' AND relnamespace = 'public'::regnamespace $$,
    $$ VALUES (true) $$,
    'RLS must be enabled and forced on public.users'
);

SELECT * FROM finish();
ROLLBACK;
