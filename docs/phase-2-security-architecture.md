# JKLU CONNECT — Security Architecture & Access Control
**Document Version:** 2.0.6  
**Status:** SUBMITTED FOR STAKEHOLDER APPROVAL  
**Product Baseline:** PRD Version 1.2.1 (`docs/phase-1-product-requirements.md`)  
**Project Classification:** Academic College Demonstration Prototype  
**Budget Constraint:** **Mandatory $0/Month Absolute Zero-Cost Architecture**  
**Author:** Principal Cloud Security Architect & PostgreSQL Security Reviewer  
**Date:** November 2026  

---

## 1. Security Architecture Principles

1. **Zero-Trust Defense-in-Depth:** Authentication does not equal authorization. Even authenticated users are subjected to kernel-level Row Level Security (RLS), column-level access controls, and procedural preconditions on every interaction.
2. **Fail-Closed by Default:** Every database table enforces `FORCE ROW LEVEL SECURITY`. If an RLS policy is missing, PostgreSQL defaults to denying access.
3. **Defense Against Client Tampering:** Client-supplied signup metadata (`raw_user_meta_data`) and public request parameters are never trusted for authorization. Privileged roles and provenance are provisioned exclusively through server-controlled administrative paths.
4. **Least-Privilege Column Visibility & Explicit Directory Opt-In:** Sensitive personal identifiable information (`email`, `phone_number`) is revoked at the column grant level from `authenticated` and `anon` roles on `public.users`. Public directory queries execute against a projection view (`profile_directory_view`) with `security_invoker = true`. `users.directory_visibility_consent` defaults strictly to `FALSE`.
5. **AAL2 Multi-Factor Mandatory for Administrators:** All administrative operations require Authenticator Assurance Level 2 (AAL2 / TOTP MFA).
6. **Zero Exposure of Private Data:** Storage buckets (`verification-documents`, `application-resumes`, `profile-avatars`) are strictly private and governed by Storage RLS. Direct public access is blocked.

---

## 2. Authentication Flow & Session Management

### 2.1 Browser Session Storage & PKCE Flow
The platform utilizes a **React 18 Single Page Application (SPA)** with Supabase Auth:
- **Protocol:** PKCE (Proof Key for Code Exchange) authentication flow.
- **Client Storage:** Supabase JavaScript client manages sessions in browser `localStorage`.
- **Token Lifecycle:** Short-lived access JWTs (60 minutes) signed with HMAC-SHA256, paired with revocable refresh tokens.
- **XSS Mitigations:** Strict Content Security Policy (CSP), React JSX auto-escaping, DOMPurify sanitization for rich text fields, and strict CORS policies.

```mermaid
sequenceDiagram
    autonumber
    participant User as Student / Alumni / Admin
    participant Browser as React SPA (Browser)
    participant GoTrue as Supabase Auth (GoTrue)
    participant DB as PostgreSQL (RLS / Auth Hook)

    User->>Browser: Enters credentials (Email / Password)
    Browser->>GoTrue: signInWithPassword(email, password) (PKCE)
    GoTrue->>GoTrue: Validate credentials & generate session
    GoTrue-->>Browser: Returns Access Token (JWT, 60m) & Refresh Token
    Browser->>Browser: Persist tokens in localStorage

    User->>Browser: Navigates to Directory
    Browser->>DB: GET /rest/v1/profile_directory_view (Bearer JWT)
    DB->>DB: Check JWT signature, expiry & AAL
    DB->>DB: Evaluate RLS & Column Grants
    DB-->>Browser: Returns filtered JSON directory data
```

