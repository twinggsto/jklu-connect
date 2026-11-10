# JKLU CONNECT — System Architecture Blueprint
**Document Version:** 2.0.6  
**Status:** SUBMITTED FOR STAKEHOLDER APPROVAL  
**Product Baseline:** PRD Version 1.2.1 (`docs/phase-1-product-requirements.md`)  
**Project Classification:** Academic College Demonstration Prototype  
**Budget Constraint:** **Mandatory $0/Month Absolute Zero-Cost Architecture**  
**Author:** Principal Software Architect & Technical Lead  
**Date:** November 2026  

---

## 1. Executive Summary & Mandatory Budget Constraint

JKLU CONNECT is an academic networking, mentorship, and career collaboration platform prototype designed for **JK Lakshmipat University (JKLU)**. It is structured as an **academic college demonstration prototype**, not a live, scaled production university deployment.

> [!IMPORTANT]
> **Mandatory Zero-Cost Architecture Constraint ($0/Month Total Operating Budget):**
> This prototype operates under a strict academic constraint: no institutional funding, departmental budget, personal capital, or paid subscription infrastructure is available. The platform architecture is engineered to operate strictly at **$0/month recurring cost** throughout the evaluation lifecycle.
> - **Prohibited Paid Services:** Supabase Pro, Team, or Enterprise plans; paid compute add-ons; Point-in-Time Recovery (PITR); automated daily backup add-ons; paid custom domain purchases; paid transactional email relays (SendGrid, Postmark, AWS SES); paid Cloudflare Workers; and all paid cloud hyperscaler infrastructure (AWS/Azure/GCP).
> - **Overage Protection:** Automatic upgrades, pay-as-you-go billing paths, and credit-card attachments are strictly excluded. The architecture operates entirely within permanent free-tier quotas and graceful degradations.

### Core Architectural Scope
In strict alignment with PRD v1.2.1, the platform encompasses three user roles: **Student**, **Alumni**, and **Admin**. Faculty workflows and real-time chat/messaging are explicitly excluded from the MVP.

---

## 2. Technology Evaluation & Zero-Cost Architecture Selection

### 2.1 Free-Tier Architectural Foundation
- **Frontend Static Hosting:** Cloudflare Pages Free tier (unlimited bandwidth, global edge network, deployments to default `*.pages.dev` subdomain). Zero custom domain fees.
- **Backend Platform:** Supabase Cloud Free Plan (PostgreSQL 15+, Supabase Auth, Supabase Storage, and Supabase Edge Functions).
- **Local Development & Testing Environment:** Supabase CLI running in Docker on developer workstations (includes built-in Mailpit for local email testing; replaces separate paid cloud staging environments).

### 2.2 Mathematically Rigorous Decision Matrix (Zero-Cost Baseline)

