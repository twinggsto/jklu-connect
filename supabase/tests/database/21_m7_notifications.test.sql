BEGIN;
SELECT plan(12);

-- 1. Verify RPCs exist
SELECT has_function('public', 'mark_all_notifications_read', ARRAY[]::text[], 'mark_all_notifications_read() RPC exists');
SELECT has_function('public', 'mark_notification_read', ARRAY['uuid'], 'mark_notification_read(uuid) RPC exists');
SELECT has_function('public', 'get_unread_notification_count', ARRAY[]::text[], 'get_unread_notification_count() RPC exists');

-- 2. Verify publication contains notifications table
SELECT results_eq(
    $$ SELECT count(*)::integer FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'notifications' $$,
    $$ VALUES (1) $$,
    'public.notifications is registered in supabase_realtime publication'
);

-- 3. Set up test users
DO $$
DECLARE
    v_user_a UUID := 'a1111111-1111-1111-1111-111111111111';
    v_user_b UUID := 'b2222222-2222-2222-2222-222222222222';
    v_prog_id UUID;
BEGIN
    SELECT id INTO v_prog_id FROM public.academic_programmes LIMIT 1;

    -- Ensure test auth users exist
    INSERT INTO auth.users (id, email, raw_user_meta_data, email_confirmed_at, role)
    VALUES 
        (v_user_a, 'notif_user_a@jklu.edu.in', '{"role":"STUDENT"}'::jsonb, NOW(), 'authenticated'),
        (v_user_b, 'notif_user_b@jklu.edu.in', '{"role":"STUDENT"}'::jsonb, NOW(), 'authenticated')
    ON CONFLICT (id) DO UPDATE SET email_confirmed_at = NOW();

    INSERT INTO public.users (id, email, role, account_status, is_active, full_name)
    VALUES 
        (v_user_a, 'notif_user_a@jklu.edu.in', 'STUDENT', 'ACTIVE', TRUE, 'Notif User A'),
        (v_user_b, 'notif_user_b@jklu.edu.in', 'STUDENT', 'ACTIVE', TRUE, 'Notif User B')
    ON CONFLICT (id) DO UPDATE SET account_status = 'ACTIVE', is_active = TRUE;

    -- Clean existing notifications for test users
    DELETE FROM public.notifications WHERE user_id IN (v_user_a, v_user_b);
END;
$$;

-- 4. Test Trigger on connection_requests creates notification
DO $$
DECLARE
    v_user_a UUID := 'a1111111-1111-1111-1111-111111111111';
    v_user_b UUID := 'b2222222-2222-2222-2222-222222222222';
BEGIN
    DELETE FROM public.connection_requests WHERE (sender_id = v_user_a AND recipient_id = v_user_b) OR (sender_id = v_user_b AND recipient_id = v_user_a);
    
    INSERT INTO public.connection_requests (sender_id, recipient_id, personal_note, status)
    VALUES (v_user_a, v_user_b, 'Hello B', 'PENDING');
END;
$$;

SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.notifications WHERE user_id = 'b2222222-2222-2222-2222-222222222222' AND title = 'New Connection Request' $$,
    $$ VALUES (1) $$,
    'Trigger generated notification for connection request recipient'
);

-- 5. Test Trigger on connection accept creates notification for sender
DO $$
DECLARE
    v_user_a UUID := 'a1111111-1111-1111-1111-111111111111';
    v_user_b UUID := 'b2222222-2222-2222-2222-222222222222';
BEGIN
    UPDATE public.connection_requests 
    SET status = 'ACCEPTED'
    WHERE sender_id = v_user_a AND recipient_id = v_user_b;
END;
$$;

SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.notifications WHERE user_id = 'a1111111-1111-1111-1111-111111111111' AND title = 'Connection Request Accepted' $$,
    $$ VALUES (1) $$,
    'Trigger generated notification for connection request sender on accept'
);

-- Switch to authenticated role for User A
SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claims" = '{"sub":"a1111111-1111-1111-1111-111111111111", "role":"authenticated", "aal":"aal1"}';

-- 6. Test RLS isolation: User A cannot see User B notifications
SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.notifications WHERE user_id = 'b2222222-2222-2222-2222-222222222222' $$,
    $$ VALUES (0) $$,
    'User A cannot select User B notifications under RLS'
);

-- 7. User A can see their own notifications
SELECT results_eq(
    $$ SELECT count(*)::integer FROM public.notifications WHERE user_id = 'a1111111-1111-1111-1111-111111111111' $$,
    $$ VALUES (1) $$,
    'User A can select their own notifications under RLS'
);

-- 8. Test get_unread_notification_count RPC
SELECT results_eq(
    $$ SELECT public.get_unread_notification_count() $$,
    $$ VALUES (1) $$,
    'get_unread_notification_count() returns 1 for User A'
);

-- 9. Test mark_all_notifications_read RPC
SELECT results_eq(
    $$ SELECT public.mark_all_notifications_read() $$,
    $$ VALUES (1) $$,
    'mark_all_notifications_read() updates exactly 1 notification'
);

SELECT results_eq(
    $$ SELECT public.get_unread_notification_count() $$,
    $$ VALUES (0) $$,
    'get_unread_notification_count() returns 0 after marking all as read'
);

-- 10. Test Guard trigger: Attempting to mutate title throws CANNOT_MUTATE_NOTIFICATION_CONTENT
SELECT throws_matching(
    $$ UPDATE public.notifications SET title = 'Forged Title' WHERE user_id = 'a1111111-1111-1111-1111-111111111111' $$,
    'CANNOT_MUTATE_NOTIFICATION_CONTENT',
    'Guard trigger blocks mutating notification title'
);

-- 11. Cleanup test role and claims before rollback
RESET ROLE;
RESET "request.jwt.claims";

SELECT * FROM finish();
ROLLBACK;