### 2.2 Account Status Enforcement & Self-Service Exceptions
1. **Kernel-Level Account Status Defense:**
   Stateless access JWTs remain cryptographically valid until expiration (up to 60 minutes). Therefore, real-time revocation cannot rely on browser logout or token expiration alone. Immediate data-access denial is enforced directly at the PostgreSQL layer via `account_status = 'ACTIVE'` checks in RLS policies and procedures:
   ```sql
   CREATE OR REPLACE FUNCTION public.is_caller_active()
   RETURNS BOOLEAN
   LANGUAGE sql
   STABLE
   SECURITY DEFINER
   SET search_path = ''
   AS $$
       SELECT EXISTS (
           SELECT 1 FROM public.users 
           WHERE id = auth.uid() AND account_status = 'ACTIVE'
       );
   $$;

   REVOKE EXECUTE ON FUNCTION public.is_caller_active() FROM PUBLIC, anon;
   GRANT EXECUTE ON FUNCTION public.is_caller_active() TO authenticated;
   ```
   **Immediate Revocation Effect:** The millisecond an administrator transitions an account status to `SUSPENDED` or `DEACTIVATED`, every subsequent database query by that user to business ledgers is immediately rejected at the database level with empty sets or 403 Forbidden.

2. **Operations Blocked vs. Permitted for Inactive Accounts:**
   - **Blocked Operations:** Directory browsing, connection requests, mentorship booking, job applications, referral requests, profile edits, feedback submission.
   - **Permitted Self-Service Exceptions (Allowed for Inactive / Pending / Suspended Accounts):**
     1. Viewing own account status and core profile: `GET /users?id=eq.{auth.uid()}&select=id,full_name,email,role,account_status`.
     2. Self-service password recovery via `/auth/v1/recover`.
     3. Viewing administrative support contact details (`connect-support@jklu.edu.in`) on the application interface.
     4. For `PENDING_ALUMNI_VERIFICATION`: Viewing own submission status in `alumni_verifications` (`auth.uid() = user_id`).
     5. For `PENDING_ENROLMENT_VERIFICATION`: Viewing own linked enrolment record in `student_enrolments` (`auth.uid() = user_id`).

3. **Session Revocation Semantics:**
   When an administrator suspends an account, the administrative workflow revokes active refresh tokens in `auth.refresh_tokens`. When the client attempts background token refresh, GoTrue rejects the refresh, terminating the client session. During the remaining minutes of an already issued access JWT, the database `is_caller_active()` check completely blocks business data access.

### 2.3 Free-Tier Email Limitation & Demonstration Authentication Strategy
- **The Free Provider Reality:** Supabase Free plan default mailer (`noreply@mail.app.supabase.io`) is rate-limited to **2 emails per hour AND sends strictly to registered Supabase project team members**. Arbitrary student (`@jklu.edu.in`) or external alumni email addresses cannot receive emails from the default mailer. On a $0 budget without custom domain purchases or paid SMTP services, arbitrary live email verification cannot be supported on the hosted cloud environment.
- **The College Demonstration Strategy:**
  1. The platform is pre-seeded with **verified synthetic demo personas** (Students, Alumni Mentors, and Administrators) with `email_confirmed_at = NOW()` and pre-linked synthetic enrolments.
  2. For local developer testing of real email flows (signup verification, password reset), developers use **Mailpit** (included in the local Supabase CLI stack at `http://localhost:54324`), capturing 100% of outgoing emails locally without cost or rate limits.
  3. If a live student signup is demonstrated during college evaluation, the student registers with `@jklu.edu.in`. An administrator can review the student's ID and link an enrolment record via the admin console. **This administrative action verifies student enrolment/identity against registrar records, but is NOT misrepresented as verifying email mailbox ownership.**
  4. All functional demonstration alerts (mentorship requests, bookings, application decisions) are delivered via **in-app notifications**, operating reliably at $0 cost without external SMTP dependencies.

---

## 3. Trusted Signup Provenance & Lifecycle Triggers

### 3.1 Signup Provenance & Server-Side Role Provisioning
Client-supplied signup metadata (`raw_user_meta_data`) cannot be trusted for authorization. The architecture defines distinct provenance paths:

