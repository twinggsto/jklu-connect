# JKLU CONNECT — Database Function & Trigger Inventory
**Milestone:** M1-B1 (Final Patch Pass — Source of Truth)  
**Architecture Baseline:** Phase 3 v3.0.4  
**Date:** 2026-11-09  

This inventory catalogs the complete, authoritative set of **35 functions** and **24 triggers** codified across the 11 sequential migrations. All 35 functions are declared as `SECURITY DEFINER` with explicit `SET search_path = ''` to guarantee execution safety and eliminate search path hijacking.

---

## 1. Complete Function Inventory (35 Functions)

| # | Function Name | Schema | Migration File | Return Type | Security & Search Path | Role & Invariant Enforced |
| :-: | :--- | :--- | :--- | :--- | :---: | :--- |
| 1 | `is_admin` | `app_internal` | `01_core_extensions` | `BOOLEAN` | `SEC_DEF` / `search_path=''` | Verifies caller has role ADMIN and account_status ACTIVE |
| 2 | `is_unblocked_with` | `app_internal` | `01_core_extensions` | `BOOLEAN` | `SEC_DEF` / `search_path=''` | Verifies bilateral unblocked state between two users |
| 3 | `is_caller_active` | `app_internal` | `01_core_extensions` | `BOOLEAN` | `SEC_DEF` / `search_path=''` | Verifies current caller is authenticated, ACTIVE, and is_active = TRUE |
| 4 | `prevent_lifecycle_event_mutation` | `app_internal` | `04_completion_and_lifecycle` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Enforces strict append-only immutability on lifecycle events |
| 5 | `handle_completion_record_created` | `app_internal` | `04_completion_and_lifecycle` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Converts student to ALUMNI on authoritative completion record insert (`GRADUATION_CONVERTED`) |
| 6 | `guard_connection_request_transitions` | `app_internal` | `05_directory_and_networking` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Restricts connection request mutations; auto-creates connection on ACCEPTED |
| 7 | `guard_mentor_profile_metrics` | `app_internal` | `06_mentorship_engine` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Blocks direct caller mutation of average_rating or total_reviews on mentor_profiles |
| 8 | `guard_mentorship_request_creation` | `app_internal` | `06_mentorship_engine` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Enforces initial status strictly PENDING on mentorship request INSERT |
| 9 | `guard_mentorship_request_transitions` | `app_internal` | `06_mentorship_engine` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Enforces mentorship request state transitions; locks terminal states |
| 10 | `sync_mentorship_session_slots` | `app_internal` | `06_mentorship_engine` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Synchronizes tstzrange slots and 15-minute buffered ranges |
| 11 | `guard_mentorship_session_transitions` | `app_internal` | `06_mentorship_engine` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Enforces immutable core session fields, 45-min duration, cancellation reasons < 24h, locks NO_SHOW to AAL2 admin, forbids IN_PROGRESS before start, forbids COMPLETED before scheduled_end_at unless AAL2 admin |
| 12 | `prevent_session_history_mutation` | `app_internal` | `06_mentorship_engine` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Enforces strict append-only immutability on session history |
| 13 | `guard_session_feedback_integrity` | `app_internal` | `06_mentorship_engine` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Validates completed session participant matching and non-empty text for public reviews |
| 14 | `sync_mentor_profile_ratings` | `app_internal` | `06_mentorship_engine` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Automatically recomputes average_rating and total_reviews on mentor_profiles on feedback INSERT or DELETE |
| 15 | `guard_opportunity_creation` | `app_internal` | `07_careers_and_referrals` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Enforces initial status strictly PENDING_APPROVAL and blocks approval metadata on INSERT |
| 16 | `guard_opportunity_moderation_columns` | `app_internal` | `07_careers_and_referrals` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Restricts moderation to AAL2 Admin; blocks creator self-approval/publishing |
| 17 | `guard_job_application_creation` | `app_internal` | `07_careers_and_referrals` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Validates applicant eligibility, published status, deadline, applicant resume path, initial status DRAFT/SUBMITTED, and validates reviewer eligibility if supplied |
| 18 | `guard_job_application_transitions` | `app_internal` | `07_careers_and_referrals` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Enforces job application state machine; restricts reviewer reassignment to creator/admin and validates active Alumni/Admin role; locks terminal states |
| 19 | `guard_referral_request_creation` | `app_internal` | `07_careers_and_referrals` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Enforces Student applicant, Alumni reviewer, referral availability, transactional max slot lock, applicant resume path, and initial status strictly REQUESTED |
| 20 | `guard_referral_request_transitions` | `app_internal` | `07_careers_and_referrals` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Enforces sequential Alumni transitions, permits EMPLOYER_ACCEPTED -> HIRED, permanently locks EMPLOYER_ACCEPTED and HIRED across all actors (including Admin) |
| 21 | `prevent_referral_history_mutation` | `app_internal` | `07_careers_and_referrals` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Enforces strict append-only immutability on referral history |
| 22 | `prevent_audit_log_mutation` | `app_internal` | `08_governance_and_audit` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Enforces strict append-only immutability on audit logs |
| 23 | `prevent_moderation_action_mutation` | `app_internal` | `08_governance_and_audit` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Enforces strict append-only immutability on moderation actions |
| 24 | `guard_notification_mutation` | `app_internal` | `08_governance_and_audit` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Prevents notification payload tampering; permits toggling is_read only |
| 25 | `get_user_contact_details` | `public` | `09_views_and_functions` | `TABLE (...)` | `SEC_DEF` / `search_path=''` | Audited contact privacy RPC; verifies both account_status = 'ACTIVE' and is_active = TRUE for caller and target |
| 26 | `book_mentorship_session` | `public` | `09_views_and_functions` | `UUID` | `SEC_DEF` / `search_path=''` | Atomic booking RPC with FOR UPDATE locks, requires request status = 'ACCEPTED', <=2 cap, mentor capacity, local timezone check |
| 27 | `cancel_mentorship_session` | `public` | `09_views_and_functions` | `VOID` | `SEC_DEF` / `search_path=''` | Secure cancellation RPC validating participant roles and 24h reason |
| 28 | `complete_mentorship_session` | `public` | `09_views_and_functions` | `VOID` | `SEC_DEF` / `search_path=''` | Controlled completion RPC; strictly requires NOW() >= scheduled_end_at for all callers (including Admin); syncs request status |
| 29 | `confirm_mentorship_session` | `public` | `09_views_and_functions` | `VOID` | `SEC_DEF` / `search_path=''` | Secure session confirmation RPC; permits mentor or AAL2 admin to confirm scheduled session |
| 30 | `admin_override_session_status` | `public` | `09_views_and_functions` | `VOID` | `SEC_DEF` / `search_path=''` | Audited status override RPC; requires Admin with AAL2; audits override with mandatory documented reason; logs to session_status_history |
| 31 | `process_user_email_confirmation` | `app_internal` | `11_auth_hooks_and_triggers` | `VOID` | `SEC_DEF` / `search_path=''` | Server-side lifecycle handler; enforces @jklu.edu.in, matches active and completed enrolments with completion records, atomic link |
| 32 | `handle_new_user` | `public` | `11_auth_hooks_and_triggers` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Provisions public.users and user_emails on auth.users AFTER INSERT |
| 33 | `handle_auth_user_confirmed` | `public` | `11_auth_hooks_and_triggers` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Triggers process_user_email_confirmation on email confirmation |
| 34 | `approve_alumni_verification` | `public` | `11_auth_hooks_and_triggers` | `VOID` | `SEC_DEF` / `search_path=''` | Atomic alumni approval RPC; requires Admin with AAL2; logs audit record |
| 35 | `guard_user_protected_columns` | `public` | `11_auth_hooks_and_triggers` | `TRIGGER` | `SEC_DEF` / `search_path=''` | Anti-tampering guard for protected columns; blocks admin self-demotion and ordinary user role escalation |

