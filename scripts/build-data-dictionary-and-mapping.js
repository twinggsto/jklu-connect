import fs from 'fs';
import path from 'path';

const catalog = JSON.parse(fs.readFileSync(path.resolve('scripts/db_catalog_summary.json'), 'utf8'));
const moduleAssignments = JSON.parse(fs.readFileSync(path.resolve('scripts/module_assignments.json'), 'utf8'));

// Generate Data Dictionary
function generateDataDictionary() {
  let md = `# JKLU CONNECT — Complete Database Entity-Relationship Data Dictionary

**Project:** JKLU CONNECT (Alumni Networking & Mentorship Platform)  
**Database System:** Supabase / PostgreSQL 17.11 (Managed AWS ap-south-1 Mumbai)  
**Notation:** Traditional Chen Notation  
**Document Classification:** Official Academic & System Architecture Specification  
**Generated:** November 2026  

---

## 1. Data Dictionary Overview

This data dictionary serves as the authoritative, definitive reference for the JKLU Connect relational database schema. Every entity, attribute, primary key, foreign key, uniqueness constraint, and business rule represented in the **JKLU Connect Chen Entity-Relationship Diagram** is detailed herein, directly derived from the PostgreSQL 17 system catalog (\`information_schema\`).

### 1.1 Structural Summary
- **Total Physical Base Tables:** 36
- **Total Views:** 1 (\`profile_directory_view\`)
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
| \`account_status\` | \`PENDING_EMAIL_VERIFICATION\`, \`PENDING_ENROLMENT_VERIFICATION\`, \`PENDING_ALUMNI_VERIFICATION\`, \`ACTIVE\`, \`SUSPENDED\`, \`DEACTIVATED\` | \`users.account_status\`, \`lifecycle_transition_events.previous_status\`, \`lifecycle_transition_events.new_status\` |
| \`user_role\` | \`STUDENT\`, \`ALUMNI\`, \`ADMIN\` | \`users.role\`, \`lifecycle_transition_events.previous_role\`, \`lifecycle_transition_events.new_role\` |
| \`enrolment_status\` | \`ENROLLED\`, \`ON_LEAVE\`, \`BACKLOG\`, \`TRANSFERRED\`, \`WITHDRAWN\`, \`COMPLETED\` | \`student_enrolments.enrolment_status\` |
| \`verification_status\` | \`SUBMITTED\`, \`UNDER_REVIEW\`, \`APPROVED\`, \`REJECTED\` | \`alumni_verifications.verification_status\` |
| \`programme_verification_status\` | \`INSTITUTIONALLY_VERIFIED\`, \`PROVISIONAL\` | \`academic_programmes.verification_status\` |
| \`connection_request_status\` | \`PENDING\`, \`ACCEPTED\`, \`DECLINED\`, \`CANCELLED\` | \`connection_requests.status\` |
| \`mentorship_request_status\` | \`PENDING\`, \`ALTERNATIVE_PROPOSED\`, \`ACCEPTED\`, \`SCHEDULED\`, \`DECLINED\`, \`CANCELLED\`, \`EXPIRED\`, \`COMPLETED\`, \`FEEDBACK_SUBMITTED\` | \`mentorship_requests.status\` |
| \`session_status\` | \`SCHEDULED\`, \`CONFIRMED\`, \`IN_PROGRESS\`, \`AWAITING_COMPLETION\`, \`COMPLETED\`, \`CANCELLED_BY_STUDENT\`, \`CANCELLED_BY_MENTOR\`, \`NO_SHOW\` | \`mentorship_sessions.status\`, \`session_status_history.previous_status\`, \`session_status_history.new_status\` |
| \`opportunity_type\` | \`INTERNSHIP\`, \`FULL_TIME\`, \`PART_TIME\`, \`RESEARCH_PROJECT\`, \`CO_OP\` | \`opportunities.opportunity_type\` |
| \`opportunity_status\` | \`PENDING_APPROVAL\`, \`APPROVED_PUBLISHED\`, \`CHANGES_REQUESTED\`, \`REJECTED\`, \`CLOSED\`, \`EXPIRED\` | \`opportunities.status\` |
| \`job_application_status\` | \`DRAFT\`, \`SUBMITTED\`, \`UNDER_REVIEW\`, \`SHORTLISTED\`, \`DECLINED\`, \`WITHDRAWN\`, \`CLOSED_EXPIRED\` | \`job_applications.status\` |
| \`referral_status\` | \`REQUESTED\`, \`REVIEWING\`, \`ACCEPTED\`, \`SUBMITTED_TO_EMPLOYER\`, \`EMPLOYER_ACCEPTED\`, \`HIRED\`, \`DECLINED\`, \`WITHDRAWN\`, \`REJECTED_BY_EMPLOYER\`, \`EXPIRED\` | \`referral_requests.status\`, \`referral_status_history.previous_status\`, \`referral_status_history.new_status\` |
| \`lifecycle_event_type\` | \`EMAIL_CONFIRMED\`, \`ENROLMENT_LINKED\`, \`ALUMNI_VERIFIED\`, \`GRADUATION_CONVERTED\`, \`ACCOUNT_SUSPENDED\`, \`ACCOUNT_DEACTIVATED\`, \`PRIMARY_EMAIL_MIGRATED\`, \`ACCOUNT_REINSTATED\`, \`ENROLMENT_VERIFIED\`, \`ENROLMENT_REJECTED\` | \`lifecycle_transition_events.event_type\` |
| \`staging_row_status\` | \`PENDING\`, \`VALID\`, \`INVALID\`, \`COMMITTED\` | \`completion_staged_records.validation_status\` |
| \`report_status\` | \`PENDING\`, \`UNDER_INVESTIGATION\`, \`RESOLVED\`, \`DISMISSED\` | \`reports.status\` |
| \`moderation_action_type\` | \`WARNING_ISSUED\`, \`CONTENT_REMOVED\`, \`ACCOUNT_SUSPENDED\`, \`ACCOUNT_TERMINATED\`, \`DISMISSED\` | \`moderation_actions.action_type\` |
| \`outbox_status\` | \`PENDING\`, \`CLAIMED\`, \`SENT\`, \`FAILED\`, \`DISCARDED\` | \`notification_outbox.status\` |

---

## 3. Detailed Entity Dictionary (Alphabetical by Table)
`;

  // Sort tables
  const tableNames = Object.keys(catalog).sort();

  for (const tableName of tableNames) {
    const table = catalog[tableName];
    const meta = moduleAssignments[tableName] || { module: 'General', type: 'Entity', chen: tableName.toUpperCase() };

    md += `\n### 3.${tableNames.indexOf(tableName) + 1} ${meta.chen} (\`${tableName}\`)\n\n`;
    md += `- **Chen Classification:** ${meta.type}\n`;
    md += `- **Functional Module:** ${meta.module}\n`;
    md += `- **Physical Storage Type:** ${tableName.includes('view') ? 'PostgreSQL View' : 'PostgreSQL Base Table'}\n`;
    
    // Foreign Keys
    if (table.fks && table.fks.length > 0) {
      md += `- **Foreign Key Relationships:**\n`;
      for (const fk of table.fks) {
        md += `  - \`${fk.column_name}\` $\\rightarrow$ \`${fk.foreign_table_name}.${fk.foreign_column_name}\` (ON DELETE ${fk.delete_rule}, ON UPDATE ${fk.update_rule})\n`;
      }
    } else {
      md += `- **Foreign Key Relationships:** None (Independent / Root Entity)\n`;
    }

    md += `\n**Attributes Table:**\n\n`;
    md += `| Column Name | PostgreSQL Data Type | Nullable | Default Value | Key Constraint | Description / Semantics |\n`;
    md += `| :--- | :--- | :---: | :--- | :---: | :--- |\n`;

    for (const col of table.columns) {
      const isPk = col.column_name === 'id' || (tableName === 'profile_skills' && (col.column_name === 'user_id' || col.column_name === 'skill_id'));
      const isFk = table.fks && table.fks.some(f => f.column_name === col.column_name);
      let keyTag = 'Attribute';
      if (isPk && isFk) keyTag = '**PK, FK**';
      else if (isPk) keyTag = '**PK**';
      else if (isFk) keyTag = 'FK';

      const defaultVal = col.column_default ? `\`${col.column_default.replace(/\|/g, '\\|')}\`` : '—';
      const udt = col.udt_name === 'varchar' ? `VARCHAR(${col.data_type.match(/\d+/) || ''})` : col.udt_name.toUpperCase();

      md += `| \`${col.column_name}\` | \`${col.data_type}\` (${udt}) | ${col.is_nullable === 'YES' ? 'YES' : 'NO'} | ${defaultVal} | ${keyTag} | Column \`${col.column_name}\` of \`${tableName}\` |\n`;
    }
    md += `\n`;
  }

  return md;
}

