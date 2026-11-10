# JKLU CONNECT — Database & Relational Model Architecture
**Document Version:** 2.0.6  
**Status:** SUBMITTED FOR STAKEHOLDER APPROVAL  
**Product Baseline:** PRD Version 1.2.1 (`docs/phase-1-product-requirements.md`)  
**Project Classification:** Academic College Demonstration Prototype  
**Budget Constraint:** **Mandatory $0/Month Absolute Zero-Cost Architecture**  
**Target Engine:** PostgreSQL 15+ (Supabase Free Plan — 500 MB Database Allowance / 2 GB Physical Disk, 95% Read-Only Safeguard)  
**Author:** Principal Database Architect & Senior Software Engineer  
**Date:** November 2026  

---

## 1. Database Architecture & Relational Invariants

The JKLU CONNECT relational database is designed as the single authoritative source of truth for all business entities, transactional rules, data privacy boundaries, and lifecycle events for the college demonstration prototype.

### Core Relational Invariants
1. **Surrogate UUID Primary Keys:** All primary keys utilize RFC 4122 compliant UUIDv4 (`gen_random_uuid()`) to eliminate predictable sequence enumeration attacks and support distributed data ingestion.
2. **Strict Non-Destructive Referential Integrity:** Account deletion or withdrawal does not cascade-delete operational history. Foreign keys on historical ledgers (`mentorship_sessions`, `job_applications`, `referral_requests`, `session_feedback`, `lifecycle_transition_events`, `administrative_audit_logs`) enforce `ON DELETE RESTRICT` or `ON DELETE SET NULL`, preserving academic and audit records permanently.
3. **Temporal Range Types (`tstzrange`) & Bidirectional Exclusion Invariant:** Mentorship scheduling enforces the mandatory 45-minute session duration, the 15-minute inter-session mentor buffer, and student non-overlap natively using PostgreSQL time-zone-aware range types (`tstzrange`), GiST indexing (`btree_gist`), and two distinct exclusion constraints:
   - Mentor constraint: `(mentor_id WITH =, buffered_slot WITH &&)`
   - Student constraint: `(student_id WITH =, scheduled_slot WITH &&)`
4. **Decoupled Identity & Multi-Email Architecture:** User identity (`users.id`) is decoupled from email credentials (`user_emails`) and academic enrolments (`student_enrolments`). Converted alumni retain their immutable user ID and historical `@jklu.edu.in` address while migrating their primary login to a verified personal email without duplicate accounts.
   - *Prototype Demonstration Constraint:* In this college demonstration prototype, student accounts are pre-seeded with already linked synthetic enrolments in `student_enrolments`. The current schema requires a non-null `user_id` and does not support unlinked roster pre-matching by email prior to user creation; automated unlinked roster matching is deferred to post-MVP production.
5. **Column-Level Privacy Projections & Explicit Directory Consent:** The complete `users` table is never exposed directly to public directory queries. `users.directory_visibility_consent` defaults strictly to `FALSE` (explicit consent required before publication). A secure database projection view (`profile_directory_view`) exposes only consented, non-sensitive profile attributes with `security_invoker = true`. Private contact fields (`email`, `phone_number`) are accessible exclusively via explicit mutual connection consent or audited administrative inspection.
6. **Programme Configuration Safety & Composite Integrity:** Only programmes marked `INSTITUTIONALLY_VERIFIED` can trigger automatic student-to-alumni conversions. Consistency between `student_enrolments.programme_id` and the programme associated with `cohort_id` is enforced by a composite foreign key referencing `academic_cohorts(id, programme_id)`.
7. **Two-Stage Ingestion Staging:** Academic completion rosters are ingested through an isolated staging table (`completion_staged_records`) with raw row payloads (`raw_row_data JSONB`), allowing malformed row capture, row-level dry-run validation, and idempotent atomic batch execution.
8. **Zero-Cost Storage Footprint Optimization:** The normalized 34-table schema is engineered to operate comfortably within Supabase's **500 MB database allowance** and **2 GB physical disk threshold** (read-only protection at 95% disk usage $\approx$ 1.9 GB). Initial platform footprint (~40–60 MB) + synthetic demo dataset (~35 MB) totals **~75–95 MB estimated**.

---

## 2. Complete Entity-Relationship Diagram (ERD — 34 Entities)

