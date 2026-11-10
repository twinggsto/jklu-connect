# JKLU CONNECT — Milestone 1-B2 Test Results & Coverage Matrix

## Final Milestone Status Notice

```
M1-B2 — SUBMITTED FOR FINAL INDEPENDENT REVIEW; M1-B3 NOT STARTED
```

---

## 1. Test Execution Summary

Dynamic automated verification was performed across four testing tiers against the local PostgreSQL 17.11 instance on bridge network `jklu-connect-local`:

1. **pgTAP Database Test Suites:**
   - **Total Test Files (Suites):** 19
   - **Total Assertions Run:** 188
   - **Assertions Passed:** 188 (100% of executed assertions)
   - **Assertions Failed:** 0
   - **Assertions Skipped:** 0
   - **Overall Test Result:** `PASS`
   - **Transaction Isolation:** All tests run inside rollback transactions (`BEGIN; ... ROLLBACK;`).

2. **Storage Authorization Suite ([storage_auth_suite.ps1](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/supabase/tests/storage_auth_suite.ps1)):**
   - **Total Test Groups:** 7 functional groups + 1 cleanup verification group (10 individual assertions).
   - **Status:** 100% Passed (All HTTP 200 and HTTP 400 assertions strictly verified).
   - **Scope:** Verifies own upload, cross-user upload denial, owner read, cross-user read denial, suspended user denial on their own avatar, onboarding upload exception, assigned reviewer resume download, and targeted non-destructive cleanup.

3. **Mentorship Concurrency Suite ([concurrency_test.ps1](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/supabase/tests/concurrency_test.ps1)):**
   - **Total Test Groups:** 4 concurrency groups (6 individual assertions).
   - **Status:** 100% Passed.
   - **Scope:** Verifies GiST exclusion races, 15-minute mentor buffer bypass prevention, exact boundary acceptance, and cross-mentor student non-overlap.

4. **Authentication Lifecycle Suite ([auth_lifecycle_suite.ps1](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/supabase/tests/auth_lifecycle_suite.ps1)):**
   - **Total Test Groups:** 4 lifecycle groups + 1 cleanup verification group (7 individual assertions).
   - **Status:** 100% Passed.
   - **Scope:** Verifies weak password rejection (HTTP 422), malformed email rejection (HTTP 400), client role privilege escalation defeat (HTTP 200 signup, DB trigger assigns `STUDENT`), institutional student roster linking and auto-activation (`ACTIVE`, `is_active = TRUE`), and targeted cleanup.

---

## 2. Dynamic pgTAP Test File Inventory (19 Suites / 188 Assertions)

