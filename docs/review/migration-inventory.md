# JKLU CONNECT — Migration Inventory & Table Mapping
**Milestone:** M1-B1 (Final Patch Pass — Source of Truth)  
**Architecture Baseline:** Phase 3 v3.0.4  
**Date:** 2026-11-09  

## 1. Sequential Migration Inventory

| Migration File | Purpose & Core Entities | Topological Dependencies |
| :--- | :--- | :--- |
| `20261109000001_core_extensions.sql` | Extensions (`uuid-ossp`, `pgcrypto`, `btree_gist`), private schema `app_internal`, global default privilege revocation for role `postgres`, schema-specific default privilege revocations for `public` and `app_internal`, and canonical internal helper declarations (`is_admin`, `is_unblocked_with`, `is_caller_active`) granted strictly to `authenticated` (with `service_role` ungranted). | Baseline PostgreSQL |
| `20261109000002_academic_hierarchy.sql` | Tables 1–4 (`academic_institutes`, `academic_programmes`, `programme_versions`, `academic_cohorts`), programme verification status enum, composite foreign keys and constraints. | `01_core_extensions` |
| `20261109000003_identity_and_users.sql` | Tables 5–8 (`users`, `user_emails`, `student_enrolments`, `alumni_verifications`), user role/status enums. Explicit `REVOKE UPDATE ON users FROM authenticated;` with granted non-protected profile attributes. Direct table SELECT restricted strictly to own row or AAL2 Admin. | `02_academic_hierarchy` |
| `20261109000004_completion_and_lifecycle.sql` | Tables 9–12 (`completion_import_batches`, `completion_staged_records`, `completion_records`, `lifecycle_transition_events`), student-to-alumni conversion trigger `trg_on_completion_record_created` (`GRADUATION_CONVERTED`), append-only history defense. | `03_identity_and_users` |
| `20261109000005_directory_and_networking.sql` | Tables 13–19 (`domains`, `skills`, `profile_skills`, `connection_requests`, `connections`, `user_blocks`, `contact_sharing_consents`), connection state machine trigger, active-caller RLS enforcement on blocks. | `03_identity_and_users` |
| `20261109000006_mentorship_engine.sql` | Tables 20–25 (`mentor_profiles`, `mentor_availabilities`, `mentorship_requests`, `mentorship_sessions`, `session_status_history`, `session_feedback`), initial-state guard requiring `status = 'PENDING'` on insert, explicit `REVOKE UPDATE` on `mentor_profiles` (protected metrics) and `mentorship_sessions` (routing to RPCs, meeting_link only update), dual GiST exclusion constraints, 45-min duration, cancellation reason < 24h, session feedback privacy (`is_public = FALSE` default), and automated mentor rating sync trigger handling both INSERT and DELETE. | `05_directory_and_networking` |
| `20261109000007_careers_and_referrals.sql` | Tables 26–29 & Notes (`opportunities`, `job_applications`, `referral_requests`, `referral_internal_notes`, `referral_status_history`), opportunity creation trigger enforcing `PENDING_APPROVAL` and blocking approval metadata on INSERT, moderation trigger preventing creator self-approval, server-enforcing approver attribution strictly to `auth.uid()` and database `NOW()`, rejecting client attempts to attribute approval to another user or supply fabricated timestamps, locking approval metadata immutably post-approval, application creation guard blocking arbitrary `reviewer_id` and requiring initial `DRAFT`/`SUBMITTED`, reviewer assignment validation restricting reviewer to active Alumni or Admin, referral initial status guard requiring `REQUESTED` with transactional slot lock, permanent referral lock strictly locking `EMPLOYER_ACCEPTED` and `HIRED` against withdrawal/rejection across all actors, private reviewer notes table isolation. | `05_directory_and_networking` |
| `20261109000008_governance_and_audit.sql` | Tables 30–34 (`administrative_audit_logs`, `reports`, `moderation_actions`, `notifications`, `notification_outbox`), notification mutation guard, active-caller enforcement on notifications and reports SELECT, append-only immutability. | `07_careers_and_referrals` |
| `20261109000009_views_and_functions.sql` | Public directory projection view (`profile_directory_view` with `security_invoker = false`), audited contact access RPC (`get_user_contact_details`) verifying active status for both caller and target, atomic booking RPC (`book_mentorship_session`) with row locks, capacity, prior acceptance check, and local timezone calculation, secure cancellation RPC (`cancel_mentorship_session`), controlled session completion RPC (`complete_mentorship_session`) enforcing `scheduled_end_at` for all callers, mentor confirmation RPC (`confirm_mentorship_session`), and audited administrative override RPC (`admin_override_session_status`). | Tables 1–34 |
| `20261109000010_storage_buckets_and_rls.sql` | 3 private Storage buckets (`verification-documents`, `application-resumes`, `profile-avatars`), storage RLS policies with active caller checks, assigned reviewer validation (`ja.reviewer_id IS NOT NULL AND ja.reviewer_id = auth.uid()` with active Alumni/Admin role check), target user active checks (`account_status = 'ACTIVE' AND is_active = TRUE`), and documented onboarding exception requiring `is_active = TRUE` for active accounts. | `storage.objects` |
| `20261109000011_auth_hooks_and_triggers.sql` | Anti-tampering protected-column trigger on `users` with trusted system verification and self-demotion block; idempotent `process_user_email_confirmation` with `@jklu.edu.in` enforcement, unlinked active roster matching, unlinked graduated roster matching (activating as ALUMNI with `GRADUATION_CONVERTED`), atomic conditional link, and completion check; atomic alumni approval RPC; comprehensive privilege hardening reinforcing dual global and schema-specific default revocations, restricting `authenticated` strictly to the 3 RLS helper functions, removing blanket `service_role` execution across `app_internal`, revoking direct execution on `process_user_email_confirmation` from all API roles (retaining `postgres` owner context), and explicitly revoking direct client execution from all public trigger functions (`handle_new_user`, `handle_auth_user_confirmed`, `guard_user_protected_columns`). | `auth.users` & all tables |

