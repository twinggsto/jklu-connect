# JKLU CONNECT — Milestone 1-B2 Runtime Verification Report

## Final Milestone Status Notice

```
M1-B2 — SUBMITTED FOR FINAL INDEPENDENT REVIEW; M1-B3 NOT STARTED
```

---

## 1. Executive Summary

Milestone 1-B2 (Local Migration Application & Runtime Verification) has been brought to final completion in `C:\Users\techs\.gemini\antigravity\scratch\Alumini`.

All 11 approved migrations are applied in sequential order in local PostgreSQL 17.11 on bridge network `jklu-connect-local`. The test harness across all four dynamic testing tiers was executed to completion:

- **pgTAP Database Test Suite:** 19 test files (test groups), **188 individual assertions executed, 188 passed, 0 failed, 0 skipped (100% pass rate)**.
- **Storage Authorization Suite:** 7 test groups (10 individual assertions), **100% passed**, verifying authenticated storage RLS, own-avatar suspended denial, onboarding exceptions, reviewer access, and targeted non-destructive cleanup.
- **Concurrency Test Suite:** 4 test groups (6 individual assertions), **100% passed**, verifying GiST exclusion constraint race resilience and buffer enforcement under simultaneous execution.
- **Authentication Lifecycle Suite:** 4 test groups (7 individual assertions), **100% passed**, verifying HTTP 4xx input validation, client role anti-forgery protection, and automatic institutional student roster onboarding.
- **Privilege Inventory Audit:** All 25 `app_internal` functions audited across `anon`, `authenticated`, `service_role`, `postgres`.

---

## 2. Migration 07 Remediation & Database Synchronization

### 2.1 Applied Source Correction

