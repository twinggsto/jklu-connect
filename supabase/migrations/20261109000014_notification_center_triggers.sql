-- ============================================================================
-- Migration 14: Notification Center Triggers, Realtime & RPCs
-- ============================================================================

-- 1. Enable REPLICA IDENTITY FULL and Realtime publication on public.notifications
ALTER TABLE public.notifications REPLICA IDENTITY FULL;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
    ) AND NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
          AND schemaname = 'public' 
          AND tablename = 'notifications'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    END IF;
END;
$$;

-- 2. Core Notification Dispatcher (Security Definer in public schema)
CREATE OR REPLACE FUNCTION public.internal_create_notification(
    p_user_id UUID,
    p_title VARCHAR(150),
    p_body TEXT,
    p_action_url VARCHAR(255)
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_id UUID;
BEGIN
    IF p_user_id IS NULL THEN
        RETURN NULL;
    END IF;

    INSERT INTO public.notifications (
        id,
        user_id,
        title,
        body,
        action_url,
        is_read,
        created_at
    )
    VALUES (
        gen_random_uuid(),
        p_user_id,
        substr(p_title, 1, 150),
        p_body,
        substr(p_action_url, 1, 255),
        FALSE,
        NOW()
    )
    RETURNING id INTO v_id;

    RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.internal_create_notification(UUID, VARCHAR, TEXT, VARCHAR) FROM PUBLIC, anon, authenticated;

-- 3. Networking Triggers (Connection Requests)
CREATE OR REPLACE FUNCTION public.handle_connection_request_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.status = 'PENDING' THEN
            PERFORM public.internal_create_notification(
                NEW.recipient_id,
                'New Connection Request',
                'You received a new connection request.',
                '/network'
            );
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'ACCEPTED' THEN
            PERFORM public.internal_create_notification(
                NEW.sender_id,
                'Connection Request Accepted',
                'Your connection request was accepted.',
                '/network'
            );
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_connection_request_notifications() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE TRIGGER trg_notify_connection_requests
    AFTER INSERT OR UPDATE ON public.connection_requests
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_connection_request_notifications();

-- 4. Mentorship Request Triggers
CREATE OR REPLACE FUNCTION public.handle_mentorship_request_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_mentor_user_id UUID;
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.status = 'PENDING' THEN
            SELECT user_id INTO v_mentor_user_id 
            FROM public.mentor_profiles 
            WHERE id = NEW.mentor_id;

            IF v_mentor_user_id IS NOT NULL THEN
                PERFORM public.internal_create_notification(
                    v_mentor_user_id,
                    'New Mentorship Request',
                    'You have received a new mentorship request for topic: ' || NEW.topic,
                    '/mentorship'
                );
            END IF;
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.status IS DISTINCT FROM NEW.status THEN
            IF NEW.status = 'ACCEPTED' THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Mentorship Request Accepted',
                    'Your mentorship request for topic "' || NEW.topic || '" was accepted.',
                    '/mentorship'
                );
            ELSIF NEW.status = 'DECLINED' THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Mentorship Request Declined',
                    'Your mentorship request for topic "' || NEW.topic || '" was declined.',
                    '/mentorship'
                );
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_mentorship_request_notifications() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE TRIGGER trg_notify_mentorship_requests
    AFTER INSERT OR UPDATE ON public.mentorship_requests
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_mentorship_request_notifications();

-- 5. Mentorship Session Triggers
CREATE OR REPLACE FUNCTION public.handle_mentorship_session_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_mentor_user_id UUID;
BEGIN
    SELECT user_id INTO v_mentor_user_id 
    FROM public.mentor_profiles 
    WHERE id = NEW.mentor_id;

    IF TG_OP = 'INSERT' THEN
        IF NEW.status IN ('SCHEDULED', 'CONFIRMED') THEN
            IF NEW.student_id IS NOT NULL THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Mentorship Session Scheduled',
                    'Your mentorship session is scheduled for ' || to_char(NEW.scheduled_start_at, 'Mon DD, YYYY at HH24:MI') || '.',
                    '/mentorship/sessions'
                );
            END IF;
            IF v_mentor_user_id IS NOT NULL THEN
                PERFORM public.internal_create_notification(
                    v_mentor_user_id,
                    'Mentorship Session Scheduled',
                    'You have a mentorship session scheduled for ' || to_char(NEW.scheduled_start_at, 'Mon DD, YYYY at HH24:MI') || '.',
                    '/mentorship/sessions'
                );
            END IF;
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.status IS DISTINCT FROM NEW.status THEN
            IF NEW.status IN ('CANCELLED_BY_STUDENT', 'CANCELLED_BY_MENTOR') THEN
                IF NEW.student_id IS NOT NULL THEN
                    PERFORM public.internal_create_notification(
                        NEW.student_id,
                        'Mentorship Session Cancelled',
                        'Your mentorship session scheduled for ' || to_char(NEW.scheduled_start_at, 'Mon DD, YYYY at HH24:MI') || ' was cancelled.',
                        '/mentorship/sessions'
                    );
                END IF;
                IF v_mentor_user_id IS NOT NULL THEN
                    PERFORM public.internal_create_notification(
                        v_mentor_user_id,
                        'Mentorship Session Cancelled',
                        'Your mentorship session scheduled for ' || to_char(NEW.scheduled_start_at, 'Mon DD, YYYY at HH24:MI') || ' was cancelled.',
                        '/mentorship/sessions'
                    );
                END IF;
            ELSIF NEW.status = 'COMPLETED' THEN
                IF NEW.student_id IS NOT NULL THEN
                    PERFORM public.internal_create_notification(
                        NEW.student_id,
                        'Mentorship Session Completed',
                        'Your session has completed. Please share your rating and feedback.',
                        '/mentorship/sessions'
                    );
                END IF;
                IF v_mentor_user_id IS NOT NULL THEN
                    PERFORM public.internal_create_notification(
                        v_mentor_user_id,
                        'Mentorship Session Completed',
                        'Your mentorship session has completed.',
                        '/mentorship/sessions'
                    );
                END IF;
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_mentorship_session_notifications() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE TRIGGER trg_notify_mentorship_sessions
    AFTER INSERT OR UPDATE ON public.mentorship_sessions
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_mentorship_session_notifications();

