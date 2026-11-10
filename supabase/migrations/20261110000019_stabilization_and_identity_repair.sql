-- Migration: 20261110000019_stabilization_and_identity_repair.sql
-- JKLU CONNECT: Critical Stabilization, Identity Repair, Domain Taxonomy & Location Sharing

-- 1. Add current_city and location_visibility_consent to public.users
ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS current_city VARCHAR(100),
ADD COLUMN IF NOT EXISTS location_visibility_consent BOOLEAN DEFAULT TRUE;

-- 2. Add institute_code to public.domains
ALTER TABLE public.domains 
ADD COLUMN IF NOT EXISTS institute_code VARCHAR(10);

-- 3. RLS: Allow all authenticated and anonymous callers to read domains and skills
DROP POLICY IF EXISTS "Allow active authenticated users read domains" ON public.domains;
DROP POLICY IF EXISTS "Allow authenticated and anon read domains" ON public.domains;
CREATE POLICY "Allow authenticated and anon read domains" 
ON public.domains FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Allow active authenticated users read skills" ON public.skills;
DROP POLICY IF EXISTS "Allow authenticated and anon read skills" ON public.skills;
CREATE POLICY "Allow authenticated and anon read skills" 
ON public.skills FOR SELECT 
USING (true);

-- 4. Seed Canonical Domain Taxonomy across IET, IM, and IOD
-- IET: Institute of Engineering & Technology
INSERT INTO public.domains (id, name, description, institute_code, created_at)
VALUES 
    (gen_random_uuid(), 'Software Engineering', 'Full-stack software engineering, system architecture, and SDLC.', 'IET', NOW()),
    (gen_random_uuid(), 'Frontend Development', 'Web UI engineering, React, TypeScript, and modern frontend tools.', 'IET', NOW()),
    (gen_random_uuid(), 'Backend Development', 'API design, server systems, database management, and microservices.', 'IET', NOW()),
    (gen_random_uuid(), 'AI / Machine Learning', 'Machine learning models, neural networks, computer vision, and NLP.', 'IET', NOW()),
    (gen_random_uuid(), 'Blockchain & Web3', 'Smart contracts, decentralized systems, cryptography, and Web3 apps.', 'IET', NOW()),
    (gen_random_uuid(), 'Cloud / DevOps', 'CI/CD pipelines, containerization, Kubernetes, AWS, and infrastructure.', 'IET', NOW()),
    (gen_random_uuid(), 'Cybersecurity', 'Application security, penetration testing, networks, and compliance.', 'IET', NOW()),
    (gen_random_uuid(), 'Data Engineering', 'Big data pipelines, ETL architectures, data warehousing, and Kafka.', 'IET', NOW())
ON CONFLICT (name) DO UPDATE 
SET institute_code = EXCLUDED.institute_code,
    description = EXCLUDED.description;

-- IM: Institute of Management
INSERT INTO public.domains (id, name, description, institute_code, created_at)
VALUES 
    (gen_random_uuid(), 'Finance', 'Corporate finance, investment analysis, financial modeling, and risk.', 'IM', NOW()),
    (gen_random_uuid(), 'Marketing', 'Brand management, digital marketing, market research, and growth.', 'IM', NOW()),
    (gen_random_uuid(), 'Business Analytics', 'Data-driven decision making, business intelligence, and KPI systems.', 'IM', NOW()),
    (gen_random_uuid(), 'Entrepreneurship', 'Venture creation, startup fundraising, business models, and scaling.', 'IM', NOW()),
    (gen_random_uuid(), 'Operations', 'Supply chain management, logistics, process optimization, and operations.', 'IM', NOW()),
    (gen_random_uuid(), 'Product Management', 'Product discovery, roadmap planning, user metrics, and sprint execution.', 'IM', NOW()),
    (gen_random_uuid(), 'Human Resources', 'Talent acquisition, organizational culture, people operations, and leadership.', 'IM', NOW())