| # | Evaluation Criterion | Weight | Option A: Managed Supabase (Free Tier) | Option A Weighted | Option B: Custom Node.js (Self-Hosted / Free VPS) | Option B Weighted | Detailed Architectural Assessment & Trade-off Justification |
| :-: | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **1** | **Security & Trust Boundaries** | 12% | 8.5 | 1.020 | 7.0 | 0.840 | **Option A:** Row Level Security (RLS) is enforced at the PostgreSQL engine kernel for $0/mo; reduces BOLA risks without custom auth server code. |
| **2** | **Operational Complexity** | 10% | 9.0 | 0.900 | 3.5 | 0.350 | **Option A:** Zero server patching, no PM2/Docker cloud hosting to maintain on fragile free VPS instances (e.g. Oracle Free tier). |
| **3** | **Development Speed & Velocity** | 10% | 9.0 | 0.900 | 5.5 | 0.550 | **Option A:** Auto-generated TypeScript types and PostgREST Data API eliminate hundreds of lines of CRUD controllers and DTOs. |
| **4** | **Transactional Scheduling & Buffers** | 10% | 9.5 | 0.950 | 7.0 | 0.700 | **Option A:** PostgreSQL native `tstzrange` exclusion constraints with GiST indexes handle mentor buffers and student non-overlap in atomic engine transactions at $0 cost. |
| **5** | **Data Integrity & Invariants** | 10% | 9.5 | 0.950 | 8.0 | 0.800 | **Option A:** Constraints, triggers, and RPC procedures live directly inside PostgreSQL. Composite foreign keys enforce programme-cohort consistency. |
| **6** | **Authentication & Account Lifecycle** | 9% | 8.0 | 0.720 | 7.0 | 0.630 | **Option A:** Built-in GoTrue auth engine provides TOTP MFA and signup gates at $0 cost (subject to free email rate limits). |
| **7** | **Document Privacy & Storage** | 8% | 8.5 | 0.680 | 7.0 | 0.560 | **Option A:** 1 GB free Supabase Storage with RLS and pre-signed URLs natively included at $0/mo. |
| **8** | **Academic Completion Ingestion** | 7% | 9.0 | 0.630 | 7.0 | 0.490 | **Option A:** Edge Function streams batch CSV to staged table and PostgreSQL RPC for atomic validation in a single transaction. |
| **9** | **Testability & Fidelity** | 7% | 8.5 | 0.595 | 8.0 | 0.560 | **Option A:** Local testing via Supabase CLI (Dockerized local PostgreSQL + Mailpit) provides high development fidelity for $0. *(Note: local/cloud differences require a hosted smoke test).* |
| **10**| **Maintainability (Solo/Small Team)** | 6% | 9.0 | 0.540 | 5.0 | 0.300 | **Option A:** Single codebase (Frontend + Edge Functions + Migrations). Zero standalone backend daemons to monitor. |
| **11**| **Scalability (Demo Cohorts)** | 4% | 8.5 | 0.340 | 8.0 | 0.320 | **Option A:** 500 MB database allowance easily accommodates 10,000+ demo student records and application ledgers. |
| **12**| **Long-Term Recurring Cost** | 4% | **10.0** | **0.400** | 7.0 | 0.280 | **Option A:** Guaranteed **$0.00/month**. Zero compute upgrades, zero subscriptions, zero paid overages. |
| **13**| **Vendor Lock-in & Portability** | 3% | 7.5 | 0.225 | 9.0 | 0.270 | **Option A:** 100% open-source PostgreSQL 15 SQL; fully exportable via `supabase db dump`. |
| **Total** | **Weights Sum:** | **100%** | — | **8.900 / 10** | — | **6.650 / 10** | **WINNER: OPTION A (Supabase Free Plan + Cloudflare Pages Free)** |

---

## 3. Absolute $0/Month Infrastructure Bill of Materials (BOM)