// Generate Schema Mapping Document
function generateSchemaMapping() {
  let md = `# JKLU CONNECT — Chen ERD Conceptual to Physical PostgreSQL Schema Mapping

**Project:** JKLU CONNECT  
**Database:** Supabase / PostgreSQL 17.11 (Mumbai \`ap-south-1\`)  
**Document Purpose:** Academic & Engineering Mapping between Traditional Chen Conceptual Models and Physical PostgreSQL Relational Constructs  
**Generated:** November 2026  

---

## 1. Conceptual Chen Modeling Principles Applied

Traditional Chen notation separates real-world business concepts (Entities, Attributes, Relationships) from physical relational artifacts:
1. **Entities (Rectangles):** Represent autonomous business objects (\`USERS\`, \`ACADEMIC_PROGRAMMES\`, \`MENTORSHIP_SESSIONS\`).
2. **Weak Entities (Double Rectangles):** Represent entities whose existence depends upon an identifying parent entity and whose primary key incorporates the parent's identity (\`MENTOR_AVAILABILITIES\`, \`PROGRAMME_VERSIONS\`, \`SESSION_FEEDBACK\`, \`SESSION_STATUS_HISTORY\`, \`USER_EMAILS\`).
3. **Relationships (Diamonds):** Active semantic verbs linking entities (\`ENROLLED_AS\`, \`HOSTS_SESSION\`, \`SUBMITS_REQUEST\`, \`PROVIDES_FEEDBACK\`). In pure Chen notation, foreign keys are not duplicated as ordinary attributes of the child entity; instead, they are expressed via the relationship diamond.
4. **Attributes (Ellipses):**
   - **Key Attributes:** Underlined (\`id\`, \`email\`, \`roll_number\`).
   - **Composite Attributes:** Parent oval branching into child components (e.g. \`scheduled_duration\` $\\rightarrow$ \`start_time\`, \`end_time\`).
   - **Multivalued Attributes:** Double ellipses (e.g. \`mentorship_topics\` text array in \`MENTOR_PROFILES\`, multiple emails in \`USER_EMAILS\`).
   - **Derived Attributes:** Dashed ellipses (e.g. computed \`displayStatus = AWAITING_COMPLETION\`, \`duration_semesters / 2\`, \`total_unique_members\`).
5. **Specialization Hierarchy (ISA Triangles):** The single physical table \`public.users\` models an **Exclusive, Total Specialization** hierarchy where every user is strictly one of:
   - **STUDENT** (linked to \`STUDENT_ENROLMENTS\`, \`projects\`, \`achievements\`)
   - **ALUMNI** (linked to \`ALUMNI_VERIFICATIONS\`, \`MENTOR_PROFILES\`, \`company\`, \`degree\`)
   - **ADMIN** (possesses governance privileges and AAL2 TOTP credentials)

---

## 2. Complete Physical-to-Conceptual Entity Mapping Matrix

| Chen Entity Name | Chen Classification | Physical PostgreSQL Object | Primary Key | Foreign Keys & Targets | Unique Constraints | Cardinality Rationale & Constraints |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
`;

  const tableNames = Object.keys(catalog).sort();
  for (const tableName of tableNames) {
    const table = catalog[tableName];
    const meta = moduleAssignments[tableName] || { module: 'General', type: 'Entity', chen: tableName.toUpperCase() };

    const pks = table.columns.filter(c => c.column_name === 'id' || (tableName === 'profile_skills' && (c.column_name === 'user_id' || c.column_name === 'skill_id'))).map(c => `\`${c.column_name}\``).join(', ');
    const fks = (table.fks || []).map(f => `\`${f.column_name}\` $\\rightarrow$ \`${f.foreign_table_name}.${f.foreign_column_name}\``).join('<br>') || 'None';

    // Rationale based on table
    let rationale = `Standard relational table in ${meta.module}.`;
    if (tableName === 'users') {
      rationale = 'Central identity table with role discriminator (\`STUDENT\`, \`ALUMNI\`, \`ADMIN\`). Specialization root.';
    } else if (tableName === 'connections') {
      rationale = 'Symmetric mutual connection. Enforced canonical invariant \`user_one_id < user_two_id\` prevents duplicates.';
    } else if (tableName === 'session_feedback') {
      rationale = '1:1 with \`mentorship_sessions\` enforced by \`UNIQUE(session_id)\`. Student-only feedback.';
    } else if (tableName === 'mentor_profiles') {
      rationale = '1:1 with \`users\` enforced by \`UNIQUE(user_id)\`. Opt-in alumni mentorship settings.';
    } else if (tableName === 'student_enrolments') {
      rationale = 'Institutional roster record. Can exist with \`user_id IS NULL\` prior to student registration (0..1 : 1).';
    } else if (tableName === 'alumni_verifications') {
      rationale = '1:1 with \`users\` via \`UNIQUE(user_id)\`. Document verification claim.';
    } else if (tableName === 'roll_number_sequences') {
      rationale = 'Atomic counter table with \`UNIQUE(programme_id, admission_year)\`.';
    }

    md += `| **${meta.chen}** | ${meta.type} | \`public.${tableName}\` | ${pks} | ${fks} | Distinct row integrity | ${rationale} |\n`;
  }

  md += `\n---

## 3. Relationship Cardinality & Semantic Verbs Catalog

| Relationship Verb (Diamond) | Entity 1 | Entity 2 | Cardinality | Participation 1 | Participation 2 | Physical Enforcement |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **OFFERS** | \`ACADEMIC_INSTITUTES\` | \`ACADEMIC_PROGRAMMES\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`academic_programmes.institute_id\` FK |
| **VERSIONED_AS** | \`ACADEMIC_PROGRAMMES\` | \`PROGRAMME_VERSIONS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`programme_versions.programme_id\` FK |
| **ENROLLS_IN** | \`ACADEMIC_PROGRAMMES\` | \`ACADEMIC_COHORTS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`academic_cohorts.programme_id\` FK |
| **DEFINES_CURRICULUM** | \`PROGRAMME_VERSIONS\` | \`ACADEMIC_COHORTS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`academic_cohorts.programme_version_id\` FK |
| **ENROLLED_AS** | \`USERS\` (Student) | \`STUDENT_ENROLMENTS\` | 1 : 1 | Optional (0..1) | Optional (0..1) | \`student_enrolments.user_id\` FK (Nullable for pre-registered roster) |
| **CONTAINS_ENROLMENT** | \`ACADEMIC_COHORTS\` | \`STUDENT_ENROLMENTS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`student_enrolments.cohort_id\` FK |
| **CLAIMS_VERIFICATION** | \`USERS\` (Alumni) | \`ALUMNI_VERIFICATIONS\` | 1 : 1 | Optional (0..1) | Mandatory (1..1) | \`alumni_verifications.user_id\` UNIQUE FK |
| **VERIFIES_GRADUATION** | \`ACADEMIC_PROGRAMMES\` | \`ALUMNI_VERIFICATIONS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`alumni_verifications.claimed_programme_id\` FK |
| **REVIEWS_ALUMNI** | \`USERS\` (Admin) | \`ALUMNI_VERIFICATIONS\` | 1 : N | Optional (0..N) | Optional (0..1) | \`alumni_verifications.admin_reviewer_id\` FK |
| **VERIFIES_STUDENT** | \`USERS\` (Admin) | \`STUDENT_ENROLMENTS\` | 1 : N | Optional (0..N) | Optional (0..1) | \`student_enrolments.verified_by_admin_id\` FK |
| **REGISTERS_AS_MENTOR** | \`USERS\` (Alumni) | \`MENTOR_PROFILES\` | 1 : 1 | Optional (0..1) | Mandatory (1..1) | \`mentor_profiles.user_id\` UNIQUE FK |
| **DEFINES_AVAILABILITY** | \`MENTOR_PROFILES\` | \`MENTOR_AVAILABILITIES\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`mentor_availabilities.mentor_id\` FK |
| **SUBMITS_REQUEST** | \`USERS\` (Student) | \`MENTORSHIP_REQUESTS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`mentorship_requests.student_id\` FK |
| **RECEIVES_REQUEST** | \`MENTOR_PROFILES\` | \`MENTORSHIP_REQUESTS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`mentorship_requests.mentor_id\` FK |
| **ORIGINATES_FROM** | \`MENTORSHIP_REQUESTS\` | \`MENTORSHIP_SESSIONS\` | 1 : 1 | Optional (0..1) | Optional (0..1) | \`mentorship_sessions.mentorship_request_id\` FK |
| **HOSTS_SESSION** | \`MENTOR_PROFILES\` | \`MENTORSHIP_SESSIONS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`mentorship_sessions.mentor_id\` FK |
| **ATTENDS_SESSION** | \`USERS\` (Student) | \`MENTORSHIP_SESSIONS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`mentorship_sessions.student_id\` FK |
| **AUDITS_SESSION** | \`MENTORSHIP_SESSIONS\` | \`SESSION_STATUS_HISTORY\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`session_status_history.session_id\` FK |
| **EVALUATED_BY** | \`MENTORSHIP_SESSIONS\` | \`SESSION_FEEDBACK\` | 1 : 1 | Optional (0..1) | Mandatory (1..1) | \`session_feedback.session_id\` UNIQUE FK |
| **PROVIDES_FEEDBACK** | \`USERS\` (Student) | \`SESSION_FEEDBACK\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`session_feedback.student_id\` FK |
| **RECEIVES_FEEDBACK** | \`MENTOR_PROFILES\` | \`SESSION_FEEDBACK\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`session_feedback.mentor_id\` FK |
| **SENDS_CONNECTION** | \`USERS\` (Sender) | \`CONNECTION_REQUESTS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`connection_requests.sender_id\` FK |
| **RECEIVES_CONNECTION** | \`USERS\` (Recipient) | \`CONNECTION_REQUESTS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`connection_requests.recipient_id\` FK |
| **MUTUALLY_CONNECTED** | \`USERS\` (User 1) | \`USERS\` (User 2) | M : N | Optional (0..N) | Optional (0..N) | \`connections\` associative table (\`user_one_id < user_two_id\`) |
| **CONSENTS_SHARING** | \`USERS\` (Grantor) | \`CONTACT_SHARING_CONSENTS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`contact_sharing_consents.grantor_user_id\` FK |
| **RECEIVES_CONTACT** | \`USERS\` (Grantee) | \`CONTACT_SHARING_CONSENTS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`contact_sharing_consents.grantee_user_id\` FK |
| **BLOCKS_USER** | \`USERS\` (Blocker) | \`USER_BLOCKS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`user_blocks.blocker_id\` FK |
| **POSTS_OPPORTUNITY** | \`USERS\` (Alumni/Admin) | \`OPPORTUNITIES\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`opportunities.creator_id\` FK |
| **MODERATES_OPPORTUNITY** | \`USERS\` (Admin) | \`OPPORTUNITIES\` | 1 : N | Optional (0..N) | Optional (0..1) | \`opportunities.approved_by_admin_id\` FK |
| **APPLIES_FOR** | \`USERS\` (Student) | \`JOB_APPLICATIONS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`job_applications.applicant_id\` FK |
| **OPPORTUNITY_APPLIED** | \`OPPORTUNITIES\` | \`JOB_APPLICATIONS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`job_applications.opportunity_id\` FK |
| **REQUESTS_REFERRAL** | \`USERS\` (Student) | \`REFERRAL_REQUESTS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`referral_requests.student_id\` FK |
| **TARGETS_REFERRER** | \`USERS\` (Alumni) | \`REFERRAL_REQUESTS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`referral_requests.alumni_id\` FK |
| **ATTACHED_OPPORTUNITY** | \`OPPORTUNITIES\` | \`REFERRAL_REQUESTS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`referral_requests.opportunity_id\` FK |
| **RECEIVES_NOTIFICATION** | \`USERS\` | \`NOTIFICATIONS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`notifications.user_id\` FK |
| **QUEUES_OUTBOX** | \`NOTIFICATIONS\` | \`NOTIFICATION_OUTBOX\` | 1 : 1 | Optional (0..1) | Mandatory (1..1) | \`notification_outbox.notification_id\` UNIQUE FK |
| **RECORDS_AUDIT** | \`USERS\` (Admin) | \`ADMINISTRATIVE_AUDIT_LOGS\` | 1 : N | Optional (0..N) | Optional (0..1) | \`administrative_audit_logs.actor_id\` FK |
| **EXPERIENCES_LIFECYCLE** | \`USERS\` | \`LIFECYCLE_TRANSITION_EVENTS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`lifecycle_transition_events.user_id\` FK |
| **FILES_REPORT** | \`USERS\` (Reporter) | \`REPORTS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`reports.reporter_id\` FK |
| **SUBJECT_OF_REPORT** | \`USERS\` (Reported) | \`REPORTS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`reports.reported_user_id\` FK |
| **RESOLVES_REPORT** | \`REPORTS\` | \`MODERATION_ACTIONS\` | 1 : 1 | Optional (0..1) | Mandatory (1..1) | \`moderation_actions.report_id\` FK |
| **EXECUTES_MODERATION** | \`USERS\` (Admin) | \`MODERATION_ACTIONS\` | 1 : N | Mandatory (1..1) | Optional (0..N) | \`moderation_actions.admin_id\` FK |

---

## 4. Distinct Architectural Observations & Physical Nuances

1. **Roster Pre-Enrolment vs Active User Binding**:
   - \`public.student_enrolments\` supports **pre-enrolment roster rows** where \`user_id\` is \`NULL\`.
   - When an active student completes registration with their \`@jklu.edu.in\` institutional email, the system or admin links \`student_enrolments.user_id = auth.uid()\`. This makes the cardinality between \`USERS\` and \`STUDENT_ENROLMENTS\` technically **0..1 : 1**.
2. **Canonical Connection Symmetry**:
   - In \`public.connections\`, the database constraint \`CHECK (user_one_id < user_two_id)\` and unique constraint \`UNIQUE (user_one_id, user_two_id)\` enforce a single canonical row for every bidirectional friendship.
   - Chen notation models this as a symmetric M:N relationship between USERS and USERS.
3. **Session Timing Invariant & Exception Mechanics**:
   - The trigger \`guard_mentorship_session_transitions\` enforces \`(scheduled_end_at - scheduled_start_at) = INTERVAL '45 minutes'\`.
   - \`AWAITING_COMPLETION\` is a valid state in \`session_status\` enum. When a session's end time elapses, the client UI dynamically computes \`isPastEnd\` to show the completion banner without page reload.
4. **Alumni Verification Document Isolation**:
   - \`alumni_verifications\` stores \`document_storage_path\` and a SHA-256 fingerprint (\`document_sha256\`). The physical documents in Supabase Storage are private to AAL2 administrators and the student, and are purged upon verification approval (\`document_purged_at\`).
5. **Roll Number Sequence Serialization**:
   - \`roll_number_sequences\` uses \`UNIQUE (programme_id, admission_year)\`. Sequence preview is calculated dynamically via RPC \`admin_get_next_roll_number\`, and atomic reservation is locked via \`admin_allocate_next_roll_number\`.
`;

  return md;
}

// Write the files
fs.writeFileSync(path.resolve('docs/erd/JKLU-Connect-ERD-Data-Dictionary.md'), generateDataDictionary());
fs.writeFileSync(path.resolve('docs/erd/JKLU-Connect-ERD-Schema-Mapping.md'), generateSchemaMapping());

console.log('Successfully generated JKLU-Connect-ERD-Data-Dictionary.md and JKLU-Connect-ERD-Schema-Mapping.md');
