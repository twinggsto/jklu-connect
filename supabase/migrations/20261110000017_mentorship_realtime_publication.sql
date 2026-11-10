-- ============================================================================
-- Migration 17: Mentorship Realtime Publication & Replica Identity
-- ============================================================================

ALTER TABLE public.mentorship_sessions REPLICA IDENTITY FULL;
ALTER TABLE public.mentorship_requests REPLICA IDENTITY FULL;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
    ) THEN
        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables 
            WHERE pubname = 'supabase_realtime' 
              AND schemaname = 'public' 
              AND tablename = 'mentorship_sessions'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.mentorship_sessions;
        END IF;

        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables 
            WHERE pubname = 'supabase_realtime' 
              AND schemaname = 'public' 
              AND tablename = 'mentorship_requests'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.mentorship_requests;
        END IF;
    END IF;
END;
$$;
