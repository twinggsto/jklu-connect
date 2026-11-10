# JKLU CONNECT — API, Database Functions & Service Contracts
**Document Version:** 2.0.6  
**Status:** SUBMITTED FOR STAKEHOLDER APPROVAL  
**Product Baseline:** PRD Version 1.2.1 (`docs/phase-1-product-requirements.md`)  
**Project Classification:** Academic College Demonstration Prototype  
**Budget Constraint:** **Mandatory $0/Month Absolute Zero-Cost Architecture**  
**Author:** Senior Software Architect & Lead Full-Stack Engineer  
**Date:** November 2026  

---

## 1. API Architecture & Tier Boundaries

JKLU CONNECT delineates API access into three clean tiers based on transactional complexity and security boundaries for the college demonstration prototype:

```mermaid
flowchart TD
    Client["React Client Application (Browser)"]
    
    subgraph Tier1 ["Tier 1: PostgREST Data API (Direct CRUD with RLS)"]
        DirectCRUD["User-Scoped Queries on Tables & Views"]
        Desc1["Used for: Profile edits, directory searches, connection queries, notifications"]
    end

    subgraph Tier2 ["Tier 2: PostgreSQL RPC Procedures (PL/pgSQL)"]
        AtomicRPC["Transactional Atomic Stored Procedures"]
        Desc2["Used for: Buffer-defended booking, referral locks, batch commits, contact sharing"]
    end

    subgraph Tier3 ["Tier 3: Supabase Edge Functions (Deno / TypeScript - 500k Free Calls/Mo)"]
        ServerlessWorker["Privileged Orchestration & Serverless Workers"]
        Desc3["Used for: Roster CSV parsing, alumni registration hash checks, retention purges"]
    end

    Client -->|Authenticated Read / Write| Tier1
    Client -->|Invoke Stored Procedure| Tier2
    Client -->|Call Privileged / Bulk Endpoint| Tier3
    Tier3 -->|Database Access via service_role| Tier2
```

### 1.1 Free-Tier API Execution Limits & Quotas
- **PostgREST Data API & RPCs:** Bound by Supabase Free shared CPU and 500 MB database allowance. Physical disk safeguard engages read-only mode at **95% of the 2 GB physical disk** (~1.9 GB). Initial platform footprint (~40–60 MB) + demo dataset (~35 MB) totals **~75–95 MB estimated**.
- **Network Egress:** 5 GB cached + 5 GB uncached bandwidth per month.
- **Edge Functions:** 500,000 invocations per month with **150-second wall-clock limit, 2-second CPU limit, and 256 MB RAM**.
- **Auth Mailer:** Rate-limited to **2 emails per hour AND sends strictly to registered Supabase project team members**. External email dispatch is disabled and the hosted email dispatch worker is explicitly deferred. Real email flows are tested locally via **Mailpit** (`http://localhost:54324`), while in-app notifications deliver 100% of hosted demo alerts synchronously inside business transactions.

### 1.2 Standardized Error Envelope
All API endpoints and RPC functions adhere to a standardized JSON error envelope:
```json
{
  "success": false,
  "error": {
    "code": "SLOT_OR_BUFFER_CONFLICT",
    "message": "The requested mentorship time slot or its mandatory 15-minute buffer is already booked.",
    "pg_code": "23P01",
    "details": {
      "slot_start": "2026-11-20T10:00:00Z",
      "conflicting_buffer_range": "[\"2026-11-20 09:45:00+00\",\"2026-11-20 11:00:00+00\")"
    }
  }
}
```

---

## 2. Comprehensive API & Function Contract Catalogue (26 Contracts)

---

### Contract 1: Student Registration Validation Hook
- **Tier:** Supabase Auth PostgreSQL Hook (`before_user_created`).
- **Purpose:** Server-side allow/deny gate enforcing `@jklu.edu.in` domain restriction for public student signups.
- **Caller:** Supabase Auth Engine.
- **Input Shape:**
  ```json
  {
    "email": "priyanshi.agnani@jklu.edu.in",
    "raw_user_meta_data": { "full_name": "Priyanshi Agnani" }
  }
  ```