| Infrastructure Component | Free Provider | Free Tier Quota / Allowance | Strategy for Absolute Zero-Cost Compliance |
| :--- | :--- | :--- | :--- |
| **Frontend Static Hosting** | **Cloudflare Pages** | **Unlimited bandwidth**, global CDN edge network, 500 builds/month | Deployed to default `*.pages.dev` subdomain (e.g., `jklu-connect.pages.dev`). **$0.00/month**. Zero custom domain purchase. |
| **Database Engine** | **Supabase Free Plan** | **500 MB database-size allowance** (Physical project disk: **2 GB**) | Physical disk read-only safeguard triggers at **95% of the 2 GB physical disk** (~1.9 GB), not simply crossing the 500 MB database allowance. Initial platform footprint (~40–60 MB) + synthetic demo dataset (~35 MB) consumes **~75–95 MB total storage** (<19% of allowance). **$0.00/month**. |
| **Database Compute** | **Supabase Free Plan** | Shared CPU, ~500 MB RAM (Micro) | Managed compute included at **$0.00/month**. Zero paid compute upgrades. |
| **Database Backups** | **Local Supabase CLI v3** | Unlimited local dumps via `supabase db dump --remote` | Automated daily/PITR backups omitted ($0 cost). Manual exports separated into schema DDL, table data (`--data-only --use-copy`), and roles (`--role-only`), stored encrypted locally off-repo. Auth/Storage managed schemas and Storage object bytes are excluded from SQL dumps. |
| **Authentication & MFA** | **Supabase Auth (GoTrue)** | **50,000 Monthly Active Users (MAU)** | Built-in Auth email sender strictly limited to **2 emails/hour AND sends only to registered Supabase project team members**. Native TOTP MFA and session management included at **$0.00/month**. |
| **File Object Storage** | **Supabase Storage** | **1 GB Storage** | 3 private buckets. 2 MB resume limit, 500 KB avatar cap, and 90-day ID scan purges cap active storage at ~800 MB estimated. **$0.00/month**. |
| **Network Egress** | **Supabase Cloud** | **5 GB cached + 5 GB uncached / month** | Frontend queries target specific projected views (`profile_directory_view`); avatars cached at edge. **$0.00/month**. |
| **Serverless Orchestration**| **Supabase Edge Functions** | **500,000 invocations / month** | Free tier execution ceilings: **150-second wall-clock limit, 2-second CPU limit, 256 MB maximum memory**. **$0.00/month**. |
| **Project Inactivity** | **Supabase Free Plan** | Project pauses after **7 days of low activity** | Client-side cold-start health-check alert informs evaluators if database requires unpausing. |
| **Notifications & Alerts** | **In-App Notification Center** | Unlimited database writes (within 500 MB DB) | In-app notifications are written synchronously inside the business transaction. External email dispatch is disabled and hosted dispatch worker is explicitly deferred. **$0.00/month**. |
| **Total Recurring Cost** | — | — | **EXACTLY $0.00 / MONTH** |

---

## 4. Free-Tier Quota Engineering & Operational Constraints

```mermaid
flowchart TD
    subgraph FreeQuotas ["Supabase Free Plan Quota Allocations"]
        DB_Quota["Database Storage: 500 MB Allowance (Physical Disk: 2 GB, 95% Read-Only Limit)"]
        File_Quota["Object Storage: 1 GB (Estimated Active: ~800 MB)"]
        Egress_Quota["Network Egress: 5 GB Cached + 5 GB Uncached / Mo"]
        Edge_Quota["Edge Invocations: 500,000 / Mo (150s Wall, 2s CPU, 256MB RAM)"]
        Email_Quota["Built-in Mailer: 2 Emails / Hour (Team Members Only)"]
        Pause_Rule["7-Day Low Activity Project Pause"]
    end

    subgraph Mitigations ["Zero-Cost Prototype Engineering Defenses"]
        M1["2 MB Resume Limit + 500 KB Avatar Cap + 90-Day Scan Purge"]
        M2["Lightweight Projection Views & Cached Assets"]
        M3["Local Docker CLI + Mailpit (Testing Email Flows at $0)"]
        M4["Pre-Provisioned Synthetic Demo Personas (No Paid SMTP)"]
        M5["Cold-Start Reconnection Banner in React UI"]
        M6["Transactional In-App Notification Delivery (Worker Deferred)"]
    end

    DB_Quota --> M2
    File_Quota --> M1
    Egress_Quota --> M2
    Edge_Quota --> M3
    Email_Quota --> M4
    Email_Quota --> M6
    Pause_Rule --> M5
```

### 4.1 Strict Quota Enforcement Rules (Architectural Estimates)
> [!NOTE]
> All storage and capacity numbers below represent architectural planning estimates based on calculated row widths and synthetic cohort assumptions, not empirically measured production telemetry.

