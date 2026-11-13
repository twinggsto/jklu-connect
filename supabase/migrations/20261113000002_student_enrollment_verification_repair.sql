-- ============================================================================
-- Migration: 20261113000002_student_enrollment_verification_repair.sql
-- Description: Comprehensive fix for Student Enrollment Verification:
--   1. Extend lifecycle_event_type enum with ENROLMENT_VERIFIED and ENROLMENT_REJECTED.
--   2. Add verification_source and verification_reason to public.student_enrolments.
--   3. Upgrade public.admin_verify_student_enrolment to support two independent
--      verification modes: MODE A (ROSTER) and MODE B (MANUAL_ADMIN), with atomic
--      validation, duplicate roll-number prevention, and strict AAL2 MFA checks.
--   4. Update public.admin_import_student_roster_batch to record verification_source = 'ROSTER'.
-- ============================================================================

-- 1. Extend lifecycle_event_type enum
ALTER TYPE public.lifecycle_event_type ADD VALUE IF NOT EXISTS 'ENROLMENT_VERIFIED';
ALTER TYPE public.lifecycle_event_type ADD VALUE IF NOT EXISTS 'ENROLMENT_REJECTED';

-- 2. Add verification_source & verification_reason columns to student_enrolments
ALTER TABLE public.student_enrolments
  ADD COLUMN IF NOT EXISTS verification_source VARCHAR(50) DEFAULT 'ROSTER',
  ADD COLUMN IF NOT EXISTS verification_reason TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_student_enrolment_verification_source'
  ) THEN
    ALTER TABLE public.student_enrolments
      ADD CONSTRAINT chk_student_enrolment_verification_source
      CHECK (verification_source IN ('ROSTER', 'MANUAL_ADMIN'));
  END IF;
END $$;

-- 3. Drop existing admin_verify_student_enrolment signatures to prevent conflicting overloads
DROP FUNCTION IF EXISTS public.admin_verify_student_enrolment(uuid, text, text, text, uuid, integer);
DROP FUNCTION IF EXISTS public.admin_verify_student_enrolment(uuid, text, text, text, uuid, integer, text);