---

## 2. Trigger Inventory (24 Triggers)

| # | Trigger Name | Table | Event | Execution Function | Migration File |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `trg_lifecycle_immutable` | `public.lifecycle_transition_events` | BEFORE UPDATE OR DELETE | `app_internal.prevent_lifecycle_event_mutation()` | `04_completion_and_lifecycle` |
| 2 | `trg_on_completion_record_created` | `public.completion_records` | AFTER INSERT | `app_internal.handle_completion_record_created()` | `04_completion_and_lifecycle` |
| 3 | `trg_guard_connection_requests` | `public.connection_requests` | BEFORE UPDATE | `app_internal.guard_connection_request_transitions()` | `05_directory_and_networking` |
| 4 | `trg_guard_mentor_metrics` | `public.mentor_profiles` | BEFORE UPDATE | `app_internal.guard_mentor_profile_metrics()` | `06_mentorship_engine` |
| 5 | `trg_guard_mentorship_request_insert` | `public.mentorship_requests` | BEFORE INSERT | `app_internal.guard_mentorship_request_creation()` | `06_mentorship_engine` |
| 6 | `trg_guard_mentorship_requests` | `public.mentorship_requests` | BEFORE UPDATE | `app_internal.guard_mentorship_request_transitions()` | `06_mentorship_engine` |
| 7 | `trg_sync_session_slots` | `public.mentorship_sessions` | BEFORE INSERT OR UPDATE | `app_internal.sync_mentorship_session_slots()` | `06_mentorship_engine` |
| 8 | `trg_guard_mentorship_sessions` | `public.mentorship_sessions` | BEFORE UPDATE | `app_internal.guard_mentorship_session_transitions()` | `06_mentorship_engine` |
| 9 | `trg_session_history_immutable` | `public.session_status_history` | BEFORE UPDATE OR DELETE | `app_internal.prevent_session_history_mutation()` | `06_mentorship_engine` |
| 10 | `trg_guard_session_feedback` | `public.session_feedback` | BEFORE INSERT | `app_internal.guard_session_feedback_integrity()` | `06_mentorship_engine` |
| 11 | `trg_sync_mentor_ratings` | `public.session_feedback` | AFTER INSERT OR DELETE | `app_internal.sync_mentor_profile_ratings()` | `06_mentorship_engine` |
| 12 | `trg_guard_opportunity_insert` | `public.opportunities` | BEFORE INSERT | `app_internal.guard_opportunity_creation()` | `07_careers_and_referrals` |
| 13 | `trg_guard_opportunity_columns` | `public.opportunities` | BEFORE UPDATE | `app_internal.guard_opportunity_moderation_columns()` | `07_careers_and_referrals` |
| 14 | `trg_guard_job_application_insert` | `public.job_applications` | BEFORE INSERT | `app_internal.guard_job_application_creation()` | `07_careers_and_referrals` |
| 15 | `trg_guard_job_applications` | `public.job_applications` | BEFORE UPDATE | `app_internal.guard_job_application_transitions()` | `07_careers_and_referrals` |
| 16 | `trg_guard_referral_request_insert` | `public.referral_requests` | BEFORE INSERT | `app_internal.guard_referral_request_creation()` | `07_careers_and_referrals` |
| 17 | `trg_guard_referral_requests` | `public.referral_requests` | BEFORE UPDATE | `app_internal.guard_referral_request_transitions()` | `07_careers_and_referrals` |
| 18 | `trg_referral_history_immutable` | `public.referral_status_history` | BEFORE UPDATE OR DELETE | `app_internal.prevent_referral_history_mutation()` | `07_careers_and_referrals` |
| 19 | `trg_audit_immutable` | `public.administrative_audit_logs` | BEFORE UPDATE OR DELETE | `app_internal.prevent_audit_log_mutation()` | `08_governance_and_audit` |
| 20 | `trg_moderation_immutable` | `public.moderation_actions` | BEFORE UPDATE OR DELETE | `app_internal.prevent_moderation_action_mutation()` | `08_governance_and_audit` |
| 21 | `trg_guard_notifications` | `public.notifications` | BEFORE UPDATE | `app_internal.guard_notification_mutation()` | `08_governance_and_audit` |
| 22 | `on_auth_user_created` | `auth.users` | AFTER INSERT | `public.handle_new_user()` | `11_auth_hooks_and_triggers` |
| 23 | `trg_on_auth_user_confirmed` | `auth.users` | AFTER UPDATE OF email_confirmed_at | `public.handle_auth_user_confirmed()` | `11_auth_hooks_and_triggers` |
| 24 | `trg_guard_user_columns` | `public.users` | BEFORE UPDATE | `public.guard_user_protected_columns()` | `11_auth_hooks_and_triggers` |