```mermaid
erDiagram
    %% Identity & Authentication (4)
    users ||--o{ user_emails : "maintains"
    users ||--o{ student_enrolments : "enrolled in"
    users ||--o| alumni_verifications : "vetted via"
    users ||--o| mentor_profiles : "mentors as"

    %% Academic Hierarchy (4)
    academic_institutes ||--o{ academic_programmes : "offers"
    academic_programmes ||--o{ programme_versions : "versions"
    programme_versions ||--o{ academic_cohorts : "cohorts"
    academic_cohorts ||--o{ student_enrolments : "enrols"

    %% Completion Staging & Audit (4)
    completion_import_batches ||--o{ completion_staged_records : "stages"
    completion_import_batches ||--o{ completion_records : "commits"
    student_enrolments ||--o| completion_records : "completes"
    users ||--o{ lifecycle_transition_events : "transitions"

    %% Directory & Networking (7)
    domains ||--o{ skills : "categorizes"
    skills ||--o{ profile_skills : "tagged in"
    users ||--o{ profile_skills : "possesses"
    users ||--o{ connection_requests : "initiates"
    users ||--o{ connections : "connects"
    users ||--o{ user_blocks : "blocks"
    users ||--o{ contact_sharing_consents : "consents"

    %% Mentorship (6)
    mentor_profiles ||--o{ mentor_availabilities : "defines"
    users ||--o{ mentorship_requests : "initiates"
    mentor_profiles ||--o{ mentorship_requests : "receives"
    mentorship_requests ||--o| mentorship_sessions : "results in"
    mentorship_sessions ||--o{ session_status_history : "tracks"
    mentorship_sessions ||--o| session_feedback : "evaluated by"

    %% Careers & Referrals (4)
    users ||--o{ opportunities : "posts"
    opportunities ||--o{ job_applications : "receives"
    users ||--o{ job_applications : "submits"
    opportunities ||--o{ referral_requests : "refers"
    users ||--o{ referral_requests : "requests"
    referral_requests ||--o{ referral_status_history : "tracks"

    %% Governance, Audit & Outbox (5)
    users ||--o{ notifications : "receives"
    notifications ||--o| notification_outbox : "queues to"
    users ||--o{ administrative_audit_logs : "audited in"
    users ||--o{ reports : "submits"
    reports ||--o| moderation_actions : "resolved by"
```

---

## 3. Relational Table Catalogue (Exactly 34 Authoritative Tables)

The 34 tables are organized in strict dependency order: parent entities are defined before dependent child tables. The projection view `profile_directory_view` is documented separately in Section 4.

### 3.1 Academic Hierarchy Cluster (Tables 1–4)

#### 1. `academic_institutes`
**Purpose:** Top-level academic institutes at JKLU (IET, IOD, IM).
```sql
CREATE TABLE public.academic_institutes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(10) NOT NULL UNIQUE, -- 'IET', 'IOD', 'IM'
    name VARCHAR(150) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### 2. `academic_programmes`
**Purpose:** Academic degree programmes with explicit institutional verification status.
```sql
CREATE TYPE programme_verification_status AS ENUM ('INSTITUTIONALLY_VERIFIED', 'PROVISIONAL');

CREATE TABLE public.academic_programmes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institute_id UUID NOT NULL REFERENCES public.academic_institutes(id) ON DELETE RESTRICT,
    code VARCHAR(30) NOT NULL UNIQUE, -- 'BTECH_CSE', 'BDES_PD', 'BBA_GEN'
    name VARCHAR(150) NOT NULL,
    degree_level VARCHAR(20) NOT NULL CHECK (degree_level IN ('UNDERGRADUATE', 'POSTGRADUATE', 'DOCTORAL')),
    duration_semesters INT NOT NULL CHECK (duration_semesters BETWEEN 2 AND 12),
    verification_status programme_verification_status NOT NULL DEFAULT 'PROVISIONAL',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### 3. `programme_versions`
**Purpose:** Curriculum versions governing specific cohorts.
```sql
CREATE TABLE public.programme_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    programme_id UUID NOT NULL REFERENCES public.academic_programmes(id) ON DELETE RESTRICT,
    version_label VARCHAR(30) NOT NULL, -- 'v2020', 'v2022', 'v2024'
    effective_start_year INT NOT NULL CHECK (effective_start_year >= 2010),
    effective_end_year INT,
    total_credits_required INT NOT NULL CHECK (total_credits_required > 0),
    is_current BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_programme_version UNIQUE (programme_id, version_label),
    CONSTRAINT uq_programme_version_prog UNIQUE (id, programme_id)
);
```

#### 4. `academic_cohorts`
**Purpose:** Graduating batches with composite programme reference guaranteeing relational integrity.
```sql
CREATE TABLE public.academic_cohorts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    programme_version_id UUID NOT NULL,
    programme_id UUID NOT NULL,
    admission_year INT NOT NULL CHECK (admission_year >= 2010),
    expected_graduation_year INT NOT NULL CHECK (expected_graduation_year >= admission_year),
    cohort_label VARCHAR(50) NOT NULL UNIQUE, -- 'BTech-CSE-2020-2024'
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_cohort_programme_version FOREIGN KEY (programme_version_id, programme_id) 
        REFERENCES public.programme_versions(id, programme_id) ON DELETE RESTRICT,
    CONSTRAINT uq_cohort_programme UNIQUE (id, programme_id)
);
```

---

### 3.2 User Identity & Enrolment Cluster (Tables 5–8)