- **Security Rule:** This hook is strictly an allow/deny gate; **it does NOT set `app_metadata`**. It validates the `@jklu.edu.in` suffix and rejects non-matching emails. A trusted database trigger assigns a provisional Student role, status `PENDING_EMAIL_VERIFICATION`, and `directory_visibility_consent = FALSE`. Client-supplied roles in `raw_user_meta_data` are completely ignored.
- **Output Shape (Success):** Returns `{ "decision": "continue" }`.
- **Error Cases:** `400 Bad Request` / `ERR_INVALID_DOMAIN` if email domain is not `@jklu.edu.in`. If Supabase free default mailer is throttled or recipient is not a team member, returns `429 Too Many Requests (EMAIL_RATE_LIMIT_EXCEEDED)`.

---

### Contract 2: Student Enrolment Linking & Prototype Demonstration Handling
- **Tier:** Database Trigger (`AFTER UPDATE OF email_confirmed_at ON auth.users`) & RPC (`link_student_roster_enrolment`).
- **Purpose:** Manages student enrolment linking.
- **College Prototype Reality:**
  - Student demonstration accounts are pre-seeded with **already linked synthetic enrolments** in `student_enrolments`.
  - The current `student_enrolments` schema requires a non-null `user_id` and does not support unlinked roster pre-matching by email prior to user creation; automated unlinked roster matching is deferred to post-MVP production.
  - If a live student signup is demonstrated during evaluation, the student registers with `@jklu.edu.in`. An administrator reviews the student's ID and links an enrolment record via the admin console (`verify_student_enrolment`). **This administrative action verifies student enrolment/identity against registrar records, but is NOT misrepresented as verifying email mailbox ownership.**

---

### Contract 3: Alumni Onboarding & Verification Submission
- **Tier:** Edge Function (`/functions/v1/alumni-register`).
- **Purpose:** Registers external alumni with personal email, server-computes and checks document SHA-256 hash, and provisions the user via the Supabase Admin API with server-controlled `app_metadata: { role: 'ALUMNI' }`.
- **Caller:** Public / Unverified Alumni User.
- **Input Shape:** Multipart form data containing email, password, full name, roll number, programme ID, graduation year, and Student ID scan file.
- **Server-Side Validation:** The Edge Function calculates the SHA-256 hash server-side from the file stream. Checks hash against `alumni_verifications` across states (`SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`). Calls `admin.createUser()` with service role credentials to securely provision role. `directory_visibility_consent` is initialized to `FALSE`.
- **Output Shape (Success):**
  ```json
  {
    "success": true,
    "user_id": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    "account_status": "PENDING_ALUMNI_VERIFICATION",
    "message": "Account created. Your student ID is under administrative review."
  }
  ```
- **Error Cases:** `409 Conflict` if duplicate file hash or roll number exists; `400 Bad Request` if file exceeds 5 MB or invalid MIME.

---

### Contract 4: Alumni Verification Decision
- **Tier:** PostgreSQL RPC Function (`approve_alumni_verification` / `reject_alumni_verification`).
- **Purpose:** Admin approves or rejects external alumni verification request.
- **Caller:** Administrator (`/app/admin/verifications`).
- **Authorization:** Role `ADMIN` with `AAL2` MFA assurance.
- **Input Shape:**
  ```json
  {
    "verification_id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "decision": "APPROVED",
    "admin_notes": "Cross-referenced with 2022 Convocation Gazette."
  }
  ```
- **Output Shape (Success):** HTTP 200 OK with `new_status: "ACTIVE"`.
- **Error Cases:** `401 Unauthorized` (`AAL2_MFA_REQUIRED`); `404 Not Found`; `409 Conflict` (already finalized).

---

### Contract 5: Student Enrolment Institutional Verification
- **Tier:** PostgreSQL RPC Function (`verify_student_enrolment`).
- **Purpose:** Admin confirms student enrolment record against university registrar records when demonstrated live.
- **Caller:** Administrator with `AAL2`.
- **Important Distinction:** This administrative review confirms student identity and enrollment status against university registrar records; **it does NOT verify email mailbox ownership**.
- **Input Shape:** `{ "enrolment_id": "c1d2e3f4-...", "is_verified": true, "admin_notes": "Verified against Registrar ERP records." }`.
- **Output Shape:** HTTP 200 OK with `is_institutionally_verified: true`, transitioning user to `ACTIVE`.

---

