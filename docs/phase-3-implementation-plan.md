# JKLU CONNECT — Phase 3: Comprehensive Implementation Plan
**Document Version:** 3.0.4  
**Status:** SUBMITTED FOR STAKEHOLDER APPROVAL  
**Approved Baseline Specifications:**  
- Phase 1 Product Requirements Document v1.2.1 (`docs/phase-1-product-requirements.md`)  
- Phase 2 System Architecture v2.0.6 (`docs/phase-2-system-architecture.md`)  
- Phase 2 Database Design v2.0.6 (`docs/phase-2-database-design.md`)  
- Phase 2 Security Architecture v2.0.6 (`docs/phase-2-security-architecture.md`)  
- Phase 2 API Contracts v2.0.6 (`docs/phase-2-api-contracts.md`)  
- Phase 2 Architecture Decision Records v2.0.6 (`docs/phase-2-architecture-decisions.md`)  

**Target Stack:** React 18.3.1 + TypeScript 5.6.3 + Vite 5.4.10 + Tailwind CSS 3.4.14 + Node.js 24 Maintenance LTS (v24.22.2) + Supabase Free (PostgreSQL 15+) + Cloudflare Pages Free  
**Budget Constraint:** **Mandatory $0/Month Absolute Zero-Cost Operating Cost**  
**Author:** Principal Software Architect, Senior Full-Stack Engineer & Database Engineer  
**Date:** November 2026  

---

## Academic Demonstration, Brand Usage & Privacy Notice

> [!IMPORTANT]
> **Independent Academic Project Disclaimer:** JKLU CONNECT is an independent student academic demonstration prototype developed strictly for educational evaluation and degree viva presentation. It is not an officially commissioned, endorsed, or affiliated production service of JK Lakshmipat University.  
> **Brand & Emblem Usage Policy:** By default, the application displays neutral institutional placeholder branding ([`PlaceholderLogo.tsx`](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/src/components/ui/PlaceholderLogo.tsx)) to ensure intellectual property safety. Official JKLU university marks, crests, campus imagery, and emblems are rendered strictly if formal institutional authorization or written permission is placed on file.  
> **Synthetic Specimen Restriction:** To respect data privacy within a zero-cost academic prototype, all verification documents, identity cards, resumes, and personal profiles used during testing, seeding, and demonstration are strictly **synthetic sample specimens** (prominently watermarked *"SAMPLE SPECIMEN — FOR ACADEMIC EVALUATION ONLY"*). No genuine government IDs, student identity cards, or real student PII are accepted or stored.

---

## 1. Executive Summary

JKLU CONNECT is an academic networking, mentorship, and career collaboration platform prototype custom-engineered for **JK Lakshmipat University (JKLU)**. It connects current students, alumni, and administrative personnel into a trusted, authenticated ecosystem.

This Phase 3 Implementation Plan defines the technical engineering blueprint for transitioning the existing prototype into a robust, type-safe, and secure Single Page Application (SPA) backed by PostgreSQL 15+ kernel security and Supabase Free Cloud infrastructure.

### Guiding Principles for Implementation
1. **$0/Month Zero-Cost Discipline:** The platform operates strictly within permanent free-tier allowances. Credit card entry, paid compute upgrades, Point-in-Time Recovery (PITR), paid transactional SMTP, and pay-as-you-go pathways are permanently prohibited.
2. **Deterministic Frontend Toolchain:** The application is built on exact pinned LTS dependencies (Node.js `v24.22.2` Maintenance LTS, npm `v11.1.0`, `tsx@4.19.2`, React `18.3.1`, Vite `5.4.10`, TypeScript `5.6.3`, and Tailwind CSS `3.4.14`), governed by committed version files (`.nvmrc`, `.node-version`) and a committed `package-lock.json`. Unpinned `latest` installs and deprecated runtimes are prohibited.
3. **Kernel-Enforced Integrity & Non-Inference:** Business invariants (one-sided 15-minute post-session mentor buffers, student non-overlap, active booking limits, role permissions, directory privacy consent, and graduation conversions) are enforced at the PostgreSQL database kernel via Row Level Security (RLS), GiST exclusion constraints, row-level locks (`FOR UPDATE`), and private stored procedures in `app_internal`—never solely in client-side JavaScript.
4. **Coherent Provisioning & Synthetic Demonstration Strategy:** The application strictly separates reference data seeding from Auth user provisioning. Reference schemas and rosters are populated via `supabase/seed.sql`, Auth users are provisioned via trusted operator scripts (`scripts/provision-local-personas.ts`) using the Supabase Auth Admin API with explicit `email_confirm: true` and valid RFC 4122 UUIDv4 identifiers, and base records are created via database triggers (`handle_new_user()`).
5. **Server-Enforced Signup Restrictions:** Hosted demonstration environments actively disable public self-registration (`enable_signup = false` in GoTrue and HTTP 403 in the Auth Hook), preventing unauthorized account creation while permitting trusted operator provisioning. Local environments simulate full email confirmation via Mailpit (port 54324).
6. **Git Remote & Deployment Hygiene:** The local workspace's existing Git remote (`origin`) points to an external collaborator's repository (`https://github.com/Priyanshiagnanii/Alumini.git`). To prevent unauthorized remote mutations, automated Git pushes and destructive remote branch alterations are strictly prohibited. Cloudflare Pages integration utilizes direct build artifact deployment (`dist/`) via `wrangler pages deploy` or a personal user-owned repository; the collaborator's remote remains untouched.

---

## 2. Existing Project Technical Audit

The local workspace (`C:\Users\techs\.gemini\antigravity\scratch\Alumini`) contains an initial functional prototype developed using Vanilla HTML, CSS, JavaScript, and Three.js.

### 2.1 Workspace Inventory

| Category | File Path | Size | Technical Role & Purpose | Reusability Assessment |
| :--- | :--- | :---: | :--- | :--- |
| **HTML Pages** | `index.html` | 30.6 KB | Landing page with hero banner, 3D canvas, mentor cards, and events. | **High:** Structure, copy, and layout translate directly to React landing views. |
| | `login.html` | 8.7 KB | Role-based login form with email/password and mock authentication. | **High:** Form structure, error alerts, and styling map to React Auth form. |
| | `signup.html` | 37.1 KB | Multi-step student registration form (basic info, academics, interests). | **High:** Step transitions and input schemas map to React Multi-Step component. |
| | `alumni-signup.html` | 26.3 KB | Multi-step alumni registration form with degree details and mentorship topics. | **High:** Input fields and validation logic translate to Alumni onboarding flow. |
| | `student-dashboard.html` | 11.8 KB | Student dashboard with stats, session schedule, and recommended mentors. | **High:** Grid layout, card components, and quick actions translate to Student Dashboard. |
| | `alumni-dashboard.html` | 10.2 KB | Alumni dashboard displaying incoming requests, upcoming sessions, and job post trigger. | **High:** Layout and action triggers translate to Alumni Dashboard. |
| | `requests.html` | 7.2 KB | Tabbed interface for tracking mentorship and referral requests. | **High:** Table schemas and status badge styling map to Request Management view. |
| | `sessions.html` | 5.1 KB | Student view of scheduled and completed mentorship sessions. | **High:** Calendar cards and meeting link launcher map to Sessions view. |
| | `alumni-sessions.html` | 5.2 KB | Alumni view of scheduled sessions with student details. | **High:** Complementary alumni session management layout. |
| | `profile.html` | 6.7 KB | Profile view and edit form for bio, skills, and links. | **High:** Profile edit form and avatar preview map to Profile Settings. |
| | `feedback.html` | 4.4 KB | Post-session rating (1–5 stars) and review submission form. | **High:** Star rating component and feedback modal layout. |
| **Styles** | `css/style.css` | 36.3 KB | Monolithic stylesheet containing official JKLU brand design tokens and components. | **High:** Custom CSS variables and color palettes migrate to Tailwind theme tokens. |
| **Scripts** | `js/app.js` | 84.9 KB | Monolithic client controller managing navigation, DOM updates, and localStorage CRUD. | **Moderate:** Logic rewritten into declarative React hooks and PostgREST API calls; UI algorithms preserved. |
| | `js/mock-data.js` | 41.8 KB | Realistic mock datasets for students, alumni, requests, sessions, and jobs. | **Very High:** Forms the exact baseline for synthetic test data. |
| | `js/theme.js` | 5.5 KB | Preloader controller and official JKLU animated dual-dot loading screen. | **High:** Preserved directly as React `<JkluPreloader />` and theme controller. |
| | `js/three-scene.js` | 13.9 KB | Interactive 3D Earth Globe with geodesic cage, metallic struts, and theme lighting. | **High:** Encapsulated inside `<GlobalNetworkGlobe />` using Three.js within React. |
| **Images & Assets** | `jklu-logo*.png/.jpg` | ~250 KB | High-resolution logos, crests, emblems, and clean dark/light variants. | **Conditional:** Neutral `<PlaceholderLogo />` used by default; official marks enabled if permission is granted. |
| | `jklu-campus.webp` | 147.3 KB | WebP hero background of JKLU campus architecture. | **High:** Preserved as primary hero banner visual. |
| | `earth-continents*.png` | ~200 KB | Grayscale continent and specular maps for Three.js sphere rendering. | **High:** Preserved in `public/assets/globe/`. |

### 2.2 Duplicated, Obsolete & Unsafe Patterns Identified for Deprecation

1. **Insecure Mock Authentication (`js/app.js`):** Current prototype authenticates users by querying `localStorage` and matching plaintext strings, storing `currentUser` in browser memory with zero cryptographic signatures. **Action:** Completely replaced by Supabase Auth (PKCE flow, short-lived JWTs, and kernel RLS).
2. **Direct State Mutation in Browser Storage:** Mock CRUD operations mutate JSON strings in `localStorage`. There is zero concurrency protection, no transaction atomicity, and no relational integrity. **Action:** Replaced by PostgREST and atomic PostgreSQL RPC functions (`book_mentorship_session`, `resubmit_opportunity`).
3. **Hardcoded IDs and Role Switching in Memory:** Existing mock data relies on numeric IDs (`101`, `201`) and assigns roles via simple string properties without server validation. Switching personas previously simulated role changes in memory. **Action:** Replaced by valid RFC 4122 UUIDv4 primary keys and distinct Supabase Auth users for each persona. Persona switching requires genuine authentication.
4. **Global DOM Polling & Inline Event Handlers:** Pages use `onclick="openModal(...)"` and monolithic query selectors. **Action:** Replaced by modular React functional components and typed props.

---

## 3. Existing Functionality Reuse Matrix

| Original Component / Asset | Source File | Target React Component / Module | Migration Strategy & Enhancements |
| :--- | :--- | :--- | :--- |
| **JKLU Color Tokens** | `css/style.css` (lines 25–95) | `tailwind.config.js` | Mapped to `colors.jklu.orange` (`#FF6600`), `colors.jklu.blue` (`#0099FF`), `colors.jklu.plum` (`#994073`), `colors.jklu.navy` (`#0036A1`). |
| **Dual-Dot Preloader** | `js/theme.js` & `css/style.css` | `src/components/ui/JkluPreloader.tsx` | Converted to pure React component with Tailwind keyframe animations and serif typography. |
| **3D Global Network Globe** | `js/three-scene.js` | `src/components/globe/GlobalNetworkGlobe.tsx` | Wrapped in React `useEffect` with proper WebGL context cleanup, resize listeners, and theme awareness. |
| **Toast Notifications** | `js/app.js` (lines 10–41) | `src/components/ui/Toast.tsx` + `sonner` | Standardized using modern toast notifications styled with JKLU brand tokens. |
| **Student Registration Form** | `signup.html` | `src/features/auth/StudentSignUpForm.tsx` | Converted to React Hook Form with Zod validation enforcing `@jklu.edu.in` domain. |
| **Alumni Registration Form** | `alumni-signup.html` | `src/features/auth/AlumniSignUpForm.tsx` | React Hook Form with client-side file inspection ($\le 5$ MB PDF/Image) uploading to `alumni-register`. |
| **Mentor Directory Card** | `index.html` & `js/app.js` | `src/features/directory/MentorCard.tsx` | Displays avatar, headline, domain tags, rating/review count, and booking trigger. |
| **Mentorship Booking Modal** | `js/app.js` (lines 900–1050) | `src/features/mentorship/BookingModal.tsx` | Enforces 45-min slot selection, displays 15-min buffer notice, and calls `book_mentorship_session`. |
| **Job Listing Card** | `student-dashboard.html` | `src/features/careers/OpportunityCard.tsx` | Displays badges for `INTERNSHIP`, `FULL_TIME`, `CO_OP`, application deadline, and referral button. |
| **Star Rating Component** | `feedback.html` | `src/features/mentorship/StarRating.tsx` | Interactive 1-to-5 star rating with hover states and mandatory feedback text. |