#### 5. `users`
**Purpose:** Central user profile and role authorization ledger.
```sql
CREATE TYPE user_role AS ENUM ('STUDENT', 'ALUMNI', 'ADMIN');
CREATE TYPE account_status AS ENUM (
    'PENDING_EMAIL_VERIFICATION', 
    'PENDING_ENROLMENT_VERIFICATION', 
    'PENDING_ALUMNI_VERIFICATION', 
    'ACTIVE', 
    'SUSPENDED', 
    'DEACTIVATED'
);

CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT,
    role user_role NOT NULL,
    account_status account_status NOT NULL DEFAULT 'PENDING_EMAIL_VERIFICATION',
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone_number VARCHAR(20),
    avatar_storage_path VARCHAR(500),
    bio TEXT,
    headline VARCHAR(255),
    linkedin_url VARCHAR(255),
    github_url VARCHAR(255),
    portfolio_url VARCHAR(255),
    timezone VARCHAR(50) NOT NULL DEFAULT 'Asia/Kolkata',
    directory_visibility_consent BOOLEAN NOT NULL DEFAULT FALSE, -- Explicit consent required before directory publication!
    contact_sharing_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_role_status ON public.users(role, account_status);
CREATE INDEX idx_users_directory ON public.users(directory_visibility_consent, account_status);
```

#### 6. `user_emails`
**Purpose:** Multi-email credential registry supporting historical institutional and verified personal emails.
```sql
CREATE TABLE public.user_emails (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    email VARCHAR(255) NOT NULL UNIQUE,
    is_institutional BOOLEAN NOT NULL DEFAULT FALSE,
    is_primary_login BOOLEAN NOT NULL DEFAULT FALSE,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_one_primary_email_per_user ON public.user_emails(user_id) WHERE is_primary_login = TRUE;
CREATE INDEX idx_user_emails_user ON public.user_emails(user_id);
```

#### 7. `student_enrolments`
**Purpose:** Enrolment progression ledger with composite programme-cohort consistency check.
> [!NOTE]
> `student_enrolments` requires `user_id UUID NOT NULL REFERENCES public.users(id)`. Synthetic student demonstration personas are pre-seeded with already linked enrolments. Automated unlinked roster staging and matching is deferred to post-MVP production.
```sql
CREATE TYPE enrolment_status AS ENUM (
    'ENROLLED', 'ON_LEAVE', 'BACKLOG', 'TRANSFERRED', 'WITHDRAWN', 'COMPLETED'
);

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
    -- Composite foreign key mathematically enforces that programme_id matches the cohort's programme
    CONSTRAINT fk_enrolment_cohort_programme FOREIGN KEY (cohort_id, programme_id) 
        REFERENCES public.academic_cohorts(id, programme_id) ON DELETE RESTRICT
);

-- Partial unique index permits historical rows (TRANSFERRED, WITHDRAWN, COMPLETED) to share the same roll number
CREATE UNIQUE INDEX uq_active_student_enrolment ON public.student_enrolments(roll_number) 
    WHERE enrolment_status IN ('ENROLLED', 'BACKLOG', 'ON_LEAVE');

CREATE INDEX idx_enrolments_user ON public.student_enrolments(user_id);
CREATE INDEX idx_enrolments_cohort ON public.student_enrolments(cohort_id, enrolment_status);
```

#### 8. `alumni_verifications`
**Purpose:** Manages vetting of external alumni registering with personal emails, tracking Student ID scan verification and 90-day retention purging.
```sql
CREATE TYPE verification_status AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED');

CREATE TABLE public.alumni_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE RESTRICT,
    document_storage_path VARCHAR(500) NOT NULL,
    document_sha256 CHAR(64) NOT NULL,
    claimed_programme_id UUID NOT NULL REFERENCES public.academic_programmes(id) ON DELETE RESTRICT,
    claimed_graduation_year INT NOT NULL CHECK (claimed_graduation_year >= 2010),
    claimed_roll_number VARCHAR(50) NOT NULL,
    verification_status verification_status NOT NULL DEFAULT 'SUBMITTED',
    admin_reviewer_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    rejection_reason TEXT,
    reviewed_at TIMESTAMPTZ,
    document_purged_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alumni_verifications_status ON public.alumni_verifications(verification_status);
CREATE INDEX idx_alumni_verifications_hash ON public.alumni_verifications(document_sha256);
```

---

### 3.3 Completion Ingestion, Staging & Lifecycle Cluster (Tables 9–12)

#### 9. `completion_import_batches`
**Purpose:** Audit ledger of academic completion roster uploads, recording file checksums and dry-run metadata.
```sql
CREATE TABLE public.completion_import_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uploaded_by_admin_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    filename VARCHAR(255) NOT NULL,
    file_sha256 CHAR(64) NOT NULL,
    total_records INT NOT NULL CHECK (total_records >= 0),
    valid_records INT NOT NULL DEFAULT 0,
    error_records INT NOT NULL DEFAULT 0,
    dry_run_completed_at TIMESTAMPTZ,
    committed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### 10. `completion_staged_records`
**Purpose:** Isolated staging ledger holding raw and parsed completion rows for dry-run validation.
```sql
CREATE TYPE staging_row_status AS ENUM ('PENDING', 'VALID', 'INVALID', 'COMMITTED');

CREATE TABLE public.completion_staged_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID NOT NULL REFERENCES public.completion_import_batches(id) ON DELETE RESTRICT,
    row_number INT NOT NULL,
    roll_number VARCHAR(50),
    programme_code VARCHAR(30),
    graduation_year INT,
    raw_row_data JSONB NOT NULL,
    validation_status staging_row_status NOT NULL DEFAULT 'PENDING',
    validation_error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_staged_batch_status ON public.completion_staged_records(batch_id, validation_status);