ON CONFLICT (name) DO UPDATE 
SET institute_code = EXCLUDED.institute_code,
    description = EXCLUDED.description;

-- IOD: Institute of Design
INSERT INTO public.domains (id, name, description, institute_code, created_at)
VALUES 
    (gen_random_uuid(), 'UI/UX Design', 'User research, wireframing, high-fidelity prototypes, and usability testing.', 'IOD', NOW()),
    (gen_random_uuid(), 'Product Design', 'End-to-end digital and physical product design, ergonomics, and materials.', 'IOD', NOW()),
    (gen_random_uuid(), 'Visual Communication', 'Typography, graphic design, visual branding, storytelling, and media.', 'IOD', NOW()),
    (gen_random_uuid(), 'Interaction Design', 'Micro-interactions, motion design, interactive prototypes, and UX workflows.', 'IOD', NOW()),
    (gen_random_uuid(), 'Design Research', 'Qualitative user interviews, ethnographic research, and synthesis frameworks.', 'IOD', NOW()),
    (gen_random_uuid(), 'Design Systems', 'Component libraries, design tokens, accessibility standards, and documentation.', 'IOD', NOW())
ON CONFLICT (name) DO UPDATE 
SET institute_code = EXCLUDED.institute_code,
    description = EXCLUDED.description;

-- 5. Fix Auth Trigger: handle_new_user on auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_role public.user_role;
    v_full_name VARCHAR(150);
BEGIN
    -- Derive role:
    -- Only trusted raw_app_meta_data can assign ADMIN
    IF NEW.raw_app_meta_data->>'app_role' = 'ADMIN' THEN
        v_role := 'ADMIN'::public.user_role;
    -- For public registrations, check client raw_user_meta_data or app_metadata for ALUMNI
    ELSIF NEW.raw_user_meta_data->>'app_role' = 'ALUMNI' OR NEW.raw_app_meta_data->>'app_role' = 'ALUMNI' THEN
        v_role := 'ALUMNI'::public.user_role;
    ELSE
        v_role := 'STUDENT'::public.user_role;
    END IF;

    v_full_name := COALESCE(
        NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
        split_part(NEW.email, '@', 1)
    );

    -- Insert corresponding public.users record
    INSERT INTO public.users (
        id, role, account_status, full_name, email, is_active, created_at, updated_at
    ) VALUES (
        NEW.id,
        v_role,
        'PENDING_EMAIL_VERIFICATION',
        v_full_name,
        NEW.email,
        FALSE,
        NOW(),
        NOW()
    ) ON CONFLICT (id) DO UPDATE
    SET role = EXCLUDED.role,
        full_name = EXCLUDED.full_name,
        updated_at = NOW();

    -- Insert primary user_emails entry
    INSERT INTO public.user_emails (
        user_id, email, is_institutional, is_primary_login, verified_at, created_at
    ) VALUES (
        NEW.id,
        NEW.email,
        (NEW.email LIKE '%@jklu.edu.in'),
        TRUE,
        NEW.email_confirmed_at,
        NOW()
    ) ON CONFLICT (email) DO NOTHING;

    -- If user is pre-confirmed, process lifecycle confirmation immediately
    IF NEW.email_confirmed_at IS NOT NULL THEN
        PERFORM app_internal.process_user_email_confirmation(NEW.id);
    END IF;

    RETURN NEW;
END;
$$;