---

## 4. Target React Application Structure

The target application will be initialized as a modern, high-performance Vite Single Page Application using React 18.3.1 and TypeScript 5.6.3 on Node.js 24 Maintenance LTS (`v24.22.2`).

```
jklu-connect/
├── .nvmrc                               # Pinned Node.js Maintenance LTS version (v24.22.2)
├── .node-version                        # Toolchain version file (24.22.2)
├── package.json                         # Pinned dependencies (Node 24, tsx, React 18.3.1, Vite 5.4.10, Tailwind 3.4.14)
├── package-lock.json                    # Mandatory committed lockfile ensuring deterministic builds
├── index.html                           # Root HTML hosting mounting root and brand metadata
├── vite.config.ts                       # Vite build configuration with path aliases (@/*)
├── tsconfig.json                        # Strict TypeScript compiler configuration
├── tailwind.config.js                   # Tailwind CSS v3 configured with JKLU brand design tokens
├── postcss.config.js                    # PostCSS autoprefixer and nesting plugins
├── public/
│   ├── _headers                         # Cloudflare Pages security headers & strict CSP directive
│   ├── assets/
│   │   ├── brand/                       # Logos, crests, emblems (or neutral placeholders)
│   │   │   ├── jklu-crest.png
│   │   │   ├── jklu-logo-clean.png
│   │   │   └── jklu-emblem.png
│   │   ├── globe/                       # Three.js earth maps and specular textures
│   │   │   ├── earth-continents-light.png
│   │   │   ├── earth-continents-dark.png
│   │   │   └── earth-specular.jpg
│   │   └── campus/
│   │       └── jklu-campus.webp
│   └── favicon.ico
├── scripts/
│   ├── provision-local-personas.ts      # Local script creating login-capable Auth users via Admin API (email_confirm: true)
│   ├── provision-hosted-personas.ts     # Operator-only script bootstrapping hosted evaluation personas
│   ├── seed-dependent-data.ts           # Post-provisioning script seeding opportunities, sessions & requests
│   ├── purge-expired-docs.ts            # Operator script purging expired synthetic documents via Storage API
│   └── bootstrap-admin-mfa.ts           # Operator script performing initial Admin TOTP enrollment & SDK reset
└── src/
    ├── main.tsx                         # Entry point rendering App inside QueryClientProvider & AuthProvider
    ├── App.tsx                          # Root router with protected layout shells
    ├── index.css                        # Global Tailwind directives and font imports
    ├── types/                           # Central TypeScript domain interfaces
    │   ├── database.types.ts            # Auto-generated Supabase schema definitions
    │   ├── auth.types.ts                # User roles, sessions, and MFA state types
    │   ├── mentorship.types.ts          # Request and session state machines
    │   └── career.types.ts              # Opportunities, applications, and referral types
    ├── lib/
    │   ├── supabase.ts                  # Typed Supabase client singleton
    │   ├── queryClient.ts               # TanStack Query client configuration with caching policies
    │   └── utils.ts                     # Tailwind class merge (clsx + twMerge) and formatters
    ├── contexts/
    │   ├── AuthContext.tsx              # Session persistence, role evaluation, and logout routines
    │   └── NotificationContext.tsx      # In-app notification state, Realtime subscription, and unread counter
    ├── hooks/
    │   ├── useAuth.ts                   # Hook accessing authenticated user context
    │   ├── useDirectory.ts              # Infinite query hook for profile directory view
    │   ├── useMentorship.ts             # Booking, completion, and rating mutations
    │   └── useNotifications.ts         # In-app alerts fetch and optimistic read toggle
    ├── components/
    │   ├── ui/                          # Reusable UI primitives (Button, Card, Input, Modal, Badge)
    │   │   ├── JkluPreloader.tsx        # Preserved official dual-dot loading animation
    │   │   ├── PlaceholderLogo.tsx      # Neutral default branding component
    │   │   ├── Button.tsx
    │   │   ├── Badge.tsx
    │   │   └── Modal.tsx
    │   ├── layout/                      # Application layout wrappers
    │   │   ├── Navbar.tsx               # Top navigation with brand logo, notifications, user menu
    │   │   ├── Sidebar.tsx              # Role-specific navigation sidebar (Student, Alumni, Admin)
    │   │   ├── Footer.tsx               # Official JKLU footer with academic disclaimer
    │   │   └── ProtectedLayout.tsx      # Route guard verifying active account status and AAL2
    │   └── globe/
    │       └── GlobalNetworkGlobe.tsx   # Preserved Three.js 3D earth sphere component
    └── features/
        ├── auth/                        # Login, Registration, MFA, and Demo Persona Switcher
        │   ├── LoginForm.tsx
        │   ├── DemoAccountSelector.tsx  # Genuine authentication trigger for pre-seeded personas
        │   ├── StudentSignUpForm.tsx
        │   ├── AlumniSignUpForm.tsx
        │   ├── TotpEnrollmentModal.tsx  # Initial QR code display & factor verification
        │   └── TotpMfaVerifyModal.tsx   # Subsequent login challenge modal
        ├── directory/                   # Public directory discovery and search faceting
        │   ├── DirectoryFilterBar.tsx
        │   ├── MentorCard.tsx
        │   └── ProfileDetailModal.tsx
        ├── mentorship/                  # Mentorship booking, calendar, and feedback
        │   ├── BookingModal.tsx
        │   ├── AvailabilityEditor.tsx
        │   ├── RequestActionCard.tsx
        │   └── SessionFeedbackModal.tsx
        ├── careers/                     # Jobs, direct applications, and referral requests
        │   ├── OpportunityCard.tsx
        │   ├── OpportunityFormModal.tsx
        │   ├── MinimalOpportunityReview.tsx # Milestone 5 minimal review panel
        │   ├── ApplicationSubmitModal.tsx
        │   └── ReferralRequestModal.tsx
        ├── admin/                       # Consolidated administrative dashboard (Milestone 6)
        │   ├── AdminDashboardPage.tsx
        │   ├── VerificationQueueTable.tsx
        │   ├── ConsolidatedOpportunityModeration.tsx
        │   ├── UserManagementTable.tsx
        │   ├── BatchImportModal.tsx
        │   └── AuditLogViewer.tsx
        └── notifications/               # In-app notifications drawer
            └── NotificationCenterDrawer.tsx
```

---

## 5. Target Supabase Project Structure

```
supabase/
├── config.toml                          # Local Supabase CLI configuration (ports, Auth, Storage, Hooks)
├── migrations/                          # Sequential, idempotent SQL migration files
│   ├── 20261109000001_core_extensions.sql
│   ├── 20261109000002_academic_hierarchy.sql
│   ├── 20261109000003_identity_and_users.sql
│   ├── 20261109000004_completion_and_lifecycle.sql
│   ├── 20261109000005_directory_and_networking.sql
│   ├── 20261109000006_mentorship_engine.sql
│   ├── 20261109000007_careers_and_referrals.sql
│   ├── 20261109000008_governance_and_audit.sql
│   ├── 20261109000009_views_and_functions.sql
│   ├── 20261109000010_storage_buckets_and_rls.sql
│   └── 20261109000011_auth_hooks_and_triggers.sql
├── functions/                           # Supabase Edge Functions (Deno runtime)
│   ├── before-user-created/             # HTTP Edge Function Auth Hook with Standard Webhooks Base64 secret verification
│   │   └── index.ts
│   ├── alumni-register/                 # Server-side hash calculation and trusted admin provisioning
│   │   └── index.ts
│   └── completion-import/               # Batch completion dry-run CSV parsing and validation
│       └── index.ts
└── seed.sql                             # Reference cohorts, academic hierarchy, skills & unlinked student rosters
```

---

## 6. Database Migration Sequence

The database schema must be deployed in strict topological order to respect foreign key hierarchies and kernel constraint dependencies:

```mermaid
flowchart TD
    M1["1. Core Extensions (uuid-ossp, pgcrypto, btree_gist) & app_internal schema"] --> M2["2. Academic Hierarchy (institutes, programmes, versions, cohorts)"]
    M2 --> M3["3. Identity & Users (users, user_emails, student_enrolments, alumni_verifications)"]
    M3 --> M4["4. Completion & Lifecycle (import_batches, staged, completion_records, lifecycle_events)"]
    M3 --> M5["5. Directory & Networking (domains, skills, profile_skills, connections, blocks, consents)"]
    M3 --> M6["6. Mentorship Engine (mentor_profiles, availabilities, requests, sessions, history, feedback)"]
    M3 --> M7["7. Careers & Referrals (opportunities, job_applications, referral_requests, history)"]
    M3 --> M8["8. Governance & Outbox (audit_logs, reports, moderation_actions, notifications, outbox)"]
    M5 & M6 & M7 & M8 --> M9["9. Views & Hardened Functions (profile_directory_view, get_user_contact_details, book_mentorship_session)"]
    M9 --> M10["10. Storage Buckets (File size limits & MIME types) & Storage RLS"]
    M10 --> M11["11. Auth Triggers & Role Lifecycle (handle_new_user, app_internal.process_user_email_confirmation)"]
```

### Migration Inventory & Responsibilities
1. **`20261109000001_core_extensions.sql`:** Enables `uuid-ossp`, `pgcrypto`, and `btree_gist`. Creates non-exposed schema `app_internal`.
   - PostgREST exposes only the `public` schema (`pgrst.db_schemas = "public"`).
   - Grants minimum permissions required for RLS invocation without exposing client RPC endpoints:
     ```sql
     CREATE SCHEMA IF NOT EXISTS app_internal;
     REVOKE ALL ON SCHEMA app_internal FROM PUBLIC, anon;
     GRANT USAGE ON SCHEMA app_internal TO authenticated, service_role;
     ```
2. **`20261109000002_academic_hierarchy.sql`:** Creates Tables 1–4 (`academic_institutes`, `academic_programmes`, `programme_versions`, `academic_cohorts`) with `programme_verification_status` and composite uniqueness.
3. **`20261109000003_identity_and_users.sql`:** Creates Tables 5–8 (`users`, `user_emails`, `student_enrolments`, `alumni_verifications`) with composite foreign key `(cohort_id, programme_id)` and default `directory_visibility_consent = FALSE`.
4. **`20261109000004_completion_and_lifecycle.sql`:** Creates Tables 9–12 (`completion_import_batches`, `completion_staged_records`, `completion_records`, `lifecycle_transition_events`).
   - Creates unique transition deduplication index to prevent duplicate events:
     ```sql
     CREATE UNIQUE INDEX IF NOT EXISTS uq_lifecycle_transition_dedup 
     ON public.lifecycle_transition_events (user_id, from_status, to_status, trigger_reason);
     ```
