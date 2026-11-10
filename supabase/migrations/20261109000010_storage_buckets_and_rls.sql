-- ============================================================================
-- JKLU CONNECT — Migration 10: Storage Buckets & Object Row Level Security
-- File: supabase/migrations/20261109000010_storage_buckets_and_rls.sql
-- Components Created:
--   - 3 private Storage buckets with hard size limits and MIME restrictions
--   - Storage RLS policies on storage.objects enforcing ownership and role isolation
--   - Strict suspension check (app_internal.is_caller_active()) across all business operations
--   - Documented onboarding exception on verification-documents for PENDING_ALUMNI_VERIFICATION
-- Buckets:
--   1. verification-documents (5 MB limit, PDF/JPEG/PNG/WEBP, Admin-only read with AAL2)
--   2. application-resumes (2 MB limit, PDF only, Applicant/Creator/Reviewer read)
--   3. profile-avatars (500 KB limit, JPEG/PNG/WEBP, Consent-gated signed read)
-- ============================================================================

-- 1. Configure Storage Buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  (
    'verification-documents', 
    'verification-documents', 
    FALSE, 
    5242880, -- 5 MB
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'application-resumes', 
    'application-resumes', 
    FALSE, 
    2097152, -- 2 MB
    ARRAY['application/pdf']
  ),
  (
    'profile-avatars', 
    'profile-avatars', 
    FALSE, 
    512000,  -- 500 KB
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ============================================================================
-- Storage Object Row Level Security (RLS) Policies
-- ============================================================================

-- verification-documents Policies
CREATE POLICY "Allow admin read verification documents"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'verification-documents'
        AND app_internal.is_admin(auth.uid())
        AND (auth.jwt()->>'aal' = 'aal2')
    );

-- Onboarding exception: permits applicants with status PENDING_ALUMNI_VERIFICATION
-- or ACTIVE with is_active = TRUE to upload documents into their own folder.
-- Suspended, deactivated, or active-but-inactive accounts are strictly blocked.
CREATE POLICY "Allow applicant upload own verification document"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'verification-documents'
        AND (storage.foldername(name))[1] = auth.uid()::text
        AND EXISTS (
            SELECT 1 FROM public.users u 
            WHERE u.id = auth.uid() 
              AND (
                  u.account_status = 'PENDING_ALUMNI_VERIFICATION'
                  OR (u.account_status = 'ACTIVE' AND u.is_active = TRUE)
              )
        )
    );

-- application-resumes Policies
CREATE POLICY "Allow applicant or opportunity reviewer read resume"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'application-resumes'
        AND (
            (
                app_internal.is_caller_active()
                AND (
                    (storage.foldername(name))[1] = auth.uid()::text
                    OR EXISTS (
                        SELECT 1 FROM public.job_applications ja
                        JOIN public.opportunities o ON o.id = ja.opportunity_id
                        WHERE ja.resume_storage_path = name
                          AND (
                              o.creator_id = auth.uid() 
                              OR (
                                  ja.reviewer_id IS NOT NULL 
                                  AND ja.reviewer_id = auth.uid()
                                  AND EXISTS (
                                      SELECT 1 FROM public.users u 
                                      WHERE u.id = auth.uid() 
                                        AND u.role IN ('ALUMNI', 'ADMIN')
                                        AND u.account_status = 'ACTIVE' 
                                        AND u.is_active = TRUE
                                  )
                              )
                          )
                    )
                    OR EXISTS (
                        SELECT 1 FROM public.referral_requests rr
                        WHERE rr.resume_storage_path = name
                          AND rr.alumni_id = auth.uid()
                    )
                )
            )
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

CREATE POLICY "Allow user upload own resume"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'application-resumes'
        AND (storage.foldername(name))[1] = auth.uid()::text
        AND app_internal.is_caller_active()
    );

CREATE POLICY "Allow user delete own resume"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'application-resumes'
        AND (storage.foldername(name))[1] = auth.uid()::text
        AND app_internal.is_caller_active()
    );

-- profile-avatars Policies
CREATE POLICY "Allow read profile avatars with consent or admin"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'profile-avatars'
        AND (
            (
                app_internal.is_caller_active()
                AND (
                    (storage.foldername(name))[1] = auth.uid()::text
                    OR EXISTS (
                        SELECT 1 FROM public.users u
                        WHERE u.id::text = (storage.foldername(name))[1]
                          AND u.account_status = 'ACTIVE'
                          AND u.is_active = TRUE
                          AND u.directory_visibility_consent = TRUE
                          AND app_internal.is_unblocked_with(auth.uid(), u.id) = TRUE
                    )
                )
            )
            OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        )
    );

CREATE POLICY "Allow user upload own avatar"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'profile-avatars'
        AND (storage.foldername(name))[1] = auth.uid()::text
        AND app_internal.is_caller_active()
    );

CREATE POLICY "Allow user update own avatar"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'profile-avatars'
        AND (storage.foldername(name))[1] = auth.uid()::text
        AND app_internal.is_caller_active()
    )
    WITH CHECK (
        bucket_id = 'profile-avatars'
        AND (storage.foldername(name))[1] = auth.uid()::text
        AND app_internal.is_caller_active()
    );

CREATE POLICY "Allow user delete own avatar"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'profile-avatars'
        AND (storage.foldername(name))[1] = auth.uid()::text
        AND app_internal.is_caller_active()
    );