### Contract 6: Personal Email Migration for Converted Alumni
- **Tier:** Edge Function (`/functions/v1/migrate-primary-email`).
- **Purpose:** Allows a converted alumnus to migrate their authoritative login email to a verified personal email while retaining their `@jklu.edu.in` address in historical records.
- **Caller:** Authenticated Alumni (`role = 'ALUMNI'`).
- **Input Shape:** `{ "personal_email": "alumni.vikram@gmail.com" }`.
- **Execution Rules:** Checks if proposed email is verified in `user_emails` and not associated with another account in `auth.users` or `user_emails`. Updates `auth.users.email`, `public.users.email`, and sets `is_primary_login = TRUE`.
- **Error Cases:** `409 Conflict` if email already in use; `400 Bad Request` if unverified.

---

### Contract 7: Account Password Recovery
- **Tier:** Supabase Auth (`/auth/v1/recover`).
- **Purpose:** Dispatches secure password recovery link to user's registered primary email.
- **Caller:** Unauthenticated User.
- **Input Shape:** `{ "email": "user@jklu.edu.in" }`.
- **Output Shape:** HTTP 200 OK (generic response to prevent email enumeration). On hosted Free plan, rate-limited to 2 emails/hour and restricted to project team members; local testing utilizes Mailpit.

---

### Contract 8: Profile Updates & Explicit Directory Opt-In
- **Tier:** PostgREST Data API (`PATCH /rest/v1/users?id=eq.{auth.uid()}`).
- **Purpose:** Updates self profile bio, headline, links, and explicit directory visibility consent.
- **Caller:** Authenticated User (Self).
- **Authorization:** RLS policy (`auth.uid() = id`). Column grants and guard trigger block updates to `role`, `account_status`, or `email`.
- **Consent Rule:** `directory_visibility_consent` is `FALSE` by default; user must affirmatively set it to `true` to appear in the directory.
- **Input Shape:**
  ```json
  {
    "headline": "Product Designer at FinTech Studio",
    "bio": "Alumni class of 2021 passionate about UX research.",
    "directory_visibility_consent": true
  }
  ```
- **Output Shape:** HTTP 200 OK with updated row.

---

### Contract 9: Public Directory Discovery
- **Tier:** PostgREST Data API (`GET /rest/v1/profile_directory_view`).
- **Purpose:** Queries published profiles filtered by keyword, domain, and skills. Exposes `avatar_storage_path` rather than permanent URLs; hides private phone numbers and personal emails.
- **Underlying RLS & Execution:** View executes with `WITH (security_invoker = true)`. Authenticated users have column SELECT grants on safe fields of `public.users` and an RLS policy permitting access to active rows where `directory_visibility_consent = TRUE` and `is_unblocked_with(id) = TRUE`.
- **Caller:** Authenticated User with `is_caller_active() = TRUE`.
- **Query Parameters:** `?role=eq.ALUMNI&skills->>domain=eq.Design&limit=20`.
- **Output Shape:** Array of safe public profile objects.

---

### Contract 10: Connection Request & Acceptance
- **Tier:** PostgREST API (`POST /rest/v1/connection_requests`) & RPC (`respond_to_connection_request`).
- **Purpose:** Initiates peer connection request; recipient accepts or declines.
- **Caller:** Authenticated User with `is_caller_active() = TRUE`.
- **Input Shape (`respond_to_connection_request`):** `{ "request_id": "e7f8a9b0-...", "action": "ACCEPT" }`.
- **Output Shape:** HTTP 200 OK with `connection_id` and `status: "ACCEPTED"`.

---

### Contract 11: Connection Blocking & User Reporting
- **Tier:** PostgREST API (`POST /rest/v1/user_blocks`) & (`POST /rest/v1/reports`).
- **Purpose:** Blocks a user (bidirectionally masking profile and preventing interactions without exposing third-party blocks) and submits a safety report to Admins.
- **Caller:** Authenticated User with `is_caller_active() = TRUE`.
- **Input Shape (`submit_report`):**
  ```json
  {
    "reported_user_id": "b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e",
    "target_entity_type": "USER",
    "target_entity_id": "b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e",
    "category": "HARASSMENT",
    "reason": "Repeated unsolicited spam messages."
  }
  ```
- **Output Shape:** HTTP 201 Created. Note: `target_entity_type` restricted to `USER`, `OPPORTUNITY`, `REVIEW`.

---

