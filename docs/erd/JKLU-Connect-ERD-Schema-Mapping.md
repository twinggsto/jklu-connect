# JKLU CONNECT — Chen ERD Conceptual to Physical PostgreSQL Schema Mapping

**Project:** JKLU CONNECT  
**Database:** Supabase / PostgreSQL 17.11 (Mumbai `ap-south-1`)  
**Document Purpose:** Academic & Engineering Mapping between Traditional Chen Conceptual Models and Physical PostgreSQL Relational Constructs  
**Generated:** November 2026  

---

## 1. Conceptual Chen Modeling Principles Applied

Traditional Chen notation separates real-world business concepts (Entities, Attributes, Relationships) from physical relational artifacts:
1. **Entities (Rectangles):** Represent autonomous business objects (`USERS`, `ACADEMIC_PROGRAMMES`, `MENTORSHIP_SESSIONS`).
2. **Weak Entities (Double Rectangles):** Represent entities whose existence depends upon an identifying parent entity and whose primary key incorporates the parent's identity (`MENTOR_AVAILABILITIES`, `PROGRAMME_VERSIONS`, `SESSION_FEEDBACK`, `SESSION_STATUS_HISTORY`, `USER_EMAILS`).
3. **Relationships (Diamonds):** Active semantic verbs linking entities (`ENROLLED_AS`, `HOSTS_SESSION`, `SUBMITS_REQUEST`, `PROVIDES_FEEDBACK`). In pure Chen notation, foreign keys are not duplicated as ordinary attributes of the child entity; instead, they are expressed via the relationship diamond.
4. **Attributes (Ellipses):**
   - **Key Attributes:** Underlined (`id`, `email`, `roll_number`).
   - **Composite Attributes:** Parent oval branching into child components (e.g. `scheduled_duration` $\rightarrow$ `start_time`, `end_time`).
   - **Multivalued Attributes:** Double ellipses (e.g. `mentorship_topics` text array in `MENTOR_PROFILES`, multiple emails in `USER_EMAILS`).
   - **Derived Attributes:** Dashed ellipses (e.g. computed `displayStatus = AWAITING_COMPLETION`, `duration_semesters / 2`, `total_unique_members`).
5. **Specialization Hierarchy (ISA Triangles):** The single physical table `public.users` models an **Exclusive, Total Specialization** hierarchy where every user is strictly one of:
   - **STUDENT** (linked to `STUDENT_ENROLMENTS`, `projects`, `achievements`)
   - **ALUMNI** (linked to `ALUMNI_VERIFICATIONS`, `MENTOR_PROFILES`, `company`, `degree`)
   - **ADMIN** (possesses governance privileges and AAL2 TOTP credentials)

---

## 2. Complete Physical-to-Conceptual Entity Mapping Matrix