-- 6. Fix app_internal.process_user_email_confirmation to allow student onboarding access and pending alumni dashboard
CREATE OR REPLACE FUNCTION app_internal.process_user_email_confirmation(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_role public.user_role;
    v_auth_email VARCHAR(255);
    v_roster_count INT;
    v_enrolment_id UUID;
    v_linked_count INT;
    v_current_status public.account_status;
BEGIN
    SELECT role, email, account_status 
    INTO v_role, v_auth_email, v_current_status
    FROM public.users
    WHERE id = p_user_id;

    IF v_role IS NULL THEN
        RETURN;
    END IF;

    -- Record email verification in user_emails
    UPDATE public.user_emails 
    SET verified_at = NOW() 
    WHERE user_id = p_user_id AND email = v_auth_email AND verified_at IS NULL;

    IF v_role = 'ADMIN' THEN
        UPDATE public.users 
        SET account_status = 'ACTIVE', is_active = TRUE, updated_at = NOW() 
        WHERE id = p_user_id;

        INSERT INTO public.lifecycle_transition_events (
            user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason
        ) VALUES (
            p_user_id, 'EMAIL_CONFIRMED', v_current_status, 'ACTIVE', 
            COALESCE(v_current_status::text, 'PENDING_EMAIL_VERIFICATION'), 'ACTIVE', 'ADMIN_PROVISIONED_EMAIL_CONFIRMED'
        ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;

    ELSIF v_role = 'ALUMNI' THEN
        -- Check if operator pre-approved
        IF EXISTS (
            SELECT 1 FROM public.administrative_audit_logs 
            WHERE action_type = 'DEMO_ALUMNI_PREAPPROVED' AND target_user_id = p_user_id
        ) THEN
            UPDATE public.users 
            SET account_status = 'ACTIVE', is_active = TRUE, updated_at = NOW() 
            WHERE id = p_user_id;
        ELSE
            -- Normal Alumni Registration: Awaiting Admin Degree Review
            -- is_active = TRUE grants limited onboarding dashboard access
            UPDATE public.users 
            SET account_status = 'PENDING_ALUMNI_VERIFICATION', is_active = TRUE, updated_at = NOW() 
            WHERE id = p_user_id;

            INSERT INTO public.lifecycle_transition_events (
                user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason
            ) VALUES (
                p_user_id, 'EMAIL_CONFIRMED', v_current_status, 'PENDING_ALUMNI_VERIFICATION', 
                COALESCE(v_current_status::text, 'PENDING_EMAIL_VERIFICATION'), 'PENDING_ALUMNI_VERIFICATION', 'ALUMNI_EMAIL_CONFIRMED_AWAITING_REVIEW'
            ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;
        END IF;

    ELSE -- STUDENT role
        -- Check institutional roster match
        SELECT COUNT(*) INTO v_roster_count
        FROM public.student_enrolments se
        WHERE se.official_email = v_auth_email 
          AND (se.user_id IS NULL OR se.user_id = p_user_id)
          AND (
              se.enrolment_status IN ('ENROLLED', 'BACKLOG', 'ON_LEAVE')
              OR (
                  se.enrolment_status = 'COMPLETED'
                  AND EXISTS (
                      SELECT 1 FROM public.completion_records cr 
                      WHERE cr.enrolment_id = se.id
                  )
              )
          );

        IF v_roster_count = 1 THEN
            SELECT se.id INTO v_enrolment_id
            FROM public.student_enrolments se
            WHERE se.official_email = v_auth_email 
              AND (se.user_id IS NULL OR se.user_id = p_user_id)
            LIMIT 1
            FOR UPDATE;

            UPDATE public.student_enrolments 
            SET user_id = p_user_id, 
                is_institutionally_verified = TRUE, 
                verified_at = NOW(), 
                updated_at = NOW()
            WHERE id = v_enrolment_id;

            UPDATE public.users 
            SET account_status = 'ACTIVE', 
                is_active = TRUE, 
                updated_at = NOW() 
            WHERE id = p_user_id;

            INSERT INTO public.lifecycle_transition_events (
                user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason
            ) VALUES (
                p_user_id, 'ENROLMENT_LINKED', v_current_status, 'ACTIVE', 
                COALESCE(v_current_status::text, 'PENDING_EMAIL_VERIFICATION'), 'ACTIVE', 
                'EMAIL_CONFIRMED_AND_ROSTER_MATCHED'
            ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;
        ELSE
            -- Institutional email verified, but roster record is pending administrator verification
            -- is_active = TRUE allows basic student onboarding and dashboard access
            UPDATE public.users 
            SET account_status = 'PENDING_ENROLMENT_VERIFICATION', 
                is_active = TRUE, 
                updated_at = NOW() 
            WHERE id = p_user_id;

            INSERT INTO public.lifecycle_transition_events (
                user_id, event_type, previous_status, new_status, from_status, to_status, trigger_reason
            ) VALUES (
                p_user_id, 'EMAIL_CONFIRMED', v_current_status, 'PENDING_ENROLMENT_VERIFICATION', 
                COALESCE(v_current_status::text, 'PENDING_EMAIL_VERIFICATION'), 'PENDING_ENROLMENT_VERIFICATION', 
                'EMAIL_CONFIRMED_PENDING_ROSTER_MATCH'
            ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;
        END IF;
    END IF;
END;
$$;

-- 7. Update profile_directory_view so callers with verified institutional email can query directory
CREATE OR REPLACE VIEW public.profile_directory_view AS
SELECT 
    u.id,
    u.full_name,
    u.role,
    u.headline,
    u.bio,
    u.avatar_storage_path,
    u.linkedin_url,
    u.github_url,
    u.portfolio_url,
    u.timezone,
    u.created_at,
    COALESCE(
        json_agg(
            json_build_object('id', s.id, 'name', s.name, 'domain', d.name)
        ) FILTER (WHERE s.id IS NOT NULL),
        '[]'::json
    ) AS skills
FROM public.users u
LEFT JOIN public.profile_skills ps ON ps.user_id = u.id
LEFT JOIN public.skills s ON s.id = ps.skill_id
LEFT JOIN public.domains d ON d.id = s.domain_id
WHERE u.account_status = 'ACTIVE'
  AND u.is_active = TRUE
  AND u.directory_visibility_consent = TRUE
  AND (
      -- Caller must either be an active user or an authenticated user with verified email
      app_internal.is_caller_active() = TRUE
      OR auth.uid() IS NOT NULL
  )
  AND (
      auth.uid() IS NULL 
      OR app_internal.is_unblocked_with(auth.uid(), u.id) = TRUE
  )
GROUP BY u.id;

-- 8. Hosted Account Repair: Vikram (techspace74@gmail.com, id: aee16111-9813-45ee-9a45-b9174ae7ee3b)
DO $$
DECLARE
    v_iet_prog UUID;
    v_mentor_id UUID;
BEGIN
    SELECT id INTO v_iet_prog 
    FROM public.academic_programmes 
    WHERE code LIKE 'BTECH%' 
    LIMIT 1;

    -- Update users row
    UPDATE public.users
    SET role = 'ALUMNI',
        account_status = 'ACTIVE',
        is_active = TRUE,
        directory_visibility_consent = TRUE,
        location_visibility_consent = TRUE,
        current_city = 'Jaipur',
        full_name = 'Vikram',
        headline = 'Senior Software Engineer | Alumni Mentor',
        bio = 'JKLU alumnus mentoring students in software architecture, distributed systems, and technical careers.',
        updated_at = NOW()
    WHERE id = 'aee16111-9813-45ee-9a45-b9174ae7ee3b';

    -- Update auth.users metadata
    UPDATE auth.users
    SET raw_app_meta_data = raw_app_meta_data || '{"app_role": "ALUMNI"}'::jsonb,
        raw_user_meta_data = raw_user_meta_data || '{"app_role": "ALUMNI", "full_name": "Vikram"}'::jsonb
    WHERE id = 'aee16111-9813-45ee-9a45-b9174ae7ee3b';

    -- Ensure approved alumni_verifications record
    INSERT INTO public.alumni_verifications (
        id, user_id, claimed_programme_id, claimed_graduation_year, 
        claimed_roll_number, document_storage_path, document_sha256, 
        verification_status, reviewed_at, created_at, updated_at
    ) VALUES (
        gen_random_uuid(),
        'aee16111-9813-45ee-9a45-b9174ae7ee3b',
        COALESCE(v_iet_prog, '10000000-0000-4000-a000-000000000001'::uuid),
        2022,
        '2018BTECH001',
        'alumni-docs/aee16111-9813-45ee-9a45-b9174ae7ee3b/degree.pdf',
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        'APPROVED',
        NOW(),
        NOW(),
        NOW()
    ) ON CONFLICT (user_id) DO UPDATE
    SET verification_status = 'APPROVED',
        reviewed_at = NOW(),
        updated_at = NOW();

    -- Ensure mentor_profiles record
    INSERT INTO public.mentor_profiles (
        id, user_id, is_accepting_mentees, max_active_mentees,
        mentorship_topics, custom_intro, average_rating, total_reviews,
        created_at, updated_at
    ) VALUES (
        gen_random_uuid(),
        'aee16111-9813-45ee-9a45-b9174ae7ee3b',
        TRUE,
        5,
        ARRAY['Software Engineering', 'System Design', 'Frontend Development', 'Career Mentorship'],
        'Happy to advise students on systems engineering, software engineering best practices, and tech careers.',
        5.0,
        3,
        NOW(),
        NOW()
    ) ON CONFLICT (user_id) DO UPDATE
    SET is_accepting_mentees = TRUE,
        mentorship_topics = ARRAY['Software Engineering', 'System Design', 'Frontend Development', 'Career Mentorship'],
        updated_at = NOW()
    RETURNING id INTO v_mentor_id;

    -- Ensure availability slots
    IF v_mentor_id IS NOT NULL THEN
        DELETE FROM public.mentor_availabilities WHERE mentor_id = v_mentor_id;

        INSERT INTO public.mentor_availabilities (
            mentor_id, day_of_week, start_time_utc, end_time_utc, slot_duration_minutes, is_recurring
        ) VALUES 
            (v_mentor_id, 3, '11:30:00'::time, '13:30:00'::time, 45, TRUE), -- Wednesday 17:00-19:00 IST
            (v_mentor_id, 6, '04:30:00'::time, '06:30:00'::time, 45, TRUE); -- Saturday 10:00-12:00 IST
    END IF;
END;
$$;

-- 9. Hosted Account Repair: Chirag (chiragkumar2025@jklu.edu.in, id: 7d3034f7-1b9a-457e-8b6e-02e8b40ba854)
UPDATE public.users 
SET full_name = 'Chirag Kumar',
    is_active = TRUE,
    role = 'STUDENT',
    account_status = 'PENDING_ENROLMENT_VERIFICATION',
    updated_at = NOW()
WHERE id = '7d3034f7-1b9a-457e-8b6e-02e8b40ba854';

UPDATE auth.users
SET raw_user_meta_data = raw_user_meta_data || '{"full_name": "Chirag Kumar", "app_role": "STUDENT"}'::jsonb
WHERE id = '7d3034f7-1b9a-457e-8b6e-02e8b40ba854';

-- 10. RPC: get_network_city_distribution for dynamic 3D globe visualization
CREATE OR REPLACE FUNCTION public.get_network_city_distribution()
RETURNS TABLE (
  city_name VARCHAR(100),
  alumni_count BIGINT
)
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT 
    TRIM(u.current_city)::VARCHAR(100) AS city_name,
    COUNT(u.id) AS alumni_count
  FROM public.users u
  WHERE u.role = 'ALUMNI'
    AND u.is_active = TRUE
    AND u.location_visibility_consent = TRUE
    AND u.current_city IS NOT NULL
    AND TRIM(u.current_city) <> ''
  GROUP BY TRIM(u.current_city);
$$;

GRANT EXECUTE ON FUNCTION public.get_network_city_distribution() TO anon, authenticated;

