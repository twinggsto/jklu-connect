# JKLU CONNECT — Complete Database Entity-Relationship Data Dictionary

**Project:** JKLU CONNECT (Alumni Networking & Mentorship Platform)  
**Database System:** Supabase / PostgreSQL 17.11 (Managed AWS ap-south-1 Mumbai)  
**Notation:** Traditional Chen Notation  
**Document Classification:** Official Academic & System Architecture Specification  
**Generated:** November 2026  

---

## 1. Data Dictionary Overview

This data dictionary serves as the authoritative, definitive reference for the JKLU Connect relational database schema. Every entity, attribute, primary key, foreign key, uniqueness constraint, and business rule represented in the **JKLU Connect Chen Entity-Relationship Diagram** is detailed herein, directly derived from the PostgreSQL 17 system catalog (`information_schema`).

### 1.1 Structural Summary
- **Total Physical Base Tables:** 36
- **Total Views:** 1 (`profile_directory_view`)
- **Total Cataloged Columns:** 343
- **Total Active Foreign Key Constraints:** 69
- **Total PostgreSQL Enums:** 14 (79 enumerated states)
- **Primary Modules Covered:**
  - **Module A:** User & Identity Management (6 entities/views)
  - **Module B:** Academic Hierarchy & Enrollment (10 entities)
  - **Module C:** Connections, Privacy & Networking (4 entities)
  - **Module D:** Mentorship System (5 entities)
  - **Module E:** Session Feedback (1 entity)
  - **Module F:** Careers & Job Management (5 entities)
  - **Module G:** Notifications & Administrative Governance (6 entities)

---

## 2. PostgreSQL Enumerated Types (Enums)

The system enforces strict domain integrity using PostgreSQL native enumerated types. The complete inventory is defined below:

| Enum Type Name | Permitted Enum Values (in sort order) | Owning Entities & Target Columns |
| :--- | :--- | :--- |
| `account_status` | `PENDING_EMAIL_VERIFICATION`, `PENDING_ENROLMENT_VERIFICATION`, `PENDING_ALUMNI_VERIFICATION`, `ACTIVE`, `SUSPENDED`, `DEACTIVATED` | `users.account_status`, `lifecycle_transition_events.previous_status`, `lifecycle_transition_events.new_status` |
| `user_role` | `STUDENT`, `ALUMNI`, `ADMIN` | `users.role`, `lifecycle_transition_events.previous_role`, `lifecycle_transition_events.new_role` |
| `enrolment_status` | `ENROLLED`, `ON_LEAVE`, `BACKLOG`, `TRANSFERRED`, `WITHDRAWN`, `COMPLETED` | `student_enrolments.enrolment_status` |
| `verification_status` | `SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED` | `alumni_verifications.verification_status` |
| `programme_verification_status` | `INSTITUTIONALLY_VERIFIED`, `PROVISIONAL` | `academic_programmes.verification_status` |
| `connection_request_status` | `PENDING`, `ACCEPTED`, `DECLINED`, `CANCELLED` | `connection_requests.status` |
| `mentorship_request_status` | `PENDING`, `ALTERNATIVE_PROPOSED`, `ACCEPTED`, `SCHEDULED`, `DECLINED`, `CANCELLED`, `EXPIRED`, `COMPLETED`, `FEEDBACK_SUBMITTED` | `mentorship_requests.status` |
| `session_status` | `SCHEDULED`, `CONFIRMED`, `IN_PROGRESS`, `AWAITING_COMPLETION`, `COMPLETED`, `CANCELLED_BY_STUDENT`, `CANCELLED_BY_MENTOR`, `NO_SHOW` | `mentorship_sessions.status`, `session_status_history.previous_status`, `session_status_history.new_status` |
| `opportunity_type` | `INTERNSHIP`, `FULL_TIME`, `PART_TIME`, `RESEARCH_PROJECT`, `CO_OP` | `opportunities.opportunity_type` |
| `opportunity_status` | `PENDING_APPROVAL`, `APPROVED_PUBLISHED`, `CHANGES_REQUESTED`, `REJECTED`, `CLOSED`, `EXPIRED` | `opportunities.status` |
| `job_application_status` | `DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `SHORTLISTED`, `DECLINED`, `WITHDRAWN`, `CLOSED_EXPIRED` | `job_applications.status` |
| `referral_status` | `REQUESTED`, `REVIEWING`, `ACCEPTED`, `SUBMITTED_TO_EMPLOYER`, `EMPLOYER_ACCEPTED`, `HIRED`, `DECLINED`, `WITHDRAWN`, `REJECTED_BY_EMPLOYER`, `EXPIRED` | `referral_requests.status`, `referral_status_history.previous_status`, `referral_status_history.new_status` |
| `lifecycle_event_type` | `EMAIL_CONFIRMED`, `ENROLMENT_LINKED`, `ALUMNI_VERIFIED`, `GRADUATION_CONVERTED`, `ACCOUNT_SUSPENDED`, `ACCOUNT_DEACTIVATED`, `PRIMARY_EMAIL_MIGRATED`, `ACCOUNT_REINSTATED`, `ENROLMENT_VERIFIED`, `ENROLMENT_REJECTED` | `lifecycle_transition_events.event_type` |
| `staging_row_status` | `PENDING`, `VALID`, `INVALID`, `COMMITTED` | `completion_staged_records.validation_status` |
| `report_status` | `PENDING`, `UNDER_INVESTIGATION`, `RESOLVED`, `DISMISSED` | `reports.status` |
| `moderation_action_type` | `WARNING_ISSUED`, `CONTENT_REMOVED`, `ACCOUNT_SUSPENDED`, `ACCOUNT_TERMINATED`, `DISMISSED` | `moderation_actions.action_type` |
| `outbox_status` | `PENDING`, `CLAIMED`, `SENT`, `FAILED`, `DISCARDED` | `notification_outbox.status` |

---

## 3. Detailed Entity Dictionary (Alphabetical by Table)

### 3.1 ACADEMIC_COHORTS (`academic_cohorts`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module B: Academic Hierarchy & Enrollment
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `programme_id` $\rightarrow$ `programme_versions.programme_id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `programme_id` $\rightarrow$ `programme_versions.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `programme_version_id` $\rightarrow$ `programme_versions.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `programme_version_id` $\rightarrow$ `programme_versions.programme_id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `academic_cohorts` |
| `programme_version_id` | `uuid` (UUID) | NO | — | FK | Column `programme_version_id` of `academic_cohorts` |
| `programme_id` | `uuid` (UUID) | NO | — | FK | Column `programme_id` of `academic_cohorts` |
| `admission_year` | `integer` (INT4) | NO | — | Attribute | Column `admission_year` of `academic_cohorts` |
| `expected_graduation_year` | `integer` (INT4) | NO | — | Attribute | Column `expected_graduation_year` of `academic_cohorts` |
| `cohort_label` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `cohort_label` of `academic_cohorts` |
| `is_active` | `boolean` (BOOL) | NO | `true` | Attribute | Column `is_active` of `academic_cohorts` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `academic_cohorts` |


### 3.2 ACADEMIC_INSTITUTES (`academic_institutes`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module B: Academic Hierarchy & Enrollment
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:** None (Independent / Root Entity)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `academic_institutes` |
| `code` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `code` of `academic_institutes` |
| `name` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `name` of `academic_institutes` |
| `is_active` | `boolean` (BOOL) | NO | `true` | Attribute | Column `is_active` of `academic_institutes` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `academic_institutes` |


### 3.3 ACADEMIC_PROGRAMMES (`academic_programmes`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module B: Academic Hierarchy & Enrollment
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `institute_id` $\rightarrow$ `academic_institutes.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `academic_programmes` |
| `institute_id` | `uuid` (UUID) | NO | — | FK | Column `institute_id` of `academic_programmes` |
| `code` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `code` of `academic_programmes` |
| `name` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `name` of `academic_programmes` |
| `degree_level` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `degree_level` of `academic_programmes` |
| `duration_semesters` | `integer` (INT4) | NO | — | Attribute | Column `duration_semesters` of `academic_programmes` |
| `verification_status` | `USER-DEFINED` (PROGRAMME_VERIFICATION_STATUS) | NO | `'PROVISIONAL'::programme_verification_status` | Attribute | Column `verification_status` of `academic_programmes` |
| `is_active` | `boolean` (BOOL) | NO | `true` | Attribute | Column `is_active` of `academic_programmes` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `academic_programmes` |


