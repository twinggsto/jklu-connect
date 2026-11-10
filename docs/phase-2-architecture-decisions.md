# JKLU CONNECT — Architecture Decision Records (ADRs)
**Document Version:** 2.0.6  
**Status:** SUBMITTED FOR STAKEHOLDER APPROVAL  
**Product Baseline:** PRD Version 1.2.1 (`docs/phase-1-product-requirements.md`)  
**Project Classification:** Academic College Demonstration Prototype  
**Budget Constraint:** **Mandatory $0/Month Absolute Zero-Cost Architecture**  
**Author:** Principal Software Architect & Technical Lead  
**Date:** November 2026  

---

## Index of Architecture Decision Records

- [ADR-001: Frontend Architecture, SPA Token Storage & Session Management](#adr-001-frontend-architecture-spa-token-storage--session-management)
- [ADR-002: Backend Platform & Zero-Cost Infrastructure Strategy](#adr-002-backend-platform--zero-cost-infrastructure-strategy)
- [ADR-003: Database Access, Column-Level Privacy & Projection Views](#adr-003-database-access-column-level-privacy--projection-views)
- [ADR-004: Identity, Multi-Email Architecture & Trusted Registration Provenance](#adr-004-identity-multi-email-architecture--trusted-registration-provenance)
- [ADR-005: Object Storage Privacy, Consent-Gated Avatars & Document Limits](#adr-005-object-storage-privacy-consent-gated-avatars--document-limits)
- [ADR-006: Mentorship Concurrency, Buffer Reservation via `tstzrange` & Referral Permanent Lock](#adr-006-mentorship-concurrency-buffer-reservation-via-tstzrange--referral-permanent-lock)
- [ADR-007: Background Scheduling, Transactional Outbox & Notification Strategy](#adr-007-background-scheduling-transactional-outbox--notification-strategy)
- [ADR-008: Zero-Cost Environment Strategy, Cloudflare Pages Free & Supabase CLI v3 Backups](#adr-008-zero-cost-environment-strategy-cloudflare-pages-free--supabase-cli-v3-backups)

---

### ADR-001: Frontend Architecture, SPA Token Storage & Session Management

- **Status:** SUBMITTED FOR STAKEHOLDER APPROVAL
- **Context:** JKLU CONNECT requires a responsive, high-performance web interface serving Students, Alumni, and Administrators for an academic college demonstration. PRD v1.2.1 Section 4.1 mentions storing session tokens in secure `HttpOnly` cookies. However, the standard Supabase JavaScript client running in a client-side Vite React SPA stores tokens in `localStorage`. Client-side JavaScript cannot set or read `HttpOnly` cookies without an active server-side Backend-For-Frontend (BFF) proxy. Under the absolute $0/month budget constraint, deploying and operating an external server or paid Edge proxy to manage cookies is prohibited.
- **Options Considered:**
  1. *React 18+ SPA with Vite and Supabase JS Client (PKCE flow, short-lived 60m JWTs, strict CSP, and database-level authorization revocation at $0/mo on Cloudflare Pages).*
  2. *Next.js 14+ / Remix SSR Architecture with server-managed `HttpOnly` session cookies (requires active server runtime; higher hosting complexity).*
  3. *Client-side React SPA paired with a dedicated Cloudflare Worker / Node.js BFF reverse proxy managing `HttpOnly` cookies (introduces worker maintenance and potential billing overages).*
- **Decision:** Adopt **Option 1 (React 18+ SPA with Vite & PKCE Auth Flow)**, and formally request stakeholder approval to amend the PRD requirement for `HttpOnly` cookies to reflect client-side PKCE token management with database-level session revocation.
- **Rationale:**
  - 95% of JKLU CONNECT workflows (directory searches, scheduling, profile edits, admin verification, and roster imports) are private, authenticated interactions that gain zero benefit from Server-Side Rendering (SSR).
  - Deploying a client SPA to Cloudflare Pages Free provides **100% free hosting with unlimited static bandwidth** and zero maintenance overhead.
  - Option 1 mitigates XSS token theft via strict Content Security Policy (CSP), React JSX auto-escaping, DOMPurify sanitization, and 60-minute JWT lifetimes with automatic rotation.
  - **Immediate Access Revocation Semantics:** Revoking refresh sessions in GoTrue prevents future token renewal, but stateless access JWTs remain cryptographically valid until expiration (up to 60 minutes). Therefore, the immediate authoritative defense is enforced directly at the PostgreSQL layer: every RLS policy and RPC checks `account_status = 'ACTIVE'` via `is_caller_active()`. When an account is suspended, all subsequent database queries are rejected the millisecond the status changes, eliminating dependence on browser-managed force-logouts. Self-service exceptions are strictly limited to core status inspection, password recovery, and support contacts.
- **Consequences:**
  - Token is accessible to client JavaScript running on the origin; absolute defense relies on eliminating XSS vectors via CSP headers and database status verification.
- **Risks:** XSS token exfiltration. *Mitigation:* Strict CSP disallowing `unsafe-inline` scripts; automated dependency vulnerability scanning via Snyk/npm audit in CI/CD.
- **Reversibility:** High. Standard React code easily portable to an SSR framework if an institutional budget is provided in future phases.

---

### ADR-002: Backend Platform & Zero-Cost Infrastructure Strategy

- **Status:** SUBMITTED FOR STAKEHOLDER APPROVAL
- **Context:** The platform requires relational data persistence, atomic concurrency control for scheduling, secure document handling, and administrative batch roster ingestion under a **mandatory $0/month absolute budget constraint**.
- **Options Considered:**
  1. *Managed Supabase Platform (Free Tier: 500 MB DB allowance, 2 GB physical disk threshold with 95% read-only safeguard, 1 GB Storage, 5 GB cached + 5 GB uncached Egress, 50k MAU, 500k Edge Functions at $0.00/month).*
  2. *Custom Node.js Backend on Free Cloud VMs (e.g. Oracle Cloud Free / Render Free tier with sleep timeouts and unmanaged Linux maintenance).*
  3. *Paid Supabase Pro Tier / AWS Infrastructure (Explicitly prohibited by university budget constraint).*
- **Decision:** Adopt **Option 1 (Supabase Free Plan)**. Total recurring cost: **$0.00/month**.
- **Rationale:**
  - Supabase Free tier provides a fully managed PostgreSQL 15+ database with Row Level Security (RLS), ACID transactions, temporal exclusion constraints (`tstzrange`), Auth engine, and 1 GB object storage with zero credit card requirement or billing risk.
  - All paid add-ons are strictly disabled: zero compute upgrades, no paid custom domains, no automated daily/PITR backups, no paid transactional email.
  - 500 MB database allowance easily supports the complete college demonstration dataset. System schemas (~40–60 MB) + synthetic dataset (~35 MB) totals **~75–95 MB estimated** (<19% of allowance).
  - Physical disk read-only safeguard triggers at **95% of the 2 GB physical disk** (~1.9 GB), not simply upon crossing the 500 MB logical database allowance.
  - Edge Functions provide 500k free invocations/month with 150-second wall-clock limit, 2-second CPU limit, and 256 MB RAM.
  - **Email Strategy for Demonstration:** Built-in Auth sender is rate-limited to 2 emails/hour AND sends strictly to registered Supabase project team members. Live demonstration uses pre-seeded synthetic personas with pre-confirmed emails (`email_confirmed_at = NOW()`), local Mailpit (`http://localhost:54324`) for local email flow testing, and in-app notifications for 100% of hosted demo alerts. External email dispatch is disabled and the hosted email worker is deferred.
- **Consequences:**
  - System must gracefully handle free-tier constraints: 7-day low-activity pause rule and email provider restrictions.
- **Risks:** Inactivity pause after 7 days of low activity. *Mitigation:* Documented unpause procedure in Supabase Dashboard and client-side connection health check.
- **Reversibility:** High. 100% standard PostgreSQL 15 SQL; database can be exported via `supabase db dump --remote` at any time.

---

### ADR-003: Database Access, Column-Level Privacy & Projection Views

- **Status:** SUBMITTED FOR STAKEHOLDER APPROVAL
- **Context:** PostgreSQL RLS operates at row granularity; it does not automatically mask individual columns. Direct queries on `public.users` would expose private phone numbers and personal emails to directory searches if those columns were selectable. Additionally, client updates to `users` and `opportunities` must not be able to mutate protected system fields, and users must not be published to the directory without explicit opt-in consent.
- **Options Considered:**
  1. *Direct Table Access with PostgreSQL Column-Level Privileges (`REVOKE SELECT(phone_number, email) ON users FROM authenticated`).*
  2. *Separate `users` (private account) and `profiles` (public attributes) tables.*
  3. *Secure Database Projection View (`profile_directory_view` with `security_invoker = true`), Column-Level UPDATE Grants with Guard Triggers on `users` and `opportunities`, and Audited RPCs (`get_user_contact_details`, `resubmit_opportunity`).*
- **Decision:** Adopt **Option 3: Secure Projection View with Column Grants, Guard Triggers, and Dedicated RPCs**.
- **Rationale:**
  - `users.directory_visibility_consent` defaults strictly to `FALSE`. Profiles are hidden from the directory until affirmative consent is submitted.
  - A secure database projection view (`profile_directory_view`) cleanly exposes only public, consented attributes (`full_name`, `headline`, `bio`, `avatar_storage_path`, `skills`, `timezone`) while filtering out blocked users bidirectionally via `is_unblocked_with(u.id)`. Scoping the block check to `auth.uid()` prevents exposing third-party block relationships.
  - **Underlying RLS for Projection View:** Because the view uses `WITH (security_invoker = true)`, an underlying RLS SELECT policy is specified on `public.users` permitting authenticated users to read rows where `account_status = 'ACTIVE'`, `directory_visibility_consent = TRUE`, and `is_unblocked_with(id) = TRUE`. Column privileges revoke direct SELECT on `email` and `phone_number`.
  - Column grants `REVOKE UPDATE (role, account_status, email) ON users FROM authenticated`, reinforced by an immutable guard trigger `trg_guard_user_columns`. Modifying protected columns requires **BOTH Administrator role AND AAL2 MFA** (`is_admin(auth.uid()) AND (auth.jwt() ->> 'aal' = 'aal2')`).
  - Private contact fields (`email`, `phone_number`) are accessible exclusively through `get_user_contact_details()` with `SET search_path = ''`, verifying active status, absence of blocks, mutual connection, and explicit sharing consent, or logging an administrative audit record for privileged AAL2 access.
  - Opportunity resubmission is encapsulated in `resubmit_opportunity()`, ensuring creators can transition listings from `CHANGES_REQUESTED` to `PENDING_APPROVAL` without granting direct update permissions on `opportunities.status`.
- **Consequences:**
  - Frontend directory components query `profile_directory_view` rather than the base `users` table.
- **Risks:** Performance of `security_invoker` view joins. *Mitigation:* Backed by composite indexes on `(role, account_status, directory_visibility_consent)`.
- **Reversibility:** High. Standard SQL view definitions.

---

### ADR-004: Identity, Multi-Email Architecture & Trusted Registration Provenance

- **Status:** SUBMITTED FOR STAKEHOLDER APPROVAL
- **Context:** PRD v1.2.1 mandates strict `@jklu.edu.in` enforcement for students, while external alumni may register with personal emails. Converted alumni must retain their original `user_id`, historical institutional email, and connections while logging in with a verified personal email. Programme configuration safety and composite academic integrity must also be enforced.
- **Options Considered:**
  1. *Single Email Column with Client-Supplied Role Flags in Metadata.*
  2. *Decoupled Multi-Email Model (`auth.users.email` as primary login, `public.user_emails` as multi-address ledger, Before User Created Hook as allow/deny gate, trusted server-side onboarding Edge Function for alumni, composite programme constraints, and database triggers for role provisioning).*
- **Decision:** Adopt **Option 2: Decoupled Multi-Email Model with Server-Enforced Provenance and Programme Verification**.
- **Rationale:**
  - Client-supplied metadata (`raw_user_meta_data`) is completely untrusted. The `before_user_created` Auth Hook acts strictly as an **allow/deny gate**, rejecting non-`@jklu.edu.in` signups in the student flow. **It does NOT set `app_metadata`.**
  - A trusted database trigger detects institutional email signups and provisions a provisional Student account (`role = 'STUDENT'`, `account_status = 'PENDING_EMAIL_VERIFICATION'`, `directory_visibility_consent = FALSE`).
  - Alumni registration is routed through a dedicated Edge Function (`alumni-register`), which calculates SHA-256 file hashes server-side and uses the **Supabase Admin API (Service Role)** to call `admin.createUser()` with server-controlled `app_metadata: { role: 'ALUMNI' }`.
  - Admin accounts are provisioned exclusively via CLI migrations with server-controlled `app_metadata: { role: 'ADMIN' }`.
  - **Programme Configuration Safety:** Only programmes marked `INSTITUTIONALLY_VERIFIED` in `academic_programmes` can trigger automatic student-to-alumni conversions. A composite foreign key `(cohort_id, programme_id)` on `student_enrolments` referencing `academic_cohorts(id, programme_id)` mathematically guarantees that student enrolments cannot mismatch their cohort's degree programme.
  - **College Prototype Roster Simplification:** Synthetic student demo accounts are pre-seeded with already linked enrolments in `student_enrolments`. The current schema does not support unlinked roster pre-matching by email prior to user creation; automated unlinked roster matching is deferred to post-MVP production. If a live student signup is demonstrated, an administrator links the enrolment record via the admin console, confirming student identity/enrolment, **not email mailbox ownership**.
  - Migrating primary login to a personal email requires email verification, collision checks against `auth.users` and `user_emails`, updating `auth.users.email`, and flipping `user_emails.is_primary_login = TRUE`. User UUID identity remains completely unchanged.
- **Consequences:**
  - Direct updates to `user_emails.is_primary_login` are revoked; updates must go through the migration procedure.
- **Risks:** Stale JWT claims upon role transition. *Mitigation:* Database RPC updates custom JWT claims and invalidates existing refresh tokens via GoTrue Admin API.
- **Reversibility:** High. Standard relational identity modeling.

---

### ADR-005: Object Storage Privacy, Consent-Gated Avatars & Document Limits

- **Status:** SUBMITTED FOR STAKEHOLDER APPROVAL
- **Context:** JKLU CONNECT handles sensitive identity documents: JKLU Student ID card scans (for external alumni vetting), student Resumes/CVs, and profile avatars under a **1 GB free object storage quota**.
- **Options Considered:**
  1. *Public Storage Buckets with Obfuscated File Paths.*
  2. *Private Storage Buckets (3 Buckets) with Row Level Security, Consent-Gated Avatars, 2 MB Resume Caps, 500 KB Avatar Caps, and Time-Limited Signed URLs.*
- **Decision:** Adopt **Option 2: Private Storage Buckets with Strict Free Quota Engineering**.
- **Rationale:**
  - Supabase Storage policies leverage PostgreSQL RLS directly at $0 cost. Access to `verification-documents` and `application-resumes` is denied to unauthenticated users and unauthorized peers.
  - Pre-signed download URLs enforce strict time-to-live (TTL):
    - Student ID Scans: **$\le 15$ minutes** (Admin vetting only).
    - Resumes/CVs: **$\le 60$ minutes** (Applicant, creator, and assigned `reviewer_id`).
  - Resume file size is strictly capped at **2 MB** (matching PRD v1.2.1), capping active resume storage at ~500 MB estimated.
  - Profile avatars in `profile-avatars` are stored privately, capped at **500 KB** (stored in WebP/JPEG format), and consent-gated: only users with `directory_visibility_consent = TRUE` and `account_status = 'ACTIVE'` generate readable pre-signed URLs ($\le 120$ minutes).
  - Student ID scans are permanently purged 90 days after review decision via daily cron `trigger_document_retention_purge()` and Edge Function `purge-expired-docs`. A SHA-256 hash is retained in the database record to prevent re-submission of duplicate scanned image files.
- **Consequences:**
  - Clients must request pre-signed URLs dynamically before rendering resume links or verification previews.
- **Risks:** Storage exhaustion if purge fails. *Mitigation:* 90-day retention worker executes daily; manual storage cleanup can be triggered via Admin Console.
- **Reversibility:** High. Standard S3-compatible signed URL semantics.

---

### ADR-006: Mentorship Concurrency, Buffer Reservation via `tstzrange` & Referral Permanent Lock

- **Status:** SUBMITTED FOR STAKEHOLDER APPROVAL
- **Context:** PRD v1.2.1 Section 5.3 mandates exactly 45-minute mentorship sessions with a mandatory minimum 15-minute buffer between sessions for the same mentor. Students cannot have overlapping sessions across mentors. Booking requires minimum 24 hours advance notice, within a 14-day window, and a maximum of 2 active sessions per student. In parallel, referral concurrency must enforce the permanent lock rule on successful outcomes per PRD Section E.2.
- **Options Considered:**
  1. *Application-Layer Checks (Node.js / Express query followed by insert).*
  2. *Redis Distributed Locks (Redlock — requires paid Redis instance).*
  3. *Native PostgreSQL Time-Zone Aware Range Types (`tstzrange`) with Dual GiST Exclusion Constraints (`btree_gist`), Row-Level Locking (`SELECT ... FOR UPDATE`), and Permanent Referral Lock Index.*
- **Decision:** Adopt **Option 3: Native PostgreSQL `tstzrange` with Dual GiST Exclusion Constraints and Permanent Referral Lock**.
- **Rationale:**
  - PostgreSQL natively provides `tstzrange` (time-zone-aware timestamp ranges) and GiST exclusion constraints (`EXCLUDE USING gist`) inside the free PostgreSQL database.
  - **Dual Engine Exclusion Invariants:**
    1. Mentor buffer invariant: `ex_no_overlapping_mentor_sessions` enforces `mentor_id WITH =, buffered_slot WITH &&`.
    2. Student non-overlap invariant: `ex_no_overlapping_student_sessions` enforces `student_id WITH =, scheduled_slot WITH &&`.
  - Booking procedure `book_mentorship_session()` executes `SELECT ... FOR UPDATE` on `mentor_profiles` to serialize access to the mentor's calendar, while both GiST exclusion constraints act as unbypassable engine-level safety nets.
  - **Mentorship Request State Machine:** Aligns with PRD states (`PENDING`, `ALTERNATIVE_PROPOSED`, `ACCEPTED`, `SCHEDULED`, `DECLINED`, `CANCELLED`, `EXPIRED`, `COMPLETED`, `FEEDBACK_SUBMITTED`).
  - **Referral Concurrency & Permanent Lock:** `referral_requests` enforces at most 1 active referral per student per opportunity using a partial unique index on the 4 active states (`'REQUESTED'`, `'REVIEWING'`, `'ACCEPTED'`, `'SUBMITTED_TO_EMPLOYER'`) AND successful outcomes (`'EMPLOYER_ACCEPTED'`, `'HIRED'`). This permanently locks hired candidates from submitting second referrals for the same job, strictly satisfying PRD Section E.2. Only unsuccessful outcomes (`DECLINED`, `WITHDRAWN`, `REJECTED_BY_EMPLOYER`, `EXPIRED`) release the unique index lock.
- **Consequences:**
  - Exclusion violations (`23P01`) are trapped in the RPC and mapped to HTTP `409 Conflict` with a user-friendly JSON error code `SLOT_OR_BUFFER_CONFLICT`.
- **Risks:** None. Standard PostgreSQL temporal engine capability.
- **Reversibility:** Moderate. Standard PostgreSQL feature.

---

### ADR-007: Background Scheduling, Transactional Outbox & Notification Strategy

- **Status:** SUBMITTED FOR STAKEHOLDER APPROVAL
- **Context:** The platform requires asynchronous background maintenance: expiring 7-day mentorship requests, closing expired jobs, flagging 90-day ID scans for purging, and notification delivery without recurring worker costs.
- **Options Considered:**
  1. *Standalone Background Worker (BullMQ + Redis on a paid server).*
  2. *PostgreSQL `pg_cron` Extension Paired with Edge Functions and Synchronous In-App Notification Writes within Business Transactions.*
  3. *External Cron Service (AWS EventBridge / Upstash QStash).*
- **Decision:** Adopt **Option 2: PostgreSQL `pg_cron` with Edge Functions & Synchronous In-App Notification Delivery**.
- **Rationale:**
  - Eliminates maintaining, monitoring, and paying for an external Redis and worker cluster ($0 cost).
  - `pg_cron` runs natively inside Supabase PostgreSQL under a scoped `cron_worker` role, executing periodic SQL maintenance procedures safely.
  - **Synchronous In-App Delivery:** 100% of event alerts are written directly into `public.notifications` inside the business transaction performing the action.
  - **Deferred Email Dispatch:** Because the free default mailer is restricted to 2 emails/hour and sends only to team members, external email dispatch is disabled and the background email-dispatch worker is **explicitly deferred** for the college prototype.
  - `notification_outbox` is retained in the schema with `claimed_at`, `lease_expires_at`, and a `UNIQUE` constraint on `notification_id` to support seamless future production email activation without breaking schema changes.
- **Consequences:**
  - In-app notifications deliver 100% of user alerts at $0 cost immediately. No fragile hosted email worker required for college demonstration.
- **Risks:** None. In-app notifications are transactional and zero-cost.
- **Reversibility:** High. Schema already contains the complete outbox structure.

---

### ADR-008: Zero-Cost Environment Strategy, Cloudflare Pages Free & Supabase CLI v3 Backups

- **Status:** SUBMITTED FOR STAKEHOLDER APPROVAL
- **Context:** Development must avoid recurring cloud costs, protect student privacy, and maintain a clear separation between local development and the remote college demonstration deployment without paying for staging projects.
- **Options Considered:**
  1. *Multi-Project Paid Supabase Topology (Staging + Production cloud projects with automated daily/PITR backups at $43–$207/mo).*
  2. *Zero-Cost Two-Tier Architecture (Local Docker CLI Environment for Development/Testing + Single Supabase Free Cloud Project for College Demonstration + Cloudflare Pages Free for Static Hosting + Supabase CLI v3 Remote Backups).*
- **Decision:** Adopt **Option 2: Zero-Cost Two-Tier Architecture**. Total recurring cost: **$0.00/month**.
- **Rationale:**
  - **Local Development & Testing:** Developers run the complete Supabase stack (PostgreSQL, Auth, Storage, Edge Functions, Mailpit) locally via the official `supabase CLI` inside Docker. This provides high developmental fidelity at $0 cost.
  - **Hosted Smoke Test Mandate:** Local Docker and hosted Supabase Free exhibit runtime differences (team-only email delivery restrictions, 95% physical disk safeguard, cold starts). A formal hosted-project smoke test must be executed on the cloud project prior to academic evaluation.
  - **Demonstration Cloud Deployment:** Exactly **one** Supabase Free Cloud project is hosted for the academic demonstration.
  - **Static Hosting:** Cloudflare Pages Free hosts the compiled Vite SPA on a default `*.pages.dev` subdomain (e.g. `jklu-connect.pages.dev`) with unlimited bandwidth and zero custom domain expense.
  - **Supabase CLI v3 Remote Backups:** Automated PITR and paid backup add-ons are omitted. Manual encrypted dumps are executed via the supported remote syntax:
    ```bash
    supabase db dump --remote -f ./backups/schema.sql
    supabase db dump --remote --data-only --use-copy -f ./backups/data.sql
    supabase db dump --remote --role-only -f ./backups/roles.sql
    ```
    Managed Auth and Storage schemas are excluded by CLI default; synthetic test users must be re-seeded in `auth.users` via seed scripts before restoring `public.users` table data. SQL dumps do not back up Storage object bytes.
  - **Source Control Safety:** Git remote points strictly to the user's repository; the friend's GitHub repository remote remains 100% untouched as an upstream reference.
- **Consequences:**
  - No continuous automated cloud backup; manual dumps must be performed before major demonstrations.
- **Risks:** Dormancy pause after 7 days of low activity. *Mitigation:* Documented 60-second unpause procedure via Supabase Dashboard before demonstrations.
- **Reversibility:** High. The entire stack can be upgraded to paid enterprise infrastructure with zero code changes if institutional funding is allocated in the future.