1. **Student Registration Path:**
   - User signs up via standard client calling `supabase.auth.signUp()`.
   - The `before-user-created` Auth Hook is strictly an **allow/deny hook**; it verifies that the email ends in `@jklu.edu.in`. It rejects non-matching emails with `400 Bad Request`. **The hook does NOT set `app_metadata`.**
   - The database trigger `AFTER INSERT ON auth.users` detects the institutional domain and provisions a provisional Student account in `public.users`:
     `role = 'STUDENT'`, `account_status = 'PENDING_EMAIL_VERIFICATION'`, and `directory_visibility_consent = FALSE`.
   - Client-supplied roles in `raw_user_meta_data` are completely ignored.
2. **Alumni Registration Path (Controlled Server-Side Onboarding):**
   - Alumni do not use the public student signup endpoint.
   - Alumni submit personal email, details, and Student ID scan to the dedicated serverless Edge Function `alumni-register`.
   - `alumni-register` validates file size ($\le 5$ MB), MIME type, computes SHA-256 hash server-side, checks for duplicate hashes in `alumni_verifications`, and calls Supabase Auth Admin API (`admin.createUser()`) using the service role with server-controlled `app_metadata: { role: 'ALUMNI' }`.
   - The database trigger recognizes the server-controlled `app_metadata` originating from the service role context and initializes `public.users.role = 'ALUMNI'`, `public.users.account_status = 'PENDING_ALUMNI_VERIFICATION'`, and `directory_visibility_consent = FALSE`.
   - Any public attempt to sign up with a personal email outside `alumni-register` is rejected by the `before-user-created` allow/deny hook.
3. **Admin Provisioning Path:**
   - Admin accounts are never created via web forms; provisioned exclusively via Supabase CLI / seed migrations with server-controlled `app_metadata: { role: 'ADMIN' }`.
   - The trigger initializes `role = 'ADMIN'`, `account_status = 'ACTIVE'`.
4. **Fail-Closed Default:**
   - Any signup failing to match verified provenance defaults to `account_status = 'SUSPENDED'` or raises an exception.
5. **Student Enrolment Handling for Prototype:**
   - Pre-seeded student demonstration accounts are created with **already linked synthetic enrolments** in `student_enrolments`.
   - The current `student_enrolments` schema requires a non-null `user_id` and does not support unlinked roster pre-matching by email prior to account creation. Live unlinked roster matching is explicitly **deferred** to post-MVP production.

---

## 4. Protected-Column Authorization & Escalation Prevention

Row Level Security controls row visibility, but least-privilege column grants and guard triggers prevent unauthorized column tampering:

```sql
-- 1. Restrict users table SELECT & UPDATE privileges
REVOKE ALL ON public.users FROM PUBLIC, authenticated, anon;

-- Grant safe SELECT only on public attributes
GRANT SELECT (
    id, full_name, role, headline, bio, avatar_storage_path, 
    linkedin_url, github_url, portfolio_url, timezone, created_at, 
    account_status, directory_visibility_consent
) ON public.users TO authenticated;
-- Note: SELECT on email and phone_number is NOT granted to authenticated!

-- Grant safe UPDATE only on user-editable fields
GRANT UPDATE (
    full_name, headline, bio, avatar_storage_path, 
    linkedin_url, github_url, portfolio_url, timezone, 
    directory_visibility_consent, contact_sharing_default
) ON public.users TO authenticated;
-- Note: role, account_status, and email updates are NOT granted to authenticated!

-- Helper to verify admin role (Hardened with fixed search_path and explicit privileges)
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.users WHERE id = user_id AND role = 'ADMIN'
    );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO authenticated;

-- Guard Trigger: Hard engine rejection if restricted columns are modified by non-service-role
-- Requires BOTH Administrator role AND AAL2 MFA for administrative column mutations
CREATE OR REPLACE FUNCTION public.guard_user_protected_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF (OLD.role <> NEW.role OR OLD.account_status <> NEW.account_status OR OLD.email <> NEW.email) THEN
        -- Allow internal DB maintenance or require authenticated caller to be verified Admin with AAL2
        IF current_user NOT IN ('postgres', 'service_role') THEN
            IF NOT (public.is_admin(auth.uid()) AND (auth.jwt() ->> 'aal' = 'aal2')) THEN
                RAISE EXCEPTION 'UNAUTHORIZED_COLUMN_MUTATION: Modifying role, status, or email requires verified Administrator privilege with AAL2 MFA.' 
                    USING ERRCODE = '42501';
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_user_columns
BEFORE UPDATE ON public.users
FOR EACH ROW EXECUTE FUNCTION public.guard_user_protected_columns();

-- 2. Restrict opportunities moderation column updates
REVOKE ALL ON public.opportunities FROM PUBLIC, authenticated, anon;
GRANT SELECT ON public.opportunities TO authenticated;
GRANT INSERT (
    title, organization, location, opportunity_type, description, 
    requirements, application_deadline, external_apply_url, 
    referral_available, max_referral_slots
) ON public.opportunities TO authenticated;
GRANT UPDATE (
    title, organization, location, opportunity_type, description, 
    requirements, application_deadline, external_apply_url, 
    referral_available, max_referral_slots
) ON public.opportunities TO authenticated;
-- status, approved_by_admin_id, and approved_at updates are REVOKED; modified strictly via RPCs!
```