-- 6. Opportunity Moderation Triggers
CREATE OR REPLACE FUNCTION public.handle_opportunity_moderation_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
        IF NEW.status = 'APPROVED_PUBLISHED' THEN
            PERFORM public.internal_create_notification(
                NEW.creator_id,
                'Opportunity Approved',
                'Your opportunity posting "' || NEW.title || '" has been approved and published.',
                '/careers'
            );
        ELSIF NEW.status = 'CHANGES_REQUESTED' THEN
            PERFORM public.internal_create_notification(
                NEW.creator_id,
                'Changes Requested for Opportunity',
                'Admin requested revisions for "' || NEW.title || '". Please review and update.',
                '/careers'
            );
        ELSIF NEW.status = 'REJECTED' THEN
            PERFORM public.internal_create_notification(
                NEW.creator_id,
                'Opportunity Rejected',
                'Your opportunity posting "' || NEW.title || '" was not approved.',
                '/careers'
            );
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_opportunity_moderation_notifications() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE TRIGGER trg_notify_opportunity_moderation
    AFTER UPDATE ON public.opportunities
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_opportunity_moderation_notifications();

-- 7. Job Application Triggers
CREATE OR REPLACE FUNCTION public.handle_job_application_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_creator_id UUID;
    v_opp_title VARCHAR(150);
BEGIN
    SELECT creator_id, title INTO v_creator_id, v_opp_title
    FROM public.opportunities
    WHERE id = NEW.opportunity_id;

    IF TG_OP = 'INSERT' THEN
        IF NEW.status = 'SUBMITTED' AND v_creator_id IS NOT NULL THEN
            PERFORM public.internal_create_notification(
                v_creator_id,
                'New Job Application',
                'A new application was submitted for "' || COALESCE(v_opp_title, 'your opportunity') || '".',
                '/careers'
            );
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.status IS DISTINCT FROM NEW.status THEN
            IF NEW.status = 'SHORTLISTED' THEN
                PERFORM public.internal_create_notification(
                    NEW.applicant_id,
                    'Application Shortlisted',
                    'Your application for "' || COALESCE(v_opp_title, 'the opportunity') || '" has been shortlisted!',
                    '/careers'
                );
            ELSIF NEW.status = 'DECLINED' THEN
                PERFORM public.internal_create_notification(
                    NEW.applicant_id,
                    'Application Status Update',
                    'Your application for "' || COALESCE(v_opp_title, 'the opportunity') || '" was declined.',
                    '/careers'
                );
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_job_application_notifications() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE TRIGGER trg_notify_job_applications
    AFTER INSERT OR UPDATE ON public.job_applications
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_job_application_notifications();