### Contract 12: Contact Sharing Consent & Audited Retrieval
- **Tier:** PostgreSQL RPC (`set_contact_sharing_consent` & `get_user_contact_details`).
- **Purpose:** Grants bilateral consent to share email/phone; retrieves consented contact details with bidirectional block checks via `is_unblocked_with(target_user_id)`.
- **Caller:** Authenticated Connected User with `is_caller_active() = TRUE` or Admin with AAL2.
- **Input Shape (`get_user_contact_details`):** `{ "target_user_id": "b2c3d4e5-..." }`.
- **Output Shape:** Returns contact details if mutual active connection and sharing consent exist, or if Admin with audit log. Otherwise raises `P0001 (CONTACT_ACCESS_DENIED)`.

---

### Contract 13: Mentor Availability Rule Definition
- **Tier:** PostgREST Data API (`POST /rest/v1/mentor_availabilities`).
- **Purpose:** Alumni mentor configures recurring weekly availability window in their configured timezone.
- **Caller:** Authenticated Alumni Mentor with `is_caller_active() = TRUE`.
- **Input Shape:** `{ "day_of_week": 2, "start_time": "18:00:00", "end_time": "20:00:00" }`.
- **Output Shape:** HTTP 201 Created.

---

### Contract 14: Mentorship Request Submission & Lifecycle
- **Tier:** PostgREST Data API (`POST /rest/v1/mentorship_requests`) & RPC (`respond_to_mentorship_request`).
- **Purpose:** Student requests mentorship with an alumni mentor. Alumnus can accept, decline, or propose an alternative time slot.
- **Caller:** Authenticated Student (`role = 'STUDENT' AND is_caller_active() = TRUE`).
- **Input Shape:**
  ```json
  {
    "mentor_id": "b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e",
    "focus_topic": "Portfolio Review for Industrial Design",
    "message": "Looking for feedback on capstone design portfolio."
  }
  ```
- **Lifecycle States:** `PENDING` $\rightarrow$ `ALTERNATIVE_PROPOSED` / `ACCEPTED` / `DECLINED`.
- **Output Shape:** HTTP 201 Created. Status initialized to `PENDING`.
- **Error Cases:** `409 Conflict` if an active request (`PENDING`, `ALTERNATIVE_PROPOSED`, `ACCEPTED`) already exists for this pair.

---

### Contract 15: Atomic Mentorship Session Booking (Bidirectional Buffer Defense)
- **Tier:** PostgreSQL RPC Function (`book_mentorship_session`).
- **Purpose:** Books an approved 45-minute session, enforcing the mandatory 15-minute mentor buffer and student non-overlap natively via `tstzrange` and dual GiST exclusion constraints.
- **Caller:** Authenticated Student with `is_caller_active() = TRUE`.
- **Precondition Validations in RPC:**
  1. Caller matches `request.student_id`.
  2. Request status is strictly `ACCEPTED` (or student accepts proposed alternative).
  3. Mentor profile `is_accepting_mentees = TRUE` and active mentees within `max_active_mentees`.
  4. Selected time matches mentor's configured availability window in `mentor_availabilities`.
  5. Booking notice: minimum 24 hours in advance, maximum 14 days ahead.
  6. Active booking limit: student has at most 2 pending/confirmed sessions.
  7. Exactly 45-minute duration enforced (`session_end = session_start + INTERVAL '45 minutes'`).
  8. Exactly 15-minute buffer enforced via `buffered_slot = tstzrange(session_start - INTERVAL '15 minutes', session_end + INTERVAL '15 minutes')`.
- **Database Engine Defenses:**
  - `ex_no_overlapping_mentor_sessions`: Excludes overlapping `buffered_slot` for the mentor.
  - `ex_no_overlapping_student_sessions`: Excludes overlapping `scheduled_slot` for the student across any mentors.
- **Input Shape:** `{ "request_id": "3a4b5c6d-...", "session_start": "2026-11-20T10:00:00Z" }`.
- **Output Shape (Success):** HTTP 201 Created with session details; request transitions to `SCHEDULED`.
- **Error Cases:** `409 Conflict` / `23P01` on mentor buffer conflict or student overlap.

---

### Contract 16: Mentorship Session Cancellation
- **Tier:** PostgreSQL RPC Function (`cancel_mentorship_session`).
- **Purpose:** Cancels confirmed session, releases calendar buffer, and records cancellation reason.
- **Caller:** Session Participant (Student or Mentor).
- **Rule:** If cancellation occurs within 24 hours of `session_start`, `cancellation_reason` is mandatory (min 20 characters), logged in `session_status_history`. Request transitions to `CANCELLED`.
- **Input Shape:** `{ "session_id": "d1e2f3a4-...", "reason": "Sudden university exam rescheduling." }`.
- **Output Shape:** HTTP 200 OK with `status: "CANCELLED_BY_STUDENT"` or `"CANCELLED_BY_MENTOR"`.