### 4.1 System-Protected Column Inventory & Authorized Update Paths

| Protected Column | Owner Table | Direct UPDATE Granted to `authenticated`? | Authorized Update Mechanism |
| :--- | :--- | :---: | :--- |
| `role` | `users` | **NO** | `commit_completion_batch()` or `demote_alumni_to_student()` (Admin AAL2). |
| `account_status` | `users` | **NO** | DB triggers (email confirmation) or `moderate_user_status()` (Admin AAL2). |
| `email` | `users` | **NO** | `migrate_primary_login_email()` RPC with verification. |
| `is_primary_login` | `user_emails` | **NO** | `migrate_primary_login_email()` RPC exclusively. |
| `status` | `opportunities` | **NO** | `moderate_opportunity()` (Admin AAL2) or `resubmit_opportunity()` (Creator). |
| `approved_by_admin_id`, `approved_at` | `opportunities` | **NO** | `moderate_opportunity()` RPC (Admin AAL2). |
| `average_rating`, `total_reviews` | `mentor_profiles` | **NO** | Database trigger `trg_aggregate_mentor_feedback` on `session_feedback`. |
| `status`, `reviewer_id` | `job_applications` | **NO** | Opportunity creator/reviewer via `update_application_status()` RPC; applicant withdrawal via `withdraw_job_application()`. |
| `status` | `mentorship_requests` | **NO** | RPCs: `respond_to_mentorship_request()`, `book_mentorship_session()`, `cancel_mentorship_request()`. |
| `status` | `mentorship_sessions` | **NO** | RPCs: `book_mentorship_session()`, `cancel_mentorship_session()`, `complete_mentorship_session()`. |
| `status` | `referral_requests` | **NO** | RPCs: `request_job_referral()`, `update_referral_status()`. |

---

## 5. Comprehensive Table-by-Table Row Level Security (RLS) Matrix (34 Tables)

Every table in the database catalogue (34 tables) enforces Row Level Security (`FORCE ROW LEVEL SECURITY`). The projection view `profile_directory_view` and 3 storage buckets are documented separately.