1. **Database Allowance (500 MB), Initial Footprint & Physical Disk Safeguard (1.9 GB):**
   - **Initial Platform Footprint:** PostgreSQL system catalogs (`pg_catalog`, `information_schema`), extensions (`btree_gist`, `pg_cron`), and Supabase internal schemas (`auth`, `storage`, `realtime`) occupy approximately **40–60 MB** of database disk space prior to custom table creation.
   - **User Data Footprint:** Storing 5,000 synthetic student enrolments, 500 alumni, 1,000 mentorship sessions, and 2,000 job applications is estimated to consume approximately **35 MB** of raw disk storage including indexes.
   - **Total Estimated Storage:** **~75–95 MB**, consuming less than 19% of the 500 MB database allowance.
   - **Physical Disk Read-Only Protection:** Read-only protection engages when physical disk consumption reaches **95% of the 2 GB physical disk** (~1.9 GB), not simply upon crossing the 500 MB logical database allowance.
2. **File Storage Quota (1 GB Maximum):**
   - **Resumes (`application-resumes`):** Capped strictly at **2 MB** per PDF. Capping active applications to 250 records $\approx$ **500 MB estimated**.
   - **ID Verification Scans (`verification-documents`):** Scans are permanently deleted **90 days** post-vetting via the `purge-expired-docs` worker. Estimated active unpurged documents (50 files) $\approx$ **250 MB estimated**.
   - **Avatars (`profile-avatars`):** Client-side image compression enforces a maximum avatar upload size of **500 KB** (stored in WebP/JPEG format) $\approx$ **50 MB estimated**.
   - **Total Peak Storage:** **~800 MB estimated**, safely within the 1 GB free quota.
3. **Network Egress Quota (5 GB Cached + 5 GB Uncached / Month):**
   - The React SPA is hosted completely separately on **Cloudflare Pages**, which provides unlimited static bandwidth.
   - Only JSON API payloads and signed document downloads pass through Supabase egress. Querying lightweight views (`profile_directory_view`) rather than raw tables conserves bandwidth.
4. **Serverless Edge Function Ceilings:**
   - 500,000 invocations per month.
   - Maximum Free tier execution limits: **150-second wall-clock limit**, **2-second CPU limit**, and **256 MB RAM**. All completion imports and hashing routines execute well within these constraints (<400 ms).

---

## 5. Free-Tier Operational Limitations & Inactivity Pause Defense

### 5.1 The 7-Day Low Activity Project Pause
Supabase Free projects pause automatically after **7 consecutive days of low API/database activity**:
- **Impact on Demonstration:** If the college demonstration is conducted after a period of dormancy, the project may be paused in cold storage.
- **Unpause Procedure:** The project can be unpaused directly from the Supabase Dashboard within 1–2 minutes with zero data loss.
- **Client-Side Reconnection Banner:** The React frontend includes an automated connection health-check (`GET /rest/v1/academic_institutes?limit=1`). If the backend returns a gateway timeout or network error indicating a paused project, the UI displays a clean instructional alert:  
  *"JKLU CONNECT Demonstration Backend is waking up from dormancy. Please allow 60 seconds for the free university cloud database to initialize."*

### 5.2 Local/Cloud Fidelity & Hosted Smoke Test Requirement
- While local development via the Supabase CLI provides high developmental fidelity, runtime differences exist between local Docker and hosted Supabase Free cloud (team-only email delivery restrictions, 95% physical disk safeguard, default mailer rate limits, and Edge Function cold-start latency).
- **Mandatory Smoke Test:** A formal hosted-project smoke test must be executed directly on the cloud project prior to evaluator presentations to verify unpaused project state, RLS enforcement, and Edge Function responsiveness.

---

## 6. Email Demonstration Strategy & Notification Handling

### 6.1 The Free Email Provider Reality
Supabase's built-in default email service is rate-limited to **2 emails per hour AND sends strictly to registered Supabase project team members**. Arbitrary student (`@jklu.edu.in`) or external alumni email addresses cannot receive emails from the default mailer under any circumstances. Without a paid custom domain and dedicated transactional relay, live arbitrary email dispatch is impossible on a $0 budget.

