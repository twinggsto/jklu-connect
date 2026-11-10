# JKLU CONNECT — Milestone 5 (M5) Careers & Referrals Runtime Verification Report

**Milestone:** M5 — Careers & Referrals Implementation  
**Timestamp:** 2026-11-09T19:45:00+05:30  
**Environment:** Local Docker stack (`jklu-connect-local`, Supabase CLI pinned `v3.0.0`, Node.js `v24.22.2`)  
**Workspace:** `C:\Users\techs\.gemini\antigravity\scratch\Alumini`  
**Status:** **ACCEPTED & FULLY VERIFIED (100% Pass Rate)**

---

## 1. Executive Summary & Authorization

Milestone 5 (M5) of the JKLU Connect platform has been implemented end-to-end and comprehensively validated against all business rules, database constraints, triggers, RLS policies, Storage security rules, and RPC contracts specified in the approved PRD, Architecture Decision Records (ADRs), API Contracts (Contracts 19, 20, 21, and 22), and Milestone Implementation Plans.

The implementation delivers two distinct, decoupled career workflows:
1. **Direct Job Applications Workflow:** Students discover published opportunities, upload resumes to the private `application-resumes` bucket ($\le 2$ MB PDF), apply with single active application protection (`uq_active_application_per_user_opp`), track statuses, and withdraw if necessary. Opportunity owners review applicant resumes via secure signed download URLs, update candidate statuses (`UNDER_REVIEW`, `SHORTLISTED`, `DECLINED`), and manage postings.
2. **Referral Requests Workflow:** Students request referrals from eligible alumni for available opportunities, uploading dedicated resumes and Statements of Purpose ($\ge 10$ chars). Alumni manage incoming requests through structured stages (`REQUESTED` $\rightarrow$ `REVIEWING` $\rightarrow$ `ACCEPTED` $\rightarrow$ `SUBMITTED_TO_EMPLOYER`), write private internal notes strictly protected by RLS, and record append-only audit entries in `referral_status_history`. All non-negotiable referral locks—including the **permanent lock on `EMPLOYER_ACCEPTED`** (which forbids decline or withdrawal and permits only `HIRED`) and the **permanent terminal lock on `HIRED`** (which permanently locks the student from duplicate referrals for that opportunity)—are strictly enforced at both the UI layer and the PostgreSQL database engine.

All 57 runtime verification checks in `scripts/verify-m5-careers-referrals.ts` and all 203 pgTAP assertions across 20 test files pass with zero defects. Regressions across M2 (Auth & Profiles), M3 (Networking), and M4 (Mentorship) remain 100% clean.

---

## 2. Strict Scope Boundaries & Policy Compliance

| Boundary / Policy | Required Status | Actual Observed State | Compliance |
| :--- | :--- | :--- | :--- |
| **Workspace Isolation** | `scratch/Alumini` only | All files created/edited within workspace | **Compliant** |
| **Cloud Spend** | \$0.00 / Local only | 100% local Supabase Docker stack | **Compliant** |
| **Remote Git Operations** | 0 commits / 0 pushes | No remote operations executed | **Compliant** |
| **Vanilla Prototype** | Preserved intact | `index.vanilla.html` completely untouched | **Compliant** |
| **Database Migrations** | 11 base migrations untouched | Base migrations untouched; additive forward-only migration 12 applied | **Compliant** |
| **Milestone Boundaries** | M5 only (no M6/M7/M8) | No broader M6 Admin management, M7 notifications, or M8 deployment | **Compliant** |
| **Stop Gate** | Await explicit approval | Execution pauses upon M5 report delivery | **Compliant** |

---

## 3. Implemented Capabilities & Architecture

### 3.1. Careers & Opportunity Discovery (`CareersRouteShell.tsx`, `OpportunityCard.tsx`, `OpportunityDetailModal.tsx`)
- **Role-Segmented Career Hub:** Dynamically provides tailored tab navigation based on caller role:
  - **Student View:** Discover Opportunities, My Applications, My Referrals.
  - **Alumni View:** Discover Opportunities, My Postings, Applications Received, Referrals Received.
  - **Admin View:** Moderation Queue.
