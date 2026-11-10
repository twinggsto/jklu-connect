# JKLU CONNECT — Architecture Deviation Register
**Milestone:** M1-B1  
**Architecture Baseline:** Phase 3 Implementation Plan v3.0.4  
**Date:** 2026-11-09  

This register documents explicit, authorized architectural refinements where the implemented PostgreSQL migration schema evolves from the initial conceptual design in `phase-2-database-design.md` to satisfy critical product, security, and lifecycle invariants mandated by Phase 3 v3.0.4 and the M1-B1 prompt.

---

## Deviation 1: Nullable `actor_id` in `administrative_audit_logs`

### 1. Original Phase 2 Definition (`phase-2-database-design.md` Section 3.7)
```sql
CREATE TABLE public.administrative_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    action_type VARCHAR(100) NOT NULL,
    target_entity VARCHAR(100) NOT NULL,
    target_id UUID NOT NULL,
    metadata JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 2. Implemented Definition (`20261109000008_governance_and_audit.sql`)
```sql
CREATE TABLE public.administrative_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    action_type VARCHAR(100) NOT NULL,
    target_entity VARCHAR(100) NOT NULL,
    target_id UUID,
    metadata JSONB DEFAULT '{}'::jsonb,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 3. Architectural Justification & Business Need
In Phase 3 v3.0.4 and M1-B1 Prompt Section 4.D, pre-approved synthetic demo Alumni personas are provisioned through trusted system operator scripts (`app_metadata: { is_demo_preapproved: 'true' }`). 
If `actor_id` were `NOT NULL REFERENCES public.users(id)`:
1. Automated database lifecycle triggers (`app_internal.process_user_email_confirmation`) cannot invent an artificial human actor or forge an identity.
2. The initial draft in Phase 3 inserted `actor_id = p_user_id` (the alumni user herself). The M1-B1 mandate explicitly prohibited this: *"Do not record the Alumni user as their own administrator or operator when the system activates a pre-approved demo persona. Represent trusted system provisioning accurately. If the current audit schema cannot represent a system-initiated action without inventing an actor identity, stop and report the schema issue instead of creating misleading audit records."*
3. Making `actor_id` nullable allows system actions to honestly record `actor_id = NULL` with provenance `{"system_action": true, "provenance": "OPERATOR_DEMO_PREAPPROVED"}` in `metadata`, while human administrator operations (e.g. `approve_alumni_verification`) strictly record `actor_id = auth.uid()`.

### 4. Affected Schema Objects, Triggers, Policies & Scripts
- **Triggers & Functions:**
  - `app_internal.process_user_email_confirmation(UUID)`: Inserts audit log with `actor_id = NULL` for demo alumni.
  - `public.approve_alumni_verification(UUID)`: Inserts audit log with `actor_id = auth.uid()` for human administrator approvals.
  - `public.get_user_contact_details(UUID)`: Inserts audit log with `actor_id = auth.uid()` for admin contact inspections.
  - `app_internal.prevent_audit_log_mutation()`: Enforces append-only immutability.
- **Indexes:**
  - `idx_audit_logs_actor` on `administrative_audit_logs(actor_id)`.
- **Scripts:**
  - `scripts/provision-local-personas.ts`: Provisions demo personas cleanly without actor identity spoofing.

---

## Deviation 2: Nullable `user_id` and Addition of `official_email` in `student_enrolments`

### 1. Original Phase 2 Definition (`phase-2-database-design.md` Section 3.2)
```sql
CREATE TABLE public.student_enrolments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    roll_number VARCHAR(50) NOT NULL,
    cohort_id UUID NOT NULL,
    programme_id UUID NOT NULL,
    current_semester INT NOT NULL CHECK (current_semester BETWEEN 1 AND 12),
    enrolment_status enrolment_status NOT NULL DEFAULT 'ENROLLED',
    is_institutionally_verified BOOLEAN NOT NULL DEFAULT FALSE,
    verified_by_admin_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    verified_at TIMESTAMPTZ,
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_enrolment_cohort_programme FOREIGN KEY (cohort_id, programme_id) 
        REFERENCES public.academic_cohorts(id, programme_id) ON DELETE RESTRICT
);
```