| Test File | Focus Area | Assertions | Result | Key Invariants Verified |
| :--- | :--- | :-: | :-: | :--- |
| `00_sanity.sql` | pgTAP harness integrity | 1 | PASS | Basic runner functionality |
| `01_schema_extensions.test.sql` | Extensions & schemas | 10 | PASS | `uuid-ossp`, `pgcrypto`, `btree_gist`, schemas `public`/`app_internal`, `search_path=""` |
| `02_academic_hierarchy.test.sql` | Academic tables & PKs | 10 | PASS | Institutes, programmes, versions, cohorts, enrolments |
| `03_identity_and_users.test.sql` | User schema & RLS | 8 | PASS | 18 columns, `users_pkey`, `users_id_fkey` on `auth.users(id)`, forced RLS |
| `04_lifecycle_and_verification.test.sql`| Lifecycle & completion | 10 | PASS | Verifications, completion records, batches, staged records, transitions |
| `05_directory_and_networking.test.sql` | Directory & networking | 12 | PASS | Connections, requests, consents, blocks, skills, composite PKs |
| `06_database_privileges.test.sql` | Schema & function ACLs | 10 | PASS | Authenticated RLS helpers, zero internal triggers for anon/service_role |
| `07_migration_application_integrity.test.sql` | Migration state | 13 | PASS | Exact 11 applied versions in chronological order, 35 tables, 1 view, 3 storage buckets |
| `08_mentorship_exclusion_regression.test.sql` | Mentorship engine regression | 13 | PASS | Dual GiST exclusion constraints (`buffered_slot WITH &&`, `scheduled_slot WITH &&`), 15-min mentor buffer, student non-overlap without buffer, schedule immutability (`42501`), meeting_link update |
| `09_opportunities_and_moderation.test.sql` | Opportunity moderation | 17 | PASS | Initial `PENDING_APPROVAL`, creation guard (`P0003`), creator self-approval prohibited (`42501`), AAL2 admin approval attribution & database timestamp assertion (`approved_at IS NOT NULL`), `REJECTED` and `CHANGES_REQUESTED` transitions with reason validation, approval metadata clearing, student moderation denial (`42501`), non-AAL2 denial (`42501`), creator deletion |
| `10_referrals_and_invariants.test.sql` | Referral lifecycle | 10 | PASS | Initial `REQUESTED`, single active referral uniqueness (`23505`), resume storage path validation, progression to `EMPLOYER_ACCEPTED`, permanent lock (`55000`), terminal `HIRED` (`55000`), status history audit |
| `11_mentorship_engine_invariants.test.sql` | Mentorship requests | 8 | PASS | Initial `PENDING`, single active request uniqueness (`23505`), duration check (2-12 weeks), creation guard (`P0003`), mentor acceptance |
| `12_session_feedback_and_ratings.test.sql` | Session feedback & ratings | 10 | PASS | Feedback on completed sessions, rating check (1-5), direct rating mutation prohibited (`42501`), automatic rating rollup calculation on INSERT and reset on DELETE |
| `13_audit_and_security_controls.test.sql` | Administrative audit logs | 6 | PASS | Append-only immutability, UPDATE blocked (`55000`), DELETE blocked (`55000`), forced RLS |
| `14_storage_buckets_and_rls.test.sql` | Storage buckets & policies | 8 | PASS | Buckets `profile-avatars`, `verification-documents`, `application-resumes` all private (`public = false`), size limits (500KB, 5MB, 2MB), MIME types, 9 storage RLS policies |
| `15_auth_hooks_and_triggers.test.sql` | Auth hooks & lifecycle triggers | 8 | PASS | `handle_new_user`, `handle_auth_user_confirmed`, `process_user_email_confirmation`, `guard_user_protected_columns`, `SECURITY DEFINER` with empty search path |
| `16_full_privilege_inventory.test.sql` | Schema function privileges | 8 | PASS | Complete audit of all 25 `app_internal` functions across `anon`, `authenticated`, `service_role`, `postgres` |
| `17_genuine_rls_cross_user_isolation.test.sql` | Cross-user runtime RLS | 18 | PASS | Executed under `SET LOCAL ROLE authenticated` and `anon`; verifies owner access, cross-user isolation, suspended user denial, and admin AAL1 vs AAL2 access |
| `18_genuine_rls_mentorship_opportunities.test.sql`| Mentorship & opportunity RLS | 8 | PASS | Executed under `SET LOCAL ROLE authenticated`; verifies cross-user session read/update isolation and opportunity creation role checks |

---

## 3. RLS Policy Coverage Matrix: Catalog vs. Genuine Runtime Verification

The matrix below explicitly distinguishes between static catalog inspection (`pg_policies`) and genuine dynamic runtime execution under target roles (`SET LOCAL ROLE authenticated` / `anon` or authenticated HTTP API calls):

