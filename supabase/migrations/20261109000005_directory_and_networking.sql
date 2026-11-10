-- ============================================================================
-- JKLU CONNECT — Migration 05: Directory, Skills & Social Boundaries (Tables 13–19)
-- File: supabase/migrations/20261109000005_directory_and_networking.sql
-- Tables Created:
--   13. public.domains
--   14. public.skills
--   15. public.profile_skills
--   16. public.connection_requests
--   17. public.connections
--   18. public.user_blocks
--   19. public.contact_sharing_consents
-- Invariants:
--   - connection_request_status enum
--   - Single pending connection request per sender-recipient pair (uq_pending_connection_request)
--   - Canonical connection ordering user_one_id < user_two_id (uq_canonical_connection)
--   - Unilateral blocking isolation (uq_user_block, chk_diff_block_users)
--   - Granular contact sharing opt-in consent (uq_contact_consent_pair)
--   - Guard trigger on connection_requests preventing identity mutation and unauthorized transitions
--   - RLS enabled & forced on all tables; immediate access revocation via app_internal.is_caller_active()
-- ============================================================================

-- 1. Create Enums
CREATE TYPE connection_request_status AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED');

-- 2. Table 13: domains
CREATE TABLE public.domains (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Table 14: skills
CREATE TABLE public.skills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    domain_id UUID NOT NULL REFERENCES public.domains(id) ON DELETE RESTRICT,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_skill_domain UNIQUE (domain_id, name)
);

CREATE INDEX idx_skills_domain ON public.skills(domain_id);

-- 4. Table 15: profile_skills
CREATE TABLE public.profile_skills (
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, skill_id)
);

CREATE INDEX idx_profile_skills_skill ON public.profile_skills(skill_id);

-- 5. Table 16: connection_requests
CREATE TABLE public.connection_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    recipient_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    personal_note VARCHAR(300),
    status connection_request_status NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    responded_at TIMESTAMPTZ,
    CONSTRAINT chk_diff_users CHECK (sender_id <> recipient_id)
);

CREATE UNIQUE INDEX uq_pending_connection_request ON public.connection_requests(sender_id, recipient_id) 
    WHERE status = 'PENDING';

CREATE INDEX idx_conn_req_sender ON public.connection_requests(sender_id);
CREATE INDEX idx_conn_req_recipient ON public.connection_requests(recipient_id);

-- Guard Trigger: Enforce connection request state machine & identity immutability
CREATE OR REPLACE FUNCTION app_internal.guard_connection_request_transitions()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    -- Identities must never be modified
    IF OLD.sender_id <> NEW.sender_id OR OLD.recipient_id <> NEW.recipient_id THEN
        RAISE EXCEPTION 'CANNOT_MUTATE_IDENTITIES: sender_id and recipient_id are immutable'
            USING ERRCODE = '42501';
    END IF;

    -- Created timestamp is immutable
    IF OLD.created_at <> NEW.created_at THEN
        RAISE EXCEPTION 'CANNOT_MUTATE_TIMESTAMP: created_at is immutable'
            USING ERRCODE = '42501';
    END IF;

    -- Only allow transitions from PENDING
    IF OLD.status <> 'PENDING' AND OLD.status <> NEW.status THEN
        RAISE EXCEPTION 'REQUEST_ALREADY_RESOLVED: Cannot transition request from %', OLD.status
            USING ERRCODE = 'P0003';
    END IF;

    -- Sender can ONLY cancel pending request
    IF auth.uid() = OLD.sender_id AND NOT app_internal.is_admin(auth.uid()) THEN
        IF NEW.status NOT IN ('PENDING', 'CANCELLED') THEN
            RAISE EXCEPTION 'UNAUTHORIZED: Sender can only transition pending request to CANCELLED'
                USING ERRCODE = '42501';
        END IF;
    END IF;

    -- Recipient can only accept or decline
    IF auth.uid() = OLD.recipient_id AND NOT app_internal.is_admin(auth.uid()) THEN
        IF NEW.status NOT IN ('ACCEPTED', 'DECLINED') THEN
            RAISE EXCEPTION 'UNAUTHORIZED: Recipient can only transition pending request to ACCEPTED or DECLINED'
                USING ERRCODE = '42501';
        END IF;
        NEW.responded_at := NOW();
    END IF;

    -- If transitioning to ACCEPTED, atomically establish bidirectional connection
    IF OLD.status = 'PENDING' AND NEW.status = 'ACCEPTED' THEN
        INSERT INTO public.connections (user_one_id, user_two_id)
        VALUES (LEAST(NEW.sender_id, NEW.recipient_id), GREATEST(NEW.sender_id, NEW.recipient_id))
        ON CONFLICT (user_one_id, user_two_id) DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_connection_requests
    BEFORE UPDATE ON public.connection_requests
    FOR EACH ROW EXECUTE FUNCTION app_internal.guard_connection_request_transitions();

-- 6. Table 17: connections
CREATE TABLE public.connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_one_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    user_two_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_canonical_connection_order CHECK (user_one_id < user_two_id),
    CONSTRAINT uq_canonical_connection UNIQUE (user_one_id, user_two_id)
);

CREATE INDEX idx_connections_user_one ON public.connections(user_one_id);
CREATE INDEX idx_connections_user_two ON public.connections(user_two_id);

-- 7. Table 18: user_blocks
CREATE TABLE public.user_blocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    blocker_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    blocked_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_diff_block_users CHECK (blocker_id <> blocked_id),
    CONSTRAINT uq_user_block UNIQUE (blocker_id, blocked_id)
);