### 2. Implemented Definition (`20261109000003_identity_and_users.sql`)
```sql
CREATE TABLE public.student_enrolments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    official_email VARCHAR(255),
    roll_number VARCHAR(50) NOT NULL,
    cohort_id UUID NOT NULL,
    programme_id UUID NOT NULL,
    current_semester INT NOT NULL CHECK (current_semester BETWEEN 1 AND 12),
    enrolment_status enrolment_status NOT NULL DEFAULT 'ENROLLED',
    is_institutionally_verified BOOLEAN NOT NULL DEFAULT FALSE,
    verified_by_admin_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    verified_at TIMESTAMPTZ,
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_enrolment_cohort_programme FOREIGN KEY (cohort_id, programme_id) 
        REFERENCES public.academic_cohorts(id, programme_id) ON DELETE RESTRICT
);
```

### 3. Architectural Justification & Business Need
In Phase 3 v3.0.4 Section 6 (Milestone 1 Coherent Provisioning Sequence, Step 1), university student rosters are pre-seeded via `supabase/seed.sql` before student users sign up:
1. `seed.sql` inserts structural university data and unlinked student rosters with `user_id = NULL`. If `user_id` were `NOT NULL`, `seed.sql` could not load unlinked rosters without creating fake user accounts.
2. In Phase 3 v3.0.4 Section 7.2 and M1-B1 Prompt Section 3 Migration 11: *"Student role comes from trusted Auth metadata. Email confirmation alone does not prove enrolment. Roster matching determines activation. Unmatched students remain pending roster verification."*
3. Matching registering students against pre-loaded university rosters requires matching on institutional email: `SELECT * FROM public.student_enrolments WHERE official_email = v_auth_email AND user_id IS NULL;`.
4. Adding `official_email VARCHAR(255)` and making `user_id` nullable allows unlinked university rosters to exist in PostgreSQL, and enables atomic linking (`user_id = p_user_id`) upon email confirmation.

### 4. Affected Schema Objects, Triggers, Policies & Scripts
- **Triggers & Functions:**
  - `app_internal.process_user_email_confirmation(UUID)`: Executes roster matching query against `official_email` and atomically updates `user_id`.
- **Indexes:**
  - `idx_enrolments_email` on `student_enrolments(official_email)`.
  - `idx_enrolments_user` on `student_enrolments(user_id)`.
  - `uq_active_student_enrolment` on `student_enrolments(roll_number)`.
- **Policies:**
  - `student_enrolments` SELECT policy: `user_id = auth.uid() OR app_internal.is_admin(auth.uid())`.
- **Scripts:**
  - `supabase/seed.sql`: Inserts official roster entries with `user_id = NULL` and official university email addresses.

---

## Deviation 3: Direct Timestamp Columns and One-Sided GiST Exclusion Formula on `mentorship_sessions`

### 1. Original Phase 2 Definition (`phase-2-database-design.md` Section 3.5)
```sql
CREATE TABLE public.mentorship_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mentorship_request_id UUID REFERENCES public.mentorship_requests(id) ON DELETE RESTRICT,
    mentor_id UUID NOT NULL REFERENCES public.mentor_profiles(id) ON DELETE RESTRICT,
    student_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    scheduled_slot TSTZRANGE NOT NULL,
    buffered_slot TSTZRANGE NOT NULL,
    meeting_link VARCHAR(500),
    status session_status NOT NULL DEFAULT 'SCHEDULED',
    cancellation_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.mentorship_sessions ADD CONSTRAINT ex_no_overlapping_mentor_sessions 
    EXCLUDE USING gist (mentor_id WITH =, buffered_slot WITH &&) 
    WHERE (status IN ('SCHEDULED', 'IN_PROGRESS'));
```