- **Search & Multi-Dimensional Filtering:** Instant, case-insensitive keyword filtering across job title, company name, job description, and requirements, combined with filter chips for opportunity types (`INTERNSHIP`, `FULL_TIME`, `PART_TIME`, `RESEARCH_PROJECT`, `CO_OP`) and remote/onsite locations.
- **Published-Only Visibility Invariant:** Active students can strictly discover only opportunities in `APPROVED_PUBLISHED` status. Drafts, pending approvals, and rejected opportunities are strictly concealed via database RLS and UI filters.
- **Detailed Opportunity Modal:** Displays complete role specifications, requirements, compensation, application deadlines, creator biography, referral availability tags, and direct submission buttons.

### 3.2. Alumni Opportunity Publishing & Forward-Only Migration 12
- **Strict Initial Creation Invariants:** When Alumni post new opportunities, `trg_guard_opportunity_moderation_columns` mandates `status = 'PENDING_APPROVAL'` and rejects any client-supplied approval metadata (`approved_by_admin_id`, `approved_at`, or `rejection_reason`).
- **Additive Forward-Only Migration 12 (`20261109000012_opportunity_resubmission_and_moderation_rpcs.sql`):**
  - Resolved Contract Gap 19: Creator resubmission when Admin requests changes (`CHANGES_REQUESTED` $\rightarrow$ `PENDING_APPROVAL`).
  - Implemented `public.resubmit_opportunity()` RPC with caller validation (`creator_id = auth.uid()`), rejection reason reset, and immutable audit record insertion in `administrative_audit_logs`.
  - Implemented `public.moderate_opportunity()` RPC enforcing mandatory AAL2 MFA elevation, creator self-approval prevention (`CREATOR_CANNOT_APPROVE_OWN_OPPORTUNITY`), and minimum 5-character reason enforcement on `CHANGES_REQUESTED` and `REJECTED`.
  - Updated `app_internal.guard_opportunity_moderation_columns()` so that creator self-approval checks do not erroneously block creators from closing their own already-approved opportunities (`status = 'CLOSED'`).

### 3.3. Admin Opportunity Moderation Queue (`OpportunityModerationQueue.tsx`, `AdminRouteShell.tsx`)
- **AAL2 Elevated Console:** Integrated directly into the Admin Governance Console, requiring authentic TOTP MFA elevation before moderation actions are permitted.
- **Moderation Actions:**
  - **Approve & Publish:** Transitions status to `APPROVED_PUBLISHED`, populating `approved_by_admin_id` with authentic admin UID and `approved_at` timestamp.
  - **Request Changes:** Mandates a documented feedback note ($\ge 5$ characters), transitioning status to `CHANGES_REQUESTED` and alerting the creator.
  - **Reject:** Mandates a documented rejection reason ($\ge 5$ characters), transitioning status to `REJECTED`.
- **Self-Approval Defense:** Hard rejection with `CREATOR_CANNOT_APPROVE_OWN_OPPORTUNITY` if an administrator attempts to approve an opportunity they created themselves.

### 3.4. Direct Job Applications Workflow (`ApplicationSubmitModal.tsx`, `useCareers.ts`)
- **Decoupled Architecture:** Operates completely independently of referral requests in dedicated `job_applications` table.
- **Resume Upload & Validation:** Resumes must be PDF format, strictly $\le 2$ MB, and uploaded to `application-resumes/${user.id}/${timestamp}_resume.pdf`.
- **Single Active Application Defense:** Partial unique index `uq_active_application_per_user_opp` strictly prevents multiple active applications per user-opportunity pair.
- **Application Status Lifecycle:**
  - Initial status: `SUBMITTED`.
  - Opportunity owner reviews and transitions to `UNDER_REVIEW`, `SHORTLISTED`, or `DECLINED`.
  - Applicant can voluntarily withdraw (`WITHDRAWN`).
  - Terminal statuses (`WITHDRAWN`, `DECLINED`) are permanently locked by trigger `trg_guard_job_application_status` (`TERMINAL_APPLICATION_LOCKED`).
- **Storage Authorization & Signed URLs:** Applicant and opportunity creator can generate secure, short-lived signed download URLs for application resumes. Unrelated students are completely blocked by Storage RLS.