| # | Table Name | SELECT (Read) Policy | INSERT (Create) Policy | UPDATE (Modify) Policy | DELETE (Remove) Policy |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **1** | `academic_institutes` | Public / Authenticated read. | Admin only (`aal2`). | Admin only (`aal2`). | Admin only (`aal2`). |
| **2** | `academic_programmes` | Public / Authenticated read. | Admin only (`aal2`). | Admin only (`aal2`). | Admin only (`aal2`). |
| **3** | `programme_versions` | Authenticated read. | Admin only (`aal2`). | Admin only (`aal2`). | Admin only (`aal2`). |
| **4** | `academic_cohorts` | Authenticated read. | Admin only (`aal2`). | Admin only (`aal2`). | Admin only (`aal2`). |
| **5** | `users` | Self (`auth.uid() = id`), Admin (`aal2`), or active directory members where `account_status = 'ACTIVE'` AND `directory_visibility_consent = TRUE` AND `is_unblocked_with(id) = TRUE`. | Trusted DB Trigger only. | Self (profile fields only via column grants). Admin (`aal2`). | Disallowed (soft-delete). |
| **6** | `user_emails` | Self (`auth.uid() = user_id`) or Admin (`aal2`). | Disallowed direct; managed via RPC. | Controlled RPC only. Direct UPDATE revoked. | Disallowed for institutional; allowed for secondary. |
| **7** | `student_enrolments` | Self (`auth.uid() = user_id`) or Admin (`aal2`). | Admin batch ingestion RPC only. | Admin only (`aal2`). | Disallowed. |
| **8** | `alumni_verifications` | Self (`auth.uid() = user_id`) or Admin (`aal2`). | Self during onboarding (`status = 'SUBMITTED'`). | Admin only (`aal2`) via approval RPC. | Disallowed (audit trail). |
| **9** | `completion_import_batches` | Admin only (`aal2`). | Admin only (`aal2`). | Admin only (`aal2`). | Disallowed once committed. |
| **10**| `completion_staged_records` | Admin only (`aal2`). | Edge Function staging worker. | Admin only (`aal2`). | Admin only (`aal2`). |
| **11**| `completion_records` | Admin (`aal2`) or linked Self. | Commit batch RPC only. | Admin only (`aal2`). | Disallowed (audit trail). |
| **12**| `lifecycle_transition_events`| Self (`auth.uid() = user_id`) or Admin (`aal2`). | Trusted DB triggers / RPCs only. | **REVOKED (Append-Only)** | **REVOKED (Append-Only)** |
| **13**| `domains` | Authenticated read (`is_caller_active() = TRUE`). | Admin only (`aal2`). | Admin only (`aal2`). | Admin only (`aal2`). |
| **14**| `skills` | Authenticated read (`is_caller_active() = TRUE`). | Admin only (`aal2`). | Admin only (`aal2`). | Admin only (`aal2`). |
| **15**| `profile_skills` | Authenticated read. | Self (`auth.uid() = user_id AND is_caller_active() = TRUE`). | Self (`auth.uid() = user_id`). | Self (`auth.uid() = user_id`). |
| **16**| `connection_requests` | Sender or Recipient (`auth.uid() IN (sender, recipient)`). | Sender (`auth.uid() = sender_id` AND `is_caller_active() = TRUE` AND `is_unblocked_with(recipient_id)`). | Recipient can accept/decline. | Sender can cancel pending. |
| **17**| `connections` | Connected participants (`auth.uid() IN (u1, u2)`). | Connection response RPC only. | Disallowed. | Either user can disconnect. |
| **18**| `user_blocks` | Blocker (`auth.uid() = blocker_id`). | Blocker (`auth.uid() = blocker_id`). | Disallowed. | Blocker can unblock. |
| **19**| `contact_sharing_consents` | Grantor or Grantee. | Grantor (`auth.uid() = grantor_user_id AND is_caller_active() = TRUE`). | Grantor can toggle share flags. | Grantor can revoke consent. |
| **20**| `mentor_profiles` | Authenticated read if accepting. | Self (`auth.uid() = user_id AND role = 'ALUMNI' AND is_caller_active() = TRUE`). | Self can update bio/slots. Ratings updated by trigger. | Self or Admin. |
| **21**| `mentor_availabilities` | Authenticated read. | Self (`auth.uid() = mentor_id AND is_caller_active() = TRUE`). | Self (`auth.uid() = mentor_id`). | Self (`auth.uid() = mentor_id`). |
| **22**| `mentorship_requests` | Student or Mentor (`auth.uid() IN (student, mentor)`). | Student (`auth.uid() = student_id AND role = 'STUDENT' AND is_caller_active() = TRUE`). | Mentor can accept/decline/propose alt. | Student can cancel pending. |
| **23**| `mentorship_sessions` | Participants or Admin (`aal2`). | `book_mentorship_session()` RPC only. | Participants can cancel (reason required if <24h). | Disallowed. |
| **24**| `session_status_history` | Participants or Admin (`aal2`). | Trusted triggers / RPCs only. | **REVOKED (Append-Only)** | **REVOKED (Append-Only)** |
| **25**| `session_feedback` | Public if `is_public = TRUE`; Participants & Admin. | Student (`auth.uid() = student_id` & session `COMPLETED` & `is_caller_active() = TRUE`). | Disallowed once submitted. | Admin only (`aal2`). |
| **26**| `opportunities` | Authenticated read if `APPROVED_PUBLISHED` (`is_caller_active() = TRUE`); Creator & Admin. | Alumni / Admin (`status` defaults to `PENDING_APPROVAL`). | Creator (content fields via column grant). Admin (moderation status). | Creator & Admin. |
| **27**| `job_applications` | Applicant (`auth.uid() = applicant_id`), Creator, Reviewer (`reviewer_id`). | Student or Alumni (`role IN ('STUDENT', 'ALUMNI') AND is_caller_active() = TRUE`). | Creator/Reviewer (review status). Applicant (withdraw). | Applicant can withdraw. |
| **28**| `referral_requests` | Student or Alumni Reviewer. | Student (`auth.uid() = student_id AND is_caller_active() = TRUE`). | Alumni Reviewer can update status. | Student can withdraw. |
| **29**| `referral_status_history` | Student, Alumni Reviewer, or Admin. | Trusted triggers / RPCs only. | **REVOKED (Append-Only)** | **REVOKED (Append-Only)** |
| **30**| `administrative_audit_logs` | Admin only (`aal2`). | Triggers / Privileged RPCs only. | **REVOKED (Append-Only)** | **REVOKED (Append-Only)** |
| **31**| `reports` | Reporter (`auth.uid() = reporter_id`) or Admin (`aal2`). | Authenticated user (`auth.uid() = reporter_id AND is_caller_active() = TRUE`). | Admin only (`aal2`). | Disallowed. |
| **32**| `moderation_actions` | Admin only (`aal2`). | Admin only (`aal2`). | **REVOKED (Append-Only)** | **REVOKED (Append-Only)** |
| **33**| `notifications` | Recipient (`auth.uid() = user_id`). | Trusted system triggers / RPCs only. | Recipient (`is_read` toggle only). | Recipient. |
| **34**| `notification_outbox` | Admin only (`aal2`). | System triggers only. | Outbox worker (`service_role`). | Outbox cleaner (`service_role`). |