### 2. Implemented Definition (`20261109000006_mentorship_engine.sql`)
```sql
CREATE TABLE public.mentorship_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mentorship_request_id UUID REFERENCES public.mentorship_requests(id) ON DELETE RESTRICT,
    mentor_id UUID NOT NULL REFERENCES public.mentor_profiles(id) ON DELETE RESTRICT,
    student_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    scheduled_start_at TIMESTAMPTZ NOT NULL,
    scheduled_end_at TIMESTAMPTZ NOT NULL,
    scheduled_slot TSTZRANGE,
    buffered_slot TSTZRANGE,
    meeting_link VARCHAR(500),
    status session_status NOT NULL DEFAULT 'SCHEDULED',
    cancellation_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_session_times CHECK (scheduled_start_at < scheduled_end_at)
);

ALTER TABLE public.mentorship_sessions ADD CONSTRAINT ex_no_overlapping_mentor_sessions 
    EXCLUDE USING gist (
        mentor_id WITH =, 
        tstzrange(scheduled_start_at, scheduled_end_at + interval '15 minutes', '[)') WITH &&
    ) 
    WHERE (status IN ('SCHEDULED', 'CONFIRMED', 'IN_PROGRESS'));

ALTER TABLE public.mentorship_sessions ADD CONSTRAINT ex_no_overlapping_student_sessions 
    EXCLUDE USING gist (
        student_id WITH =, 
        tstzrange(scheduled_start_at, scheduled_end_at, '[)') WITH &&
    ) 
    WHERE (status IN ('SCHEDULED', 'CONFIRMED', 'IN_PROGRESS'));
```

### 3. Architectural Justification & Business Need
1. Phase 3 Implementation Plan correction v3.0.2 and M1-B1 Prompt Section 3 Migration 6 identified that the original buffer formula expanded sessions symmetrically on both ends (`start - 15m, end + 15m`), creating an unintended 30-minute buffer and restricting student bookings across different mentors.
2. The corrected formula enforces an exact **one-sided post-session mentor buffer**: `[scheduled_start_at, scheduled_end_at + 15 minutes)`.
3. An independent **student non-overlap constraint** is enforced across mentors without buffer: `[scheduled_start_at, scheduled_end_at)`.
4. Adding `scheduled_start_at` and `scheduled_end_at` as explicit timestamp columns enables unambiguous duration enforcement (exactly 45 minutes) and advance notice validation (>= 24 hours) in `public.book_mentorship_session()`.
5. Trigger `app_internal.sync_mentorship_session_slots()` automatically synchronizes range columns `scheduled_slot` and `buffered_slot` for backward-compatible querying.

### 4. Affected Schema Objects, Triggers, Policies & Scripts
- **Triggers & Functions:**
  - `app_internal.sync_mentorship_session_slots()`: Populates range slots upon insert/update.
  - `public.book_mentorship_session(...)`: Validates 45-min duration, advance notice, row locks, and inserts timestamps.
- **Constraints:**
  - `ex_no_overlapping_mentor_sessions`: One-sided GiST exclusion constraint on mentor.
  - `ex_no_overlapping_student_sessions`: GiST exclusion constraint on student.
  - `chk_session_times`: Ensures `scheduled_start_at < scheduled_end_at`.
- **Scripts:**
  - `scripts/seed-dependent-data.ts`: Seeds sample session records using start/end timestamps.


---

## Deviation 4: Dedicated `referral_internal_notes` Table for Alumni Reviewer Privacy