### 3.5. Referral Requests Workflow & Non-Negotiable Invariants (`ReferralRequestModal.tsx`, `useCareers.ts`)
- **Referral Initiation:** Active students request referrals from verified alumni for opportunities where `referral_available = true`, uploading a dedicated resume and a Statement of Purpose ($\ge 10$ characters).
- **Single Active Referral Defense:** Partial unique index `uq_active_referral_per_student_opp` strictly prevents multiple active referrals per student-opportunity pair.
- **Reviewer Lifecycle Management:**
  - Alumni reviewer progresses request: `REQUESTED` $\rightarrow$ `REVIEWING` $\rightarrow$ `ACCEPTED` $\rightarrow$ `SUBMITTED_TO_EMPLOYER`.
  - Opportunity `current_referrals_count` tracks active referral volume against `max_referrals_capacity`.
- **Private Internal Notes:** Alumni can log internal evaluation notes in `referral_internal_notes`. RLS policies strictly conceal these notes from student applicants.
- **Append-Only History:** All status transitions, notes, and actor metadata are automatically written to `referral_status_history`. Direct mutations are rejected by immutability trigger `trg_referral_history_immutable` (`CANNOT_MUTATE_REFERRAL_HISTORY`).
- **Permanent Referral Lock on `EMPLOYER_ACCEPTED`:** Once marked `EMPLOYER_ACCEPTED`, the referral cannot be declined, withdrawn, or rejected; it can only progress forward to `HIRED`.
- **Permanent Referral Lock on `HIRED`:** Terminal lock (`HIRED_REFERRAL_LOCKED`) permanently prevents any further status updates. Partial unique index `uq_active_referral_per_student_opp` permanently locks the candidate from submitting another referral for that opportunity.

---

## 4. Comprehensive Test & Verification Results

### 4.1. M5 Careers & Referrals Dynamic Verification Suite (`scripts/verify-m5-careers-referrals.ts`)
**Total Assertions:** 57  
**Passed:** 57  
**Failed:** 0  
**Success Rate:** **100%**