---

## 6. Directory & Object Storage Privacy Controls (3 Buckets)

### 6.1 Controlled Profile Avatar Privacy
- The `profile-avatars` bucket is **private**. It does not expose direct public image URLs.
- Storage RLS Policy: An avatar is readable if the owning user has `directory_visibility_consent = TRUE` and `account_status = 'ACTIVE'`, or if the caller is the owner (`auth.uid()`) or Admin.
- The directory projection view provides `avatar_storage_path`. Clients request transient pre-signed URLs ($\le 120$ minutes). Direct scraping of opted-out users' avatars returns `403 Forbidden`.

### 6.2 Storage Bucket Policy & Retention Summary

| Bucket Name | Access Model | Max Size | Allowed MIME Types | Storage RLS Read Policy | Storage RLS Write Policy | Retention & Purging Rule |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| **`verification-documents`** | **Strictly Private** | 5 MB | `application/pdf`, `image/jpeg`, `image/png` | **Admin only (`aal2`).** Users cannot read raw files directly once uploaded. | **Signed Upload Token:** Time-limited upload token issued for alumni registration. | **Hard purged after 90 days** post-review. SHA-256 hash retained permanently in DB to detect duplicate re-submissions. |
| **`application-resumes`** | **Strictly Private** | **2 MB** (PRD Limit) | `application/pdf` | **Applicant, Opportunity Creator, & Assigned Reviewer (`reviewer_id`).** | **Owner (Student/Alumni):** Uploading to `{user_id}/*`. | Auto-purged **180 days** after job deadline expires. |
| **`profile-avatars`** | **Private Storage / Consent-Gated** | **500 KB** | `image/jpeg`, `image/png`, `image/webp` | **Gated by `directory_visibility_consent = TRUE`** and Active status. Signed URLs $\le 120$m. | **Owner:** `auth.uid()::text = (storage.foldername(name))[1]`. | Overwritten upon user update; deleted upon account withdrawal. |