5. **`20261109000005_directory_and_networking.sql`:** Creates Tables 13–19 (`domains`, `skills`, `profile_skills`, `connection_requests`, `connections`, `user_blocks`, `contact_sharing_consents`).
6. **`20261109000006_mentorship_engine.sql`:** Creates Tables 20–25 (`mentor_profiles`, `mentor_availabilities`, `mentorship_requests`, `mentorship_sessions`, `session_status_history`, `session_feedback`) with dual GiST exclusion constraints:
   - **Mentor Non-Overlap with Exact 15-Minute Inter-Session Gap:**
     Uses a one-sided post-session buffer formula:
     ```sql
     -- buffered_slot reserves [scheduled_start_at, scheduled_end_at + 15 minutes)
     -- Half-open ranges [) guarantee exact 15-minute separation regardless of insertion order
     ALTER TABLE mentorship_sessions ADD CONSTRAINT ex_no_overlapping_mentor_sessions
     EXCLUDE USING gist (
       mentor_id WITH =,
       tstzrange(scheduled_start_at, scheduled_end_at + interval '15 minutes', '[)') WITH &&
     ) WHERE (status IN ('SCHEDULED', 'CONFIRMED'));
     ```
   - **Student Non-Overlap Constraint:**
     Students are prevented from holding simultaneous overlapping sessions across different mentors:
     ```sql
     ALTER TABLE mentorship_sessions ADD CONSTRAINT ex_no_overlapping_student_sessions
     EXCLUDE USING gist (
       student_id WITH =,
       tstzrange(scheduled_start_at, scheduled_end_at, '[)') WITH &&
     ) WHERE (status IN ('SCHEDULED', 'CONFIRMED'));
     ```
     *(Note: The 15-minute buffer is mentor-specific to allow mentor rest/prep; it does not apply between different mentors for the same student).*
7. **`20261109000007_careers_and_referrals.sql`:** Creates Tables 26–29 (`opportunities`, `job_applications`, `referral_requests`, `referral_status_history`) with `CO_OP` support, `reviewer_id`, active application partial unique index, and permanent referral lock on successful hires.
8. **`20261109000008_governance_and_audit.sql`:** Creates Tables 30–34 (`administrative_audit_logs`, `reports`, `moderation_actions`, `notifications`, `notification_outbox`) with append-only triggers and unique outbox reference.
9. **`20261109000009_views_and_functions.sql`:** 
   - Defines `profile_directory_view` with `WITH (security_invoker = true)`.
   - Defines helper functions in `app_internal` with `STABLE SECURITY DEFINER SET search_path = ''`:
     ```sql
     CREATE OR REPLACE FUNCTION app_internal.is_admin(p_user_id UUID) 
     RETURNS BOOLEAN LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
     BEGIN
       RETURN EXISTS (SELECT 1 FROM public.users WHERE id = p_user_id AND role = 'ADMIN' AND is_active = TRUE);
     END;
     $$;

     CREATE OR REPLACE FUNCTION app_internal.is_unblocked_with(p_user_a UUID, p_user_b UUID) 
     RETURNS BOOLEAN LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
     BEGIN
       RETURN NOT EXISTS (
         SELECT 1 FROM public.user_blocks 
         WHERE (blocker_id = p_user_a AND blocked_id = p_user_b)
            OR (blocker_id = p_user_b AND blocked_id = p_user_a)
       );
     END;
     $$;

     REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app_internal FROM PUBLIC, anon;
     GRANT EXECUTE ON FUNCTION app_internal.is_admin(UUID) TO authenticated, service_role;
     GRANT EXECUTE ON FUNCTION app_internal.is_unblocked_with(UUID, UUID) TO authenticated, service_role;
     ```
   - Defines serialized procedure `book_mentorship_session`:
     - Locks student record: `PERFORM id FROM users WHERE id = v_student_id FOR UPDATE;`
     - Validates active booking count ($\le 2$ active sessions in `SCHEDULED` or `CONFIRMED`).
     - Locks mentor record: `PERFORM id FROM mentor_profiles WHERE id = v_mentor_id FOR UPDATE;`
     - Validates mentor availability and monthly capacity limit.
     - Inserts session row; GiST exclusion constraints guarantee exact 15-minute gap and non-overlap under concurrent attempts.
10. **`20261109000010_storage_buckets_and_rls.sql`:** Configures bucket-level size limits and allowed MIME types directly on `storage.buckets`:
    ```sql
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES 
      ('verification-documents', 'verification-documents', false, 5242880, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
      ('application-resumes', 'application-resumes', false, 2097152, ARRAY['application/pdf']),
      ('profile-avatars', 'profile-avatars', false, 512000, ARRAY['image/jpeg', 'image/png', 'image/webp'])
    ON CONFLICT (id) DO UPDATE SET
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;
    ```
    Binds Storage RLS policies on `storage.objects` for ownership and access authorization (`auth.uid()`).
11. **`20261109000011_auth_hooks_and_triggers.sql`:** 
    - Defines `app_internal.process_user_email_confirmation(p_user_id UUID)` in the private `app_internal` schema. Revokes execute from `PUBLIC`, `anon`, and `authenticated`; grants execute strictly to `postgres` and `service_role`. Derives email and role from trusted database records (never from caller parameters).
    - Defines `public.handle_new_user()` on `AFTER INSERT ON auth.users`, assigning `public.users.role` from trusted metadata `raw_app_meta_data->>'app_role'`, handling pre-confirmed users immediately, and auditing admin role assignments.
    - Defines `trg_on_auth_user_confirmed` on `AFTER UPDATE OF email_confirmed_at ON auth.users`.
    - Defines `public.approve_alumni_verification(p_verification_id UUID)` requiring `AAL2` and `is_admin()`, updating `account_status = 'ACTIVE'`, and recording an administrative audit log.
    - Defines `trg_guard_user_columns` preventing unauthorized client tampering with `role`, `account_status`, or audit fields.

### Database Verification Queries
Following deployment, schema integrity is verified through dedicated queries:
- **Base Tables Count (exactly 34):**
  ```sql
  SELECT count(*) FROM information_schema.tables 
  WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
  ```
- **Views Count (exactly 1):**
  ```sql
  SELECT count(*) FROM information_schema.views 
  WHERE table_schema = 'public';
  ```
- **Storage Buckets Count (exactly 3):**
  ```sql
  SELECT count(*) FROM storage.buckets;
  ```

---

## 7. Authentication & Lifecycle Implementation Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User as Student / Alumni / Admin
    participant SPA as React Application
    participant GoTrue as Supabase Auth (GoTrue)
    participant EdgeHook as HTTP Edge Function Hook (/before-user-created)
    participant DB as PostgreSQL (Triggers, RLS & app_internal)

    alt Student Registration Flow (Local Mailpit Testing)
        User->>SPA: Submits registration form (email: student@jklu.edu.in, password)
        SPA->>GoTrue: signUp(email, password)
        GoTrue->>EdgeHook: POST /functions/v1/before-user-created (Standard Webhooks Verified)
        EdgeHook->>EdgeHook: Extract Base64 secret (.replace(/^v1,whsec_/, '')) & verify rawBody signature
        EdgeHook->>EdgeHook: Validate email ends with '@jklu.edu.in'
        alt Domain Authorized & Signature Valid
            EdgeHook-->>GoTrue: HTTP 200 with empty body {}
            GoTrue->>DB: INSERT INTO auth.users
            DB->>DB: Trigger: handle_new_user() -> public.users (role: STUDENT, status: PENDING_EMAIL)
            GoTrue-->>SPA: Return unconfirmed session
            User->>User: Opens Mailpit (localhost:54324) & clicks confirmation link
            GoTrue->>DB: UPDATE auth.users SET email_confirmed_at = NOW()
            DB->>DB: Trigger: trg_on_auth_user_confirmed -> app_internal.process_user_email_confirmation() -> status: ACTIVE
        else Unauthorized Signature / Stale
            EdgeHook-->>GoTrue: HTTP 401 Unauthorized {"error": {"message": "Invalid webhook signature"}}
        else Domain Unauthorized
            EdgeHook-->>GoTrue: HTTP 400 Bad Request {"error": {"message": "Registration restricted to verified @jklu.edu.in email addresses."}}
            GoTrue-->>SPA: Return 400 error alert
        end
    else Normal Alumni Registration Flow
        User->>SPA: Uploads synthetic Student ID scan (<=5MB) & degree details
        SPA->>DB: Call Edge Function /functions/v1/alumni-register
        DB->>DB: Admin API createUser(role: ALUMNI, email_confirm: false)
        DB-->>SPA: Return account_status: PENDING_ALUMNI_VERIFICATION
        Note over DB: Email confirmation alone does NOT activate Alumni. Requires AAL2 Admin review.
    else Administrator Subsequent Login with TOTP MFA
        User->>SPA: Enters Admin credentials (admin.demo@jklu.edu.in)
        SPA->>GoTrue: signInWithPassword()
        GoTrue-->>SPA: Return AAL1 Session (MFA Challenge Required)
        SPA->>User: Prompt for 6-Digit TOTP Authenticator Code
        User->>SPA: Enters code from Authenticator app
        SPA->>GoTrue: mfa.challengeAndVerify(factorId, code)
        GoTrue-->>SPA: Return AAL2 Elevated JWT
        SPA->>DB: Admin RPC calls allowed (AAL2 verified in kernel)
    end
