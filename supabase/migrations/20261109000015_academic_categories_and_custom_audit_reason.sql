-- ============================================================================
-- JKLU CONNECT — Academic Categories Unification & Audited Justification
-- File: supabase/migrations/20261109000015_academic_categories_and_custom_audit_reason.sql
-- 1. Unifies academic institutional categories strictly into IOT, IM, IOD
--    with zero specialization splits.
-- 2. Hardens public.get_user_contact_details to accept and persist the administrator's
--    actual entered audit justification in administrative_audit_logs.metadata.
-- ============================================================================

-- 1. Ensure Academic Institutes exist with canonical three categories
INSERT INTO public.academic_institutes (id, code, name, is_active)
VALUES
  ('10000000-0000-4000-a000-000000000001', 'IOT', 'Institute of Technology', TRUE),
  ('10000000-0000-4000-a000-000000000002', 'IM',  'Institute of Management', TRUE),
  ('10000000-0000-4000-a000-000000000003', 'IOD', 'Institute of Design', TRUE)
ON CONFLICT (id) DO UPDATE SET
  code = EXCLUDED.code,
  name = EXCLUDED.name,
  is_active = EXCLUDED.is_active;

-- 2. Ensure Academic Programmes exist representing the three institutional categories with zero specialization splits
INSERT INTO public.academic_programmes (id, institute_id, code, name, degree_level, duration_semesters, verification_status, is_active)
VALUES
  ('20000000-0000-4000-a000-000000000001', '10000000-0000-4000-a000-000000000001', 'IOT', 'Institute of Technology', 'UNDERGRADUATE', 8, 'INSTITUTIONALLY_VERIFIED', TRUE),
  ('20000000-0000-4000-a000-000000000002', '10000000-0000-4000-a000-000000000002', 'IM',  'Institute of Management', 'UNDERGRADUATE', 6, 'INSTITUTIONALLY_VERIFIED', TRUE),
  ('20000000-0000-4000-a000-000000000003', '10000000-0000-4000-a000-000000000003', 'IOD', 'Institute of Design',     'UNDERGRADUATE', 8, 'INSTITUTIONALLY_VERIFIED', TRUE)
ON CONFLICT (id) DO UPDATE SET
  institute_id = EXCLUDED.institute_id,
  code = EXCLUDED.code,
  name = EXCLUDED.name,
  degree_level = EXCLUDED.degree_level,
  duration_semesters = EXCLUDED.duration_semesters,
  verification_status = EXCLUDED.verification_status,
  is_active = EXCLUDED.is_active;

-- 3. Add default Programme Versions for IM and IOD
INSERT INTO public.programme_versions (id, programme_id, version_label, effective_start_year, effective_end_year, total_credits_required, is_current)
VALUES
  ('30000000-0000-4000-a000-000000000011', '20000000-0000-4000-a000-000000000002', 'V2024', 2024, NULL, 120, TRUE),
  ('30000000-0000-4000-a000-000000000021', '20000000-0000-4000-a000-000000000003', 'V2024', 2024, NULL, 160, TRUE)
ON CONFLICT (id) DO UPDATE SET
  programme_id = EXCLUDED.programme_id,
  version_label = EXCLUDED.version_label,
  effective_start_year = EXCLUDED.effective_start_year,
  is_current = EXCLUDED.is_current;

-- 4. Add Academic Cohorts for IM and IOD
INSERT INTO public.academic_cohorts (id, programme_version_id, programme_id, admission_year, expected_graduation_year, cohort_label, is_active)
VALUES
  ('40000000-0000-4000-a000-000000000011', '30000000-0000-4000-a000-000000000011', '20000000-0000-4000-a000-000000000002', 2020, 2023, 'IM_2020', TRUE),
  ('40000000-0000-4000-a000-000000000012', '30000000-0000-4000-a000-000000000011', '20000000-0000-4000-a000-000000000002', 2022, 2025, 'IM_2022', TRUE),
  ('40000000-0000-4000-a000-000000000013', '30000000-0000-4000-a000-000000000011', '20000000-0000-4000-a000-000000000002', 2024, 2027, 'IM_2024', TRUE),
  ('40000000-0000-4000-a000-000000000021', '30000000-0000-4000-a000-000000000021', '20000000-0000-4000-a000-000000000003', 2020, 2024, 'IOD_2020', TRUE),
  ('40000000-0000-4000-a000-000000000022', '30000000-0000-4000-a000-000000000021', '20000000-0000-4000-a000-000000000003', 2022, 2026, 'IOD_2022', TRUE),
  ('40000000-0000-4000-a000-000000000023', '30000000-0000-4000-a000-000000000021', '20000000-0000-4000-a000-000000000003', 2024, 2028, 'IOD_2024', TRUE)
ON CONFLICT (id) DO UPDATE SET
  programme_version_id = EXCLUDED.programme_version_id,
  programme_id = EXCLUDED.programme_id,
  admission_year = EXCLUDED.admission_year,
  expected_graduation_year = EXCLUDED.expected_graduation_year,
  cohort_label = EXCLUDED.cohort_label,
  is_active = EXCLUDED.is_active;