---

## 2. Relational Table Mapping (34 Base Tables + Dedicated Notes Table)

| ID | Table Name | Migration File | Cluster | Primary Key | Foreign Keys / Key Constraints |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `academic_institutes` | `02_academic_hierarchy` | Academic | `id` (UUID) | Unique `code` |
| 2 | `academic_programmes` | `02_academic_hierarchy` | Academic | `id` (UUID) | FK `institute_id` -> `academic_institutes(id)` |
| 3 | `programme_versions` | `02_academic_hierarchy` | Academic | `id` (UUID) | FK `programme_id` -> `academic_programmes(id)`, UQ `(id, programme_id)` |
| 4 | `academic_cohorts` | `02_academic_hierarchy` | Academic | `id` (UUID) | FK `(programme_version_id, programme_id)` -> `programme_versions(id, programme_id)` |
| 5 | `users` | `03_identity_and_users` | Identity | `id` (UUID) | FK `id` -> `auth.users(id)` |
| 6 | `user_emails` | `03_identity_and_users` | Identity | `id` (UUID) | FK `user_id` -> `users(id)`, Partial UQ `is_primary_login` |
| 7 | `student_enrolments` | `03_identity_and_users` | Identity | `id` (UUID) | FK `user_id` -> `users(id)` (SET NULL), FK `(cohort_id, programme_id)` |
| 8 | `alumni_verifications` | `03_identity_and_users` | Identity | `id` (UUID) | FK `user_id` -> `users(id)`, FK `claimed_programme_id` |
| 9 | `completion_import_batches` | `04_completion_and_lifecycle` | Completion | `id` (UUID) | FK `uploaded_by_admin_id` -> `users(id)` |
| 10 | `completion_staged_records` | `04_completion_and_lifecycle` | Completion | `id` (UUID) | FK `batch_id` -> `completion_import_batches(id)` |
| 11 | `completion_records` | `04_completion_and_lifecycle` | Completion | `id` (UUID) | FK `batch_id`, FK `enrolment_id` -> `student_enrolments(id)` (UQ) |
| 12 | `lifecycle_transition_events` | `04_completion_and_lifecycle` | Lifecycle | `id` (UUID) | FK `user_id` -> `users(id)`, FK `actor_id` -> `users(id)` |
| 13 | `domains` | `05_directory_and_networking` | Skills | `id` (UUID) | Unique `name` |
| 14 | `skills` | `05_directory_and_networking` | Skills | `id` (UUID) | FK `domain_id` -> `domains(id)` |
| 15 | `profile_skills` | `05_directory_and_networking` | Skills | Composite `(user_id, skill_id)` | FK `user_id` -> `users(id)`, FK `skill_id` -> `skills(id)` |
| 16 | `connection_requests` | `05_directory_and_networking` | Networking | `id` (UUID) | FK `sender_id`, FK `recipient_id`, Partial UQ `PENDING` |
| 17 | `connections` | `05_directory_and_networking` | Networking | `id` (UUID) | FK `user_one_id`, FK `user_two_id`, Canonical UQ |
| 18 | `user_blocks` | `05_directory_and_networking` | Moderation | `id` (UUID) | FK `blocker_id`, FK `blocked_id`, UQ pair |
| 19 | `contact_sharing_consents` | `05_directory_and_networking` | Privacy | `id` (UUID) | FK `grantor_user_id`, FK `grantee_user_id`, UQ pair |
| 20 | `mentor_profiles` | `06_mentorship_engine` | Mentorship | `id` (UUID) | FK `user_id` -> `users(id)` (UQ) |
| 21 | `mentor_availabilities` | `06_mentorship_engine` | Mentorship | `id` (UUID) | FK `mentor_id` -> `mentor_profiles(id)` |
| 22 | `mentorship_requests` | `06_mentorship_engine` | Mentorship | `id` (UUID) | FK `student_id`, FK `mentor_id`, Partial UQ active req |
| 23 | `mentorship_sessions` | `06_mentorship_engine` | Mentorship | `id` (UUID) | Dual GiST Exclusion constraints |
| 24 | `session_status_history` | `06_mentorship_engine` | Mentorship | `id` (UUID) | FK `session_id`, FK `changed_by_user_id` (append-only) |
| 25 | `session_feedback` | `06_mentorship_engine` | Mentorship | `id` (UUID) | FK `session_id` (UQ), FK `student_id`, FK `mentor_id` |
| 26 | `opportunities` | `07_careers_and_referrals` | Careers | `id` (UUID) | FK `creator_id`, FK `approved_by_admin_id` |
| 27 | `job_applications` | `07_careers_and_referrals` | Careers | `id` (UUID) | FK `opportunity_id`, FK `applicant_id`, Partial UQ active app |
| 28 | `referral_requests` | `07_careers_and_referrals` | Careers | `id` (UUID) | FK `opportunity_id`, FK `student_id`, FK `alumni_id`, Permanent lock UQ |
| 28B | `referral_internal_notes` | `07_careers_and_referrals` | Careers | `id` (UUID) | FK `referral_id`, FK `author_id` (Alumni private notes) |
| 29 | `referral_status_history` | `07_careers_and_referrals` | Careers | `id` (UUID) | FK `referral_id`, FK `changed_by_user_id` (append-only) |
| 30 | `administrative_audit_logs` | `08_governance_and_audit` | Governance | `id` (UUID) | FK `actor_id` -> `users(id)` (ON DELETE SET NULL) |
| 31 | `reports` | `08_governance_and_audit` | Governance | `id` (UUID) | FK `reporter_id` -> `users(id)` |
| 32 | `moderation_actions` | `08_governance_and_audit` | Governance | `id` (UUID) | FK `admin_id` -> `users(id)` |
| 33 | `notifications` | `08_governance_and_audit` | Communications | `id` (UUID) | FK `user_id` -> `users(id)` |
| 34 | `notification_outbox` | `08_governance_and_audit` | Communications | `id` (UUID) | FK `recipient_user_id` -> `users(id)` |