-- 8. Referral Request Triggers
CREATE OR REPLACE FUNCTION public.handle_referral_request_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_opp_title VARCHAR(150);
BEGIN
    SELECT title INTO v_opp_title
    FROM public.opportunities
    WHERE id = NEW.opportunity_id;

    IF TG_OP = 'INSERT' THEN
        IF NEW.status = 'REQUESTED' THEN
            PERFORM public.internal_create_notification(
                NEW.alumni_id,
                'New Referral Request',
                'A student requested an employee referral for "' || COALESCE(v_opp_title, 'an opportunity') || '".',
                '/careers/referrals'
            );
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.status IS DISTINCT FROM NEW.status THEN
            IF NEW.status = 'REVIEWING' THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Referral In Review',
                    'Your referral request for "' || COALESCE(v_opp_title, 'the opportunity') || '" is being reviewed.',
                    '/careers/referrals'
                );
            ELSIF NEW.status = 'ACCEPTED' THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Referral Request Accepted',
                    'Your referral request for "' || COALESCE(v_opp_title, 'the opportunity') || '" was accepted by the alumni reviewer!',
                    '/careers/referrals'
                );
            ELSIF NEW.status = 'SUBMITTED_TO_EMPLOYER' THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Referral Submitted to Employer',
                    'Your referral for "' || COALESCE(v_opp_title, 'the opportunity') || '" has been forwarded to the employer!',
                    '/careers/referrals'
                );
            ELSIF NEW.status = 'EMPLOYER_ACCEPTED' THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Employer Accepted Referral',
                    'The employer has accepted your referral for "' || COALESCE(v_opp_title, 'the opportunity') || '"!',
                    '/careers/referrals'
                );
            ELSIF NEW.status = 'HIRED' THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Congratulations on Your New Role!',
                    'You were marked as hired for "' || COALESCE(v_opp_title, 'the opportunity') || '"! Best of luck!',
                    '/careers/referrals'
                );
            ELSIF NEW.status = 'DECLINED' THEN
                PERFORM public.internal_create_notification(
                    NEW.student_id,
                    'Referral Request Declined',
                    'Your referral request for "' || COALESCE(v_opp_title, 'the opportunity') || '" was declined.',
                    '/careers/referrals'
                );
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_referral_request_notifications() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE TRIGGER trg_notify_referral_requests
    AFTER INSERT OR UPDATE ON public.referral_requests
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_referral_request_notifications();

-- 9. Alumni Verification Triggers
CREATE OR REPLACE FUNCTION public.handle_alumni_verification_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.verification_status IS DISTINCT FROM NEW.verification_status THEN
        IF NEW.verification_status = 'APPROVED' THEN
            PERFORM public.internal_create_notification(
                NEW.user_id,
                'Alumni Verification Approved',
                'Your alumni verification has been approved by administration. Welcome to JKLU Connect!',
                '/profile'
            );
        ELSIF NEW.verification_status = 'REJECTED' THEN
            PERFORM public.internal_create_notification(
                NEW.user_id,
                'Alumni Verification Rejected',
                'Your alumni verification was not approved. Reason: ' || COALESCE(NEW.rejection_reason, 'Requirements not met.'),
                '/profile'
            );
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_alumni_verification_notifications() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE TRIGGER trg_notify_alumni_verifications
    AFTER UPDATE ON public.alumni_verifications
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_alumni_verification_notifications();

-- 10. Account Lifecycle (Reinstatement) Trigger
CREATE OR REPLACE FUNCTION public.handle_user_reinstatement_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.account_status = 'SUSPENDED' AND NEW.account_status = 'ACTIVE' THEN
        PERFORM public.internal_create_notification(
            NEW.id,
            'Account Reinstated',
            'Your account has been reinstated by administration. You may now access all platform features.',
            '/profile'
        );
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_user_reinstatement_notification() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE TRIGGER trg_notify_user_reinstatement
    AFTER UPDATE ON public.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_user_reinstatement_notification();

-- 11. Helper Notification Management RPCs
CREATE OR REPLACE FUNCTION public.mark_all_notifications_read()
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_count INT;
BEGIN
    IF NOT app_internal.is_caller_active() THEN
        RAISE EXCEPTION 'ACCOUNT_INACTIVE: Caller account is not active' USING ERRCODE = '42501';
    END IF;

    UPDATE public.notifications
    SET is_read = TRUE
    WHERE user_id = auth.uid() AND is_read = FALSE;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    RETURN v_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_notification_read(p_notification_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_updated INT;
BEGIN
    IF NOT app_internal.is_caller_active() THEN
        RAISE EXCEPTION 'ACCOUNT_INACTIVE: Caller account is not active' USING ERRCODE = '42501';
    END IF;

    UPDATE public.notifications
    SET is_read = TRUE
    WHERE id = p_notification_id AND user_id = auth.uid();

    GET DIAGNOSTICS v_updated = ROW_COUNT;
    RETURN (v_updated > 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_unread_notification_count()
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_count INT;
BEGIN
    IF NOT app_internal.is_caller_active() THEN
        RAISE EXCEPTION 'ACCOUNT_INACTIVE: Caller account is not active' USING ERRCODE = '42501';
    END IF;

    SELECT COUNT(*)::INT INTO v_count
    FROM public.notifications
    WHERE user_id = auth.uid() AND is_read = FALSE;

    RETURN COALESCE(v_count, 0);
END;
$$;

GRANT EXECUTE ON FUNCTION public.mark_all_notifications_read() TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_notification_read(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_unread_notification_count() TO authenticated;