---

### Contract 17: Mentorship Session Completion
- **Tier:** PostgreSQL RPC Function (`complete_mentorship_session`).
- **Purpose:** Marks session as `COMPLETED` or `NO_SHOW` after `session_end` has passed. Transitions request to `COMPLETED`.
- **Caller:** Session Participant or Admin.
- **Input Shape:** `{ "session_id": "d1e2f3a4-...", "status": "COMPLETED" }`.
- **Output Shape:** HTTP 200 OK.

---

### Contract 18: Session Feedback & Rating Submission
- **Tier:** PostgREST Data API (`POST /rest/v1/session_feedback`).
- **Purpose:** Student submits 1–5 star rating and feedback upon session completion.
- **Caller:** Authenticated Student with `is_caller_active() = TRUE`.
- **Precondition:** Session status must be `COMPLETED`; verifies `session_id`, `student_id`, and `mentor_id` belong together.
- **Input Shape:** `{ "session_id": "d1e2f3a4-...", "mentor_id": "b2c3d4e5-...", "rating": 5, "feedback_text": "Invaluable UX insights.", "is_public": true }`.
- **Output Shape:** HTTP 201 Created. Request transitions to `FEEDBACK_SUBMITTED`; trigger recalculates mentor's `average_rating`.

---

### Contract 19: Opportunity Submission & Moderation
- **Tier:** PostgREST API (`POST /rest/v1/opportunities`) & RPC (`moderate_opportunity`).
- **Purpose:** Alumni submits career listing (defaults to `PENDING_APPROVAL`); Admin reviews, approves, requests changes, or rejects.
- **Allowed Types:** `'INTERNSHIP', 'FULL_TIME', 'PART_TIME', 'RESEARCH_PROJECT', 'CO_OP'`.
- **Caller:** Alumni (submit) / Admin with AAL2 (moderate).
- **Input Shape (`moderate_opportunity`):**
  ```json
  {
    "opportunity_id": "e5f6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b",
    "decision": "APPROVED_PUBLISHED", // "APPROVED_PUBLISHED" | "CHANGES_REQUESTED" | "REJECTED"
    "moderation_notes": "Approved for campus publication."
  }
  ```
- **Output Shape:** HTTP 200 OK.

---

### Contract 20: Opportunity Resubmission
- **Tier:** PostgreSQL RPC Function (`resubmit_opportunity`).
- **Purpose:** Creator resubmits an opportunity after revising content following a `CHANGES_REQUESTED` decision.
- **Caller:** Opportunity Creator (Authenticated).
- **Execution Rules:**
  1. Verifies `creator_id = auth.uid()`.
  2. Verifies current status is strictly `'CHANGES_REQUESTED'`.
  3. Verifies `application_deadline > NOW()` and required fields are populated.
  4. Transitions `status = 'PENDING_APPROVAL'`.
  5. Inserts audit record in `administrative_audit_logs`.
- **Input Shape:** `{ "opportunity_id": "e5f6a7b8-..." }`.
- **Output Shape:** HTTP 200 OK with `status: "PENDING_APPROVAL"`.

---