-- 4. Create upgraded admin_verify_student_enrolment supporting ROSTER and MANUAL_ADMIN modes
CREATE OR REPLACE FUNCTION public.admin_verify_student_enrolment(
    p_student_id UUID,
    p_decision TEXT,
    p_reason TEXT,
    p_roll_number TEXT DEFAULT NULL,
    p_programme_id UUID DEFAULT NULL,
    p_semester INT DEFAULT NULL,
    p_verification_source TEXT DEFAULT 'MANUAL_ADMIN'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_admin_id UUID := auth.uid();
    v_student RECORD;
    v_trimmed_reason TEXT := TRIM(COALESCE(p_reason, ''));
    v_decision TEXT := UPPER(TRIM(COALESCE(p_decision, '')));
    v_source TEXT := UPPER(TRIM(COALESCE(p_verification_source, 'MANUAL_ADMIN')));
    v_enrolment RECORD;
    v_programme_id UUID;
    v_cohort_id UUID;
    v_roll_no TEXT;
    v_sem INT;
    v_email_confirmed BOOLEAN := FALSE;
BEGIN
    IF v_admin_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be signed in' USING ERRCODE = '28000';
    END IF;

    -- Verify caller is active Administrator with AAL2 MFA
    IF NOT (app_internal.is_admin(v_admin_id) AND (auth.jwt()->>'aal' = 'aal2')) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Verifying student enrollment requires Administrator role with AAL2 MFA'
            USING ERRCODE = '42501';
    END IF;

    -- Validate decision
    IF v_decision NOT IN ('APPROVE', 'REJECT', 'REQUEST_CORRECTION') THEN
        RAISE EXCEPTION 'INVALID_DECISION: Decision must be APPROVE, REJECT, or REQUEST_CORRECTION'
            USING ERRCODE = '22023';
    END IF;

    -- Validate verification source
    IF v_source NOT IN ('ROSTER', 'MANUAL_ADMIN') THEN
        RAISE EXCEPTION 'INVALID_VERIFICATION_SOURCE: Verification source must be ROSTER or MANUAL_ADMIN'
            USING ERRCODE = '22023';
    END IF;

    -- Validate reason (min 5 characters)
    IF LENGTH(v_trimmed_reason) < 5 THEN
        RAISE EXCEPTION 'REASON_REQUIRED: A documented administrative reason of at least 5 characters is required'
            USING ERRCODE = '22023';
    END IF;

    -- Query target student record
    SELECT * INTO v_student
    FROM public.users
    WHERE id = p_student_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'STUDENT_NOT_FOUND: Student user record not found' USING ERRCODE = 'P0002';
    END IF;

    IF v_student.role <> 'STUDENT' THEN
        RAISE EXCEPTION 'INVALID_USER_ROLE: Target user is not a Student (role: %)', v_student.role
            USING ERRCODE = '22023';
    END IF;

    -- Check email confirmation in user_emails or auth.users
    SELECT EXISTS (
        SELECT 1 FROM public.user_emails
        WHERE user_id = p_student_id AND email = v_student.email AND verified_at IS NOT NULL
    ) INTO v_email_confirmed;

    IF NOT v_email_confirmed THEN
        SELECT (email_confirmed_at IS NOT NULL) INTO v_email_confirmed
        FROM auth.users
        WHERE id = p_student_id;
    END IF;

    IF v_decision = 'APPROVE' THEN
        IF NOT v_email_confirmed THEN
            RAISE EXCEPTION 'EMAIL_NOT_CONFIRMED: Student institutional email must be confirmed before enrollment approval'
                USING ERRCODE = 'P0003';
        END IF;

        -- Find existing student enrolment record
        SELECT * INTO v_enrolment
        FROM public.student_enrolments
        WHERE user_id = p_student_id OR official_email = v_student.email
        LIMIT 1
        FOR UPDATE;

        IF v_source = 'ROSTER' THEN
            -- In ROSTER mode, a matching roster record MUST exist in student_enrolments
            IF v_enrolment.id IS NULL THEN
                RAISE EXCEPTION 'NO_ROSTER_MATCH: No matching institutional roster record found for email %', v_student.email
                    USING ERRCODE = 'P0004';
            END IF;

            v_roll_no := COALESCE(NULLIF(UPPER(TRIM(p_roll_number)), ''), v_enrolment.roll_number);
            v_programme_id := COALESCE(p_programme_id, v_enrolment.programme_id);
            v_sem := COALESCE(p_semester, v_enrolment.current_semester, 1);
        ELSE
            -- In MANUAL_ADMIN mode, admin provides details
            v_roll_no := NULLIF(UPPER(TRIM(p_roll_number)), '');
            IF v_roll_no IS NULL THEN
                IF v_enrolment.id IS NOT NULL AND v_enrolment.roll_number IS NOT NULL THEN
                    v_roll_no := v_enrolment.roll_number;
                ELSE
                    RAISE EXCEPTION 'ROLL_NUMBER_REQUIRED: Roll number is mandatory for manual student verification'
                        USING ERRCODE = '22023';
                END IF;
            END IF;

            v_programme_id := COALESCE(p_programme_id, v_enrolment.programme_id);
            IF v_programme_id IS NULL THEN
                -- Default to first active programme (e.g., IET)
                SELECT id INTO v_programme_id
                FROM public.academic_programmes
                WHERE is_active = TRUE
                ORDER BY code ASC
                LIMIT 1;
            END IF;

            v_sem := COALESCE(p_semester, v_enrolment.current_semester, 1);
        END IF;

        -- Validate programme exists
        IF NOT EXISTS (SELECT 1 FROM public.academic_programmes WHERE id = v_programme_id) THEN
            RAISE EXCEPTION 'INVALID_PROGRAMME: Academic programme % does not exist', v_programme_id
                USING ERRCODE = '22023';
        END IF;

        -- Check duplicate active roll number assigned to ANOTHER user
        IF EXISTS (
            SELECT 1 FROM public.student_enrolments
            WHERE roll_number = v_roll_no
              AND user_id IS NOT NULL
              AND user_id <> p_student_id
              AND enrolment_status IN ('ENROLLED', 'BACKLOG', 'ON_LEAVE')
        ) THEN
            RAISE EXCEPTION 'DUPLICATE_ROLL_NUMBER: Roll number % is already assigned to another student account', v_roll_no
                USING ERRCODE = '23505';
        END IF;

        -- Resolve cohort_id valid for programme_id to satisfy fk_enrolment_cohort_programme
        SELECT id INTO v_cohort_id
        FROM public.academic_cohorts
        WHERE programme_id = v_programme_id
        ORDER BY admission_year DESC
        LIMIT 1;

        IF v_cohort_id IS NULL THEN
            RAISE EXCEPTION 'COHORT_NOT_FOUND: No academic cohort found for programme %', v_programme_id
                USING ERRCODE = 'P0005';
        END IF;

        IF v_enrolment.id IS NOT NULL THEN
            UPDATE public.student_enrolments
            SET user_id = p_student_id,
                official_email = v_student.email,
                roll_number = v_roll_no,
                programme_id = v_programme_id,
                cohort_id = v_cohort_id,
                current_semester = v_sem,
                is_institutionally_verified = TRUE,
                verification_source = v_source,
                verification_reason = v_trimmed_reason,
                verified_by_admin_id = v_admin_id,
                verified_at = NOW(),
                updated_at = NOW()
            WHERE id = v_enrolment.id;
        ELSE
            INSERT INTO public.student_enrolments (
                id,
                user_id,
                official_email,
                roll_number,
                cohort_id,
                programme_id,
                current_semester,
                enrolment_status,
                is_institutionally_verified,
                verification_source,
                verification_reason,
                verified_by_admin_id,
                verified_at,
                start_date,
                created_at,
                updated_at
            ) VALUES (
                gen_random_uuid(),
                p_student_id,
                v_student.email,
                v_roll_no,
                v_cohort_id,
                v_programme_id,
                v_sem,
                'ENROLLED',
                TRUE,
                v_source,
                v_trimmed_reason,
                v_admin_id,
                NOW(),
                CURRENT_DATE,
                NOW(),
                NOW()
            );
        END IF;

        -- Transition student user account to ACTIVE
        UPDATE public.users
        SET account_status = 'ACTIVE',
            is_active = TRUE,
            updated_at = NOW()
        WHERE id = p_student_id;

        -- Record lifecycle transition event
        INSERT INTO public.lifecycle_transition_events (
            id,
            user_id,
            event_type,
            previous_status,
            new_status,
            from_status,
            to_status,
            trigger_reason,
            actor_id,
            metadata,
            created_at
        ) VALUES (
            gen_random_uuid(),
            p_student_id,
            'ENROLMENT_VERIFIED',
            v_student.account_status,
            'ACTIVE',
            v_student.account_status::text,
            'ACTIVE',
            v_trimmed_reason,
            v_admin_id,
            jsonb_build_object('verification_source', v_source, 'roll_number', v_roll_no),
            NOW()
        ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;

        -- Record administrative audit log
        INSERT INTO public.administrative_audit_logs (
            id,
            actor_id,
            action_type,
            target_entity,
            target_id,
            metadata,
            created_at
        ) VALUES (
            gen_random_uuid(),
            v_admin_id,
            'APPROVE_STUDENT_ENROLMENT',
            'users',
            p_student_id,
            jsonb_build_object(
                'student_email', v_student.email,
                'reason', v_trimmed_reason,
                'roll_number', v_roll_no,
                'verification_source', v_source,
                'programme_id', v_programme_id,
                'semester', v_sem
            ),
            NOW()
        );

        -- Send targeted notification to student
        PERFORM public.internal_create_notification(
            p_student_id,
            'Student Enrollment Verified',
            'Your institutional student enrollment has been officially verified by university administration. Welcome to JKLU CONNECT!',
            '/dashboard'
        );

        RETURN jsonb_build_object(
            'success', true,
            'decision', 'APPROVE',
            'verification_source', v_source,
            'student_id', p_student_id,
            'roll_number', v_roll_no,
            'status', 'ACTIVE'
        );

    ELSIF v_decision = 'REJECT' THEN
        -- Transition user account to DEACTIVATED
        UPDATE public.users
        SET account_status = 'DEACTIVATED',
            is_active = FALSE,
            updated_at = NOW()
        WHERE id = p_student_id;

        -- Update enrollment if present
        UPDATE public.student_enrolments
        SET enrolment_status = 'WITHDRAWN',
            is_institutionally_verified = FALSE,
            updated_at = NOW()
        WHERE user_id = p_student_id;

        -- Record lifecycle transition event
        INSERT INTO public.lifecycle_transition_events (
            id,
            user_id,
            event_type,
            previous_status,
            new_status,
            from_status,
            to_status,
            trigger_reason,
            actor_id,
            metadata,
            created_at
        ) VALUES (
            gen_random_uuid(),
            p_student_id,
            'ENROLMENT_REJECTED',
            v_student.account_status,
            'DEACTIVATED',
            v_student.account_status::text,
            'DEACTIVATED',
            v_trimmed_reason,
            v_admin_id,
            jsonb_build_object('decision', 'REJECT'),
            NOW()
        ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;

        -- Record administrative audit log
        INSERT INTO public.administrative_audit_logs (
            id,
            actor_id,
            action_type,
            target_entity,
            target_id,
            metadata,
            created_at
        ) VALUES (
            gen_random_uuid(),
            v_admin_id,
            'REJECT_STUDENT_ENROLMENT',
            'users',
            p_student_id,
            jsonb_build_object('student_email', v_student.email, 'reason', v_trimmed_reason),
            NOW()
        );

        -- Send notification to student
        PERFORM public.internal_create_notification(
            p_student_id,
            'Enrollment Verification Rejected',
            'Your student enrollment verification was rejected: ' || v_trimmed_reason,
            '/profile'
        );

        RETURN jsonb_build_object(
            'success', true,
            'decision', 'REJECT',
            'student_id', p_student_id,
            'status', 'DEACTIVATED'
        );

    ELSIF v_decision = 'REQUEST_CORRECTION' THEN
        -- Record administrative audit log
        INSERT INTO public.administrative_audit_logs (
            id,
            actor_id,
            action_type,
            target_entity,
            target_id,
            metadata,
            created_at
        ) VALUES (
            gen_random_uuid(),
            v_admin_id,
            'REQUEST_STUDENT_CORRECTION',
            'users',
            p_student_id,
            jsonb_build_object('student_email', v_student.email, 'reason', v_trimmed_reason),
            NOW()
        );

        -- Send notification to student
        PERFORM public.internal_create_notification(
            p_student_id,
            'Enrollment Correction Requested',
            'University administration requested corrections on your student record: ' || v_trimmed_reason || '. Please update your profile.',
            '/profile'
        );

        RETURN jsonb_build_object(
            'success', true,
            'decision', 'REQUEST_CORRECTION',
            'student_id', p_student_id,
            'status', v_student.account_status
        );
    END IF;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.admin_verify_student_enrolment(UUID, TEXT, TEXT, TEXT, UUID, INT, TEXT) TO authenticated;

-- 5. Upgrade public.admin_import_student_roster_batch to record verification_source = 'ROSTER'
CREATE OR REPLACE FUNCTION public.admin_import_student_roster_batch(p_rows jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_admin_id UUID := auth.uid();
    v_row JSONB;
    v_full_name TEXT;
    v_email TEXT;
    v_roll TEXT;
    v_institute_code TEXT;
    v_semester INT;
    v_year INT;
    v_programme_id UUID;
    v_cohort_id UUID;
    v_user_id UUID;
    v_enrolment_id UUID;
    v_existing_user_status TEXT;
    
    v_total INT := 0;
    v_imported INT := 0;
    v_updated INT := 0;
    v_matched INT := 0;
    v_errors JSONB := '[]'::jsonb;
BEGIN
    IF v_admin_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be signed in' USING ERRCODE = '28000';
    END IF;

    IF NOT (app_internal.is_admin(v_admin_id) AND (auth.jwt()->>'aal' = 'aal2')) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Importing student roster requires Administrator role with AAL2 MFA'
            USING ERRCODE = '42501';
    END IF;

    FOR v_row IN SELECT * FROM jsonb_array_elements(p_rows)
    LOOP
        v_total := v_total + 1;
        
        v_full_name := trim(COALESCE(v_row->>'full_name', ''));
        v_email := lower(trim(COALESCE(v_row->>'official_email', '')));
        v_roll := upper(trim(COALESCE(v_row->>'roll_number', '')));
        v_institute_code := upper(trim(COALESCE(v_row->>'institute_code', '')));
        v_semester := COALESCE((v_row->>'current_semester')::int, 1);
        v_year := COALESCE((v_row->>'admission_year')::int, EXTRACT(YEAR FROM CURRENT_DATE)::int);

        -- Validation: Canonical institute
        IF v_institute_code = 'IOT' THEN
            v_errors := v_errors || jsonb_build_object('row', v_total, 'roll_number', v_roll, 'error', 'Deprecated institute code IOT. Canonical institute code is IET.');
            CONTINUE;
        END IF;

        IF v_institute_code NOT IN ('IET', 'IM', 'IOD') THEN
            v_errors := v_errors || jsonb_build_object('row', v_total, 'roll_number', v_roll, 'error', 'Invalid institute code: ' || v_institute_code || '. Must be IET, IM, or IOD.');
            CONTINUE;
        END IF;

        -- Validation: Email format
        IF v_email = '' OR NOT v_email LIKE '%@jklu.edu.in' THEN
            v_errors := v_errors || jsonb_build_object('row', v_total, 'roll_number', v_roll, 'error', 'Official email must belong to @jklu.edu.in domain.');
            CONTINUE;
        END IF;

        -- Validation: Roll number
        IF v_roll = '' THEN
            v_errors := v_errors || jsonb_build_object('row', v_total, 'error', 'Roll number is required.');
            CONTINUE;
        END IF;

        -- Resolve programme_id by institute_code
        SELECT ap.id INTO v_programme_id
        FROM public.academic_programmes ap
        JOIN public.academic_institutes ai ON ai.id = ap.institute_id
        WHERE ai.code = v_institute_code
        LIMIT 1;

        IF v_programme_id IS NULL THEN
            v_errors := v_errors || jsonb_build_object('row', v_total, 'roll_number', v_roll, 'error', 'No academic programme found for institute: ' || v_institute_code);
            CONTINUE;
        END IF;

        -- Resolve or create cohort_id for programme and admission year
        SELECT id INTO v_cohort_id
        FROM public.academic_cohorts
        WHERE programme_id = v_programme_id
          AND admission_year = v_year
        LIMIT 1;

        IF v_cohort_id IS NULL THEN
            -- Find nearest or fallback cohort for programme
            SELECT id INTO v_cohort_id
            FROM public.academic_cohorts
            WHERE programme_id = v_programme_id
            ORDER BY admission_year DESC
            LIMIT 1;
        END IF;

        -- Check if user account already exists in public.users
        SELECT id, account_status INTO v_user_id, v_existing_user_status
        FROM public.users
        WHERE email = v_email;

        -- Upsert into student_enrolments by roll_number
        SELECT id INTO v_enrolment_id
        FROM public.student_enrolments
        WHERE roll_number = v_roll;

        IF v_enrolment_id IS NOT NULL THEN
            UPDATE public.student_enrolments
            SET official_email = v_email,
                programme_id = v_programme_id,
                cohort_id = v_cohort_id,
                current_semester = v_semester,
                user_id = COALESCE(v_user_id, student_enrolments.user_id),
                is_institutionally_verified = TRUE,
                verification_source = 'ROSTER',
                verified_by_admin_id = v_admin_id,
                verified_at = NOW(),
                updated_at = NOW()
            WHERE id = v_enrolment_id;
            
            v_updated := v_updated + 1;
        ELSE
            INSERT INTO public.student_enrolments (
                id,
                roll_number,
                official_email,
                programme_id,
                cohort_id,
                current_semester,
                enrolment_status,
                is_institutionally_verified,
                verification_source,
                verified_by_admin_id,
                verified_at,
                user_id,
                created_at,
                updated_at
            ) VALUES (
                gen_random_uuid(),
                v_roll,
                v_email,
                v_programme_id,
                v_cohort_id,
                v_semester,
                'ENROLLED',
                TRUE,
                'ROSTER',
                v_admin_id,
                NOW(),
                v_user_id,
                NOW(),
                NOW()
            );

            v_imported := v_imported + 1;
        END IF;

        -- If matching user exists with PENDING_ENROLMENT_VERIFICATION, elevate to ACTIVE
        IF v_user_id IS NOT NULL THEN
            v_matched := v_matched + 1;
            
            IF v_existing_user_status = 'PENDING_ENROLMENT_VERIFICATION' THEN
                UPDATE public.users
                SET account_status = 'ACTIVE',
                    is_active = TRUE,
                    updated_at = NOW()
                WHERE id = v_user_id;

                INSERT INTO public.lifecycle_transition_events (
                    id,
                    user_id,
                    event_type,
                    previous_status,
                    new_status,
                    from_status,
                    to_status,
                    trigger_reason,
                    created_at
                ) VALUES (
                    gen_random_uuid(),
                    v_user_id,
                    'ENROLMENT_VERIFIED',
                    'PENDING_ENROLMENT_VERIFICATION',
                    'ACTIVE',
                    'PENDING_ENROLMENT_VERIFICATION',
                    'ACTIVE',
                    'Automated CSV roster match with official enrolment record',
                    NOW()
                ) ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;
            END IF;
        END IF;

    END LOOP;

    -- Audit log entry
    INSERT INTO public.administrative_audit_logs (
        id,
        actor_id,
        action_type,
        target_entity,
        target_id,
        metadata,
        created_at
    ) VALUES (
        gen_random_uuid(),
        v_admin_id,
        'IMPORT_ROSTER_CSV',
        'student_enrolments',
        NULL,
        jsonb_build_object(
            'total_rows', v_total,
            'imported', v_imported,
            'updated', v_updated,
            'matched_existing', v_matched,
            'error_count', jsonb_array_length(v_errors)
        ),
        NOW()
    );

    RETURN jsonb_build_object(
        'total', v_total,
        'imported', v_imported,
        'updated', v_updated,
        'matched_existing', v_matched,
        'errors', v_errors
    );
END;
$function$;

GRANT EXECUTE ON FUNCTION public.admin_import_student_roster_batch(jsonb) TO authenticated;