---

## 3. Privilege Architecture & Default Privilege Matrix

### Distinction Between Default ACL Sources
PostgreSQL and Supabase manage default privileges through two distinct ACL mechanisms:
1. **Global `PUBLIC` Function Defaults:** In standard PostgreSQL catalog defaults, all newly created functions automatically grant `EXECUTE` to the pseudo-role `PUBLIC`. This grant is inherited by all roles. It is mitigated database-wide using:
   ```sql
   ALTER DEFAULT PRIVILEGES FOR ROLE postgres REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
   ```
2. **Supabase Schema-Specific `public` Grants:** In Supabase environments, schema-level default privileges grant execution to API roles (`anon`, `authenticated`, `service_role`) on new functions created in schema `public`. Revoking `PUBLIC` alone does **NOT** remove direct default grants to `anon`, `authenticated`, or `service_role`. This requires an explicit schema-scoped default privilege revocation:
   ```sql
   ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated, service_role;
   ```
Both statements are executed in `01_core_extensions.sql` and `11_auth_hooks_and_triggers.sql` for the function-creator role `postgres`.

---

### Privilege Matrix for `public` Schema Functions

| Function Name | Return Type | Explicit Client Grants | Trigger Owner Authority | Service Role Execution Justification |
| :--- | :---: | :---: | :---: | :--- |
| `get_user_contact_details` | `TABLE(...)` | `GRANT EXECUTE TO authenticated` | N/A (RPC) | Revoked (`FROM PUBLIC, anon, service_role`). Requires active caller `auth.uid()`. |
| `book_mentorship_session` | `UUID` | `GRANT EXECUTE TO authenticated` | N/A (RPC) | Revoked (`FROM PUBLIC, anon, service_role`). Requires student caller `auth.uid()`. |
| `cancel_mentorship_session` | `VOID` | `GRANT EXECUTE TO authenticated` | N/A (RPC) | Revoked (`FROM PUBLIC, anon, service_role`). Requires participant caller `auth.uid()`. |
| `complete_mentorship_session` | `VOID` | `GRANT EXECUTE TO authenticated` | N/A (RPC) | Revoked (`FROM PUBLIC, anon, service_role`). Requires participant caller `auth.uid()`. |
| `confirm_mentorship_session` | `VOID` | `GRANT EXECUTE TO authenticated` | N/A (RPC) | Revoked (`FROM PUBLIC, anon, service_role`). Requires mentor caller `auth.uid()`. |
| `admin_override_session_status`| `VOID` | `GRANT EXECUTE TO authenticated` | N/A (RPC) | Revoked (`FROM PUBLIC, anon, service_role`). Requires AAL2 Admin caller `auth.uid()`. |
| `approve_alumni_verification` | `VOID` | `GRANT EXECUTE TO authenticated` | N/A (RPC) | Revoked (`FROM PUBLIC, anon, service_role`). Requires AAL2 Admin caller `auth.uid()`. |
| `handle_new_user` | `TRIGGER` | **0** (`REVOKE ALL`) | Fires on `auth.users` INSERT | Direct execution revoked from `PUBLIC, anon, authenticated, service_role`. |
| `handle_auth_user_confirmed` | `TRIGGER` | **0** (`REVOKE ALL`) | Fires on `auth.users` UPDATE | Direct execution revoked from `PUBLIC, anon, authenticated, service_role`. |
| `guard_user_protected_columns`| `TRIGGER` | **0** (`REVOKE ALL`) | Fires on `public.users` UPDATE| Direct execution revoked from `PUBLIC, anon, authenticated, service_role`. |