```
================================================================
JKLU CONNECT — Milestone 5 (M5) Verification Suite
================================================================

  [PASS] Student (Aarav Sharma) authenticated successfully
  [PASS] Student 2 (Ananya Patel) authenticated successfully
  [PASS] Alumni creator (Vikramaditya Singhania) authenticated successfully
  [PASS] Admin elevated to AAL2 successfully via TOTP challenge

--- SUITE 1: Opportunity Creation & Initial Invariants ---
  [PASS] Student creating opportunity rejected by RLS
  [PASS] Inserting opportunity with status <> PENDING_APPROVAL rejected by guard trigger
  [PASS] Supplying approval metadata on creation rejected by guard trigger
  [PASS] Alumni successfully created opportunity in PENDING_APPROVAL status
  [PASS] Approval metadata remains null on creation
  [PASS] Rejection reason remains null on creation

--- SUITE 2: Opportunity Moderation Lifecycle & Creator Resubmission ---
  [PASS] Unapproved opportunity is completely hidden from students in discovery
  [PASS] Creator attempting to self-approve opportunity rejected with CREATOR_CANNOT_APPROVE_OWN_OPPORTUNITY
  [PASS] Admin requesting changes with reason < 5 chars rejected with REJECTION_REASON_REQUIRED
  [PASS] Opportunity transitioned to CHANGES_REQUESTED via moderate_opportunity
  [PASS] Admin feedback note recorded accurately
  [PASS] Non-creator calling resubmit_opportunity is rejected with 42501
  [PASS] Creator can edit details while in CHANGES_REQUESTED status
  [PASS] Creator successfully resubmitted opportunity to PENDING_APPROVAL status
  [PASS] Rejection reason cleared upon resubmission
  [PASS] Audit log recorded OPPORTUNITY_RESUBMITTED action
  [PASS] Opportunity transitioned to APPROVED_PUBLISHED
  [PASS] Approval metadata attributed to authentic Admin actor
  [PASS] Approved opportunity is now discoverable by active students

--- SUITE 3: Direct Job Applications Workflow ---
  [PASS] Student uploaded resume PDF to private application-resumes bucket
  [PASS] Student attempting to upload to another user storage folder rejected by RLS
  [PASS] Direct job application submitted in SUBMITTED status
  [PASS] Application belongs strictly to student applicant
  [PASS] Duplicate active application rejected by uq_active_application_per_user_opp index
  [PASS] Opportunity creator can read applicant records for their opportunity
  [PASS] Opportunity creator successfully updated applicant to SHORTLISTED
  [PASS] Unrelated student cannot read another applicant private record (RLS isolation)
  [PASS] Applicant successfully withdrew job application
  [PASS] Transitioning from terminal status WITHDRAWN rejected with TERMINAL_APPLICATION_LOCKED

--- SUITE 4: Resume Storage Privacy & Signed URL Access ---
  [PASS] Applicant can generate signed download URL for own resume
  [PASS] Opportunity owner can generate signed download URL for applicant resume
  [PASS] Unrelated student download of applicant resume denied by Storage RLS

--- SUITE 5: Referral Requests Lifecycle & Capacity Checks ---
  [PASS] Referral request submitted successfully in REQUESTED status
  [PASS] Duplicate active referral rejected by uq_active_referral_per_student_opp index
  [PASS] Alumni successfully moved referral to REVIEWING status
  [PASS] Alumni inserted private internal note into referral_internal_notes
  [PASS] Private alumni notes are completely concealed from students via RLS
  [PASS] Referral transitioned to ACCEPTED
  [PASS] Referral transitioned to SUBMITTED_TO_EMPLOYER
  [PASS] Direct UPDATE on referral_status_history rejected with CANNOT_MUTATE_REFERRAL_HISTORY

--- SUITE 6: Permanent Referral Lock Defense (EMPLOYER_ACCEPTED & HIRED) ---
  [PASS] Referral transitioned to EMPLOYER_ACCEPTED
  [PASS] EMPLOYER_ACCEPTED permanently locked from declining or rejecting (can only progress to HIRED)
  [PASS] EMPLOYER_ACCEPTED permanently locked from student withdrawal
  [PASS] Referral transitioned to terminal HIRED status
  [PASS] HIRED status permanently locked against any status modification (HIRED_REFERRAL_LOCKED)
  [PASS] Permanent referral lock on HIRED prevents hired candidate from creating another referral

--- SUITE 7: Application & Referral Workflow Separation ---
  [PASS] Exactly 1 direct job application exists in job_applications table
  [PASS] Exactly 1 referral request exists in referral_requests table
  [PASS] Direct job applications and referral requests operate as strictly distinct database workflows

--- SUITE 8: Opportunity Creator Closure & Suspended User Restrictions ---
  [PASS] Opportunity creator successfully closed published opportunity
  [PASS] Applications on closed opportunity rejected with OPPORTUNITY_NOT_PUBLISHED
  [PASS] Suspended user completely denied access to opportunities table via RLS

--- SUITE 9: Cleanup & Teardown ---
  [PASS] Targeted M5 test records cleanly removed

================================================================
M5 Verification Summary: 57/57 checks PASSED!
================================================================
```

### 4.2. Database & Platform Regressions

| Test Suite | Coverage | Result |
| :--- | :--- | :--- |
| **M2 Auth & Profiles Suite** (`verify-m2-auth-profiles.ts`) | Auth, MFA, AAL2, RLS, Storage, Profile guards | **36 / 36 PASSED (100%)** |
| **M3 Networking Suite** (`verify-m3-networking.ts`) | Directory, Search, Connections, Blocking, Contacts RPC | **57 / 57 PASSED (100%)** |
| **M4 Mentorship Suite** (`verify-m4-mentorship.ts`) | Mentor Profiles, Booking RPC, Buffers, Feedback | **48 / 48 PASSED (100%)** |
| **M5 Careers & Referrals Suite** (`verify-m5-careers-referrals.ts`) | Discovery, Moderation, Applications, Referrals, Locks | **57 / 57 PASSED (100%)** |
| **pgTAP Database Test Suite** (`npx supabase test db`) | 20 SQL test files across all 12 migrations and RLS | **203 / 203 PASSED (100%)** |
| **Auth Lifecycle Suite** (`auth_lifecycle_suite.ps1`) | Password strength, malformed email, role escalation | **0 failures (PASSED)** |
| **Storage Authorization Suite** (`storage_auth_suite.ps1`) | Avatar isolation, cross-user denial, suspended user | **0 failures (PASSED)** |
| **Mentorship Concurrency Suite** (`concurrency_test.ps1`) | Mentor race, 15m buffer bypass, exact boundary, student race | **0 failures (PASSED)** |
| **TypeScript Typecheck** (`npm run typecheck`) | Complete project AST verification | **0 errors (PASSED)** |
| **Production Build** (`npm run build`) | Vite production bundling with gzip chunking | **0 errors (PASSED in 7.89s)** |