### 3.4 ADMINISTRATIVE_AUDIT_LOGS (`administrative_audit_logs`)

- **Chen Classification:** Strong / Audit Entity
- **Functional Module:** Module G: Notifications & Admin Governance
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `actor_id` $\rightarrow$ `users.id` (ON DELETE SET NULL, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `administrative_audit_logs` |
| `actor_id` | `uuid` (UUID) | YES | — | FK | Column `actor_id` of `administrative_audit_logs` |
| `action_type` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `action_type` of `administrative_audit_logs` |
| `target_entity` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `target_entity` of `administrative_audit_logs` |
| `target_id` | `uuid` (UUID) | YES | — | Attribute | Column `target_id` of `administrative_audit_logs` |
| `metadata` | `jsonb` (JSONB) | YES | `'{}'::jsonb` | Attribute | Column `metadata` of `administrative_audit_logs` |
| `ip_address` | `inet` (INET) | YES | — | Attribute | Column `ip_address` of `administrative_audit_logs` |
| `user_agent` | `text` (TEXT) | YES | — | Attribute | Column `user_agent` of `administrative_audit_logs` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `administrative_audit_logs` |


### 3.5 ALUMNI_VERIFICATIONS (`alumni_verifications`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module B: Academic Hierarchy & Enrollment
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `admin_reviewer_id` $\rightarrow$ `users.id` (ON DELETE SET NULL, ON UPDATE NO ACTION)
  - `claimed_programme_id` $\rightarrow$ `academic_programmes.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `user_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `alumni_verifications` |
| `user_id` | `uuid` (UUID) | NO | — | FK | Column `user_id` of `alumni_verifications` |
| `document_storage_path` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `document_storage_path` of `alumni_verifications` |
| `document_sha256` | `character` (BPCHAR) | NO | — | Attribute | Column `document_sha256` of `alumni_verifications` |
| `claimed_programme_id` | `uuid` (UUID) | NO | — | FK | Column `claimed_programme_id` of `alumni_verifications` |
| `claimed_graduation_year` | `integer` (INT4) | NO | — | Attribute | Column `claimed_graduation_year` of `alumni_verifications` |
| `claimed_roll_number` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `claimed_roll_number` of `alumni_verifications` |
| `verification_status` | `USER-DEFINED` (VERIFICATION_STATUS) | NO | `'SUBMITTED'::verification_status` | Attribute | Column `verification_status` of `alumni_verifications` |
| `admin_reviewer_id` | `uuid` (UUID) | YES | — | FK | Column `admin_reviewer_id` of `alumni_verifications` |
| `rejection_reason` | `text` (TEXT) | YES | — | Attribute | Column `rejection_reason` of `alumni_verifications` |
| `reviewed_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | — | Attribute | Column `reviewed_at` of `alumni_verifications` |
| `document_purged_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | — | Attribute | Column `document_purged_at` of `alumni_verifications` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `alumni_verifications` |
| `updated_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `updated_at` of `alumni_verifications` |


### 3.6 COMPLETION_IMPORT_BATCHES (`completion_import_batches`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module B: Academic Hierarchy & Enrollment
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `uploaded_by_admin_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `completion_import_batches` |
| `uploaded_by_admin_id` | `uuid` (UUID) | NO | — | FK | Column `uploaded_by_admin_id` of `completion_import_batches` |
| `filename` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `filename` of `completion_import_batches` |
| `file_sha256` | `character` (BPCHAR) | NO | — | Attribute | Column `file_sha256` of `completion_import_batches` |
| `total_records` | `integer` (INT4) | NO | — | Attribute | Column `total_records` of `completion_import_batches` |
| `valid_records` | `integer` (INT4) | NO | `0` | Attribute | Column `valid_records` of `completion_import_batches` |
| `error_records` | `integer` (INT4) | NO | `0` | Attribute | Column `error_records` of `completion_import_batches` |
| `dry_run_completed_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | — | Attribute | Column `dry_run_completed_at` of `completion_import_batches` |
| `committed_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | — | Attribute | Column `committed_at` of `completion_import_batches` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `completion_import_batches` |


### 3.7 COMPLETION_RECORDS (`completion_records`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module B: Academic Hierarchy & Enrollment
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `batch_id` $\rightarrow$ `completion_import_batches.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `enrolment_id` $\rightarrow$ `student_enrolments.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `completion_records` |
| `batch_id` | `uuid` (UUID) | NO | — | FK | Column `batch_id` of `completion_records` |
| `enrolment_id` | `uuid` (UUID) | NO | — | FK | Column `enrolment_id` of `completion_records` |
| `completion_date` | `date` (DATE) | NO | — | Attribute | Column `completion_date` of `completion_records` |
| `degree_awarded` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `degree_awarded` of `completion_records` |
| `cgpa` | `numeric` (NUMERIC) | YES | — | Attribute | Column `cgpa` of `completion_records` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `completion_records` |


### 3.8 COMPLETION_STAGED_RECORDS (`completion_staged_records`)

- **Chen Classification:** Weak Entity
- **Functional Module:** Module B: Academic Hierarchy & Enrollment
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `batch_id` $\rightarrow$ `completion_import_batches.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `completion_staged_records` |
| `batch_id` | `uuid` (UUID) | NO | — | FK | Column `batch_id` of `completion_staged_records` |
| `row_number` | `integer` (INT4) | NO | — | Attribute | Column `row_number` of `completion_staged_records` |
| `roll_number` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `roll_number` of `completion_staged_records` |
| `programme_code` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `programme_code` of `completion_staged_records` |
| `graduation_year` | `integer` (INT4) | YES | — | Attribute | Column `graduation_year` of `completion_staged_records` |
| `raw_row_data` | `jsonb` (JSONB) | NO | — | Attribute | Column `raw_row_data` of `completion_staged_records` |
| `validation_status` | `USER-DEFINED` (STAGING_ROW_STATUS) | NO | `'PENDING'::staging_row_status` | Attribute | Column `validation_status` of `completion_staged_records` |
| `validation_error_message` | `text` (TEXT) | YES | — | Attribute | Column `validation_error_message` of `completion_staged_records` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `completion_staged_records` |


### 3.9 CONNECTION_REQUESTS (`connection_requests`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module C: Connections & Networking
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `recipient_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `sender_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `connection_requests` |
| `sender_id` | `uuid` (UUID) | NO | — | FK | Column `sender_id` of `connection_requests` |
| `recipient_id` | `uuid` (UUID) | NO | — | FK | Column `recipient_id` of `connection_requests` |
| `personal_note` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `personal_note` of `connection_requests` |
| `status` | `USER-DEFINED` (CONNECTION_REQUEST_STATUS) | NO | `'PENDING'::connection_request_status` | Attribute | Column `status` of `connection_requests` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `connection_requests` |
| `responded_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | — | Attribute | Column `responded_at` of `connection_requests` |


### 3.10 CONNECTIONS (`connections`)

- **Chen Classification:** Associative Entity
- **Functional Module:** Module C: Connections & Networking
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `user_one_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `user_two_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `connections` |
| `user_one_id` | `uuid` (UUID) | NO | — | FK | Column `user_one_id` of `connections` |
| `user_two_id` | `uuid` (UUID) | NO | — | FK | Column `user_two_id` of `connections` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `connections` |


### 3.11 CONTACT_SHARING_CONSENTS (`contact_sharing_consents`)

- **Chen Classification:** Associative Entity
- **Functional Module:** Module C: Connections & Networking
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `grantee_user_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `grantor_user_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `contact_sharing_consents` |
| `grantor_user_id` | `uuid` (UUID) | NO | — | FK | Column `grantor_user_id` of `contact_sharing_consents` |
| `grantee_user_id` | `uuid` (UUID) | NO | — | FK | Column `grantee_user_id` of `contact_sharing_consents` |
| `share_email` | `boolean` (BOOL) | NO | `false` | Attribute | Column `share_email` of `contact_sharing_consents` |
| `share_phone` | `boolean` (BOOL) | NO | `false` | Attribute | Column `share_phone` of `contact_sharing_consents` |
| `granted_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `granted_at` of `contact_sharing_consents` |
| `updated_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `updated_at` of `contact_sharing_consents` |


### 3.12 DOMAINS (`domains`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module A: User & Identity Management
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:** None (Independent / Root Entity)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `domains` |
| `name` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `name` of `domains` |
| `description` | `text` (TEXT) | YES | — | Attribute | Column `description` of `domains` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `domains` |
| `institute_code` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `institute_code` of `domains` |


### 3.13 JOB_APPLICATIONS (`job_applications`)

- **Chen Classification:** Strong / Associative Entity
- **Functional Module:** Module F: Careers & Job Management
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `applicant_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `opportunity_id` $\rightarrow$ `opportunities.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `reviewer_id` $\rightarrow$ `users.id` (ON DELETE SET NULL, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `job_applications` |
| `opportunity_id` | `uuid` (UUID) | NO | — | FK | Column `opportunity_id` of `job_applications` |
| `applicant_id` | `uuid` (UUID) | NO | — | FK | Column `applicant_id` of `job_applications` |
| `reviewer_id` | `uuid` (UUID) | YES | — | FK | Column `reviewer_id` of `job_applications` |
| `resume_storage_path` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `resume_storage_path` of `job_applications` |
| `cover_note` | `text` (TEXT) | YES | — | Attribute | Column `cover_note` of `job_applications` |
| `status` | `USER-DEFINED` (JOB_APPLICATION_STATUS) | NO | `'SUBMITTED'::job_application_status` | Attribute | Column `status` of `job_applications` |
| `reviewed_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | — | Attribute | Column `reviewed_at` of `job_applications` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `job_applications` |
| `updated_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `updated_at` of `job_applications` |


### 3.14 LIFECYCLE_TRANSITION_EVENTS (`lifecycle_transition_events`)

- **Chen Classification:** Strong / Audit Entity
- **Functional Module:** Module G: Notifications & Admin Governance
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `actor_id` $\rightarrow$ `users.id` (ON DELETE SET NULL, ON UPDATE NO ACTION)
  - `user_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `lifecycle_transition_events` |
| `user_id` | `uuid` (UUID) | NO | — | FK | Column `user_id` of `lifecycle_transition_events` |
| `event_type` | `USER-DEFINED` (LIFECYCLE_EVENT_TYPE) | YES | — | Attribute | Column `event_type` of `lifecycle_transition_events` |
| `previous_role` | `USER-DEFINED` (USER_ROLE) | YES | — | Attribute | Column `previous_role` of `lifecycle_transition_events` |
| `new_role` | `USER-DEFINED` (USER_ROLE) | YES | — | Attribute | Column `new_role` of `lifecycle_transition_events` |
| `previous_status` | `USER-DEFINED` (ACCOUNT_STATUS) | YES | — | Attribute | Column `previous_status` of `lifecycle_transition_events` |
| `new_status` | `USER-DEFINED` (ACCOUNT_STATUS) | YES | — | Attribute | Column `new_status` of `lifecycle_transition_events` |
| `from_status` | `text` (TEXT) | YES | — | Attribute | Column `from_status` of `lifecycle_transition_events` |
| `to_status` | `text` (TEXT) | YES | — | Attribute | Column `to_status` of `lifecycle_transition_events` |
| `trigger_reason` | `text` (TEXT) | YES | — | Attribute | Column `trigger_reason` of `lifecycle_transition_events` |
| `actor_id` | `uuid` (UUID) | YES | — | FK | Column `actor_id` of `lifecycle_transition_events` |
| `metadata` | `jsonb` (JSONB) | YES | `'{}'::jsonb` | Attribute | Column `metadata` of `lifecycle_transition_events` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `lifecycle_transition_events` |


### 3.15 MENTOR_AVAILABILITIES (`mentor_availabilities`)

- **Chen Classification:** Weak Entity
- **Functional Module:** Module D: Mentorship System
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `mentor_id` $\rightarrow$ `mentor_profiles.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `mentor_availabilities` |
| `mentor_id` | `uuid` (UUID) | NO | — | FK | Column `mentor_id` of `mentor_availabilities` |
| `day_of_week` | `integer` (INT4) | NO | — | Attribute | Column `day_of_week` of `mentor_availabilities` |
| `start_time` | `time without time zone` (TIME) | NO | — | Attribute | Column `start_time` of `mentor_availabilities` |
| `end_time` | `time without time zone` (TIME) | NO | — | Attribute | Column `end_time` of `mentor_availabilities` |
| `is_active` | `boolean` (BOOL) | NO | `true` | Attribute | Column `is_active` of `mentor_availabilities` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `mentor_availabilities` |


### 3.16 MENTOR_PROFILES (`mentor_profiles`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module D: Mentorship System
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `user_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `mentor_profiles` |
| `user_id` | `uuid` (UUID) | NO | — | FK | Column `user_id` of `mentor_profiles` |
| `is_accepting_mentees` | `boolean` (BOOL) | NO | `true` | Attribute | Column `is_accepting_mentees` of `mentor_profiles` |
| `max_active_mentees` | `integer` (INT4) | NO | `3` | Attribute | Column `max_active_mentees` of `mentor_profiles` |
| `mentorship_topics` | `ARRAY` (_TEXT) | NO | `'{}'::text[]` | Attribute | Column `mentorship_topics` of `mentor_profiles` |
| `custom_intro` | `text` (TEXT) | YES | — | Attribute | Column `custom_intro` of `mentor_profiles` |
| `average_rating` | `numeric` (NUMERIC) | NO | `5.00` | Attribute | Column `average_rating` of `mentor_profiles` |
| `total_reviews` | `integer` (INT4) | NO | `0` | Attribute | Column `total_reviews` of `mentor_profiles` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `mentor_profiles` |
| `updated_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `updated_at` of `mentor_profiles` |


### 3.17 MENTORSHIP_REQUESTS (`mentorship_requests`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module D: Mentorship System
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `mentor_id` $\rightarrow$ `mentor_profiles.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `student_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `mentorship_requests` |
| `student_id` | `uuid` (UUID) | NO | — | FK | Column `student_id` of `mentorship_requests` |
| `mentor_id` | `uuid` (UUID) | NO | — | FK | Column `mentor_id` of `mentorship_requests` |
| `topic` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `topic` of `mentorship_requests` |
| `goals` | `text` (TEXT) | NO | — | Attribute | Column `goals` of `mentorship_requests` |
| `proposed_duration_weeks` | `integer` (INT4) | NO | — | Attribute | Column `proposed_duration_weeks` of `mentorship_requests` |
| `status` | `USER-DEFINED` (MENTORSHIP_REQUEST_STATUS) | NO | `'PENDING'::mentorship_request_status` | Attribute | Column `status` of `mentorship_requests` |
| `mentor_response_note` | `text` (TEXT) | YES | — | Attribute | Column `mentor_response_note` of `mentorship_requests` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `mentorship_requests` |
| `responded_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | — | Attribute | Column `responded_at` of `mentorship_requests` |


### 3.18 MENTORSHIP_SESSIONS (`mentorship_sessions`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module D: Mentorship System
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `cancelled_by_id` $\rightarrow$ `users.id` (ON DELETE SET NULL, ON UPDATE NO ACTION)
  - `completed_by` $\rightarrow$ `users.id` (ON DELETE SET NULL, ON UPDATE NO ACTION)
  - `mentor_id` $\rightarrow$ `mentor_profiles.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `mentorship_request_id` $\rightarrow$ `mentorship_requests.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `student_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `mentorship_sessions` |
| `mentorship_request_id` | `uuid` (UUID) | YES | — | FK | Column `mentorship_request_id` of `mentorship_sessions` |
| `mentor_id` | `uuid` (UUID) | NO | — | FK | Column `mentor_id` of `mentorship_sessions` |
| `student_id` | `uuid` (UUID) | NO | — | FK | Column `student_id` of `mentorship_sessions` |
| `scheduled_start_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | — | Attribute | Column `scheduled_start_at` of `mentorship_sessions` |
| `scheduled_end_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | — | Attribute | Column `scheduled_end_at` of `mentorship_sessions` |
| `scheduled_slot` | `tstzrange` (TSTZRANGE) | YES | — | Attribute | Column `scheduled_slot` of `mentorship_sessions` |
| `buffered_slot` | `tstzrange` (TSTZRANGE) | YES | — | Attribute | Column `buffered_slot` of `mentorship_sessions` |
| `meeting_link` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `meeting_link` of `mentorship_sessions` |
| `status` | `USER-DEFINED` (SESSION_STATUS) | NO | `'SCHEDULED'::session_status` | Attribute | Column `status` of `mentorship_sessions` |
| `cancellation_reason` | `text` (TEXT) | YES | — | Attribute | Column `cancellation_reason` of `mentorship_sessions` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `mentorship_sessions` |
| `updated_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `updated_at` of `mentorship_sessions` |
| `cancelled_by_id` | `uuid` (UUID) | YES | — | FK | Column `cancelled_by_id` of `mentorship_sessions` |
| `completed_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | — | Attribute | Column `completed_at` of `mentorship_sessions` |
| `completed_by` | `uuid` (UUID) | YES | — | FK | Column `completed_by` of `mentorship_sessions` |


### 3.19 MODERATION_ACTIONS (`moderation_actions`)

- **Chen Classification:** Strong / Audit Entity
- **Functional Module:** Module G: Notifications & Admin Governance
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `admin_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `report_id` $\rightarrow$ `reports.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `moderation_actions` |
| `report_id` | `uuid` (UUID) | NO | — | FK | Column `report_id` of `moderation_actions` |
| `admin_id` | `uuid` (UUID) | NO | — | FK | Column `admin_id` of `moderation_actions` |
| `action_type` | `USER-DEFINED` (MODERATION_ACTION_TYPE) | NO | — | Attribute | Column `action_type` of `moderation_actions` |
| `internal_notes` | `text` (TEXT) | NO | — | Attribute | Column `internal_notes` of `moderation_actions` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `moderation_actions` |


### 3.20 NOTIFICATION_OUTBOX (`notification_outbox`)

- **Chen Classification:** Weak Entity
- **Functional Module:** Module G: Notifications & Admin Governance
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `notification_id` $\rightarrow$ `notifications.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `notification_outbox` |
| `notification_id` | `uuid` (UUID) | NO | — | FK | Column `notification_id` of `notification_outbox` |
| `payload` | `jsonb` (JSONB) | NO | — | Attribute | Column `payload` of `notification_outbox` |
| `status` | `USER-DEFINED` (OUTBOX_STATUS) | NO | `'PENDING'::outbox_status` | Attribute | Column `status` of `notification_outbox` |
| `attempts` | `integer` (INT4) | NO | `0` | Attribute | Column `attempts` of `notification_outbox` |
| `last_error` | `text` (TEXT) | YES | — | Attribute | Column `last_error` of `notification_outbox` |
| `idempotency_key` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `idempotency_key` of `notification_outbox` |
| `claimed_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | — | Attribute | Column `claimed_at` of `notification_outbox` |
| `lease_expires_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | — | Attribute | Column `lease_expires_at` of `notification_outbox` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `notification_outbox` |
| `scheduled_for` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `scheduled_for` of `notification_outbox` |
| `sent_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | — | Attribute | Column `sent_at` of `notification_outbox` |


### 3.21 NOTIFICATIONS (`notifications`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module G: Notifications & Admin Governance
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `user_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `notifications` |
| `user_id` | `uuid` (UUID) | NO | — | FK | Column `user_id` of `notifications` |
| `title` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `title` of `notifications` |
| `body` | `text` (TEXT) | NO | — | Attribute | Column `body` of `notifications` |
| `action_url` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `action_url` of `notifications` |
| `is_read` | `boolean` (BOOL) | NO | `false` | Attribute | Column `is_read` of `notifications` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `notifications` |


### 3.22 OPPORTUNITIES (`opportunities`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module F: Careers & Job Management
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `approved_by_admin_id` $\rightarrow$ `users.id` (ON DELETE SET NULL, ON UPDATE NO ACTION)
  - `creator_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `opportunities` |
| `creator_id` | `uuid` (UUID) | NO | — | FK | Column `creator_id` of `opportunities` |
| `title` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `title` of `opportunities` |
| `organization` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `organization` of `opportunities` |
| `location` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `location` of `opportunities` |
| `opportunity_type` | `USER-DEFINED` (OPPORTUNITY_TYPE) | NO | — | Attribute | Column `opportunity_type` of `opportunities` |
| `description` | `text` (TEXT) | NO | — | Attribute | Column `description` of `opportunities` |
| `requirements` | `text` (TEXT) | NO | — | Attribute | Column `requirements` of `opportunities` |
| `application_deadline` | `date` (DATE) | NO | — | Attribute | Column `application_deadline` of `opportunities` |
| `external_apply_url` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `external_apply_url` of `opportunities` |
| `referral_available` | `boolean` (BOOL) | NO | `false` | Attribute | Column `referral_available` of `opportunities` |
| `max_referral_slots` | `integer` (INT4) | NO | `5` | Attribute | Column `max_referral_slots` of `opportunities` |
| `status` | `USER-DEFINED` (OPPORTUNITY_STATUS) | NO | `'PENDING_APPROVAL'::opportunity_status` | Attribute | Column `status` of `opportunities` |
| `rejection_reason` | `text` (TEXT) | YES | — | Attribute | Column `rejection_reason` of `opportunities` |
| `approved_by_admin_id` | `uuid` (UUID) | YES | — | FK | Column `approved_by_admin_id` of `opportunities` |
| `approved_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | — | Attribute | Column `approved_at` of `opportunities` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `opportunities` |
| `updated_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `updated_at` of `opportunities` |


### 3.23 PROFILE_DIRECTORY_VIEW (`profile_directory_view`)

- **Chen Classification:** Derived View
- **Functional Module:** Module A: User & Identity Management
- **Physical Storage Type:** PostgreSQL View
- **Foreign Key Relationships:** None (Independent / Root Entity)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | YES | — | **PK** | Column `id` of `profile_directory_view` |
| `full_name` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `full_name` of `profile_directory_view` |
| `role` | `USER-DEFINED` (USER_ROLE) | YES | — | Attribute | Column `role` of `profile_directory_view` |
| `headline` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `headline` of `profile_directory_view` |
| `bio` | `text` (TEXT) | YES | — | Attribute | Column `bio` of `profile_directory_view` |
| `avatar_storage_path` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `avatar_storage_path` of `profile_directory_view` |
| `linkedin_url` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `linkedin_url` of `profile_directory_view` |
| `github_url` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `github_url` of `profile_directory_view` |
| `portfolio_url` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `portfolio_url` of `profile_directory_view` |
| `timezone` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `timezone` of `profile_directory_view` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | — | Attribute | Column `created_at` of `profile_directory_view` |
| `skills` | `json` (JSON) | YES | — | Attribute | Column `skills` of `profile_directory_view` |


### 3.24 PROFILE_SKILLS (`profile_skills`)

- **Chen Classification:** Associative Entity
- **Functional Module:** Module A: User & Identity Management
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `skill_id` $\rightarrow$ `skills.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `user_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `user_id` | `uuid` (UUID) | NO | — | **PK, FK** | Column `user_id` of `profile_skills` |
| `skill_id` | `uuid` (UUID) | NO | — | **PK, FK** | Column `skill_id` of `profile_skills` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `profile_skills` |


### 3.25 PROGRAMME_VERSIONS (`programme_versions`)

- **Chen Classification:** Weak Entity
- **Functional Module:** Module B: Academic Hierarchy & Enrollment
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `programme_id` $\rightarrow$ `academic_programmes.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `programme_versions` |
| `programme_id` | `uuid` (UUID) | NO | — | FK | Column `programme_id` of `programme_versions` |
| `version_label` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `version_label` of `programme_versions` |
| `effective_start_year` | `integer` (INT4) | NO | — | Attribute | Column `effective_start_year` of `programme_versions` |
| `effective_end_year` | `integer` (INT4) | YES | — | Attribute | Column `effective_end_year` of `programme_versions` |
| `total_credits_required` | `integer` (INT4) | NO | — | Attribute | Column `total_credits_required` of `programme_versions` |
| `is_current` | `boolean` (BOOL) | NO | `true` | Attribute | Column `is_current` of `programme_versions` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `programme_versions` |


### 3.26 REFERRAL_INTERNAL_NOTES (`referral_internal_notes`)

- **Chen Classification:** Weak Entity
- **Functional Module:** Module F: Careers & Job Management
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `author_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `referral_id` $\rightarrow$ `referral_requests.id` (ON DELETE CASCADE, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `referral_internal_notes` |
| `referral_id` | `uuid` (UUID) | NO | — | FK | Column `referral_id` of `referral_internal_notes` |
| `author_id` | `uuid` (UUID) | NO | — | FK | Column `author_id` of `referral_internal_notes` |
| `note_text` | `text` (TEXT) | NO | — | Attribute | Column `note_text` of `referral_internal_notes` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `referral_internal_notes` |


### 3.27 REFERRAL_REQUESTS (`referral_requests`)

- **Chen Classification:** Strong / Associative Entity
- **Functional Module:** Module F: Careers & Job Management
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `alumni_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `opportunity_id` $\rightarrow$ `opportunities.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `student_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `referral_requests` |
| `opportunity_id` | `uuid` (UUID) | NO | — | FK | Column `opportunity_id` of `referral_requests` |
| `student_id` | `uuid` (UUID) | NO | — | FK | Column `student_id` of `referral_requests` |
| `alumni_id` | `uuid` (UUID) | NO | — | FK | Column `alumni_id` of `referral_requests` |
| `resume_storage_path` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `resume_storage_path` of `referral_requests` |
| `statement_of_purpose` | `text` (TEXT) | NO | — | Attribute | Column `statement_of_purpose` of `referral_requests` |
| `status` | `USER-DEFINED` (REFERRAL_STATUS) | NO | `'REQUESTED'::referral_status` | Attribute | Column `status` of `referral_requests` |
| `public_response_note` | `text` (TEXT) | YES | — | Attribute | Column `public_response_note` of `referral_requests` |
| `responded_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | — | Attribute | Column `responded_at` of `referral_requests` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `referral_requests` |
| `updated_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `updated_at` of `referral_requests` |


### 3.28 REFERRAL_STATUS_HISTORY (`referral_status_history`)

- **Chen Classification:** Weak Entity
- **Functional Module:** Module F: Careers & Job Management
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `changed_by_user_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `referral_id` $\rightarrow$ `referral_requests.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `referral_status_history` |
| `referral_id` | `uuid` (UUID) | NO | — | FK | Column `referral_id` of `referral_status_history` |
| `previous_status` | `USER-DEFINED` (REFERRAL_STATUS) | YES | — | Attribute | Column `previous_status` of `referral_status_history` |
| `new_status` | `USER-DEFINED` (REFERRAL_STATUS) | NO | — | Attribute | Column `new_status` of `referral_status_history` |
| `changed_by_user_id` | `uuid` (UUID) | NO | — | FK | Column `changed_by_user_id` of `referral_status_history` |
| `notes` | `text` (TEXT) | YES | — | Attribute | Column `notes` of `referral_status_history` |
| `changed_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `changed_at` of `referral_status_history` |


### 3.29 REPORTS (`reports`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module G: Notifications & Admin Governance
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `reported_user_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `reporter_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `reports` |
| `reporter_id` | `uuid` (UUID) | NO | — | FK | Column `reporter_id` of `reports` |
| `reported_user_id` | `uuid` (UUID) | NO | — | FK | Column `reported_user_id` of `reports` |
| `reason` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `reason` of `reports` |
| `description` | `text` (TEXT) | NO | — | Attribute | Column `description` of `reports` |
| `evidence_url` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `evidence_url` of `reports` |
| `status` | `USER-DEFINED` (REPORT_STATUS) | NO | `'PENDING'::report_status` | Attribute | Column `status` of `reports` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `reports` |


### 3.30 ROLL_NUMBER_SEQUENCES (`roll_number_sequences`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module B: Academic Hierarchy & Enrollment
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `programme_id` $\rightarrow$ `academic_programmes.id` (ON DELETE CASCADE, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `roll_number_sequences` |
| `programme_id` | `uuid` (UUID) | NO | — | FK | Column `programme_id` of `roll_number_sequences` |
| `admission_year` | `integer` (INT4) | NO | — | Attribute | Column `admission_year` of `roll_number_sequences` |
| `prefix` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `prefix` of `roll_number_sequences` |
| `last_sequence` | `integer` (INT4) | NO | `0` | Attribute | Column `last_sequence` of `roll_number_sequences` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `roll_number_sequences` |
| `updated_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `updated_at` of `roll_number_sequences` |


### 3.31 SESSION_FEEDBACK (`session_feedback`)

- **Chen Classification:** Weak / Associative Entity
- **Functional Module:** Module E: Session Feedback
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `mentor_id` $\rightarrow$ `mentor_profiles.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `session_id` $\rightarrow$ `mentorship_sessions.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `student_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `session_feedback` |
| `session_id` | `uuid` (UUID) | NO | — | FK | Column `session_id` of `session_feedback` |
| `student_id` | `uuid` (UUID) | NO | — | FK | Column `student_id` of `session_feedback` |
| `mentor_id` | `uuid` (UUID) | NO | — | FK | Column `mentor_id` of `session_feedback` |
| `rating` | `integer` (INT4) | NO | — | Attribute | Column `rating` of `session_feedback` |
| `feedback_text` | `text` (TEXT) | YES | — | Attribute | Column `feedback_text` of `session_feedback` |
| `is_public` | `boolean` (BOOL) | NO | `false` | Attribute | Column `is_public` of `session_feedback` |
| `submitted_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `submitted_at` of `session_feedback` |
| `communication_rating` | `integer` (INT4) | YES | — | Attribute | Column `communication_rating` of `session_feedback` |
| `helpfulness_rating` | `integer` (INT4) | YES | — | Attribute | Column `helpfulness_rating` of `session_feedback` |
| `relevance_rating` | `integer` (INT4) | YES | — | Attribute | Column `relevance_rating` of `session_feedback` |
| `suggestions` | `text` (TEXT) | YES | — | Attribute | Column `suggestions` of `session_feedback` |
| `updated_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | `now()` | Attribute | Column `updated_at` of `session_feedback` |


### 3.32 SESSION_STATUS_HISTORY (`session_status_history`)

- **Chen Classification:** Weak Entity
- **Functional Module:** Module D: Mentorship System
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `changed_by_user_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `session_id` $\rightarrow$ `mentorship_sessions.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `session_status_history` |
| `session_id` | `uuid` (UUID) | NO | — | FK | Column `session_id` of `session_status_history` |
| `previous_status` | `USER-DEFINED` (SESSION_STATUS) | YES | — | Attribute | Column `previous_status` of `session_status_history` |
| `new_status` | `USER-DEFINED` (SESSION_STATUS) | NO | — | Attribute | Column `new_status` of `session_status_history` |
| `changed_by_user_id` | `uuid` (UUID) | NO | — | FK | Column `changed_by_user_id` of `session_status_history` |
| `reason` | `text` (TEXT) | YES | — | Attribute | Column `reason` of `session_status_history` |
| `changed_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `changed_at` of `session_status_history` |


### 3.33 SKILLS (`skills`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module A: User & Identity Management
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `domain_id` $\rightarrow$ `domains.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `skills` |
| `domain_id` | `uuid` (UUID) | NO | — | FK | Column `domain_id` of `skills` |
| `name` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `name` of `skills` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `skills` |


### 3.34 STUDENT_ENROLMENTS (`student_enrolments`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module B: Academic Hierarchy & Enrollment
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `cohort_id` $\rightarrow$ `academic_cohorts.programme_id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `cohort_id` $\rightarrow$ `academic_cohorts.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `cohort_id` $\rightarrow$ `academic_cohorts.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `programme_id` $\rightarrow$ `academic_programmes.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `programme_id` $\rightarrow$ `academic_cohorts.programme_id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `programme_id` $\rightarrow$ `academic_cohorts.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `user_id` $\rightarrow$ `users.id` (ON DELETE SET NULL, ON UPDATE NO ACTION)
  - `verified_by_admin_id` $\rightarrow$ `users.id` (ON DELETE SET NULL, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `student_enrolments` |
| `user_id` | `uuid` (UUID) | YES | — | FK | Column `user_id` of `student_enrolments` |
| `official_email` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `official_email` of `student_enrolments` |
| `roll_number` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `roll_number` of `student_enrolments` |
| `cohort_id` | `uuid` (UUID) | NO | — | FK | Column `cohort_id` of `student_enrolments` |
| `programme_id` | `uuid` (UUID) | NO | — | FK | Column `programme_id` of `student_enrolments` |
| `current_semester` | `integer` (INT4) | NO | — | Attribute | Column `current_semester` of `student_enrolments` |
| `enrolment_status` | `USER-DEFINED` (ENROLMENT_STATUS) | NO | `'ENROLLED'::enrolment_status` | Attribute | Column `enrolment_status` of `student_enrolments` |
| `is_institutionally_verified` | `boolean` (BOOL) | NO | `false` | Attribute | Column `is_institutionally_verified` of `student_enrolments` |
| `verified_by_admin_id` | `uuid` (UUID) | YES | — | FK | Column `verified_by_admin_id` of `student_enrolments` |
| `verified_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | — | Attribute | Column `verified_at` of `student_enrolments` |
| `start_date` | `date` (DATE) | NO | `CURRENT_DATE` | Attribute | Column `start_date` of `student_enrolments` |
| `end_date` | `date` (DATE) | YES | — | Attribute | Column `end_date` of `student_enrolments` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `student_enrolments` |
| `updated_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `updated_at` of `student_enrolments` |
| `verification_source` | `character varying` (VARCHAR()) | YES | `'ROSTER'::character varying` | Attribute | Column `verification_source` of `student_enrolments` |
| `verification_reason` | `text` (TEXT) | YES | — | Attribute | Column `verification_reason` of `student_enrolments` |


### 3.35 USER_BLOCKS (`user_blocks`)

- **Chen Classification:** Associative Entity
- **Functional Module:** Module C: Connections & Networking
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `blocked_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)
  - `blocker_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `user_blocks` |
| `blocker_id` | `uuid` (UUID) | NO | — | FK | Column `blocker_id` of `user_blocks` |
| `blocked_id` | `uuid` (UUID) | NO | — | FK | Column `blocked_id` of `user_blocks` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `user_blocks` |


### 3.36 USER_EMAILS (`user_emails`)

- **Chen Classification:** Weak Entity
- **Functional Module:** Module A: User & Identity Management
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:**
  - `user_id` $\rightarrow$ `users.id` (ON DELETE RESTRICT, ON UPDATE NO ACTION)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | `gen_random_uuid()` | **PK** | Column `id` of `user_emails` |
| `user_id` | `uuid` (UUID) | NO | — | FK | Column `user_id` of `user_emails` |
| `email` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `email` of `user_emails` |
| `is_institutional` | `boolean` (BOOL) | NO | `false` | Attribute | Column `is_institutional` of `user_emails` |
| `is_primary_login` | `boolean` (BOOL) | NO | `false` | Attribute | Column `is_primary_login` of `user_emails` |
| `verified_at` | `timestamp with time zone` (TIMESTAMPTZ) | YES | — | Attribute | Column `verified_at` of `user_emails` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `user_emails` |


### 3.37 USERS (`users`)

- **Chen Classification:** Strong Entity
- **Functional Module:** Module A: User & Identity Management
- **Physical Storage Type:** PostgreSQL Base Table
- **Foreign Key Relationships:** None (Independent / Root Entity)

**Attributes Table:**

| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `id` | `uuid` (UUID) | NO | — | **PK** | Column `id` of `users` |
| `role` | `USER-DEFINED` (USER_ROLE) | NO | — | Attribute | Column `role` of `users` |
| `account_status` | `USER-DEFINED` (ACCOUNT_STATUS) | NO | `'PENDING_EMAIL_VERIFICATION'::account_status` | Attribute | Column `account_status` of `users` |
| `full_name` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `full_name` of `users` |
| `email` | `character varying` (VARCHAR()) | NO | — | Attribute | Column `email` of `users` |
| `phone_number` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `phone_number` of `users` |
| `avatar_storage_path` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `avatar_storage_path` of `users` |
| `bio` | `text` (TEXT) | YES | — | Attribute | Column `bio` of `users` |
| `headline` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `headline` of `users` |
| `linkedin_url` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `linkedin_url` of `users` |
| `github_url` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `github_url` of `users` |
| `portfolio_url` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `portfolio_url` of `users` |
| `timezone` | `character varying` (VARCHAR()) | NO | `'Asia/Kolkata'::character varying` | Attribute | Column `timezone` of `users` |
| `directory_visibility_consent` | `boolean` (BOOL) | NO | `false` | Attribute | Column `directory_visibility_consent` of `users` |
| `contact_sharing_default` | `boolean` (BOOL) | NO | `false` | Attribute | Column `contact_sharing_default` of `users` |
| `is_active` | `boolean` (BOOL) | NO | `false` | Attribute | Column `is_active` of `users` |
| `created_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `created_at` of `users` |
| `updated_at` | `timestamp with time zone` (TIMESTAMPTZ) | NO | `now()` | Attribute | Column `updated_at` of `users` |
| `current_city` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `current_city` of `users` |
| `location_visibility_consent` | `boolean` (BOOL) | YES | `true` | Attribute | Column `location_visibility_consent` of `users` |
| `company` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `company` of `users` |
| `degree` | `character varying` (VARCHAR()) | YES | — | Attribute | Column `degree` of `users` |
| `projects` | `text` (TEXT) | YES | — | Attribute | Column `projects` of `users` |
| `experience` | `text` (TEXT) | YES | — | Attribute | Column `experience` of `users` |
| `achievements` | `text` (TEXT) | YES | — | Attribute | Column `achievements` of `users` |
| `mentorship_interests` | `text` (TEXT) | YES | — | Attribute | Column `mentorship_interests` of `users` |