| Table Name | Policy Name | Command | Target Role | Verification Level | Runtime Test Reference |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `public.users` | `Allow users read own profile or admin` | SELECT | `authenticated` | **DYNAMIC RUNTIME** | `17_genuine_rls_cross_user_isolation.test.sql` |
| `public.users` | `Allow active users update own profile fields or admin` | UPDATE | `authenticated` | **DYNAMIC RUNTIME** | `17_genuine_rls_cross_user_isolation.test.sql` |
| `public.academic_institutes` | Public read institutes | SELECT | `anon`, `authenticated` | **DYNAMIC RUNTIME** | `02_academic_hierarchy.test.sql` |
| `public.academic_programmes` | Public read programmes | SELECT | `anon`, `authenticated` | **DYNAMIC RUNTIME** | `02_academic_hierarchy.test.sql` |
| `public.programme_versions` | Public read versions | SELECT | `anon`, `authenticated` | **DYNAMIC RUNTIME** | `02_academic_hierarchy.test.sql` |
| `public.academic_cohorts` | Public read cohorts | SELECT | `anon`, `authenticated` | **DYNAMIC RUNTIME** | `02_academic_hierarchy.test.sql` |
| `public.student_enrolments` | Read student enrolments | SELECT | `authenticated` | **DYNAMIC RUNTIME** | `17_genuine_rls_cross_user_isolation.test.sql` |
| `public.alumni_verifications` | Read verification requests | SELECT | `authenticated` | Catalog Inspected | `04_lifecycle_and_verification.test.sql` |
| `public.alumni_verifications` | Insert verification request | INSERT | `authenticated` | Catalog Inspected | `04_lifecycle_and_verification.test.sql` |
| `public.completion_records` | Read completion records | SELECT | `authenticated` | Catalog Inspected | `04_lifecycle_and_verification.test.sql` |
| `public.completion_import_batches` | Admin completion batches | ALL | `authenticated` | Catalog Inspected | `04_lifecycle_and_verification.test.sql` |
| `public.connections` | Read connections | SELECT | `authenticated` | **DYNAMIC RUNTIME** | `17_genuine_rls_cross_user_isolation.test.sql` |
| `public.connection_requests` | Read connection requests | SELECT | `authenticated` | **DYNAMIC RUNTIME** | `17_genuine_rls_cross_user_isolation.test.sql` |
| `public.connection_requests` | Send connection request | INSERT | `authenticated` | **DYNAMIC RUNTIME** | `17_genuine_rls_cross_user_isolation.test.sql` |
| `public.contact_sharing_consents` | Read contact consents | SELECT | `authenticated` | **DYNAMIC RUNTIME** | `17_genuine_rls_cross_user_isolation.test.sql` |
| `public.user_blocks` | Manage user blocks | ALL | `authenticated` | **DYNAMIC RUNTIME** | `17_genuine_rls_cross_user_isolation.test.sql` |
| `public.skills` | Read skills directory | SELECT | `authenticated` | Catalog Inspected | `05_directory_and_networking.test.sql` |
| `public.profile_skills` | Manage profile skills | ALL | `authenticated` | Catalog Inspected | `05_directory_and_networking.test.sql` |
| `public.mentor_profiles` | Allow active authenticated read mentor_profiles | SELECT | `authenticated` | **DYNAMIC RUNTIME** | `18_genuine_rls_mentorship_opportunities.test.sql` |
| `public.mentor_profiles` | Allow alumni insert own mentor_profile | INSERT | `authenticated` | **DYNAMIC RUNTIME** | `18_genuine_rls_mentorship_opportunities.test.sql` |
| `public.mentor_profiles` | Allow alumni update own mentor_profile | UPDATE | `authenticated` | Catalog Inspected | `11_mentorship_engine_invariants.test.sql` |
| `public.mentorship_requests` | Allow active participants read mentorship_requests | SELECT | `authenticated` | Catalog Inspected | `11_mentorship_engine_invariants.test.sql` |
| `public.mentorship_requests` | Allow active student insert mentorship_requests | INSERT | `authenticated` | Catalog Inspected | `11_mentorship_engine_invariants.test.sql` |
| `public.mentorship_requests` | Allow active participants update mentorship_requests | UPDATE | `authenticated` | Catalog Inspected | `11_mentorship_engine_invariants.test.sql` |
| `public.mentorship_requests` | Allow active student cancel pending mentorship_requests | DELETE | `authenticated` | Catalog Inspected | `11_mentorship_engine_invariants.test.sql` |
| `public.mentorship_sessions` | Allow active participants read mentorship_sessions | SELECT | `authenticated` | **DYNAMIC RUNTIME** | `18_genuine_rls_mentorship_opportunities.test.sql` |
| `public.mentorship_sessions` | Allow active participants update session meeting link | UPDATE | `authenticated` | **DYNAMIC RUNTIME** | `18_genuine_rls_mentorship_opportunities.test.sql` |
| `public.session_feedback` | Allow active student insert session_feedback | INSERT | `authenticated` | Catalog Inspected | `12_session_feedback_and_ratings.test.sql` |
| `public.session_feedback` | Allow active users read session_feedback | SELECT | `authenticated` | Catalog Inspected | `12_session_feedback_and_ratings.test.sql` |
| `public.opportunities` | Allow active alumni or admin create opportunities | INSERT | `authenticated` | **DYNAMIC RUNTIME** | `18_genuine_rls_mentorship_opportunities.test.sql` |
| `public.opportunities` | Allow active authenticated users read published opportunities | SELECT | `authenticated` | **DYNAMIC RUNTIME** | `18_genuine_rls_mentorship_opportunities.test.sql` |
| `public.opportunities` | Allow active creator or admin update opportunities | UPDATE | `authenticated` | **DYNAMIC RUNTIME** | `09_opportunities_and_moderation.test.sql` |
| `public.opportunities` | Allow active creator or admin delete opportunities | DELETE | `authenticated` | **DYNAMIC RUNTIME** | `09_opportunities_and_moderation.test.sql` |
| `public.referral_requests` | Allow active student create referral request | INSERT | `authenticated` | Catalog Inspected | `10_referrals_and_invariants.test.sql` |
| `public.referral_requests` | Allow active student or alumni reviewer read referral requests | SELECT | `authenticated` | Catalog Inspected | `10_referrals_and_invariants.test.sql` |
| `public.referral_requests` | Allow active alumni reviewer or student update referral request | UPDATE | `authenticated` | Catalog Inspected | `10_referrals_and_invariants.test.sql` |
| `public.administrative_audit_logs` | Allow admin read audit logs | SELECT | `authenticated` | **DYNAMIC RUNTIME** | `17_genuine_rls_cross_user_isolation.test.sql` |
| `storage.objects` (avatars) | Allow read profile avatars with consent or admin | SELECT | `authenticated` | **DYNAMIC RUNTIME** | `storage_auth_suite.ps1` (HTTP API) |
| `storage.objects` (avatars) | Allow user upload own avatar | INSERT | `authenticated` | **DYNAMIC RUNTIME** | `storage_auth_suite.ps1` (HTTP API) |
| `storage.objects` (verification) | Allow applicant upload own verification document | INSERT | `authenticated` | **DYNAMIC RUNTIME** | `storage_auth_suite.ps1` (HTTP API) |
| `storage.objects` (resumes) | Allow applicant or opportunity reviewer read resume | SELECT | `authenticated` | **DYNAMIC RUNTIME** | `storage_auth_suite.ps1` (HTTP API) |
| `storage.objects` (resumes) | Allow user upload own resume | INSERT | `authenticated` | **DYNAMIC RUNTIME** | `storage_auth_suite.ps1` (HTTP API) |