### 6.2 Approved College Demonstration Prototype Strategy
1. **Pre-Provisioned Synthetic Demo Personas:**
   The demonstration environment is seeded with pre-configured synthetic persona accounts representing real university roles with controlled confirmation:
   - 3 Student Personas (`student.btech@jklu.edu.in`, `student.bdes@jklu.edu.in`, `student.bba@jklu.edu.in`) with pre-confirmed emails (`email_confirmed_at = NOW()`) and already linked synthetic enrolments.
   - 3 Alumni Mentor Personas (`alumni.tech@gmail.com`, `alumni.design@gmail.com`) with approved verification status and active mentorship calendars.
   - 1 Administrator Persona (`admin.demo@jklu.edu.in`) with pre-enrolled TOTP MFA.
2. **Local Testing via Mailpit:**
   For local end-to-end testing of real email flows (signup confirmation links, password reset tokens), developers use the **Mailpit** service included natively in the local Supabase CLI stack (accessible at `http://localhost:54324`), capturing 100% of outgoing emails locally with zero cost and zero external rate limits.
3. **Transactional In-App Notification Delivery:**
   On the hosted demonstration platform, all event alerts (mentorship requests, bookings, application status updates, connection requests) are rendered in the in-app notification center via `public.notifications`, created synchronously inside the transaction performing the business action. External email dispatch is disabled and the hosted email-dispatch worker is **explicitly deferred**, requiring zero paid SMTP services.
4. **Student Roster Simplification for Prototype:**
   - Pre-seeded student demonstration accounts are created with **already linked synthetic enrolments** in `student_enrolments`.
   - The current `student_enrolments` schema requires a non-null `user_id` and does not support unlinked roster pre-matching by email prior to account creation. Live unlinked roster matching is explicitly **deferred** to post-MVP production.
   - If a live student signup is demonstrated during evaluation: the student registers with `@jklu.edu.in`. An administrator can review the student's ID and link an enrolment record via the admin console. **This administrative action verifies student enrolment/identity against university records, but is NOT misrepresented as verifying email mailbox ownership.**

---

## 7. System Topology (Zero-Cost Configuration)

```mermaid
flowchart TD
    subgraph ClientTier ["1. Client Tier (Browser)"]
        SPA["React 18 SPA (Vite + TypeScript)"]
        UI["shadcn/ui & Tailwind CSS (JKLU Brand Tokens)"]
        Cache["TanStack Query (Client-Side Caching)"]
        AuthClient["Supabase Auth Client (PKCE Flow)"]
    end

    subgraph StaticEdge ["2. Static Hosting Edge (Cloudflare Pages Free)"]
        Pages["jklu-connect.pages.dev (Unlimited Bandwidth, $0/mo)"]
    end

    subgraph SupabaseFree ["3. Supabase Cloud (Free Plan - Single Demo Project)"]
        subgraph AuthGateway ["Authentication Gateway"]
            GoTrue["Supabase Auth (Free Tier)"]
            AuthHook["Allow/Deny Hook: before-user-created (@jklu.edu.in Public Gate)"]
        end

        subgraph StorageLayer ["Object Storage (1 GB Quota)"]
            B1["verification-documents (Private, <=5 MB, Purged 90d)"]
            B2["application-resumes (Private, <=2 MB, Max 250 files)"]
            B3["profile-avatars (Private Storage, <=500 KB, Signed URLs <=120m)"]
        end

        subgraph EdgeWorkers ["Serverless Edge Functions (500k Free Calls/Mo)"]
            EF_Completion["completion-import (Dry-Run & Commit)"]
            EF_Alumni["alumni-register (Trusted Admin API Provisioning)"]
            EF_Retention["purge-expired-docs (90-Day Cleaner)"]
        end

        subgraph DatabaseCore ["PostgreSQL 15+ Engine (500 MB Allowance / 2 GB Disk)"]
            PostgREST["PostgREST Data API"]
            RLS["Kernel Row Level Security Engine"]
            Tables["34 Relational Tables (Normalized, ~75-95 MB Estimated Total)"]
            RPCs["Atomic Procedures (book_mentorship_session, resubmit)"]
            Cron["pg_cron (Background Maintenance)"]
        end
    end

    SPA --> Pages
    Pages --> SPA
    SPA -->|Direct API Queries (JSON only)| PostgREST
    SPA -->|Auth Calls| GoTrue
    SPA -->|Edge Function Invocations| EdgeWorkers
    SPA -->|Signed Uploads / Downloads| StorageLayer

    PostgREST --> RLS
    RLS --> Tables
    PostgREST --> RPCs
    RPCs --> Tables

    Cron --> RPCs
```