---

## 7. Audit Trail Immutability & Anti-Tampering Defenses

1. **Operational Role Revocation:** `REVOKE UPDATE, DELETE ON public.administrative_audit_logs FROM PUBLIC, authenticated, anon;`
2. **PostgreSQL Guard Trigger:**
   ```sql
   CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
   RETURNS TRIGGER
   LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = ''
   AS $$
   BEGIN
       RAISE EXCEPTION 'AUDIT_IMMUTABILITY_VIOLATION: Audit logs are append-only.' USING ERRCODE = '42501';
   END;
   $$;

   CREATE TRIGGER trg_audit_immutable
   BEFORE UPDATE OR DELETE ON public.administrative_audit_logs
   FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_log_mutation();
   ```
3. **Local Encrypted Archival:** To preserve tamper-evident compliance at zero recurring cost, manual database dumps exported locally via Supabase CLI v3 (`supabase db dump --remote`) are cryptographically hashed (SHA-256) and archived offline.

---

## 8. Comprehensive Threat Model (17 Attack Vectors)

| # | Threat Scenario | Likelihood | Impact | Attack Surface | Architecture Mitigation Strategy | Planned Verification Strategy |
| :-: | :--- | :-: | :-: | :--- | :--- | :--- |
| **1** | **Account Impersonation** | Low | High | Auth API / Session tokens. | Short-lived JWTs (60 min), PKCE auth flow, pre-seeded demo personas. | Vitest auth test: unconfirmed email cannot fetch protected user records. |
| **2** | **Student Role Self-Escalation** | Medium | Critical | Profile update payload. | `raw_user_meta_data` ignored. Column grants and guard trigger block updates to `role` or `account_status`. | RLS test: authenticated student issues `PATCH /users` with `role: ADMIN` $\rightarrow$ 403 Forbidden. |
| **3** | **Alumni Verification Fraud** | Medium | High | Alumni registration upload. | Server-side SHA-256 hash calculation; mandatory admin vetting queue with 15-min signed URLs. SHA-256 hash prevents reuse of duplicate scanned files. | Upload identical ID card across two accounts $\rightarrow$ collision detected. |
| **4** | **Admin Account Compromise** | Low | Critical | Admin login endpoint. | Zero public admin signup. Strict TOTP MFA required. Administrative RPCs enforce `aal2`. | Attempt admin RPC with `aal1` token $\rightarrow$ error `AAL2_MFA_REQUIRED`. |
| **5** | **MFA Bypass** | Low | Critical | PostgREST / RPC endpoints. | Database functions check `role = 'ADMIN'` and `auth.jwt() ->> 'aal' = 'aal2'`. Bypassing UI still triggers database-level rejection. | Invoke `commit_completion_batch()` without AAL2 $\rightarrow$ rollback. |
| **6** | **Student ID Card Exposure** | Low | Critical | Storage bucket URLs. | Bucket is `public = false`. Storage RLS checks `aal2` Admin claim. No direct public download endpoints exist. | Curl private storage path without signed auth header $\rightarrow$ 403 Forbidden. |
| **7** | **CV / Resume Exposure** | Medium | High | Storage bucket URLs. | Bucket is `public = false`. RLS restricts read to applicant, creator, and assigned `reviewer_id`. | Unauthorized student requests signed URL for peer's resume $\rightarrow$ 403 Forbidden. |
| **8** | **Cross-Site Scripting (XSS)** | Medium | High | Bio, notes, message inputs. | Strict CSP headers, React JSX auto-escaping, DOMPurify sanitization. | Inject `<script>alert(1)</script>` into bio $\rightarrow$ rendered as harmless text literal. |
| **9** | **Cross-Site Request Forgery** | Low | Medium | PostgREST / RPC endpoints. | Supabase client uses Bearer tokens in headers, immune to ambient cookie forwarding. | Cross-origin form submission test $\rightarrow$ rejected due to missing Authorization header. |
| **10**| **SQL Injection (SQLi)** | Low | Critical | Directory search, filter queries. | PostgREST compiles queries into parameterized SQL. RPCs use typed `PL/pgSQL` variables. | Input `' OR 1=1; --` in directory search $\rightarrow$ exact string match, no syntax exception. |
| **11**| **Broken Object-Level Auth (BOLA)** | Medium | High | Requests, applications. | PostgreSQL RLS explicitly tests `auth.uid() = applicant_id` or reviewer ID on every row. | Query another user's mentorship request ID $\rightarrow$ returns empty array `[]`. |
| **12**| **RLS Misconfiguration / Leak** | Low | Critical | New tables or altered policies. | Every migration includes `FORCE ROW LEVEL SECURITY`. Automated `pgTAP` tests run on CI. | Automated CI suite scans `pg_tables` verifying `rowsecurity = true` on 100% of tables. |
| **13**| **Referral Spam & Re-Application Bypass** | High | Medium | Referral request API. | Database unique index `uq_active_referral_per_student_opp` locks 1 active referral per opportunity and permanently locks successful hires. Row-level lock on `opportunities` enforces `max_referral_slots`. | Student submits second referral after being hired $\rightarrow$ 409 Conflict. |
| **14**| **Connection Abuse & Stalking** | Medium | Medium | Connection request API. | Partial unique index limits pending requests to 1. Scoped `is_unblocked_with()` hides blocker from directory and views bidirectionally without leaking third-party blocks. | Block user $\rightarrow$ verify blocked user cannot view profile or send requests. |
| **15**| **Concurrent Mentorship Race (Mentor & Student)** | High | High | Mentorship booking RPC. | Dual PostgreSQL `tstzrange` GiST exclusion constraints (`buffered_slot` for mentor buffer, `scheduled_slot` for student non-overlap). | Concurrent script attempts booking overlapping slots across mentors within 10ms $\rightarrow$ 1 succeeds, 1 receives 409. |
| **16**| **Duplicate Job Application** | Medium | Low | Job application endpoint. | Active application partial unique index `uq_active_application_per_user_opp`. | Submitting duplicate active application $\rightarrow$ throws unique constraint violation. |
| **17**| **Audit Log Tampering / Leak** | Low | Critical | Database connection / Vault. | `UPDATE` and `DELETE` revoked; guard triggers. Local offline encrypted archival. | Attempt `DELETE FROM administrative_audit_logs` $\rightarrow$ permission denied. |

---

## 9. Verification & Hosted Smoke Test Mandate

- **Local/Cloud Environment Fidelity:** While the local Docker environment provides high developmental fidelity, runtime differences exist between local Docker and hosted Supabase Free (including team-only email delivery restrictions, 95% physical disk safeguard, and Edge Function cold-start latency).
- **Mandatory Pre-Demonstration Smoke Test:** A formal hosted smoke test must be conducted on the cloud environment prior to evaluator presentations, validating unpaused database state, RLS enforcement, and Edge Function execution.