### 1. Original Phase 2 Definition (`phase-2-database-design.md` Section 3.6)
```sql
CREATE TABLE public.referral_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE RESTRICT,
    student_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    alumni_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    resume_storage_path VARCHAR(500) NOT NULL,
    statement_of_purpose TEXT NOT NULL,
    status referral_status NOT NULL DEFAULT 'REQUESTED',
    alumni_internal_notes TEXT,
    responded_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 2. Flaw Identified in M1-B1 Security Audit
Placing `alumni_internal_notes` directly on `public.referral_requests` allows student applicants to read confidential reviewer evaluations by querying `SELECT * FROM public.referral_requests WHERE student_id = auth.uid()`. Furthermore, copying these internal notes into `referral_status_history.notes` leaked private comments to participants viewing their history.

### 3. Implemented Hardened Solution
1. **Dedicated Reviewer Table:** Established `public.referral_internal_notes` with strict RLS:
   ```sql
   CREATE TABLE public.referral_internal_notes (
       id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
       referral_id UUID NOT NULL REFERENCES public.referral_requests(id) ON DELETE CASCADE,
       author_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
       note_text TEXT NOT NULL,
       created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
   );
   ```
2. **Strict RLS Policy:** Only the authoring Alumni reviewer or an AAL2 Administrator can read or insert notes. Students have zero SELECT, INSERT, UPDATE, or DELETE access.
3. **Public Status Notes Separation:** On `referral_requests`, `public_response_note TEXT` was established for student-facing transition explanations. The transition trigger logs only `public_response_note` to `referral_status_history.notes`.

---

## Deviation 5: Profile Privacy Lockdown and Directory View Projection Architecture

### 1. Original Phase 2 Definition (`phase-2-database-design.md` Section 3.2)
```sql
CREATE POLICY "Allow users to read own profile or admin or active directory"
    ON public.users FOR SELECT
    TO authenticated
    USING (
        auth.uid() = id
        OR (app_internal.is_admin(auth.uid()) AND (auth.jwt()->>'aal' = 'aal2'))
        OR (account_status = 'ACTIVE' AND directory_visibility_consent = TRUE AND app_internal.is_unblocked_with(auth.uid(), id) = TRUE)
    );
```

### 2. Flaw Identified in M1-B1 Security Audit
Allowing directory queries directly on `public.users` enabled any authenticated user to execute `SELECT email, phone_number FROM public.users WHERE directory_visibility_consent = TRUE`, completely bypassing contact privacy settings and exposing raw personal contact information.

### 3. Implemented Hardened Solution
1. **Table-Level Direct SELECT Restricted:** On `public.users`, direct `SELECT` is restricted exclusively to the caller's own row (`auth.uid() = id AND account_status NOT IN ('SUSPENDED', 'DEACTIVATED')`) or an Administrator with AAL2 MFA. Direct table queries for other users' rows yield 0 rows.
2. **Column-Level UPDATE Privileges:** Direct `UPDATE` is revoked from `authenticated`, and granted strictly on non-protected profile attributes (`full_name`, `phone_number`, `bio`, `headline`, URLs, `timezone`, `directory_visibility_consent`, `contact_sharing_default`).
3. **Controlled Projection View:** Directory discovery is projected through `public.profile_directory_view` with `security_invoker = false`, projecting only approved non-sensitive columns (`id, full_name, role, headline, bio, avatar_storage_path, linkedin_url, github_url, portfolio_url, timezone, created_at, skills`) while omitting `email`, `phone_number`, and internal status fields.
4. **Audited Contact Access RPC:** Contact information is accessed solely through `public.get_user_contact_details(target_user_id)`, which audits access in `administrative_audit_logs` or verifies mutual connection and explicit consent in `contact_sharing_consents`.

---

## Deviation 6: Explicit Table UPDATE Privilege Revocation and Dedicated Session RPCs

### 1. Original Phase 2 Definition (`phase-2-database-design.md` Section 3.5)
```sql
CREATE POLICY "Allow participants update mentorship session"
    ON public.mentorship_sessions FOR UPDATE
    TO authenticated
    USING (student_id = auth.uid() OR mentor_id IN (SELECT id FROM mentor_profiles WHERE user_id = auth.uid()));