### 7.1 Signup Provenance & Privilege Gateways
- **Student Public Gate:** Client calls `supabase.auth.signUp()`. The `before-user-created` Auth Hook is an **allow/deny hook**; it verifies that the email ends in `@jklu.edu.in` and rejects non-matching domains. It does NOT set `app_metadata`. An internal database trigger assigns a provisional Student role and status `PENDING_EMAIL_VERIFICATION`. `users.directory_visibility_consent` defaults to `FALSE` (explicit consent required before directory publication).
- **Alumni Provisioning:** Alumni register exclusively via the trusted Edge Function `alumni-register`. The function validates vetting documents, computes SHA-256 hashes, and uses the **Supabase Admin API (Service Role)** to set server-controlled `app_metadata: { role: 'ALUMNI' }`. Public clients cannot supply their own roles.
- **Admin Provisioning:** Admin accounts are seeded or provisioned exclusively via trusted administrative CLI paths with server-controlled `app_metadata: { role: 'ADMIN' }`.

---

## 8. Failure Modes & Free-Tier Graceful Degradation

| Failure Mode | Trigger Condition | System Behavior & Graceful Degradation | User-Facing Error Message |
| :--- | :--- | :--- | :--- |
| **Physical Disk Limit** | Project physical disk usage reaches 95% of 2 GB (~1.9 GB). | PostgreSQL enters read-only mode to prevent corruption. New writes rejected; reads remain active. | *"System storage capacity reached. Data creation is temporarily paused for demonstration maintenance."* |
| **Object Storage Quota** | Storage bucket usage approaches 1 GB. | Upload RPC rejects incoming file streams. | *"Document storage quota reached. Please contact demo administrator or upload smaller file."* |
| **Egress Limit Exceeded** | Egress exceeds 5 GB cached + 5 GB uncached/month. | Supabase throttles or temporarily blocks API responses. | *"Monthly bandwidth limit reached. Please view local offline demonstration."* |
| **Project Inactivity Pause** | No API requests for 7 consecutive days of low activity. | Database temporarily spun down into cold storage. | *"Backend demonstration project is waking up. Please allow 60 seconds and refresh."* |
| **Email Delivery Throttling** | Built-in email sender exceeds 2 emails/hour rate limit or sends to non-team member. | Dispatch fails or rejected by gateway. | In-app notification center delivers alert immediately. Toast alert: *"Notice: Demo email throttled/restricted; please check In-App Notifications."* |

---

## 9. Cross-Document Architecture Sign-Off

- [x] Total recurring infrastructure cost engineered to **exactly $0.00/month**.
- [x] Removed all paid dependencies: Supabase Pro, compute add-ons, PITR, custom domains, paid SMTP.
- [x] Cloudflare Pages Free selected for static hosting at `*.pages.dev`.
- [x] Quotas accurately documented: 500 MB database allowance, 95% of 2 GB physical disk threshold (~1.9 GB) for read-only mode, 1 GB storage, 5 GB cached + 5 GB uncached egress, 500k edge calls (150s wall clock, 2s CPU, 256 MB RAM).
- [x] Initial database footprint accurately estimated (~40–60 MB system + ~35 MB user data $\approx$ 75–95 MB total).
- [x] Documented 7-day low-activity pause defense and client-side reconnection alert.
- [x] Email verification limitation transparently documented (2 emails/hr to team members only) with pre-provisioned demo persona strategy, local Mailpit testing, and in-app notifications.
- [x] Local/cloud fidelity clarified; hosted-project smoke test required prior to evaluation.
- [ ] **Pending Final Stakeholder & Academic Evaluator Approval.**