In [20261109000007_careers_and_referrals.sql](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/supabase/migrations/20261109000007_careers_and_referrals.sql#L191-L199), the defective comparison was replaced with the authorized expression:

```diff
--- a/supabase/migrations/20261109000007_careers_and_referrals.sql
+++ b/supabase/migrations/20261109000007_careers_and_referrals.sql
@@ -192,1 +192,1 @@
-                ELSIF NEW.status = 'REJECTED_NEEDS_REVISION' THEN
+                ELSIF NEW.status IN ('REJECTED', 'CHANGES_REQUESTED') THEN
```

All other moderation logic was strictly preserved:
- Rejection reason length of at least 5 characters is enforced (`length(trim(NEW.rejection_reason)) < 5` throws `P0002`).
- Both `REJECTED` and `CHANGES_REQUESTED` clear `approved_by_admin_id` (`NULL`) and `approved_at` (`NULL`).
- Moderation is strictly restricted to active Administrators with AAL2 MFA (`app_internal.is_admin(v_caller_uid) AND auth.jwt()->>'aal' = 'aal2'`).

### 2.2 Local Database Application & Synchronization

Because all 11 migrations had already been applied to the local database, the updated function definition was applied directly using `psql`:

```sql
CREATE OR REPLACE FUNCTION app_internal.guard_opportunity_moderation_columns() ...
```

Verification was performed against `pg_proc`:
- The installed `prosrc` was inspected and confirmed to contain `ELSIF NEW.status IN ('REJECTED', 'CHANGES_REQUESTED') THEN`.
- Migration history in `supabase_migrations.schema_migrations` was preserved with zero manual edits, zero rollbacks, and zero `db reset`.
- Migration 07 source on disk is recorded as corrected post-initial application to maintain complete synchronization between disk artifacts and local database state.

---

## 3. Focused Opportunity Moderation Regression Verification

In [09_opportunities_and_moderation.test.sql](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/supabase/tests/database/09_opportunities_and_moderation.test.sql), 8 new assertions were added (expanding the suite from 9 to 17 assertions). All 17 assertions passed:

| # | Invariant Verified | Method / Assert | Expected Outcome | Actual Result |
| :- | :--- | :--- | :--- | :-: |
| 1 | Table exists | `has_table` | `true` | PASS |
| 2 | Primary key on `id` | `col_is_pk` | `true` | PASS |
| 3 | Initial status is `PENDING_APPROVAL` | `results_eq` | `'PENDING_APPROVAL'` | PASS |
| 4 | Direct insert as `APPROVED_PUBLISHED` blocked | `throws_ok` | SQLSTATE `P0003` | PASS |
| 5 | Creator self-approval blocked | `throws_ok` | SQLSTATE `42501` | PASS |
| 6 | AAL2 Admin approves opportunity | `lives_ok` | Status updated to `APPROVED_PUBLISHED` | PASS |
| 7 | Acting Admin ID attributed | `results_eq` | Admin UUID | PASS |
| 8 | Database clock timestamp set on approval | `ok` | `approved_at IS NOT NULL` | PASS |
| 9 | AAL2 Admin transitions to `REJECTED` with reason | `lives_ok` | Status updated to `REJECTED` | PASS |
| 10 | `REJECTED` clears approval metadata | `results_eq` | `approved_by_admin_id IS NULL AND approved_at IS NULL` | PASS |
| 11 | AAL2 Admin transitions to `CHANGES_REQUESTED` | `lives_ok` | Status updated to `CHANGES_REQUESTED` | PASS |
| 12 | `CHANGES_REQUESTED` clears approval metadata | `results_eq` | `approved_by_admin_id IS NULL AND approved_at IS NULL` | PASS |
| 13 | Rejection with NULL reason blocked | `throws_ok` | SQLSTATE `P0002` | PASS |
| 14 | Reason shorter than 5 chars blocked | `throws_ok` | SQLSTATE `P0002` | PASS |
| 15 | Student role attempting moderation blocked | `throws_ok` | SQLSTATE `42501` | PASS |
| 16 | Admin without AAL2 MFA blocked | `throws_ok` | SQLSTATE `42501` | PASS |
| 17 | Creator can delete own opportunity | `lives_ok` | Opportunity deleted | PASS |

---

## 4. Comprehensive Dynamic Verification Results

### 4.1 pgTAP Database Test Suite (19 Test Suites / 188 Assertions)

Executed via `npx supabase test db --network-id jklu-connect-local`:

```
Files=19, Tests=188,  2 wallclock secs ( 0.13 usr  0.08 sys +  0.26 cusr  0.14 csys =  0.61 CPU)
Result: PASS
```

- **Total Test Files (Suites):** 19
- **Total Individual Assertions Executed:** 188
- **Passed:** 188 (100%)
- **Failed:** 0
- **Skipped:** 0

### 4.2 Storage Authorization Suite (7 Test Groups / 10 Assertions)

Executed via [storage_auth_suite.ps1](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/supabase/tests/storage_auth_suite.ps1) with real GoTrue JWTs:

| Group | Scenario Tested | HTTP Method & URI | Expected | Actual | Status |
| :--- | :--- | :--- | :---: | :---: | :-: |
| Group 1 | User A uploads own avatar | `POST /storage/v1/object/profile-avatars/<uA>/avatar.png` | 200 | 200 | PASS |
| Group 2 | Active User B uploads own avatar | `POST /storage/v1/object/profile-avatars/<uB>/avatar.png` | 200 | 200 | PASS |
| Group 3 | User A uploads to User B folder (Cross-user denial) | `POST /storage/v1/object/profile-avatars/<uB>/avatar_hack.png` | 400 | 400 | PASS |
| Group 4 | User B reads User A private avatar (Cross-user denial) | `GET /storage/v1/object/authenticated/profile-avatars/<uA>/avatar.png` | 400 | 400 | PASS |
| Group 5 | Suspended User B reads User B's OWN avatar | `GET /storage/v1/object/authenticated/profile-avatars/<uB>/avatar.png` | 400 | 400 | PASS |
| Group 6 | Onboarding exception upload (`PENDING_ALUMNI_VERIFICATION`) | `POST /storage/v1/object/verification-documents/<uA>/degree_cert.pdf` | 200 | 200 | PASS |
| Group 7a | User A uploads application resume | `POST /storage/v1/object/application-resumes/<uA>/resume.pdf` | 200 | 200 | PASS |
| Group 7b | Unauthorized User B downloads User A resume | `GET /storage/v1/object/authenticated/application-resumes/<uA>/resume.pdf` | 400 | 400 | PASS |
| Group 7c | Assigned reviewer User C downloads applicant resume | `GET /storage/v1/object/authenticated/application-resumes/<uA>/resume.pdf` | 200 | 200 | PASS |
| Cleanup | Targeted non-destructive cleanup verification | Database query for residual test objects and users | 0 rows | 0 rows | PASS |

### 4.3 Concurrency Verification Suite (4 Test Groups / 6 Assertions)

Executed via [concurrency_test.ps1](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/supabase/tests/concurrency_test.ps1):
1. **Simultaneous Mentor Booking Race (2 assertions):** Two concurrent background processes attempted overlapping reservations for the same mentor. Exactly 1 succeeded (`INSERT 0 1`), 1 was rejected by `ex_no_overlapping_mentor_sessions`.
2. **Buffer Bypass Attempt (1 assertion):** Booking at 10:50 for a 10:00–10:45 session was rejected by the 15-minute buffer constraint.
3. **Exact 15-Minute Boundary Acceptance (1 assertion):** Booking starting at 11:00 (exactly 15 minutes post 10:45 session end) was accepted (`INSERT 0 1`).
4. **Student Cross-Mentor Overlap (2 assertions):** Simultaneous bookings for the same student across distinct mentors yielded 1 winner (`INSERT 0 1`) and 1 independent rejection by `ex_no_overlapping_student_sessions`.
5. **Targeted Cleanup:** Cleaned up 4 test user fixtures without affecting unrelated database records.

### 4.4 Authentication Lifecycle Suite (4 Test Groups / 7 Assertions)

Executed via [auth_lifecycle_suite.ps1](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/supabase/tests/auth_lifecycle_suite.ps1) against local GoTrue (`/auth/v1`):

| Group | Verification Focus | Specific Checks Executed | Expected | Actual | Status |
| :--- | :--- | :--- | :---: | :---: | :-: |
| Group 1 | Password Length Validation | Weak password (`"123"`, `< 6` chars) rejected | 422 | 422 | PASS |
| Group 2 | Email Format Validation | Malformed email string rejected | 400 | 400 | PASS |
| Group 3 | Privilege Escalation Guard | Client injects `"app_role":"ADMIN"` in signup data. Gateway accepts signup (HTTP 200); `handle_new_user()` trigger derives role strictly from internal auth metadata, assigning `STUDENT` and `account_status = 'PENDING_ENROLMENT_VERIFICATION'` | 200 & STUDENT | 200 & STUDENT | PASS |
| Group 4 | Institutional Student Roster Onboarding | Student with `@jklu.edu.in` and active matching `student_enrolments` record signs up (HTTP 200); confirmation lifecycle executes `process_user_email_confirmation()`, linking enrolment and auto-activating to `role = 'STUDENT'`, `account_status = 'ACTIVE'`, `is_active = TRUE` | 200 & ACTIVE | 200 & ACTIVE | PASS |
| Cleanup | Targeted Fixture Cleanup | Exact test user IDs and academic hierarchy fixtures cleaned up | 0 residual | 0 residual | PASS |

---

## 5. Scope Boundaries & Open Items

### 5.1 Open Item: `resubmit_opportunity()` Contract Gap
- **Source Reference:** `phase-2-api-contracts.md` (Careers and Referrals section) and `phase-2-architecture-decisions.md`.
- **Description:** When an opportunity is transitioned to `CHANGES_REQUESTED`, the product specification describes a creator flow to revise and resubmit the opportunity back to `PENDING_APPROVAL`.
- **Current Behavior:** Direct update back to `PENDING_APPROVAL` by creator is blocked by the status moderation trigger which requires Admin with AAL2.
- **Status:** Documented as an open product/API contract item for Milestone 2. It has **NOT** been silently implemented in M1-B2, preserving the approved schema and function boundaries.

### 5.2 Strict Boundary Confirmations
- **Cloud Spend:** $0.00 incurred.
- **Hosted Access:** Zero requests to hosted Supabase.
- **Git State:** Local branch `main` and remote `origin` untouched (0 commits, 0 pushes, 0 pulls).
- **TypeScript Types:** No TypeScript generation performed.
- **M1-B3 Authorization:** Milestone 1-B3 remains **strictly unauthorized and not started**.
- **Local Stack Shutdown:** Stack stopped cleanly with `npx supabase stop` (`backup: true`). Docker containers are stopped and database volume is preserved.
