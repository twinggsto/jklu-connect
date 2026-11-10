BEGIN;
SELECT plan(12);

-- Tables
SELECT has_table('public', 'connections', 'Table connections exists');
SELECT has_table('public', 'connection_requests', 'Table connection_requests exists');
SELECT has_table('public', 'contact_sharing_consents', 'Table contact_sharing_consents exists');
SELECT has_table('public', 'user_blocks', 'Table user_blocks exists');
SELECT has_table('public', 'skills', 'Table skills exists');
SELECT has_table('public', 'profile_skills', 'Table profile_skills exists');

-- Primary keys
SELECT col_is_pk('public', 'connections', 'id', 'connections pk on id');
SELECT col_is_pk('public', 'connection_requests', 'id', 'connection_requests pk on id');
SELECT col_is_pk('public', 'contact_sharing_consents', 'id', 'contact_sharing_consents pk on id');
SELECT col_is_pk('public', 'user_blocks', 'id', 'user_blocks pk on id');
SELECT col_is_pk('public', 'skills', 'id', 'skills pk on id');
SELECT col_is_pk('public', 'profile_skills', ARRAY['user_id', 'skill_id'], 'profile_skills composite pk on (user_id, skill_id)');

SELECT * FROM finish();
ROLLBACK;