```

#### 11. `completion_records`
**Purpose:** Authoritative completion records enabling automatic conversion exclusively for verified programmes.
```sql
CREATE TABLE public.completion_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID NOT NULL REFERENCES public.completion_import_batches(id) ON DELETE RESTRICT,
    enrolment_id UUID NOT NULL UNIQUE REFERENCES public.student_enrolments(id) ON DELETE RESTRICT,
    completion_date DATE NOT NULL,
    degree_awarded VARCHAR(150) NOT NULL,
    cgpa NUMERIC(4,2) CHECK (cgpa BETWEEN 0.00 AND 10.00),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### 12. `lifecycle_transition_events`
**Purpose:** Immutable audit ledger tracking all user status and role changes.
```sql
CREATE TYPE lifecycle_event_type AS ENUM (
    'EMAIL_CONFIRMED', 
    'ENROLMENT_LINKED', 
    'ALUMNI_VERIFIED', 
    'GRADUATION_CONVERTED', 
    'ACCOUNT_SUSPENDED', 
    'ACCOUNT_DEACTIVATED',
    'PRIMARY_EMAIL_MIGRATED'
);

CREATE TABLE public.lifecycle_transition_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    event_type lifecycle_event_type NOT NULL,
    previous_role user_role,
    new_role user_role,
    previous_status account_status,
    new_status account_status,
    actor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lifecycle_user ON public.lifecycle_transition_events(user_id, created_at DESC);
```

---

### 3.4 Directory, Skills & Social Boundary Cluster (Tables 13–19)

#### 13. `domains`
**Purpose:** Professional industry and expertise categorization.
```sql
CREATE TABLE public.domains (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### 14. `skills`
**Purpose:** Normalized technical and domain skill tags.
```sql
CREATE TABLE public.skills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    domain_id UUID NOT NULL REFERENCES public.domains(id) ON DELETE RESTRICT,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_skill_domain UNIQUE (domain_id, name)
);
```

#### 15. `profile_skills`
**Purpose:** Many-to-many relationship linking users to skills.
```sql
CREATE TABLE public.profile_skills (
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, skill_id)
);
```

#### 16. `connection_requests`
**Purpose:** Professional networking connection requests between users.
```sql
CREATE TYPE connection_request_status AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED');

CREATE TABLE public.connection_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    recipient_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    personal_note VARCHAR(300),
    status connection_request_status NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    responded_at TIMESTAMPTZ,
    CONSTRAINT chk_diff_users CHECK (sender_id <> recipient_id)
);

-- Partial index strictly enforces at most 1 PENDING request between any two users
CREATE UNIQUE INDEX uq_pending_connection_request ON public.connection_requests(sender_id, recipient_id) 
    WHERE status = 'PENDING';
```

#### 17. `connections`
**Purpose:** Bidirectional active connections between users.
```sql
CREATE TABLE public.connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_one_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    user_two_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_canonical_connection_order CHECK (user_one_id < user_two_id),
    CONSTRAINT uq_canonical_connection UNIQUE (user_one_id, user_two_id)
);
```

#### 18. `user_blocks`
**Purpose:** Unilateral blocking preventing visibility and interaction.
```sql
CREATE TABLE public.user_blocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    blocker_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    blocked_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_diff_block_users CHECK (blocker_id <> blocked_id),
    CONSTRAINT uq_user_block UNIQUE (blocker_id, blocked_id)
);