```

### 7.1 Standard Webhooks Verification for HTTP Auth Hook
1. **Implementation Location:** `supabase/functions/before-user-created/index.ts`.
2. **Standard Webhooks Library & Base64 Secret Extraction:**
   - Employs standard webhook verification via `import { Webhook } from "npm:standardwebhooks@^1.0.0"`.
   - Extracts the raw Base64 secret portion from the environment variable:
     ```typescript
     const storedSecret = Deno.env.get("AUTH_HOOK_SECRET");
     if (!storedSecret) {
       return new Response(JSON.stringify({ error: { message: "Server misconfiguration: missing webhook secret" } }), { status: 500 });
     }
     const secret = storedSecret.replace(/^v1,whsec_/, "");
     const wh = new Webhook(secret);
     ```
3. **Verification Process:**
   - Reads the request body as raw text via `const rawBody = await req.text();` before parsing JSON.
   - Extracts headers: `webhook-id`, `webhook-timestamp`, and `webhook-signature`.
   - Calls `wh.verify(rawBody, headers)`. The library verifies HMAC signatures and automatically rejects requests with timestamps outside the 5-minute tolerance window.
   - If verification fails or headers are missing, throws `WebhookVerificationError` $ightarrow$ returns HTTP 401 Unauthorized.
4. **Local and Hosted Configuration:**
   - Local CLI (`supabase/config.toml`):
     ```toml
     [auth.hook.before_user_created]
     enabled = true
     uri = "http://host.docker.internal:54321/functions/v1/before-user-created"
     secrets = "env(AUTH_HOOK_SECRET)"
     ```
     *(Uses `host.docker.internal` so the Auth container can reach the host API gateway on port 54321).*
   - Hosted: Configured in Supabase Dashboard (Authentication $ightarrow$ Hooks $ightarrow$ Before User Created) and set via `supabase secrets set AUTH_HOOK_SECRET=v1,whsec_...`.
5. **Contract & Behavior:**
   - Extracts `user.email` from verified payload.
   - If `email.toLowerCase().endsWith("@jklu.edu.in")`: returns HTTP 200 with `{}` (empty JSON object).
   - If non-JKLU domain: returns HTTP 400 Bad Request with:
     `{"error": {"message": "Registration is restricted to official @jklu.edu.in university email addresses."}}`.
   - The hook is strictly an allow/deny gate; it does not assign `app_metadata` or modify user claims.

### 7.2 Secure, Idempotent Lifecycle Function (`app_internal.process_user_email_confirmation`)
1. **Security & Privilege Hardening:**
   - Resides strictly in `app_internal` (not exposed to PostgREST).
   - `REVOKE ALL ON FUNCTION app_internal.process_user_email_confirmation(UUID) FROM PUBLIC, anon, authenticated;`
   - `GRANT EXECUTE ON FUNCTION app_internal.process_user_email_confirmation(UUID) TO postgres, service_role;`
   - Accepts only `p_user_id UUID`. All user data, emails, and roles are queried directly from `auth.users` and `public.users` internally, preventing parameter tampering.
2. **Function Definition:**
   ```sql
   CREATE OR REPLACE FUNCTION app_internal.process_user_email_confirmation(p_user_id UUID)
   RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
   DECLARE
     v_auth_email TEXT;
     v_auth_confirmed_at TIMESTAMPTZ;
     v_app_meta JSONB;
     v_app_role public.user_role_enum;
     v_current_status public.account_status_enum;
     v_enrolment RECORD;
   BEGIN
     -- 1. Derive trusted parameters directly from internal auth record
     SELECT email, email_confirmed_at, raw_app_meta_data 
     INTO v_auth_email, v_auth_confirmed_at, v_app_meta
     FROM auth.users WHERE id = p_user_id;

     IF v_auth_email IS NULL OR v_auth_confirmed_at IS NULL THEN
       RETURN; -- User does not exist or email is not confirmed
     END IF;

     -- 2. Query application record
     SELECT role, account_status INTO v_app_role, v_current_status 
     FROM public.users WHERE id = p_user_id;

     -- 3. Idempotency guard: if already ACTIVE, avoid duplicate processing
     IF v_current_status = 'ACTIVE' THEN
       RETURN;
     END IF;

     -- 4. Route based on verified application role
     IF v_app_role = 'ADMIN' THEN
       UPDATE public.users SET account_status = 'ACTIVE', is_active = TRUE WHERE id = p_user_id;
       INSERT INTO public.lifecycle_transition_events (user_id, from_status, to_status, trigger_reason)
       VALUES (p_user_id, COALESCE(v_current_status::text, 'PENDING_EMAIL'), 'ACTIVE', 'ADMIN_PROVISIONED_CONFIRMED')
       ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;

     ELSIF v_app_role = 'ALUMNI' THEN
       -- Check for explicit trusted operator demo pre-approval flag
       IF (v_app_meta->>'is_demo_preapproved') = 'true' THEN
         UPDATE public.users SET account_status = 'ACTIVE', is_active = TRUE WHERE id = p_user_id;
         INSERT INTO public.lifecycle_transition_events (user_id, from_status, to_status, trigger_reason)
         VALUES (p_user_id, COALESCE(v_current_status::text, 'PENDING_EMAIL'), 'ACTIVE', 'ALUMNI_DEMO_PREAPPROVED')
         ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;
         INSERT INTO public.administrative_audit_logs (actor_user_id, action, target_entity, details)
         VALUES (p_user_id, 'DEMO_ALUMNI_PREAPPROVED', 'users', jsonb_build_object('user_id', p_user_id));
       ELSE
         -- Normal Alumni Registration: Email confirmation retains PENDING_ALUMNI_VERIFICATION
         -- Protected capabilities remain inactive until an AAL2 Administrator approves verification
         UPDATE public.users SET account_status = 'PENDING_ALUMNI_VERIFICATION', is_active = FALSE WHERE id = p_user_id;
         INSERT INTO public.lifecycle_transition_events (user_id, from_status, to_status, trigger_reason)
         VALUES (p_user_id, COALESCE(v_current_status::text, 'PENDING_EMAIL'), 'PENDING_ALUMNI_VERIFICATION', 'ALUMNI_EMAIL_CONFIRMED_AWAITING_REVIEW')
         ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;
       END IF;

     ELSE -- STUDENT role
       -- Attempt roster match against pre-loaded university enrolments
       SELECT * INTO v_enrolment FROM public.student_enrolments 
       WHERE official_email = v_auth_email AND user_id IS NULL;

       IF FOUND THEN
         UPDATE public.users SET account_status = 'ACTIVE', is_active = TRUE WHERE id = p_user_id;
         UPDATE public.student_enrolments SET user_id = p_user_id WHERE id = v_enrolment.id;
         INSERT INTO public.lifecycle_transition_events (user_id, from_status, to_status, trigger_reason)
         VALUES (p_user_id, COALESCE(v_current_status::text, 'PENDING_EMAIL'), 'ACTIVE', 'EMAIL_CONFIRMED_AND_ROSTER_MATCHED')
         ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;
       ELSE
         -- If already marked pending roster verification, avoid re-inserting duplicate transition event
         IF v_current_status = 'PENDING_STUDENT_ROSTER_VERIFICATION' THEN
           RETURN;
         END IF;
         UPDATE public.users SET account_status = 'PENDING_STUDENT_ROSTER_VERIFICATION', is_active = FALSE WHERE id = p_user_id;
         INSERT INTO public.lifecycle_transition_events (user_id, from_status, to_status, trigger_reason)
         VALUES (p_user_id, COALESCE(v_current_status::text, 'PENDING_EMAIL'), 'PENDING_STUDENT_ROSTER_VERIFICATION', 'EMAIL_CONFIRMED_UNMATCHED_ROSTER')
         ON CONFLICT (user_id, from_status, to_status, trigger_reason) DO NOTHING;
       END IF;
     END IF;
   END;
   $$;
   ```
3. **Trigger Execution:**
   - `handle_new_user()` (`AFTER INSERT ON auth.users`): If `NEW.email_confirmed_at IS NOT NULL` (pre-confirmed demo persona), calls `app_internal.process_user_email_confirmation(NEW.id)`.
   - `trg_on_auth_user_confirmed` (`AFTER UPDATE OF email_confirmed_at ON auth.users`): When transitioning from NULL to non-NULL, calls `app_internal.process_user_email_confirmation(NEW.id)`.

### 7.3 Server-Enforced Hosted Signup Restriction
- On the hosted Supabase project, public self-signup is disabled at the GoTrue server configuration level:
  `auth.enable_signup = false` in Supabase project authentication settings.
- Any direct client `POST /auth/v1/signup` call returns HTTP 403 Forbidden with `Signups not allowed for this instance`.
- In addition, the HTTP Edge Function hook inspects `PUBLIC_SIGNUP_DISABLED === "true"` and rejects public signups with HTTP 403.
- Trusted operator provisioning scripts using the Supabase Auth Admin API (`supabase.auth.admin.createUser`) with `SUPABASE_SERVICE_ROLE_KEY` bypass the public signup disablement flag, enabling seamless setup of demo personas without exposing the system to public account creation.

---

## 8. Feature Implementation Milestones (Milestones 0 to 8)

---

### Milestone 0 — Project Foundation
- **Objective:** Establish the modern React 18 + TypeScript + Vite project foundation using exact pinned toolchain versions on Node.js 24 Maintenance LTS (`v24.22.2`), configure Tailwind CSS v3 with JKLU brand tokens and neutral default placeholder branding, configure Cloudflare Pages security headers, establish client routing, and migrate existing visual assets without modifying git remotes.
- **Pinned Toolchain & Dependencies:**
  - Node.js Maintenance LTS: `v24.22.2` (enforced via `.nvmrc` and `.node-version`)
  - Package Manager: `npm v11.1.0` (enforced via committed `package-lock.json`)
  - Script Runner: `tsx@4.19.2` (for deterministic TypeScript script execution without compilation overhead)
  - Framework: `react@18.3.1`, `react-dom@18.3.1`, `@types/react@18.3.12`, `@types/react-dom@18.3.1`
  - Build Tool: `vite@5.4.10`, `@vitejs/plugin-react@4.3.3`
  - Language: `typescript@5.6.3`
  - Routing: `react-router-dom@6.27.0`
  - Styling: `tailwindcss@3.4.14`, `postcss@8.4.47`, `autoprefixer@10.4.20`, `@tailwindcss/forms@0.5.9`
  - State & Data: `@tanstack/react-query@5.59.16`, `@supabase/supabase-js@2.46.1`
  - Graphics & UI: `three@0.169.0`, `@types/three@0.169.0`, `lucide-react@0.454.0`, `sonner@1.5.0`
- **Files/Modules Expected to be Created:**
  - `.nvmrc`, `.node-version`, `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`
  - `tailwind.config.js`, `postcss.config.js`, `public/_headers`
  - `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/lib/utils.ts`
  - `src/components/ui/JkluPreloader.tsx`, `src/components/ui/PlaceholderLogo.tsx`
  - `public/assets/brand/*`, `public/assets/globe/*`, `public/assets/campus/*`
- **Dependencies:** None.
- **Technical Tasks:**
  1. Initialize Vite project with React and TypeScript templates using exact pinned versions on Node.js `v24.22.2`.
  2. Configure Tailwind CSS v3 with official JKLU color tokens (`#FF6600`, `#0099FF`, `#994073`, `#0036A1`, `#F8F8F8`).
  3. Create `public/_headers` defining strict Content Security Policy and security headers.
  4. Set up React Router v6 with baseline route shells (`/`, `/login`, `/signup`, `/dashboard`, `/directory`, `/requests`, `/sessions`, `/careers`, `/admin`).
  5. Port the official JKLU dual-dot animated preloader from `js/theme.js` into `<JkluPreloader />`.
  6. Implement `<PlaceholderLogo />` as the default application branding component.
  7. Verify `.gitignore` includes `node_modules`, `.env`, `.env.local`, and `dist`.
  8. Verify Git remote status: confirm `origin` is untouched and no push operations occur.
- **Acceptance Criteria:**
  - Vite dev server starts cleanly on Node.js Maintenance LTS `v24.22.2` with zero TypeScript or PostCSS errors.
  - Page renders with official JKLU color tokens, responsive navbar, neutral placeholder logo, and animated preloader.
  - `public/_headers` exists and contains valid CSP directives.
  - Git remote is verified unchanged pointing strictly to the local repository.
- **Manual Testing Procedure:**
  1. Verify node version: `node -v` outputs `v24.22.2`.
  2. Run `npm run dev` and navigate to `http://localhost:5173`.
  3. Verify `npm run build` generates `dist/_headers` matching `public/_headers`.
- **Estimated Relative Complexity:** **Low**

---

### Milestone 1 — Supabase Foundation & Relational Schema
- **Objective:** Configure the local Supabase CLI environment, deploy all 11 sequential database migrations (34 base tables, 1 view, 3 buckets, enums, composite foreign keys, one-sided 15-minute GiST exclusion constraints, internal helper schema, and Storage bucket limits), execute reference data seeding, and provision Auth personas via trusted Admin script.
- **Files/Modules Expected to be Created:**
  - `supabase/config.toml`
  - `supabase/migrations/20261109000001_core_extensions.sql` through `20261109000011_auth_hooks_and_triggers.sql`
  - `supabase/seed.sql`
  - `scripts/provision-local-personas.ts`, `scripts/seed-dependent-data.ts`
  - `src/lib/supabase.ts`, `src/types/database.types.ts`
- **Dependencies:** Milestone 0.
- **Coherent Provisioning & Seeding Sequence:**
  1. **Step 1: Database Reset & Schema Deployment:**
     Execute `supabase db reset`. Applies Migrations 1–11 and runs `supabase/seed.sql`.
     `seed.sql` inserts ONLY structural reference data: academic institutes, programmes, versions, cohorts, skills, domains, and unlinked student enrolment rosters (`student_enrolments` with `user_id = NULL`). `seed.sql` does NOT insert rows into `public.users`.
  2. **Step 2: Auth Persona Provisioning via Admin Script:**
     Execute `npx tsx scripts/provision-local-personas.ts`.
     Calls `supabase.auth.admin.createUser` with `email_confirm: true` and valid RFC 4122 UUIDv4 identifiers:
     - Student Persona: `a0000000-0000-4000-a000-000000000001` (`app_metadata: { app_role: 'STUDENT' }`)
     - Mentor Persona: `a0000000-0000-4000-a000-000000000002` (`app_metadata: { app_role: 'ALUMNI', is_demo_preapproved: 'true' }`)
     - Admin Persona: `a0000000-0000-4000-a000-000000000003` (`app_metadata: { app_role: 'ADMIN' }`)
  3. **Step 3: Trigger Execution & Base Account Creation:**
     `AFTER INSERT ON auth.users` trigger (`handle_new_user()`) creates the corresponding `public.users` records with the exact UUIDs, sets role from `app_metadata`, invokes `app_internal.process_user_email_confirmation()`, and links the student enrolment record.
  4. **Step 4: Dependent Application Data Seeding:**
     Execute `npx tsx scripts/seed-dependent-data.ts`.
     Seeds dependent tables (`mentor_profiles`, `mentor_availabilities`, `opportunities`, `job_applications`, `connection_requests`) using the confirmed UUIDs.
- **Technical Tasks:**
  1. Initialize local Supabase stack (`supabase init`) and configure `config.toml` (Mailpit on port 54324, Edge Function hook pointing to `http://host.docker.internal:54321/functions/v1/before-user-created`).
  2. Create isolated internal schema `app_internal` and define helper functions `is_admin`, `is_unblocked_with`, and `process_user_email_confirmation`. Grant execution privileges strictly to authorized roles.
  3. Deploy Migrations 1 through 11 in topological order.
  4. Implement one-sided post-session mentor exclusion constraint:
     `tstzrange(scheduled_start_at, scheduled_end_at + interval '15 minutes', '[)') WITH &&`.
  5. Implement student schedule non-overlap constraint:
     `tstzrange(scheduled_start_at, scheduled_end_at, '[)') WITH &&`.
  6. Configure Storage buckets with bucket-level file-size limits and allowed MIME types in `storage.buckets`.
  7. Generate typed TypeScript definitions (`supabase gen types typescript --local > src/types/database.types.ts`).
- **Acceptance Criteria:**
  - `supabase db reset` applies all 11 migrations with zero warnings or errors.
  - Exactly 34 base tables, 1 view, and 3 storage buckets created in PostgreSQL.
  - Direct PostgREST RPC calls to `is_admin`, `is_unblocked_with`, or `process_user_email_confirmation` return HTTP 404 (schema not exposed).
  - Authenticated queries invoking RLS policies that call `app_internal.is_unblocked_with` succeed without permission errors.
  - Storage bucket rejects direct uploads exceeding file size or disallowed MIME types.
  - Provisioned synthetic personas have matching `auth.users` and `public.users` records with verified roles and active status.
- **Manual Testing Procedure:**
  1. Execute `supabase db reset`.
  2. Query base tables: `SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';` (verifying exactly 34).
  3. Run `npx tsx scripts/provision-local-personas.ts` followed by `npx tsx scripts/seed-dependent-data.ts`.
  4. Verify roles: `SELECT id, email, role, account_status FROM public.users;` -> verify Student, Alumni, and Admin are correctly provisioned and active.
- **Estimated Relative Complexity:** **High**

---

### Milestone 2 — Authentication & User Profiles
- **Objective:** Implement GoTrue authentication with PKCE flow, distinct authenticated sessions for persona switching, complete Admin TOTP MFA enrollment and verification, supported MFA factor recovery using official Admin SDK, student email confirmation trigger, profile editing, and explicit directory consent.
- **Files/Modules Expected to be Created:**
  - `src/contexts/AuthContext.tsx`, `src/hooks/useAuth.ts`
  - `src/features/auth/LoginForm.tsx`, `src/features/auth/DemoAccountSelector.tsx`
  - `src/features/auth/TotpEnrollmentModal.tsx`, `src/features/auth/TotpMfaVerifyModal.tsx`
  - `src/features/auth/StudentSignUpForm.tsx`, `src/features/auth/AlumniSignUpForm.tsx`
  - `src/features/profile/ProfileEditor.tsx`, `src/components/layout/ProtectedLayout.tsx`
  - `scripts/bootstrap-admin-mfa.ts`
- **Dependencies:** Milestone 1.
- **Technical Tasks:**
  1. Implement `AuthContext` tracking user role, account status, and session tokens via Supabase JS client.
  2. Implement login form with `<DemoAccountSelector />`: provides quick credential prefill for synthetic demo accounts (`student.demo@jklu.edu.in`, `alumni.demo@jklu.edu.in`, `admin.demo@jklu.edu.in`).
  3. Ensure persona switching requires an explicit `signOut()` and genuine `signInWithPassword()` call; no client-side role impersonation in React state.
  4. Implement `<TotpEnrollmentModal />` displaying the QR code SVG only once during enrollment, calling `mfa.challengeAndVerify()`.
  5. Implement `<TotpMfaVerifyModal />` prompting for 6-digit TOTP code upon subsequent admin login to elevate session to `aal2`.
  6. Document and test supported MFA factor recovery using `supabase.auth.admin.mfa.deleteFactor({ userId, id: factorId })`.
  7. Implement `StudentSignUpForm` with `@jklu.edu.in` domain validation; triggers HTTP Edge Function hook returning `{}` on success.
  8. Connect student email-confirmation trigger (`trg_on_auth_user_confirmed`) invoking `app_internal.process_user_email_confirmation()` to update `account_status = 'ACTIVE'` upon confirmation.
  9. Implement `ProfileEditor` with profile bio, headline, links, and explicit directory opt-in toggle (`directory_visibility_consent`, default `false`).
  10. Enforce `ProtectedLayout`: inspects `is_caller_active()`; permits self-service exceptions (status viewing, password recovery) while blocking inactive users from business routes.
- **Acceptance Criteria:**
  - Authentication functions reliably on local test environment (target response $<1000$ ms).
  - Switching personas performs a complete logout and authenticates as a distinct Supabase Auth user.
  - Admin login requires TOTP challenge and elevates JWT to `aal2`.
  - MFA recovery via official SDK `deleteFactor` invalidates active sessions and allows successful re-authentication and re-enrollment.
  - Direct attempts to invoke `process_user_email_confirmation` from client return HTTP 404 / 403.
  - Non-consenting users (`directory_visibility_consent = FALSE`) do not appear in directory queries.
  - Inactive or suspended accounts attempting to browse directory receive clean suspension alert.
- **Manual Testing Procedure:**
  1. Sign in as `student.demo@jklu.edu.in`, navigate to Profile Settings, verify directory consent is unchecked.
  2. Toggle consent to `true`, save, and verify row updates in database.
  3. Log out and sign in as `admin.demo@jklu.edu.in`, enter invalid 6-digit MFA code (verify rejection), enter valid code (verify dashboard access).
  4. Test factor recovery: execute `npx tsx scripts/bootstrap-admin-mfa.ts --reset-admin`, verify admin sessions are invalidated, log in with password, and re-enroll TOTP factor.
- **Estimated Relative Complexity:** **Medium**

---

### Milestone 3 — Alumni Networking & Social Boundaries
- **Objective:** Implement public directory discovery using `profile_directory_view`, profile detail modals, bidirectional connection requests, blocking/unblocking with `app_internal.is_unblocked_with`, and audited contact sharing.
- **Files/Modules Expected to be Created:**
  - `src/features/directory/DirectoryPage.tsx`, `src/features/directory/MentorCard.tsx`
  - `src/features/directory/DirectoryFilterBar.tsx`, `src/features/directory/ProfileDetailModal.tsx`
  - `src/features/networking/ConnectionManager.tsx`, `src/hooks/useDirectory.ts`
- **Dependencies:** Milestone 2.
- **Technical Tasks:**
  1. Connect `DirectoryPage` to `GET /rest/v1/profile_directory_view` with keyword, domain, and skills filtering.
  2. Implement transient signed URL generation ($\le 120$ minutes) for profile avatars.
  3. Implement connection request workflow (`connection_requests`): Send request with 300-char note, Accept, Decline, and Cancel pending.
  4. Enforce at most 1 pending connection request between pairs via partial unique index.
  5. Implement unilateral blocking (`user_blocks`): invoking user immediately masks blocker and blocked user bidirectionally via `app_internal.is_unblocked_with`.
  6. Implement bilateral contact sharing (`set_contact_sharing_consent`) and contact inspection (`get_user_contact_details`), verifying active connection and unblocked status.
- **Acceptance Criteria:**
  - Directory displays only active users with `directory_visibility_consent = TRUE`.
  - Blocked users immediately disappear from directory search results bidirectionally.
  - Private phone numbers and personal emails remain unexposed until mutual connection and explicit sharing consent are granted.
- **Manual Testing Procedure:**
  1. User A blocks User B.
  2. Log in as User B: verify User A's profile card does not appear in directory.
  3. User B attempts direct API call `GET /profile_directory_view?id=eq.{UserA_ID}`: verify returns empty array `[]`.
- **Estimated Relative Complexity:** **Medium**

---

### Milestone 4 — Mentorship Lifecycle & Buffered Scheduling
- **Objective:** Implement the complete 9-state mentorship request machine, mentor availability editor, atomic 45-minute session booking with exact one-sided 15-minute post-session buffer, transaction serialization for active booking and capacity caps, dual exclusion protection, session completion, and opt-in reviews.
- **Files/Modules Expected to be Created:**
  - `src/features/mentorship/AvailabilityEditor.tsx`, `src/features/mentorship/BookingModal.tsx`
  - `src/features/mentorship/MentorshipRequestList.tsx`, `src/features/mentorship/SessionFeedbackModal.tsx`
  - `src/features/mentorship/StarRating.tsx`, `src/hooks/useMentorship.ts`
- **Dependencies:** Milestone 3.
- **Technical Tasks:**
  1. Implement `AvailabilityEditor` allowing mentors to define recurring weekly availability windows.
  2. Implement student request submission (`mentorship_requests`): topics, goals, and duration (2–12 weeks), initializing status to `PENDING`.
  3. Implement mentor response actions: Accept, Decline (with mandatory reason), or Propose Alternative Slot (`ALTERNATIVE_PROPOSED`).
  4. Implement `BookingModal` executing PostgreSQL RPC `book_mentorship_session`:
     - Locks student record (`SELECT id FROM users WHERE id = v_student_id FOR UPDATE`) before counting active bookings.
     - Enforces maximum 2 active bookings per student (`SCHEDULED` or `CONFIRMED`).
     - Locks mentor record (`SELECT id FROM mentor_profiles WHERE id = v_mentor_id FOR UPDATE`) for capacity validation.
     - Rechecks availability window and capacity limits inside the transaction.
     - Enforces 45-minute duration and minimum 24-hour advance booking window.
     - Calculates post-session buffer: `buffered_slot = tstzrange(start, end + interval '15 minutes', '[)')`.
     - Calculates student slot: `scheduled_slot = tstzrange(start, end, '[)')`.
     - Relies on dual GiST constraints to guarantee exact 15-minute mentor separation and student non-overlap.
  5. Implement session cancellation (`cancel_mentorship_session`): requires $\ge 20$-character reason if $<24$ hours.
  6. Implement session completion (`complete_mentorship_session`) transitioning status to `COMPLETED`.
  7. Implement feedback submission (`session_feedback`): 1–5 stars with opt-in publication checkbox (`is_public = TRUE`).
  8. Handle mentors with zero reviews cleanly in UI ("New Mentor — No Reviews Yet") without inventing a default 5.0 rating.
- **Acceptance Criteria & Boundary Tests:**
  - **Boundary Test 1 (Exact 15-min gap accepted):** Session 1 ends at 10:45 AM; Session 2 begins at 11:00 AM $ightarrow$ **ACCEPTED** (both sessions committed).
  - **Boundary Test 2 (14-min gap rejected):** Session 1 ends at 10:45 AM; Session 2 begins at 10:59 AM $ightarrow$ **REJECTED** (SQL error `23P01`).
  - **Boundary Test 3 (Reverse insertion order):** Insert Session 2 (10:59 start) first, then attempt Session 1 (10:00–10:45) $ightarrow$ **REJECTED** (SQL error `23P01`).
  - **Boundary Test 4 (Student cross-mentor non-overlap):** Student A books Mentor X (10:00–10:45) and attempts Mentor Y (10:15–11:00) $ightarrow$ **REJECTED** (`23P01`). Back-to-back booking with Mentor Y (10:45–11:30) $ightarrow$ **ACCEPTED** (buffer is mentor-specific).
  - Transaction row locks guarantee a student cannot exceed 2 active bookings even under simultaneous concurrent booking submissions.
  - Unreviewed mentors display "New Mentor — No Reviews Yet" rather than a fabricated 5.0 score.
- **Estimated Relative Complexity:** **High**

---

### Milestone 5 — Careers, Job Applications & Permanent Referral Lock
- **Objective:** Implement opportunity authoring, minimal administrative opportunity moderation for listing approval, career directory with `CO_OP` support, direct job applications with 2 MB resume upload (enforced at bucket level), and referral requests with permanent lock on successful hires.
- **Files/Modules Expected to be Created:**
  - `src/features/careers/CareerDirectoryPage.tsx`, `src/features/careers/OpportunityCard.tsx`
  - `src/features/careers/OpportunityFormModal.tsx`, `src/features/careers/MinimalOpportunityReview.tsx`
  - `src/features/careers/ApplicationSubmitModal.tsx`, `src/features/careers/ReferralRequestModal.tsx`
  - `src/hooks/useCareers.ts`
- **Dependencies:** Milestone 4.
- **Technical Tasks:**
  1. Implement `OpportunityFormModal` allowing alumni to submit postings with types: `INTERNSHIP`, `FULL_TIME`, `PART_TIME`, `RESEARCH_PROJECT`, `CO_OP` (defaults to `PENDING_APPROVAL`).
  2. Implement minimal Administrator opportunity-moderation panel (`<MinimalOpportunityReview />`): allows admins to review submitted listings and transition status to `APPROVED_PUBLISHED`, `CHANGES_REQUESTED`, or `REJECTED`, enabling career directory testing.
  3. Implement `resubmit_opportunity` RPC allowing author to revise and re-submit listings in `CHANGES_REQUESTED` state.
  4. Implement `ApplicationSubmitModal` for direct job applications: uploads resume PDF ($\le 2$ MB, validated at bucket level in `application-resumes`), and creates record in `job_applications`.
  5. Enforce active application partial unique index (`uq_active_application_per_user_opp`): prevents duplicate direct applications until prior application reaches terminal state (`DECLINED`, `WITHDRAWN`, `CLOSED_EXPIRED`).
  6. Implement distinct `ReferralRequestModal` for employee referral requests:
     - Locks opportunity row via `SELECT ... FOR UPDATE` to enforce `max_referral_slots`.
     - Enforces partial unique index `uq_active_referral_per_student_opp`.
     - **Permanent Lock Invariant:** Transitions to `EMPLOYER_ACCEPTED` or `HIRED` permanently retain the unique lock, preventing second referrals for that job.
     - Unsuccessful transitions (`DECLINED`, `WITHDRAWN`, `REJECTED_BY_EMPLOYER`, `EXPIRED`) release the lock.
- **Acceptance Criteria:**
  - Direct job application and employee referral request operate as distinct workflows with separate modal dialogs and database tables.
  - Opportunities in `PENDING_APPROVAL` or `CHANGES_REQUESTED` are visible only to the creator and administrators.
  - Resumes exceeding 2 MB or non-PDF files are rejected by the Storage bucket.
  - A candidate marked as `HIRED` via referral cannot submit a second referral request for the same opportunity.
- **Manual Testing Procedure:**
  1. Student applies directly for Job X; attempts second direct application in another tab: verify rejected with `409 Conflict`.
  2. In a separate flow, Student requests a referral from an Alumnus for Job X.
  3. Alumnus marks Student referral status as `HIRED`. Student attempts to request referral again: verify rejected permanently.
- **Estimated Relative Complexity:** **Medium**

---

### Milestone 6 — Administrator Dashboard, Governance & Batch Ingestion
- **Objective:** Implement consolidated administrative governance consoles: alumni verification document queue with synthetic sample ID inspection, formal administrative approval transition for normal alumni accounts, consolidated opportunity moderation, user suspension and immediate session revocation, incident reporting, append-only audit trail inspection, completion CSV batch dry-run imports, and Storage API retention cleanup.
- **Files/Modules Expected to be Created:**
  - `src/features/admin/AdminDashboardPage.tsx`, `src/features/admin/VerificationQueueTable.tsx`
  - `src/features/admin/ConsolidatedOpportunityModeration.tsx`, `src/features/admin/UserManagementTable.tsx`
  - `src/features/admin/BatchImportModal.tsx`, `src/features/admin/AuditLogViewer.tsx`
  - `scripts/purge-expired-docs.ts`
- **Dependencies:** Milestone 5.
- **Technical Tasks:**
  1. Implement `VerificationQueueTable`: lists pending alumni verifications (`PENDING_ALUMNI_VERIFICATION`), generates transient 15-minute pre-signed URLs for synthetic ID scans, and calls `approve_alumni_verification` / `reject_alumni_verification` requiring mandatory `AAL2` admin MFA.
     - *Governance Clarification:* Note clearly in the UI that approving an Alumni ID card verifies identity and affiliation for account activation; it does not constitute registrar-verified proof of degree completion.
     - Approval operation updates `public.users` to `account_status = 'ACTIVE'`, activates account, and records an immutable log in `administrative_audit_logs`.
  2. Implement `ConsolidatedOpportunityModeration`: full admin review table with search, history, and status filtering.
  3. Implement `UserManagementTable`: suspends/reactivates accounts, calling `admin_suspend_account` which invalidates GoTrue refresh sessions (`signOut('all')`) and sets `is_active = FALSE`.
  4. Implement `AuditLogViewer`: inspects immutable `administrative_audit_logs`.
  5. Implement `BatchImportModal` connected to `/functions/v1/completion-import`:
     - Parses uploaded registrar graduation CSV.
     - Executes dry-run validation against `completion_staged_records`.
     - Validates that degree programmes match `INSTITUTIONALLY_VERIFIED` configurations (pauses rows with `PROVISIONAL` programmes).
     - Allows administrator to commit valid batches, transitioning eligible students to Alumni role and creating verified `completion_records`.
  6. Implement operator script `scripts/purge-expired-docs.ts`: queries synthetic documents older than 90 days, deletes object bytes via `supabase.storage.from('verification-documents').remove()`, clears database metadata paths, and records audit logs.
- **Acceptance Criteria:**
  - All administrative mutations fail with `401 Unauthorized` if caller does not possess `AAL2` MFA.
  - Normal Alumni accounts remain `PENDING_ALUMNI_VERIFICATION` until an AAL2 admin executes `approve_alumni_verification`.
  - Graduation import pauses and flags rows belonging to `PROVISIONAL` academic programmes.
  - Suspended accounts immediately lose data access across all API endpoints via kernel RLS (`is_caller_active()`), and refresh sessions are revoked.
  - Storage API retention script successfully deletes object bytes from the bucket and logs audit outcomes.
- **Manual Testing Procedure:**
  1. Upload demo completion CSV with 1 row in `BBA_FINTECH` (`PROVISIONAL`): verify dry-run flags row with warning *"Programme configuration is PROVISIONAL; manual authorization required"*.
  2. Suspend a test student account: verify student's active queries in another browser immediately return empty arrays or 403 Forbidden.
  3. Execute `npx tsx scripts/purge-expired-docs.ts`: verify expired objects are deleted from Storage bucket and audit log records entry.
- **Estimated Relative Complexity:** **High**

---

### Milestone 7 — In-App Notifications
- **Objective:** Implement the real-time in-app notification center drawer, unread counter badges, optimistic read toggles, and event triggers written synchronously inside business transactions with zero hosted email worker dependency. (Event feeds remain outside the MVP).
- **Files/Modules Expected to be Created:**
  - `src/contexts/NotificationContext.tsx`, `src/hooks/useNotifications.ts`
  - `src/features/notifications/NotificationCenterDrawer.tsx`, `src/features/notifications/NotificationItem.tsx`
- **Dependencies:** Milestone 6.
- **Technical Tasks:**
  1. Implement `NotificationContext` fetching user alerts from `public.notifications` and subscribing to Postgres Changes via Supabase Realtime.
  2. Implement fallback polling interval (every 60 seconds) ensuring alerts update even if WebSocket connection drops.
  3. Implement top-navbar notification bell icon with dynamic unread counter badge.
  4. Implement slide-out `NotificationCenterDrawer` rendering notifications grouped by type (Mentorship, Application, Referral, Moderation).
  5. Implement optimistic "Mark as Read" and "Mark All as Read" mutations updating `is_read = TRUE`.
  6. Bind notification generation directly into database business transaction triggers:
     - Mentorship request submitted $ightarrow$ notifies mentor.
     - Session booked $ightarrow$ notifies student and mentor with calendar time.
     - Opportunity status decided $ightarrow$ notifies creator.
     - Application status updated $ightarrow$ notifies applicant.
  7. Confirm external email dispatch remains disabled on hosted instance.
- **Acceptance Criteria:**
  - Performing a business action (e.g., booking a session) immediately inserts a corresponding notification into `public.notifications`.
  - Notification bell badge reflects exact unread count in real-time or upon fallback poll.
  - Clicking a notification navigates directly to the relevant action URL (e.g., `/sessions`).
- **Manual Testing Procedure:**
  1. In Browser Tab 1 (Mentor), open Notification Center.
  2. In Browser Tab 2 (Student), book an approved session with Mentor.
  3. Verify Tab 1 bell counter increments immediately without manual page refresh.
- **Estimated Relative Complexity:** **Low**

---

### Milestone 8 — Deployment, Hardening & Final Evaluation Demonstration
- **Objective:** Deploy static compiled SPA to Cloudflare Pages Free, verify Cloudflare Pages security headers and CSP, configure Supabase Free cloud project with public signup disabled, bootstrap hosted synthetic personas via operator script, execute hosted smoke testing, verify responsive styling, and run the complete evaluator walkthrough script at $0/month.
- **Files/Modules Expected to be Created:**
  - `docs/demonstration-runbook.md`, `.env.example`
  - `public/_headers` (compiled to `dist/_headers`)
  - `scripts/provision-hosted-personas.ts`
- **Dependencies:** Milestone 7.
- **Technical Tasks:**
  1. Deploy static build (`npm run build` output `dist/`) to Cloudflare Pages Free using direct upload (`wrangler pages deploy dist`) or a personal user-owned repository; collaborator's remote `origin` remains untouched.
  2. Configure environment variables in Cloudflare Pages: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
  3. Link local Supabase CLI to hosted Supabase Free cloud project (`supabase link --project-ref`).
  4. Deploy all 11 database migrations and seed reference cohorts to the cloud database.
  5. Set `auth.enable_signup = false` in hosted Supabase project settings.
  6. Run operator script `npx tsx scripts/provision-hosted-personas.ts` with `email_confirm: true` to bootstrap synthetic demo personas on the cloud project.
  7. Run `npx tsx scripts/seed-dependent-data.ts --remote` to seed dependent opportunities and availabilities.
  8. Run `npx tsx scripts/bootstrap-admin-mfa.ts` to pre-enroll the synthetic Admin account's TOTP factor into the operator's authenticator app.
  9. Execute **Combined Hosted Smoke Test**:
     - Verify database is awake and cold-start banner functions if paused.
     - Verify public signup is blocked via direct API call (`POST /auth/v1/signup` returns HTTP 403).
     - Verify trusted operator `supabase.auth.admin.createUser` can still provision synthetic demo accounts.
     - Verify role assignment and email confirmation triggers run correctly.
     - Verify the hosted hook configuration does not block trusted provisioning.
     - Verify RLS policies block unauthorized data access.
     - Verify Storage bucket policies enforce 2 MB resume cap and PDF MIME type.
     - Verify HTTP response headers via `curl -I https://jklu-connect.pages.dev` to confirm CSP, X-Frame-Options, and nosniff headers are active.
  10. Document and verify Supabase CLI remote backup command:
      ```bash
      supabase db dump --remote -f ./backups/jklu_connect_schema.sql
      supabase db dump --remote --data-only --use-copy -f ./backups/jklu_connect_data.sql
      supabase db dump --remote --role-only -f ./backups/jklu_connect_roles.sql
      ```
  11. Conduct responsive cross-browser testing (Desktop 1920x1080, Laptop 1366x768, Tablet 768x1024, Mobile 375x667).
- **Acceptance Criteria:**
  - Hosted application loads under HTTPS at `*.pages.dev` with zero console errors.
  - Public signup is rejected at the server level with HTTP 403 while trusted provisioning succeeds.
  - Deployed HTTP response headers include valid `Content-Security-Policy`, `X-Frame-Options: DENY`, and `X-Content-Type-Options: nosniff`.
  - Complete viva evaluation script executes end-to-end in $<15$ minutes using demo personas.
  - Functional requirements operate at **$0.00/month recurring cost**.
- **Manual Testing Procedure:**
  1. Test signup rejection: `curl -X POST https://<project-ref>.supabase.co/auth/v1/signup -d '{"email":"test@jklu.edu.in"}'` -> verify HTTP 403.
  2. Inspect HTTP headers: `curl -I https://jklu-connect.pages.dev` -> verify CSP and security headers.
  3. Execute complete walkthrough runbook from unauthenticated landing page through Student, Alumni, and Admin journeys.
  4. Trigger network disconnect: verify UI displays offline indicator.
  5. Verify backup dump executes locally without errors.
- **Estimated Relative Complexity:** **Medium**

---

## 9. Dependencies Between Milestones

```mermaid
graph TD
    M0["Milestone 0: Project Foundation (Node 24 Maintenance LTS, tsx, Tailwind v3, _headers)"] --> M1["Milestone 1: Supabase Foundation & Schema (Migrations, Provisioning Scripts, Storage Limits)"]
    M1 --> M2["Milestone 2: Authentication & Profiles (GoTrue, Demo Personas, SDK deleteFactor, Roster Trigger)"]
    M2 --> M3["Milestone 3: Networking & Social Boundaries (Directory, Connections, Blocks)"]
    M3 --> M4["Milestone 4: Mentorship Engine (Exact 15-min Post-Buffer, Row Locks, Reviews)"]
    M4 --> M5["Milestone 5: Careers & Referrals (Minimal Moderation, Bucket Limits, Permanent Lock)"]
    M5 --> M6["Milestone 6: Consolidated Admin Dashboard (Vetting, Suspension, Storage Retention Script)"]
    M6 --> M7["Milestone 7: In-App Notifications (Transactional Alerts, Fallback Polling)"]
    M7 --> M8["Milestone 8: Deployment & Evaluation Demonstration (Cloudflare Pages, Hosted Smoke Test)"]
```

---

## 10. Testing Strategy

The platform employs a multi-layered testing strategy tailored for an academic demonstration prototype operating on a zero-cost infrastructure:

```
+--------------------------------------------------------------------------------+
| LAYER               | TOOLING / FRAMEWORK     | TARGET & VERIFICATION OBJECTIVE|
+--------------------------------------------------------------------------------+
| Auth Hook Signature | Deno Test / curl        | Standard Webhooks Base64 secret|
| Verification        |                         | (valid, invalid, missing, stale|
+--------------------------------------------------------------------------------+
| Database Kernel RLS | pgTAP & Supabase CLI    | 34 base tables, 1 view, 3      |
| & Constraints       |                         | buckets, exact 15-min gap test |
+--------------------------------------------------------------------------------+
| Helper Function     | PostgREST API / curl    | Verify app_internal helpers    |
| Access Security     |                         | return 404 to clients          |
+--------------------------------------------------------------------------------+
| Storage Bucket      | Supabase Storage API    | Verify oversized & disallowed  |
| Enforcements        |                         | MIME uploads return HTTP 400   |
+--------------------------------------------------------------------------------+
| Storage Retention   | npx tsx Script Test     | Verify purge-expired-docs.ts   |
| Object Deletion     |                         | deletes object bytes via API   |
+--------------------------------------------------------------------------------+
| Unit & Component    | Vitest + Testing Library| Form validations, Zod schemas, |
|                     |                         | role guards, state transitions |
+--------------------------------------------------------------------------------+
| Integration Flows   | Vitest + Local Supabase | End-to-end booking RPCs,       |
|                     | Container               | referral locks, batch commits  |
+--------------------------------------------------------------------------------+
| Email Simulation    | Mailpit (Port 54324)    | Local verification of email    |
|                     |                         | confirmation & roster trigger  |
+--------------------------------------------------------------------------------+
| Security Headers    | curl -I / WebPageTest   | Verify Cloudflare _headers CSP |
| Verification        |                         | and frame options deployed     |
+--------------------------------------------------------------------------------+
| Hosted Cloud Smoke  | Manual Demonstration    | Combined test: signup 403,     |
| Verification        | Runbook                 | trusted provisioning, CDN      |
+--------------------------------------------------------------------------------+
```

### Detailed Security & Lifecycle Acceptance Tests
1. **Direct RPC Access Rejection:** Attempt direct call `POST /rest/v1/rpc/process_user_email_confirmation` as `anon` and `authenticated` user $ightarrow$ returns HTTP 404 (schema not exposed).
2. **Forged Activation Attempt:** Authenticated User A attempts SQL or RPC update to set `account_status = 'ACTIVE'` on User B $ightarrow$ rejected by `trg_guard_user_columns` and RLS.
3. **Forged Roster Claim Attempt:** Authenticated User A submits email confirmation for User B's enrolment email $ightarrow$ rejected because `app_internal.process_user_email_confirmation` derives email from the authenticated user's own `auth.users` row.
4. **Alumni Activation Boundary:** Normal Alumni confirms email $ightarrow$ status becomes `PENDING_ALUMNI_VERIFICATION` (not `ACTIVE`). Alumni remains blocked from posting jobs. AAL2 Admin executes `approve_alumni_verification` $ightarrow$ status becomes `ACTIVE` and audit record is logged.
5. **Lifecycle Idempotency:** Execute confirmation trigger twice for an unmatched student $ightarrow$ verify exactly one `PENDING_STUDENT_ROSTER_VERIFICATION` lifecycle event exists in `lifecycle_transition_events`.
6. **Standard Webhooks Tamper Test:** Mutate one byte in request raw body while retaining valid signature $ightarrow$ returns HTTP 401 Unauthorized.

---

## 11. Security Acceptance Criteria & Architecture Correction Gates

Before each corresponding milestone is signed off, the following 12 Phase 2 architecture correction gates must be empirically validated:

1. **Standard Webhooks Auth Hook Verification:** The HTTP Edge Function hook strictly validates Standard Webhooks headers (`webhook-id`, `webhook-timestamp`, `webhook-signature`) against raw request text using extracted Base64 secret. Valid signed `@jklu.edu.in` payloads return HTTP 200 `{}`; invalid signatures, missing headers, or timestamps older than 5 minutes return HTTP 401; non-JKLU domains return HTTP 400.
2. **Mentorship Request API Alignment:** Mentorship request submissions strictly validate `student_id`, `mentor_id`, `topic`, `goals`, `proposed_duration_weeks` against the database schema.
3. **Exact 15-Minute Mentor Buffer:** Session booking enforces 45-minute duration and exact 15-minute post-session buffer via `tstzrange(start, end + interval '15 minutes', '[)') WITH &&`. Sessions separated by $\ge 15$ minutes are accepted; sessions separated by $<15$ minutes throw SQL error `23P01` regardless of insertion order.
4. **Student Session Non-Overlap:** Simultaneous bookings by the same student across different mentors are rejected by `ex_no_overlapping_student_sessions` on `scheduled_slot WITH &&`.
5. **Helper Function Schema Isolation & Permissions:** `is_admin(UUID)`, `is_unblocked_with(UUID, UUID)`, and `process_user_email_confirmation(UUID)` reside in `app_internal`. Direct PostgREST RPC requests return HTTP 404. Authenticated RLS queries invoke them without permission errors.
6. **SECURITY DEFINER Search Paths:** All database procedures explicitly set `SET search_path = ''` to prevent search-path hijacking attacks.
7. **Authorized Opportunity Resubmission:** Changing opportunity status is revoked from direct `PATCH /opportunities`; status transitions occur exclusively via `moderate_opportunity` and `resubmit_opportunity`.
8. **Pre-Provisioned Demo Personas & Coherent Seeding:** Application tables are seeded in coherent order: `seed.sql` reference data $ightarrow$ `provision-local-personas.ts` Auth users (`email_confirm: true`, valid UUIDv4) $ightarrow$ trigger account base creation $ightarrow$ `seed-dependent-data.ts`. Privileged keys remain outside Git.
9. **Local Mailpit & In-App Alerts:** Real email flows are tested locally via Mailpit; hosted evaluation operates with external email dispatch disabled, public signup blocked (HTTP 403), and hosted email worker deferred.
10. **Explicit Feedback Opt-In:** Reviews require affirmative opt-in (`is_public = TRUE`) before being displayed publicly.
11. **Truthful Mentor Review Averages:** Unreviewed mentors display "New Mentor — No Reviews Yet" rather than a fabricated default rating of 5.0.
12. **Administrator TOTP Enrollment & AAL2:** Superadmin accounts enforce TOTP enrollment; all administrative functions check `auth.jwt() ->> 'aal' = 'aal2'`. MFA recovery is executed strictly via the official Admin SDK `supabase.auth.admin.mfa.deleteFactor`.

---

## 12. Free-Tier Operational Limitations & Engineering Safeguards

| Free Tier Resource | Platform Allocation | Estimated Prototype Peak | Engineering Safeguard & Graceful Degradation |
| :--- | :--- | :--- | :--- |
| **Database Allowance** | 500 MB Allowance | **~75–95 MB Total** (~40–60 MB system + ~35 MB user data) | Normalized schema, short integer identifiers, and indexed foreign keys keep utilization $<19\%$ of quota. |
| **Physical Project Disk** | 2 GB Physical Disk | ~100 MB Total | Read-only protection engages at **95% of 2 GB (~1.9 GB)**. Synthetic test data is capped; file attachments are stored in object storage. |
| **Object Storage** | 1 GB Total Storage | **~800 MB Peak** | Avatars capped at 500 KB, resumes capped at 2 MB, and synthetic ID scans purged via Storage API removal script (`scripts/purge-expired-docs.ts`). |
| **Network Egress** | 5 GB Cached + 5 GB Uncached / Mo | ~1.65 GB / Month | React SPA hosted on Cloudflare Pages (unlimited bandwidth); Data API queries select projected columns only. |
| **Serverless Edge Calls**| 500,000 Invocations / Mo | ~18,500 / Month | Deno workers execute within **150s wall-clock, 2s CPU, and 256 MB RAM** limits. |
| **Auth Email Sender** | 2 Emails / Hour (Team Members Only)| 0 / Hour on Hosted | External email dispatch is disabled on hosted project; public signup is disabled; evaluation relies on pre-seeded personas. |
| **Project Activity** | Pauses after 7 days dormancy | Dormant between demos | React UI features cold-start connection health check with instructional wakeup banner. |

---

## 13. Deployment Plan

### 13.1 Hosting & Infrastructure Architecture
- **Frontend SPA:** Deployed to **Cloudflare Pages Free Tier**. Compiled via `npm run build` (`dist/` directory) and deployed via Cloudflare Pages Direct Upload CLI (`wrangler pages deploy dist`) or a personal user-owned GitHub repository. The collaborator's remote repository (`origin`) remains untouched.
- **Security Headers Deliverable:** Cloudflare Pages reads `public/_headers` (copied to `dist/_headers`) to emit strict security headers:
  ```
  /*
    X-Frame-Options: DENY
    X-Content-Type-Options: nosniff
    Referrer-Policy: strict-origin-when-cross-origin
    Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()
    Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https://*.supabase.co; connect-src 'self' https://*.supabase.co wss://*.supabase.co; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';
  ```
- **Backend Services:** Hosted on a single **Supabase Free Cloud Project**. Provides PostgreSQL 15+, Supabase Auth, Supabase Storage, and Supabase Edge Functions.

### 13.2 Environment Variable Matrix

| Variable Name | Environment | Description | Example / Allowed Value |
| :--- | :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Cloudflare Pages & Local `.env` | Hosted Supabase project API URL | `https://xyzprojectref.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Cloudflare Pages & Local `.env` | Public client anon key (safe for browser exposure) | `eyJhbGciOi...` |
| `VITE_APP_ENV` | Cloudflare Pages & Local `.env` | Application runtime environment | `production` / `development` |
| `SUPABASE_SERVICE_ROLE_KEY` | Operator workstation script secret | Privileged server-side key (NEVER in frontend/Git) | Stored in local uncommitted `.env.local` |
| `AUTH_HOOK_SECRET` | Supabase Edge Functions Secret | Standard Webhooks base64 secret (`v1,whsec_...`) | Configured via `supabase secrets set` |

---

## 14. Academic Demonstration Walkthrough Runbook

This scripted runbook enables evaluators to inspect every functional module in under 15 minutes using pre-provisioned demo personas:

```
[Phase A: Portal Overview & Public Directory]
  1. Open hosted URL (e.g., https://jklu-connect.pages.dev) -> Verify responsive branding, preloader, and Three.js 3D globe.
  2. Verify HTTP response headers: inspect DevTools Network tab -> assert CSP and X-Frame-Options: DENY.
  3. Verify public registration is blocked: attempt sign up -> verify HTTP 403 error.
  4. Navigate to Directory -> Filter by Domain: "Database & Systems" -> Verify active alumni mentors display.
  5. Verify academic demonstration disclaimer and synthetic specimen policy in page footer.

[Phase B: Student Mentorship Journey]
  6. Navigate to Login -> Select synthetic persona: "Student (student.demo@jklu.edu.in)" -> Authenticate via signInWithPassword.
  7. Browse to Mentor "Aarav Mehta" (Software Engineer).
  8. Submit Mentorship Request: Focus = "Database Internals & Index Optimization".
  9. Log out (signOut) -> Log in as distinct persona: "Alumni (alumni.demo@jklu.edu.in)".
 10. Open Requests -> Click "Accept Request".
 11. Log out -> Log in as "Student" -> Open Sessions -> Select approved slot -> Click "Confirm 45-min Booking".
 12. Attempt concurrent conflicting booking within 14 minutes in another tab -> Verify engine throws 409 Buffer Conflict alert.

[Phase C: Careers, Direct Application & Referral Request]
 13. While logged in as Student, navigate to Careers -> View Job: "Frontend Engineer @ FinTech Studio".
 14. Workflow 1 (Direct Application): Click "Apply Directly" -> Upload synthetic 2 MB PDF resume -> Submit. Verify record in job_applications.
 15. Workflow 2 (Referral Request): On the same listing, click "Request Referral" -> Enter referral statement of purpose -> Submit.
 16. Log out -> Log in as "Alumni (Referrer)".
 17. Review referral request -> Click "Mark as Hired" (Simulated Demonstration Outcome: clearly flagged as synthetic evaluation data).
 18. Log out -> Log in as "Student" -> Attempt second referral request for the same opportunity -> Verify permanent referral lock message.

[Phase D: Administrator Governance & Verification]
 19. Navigate to Login -> Enter Admin credentials ("admin.demo@jklu.edu.in").
 20. System prompts for TOTP -> Enter 6-digit code from authenticator app -> Session elevated to AAL2.
 21. Open Verification Queue -> Inspect pending synthetic Alumni Student ID scan using 15-minute secure preview link.
     (Note: ID card verification approves institutional affiliation for account activation; it is distinct from degree conferral records).
 22. Approve Alumni -> Verify account transitions to ACTIVE and audit record is logged.
 23. Open Audit Log -> Verify all administrative actions are immutably logged with timestamps and actor IDs.
```

---

## 15. Technical Risks and Mitigation Matrix

| # | Technical Risk Description | Severity | Likelihood | Architectural Mitigation Strategy |
| :-: | :--- | :-: | :-: | :--- |
| **1** | **Hosted Project Dormancy Pause** | Medium | High | Supabase Free projects pause after 7 days of inactivity. *Mitigation:* Automated client preflight check displays clear wakeup banner; Lead Architect unpauses project via dashboard 10 minutes before evaluation. |
| **2** | **Free Email Sender Restrictions** | High | High | Default mailer sends only to team members at 2 emails/hr. *Mitigation:* Public signup is disabled on hosted deployment; all evaluation workflows use pre-seeded personas and in-app alerts; local Docker uses Mailpit. |
| **3** | **Concurrent Booking Race Conditions** | High | Low | Multiple bookings submitted simultaneously for slots or active count limits. *Mitigation:* Handled natively by PostgreSQL GiST exclusion constraints (`btree_gist`) with one-sided 15-minute buffer and row-level locks (`SELECT FOR UPDATE`) inside `book_mentorship_session`. |
| **4** | **Free Storage Bucket Exhaustion** | Medium | Low | Large file uploads exhausting the 1 GB storage quota. *Mitigation:* Bucket-level constraints enforce 2 MB resume cap, 500 KB avatar cap, and 5 MB document cap. Synthetic sample ID scans are purged via Storage API removal script (`scripts/purge-expired-docs.ts`). |
| **5** | **XSS Token Exfiltration Threat** | High | Low | Malicious script stealing short-lived access JWT from browser storage. *(Note: RLS does not mitigate exfiltration of a valid token).* *Mitigation:* Strict CSP headers (`script-src 'self'`), React contextual auto-escaping, short 60-minute JWT expiry, and immediate session revocation (`signOut('all')`) with `is_caller_active()` RLS denial upon account suspension. |
| **6** | **Collaborator Remote Repository Safety** | Critical | Low | Accidental push altering collaborator's upstream Git repository. *Mitigation:* Automated push commands strictly prohibited; remotes locked; local directory operates as isolated development workspace. |
| **7** | **University Brand & Emblem Permissions** | Medium | Low | Use of university crest without explicit formal license. *Mitigation:* Default rendering uses neutral institutional placeholder component (`<PlaceholderLogo />`); project explicitly classified as an independent academic prototype. |

---

## 16. Definition of Done (DoD) per Milestone

To ensure rigorous quality control and strict scope discipline, a milestone is deemed **Done** only when all conditions below are verified:

- [ ] **Milestone 0 (Foundation):** Clean Vite build (`npm run build` succeeds) on Node.js 24 Maintenance LTS (`v24.22.2`, React `18.3.1`, Tailwind `3.4.14`), `public/_headers` deployed, neutral `<PlaceholderLogo />` rendered by default, `<JkluPreloader />` renders, git remote verified untouched.
- [ ] **Milestone 1 (Supabase Schema):** All 11 migrations execute cleanly via `supabase db reset`, exactly 34 base tables, 1 view, and 3 storage buckets created, helper functions isolated in `app_internal` with RLS permissions granted, `app_internal.process_user_email_confirmation` protected from direct RPC calls, exact 15-minute post-buffer exclusion constraint verified, Storage bucket file-size and MIME restrictions active, synthetic reference personas created via `npx tsx scripts/provision-local-personas.ts` followed by `npx tsx scripts/seed-dependent-data.ts`.
- [ ] **Milestone 2 (Authentication):** Pre-provisioned demo personas authenticate via distinct sessions with pre-confirmed email status, Admin requires TOTP MFA (AAL2), factor recovery verified via SDK `supabase.auth.admin.mfa.deleteFactor`, student email confirmation trigger activates accounts upon Mailpit verification, non-consenting profiles hidden (`directory_visibility_consent = FALSE`), inactive accounts blocked from business routes.
- [ ] **Milestone 3 (Networking):** Directory filters accurately, blocked users hidden bidirectionally via `app_internal.is_unblocked_with`, private contact details hidden until mutual consent is granted.
- [ ] **Milestone 4 (Mentorship):** 45-minute booking with exact 15-minute post-session buffer enforced by GiST constraints, boundary tests pass (15-min gap accepted, 14-min gap rejected regardless of insertion order), transaction row locks enforce 2 active bookings limit, unreviewed mentors display "New Mentor — No Reviews Yet".
- [ ] **Milestone 5 (Careers):** Minimal opportunity review interface approves postings, direct job application and referral request operate as distinct workflows, resume upload capped at 2 MB at bucket level, hired candidates permanently locked from re-referrals.
- [ ] **Milestone 6 (Admin):** Consolidated admin console operational, normal Alumni accounts remain `PENDING_ALUMNI_VERIFICATION` until approved by AAL2 admin via `approve_alumni_verification`, account suspension immediately revokes data access via RLS and invalidates refresh tokens, graduation CSV dry-run pauses `PROVISIONAL` programmes, expired documents purged via Storage API script `scripts/purge-expired-docs.ts`.
- [ ] **Milestone 7 (Notifications):** In-app notification center renders real-time alerts, unread counter badges update dynamically with polling fallback, zero hosted email worker dependency.
- [ ] **Milestone 8 (Deployment):** Hosted SPA live on Cloudflare Pages via direct upload or personal repo, deployed response headers verified via `curl -I` (CSP, X-Frame-Options, nosniff), public signup verified blocked (HTTP 403) while trusted operator provisioning succeeds, hosted smoke test passes, complete 15-minute evaluation runbook executes smoothly at **$0.00/month**.

---

## 17. Operational Alignment & Implementation Readiness

All architectural requirements and security gates have been resolved with concrete implementation specifications:
1. **Default Branding:** Neutral placeholder branding ([`PlaceholderLogo.tsx`](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/src/components/ui/PlaceholderLogo.tsx)) is the hard default across all views.
2. **Deterministic Script Runner:** Pinned to `tsx@4.19.2`, integrated into `package.json` devDependencies for zero-config TypeScript script execution on Node.js 24 Maintenance LTS (`v24.22.2`).
3. **Provisioning Ownership:** Reference data in `seed.sql`; Auth personas created via `scripts/provision-local-personas.ts` with `email_confirm: true`; dependent application records created via `scripts/seed-dependent-data.ts`.
4. **Lifecycle Protection:** `app_internal.process_user_email_confirmation` is private to `app_internal`, derives parameters from internal database records, prevents unauthorized privilege escalation, keeps Alumni pending review, and enforces event deduplication.
5. **Storage Retention:** Object byte deletion enforced via Storage API script `scripts/purge-expired-docs.ts`.
6. **Auth Hook Security:** Standard Webhooks verified via `standardwebhooks` library using Base64 secret extraction (`.replace(/^v1,whsec_/, '')`) and raw request body parsing, configured locally with `host.docker.internal:54321`.

There are no remaining architectural blockers. Implementation of Milestone 0 may commence immediately upon explicit stakeholder approval.
