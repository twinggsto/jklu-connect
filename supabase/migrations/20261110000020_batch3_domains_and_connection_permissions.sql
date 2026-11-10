-- Migration: 20261110000020_batch3_domains_and_connection_permissions.sql
-- JKLU CONNECT — Batch 3: Canonical 21 Domains by Institute & Student-to-Admin Connection Denial

-- 1. Reset and Seed Canonical 21 Domains across IET (8), IM (7), and IOD (6)
-- Clean older domain associations
UPDATE public.domains SET institute_code = NULL WHERE institute_code IS NOT NULL;

-- IET: Institute of Engineering & Technology (8 domains)
INSERT INTO public.domains (id, name, description, institute_code, created_at)
VALUES 
    (gen_random_uuid(), 'Backend Development', 'API engineering, server systems, database design, and microservices architecture.', 'IET', NOW()),
    (gen_random_uuid(), 'Frontend Development', 'Web and modern UI engineering, React, TypeScript, and design system integration.', 'IET', NOW()),
    (gen_random_uuid(), 'AI and Machine Learning', 'Machine learning algorithms, deep learning models, computer vision, and NLP systems.', 'IET', NOW()),
    (gen_random_uuid(), 'Cloud and DevOps', 'CI/CD automation, cloud infrastructure, container orchestration, and reliability.', 'IET', NOW()),
    (gen_random_uuid(), 'Cybersecurity and Systems', 'Application security, penetration testing, cryptography, and network defense.', 'IET', NOW()),
    (gen_random_uuid(), 'Mobile App Engineering', 'Cross-platform mobile application development, React Native, iOS, and Android.', 'IET', NOW()),
    (gen_random_uuid(), 'Blockchain and Web3', 'Smart contract engineering, EVM, decentralized protocols, and Web3 security.', 'IET', NOW()),
    (gen_random_uuid(), 'Data Engineering and Analytics', 'Large-scale data pipelines, ETL, real-time analytics streaming, and warehousing.', 'IET', NOW())
ON CONFLICT (name) DO UPDATE 
SET institute_code = EXCLUDED.institute_code,
    description = EXCLUDED.description;

-- IM: Institute of Management (7 domains)
INSERT INTO public.domains (id, name, description, institute_code, created_at)
VALUES 
    (gen_random_uuid(), 'Product Strategy and Management', 'Product lifecycle, roadmap prioritization, market analysis, and product-market fit.', 'IM', NOW()),
    (gen_random_uuid(), 'Financial Modeling and Fintech', 'Valuation, financial modeling, algorithmic finance, risk management, and fintech.', 'IM', NOW()),
    (gen_random_uuid(), 'Digital Marketing and Growth', 'Brand acquisition, organic search, growth loops, performance marketing, and funnel analysis.', 'IM', NOW()),
    (gen_random_uuid(), 'Supply Chain and Operations', 'Supply chain strategy, manufacturing logistics, operational efficiency, and inventory.', 'IM', NOW()),
    (gen_random_uuid(), 'Business Analytics and BI', 'Data-informed leadership, business intelligence dashboards, KPI models, and reporting.', 'IM', NOW()),
    (gen_random_uuid(), 'Human Capital and Talent', 'Organizational design, high-performance talent acquisition, and people operations.', 'IM', NOW()),
    (gen_random_uuid(), 'Venture Capital and Entrepreneurship', 'Startup formation, angel funding, pitch deck architecture, and early venture scale.', 'IM', NOW())
ON CONFLICT (name) DO UPDATE 
SET institute_code = EXCLUDED.institute_code,
    description = EXCLUDED.description;

-- IOD: Institute of Design (6 domains)
INSERT INTO public.domains (id, name, description, institute_code, created_at)
VALUES 
    (gen_random_uuid(), 'UI/UX and Interaction Design', 'User research, wireframing, high-fidelity prototypes, user journeys, and UX testing.', 'IOD', NOW()),
    (gen_random_uuid(), 'Design Systems and Architecture', 'Component libraries, design tokens, multi-platform tokens, and accessibility standards.', 'IOD', NOW()),
    (gen_random_uuid(), 'Industrial and Product Design', 'Physical product engineering, ergonomic testing, material selection, and 3D prototyping.', 'IOD', NOW()),
    (gen_random_uuid(), 'Visual Communication and Branding', 'Identity systems, typography, narrative branding, visual storytelling, and iconography.', 'IOD', NOW()),
    (gen_random_uuid(), 'Spatial and Exhibition Design', 'Spatial UX, architectural environment design, exhibition layouts, and experiential spaces.', 'IOD', NOW()),
    (gen_random_uuid(), 'Motion Graphics and Animation', 'Interactive animation, micro-interactions, motion branding, and video narratives.', 'IOD', NOW())
ON CONFLICT (name) DO UPDATE 
SET institute_code = EXCLUDED.institute_code,
    description = EXCLUDED.description;