---

## 4. Full Privilege Inventory of `app_internal` Schema

Inspecting all 25 internal functions across PostgreSQL roles:

```sql
SELECT routine_name, grantee, privilege_type 
FROM information_schema.routine_privileges 
WHERE routine_schema = 'app_internal';
```

- **`anon`:** 0 execute privileges on all 25 functions.
- **`service_role`:** 0 execute privileges on all 25 functions.
- **`authenticated`:** Strictly 3 functions executable:
  1. `app_internal.is_admin(UUID)`
  2. `app_internal.is_unblocked_with(UUID, UUID)`
  3. `app_internal.is_caller_active()`
  Remaining 22 trigger and internal lifecycle functions have 0 privileges.
- **`postgres`:** All 25 functions executable.

---

## 5. Open Item: `resubmit_opportunity()` Workflow Contract Gap

- **Reference:** `phase-2-api-contracts.md` (Careers & Referrals) & `phase-2-architecture-decisions.md`.
- **Description:** A creator whose opportunity is transitioned to `CHANGES_REQUESTED` must be able to revise the posting and resubmit it back to `PENDING_APPROVAL`.
- **Current Behavior:** Direct update back to `PENDING_APPROVAL` by creator is blocked by the status moderation trigger which requires Admin with AAL2.
- **Status:** Documented as an open product contract gap to be addressed in Milestone 2 via an explicit RPC (`resubmit_opportunity`). Not implemented in M1-B2 to maintain strict boundary scope.