CREATE INDEX idx_blocks_blocker ON public.user_blocks(blocker_id);
CREATE INDEX idx_blocks_blocked ON public.user_blocks(blocked_id);

-- 8. Table 19: contact_sharing_consents
CREATE TABLE public.contact_sharing_consents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grantor_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    grantee_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    share_email BOOLEAN NOT NULL DEFAULT FALSE,
    share_phone BOOLEAN NOT NULL DEFAULT FALSE,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_diff_consent_users CHECK (grantor_user_id <> grantee_user_id),
    CONSTRAINT uq_contact_consent_pair UNIQUE (grantor_user_id, grantee_user_id)
);

CREATE INDEX idx_contact_consent_grantor ON public.contact_sharing_consents(grantor_user_id);
CREATE INDEX idx_contact_consent_grantee ON public.contact_sharing_consents(grantee_user_id);

-- ============================================================================
-- Row Level Security (RLS) Configuration
-- ============================================================================

ALTER TABLE public.domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.domains FORCE ROW LEVEL SECURITY;

ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills FORCE ROW LEVEL SECURITY;

ALTER TABLE public.profile_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_skills FORCE ROW LEVEL SECURITY;

ALTER TABLE public.connection_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connection_requests FORCE ROW LEVEL SECURITY;

ALTER TABLE public.connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connections FORCE ROW LEVEL SECURITY;

ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_blocks FORCE ROW LEVEL SECURITY;

ALTER TABLE public.contact_sharing_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_sharing_consents FORCE ROW LEVEL SECURITY;

-- domains Policies
CREATE POLICY "Allow active authenticated users read domains"
    ON public.domains FOR SELECT
    TO authenticated
    USING (app_internal.is_caller_active());

CREATE POLICY "Allow admin manage domains"
    ON public.domains FOR ALL
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    WITH CHECK (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));

-- skills Policies
CREATE POLICY "Allow active authenticated users read skills"
    ON public.skills FOR SELECT
    TO authenticated
    USING (app_internal.is_caller_active());

CREATE POLICY "Allow admin manage skills"
    ON public.skills FOR ALL
    TO authenticated
    USING (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    WITH CHECK (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'));

-- profile_skills Policies
CREATE POLICY "Allow active authenticated read profile_skills"
    ON public.profile_skills FOR SELECT
    TO authenticated
    USING (app_internal.is_caller_active());

CREATE POLICY "Allow users insert own profile_skills"
    ON public.profile_skills FOR INSERT
    TO authenticated
    WITH CHECK (
        user_id = auth.uid() 
        AND app_internal.is_caller_active()
    );

CREATE POLICY "Allow users delete own profile_skills"
    ON public.profile_skills FOR DELETE
    TO authenticated
    USING (
        user_id = auth.uid() 
        AND app_internal.is_caller_active()
    );

-- connection_requests Policies
CREATE POLICY "Allow active participants read connection_requests"
    ON public.connection_requests FOR SELECT
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            auth.uid() IN (sender_id, recipient_id)
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

CREATE POLICY "Allow active unblocked send connection_requests"
    ON public.connection_requests FOR INSERT
    TO authenticated
    WITH CHECK (
        sender_id = auth.uid() 
        AND app_internal.is_caller_active()
        AND app_internal.is_unblocked_with(auth.uid(), recipient_id)
    );

CREATE POLICY "Allow active participants update pending connection_request"
    ON public.connection_requests FOR UPDATE
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND status = 'PENDING'
        AND auth.uid() IN (sender_id, recipient_id)
    )
    WITH CHECK (
        app_internal.is_caller_active()
        AND auth.uid() IN (sender_id, recipient_id)
    );

CREATE POLICY "Allow active sender cancel pending connection_request"
    ON public.connection_requests FOR DELETE
    TO authenticated
    USING (
        sender_id = auth.uid() 
        AND status = 'PENDING' 
        AND app_internal.is_caller_active()
    );

-- connections Policies
CREATE POLICY "Allow active connected participants read connections"
    ON public.connections FOR SELECT
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            auth.uid() IN (user_one_id, user_two_id)
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

CREATE POLICY "Allow active participants delete connection"
    ON public.connections FOR DELETE
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND auth.uid() IN (user_one_id, user_two_id)
    );

-- user_blocks Policies
CREATE POLICY "Allow active blocker read user_blocks"
    ON public.user_blocks FOR SELECT
    TO authenticated
    USING (
        (blocker_id = auth.uid() AND app_internal.is_caller_active())
        OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
    );

CREATE POLICY "Allow active user insert block"
    ON public.user_blocks FOR INSERT
    TO authenticated
    WITH CHECK (
        blocker_id = auth.uid() 
        AND app_internal.is_caller_active()
    );

CREATE POLICY "Allow active blocker remove block"
    ON public.user_blocks FOR DELETE
    TO authenticated
    USING (
        blocker_id = auth.uid() 
        AND app_internal.is_caller_active()
    );

-- contact_sharing_consents Policies
CREATE POLICY "Allow active participants read contact_sharing_consents"
    ON public.contact_sharing_consents FOR SELECT
    TO authenticated
    USING (
        app_internal.is_caller_active()
        AND (
            auth.uid() IN (grantor_user_id, grantee_user_id)
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

CREATE POLICY "Allow active grantor manage contact_sharing_consents"
    ON public.contact_sharing_consents FOR ALL
    TO authenticated
    USING (
        grantor_user_id = auth.uid() 
        AND app_internal.is_caller_active()
    )
    WITH CHECK (
        grantor_user_id = auth.uid() 
        AND app_internal.is_caller_active()
    );