### Contract 21: Direct Job Application Submission & Withdrawal
- **Tier:** PostgREST Data API (`POST /rest/v1/job_applications` & `PATCH /rest/v1/job_applications`).
- **Purpose:** Student or Alumni applies for a job with a 2 MB resume; can withdraw if necessary.
- **Caller:** Authenticated Student or Alumni with `is_caller_active() = TRUE`.
- **Input Shape:** `{ "opportunity_id": "e5f6a7b8-...", "resume_storage_path": "application-resumes/user-123/cv.pdf", "cover_note": "Experienced in React." }`.
- **Application States:** `DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `SHORTLISTED`, `DECLINED`, `WITHDRAWN`, `CLOSED_EXPIRED`.
- **Active Partial Index:** Guarded by `uq_active_application_per_user_opp` on `('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED')`.
- **Output Shape:** HTTP 201 Created.

---

### Contract 22: Referral Request Submission & Permanent Lock Enforcement
- **Tier:** PostgreSQL RPC Functions (`request_job_referral` & `update_referral_status`).
- **Purpose:** Submits internal referral request (locks opportunity row with `FOR UPDATE` to check `max_referral_slots` capacity and locks 1 active referral per opportunity); reviewing alumnus transitions status.
- **Caller:** Student (request) / Alumni Reviewer (transition).
- **PRD Invariant & Permanent Lock:**
  - Active States (Locked): `'REQUESTED'`, `'REVIEWING'`, `'ACCEPTED'`, `'SUBMITTED_TO_EMPLOYER'`.
  - Successful Terminal Outcomes (Permanently Locked): `'EMPLOYER_ACCEPTED'`, `'HIRED'`. A hired candidate cannot submit another referral for this opportunity.
  - Unsuccessful Terminal States (Lock Released): `'DECLINED'`, `'WITHDRAWN'`, `'REJECTED_BY_EMPLOYER'`, `'EXPIRED'`.
- **Input Shape (`update_referral_status`):**
  ```json
  {
    "referral_id": "7b8c9d0e-1f2a-3b4c-5d6e-7f8a9b0c1d2e",
    "new_status": "EMPLOYER_ACCEPTED",
    "notes": "Candidate passed employer screening."
  }
  ```
- **Output Shape:** HTTP 200 OK with updated referral state.

---

### Contract 23: Academic Completion Batch Dry-Run Staging
- **Tier:** Supabase Edge Function (`/functions/v1/completion-import?dry_run=true`).
- **Purpose:** Parses registrar CSV, stages rows in `completion_staged_records`, and returns row diagnostics.
- **Caller:** Administrator with `AAL2`.
- **Verification Rule:** Rejects automatic conversion if programme configuration in `academic_programmes` is marked `PROVISIONAL`.
- **Output Shape:**
  ```json
  {
    "success": true,
    "batch_id": "f1e2d3c4-b5a6-7890-1234-56789abcdef0",
    "total_rows": 320,
    "valid_rows": 318,
    "error_rows": 2,
    "errors": [
      { "row": 45, "roll_number": "2020BTECH099", "error": "Unknown programme code: BBA_UNKNOWN" },
      { "row": 112, "roll_number": "2020BDES015", "error": "Programme BBA_FINTECH is PROVISIONAL; cannot auto-convert" }
    ],
    "eligible_for_commit": false
  }
  ```

---

### Contract 24: Academic Completion Batch Commit
- **Tier:** PostgreSQL RPC Function (`commit_completion_batch`).
- **Purpose:** Re-validates staged rows; if any unhandled error rows exist, aborts. Commits valid rows, transitioning eligible students to Alumni role and logging audit events.
- **Caller:** Administrator with `AAL2`.
- **Input Shape:** `{ "batch_id": "f1e2d3c4-b5a6-7890-1234-56789abcdef0", "idempotency_key": "IDEM-2026-001" }`.
- **Output Shape:** HTTP 200 OK with `converted_count: 318`.

---

### Contract 25: Account Suspension & Immediate Access Invalidation
- **Tier:** PostgreSQL RPC Function (`admin_suspend_account`).
- **Purpose:** Suspends a user account and immediately cuts off database access.
- **Caller:** Administrator with `AAL2`.
- **Revocation Semantics:**
  - Revoking refresh sessions in `auth.refresh_tokens` prevents subsequent token refresh, but does NOT invalidate already-issued stateless access JWTs immediately.
  - Immediate data access rejection is enforced at the database kernel: `admin_suspend_account` sets `public.users.account_status = 'SUSPENDED'`.
  - Every PostgREST request and RPC evaluates `is_caller_active()`, immediately rejecting queries by suspended users with empty sets or 403 Forbidden.
- **Input Shape:** `{ "user_id": "a1b2c3d4-...", "reason": "Violation of university code of conduct." }`.
- **Output Shape:** HTTP 200 OK with `account_status: "SUSPENDED"`.

---

### Contract 26: In-App Notification Center & Deferred Dispatch Worker
- **Tier:** Transactional Database Trigger & Table `public.notifications`.
- **Purpose:** 100% of event alerts (mentorship bookings, opportunity decisions, referral changes) are written synchronously inside the transaction that performs the business action into `public.notifications` at $0 cost.
- **Deferred Worker:** External email dispatch is disabled and the hosted background email worker (`notification_outbox` processing) is **explicitly deferred** for the college prototype due to the 2 emails/hour free rate limit and team-member sending restrictions.
- **Caller:** Internal PostgreSQL triggers / RPCs.
- **Output Shape:** In-app notification available immediately upon query by recipient (`auth.uid() = user_id`).