```

### 2. Flaw Identified in M1-B1 Security Audit
Broad table-level `UPDATE` privileges on `mentorship_sessions` permitted participants to modify session status directly (e.g. prematurely marking sessions `COMPLETED`, setting `NO_SHOW` without admin review, or skipping state transitions), tampering with audit histories and mentor metrics.

### 3. Implemented Hardened Solution
1. **Explicit Table UPDATE Revocation:** Executed `REVOKE UPDATE ON public.mentorship_sessions FROM authenticated;`.
2. **Column UPDATE Grant for Client Meeting Links:** Granted `GRANT UPDATE (meeting_link) ON public.mentorship_sessions TO authenticated;` allowing participants to share meeting links without mutating session state or timings.
3. **Dedicated SECURITY DEFINER RPCs:** All session status transitions are routed through audited, validated RPCs:
   - `public.cancel_mentorship_session(p_session_id UUID, p_reason TEXT)`: Enforces cancellation roles and mandatory reason if within 24 hours of start.
   - `public.complete_mentorship_session(p_session_id UUID)`: Forbids marking completed before `scheduled_end_at`; synchronizes parent request.
   - `public.confirm_mentorship_session(p_session_id UUID)`: Allows mentor or AAL2 Admin to confirm scheduled sessions.
   - `public.admin_override_session_status(p_session_id UUID, p_target_status session_status, p_reason TEXT)`: AAL2 Admin override with mandatory audit logging and reason.

---

## Deviation 7: Opportunity Moderation Separation, Attribution Anti-Spoofing, and Metadata Immutability

### 1. Original Phase 2 Definition (`phase-2-database-design.md` Section 3.6)
Original design permitted an opportunity to be inserted directly with caller-supplied status, and UPDATE moderation trigger only guarded status changes.

### 2. Flaw Identified in M1-B1 Security Audit
1. An Administrator creating an opportunity could supply `status = 'APPROVED_PUBLISHED'`, `approved_by_admin_id = auth.uid()`, and `approved_at = NOW()` on initial `INSERT`, completely bypassing moderation and self-approval restrictions.
2. On `UPDATE`, an Admin could attempt to attribute approval to a different Administrator or fabricate a historical approval timestamp.
3. Approval metadata could theoretically be mutated post-approval.

### 3. Implemented Hardened Solution
1. **Creation Guard Trigger (`trg_guard_opportunity_insert`):** All newly created opportunities must begin in `PENDING_APPROVAL` status, and must supply `NULL` for `approved_by_admin_id`, `approved_at`, and `rejection_reason`.
2. **Creator Self-Approval Prohibition:** Creators (including Administrator creators) can never approve or publish their own opportunities (`v_caller_uid = OLD.creator_id OR NEW.approved_by_admin_id = OLD.creator_id`). Moderation and publication require a separate Administrator with AAL2 MFA.
3. **Server-Enforced Attribution & Anti-Spoofing:** When an AAL2 Administrator approves an opportunity, the trigger rejects client-supplied attributions to another user (`NEW.approved_by_admin_id <> v_caller_uid`) and fabricated timestamps (`abs(extract(epoch from (NEW.approved_at - NOW()))) > 5`). The trigger authoritatively overwrites `approved_by_admin_id := v_caller_uid` and `approved_at := NOW()`.
4. **Approval Metadata Immutability:** Once approved, `approved_by_admin_id` and `approved_at` cannot be independently mutated.
5. **Rejection & Closing Workflows:** Preserves rejection workflow requiring $\ge 5$ characters reason and creator closing workflow for published opportunities.
6. **Hardened INSERT RLS Policy:** Enforces `status = 'PENDING_APPROVAL'` and `approved_by_admin_id IS NULL` on `WITH CHECK`.

---

## Deviation 8: Function Privilege Hardening, Public Schema Default Revocations, and Dual Default Privilege Architecture

### 1. Original Phase 2 / Interim Approach
Broad execution privileges (`GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA app_internal TO authenticated;`) and reliance on Supabase's default public schema grants were initially in place.

### 2. Flaw Identified in M1-B1 Security Audit
1. **Ineffectiveness of Schema-Specific Default Revocations on Global Defaults:** In PostgreSQL, all newly created functions automatically inherit `EXECUTE` granted to the pseudo-role `PUBLIC` from global catalog defaults. A schema-specific default revocation (`ALTER DEFAULT PRIVILEGES IN SCHEMA app_internal ...`) cannot remove privileges inherited from database-wide global defaults.
2. **Supabase Public Schema API Role Defaults:** Supabase's local template configuration/defaults grant API roles (`anon`, `authenticated`, `service_role`) direct execution privileges on new functions created in the `public` schema. Revoking `PUBLIC` alone does **NOT** remove these explicit schema-specific grants to `anon`, `authenticated`, or `service_role`.
3. **Public Trigger Function Exposure:** Trigger functions defined in the `public` schema (`handle_new_user`, `handle_auth_user_confirmed`, `guard_user_protected_columns`) could theoretically be invoked directly via RPC unless direct execution is explicitly revoked.

### 3. Implemented Hardened Solution
1. **Dual Default Privilege Revocation for Creator Role (`postgres`):**
   In Supabase local development and production migrations, all DDL migration scripts are applied by the superuser/migration owner role `postgres`. Two distinct default privilege statements are executed in `01_core_extensions.sql` and `11_auth_hooks_and_triggers.sql`:
   ```sql
   -- 1. Remove database-wide inherited PUBLIC execute privileges
   ALTER DEFAULT PRIVILEGES FOR ROLE postgres REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

   -- 2. Remove Supabase schema-specific public grants to API roles
   ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated, service_role;
   ```
2. **Explicit Revocations on Public Trigger Functions:**
   Direct execution on all 3 public trigger functions is explicitly revoked:
   ```sql
   REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated, service_role;
   REVOKE ALL ON FUNCTION public.handle_auth_user_confirmed() FROM PUBLIC, anon, authenticated, service_role;
   REVOKE ALL ON FUNCTION public.guard_user_protected_columns() FROM PUBLIC, anon, authenticated, service_role;
   ```
   PostgreSQL executes table triggers under trigger owner / system authority, preserving 100% of trigger-driven workflows.
3. **Preserved Explicit Client RPC Grants:**
   The 7 intended business RPCs (`get_user_contact_details`, `book_mentorship_session`, `cancel_mentorship_session`, `complete_mentorship_session`, `confirm_mentorship_session`, `admin_override_session_status`, `approve_alumni_verification`) retain explicit `GRANT EXECUTE ... TO authenticated;`. Direct execution from `service_role` is revoked (`REVOKE ... FROM PUBLIC, anon, service_role`) because each function requires an active user session (`auth.uid() IS NOT NULL`).
4. **Explicit Minimum Helper Grants in `app_internal`:**
   `authenticated` is granted `EXECUTE` strictly on the 3 RLS helper functions (`is_admin`, `is_unblocked_with`, `is_caller_active`). All 21 trigger functions in `app_internal` have direct execution revoked from `authenticated` and `service_role`.
5. **Removal of Blanket `service_role` Execution Grants:**
   The blanket statement `GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA app_internal TO service_role` has been completely eliminated. `service_role` possesses **0 execution privileges** across all functions in `app_internal`.
6. **Sensitive Lifecycle Function Lockdown:**
   Direct execution on `app_internal.process_user_email_confirmation(UUID)` is explicitly revoked from all API roles (`PUBLIC, anon, authenticated, service_role`) and retained strictly under `postgres` owner authority (`GRANT ... TO postgres`). Its trigger callers (`handle_new_user` and `handle_auth_user_confirmed`) execute via `SECURITY DEFINER` with `postgres` authority, eliminating any need for client or service role grants.
7. **PostgREST Isolation:**
   `app_internal` is excluded from PostgREST API schemas (`schemas = ["public", "graphql_public"]`).