| Chen Entity Name | Chen Classification | Physical PostgreSQL Object | Primary Key | Foreign Keys & Targets | Unique Constraints | Cardinality Rationale & Constraints |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **ACADEMIC_COHORTS** | Strong Entity | `public.academic_cohorts` | `id` | `programme_id` $\rightarrow$ `programme_versions.programme_id`<br>`programme_id` $\rightarrow$ `programme_versions.id`<br>`programme_version_id` $\rightarrow$ `programme_versions.id`<br>`programme_version_id` $\rightarrow$ `programme_versions.programme_id` | Distinct row integrity | Standard relational table in Module B: Academic Hierarchy & Enrollment. |
| **ACADEMIC_INSTITUTES** | Strong Entity | `public.academic_institutes` | `id` | None | Distinct row integrity | Standard relational table in Module B: Academic Hierarchy & Enrollment. |
| **ACADEMIC_PROGRAMMES** | Strong Entity | `public.academic_programmes` | `id` | `institute_id` $\rightarrow$ `academic_institutes.id` | Distinct row integrity | Standard relational table in Module B: Academic Hierarchy & Enrollment. |
| **ADMINISTRATIVE_AUDIT_LOGS** | Strong / Audit Entity | `public.administrative_audit_logs` | `id` | `actor_id` $\rightarrow$ `users.id` | Distinct row integrity | Standard relational table in Module G: Notifications & Admin Governance. |
| **ALUMNI_VERIFICATIONS** | Strong Entity | `public.alumni_verifications` | `id` | `admin_reviewer_id` $\rightarrow$ `users.id`<br>`claimed_programme_id` $\rightarrow$ `academic_programmes.id`<br>`user_id` $\rightarrow$ `users.id` | Distinct row integrity | 1:1 with `users` via `UNIQUE(user_id)`. Document verification claim. |
| **COMPLETION_IMPORT_BATCHES** | Strong Entity | `public.completion_import_batches` | `id` | `uploaded_by_admin_id` $\rightarrow$ `users.id` | Distinct row integrity | Standard relational table in Module B: Academic Hierarchy & Enrollment. |
| **COMPLETION_RECORDS** | Strong Entity | `public.completion_records` | `id` | `batch_id` $\rightarrow$ `completion_import_batches.id`<br>`enrolment_id` $\rightarrow$ `student_enrolments.id` | Distinct row integrity | Standard relational table in Module B: Academic Hierarchy & Enrollment. |
| **COMPLETION_STAGED_RECORDS** | Weak Entity | `public.completion_staged_records` | `id` | `batch_id` $\rightarrow$ `completion_import_batches.id` | Distinct row integrity | Standard relational table in Module B: Academic Hierarchy & Enrollment. |
| **CONNECTION_REQUESTS** | Strong Entity | `public.connection_requests` | `id` | `recipient_id` $\rightarrow$ `users.id`<br>`sender_id` $\rightarrow$ `users.id` | Distinct row integrity | Standard relational table in Module C: Connections & Networking. |
| **CONNECTIONS** | Associative Entity | `public.connections` | `id` | `user_one_id` $\rightarrow$ `users.id`<br>`user_two_id` $\rightarrow$ `users.id` | Distinct row integrity | Symmetric mutual connection. Enforced canonical invariant `user_one_id < user_two_id` prevents duplicates. |
| **CONTACT_SHARING_CONSENTS** | Associative Entity | `public.contact_sharing_consents` | `id` | `grantee_user_id` $\rightarrow$ `users.id`<br>`grantor_user_id` $\rightarrow$ `users.id` | Distinct row integrity | Standard relational table in Module C: Connections & Networking. |
| **DOMAINS** | Strong Entity | `public.domains` | `id` | None | Distinct row integrity | Standard relational table in Module A: User & Identity Management. |
| **JOB_APPLICATIONS** | Strong / Associative Entity | `public.job_applications` | `id` | `applicant_id` $\rightarrow$ `users.id`<br>`opportunity_id` $\rightarrow$ `opportunities.id`<br>`reviewer_id` $\rightarrow$ `users.id` | Distinct row integrity | Standard relational table in Module F: Careers & Job Management. |
| **LIFECYCLE_TRANSITION_EVENTS** | Strong / Audit Entity | `public.lifecycle_transition_events` | `id` | `actor_id` $\rightarrow$ `users.id`<br>`user_id` $\rightarrow$ `users.id` | Distinct row integrity | Standard relational table in Module G: Notifications & Admin Governance. |
| **MENTOR_AVAILABILITIES** | Weak Entity | `public.mentor_availabilities` | `id` | `mentor_id` $\rightarrow$ `mentor_profiles.id` | Distinct row integrity | Standard relational table in Module D: Mentorship System. |
| **MENTOR_PROFILES** | Strong Entity | `public.mentor_profiles` | `id` | `user_id` $\rightarrow$ `users.id` | Distinct row integrity | 1:1 with `users` enforced by `UNIQUE(user_id)`. Opt-in alumni mentorship settings. |
| **MENTORSHIP_REQUESTS** | Strong Entity | `public.mentorship_requests` | `id` | `mentor_id` $\rightarrow$ `mentor_profiles.id`<br>`student_id` $\rightarrow$ `users.id` | Distinct row integrity | Standard relational table in Module D: Mentorship System. |
| **MENTORSHIP_SESSIONS** | Strong Entity | `public.mentorship_sessions` | `id` | `cancelled_by_id` $\rightarrow$ `users.id`<br>`completed_by` $\rightarrow$ `users.id`<br>`mentor_id` $\rightarrow$ `mentor_profiles.id`<br>`mentorship_request_id` $\rightarrow$ `mentorship_requests.id`<br>`student_id` $\rightarrow$ `users.id` | Distinct row integrity | Standard relational table in Module D: Mentorship System. |
| **MODERATION_ACTIONS** | Strong / Audit Entity | `public.moderation_actions` | `id` | `admin_id` $\rightarrow$ `users.id`<br>`report_id` $\rightarrow$ `reports.id` | Distinct row integrity | Standard relational table in Module G: Notifications & Admin Governance. |
| **NOTIFICATION_OUTBOX** | Weak Entity | `public.notification_outbox` | `id` | `notification_id` $\rightarrow$ `notifications.id` | Distinct row integrity | Standard relational table in Module G: Notifications & Admin Governance. |
| **NOTIFICATIONS** | Strong Entity | `public.notifications` | `id` | `user_id` $\rightarrow$ `users.id` | Distinct row integrity | Standard relational table in Module G: Notifications & Admin Governance. |
| **OPPORTUNITIES** | Strong Entity | `public.opportunities` | `id` | `approved_by_admin_id` $\rightarrow$ `users.id`<br>`creator_id` $\rightarrow$ `users.id` | Distinct row integrity | Standard relational table in Module F: Careers & Job Management. |
| **PROFILE_DIRECTORY_VIEW** | Derived View | `public.profile_directory_view` | `id` | None | Distinct row integrity | Standard relational table in Module A: User & Identity Management. |
| **PROFILE_SKILLS** | Associative Entity | `public.profile_skills` | `user_id`, `skill_id` | `skill_id` $\rightarrow$ `skills.id`<br>`user_id` $\rightarrow$ `users.id` | Distinct row integrity | Standard relational table in Module A: User & Identity Management. |
| **PROGRAMME_VERSIONS** | Weak Entity | `public.programme_versions` | `id` | `programme_id` $\rightarrow$ `academic_programmes.id` | Distinct row integrity | Standard relational table in Module B: Academic Hierarchy & Enrollment. |
| **REFERRAL_INTERNAL_NOTES** | Weak Entity | `public.referral_internal_notes` | `id` | `author_id` $\rightarrow$ `users.id`<br>`referral_id` $\rightarrow$ `referral_requests.id` | Distinct row integrity | Standard relational table in Module F: Careers & Job Management. |
| **REFERRAL_REQUESTS** | Strong / Associative Entity | `public.referral_requests` | `id` | `alumni_id` $\rightarrow$ `users.id`<br>`opportunity_id` $\rightarrow$ `opportunities.id`<br>`student_id` $\rightarrow$ `users.id` | Distinct row integrity | Standard relational table in Module F: Careers & Job Management. |
| **REFERRAL_STATUS_HISTORY** | Weak Entity | `public.referral_status_history` | `id` | `changed_by_user_id` $\rightarrow$ `users.id`<br>`referral_id` $\rightarrow$ `referral_requests.id` | Distinct row integrity | Standard relational table in Module F: Careers & Job Management. |
| **REPORTS** | Strong Entity | `public.reports` | `id` | `reported_user_id` $\rightarrow$ `users.id`<br>`reporter_id` $\rightarrow$ `users.id` | Distinct row integrity | Standard relational table in Module G: Notifications & Admin Governance. |
| **ROLL_NUMBER_SEQUENCES** | Strong Entity | `public.roll_number_sequences` | `id` | `programme_id` $\rightarrow$ `academic_programmes.id` | Distinct row integrity | Atomic counter table with `UNIQUE(programme_id, admission_year)`. |
| **SESSION_FEEDBACK** | Weak / Associative Entity | `public.session_feedback` | `id` | `mentor_id` $\rightarrow$ `mentor_profiles.id`<br>`session_id` $\rightarrow$ `mentorship_sessions.id`<br>`student_id` $\rightarrow$ `users.id` | Distinct row integrity | 1:1 with `mentorship_sessions` enforced by `UNIQUE(session_id)`. Student-only feedback. |
| **SESSION_STATUS_HISTORY** | Weak Entity | `public.session_status_history` | `id` | `changed_by_user_id` $\rightarrow$ `users.id`<br>`session_id` $\rightarrow$ `mentorship_sessions.id` | Distinct row integrity | Standard relational table in Module D: Mentorship System. |
| **SKILLS** | Strong Entity | `public.skills` | `id` | `domain_id` $\rightarrow$ `domains.id` | Distinct row integrity | Standard relational table in Module A: User & Identity Management. |
| **STUDENT_ENROLMENTS** | Strong Entity | `public.student_enrolments` | `id` | `cohort_id` $\rightarrow$ `academic_cohorts.programme_id`<br>`cohort_id` $\rightarrow$ `academic_cohorts.id`<br>`cohort_id` $\rightarrow$ `academic_cohorts.id`<br>`programme_id` $\rightarrow$ `academic_programmes.id`<br>`programme_id` $\rightarrow$ `academic_cohorts.programme_id`<br>`programme_id` $\rightarrow$ `academic_cohorts.id`<br>`user_id` $\rightarrow$ `users.id`<br>`verified_by_admin_id` $\rightarrow$ `users.id` | Distinct row integrity | Institutional roster record. Can exist with `user_id IS NULL` prior to student registration (0..1 : 1). |
| **USER_BLOCKS** | Associative Entity | `public.user_blocks` | `id` | `blocked_id` $\rightarrow$ `users.id`<br>`blocker_id` $\rightarrow$ `users.id` | Distinct row integrity | Standard relational table in Module C: Connections & Networking. |
| **USER_EMAILS** | Weak Entity | `public.user_emails` | `id` | `user_id` $\rightarrow$ `users.id` | Distinct row integrity | Standard relational table in Module A: User & Identity Management. |
| **USERS** | Strong Entity | `public.users` | `id` | None | Distinct row integrity | Central identity table with role discriminator (`STUDENT`, `ALUMNI`, `ADMIN`). Specialization root. |