---

## 5. Inventory of Files Created & Modified

### Created Files
1. `supabase/migrations/20261109000012_opportunity_resubmission_and_moderation_rpcs.sql` — Additive forward-only migration implementing `resubmit_opportunity`, `moderate_opportunity`, `request_job_referral`, `update_referral_status`, and updating trigger `trg_guard_opportunity_moderation_columns`.
2. `supabase/tests/database/19_m5_resubmit_and_moderation_rpcs.test.sql` — 15 pgTAP assertions testing Migration 12 RPCs, self-approval defenses, AAL2 requirement, and resubmission audit logs.
3. `src/types/careers.ts` — TypeScript definitions for opportunities, applications, referrals, internal notes, and status histories.
4. `src/hooks/useCareers.ts` — Custom React hook managing careers state, resume uploads ($\le 2$ MB PDF), signed URLs, opportunity CRUD, resubmissions, and referral workflows.
5. `src/features/careers/OpportunityCard.tsx` — Opportunity listing card with type badges, referral indicator, deadline warning, and action triggers.
6. `src/features/careers/OpportunityDetailModal.tsx` — Comprehensive opportunity modal with role overview, requirements, creator bio, and submission options.
7. `src/features/careers/OpportunityFormModal.tsx` — Modal for creating and editing opportunities with validation, referral capacity slider, and Admin feedback banner.
8. `src/features/careers/ApplicationSubmitModal.tsx` — Modal for direct job application submission with PDF resume validation.
9. `src/features/careers/ReferralRequestModal.tsx` — Modal for submitting referral requests with Statement of Purpose ($\ge 10$ chars) and resume upload.
10. `src/features/careers/OpportunityModerationQueue.tsx` — Admin queue component with AAL2 protection, complete inspection, and min-5-character feedback modals.
11. `src/features/careers/CareersRouteShell.tsx` — Multi-tab career hub dynamically adapted to caller role (Student, Alumni, Admin).
12. `scripts/verify-m5-careers-referrals.ts` — End-to-end automated verification script covering all 57 M5 assertions.
13. `docs/review/m5-verification.log` — Full execution log of the M5 dynamic test suite.
14. `docs/review/m5-runtime-evidence.zip` — Packaged archive containing all M5 source files, tests, and logs.

### Modified Files
1. `src/features/admin/AdminRouteShell.tsx` — Integrated tabbed navigation embedding the Opportunity Moderation Queue directly into the Admin Governance Console.
2. `src/types/database.types.ts` — Regenerated TypeScript types from local database schema via `npx supabase gen types typescript --local`.
3. `supabase/tests/database/07_migration_application_integrity.test.sql` — Updated migration count assertion to 12 sequential migrations.

---

## 6. Known Issues & Risk Assessment

- **Critical Issues:** 0
- **Important Issues:** 0
- **Minor Observations:** 0

All business workflows, database triggers, RLS policies, storage isolation rules, and permanent referral locks function cleanly and predictably under local runtime conditions.

---

## 7. Local Supabase Stack State & Hand-off

- **Local Stack:** Running healthy on Docker network `jklu-connect-local`.
  - PostgreSQL: `127.0.0.1:54322`
  - Kong Gateway: `127.0.0.1:54321`
  - Inbucket/Mailpit: `127.0.0.1:54324`
  - Studio: `127.0.0.1:54323`
- **Frontend Preview:** Active and healthy on `http://localhost:4173/` (Task `task-4181`).
- **Evidence Archive:** Persisted at `docs/review/m5-runtime-evidence.zip` and copied to artifact directory.

Milestone 5 (M5) is complete, verified, and locked. Standing by for project owner authorization before proceeding to Milestone 6 (M6: Consolidated Admin Dashboard).