-- Ensure RLS on domains allows public/authenticated reading of all active domains
DROP POLICY IF EXISTS "Allow authenticated and anon read domains" ON public.domains;
CREATE POLICY "Allow authenticated and anon read domains" 
ON public.domains FOR SELECT 
USING (true);

-- 2. Link Demo Mentors to New Canonical Domain Topics for Seamless Discovery
UPDATE public.mentor_profiles
SET mentorship_topics = ARRAY['Backend Development', 'System Design', 'Cloud and DevOps', 'Microservices', 'Distributed Systems']
WHERE user_id = 'a0000000-0000-4000-a000-000000000002'; -- Vikramaditya

UPDATE public.mentor_profiles
SET mentorship_topics = ARRAY['Frontend Development', 'React Ecosystem', 'Performance Optimization', 'Design Systems and Architecture']
WHERE user_id = 'a0000000-0000-4000-b000-000000000002'; -- Advait

UPDATE public.mentor_profiles
SET mentorship_topics = ARRAY['AI and Machine Learning', 'Natural Language Processing', 'Model Evaluation', 'PyTorch Pipelines']
WHERE user_id = 'a0000000-0000-4000-b000-000000000003'; -- Rohan

UPDATE public.mentor_profiles
SET mentorship_topics = ARRAY['Blockchain and Web3', 'Solidity & EVM', 'Smart Contract Auditing', 'Decentralized Protocols']
WHERE user_id = 'a0000000-0000-4000-b000-000000000004'; -- Devansh

UPDATE public.mentor_profiles
SET mentorship_topics = ARRAY['Cloud and DevOps', 'Container Orchestration', 'CI/CD Automation', 'Infrastructure as Code']
WHERE user_id = 'a0000000-0000-4000-b000-000000000005'; -- Siddharth

UPDATE public.mentor_profiles
SET mentorship_topics = ARRAY['Software Engineering', 'Code Quality & Refactoring', 'Test-Driven Development', 'Tech Leadership']
WHERE user_id = 'a0000000-0000-4000-b000-000000000006'; -- Kabir

UPDATE public.mentor_profiles
SET mentorship_topics = ARRAY['Backend Development', 'High Availability', 'Database Sharding', 'Data Engineering and Analytics']
WHERE user_id = 'a0000000-0000-4000-b000-000000000007'; -- Ananya Sen

UPDATE public.mentor_profiles
SET mentorship_topics = ARRAY['UI/UX and Interaction Design', 'Design Systems and Architecture', 'User Research & Heuristics']
WHERE user_id = 'a0000000-0000-4000-b000-000000000008'; -- Ishaan

UPDATE public.mentor_profiles
SET mentorship_topics = ARRAY['Product Strategy and Management', 'Technical Resume Review', 'Behavioral Interview Prep', 'Venture Capital and Entrepreneurship']
WHERE user_id = 'a0000000-0000-4000-b000-000000000009'; -- Mira

UPDATE public.mentor_profiles
SET mentorship_topics = ARRAY['Backend Development', 'Frontend Development', 'Cloud and DevOps', 'Software Engineering', 'System Design']
WHERE user_id = 'aee16111-9813-45ee-9a45-b9174ae7ee3b'; -- Vikram (techspace74@gmail.com)

-- 3. Enforce Connection Permission Matrix: Student Must NOT Connect to Admin
-- Backend Trigger Enforcement:
CREATE OR REPLACE FUNCTION app_internal.guard_connection_request_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_sender_role public.user_role;
    v_recipient_role public.user_role;
BEGIN
    SELECT role INTO v_sender_role FROM public.users WHERE id = NEW.sender_id;
    SELECT role INTO v_recipient_role FROM public.users WHERE id = NEW.recipient_id;

    -- Strict Rule: Students are not permitted to initiate connection requests with Administrators.
    -- Alumni ARE permitted to initiate connection requests with Administrators.
    IF v_sender_role = 'STUDENT' AND v_recipient_role = 'ADMIN' THEN
        RAISE EXCEPTION 'STUDENT_CANNOT_CONNECT_TO_ADMIN: Students are not permitted to initiate connection requests with Administrators'
            USING ERRCODE = '42501';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_connection_request_insert ON public.connection_requests;
CREATE TRIGGER trg_guard_connection_request_insert
    BEFORE INSERT ON public.connection_requests
    FOR EACH ROW EXECUTE FUNCTION app_internal.guard_connection_request_insert();

-- RLS Enforcement on public.connection_requests:
DROP POLICY IF EXISTS "Allow active unblocked send connection_requests" ON public.connection_requests;
CREATE POLICY "Allow active unblocked send connection_requests"
    ON public.connection_requests FOR INSERT
    TO authenticated
    WITH CHECK (
        sender_id = auth.uid() 
        AND app_internal.is_caller_active()
        AND app_internal.is_unblocked_with(auth.uid(), recipient_id)
        AND NOT (
            (SELECT role FROM public.users WHERE id = auth.uid()) = 'STUDENT'
            AND (SELECT role FROM public.users WHERE id = recipient_id) = 'ADMIN'
        )
    );