-- 5. Hardened Contact Privacy Function with Custom Audit Justification Persistence
CREATE OR REPLACE FUNCTION public.get_user_contact_details(
    target_user_id UUID,
    audit_reason TEXT
)
RETURNS TABLE (
    user_id UUID,
    full_name VARCHAR,
    email VARCHAR,
    phone_number VARCHAR,
    access_granted_reason VARCHAR
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_caller_id UUID := auth.uid();
    v_is_admin BOOLEAN;
    v_is_connected BOOLEAN;
    v_is_unblocked BOOLEAN;
    v_consent_email BOOLEAN := FALSE;
    v_consent_phone BOOLEAN := FALSE;
    v_final_reason TEXT;
BEGIN
    IF v_caller_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be signed in' USING ERRCODE = '28000';
    END IF;

    -- Verify caller is active (both account_status = 'ACTIVE' and is_active = TRUE)
    IF NOT EXISTS (
        SELECT 1 FROM public.users 
        WHERE id = v_caller_id AND account_status = 'ACTIVE' AND is_active = TRUE
    ) THEN
        RAISE EXCEPTION 'ACCOUNT_INACTIVE: Caller account is not active' USING ERRCODE = 'P0001';
    END IF;

    -- Verify target is active (both account_status = 'ACTIVE' and is_active = TRUE)
    IF NOT EXISTS (
        SELECT 1 FROM public.users 
        WHERE id = target_user_id AND account_status = 'ACTIVE' AND is_active = TRUE
    ) THEN
        RAISE EXCEPTION 'TARGET_INACTIVE: Target user is not active' USING ERRCODE = 'P0001';
    END IF;

    -- Verify bidirectional unblocked status
    v_is_unblocked := app_internal.is_unblocked_with(v_caller_id, target_user_id);
    IF NOT v_is_unblocked THEN
        RAISE EXCEPTION 'CONTACT_ACCESS_DENIED: Block in effect' USING ERRCODE = 'P0001';
    END IF;

    -- Check if caller is Admin with AAL2 elevation
    SELECT (role = 'ADMIN' AND (auth.jwt() ->> 'aal') = 'aal2') INTO v_is_admin 
    FROM public.users WHERE id = v_caller_id;

    IF v_is_admin THEN
        v_final_reason := COALESCE(NULLIF(TRIM(audit_reason), ''), 'administrative_inspection');

        INSERT INTO public.administrative_audit_logs (actor_id, action_type, target_entity, target_id, metadata)
        VALUES (
            v_caller_id,
            'INSPECT_CONTACT_DETAILS',
            'users',
            target_user_id,
            jsonb_build_object('reason', v_final_reason)
        );

        RETURN QUERY
        SELECT u.id, u.full_name, u.email, u.phone_number, 'ADMIN_AUDITED_ACCESS'::VARCHAR
        FROM public.users u WHERE u.id = target_user_id;
        RETURN;
    END IF;

    -- Check if mutual connection exists
    SELECT EXISTS (
        SELECT 1 FROM public.connections 
        WHERE (user_one_id = LEAST(v_caller_id, target_user_id) 
           AND user_two_id = GREATEST(v_caller_id, target_user_id))
    ) INTO v_is_connected;

    -- Check explicit contact sharing consent
    SELECT share_email, share_phone INTO v_consent_email, v_consent_phone
    FROM public.contact_sharing_consents 
    WHERE grantor_user_id = target_user_id AND grantee_user_id = v_caller_id;

    IF v_is_connected AND (COALESCE(v_consent_email, false) OR COALESCE(v_consent_phone, false)) THEN
        RETURN QUERY
        SELECT 
            u.id, 
            u.full_name, 
            CASE WHEN COALESCE(v_consent_email, false) THEN u.email ELSE NULL END,
            CASE WHEN COALESCE(v_consent_phone, false) THEN u.phone_number ELSE NULL END,
            'MUTUAL_CONSENT_GRANTED'::VARCHAR
        FROM public.users u 
        WHERE u.id = target_user_id;
        RETURN;
    END IF;

    RAISE EXCEPTION 'CONTACT_ACCESS_DENIED: Mutual connection and explicit contact sharing consent required' 
        USING ERRCODE = 'P0004';
END;
$$;

REVOKE ALL ON FUNCTION public.get_user_contact_details(UUID, TEXT) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.get_user_contact_details(UUID, TEXT) TO authenticated;

-- 6. Delegate 1-argument overload to the 2-argument audited implementation
CREATE OR REPLACE FUNCTION public.get_user_contact_details(target_user_id UUID)
RETURNS TABLE (
    user_id UUID,
    full_name VARCHAR,
    email VARCHAR,
    phone_number VARCHAR,
    access_granted_reason VARCHAR
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    RETURN QUERY SELECT * FROM public.get_user_contact_details(target_user_id, 'administrative_inspection');
END;
$$;

REVOKE ALL ON FUNCTION public.get_user_contact_details(UUID) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.get_user_contact_details(UUID) TO authenticated;