---

## 3. Relationship Cardinality & Semantic Verbs Catalog

| Relationship Verb (Diamond) | Entity 1 | Entity 2 | Cardinality | Participation 1 | Participation 2 | Physical Enforcement |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **OFFERS** | `ACADEMIC_INSTITUTES` | `ACADEMIC_PROGRAMMES` | 1 : N | Mandatory (1..1) | Optional (0..N) | `academic_programmes.institute_id` FK |
| **VERSIONED_AS** | `ACADEMIC_PROGRAMMES` | `PROGRAMME_VERSIONS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `programme_versions.programme_id` FK |
| **ENROLLS_IN** | `ACADEMIC_PROGRAMMES` | `ACADEMIC_COHORTS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `academic_cohorts.programme_id` FK |
| **DEFINES_CURRICULUM** | `PROGRAMME_VERSIONS` | `ACADEMIC_COHORTS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `academic_cohorts.programme_version_id` FK |
| **ENROLLED_AS** | `USERS` (Student) | `STUDENT_ENROLMENTS` | 1 : 1 | Optional (0..1) | Optional (0..1) | `student_enrolments.user_id` FK (Nullable for pre-registered roster) |
| **CONTAINS_ENROLMENT** | `ACADEMIC_COHORTS` | `STUDENT_ENROLMENTS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `student_enrolments.cohort_id` FK |
| **CLAIMS_VERIFICATION** | `USERS` (Alumni) | `ALUMNI_VERIFICATIONS` | 1 : 1 | Optional (0..1) | Mandatory (1..1) | `alumni_verifications.user_id` UNIQUE FK |
| **VERIFIES_GRADUATION** | `ACADEMIC_PROGRAMMES` | `ALUMNI_VERIFICATIONS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `alumni_verifications.claimed_programme_id` FK |
| **REVIEWS_ALUMNI** | `USERS` (Admin) | `ALUMNI_VERIFICATIONS` | 1 : N | Optional (0..N) | Optional (0..1) | `alumni_verifications.admin_reviewer_id` FK |
| **VERIFIES_STUDENT** | `USERS` (Admin) | `STUDENT_ENROLMENTS` | 1 : N | Optional (0..N) | Optional (0..1) | `student_enrolments.verified_by_admin_id` FK |
| **REGISTERS_AS_MENTOR** | `USERS` (Alumni) | `MENTOR_PROFILES` | 1 : 1 | Optional (0..1) | Mandatory (1..1) | `mentor_profiles.user_id` UNIQUE FK |
| **DEFINES_AVAILABILITY** | `MENTOR_PROFILES` | `MENTOR_AVAILABILITIES` | 1 : N | Mandatory (1..1) | Optional (0..N) | `mentor_availabilities.mentor_id` FK |
| **SUBMITS_REQUEST** | `USERS` (Student) | `MENTORSHIP_REQUESTS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `mentorship_requests.student_id` FK |
| **RECEIVES_REQUEST** | `MENTOR_PROFILES` | `MENTORSHIP_REQUESTS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `mentorship_requests.mentor_id` FK |
| **ORIGINATES_FROM** | `MENTORSHIP_REQUESTS` | `MENTORSHIP_SESSIONS` | 1 : 1 | Optional (0..1) | Optional (0..1) | `mentorship_sessions.mentorship_request_id` FK |
| **HOSTS_SESSION** | `MENTOR_PROFILES` | `MENTORSHIP_SESSIONS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `mentorship_sessions.mentor_id` FK |
| **ATTENDS_SESSION** | `USERS` (Student) | `MENTORSHIP_SESSIONS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `mentorship_sessions.student_id` FK |
| **AUDITS_SESSION** | `MENTORSHIP_SESSIONS` | `SESSION_STATUS_HISTORY` | 1 : N | Mandatory (1..1) | Optional (0..N) | `session_status_history.session_id` FK |
| **EVALUATED_BY** | `MENTORSHIP_SESSIONS` | `SESSION_FEEDBACK` | 1 : 1 | Optional (0..1) | Mandatory (1..1) | `session_feedback.session_id` UNIQUE FK |
| **PROVIDES_FEEDBACK** | `USERS` (Student) | `SESSION_FEEDBACK` | 1 : N | Mandatory (1..1) | Optional (0..N) | `session_feedback.student_id` FK |
| **RECEIVES_FEEDBACK** | `MENTOR_PROFILES` | `SESSION_FEEDBACK` | 1 : N | Mandatory (1..1) | Optional (0..N) | `session_feedback.mentor_id` FK |
| **SENDS_CONNECTION** | `USERS` (Sender) | `CONNECTION_REQUESTS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `connection_requests.sender_id` FK |
| **RECEIVES_CONNECTION** | `USERS` (Recipient) | `CONNECTION_REQUESTS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `connection_requests.recipient_id` FK |
| **MUTUALLY_CONNECTED** | `USERS` (User 1) | `USERS` (User 2) | M : N | Optional (0..N) | Optional (0..N) | `connections` associative table (`user_one_id < user_two_id`) |
| **CONSENTS_SHARING** | `USERS` (Grantor) | `CONTACT_SHARING_CONSENTS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `contact_sharing_consents.grantor_user_id` FK |
| **RECEIVES_CONTACT** | `USERS` (Grantee) | `CONTACT_SHARING_CONSENTS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `contact_sharing_consents.grantee_user_id` FK |
| **BLOCKS_USER** | `USERS` (Blocker) | `USER_BLOCKS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `user_blocks.blocker_id` FK |
| **POSTS_OPPORTUNITY** | `USERS` (Alumni/Admin) | `OPPORTUNITIES` | 1 : N | Mandatory (1..1) | Optional (0..N) | `opportunities.creator_id` FK |
| **MODERATES_OPPORTUNITY** | `USERS` (Admin) | `OPPORTUNITIES` | 1 : N | Optional (0..N) | Optional (0..1) | `opportunities.approved_by_admin_id` FK |
| **APPLIES_FOR** | `USERS` (Student) | `JOB_APPLICATIONS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `job_applications.applicant_id` FK |
| **OPPORTUNITY_APPLIED** | `OPPORTUNITIES` | `JOB_APPLICATIONS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `job_applications.opportunity_id` FK |
| **REQUESTS_REFERRAL** | `USERS` (Student) | `REFERRAL_REQUESTS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `referral_requests.student_id` FK |
| **TARGETS_REFERRER** | `USERS` (Alumni) | `REFERRAL_REQUESTS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `referral_requests.alumni_id` FK |
| **ATTACHED_OPPORTUNITY** | `OPPORTUNITIES` | `REFERRAL_REQUESTS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `referral_requests.opportunity_id` FK |
| **RECEIVES_NOTIFICATION** | `USERS` | `NOTIFICATIONS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `notifications.user_id` FK |
| **QUEUES_OUTBOX** | `NOTIFICATIONS` | `NOTIFICATION_OUTBOX` | 1 : 1 | Optional (0..1) | Mandatory (1..1) | `notification_outbox.notification_id` UNIQUE FK |
| **RECORDS_AUDIT** | `USERS` (Admin) | `ADMINISTRATIVE_AUDIT_LOGS` | 1 : N | Optional (0..N) | Optional (0..1) | `administrative_audit_logs.actor_id` FK |
| **EXPERIENCES_LIFECYCLE** | `USERS` | `LIFECYCLE_TRANSITION_EVENTS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `lifecycle_transition_events.user_id` FK |
| **FILES_REPORT** | `USERS` (Reporter) | `REPORTS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `reports.reporter_id` FK |
| **SUBJECT_OF_REPORT** | `USERS` (Reported) | `REPORTS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `reports.reported_user_id` FK |
| **RESOLVES_REPORT** | `REPORTS` | `MODERATION_ACTIONS` | 1 : 1 | Optional (0..1) | Mandatory (1..1) | `moderation_actions.report_id` FK |
| **EXECUTES_MODERATION** | `USERS` (Admin) | `MODERATION_ACTIONS` | 1 : N | Mandatory (1..1) | Optional (0..N) | `moderation_actions.admin_id` FK |

---

## 4. Distinct Architectural Observations & Physical Nuances

1. **Roster Pre-Enrolment vs Active User Binding**:
   - `public.student_enrolments` supports **pre-enrolment roster rows** where `user_id` is `NULL`.
   - When an active student completes registration with their `@jklu.edu.in` institutional email, the system or admin links `student_enrolments.user_id = auth.uid()`. This makes the cardinality between `USERS` and `STUDENT_ENROLMENTS` technically **0..1 : 1**.
2. **Canonical Connection Symmetry**:
   - In `public.connections`, the database constraint `CHECK (user_one_id < user_two_id)` and unique constraint `UNIQUE (user_one_id, user_two_id)` enforce a single canonical row for every bidirectional friendship.
   - Chen notation models this as a symmetric M:N relationship between USERS and USERS.
3. **Session Timing Invariant & Exception Mechanics**:
   - The trigger `guard_mentorship_session_transitions` enforces `(scheduled_end_at - scheduled_start_at) = INTERVAL '45 minutes'`.
   - `AWAITING_COMPLETION` is a valid state in `session_status` enum. When a session's end time elapses, the client UI dynamically computes `isPastEnd` to show the completion banner without page reload.
4. **Alumni Verification Document Isolation**:
   - `alumni_verifications` stores `document_storage_path` and a SHA-256 fingerprint (`document_sha256`). The physical documents in Supabase Storage are private to AAL2 administrators and the student, and are purged upon verification approval (`document_purged_at`).
5. **Roll Number Sequence Serialization**:
   - `roll_number_sequences` uses `UNIQUE (programme_id, admission_year)`. Sequence preview is calculated dynamically via RPC `admin_get_next_roll_number`, and atomic reservation is locked via `admin_allocate_next_roll_number`.