CREATE INDEX idx_blocks_blocker ON public.user_blocks(blocker_id);
CREATE INDEX idx_blocks_blocked ON public.user_blocks(blocked_id);
```

#### 19. `contact_sharing_consents`
**Purpose:** Granular, opt-in contact sharing between connected users.
```sql
CREATE TABLE public.contact_sharing_consents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grantor_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    grantee_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    share_email BOOLEAN NOT NULL DEFAULT FALSE,
    share_phone BOOLEAN NOT NULL DEFAULT FALSE,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_diff_consent_users CHECK (grantor_user_id <> grantee_user_id),
    CONSTRAINT uq_contact_consent_pair UNIQUE (grantor_user_id, grantee_user_id)
);
```

---

### 3.5 Mentorship Engine Cluster (Tables 20–25)

#### 20. `mentor_profiles`
**Purpose:** Alumni mentorship settings, topics, capacity, and ratings.
```sql
CREATE TABLE public.mentor_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE RESTRICT,
    is_accepting_mentees BOOLEAN NOT NULL DEFAULT TRUE,
    max_active_mentees INT NOT NULL DEFAULT 3 CHECK (max_active_mentees BETWEEN 1 AND 10),
    mentorship_topics TEXT[] NOT NULL DEFAULT '{}',
    custom_intro TEXT,
    average_rating NUMERIC(3,2) NOT NULL DEFAULT 5.00 CHECK (average_rating BETWEEN 1.00 AND 5.00),
    total_reviews INT NOT NULL DEFAULT 0 CHECK (total_reviews >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### 21. `mentor_availabilities`
**Purpose:** Recurring weekly availability windows configured by mentors.
```sql
CREATE TABLE public.mentor_availabilities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mentor_id UUID NOT NULL REFERENCES public.mentor_profiles(id) ON DELETE RESTRICT,
    day_of_week INT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0 = Sunday
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_time_window CHECK (start_time < end_time)
);
```

#### 22. `mentorship_requests`
**Purpose:** Student mentorship requests tracking full PRD state transitions.
```sql
CREATE TYPE mentorship_request_status AS ENUM (
    'PENDING', 'ALTERNATIVE_PROPOSED', 'ACCEPTED', 'SCHEDULED', 
    'DECLINED', 'CANCELLED', 'EXPIRED', 'COMPLETED', 'FEEDBACK_SUBMITTED'
);

CREATE TABLE public.mentorship_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    mentor_id UUID NOT NULL REFERENCES public.mentor_profiles(id) ON DELETE RESTRICT,
    topic VARCHAR(150) NOT NULL,
    goals TEXT NOT NULL,
    proposed_duration_weeks INT NOT NULL CHECK (proposed_duration_weeks BETWEEN 2 AND 12),
    status mentorship_request_status NOT NULL DEFAULT 'PENDING',
    mentor_response_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    responded_at TIMESTAMPTZ
);

-- Partial index ensures at most 1 active request in pre-scheduling state per student-mentor pair
CREATE UNIQUE INDEX uq_pending_mentorship_req ON public.mentorship_requests(student_id, mentor_id) 
    WHERE status IN ('PENDING', 'ALTERNATIVE_PROPOSED', 'ACCEPTED');
```

#### 23. `mentorship_sessions`
**Purpose:** Scheduled 45-minute sessions defended by bidirectional exclusion constraints.
```sql
CREATE TYPE session_status AS ENUM (
    'SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED_BY_STUDENT', 'CANCELLED_BY_MENTOR', 'NO_SHOW'
);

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

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Invariant 1: Mentor calendar buffer defense (45-min session + 15-min buffer = 75-min blocked slot)
ALTER TABLE public.mentorship_sessions ADD CONSTRAINT ex_no_overlapping_mentor_sessions 
    EXCLUDE USING gist (mentor_id WITH =, buffered_slot WITH &&) 
    WHERE (status IN ('SCHEDULED', 'IN_PROGRESS'));

-- Invariant 2: Student non-overlap defense (student cannot have overlapping sessions across any mentors)
ALTER TABLE public.mentorship_sessions ADD CONSTRAINT ex_no_overlapping_student_sessions 
    EXCLUDE USING gist (student_id WITH =, scheduled_slot WITH &&) 
    WHERE (status IN ('SCHEDULED', 'IN_PROGRESS'));
```

#### 24. `session_status_history`
**Purpose:** Immutable append-only audit trail tracking session transitions.
```sql
CREATE TABLE public.session_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.mentorship_sessions(id) ON DELETE RESTRICT,
    previous_status session_status,
    new_status session_status NOT NULL,
    changed_by_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

REVOKE UPDATE, DELETE ON public.session_status_history FROM PUBLIC, authenticated, anon;
```

#### 25. `session_feedback`
**Purpose:** 1-to-5 star ratings and reviews submitted post-completion.
```sql
CREATE TABLE public.session_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL UNIQUE REFERENCES public.mentorship_sessions(id) ON DELETE RESTRICT,
    student_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    mentor_id UUID NOT NULL REFERENCES public.mentor_profiles(id) ON DELETE RESTRICT,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    feedback_text TEXT,
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

REVOKE UPDATE ON public.session_feedback FROM PUBLIC, authenticated, anon;
```

---

### 3.6 Career Opportunities & Referrals Cluster (Tables 26–29)

#### 26. `opportunities`
**Purpose:** Career postings with complete PRD moderation statuses and opportunity types.
```sql
CREATE TYPE opportunity_type AS ENUM (
    'INTERNSHIP', 'FULL_TIME', 'PART_TIME', 'RESEARCH_PROJECT', 'CO_OP'
);
CREATE TYPE opportunity_status AS ENUM (
    'PENDING_APPROVAL', 'APPROVED_PUBLISHED', 'CHANGES_REQUESTED', 'REJECTED', 'CLOSED', 'EXPIRED'
);

CREATE TABLE public.opportunities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    title VARCHAR(150) NOT NULL,
    organization VARCHAR(150) NOT NULL,
    location VARCHAR(100) NOT NULL,
    opportunity_type opportunity_type NOT NULL,
    description TEXT NOT NULL,
    requirements TEXT NOT NULL,
    application_deadline DATE NOT NULL,
    external_apply_url VARCHAR(500),
    referral_available BOOLEAN NOT NULL DEFAULT FALSE,
    max_referral_slots INT NOT NULL DEFAULT 5 CHECK (max_referral_slots BETWEEN 0 AND 50),
    status opportunity_status NOT NULL DEFAULT 'PENDING_APPROVAL',
    rejection_reason TEXT,
    approved_by_admin_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_opportunities_status_deadline ON public.opportunities(status, application_deadline);
```

#### 27. `job_applications`
**Purpose:** Direct job applications with assigned reviewer and active partial unique index.
```sql
CREATE TYPE job_application_status AS ENUM (
    'DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'DECLINED', 'WITHDRAWN', 'CLOSED_EXPIRED'
);

CREATE TABLE public.job_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE RESTRICT,
    applicant_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    reviewer_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    resume_storage_path VARCHAR(500) NOT NULL,
    cover_note TEXT,
    status job_application_status NOT NULL DEFAULT 'SUBMITTED',
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Partial unique index permits re-application only after terminal status (DECLINED, WITHDRAWN, CLOSED_EXPIRED)
CREATE UNIQUE INDEX uq_active_application_per_user_opp ON public.job_applications(opportunity_id, applicant_id)
    WHERE status IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED');
```

#### 28. `referral_requests` & 29. `referral_status_history`
**Purpose:** Referral workflows enforcing the permanent successful lock rule per PRD Section E.2.
```sql
CREATE TYPE referral_status AS ENUM (
    'REQUESTED', 'REVIEWING', 'ACCEPTED', 'SUBMITTED_TO_EMPLOYER', 
    'EMPLOYER_ACCEPTED', 'HIRED', 
    'DECLINED', 'WITHDRAWN', 'REJECTED_BY_EMPLOYER', 'EXPIRED'
);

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

-- PRD Invariant: Active states AND successful outcomes (EMPLOYER_ACCEPTED, HIRED) maintain a PERMANENT lock.
-- Only unsuccessful terminal states (DECLINED, WITHDRAWN, REJECTED_BY_EMPLOYER, EXPIRED) release the lock.
CREATE UNIQUE INDEX uq_active_referral_per_student_opp ON public.referral_requests(opportunity_id, student_id)
    WHERE status IN ('REQUESTED', 'REVIEWING', 'ACCEPTED', 'SUBMITTED_TO_EMPLOYER', 'EMPLOYER_ACCEPTED', 'HIRED');

CREATE TABLE public.referral_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    referral_id UUID NOT NULL REFERENCES public.referral_requests(id) ON DELETE RESTRICT,
    previous_status referral_status,
    new_status referral_status NOT NULL,
    changed_by_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    notes TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

REVOKE UPDATE, DELETE ON public.referral_status_history FROM PUBLIC, authenticated, anon;
```

---

### 3.7 Governance, Moderation, Audit & Notification Cluster (Tables 30–34)

#### 30. `administrative_audit_logs`
**Purpose:** Immutable, append-only security ledger recording privileged actions.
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

REVOKE UPDATE, DELETE ON public.administrative_audit_logs FROM PUBLIC, authenticated, anon;
```

#### 31. `reports`
**Purpose:** Incident reporting for violations of university community guidelines.
```sql
CREATE TYPE report_status AS ENUM ('PENDING', 'UNDER_INVESTIGATION', 'RESOLVED', 'DISMISSED');

CREATE TABLE public.reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    reported_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    reason VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    evidence_url VARCHAR(500),
    status report_status NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### 32. `moderation_actions`
**Purpose:** Formal sanctions and administrative actions resolving reports.
```sql
CREATE TYPE moderation_action_type AS ENUM (
    'WARNING_ISSUED', 'CONTENT_REMOVED', 'ACCOUNT_SUSPENDED', 'ACCOUNT_TERMINATED', 'DISMISSED'
);

CREATE TABLE public.moderation_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES public.reports(id) ON DELETE RESTRICT,
    admin_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    action_type moderation_action_type NOT NULL,
    internal_notes TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### 33. `notifications`
**Purpose:** In-app notification center delivering 100% of event alerts synchronously within business transactions.
```sql
CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    title VARCHAR(150) NOT NULL,
    body TEXT NOT NULL,
    action_url VARCHAR(255),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_read ON public.notifications(user_id, is_read, created_at DESC);
```

#### 34. `notification_outbox`
**Purpose:** Optional asynchronous dispatch ledger retained for future email worker integration (worker deferred for prototype).
```sql
CREATE TYPE outbox_status AS ENUM ('PENDING', 'CLAIMED', 'SENT', 'FAILED', 'DISCARDED');

CREATE TABLE public.notification_outbox (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notification_id UUID NOT NULL UNIQUE REFERENCES public.notifications(id) ON DELETE RESTRICT,
    payload JSONB NOT NULL,
    status outbox_status NOT NULL DEFAULT 'PENDING',
    attempts INT NOT NULL DEFAULT 0,
    last_error TEXT,
    idempotency_key VARCHAR(100) NOT NULL UNIQUE,
    claimed_at TIMESTAMPTZ,
    lease_expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    scheduled_for TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    sent_at TIMESTAMPTZ
);

CREATE INDEX idx_outbox_queue ON public.notification_outbox(status, scheduled_for) 
    WHERE status IN ('PENDING', 'CLAIMED');
```

---

## 4. Secure Directory Projection View (`profile_directory_view`)

> [!NOTE]
> `profile_directory_view` is a PostgreSQL View with `security_invoker = true`. It is **NOT** counted as a relational table.

```sql
-- Scoped helper function to safely evaluate bidirectional blocking without exposing arbitrary third-party relationships
CREATE OR REPLACE FUNCTION public.is_unblocked_with(other_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT NOT EXISTS (
        SELECT 1 FROM public.user_blocks b 
        WHERE (b.blocker_id = auth.uid() AND b.blocked_id = other_user_id)
           OR (b.blocker_id = other_user_id AND b.blocked_id = auth.uid())
    );
$$;

-- Explicit privilege definition: REVOKE from public/anon, GRANT to authenticated for internal RLS usage
REVOKE EXECUTE ON FUNCTION public.is_unblocked_with(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_unblocked_with(UUID) TO authenticated;

-- Helper to verify admin role
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.users WHERE id = user_id AND role = 'ADMIN'
    );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO authenticated;

-- Underlying RLS SELECT policy on public.users required for security_invoker view execution:
CREATE POLICY "Allow authenticated read of active directory members"
ON public.users
FOR SELECT
TO authenticated
USING (
    account_status = 'ACTIVE' 
    AND directory_visibility_consent = TRUE
    AND public.is_unblocked_with(id) = TRUE
);

CREATE OR REPLACE VIEW public.profile_directory_view
WITH (security_invoker = true)
AS
SELECT 
    u.id,
    u.full_name,
    u.role,
    u.headline,
    u.bio,
    u.avatar_storage_path, -- Client requests transient signed URL (<=120m); no permanent public URL
    u.linkedin_url,
    u.github_url,
    u.portfolio_url,
    u.timezone,
    u.created_at,
    COALESCE(
        json_agg(
            json_build_object('id', s.id, 'name', s.name, 'domain', d.name)
        ) FILTER (WHERE s.id IS NOT NULL), 
        '[]'::json
    ) AS skills
FROM public.users u
LEFT JOIN public.profile_skills ps ON ps.user_id = u.id
LEFT JOIN public.skills s ON s.id = ps.skill_id
LEFT JOIN public.domains d ON d.id = s.domain_id
WHERE u.account_status = 'ACTIVE' 
  AND u.directory_visibility_consent = TRUE
  AND public.is_unblocked_with(u.id) = TRUE
GROUP BY u.id;
```

---

## 5. Hardened Contact Privacy Function (`SECURITY DEFINER`)

```sql
CREATE OR REPLACE FUNCTION public.get_user_contact_details(target_user_id UUID)
RETURNS TABLE (
    user_id UUID,
    full_name VARCHAR,
    email VARCHAR,
    phone_number VARCHAR,
    access_granted_reason VARCHAR
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_caller_id UUID := auth.uid();
    v_caller_status public.account_status;
    v_target_status public.account_status;
    v_is_admin BOOLEAN;
    v_is_connected BOOLEAN;
    v_is_unblocked BOOLEAN;
    v_consent_email BOOLEAN := FALSE;
    v_consent_phone BOOLEAN := FALSE;
BEGIN
    IF v_caller_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Caller must be signed in' USING ERRCODE = '28000';
    END IF;

    -- Verify caller is active
    SELECT account_status INTO v_caller_status FROM public.users WHERE id = v_caller_id;
    IF v_caller_status <> 'ACTIVE' THEN
        RAISE EXCEPTION 'ACCOUNT_INACTIVE: Caller account is not active' USING ERRCODE = 'P0001';
    END IF;

    -- Verify target is active
    SELECT account_status INTO v_target_status FROM public.users WHERE id = target_user_id;
    IF v_target_status <> 'ACTIVE' THEN
        RAISE EXCEPTION 'TARGET_INACTIVE: Target user is not active' USING ERRCODE = 'P0001';
    END IF;

    -- Verify bidirectional unblocked status using caller-scoped check
    SELECT public.is_unblocked_with(target_user_id) INTO v_is_unblocked;
    IF NOT v_is_unblocked THEN
        RAISE EXCEPTION 'CONTACT_ACCESS_DENIED: Block in effect' USING ERRCODE = 'P0001';
    END IF;

    -- Check if caller is Admin with AAL2
    SELECT (role = 'ADMIN' AND (auth.jwt() ->> 'aal') = 'aal2') INTO v_is_admin 
    FROM public.users WHERE id = v_caller_id;

    IF v_is_admin THEN
        INSERT INTO public.administrative_audit_logs (actor_id, action_type, target_entity, target_id)
        VALUES (v_caller_id, 'INSPECT_CONTACT_DETAILS', 'users', target_user_id);

        RETURN QUERY
        SELECT u.id, u.full_name, u.email, u.phone_number, 'ADMIN_AUDITED_ACCESS'::VARCHAR
        FROM public.users u WHERE u.id = target_user_id;
        RETURN;
    END IF;

    -- Check mutual connection
    SELECT EXISTS (
        SELECT 1 FROM public.connections 
        WHERE (user_one_id = LEAST(v_caller_id, target_user_id) 
           AND user_two_id = GREATEST(v_caller_id, target_user_id))
    ) INTO v_is_connected;

    -- Check explicit sharing consents
    SELECT share_email, share_phone INTO v_consent_email, v_consent_phone
    FROM public.contact_sharing_consents
    WHERE grantor_user_id = target_user_id AND grantee_user_id = v_caller_id;

    IF v_is_connected AND (v_consent_email OR v_consent_phone) THEN
        RETURN QUERY
        SELECT 
            u.id, 
            u.full_name, 
            CASE WHEN v_consent_email THEN u.email ELSE NULL END,
            CASE WHEN v_consent_phone THEN u.phone_number ELSE NULL END,
            'MUTUAL_CONNECTION_CONSENT'::VARCHAR
        FROM public.users u WHERE u.id = target_user_id;
        RETURN;
    END IF;

    RAISE EXCEPTION 'CONTACT_ACCESS_DENIED: User has not consented to share contact details.' 
        USING ERRCODE = 'P0001';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_user_contact_details(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_contact_details(UUID) TO authenticated;
```

---

## 6. Zero-Cost Backup, Restore & Capacity Engineering

### 6.1 Database Capacity Modeling & Estimates (500 MB Allowance / 2 GB Physical Disk)
> [!NOTE]
> All figures below represent architectural planning estimates based on calculated row widths and synthetic cohort assumptions, not empirically measured production telemetry.
- **Initial Platform Footprint:** PostgreSQL system catalogs (`pg_catalog`, `information_schema`), extensions (`btree_gist`, `pg_cron`), and Supabase internal schemas (`auth`, `storage`, `realtime`) consume approximately **40–60 MB** of database disk space prior to custom table insertion.
- **Data Footprint Estimates:**
  - 34 normalized tables. Average row width across ledgers is ~250 bytes.
  - 5,000 synthetic students + 500 alumni + 1,000 mentorship sessions + 2,000 job applications $\approx$ 15,000 total rows.
  - Raw table data: ~6.5 MB estimated.
  - GiST & B-tree indexes: ~12.0 MB estimated.
  - User dataset storage: **~20–35 MB estimated**.
  - **Total Database Footprint:** **~75–95 MB estimated**, consuming less than **19%** of the Supabase 500 MB database allowance.
- **Physical Disk Read-Only Protection:**
  - In the Supabase Free tier, read-only protection is associated with physical disk usage reaching **95% of the 2 GB physical disk** (~1.9 GB), not simply crossing the 500 MB logical database allowance.

### 6.2 File Storage Capacity Estimates (1 GB Free Quota)
> [!NOTE]
> All file storage sizes represent architectural planning estimates based on enforced upload caps and synthetic cohort limits.
- **Object Storage Footprint (3 Private Buckets):**
  - **`application-resumes`:** Maximum file size strictly enforced at **2 MB**. Capping active applications to 250 records $\approx$ **500 MB estimated**.
  - **`verification-documents`:** Maximum file size 5 MB. ID scans are purged after 90 days. Estimated active unpurged documents (50 files) $\approx$ **250 MB estimated**.
  - **`profile-avatars`:** Compressed WebP/JPEG avatars capped at 500 KB $\approx$ **50 MB estimated**.
  - **Total Peak Storage:** **~800 MB estimated**, safely within the 1 GB free quota.

### 6.3 Manual Local Backup & Restore Procedure (Supabase CLI v3 Remote Syntax)
Automated daily cloud backups and continuous PITR add-ons are omitted ($0 budget). Dumps are executed via the supported remote dump syntax in Supabase CLI v3:
```bash
# 1. Link local Supabase CLI to hosted project
supabase link --project-ref <your-project-ref>

# 2. Export Schema DDL (Public & Custom Schemas)
supabase db dump --remote -f ./backups/jklu_connect_schema_$(date +%Y%m%d).sql

# 3. Export Table Data (Excludes internal Auth/Storage managed schemas)
supabase db dump --remote --data-only --use-copy -f ./backups/jklu_connect_data_$(date +%Y%m%d).sql

# 4. Export Custom Database Roles
supabase db dump --remote --role-only -f ./backups/jklu_connect_roles_$(date +%Y%m%d).sql

# 5. Local Database Restoration Procedure (Target: Local Docker Container)
# NOTE: Because public.users foreign-keys auth.users(id), synthetic demo Auth users 
# must be re-seeded first via Supabase Auth Admin API / seed.sql before restoring public table data!
psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -f ./backups/jklu_connect_schema_20261109.sql
# Re-seed synthetic auth.users records here via local seed script
psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -f ./backups/jklu_connect_data_20261109.sql
```
> [!IMPORTANT]
> - **Managed Schemas Excluded:** `supabase db dump` exports public application tables; Supabase managed schemas (`auth`, `storage`) are excluded by default to avoid cross-environment corruption. Synthetic test accounts are re-seeded prior to data restoration.
> - **Storage Objects Excluded:** SQL dumps back up relational database schemas and rows only; **SQL dumps do NOT back up Storage object bytes** (e.g., avatar images, resume PDFs, ID scans stored in Supabase Storage buckets).
> - **Privacy & Synthetic Data:** Real personal student data is never collected or dumped; only synthetic demonstration records are retained.