---

### Privilege Matrix for `app_internal` Functions
- **PUBLIC & anon:** 0 permissions (`REVOKE ALL ON SCHEMA app_internal FROM PUBLIC, anon, service_role; REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app_internal FROM PUBLIC, anon, authenticated, service_role;`).
- **authenticated:**
  - `USAGE` on schema `app_internal`.
  - `EXECUTE` granted strictly to the 3 RLS helper functions actually referenced by authenticated RLS policies:
    1. `app_internal.is_admin(UUID)`
    2. `app_internal.is_unblocked_with(UUID, UUID)`
    3. `app_internal.is_caller_active()`
  - **Trigger Functions (21 functions):** 0 direct `EXECUTE` privileges. PostgreSQL invokes table triggers under trigger owner / system authority during DML without requiring client `EXECUTE` privileges. Keeping trigger execution revoked from `authenticated` enforces strict least-privilege.
  - **Sensitive Lifecycle Function:** 0 permissions on `process_user_email_confirmation(UUID)` (`REVOKE ALL ON FUNCTION app_internal.process_user_email_confirmation(UUID) FROM PUBLIC, anon, authenticated, service_role;`).
- **service_role:** **0 execution privileges** across all functions in `app_internal`. Blanket grants (`GRANT EXECUTE ON ALL FUNCTIONS ... TO service_role`) have been completely removed. `service_role` has zero direct callsites for RLS helpers (RLS is bypassed for `service_role`) and internal triggers, and the auth-trigger callers of `process_user_email_confirmation` execute via `SECURITY DEFINER` under `postgres` owner context.
- **postgres:** Retains schema ownership and full execution privileges for server-side auth hooks, triggers, and maintenance (`GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA app_internal TO postgres;`).
- **PostgREST Exposure:** `app_internal` is excluded from PostgREST API schemas (`schemas = ["public", "graphql_public"]` in `config.toml`), strictly preventing direct HTTP/REST endpoint access.
