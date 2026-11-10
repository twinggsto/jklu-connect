# PRODUCT REQUIREMENTS DOCUMENT (PRD) — PHASE 1 (FINAL SPECIFICATION)
# Project: JKLU CONNECT (Alumni Network, Mentorship & Career Platform)

**Document Status:** SUBMITTED FOR STAKEHOLDER APPROVAL  
**Document Version:** 1.2.1 (Quality Control Patch)  
**Last Updated:** November 2026  
**Author:** Principal Product Manager & Senior Software Architect  
**Approved By:** Pending Stakeholder Approval  
**Technical Baseline:** Phase 0 Technical Audit (Local Workspace: `Alumini`)  
**Target Release:** MVP v1.0  

---

## REVISION HISTORY

| Version | Date | Author | Summary of Changes | Approved By |
|---|---|---|---|---|
| 1.0.0 | 2026-11-08 | Lead Architect | Initial Draft based on Phase 0 Technical Audit. | Stakeholder Review |
| 1.1.0 | 2026-11-08 | Principal PM & Architect | Enforced student email restrictions, 15-minute mentorship buffers, per-job referral limits, and initial `FR-LIFECYCLE` transition framework. | Product Strategy Group |
| 1.2.0 | 2026-11-09 | Principal PM & Architect | Reconciled auth domain vs lifecycle sign-in; separated student email from active enrolment verification; added directory opt-in consent; detailed peer connections and career workflows; expanded academic programmes. | Architecture Review |
| 1.2.1 | 2026-11-09 | Principal PM & Architect | **Final Quality Control Patch:**<br>1. **Metadata Correction:** Document status updated to `SUBMITTED FOR STAKEHOLDER APPROVAL`; approver set to `Pending Stakeholder Approval`.<br>2. **100% Acceptance Coverage:** Added dedicated testable criteria for `FR-PROF-001`, `FR-MENT-006`, `FR-CAREER-003`, `FR-CONN-002`, `FR-CONN-004`, `FR-LIFE-005`, `FR-ADMIN-004`, and all remaining Must-have requirements.<br>3. **Programme Configuration Safety:** Introduced `INSTITUTIONALLY_VERIFIED` vs `PROVISIONAL` statuses in programme registry; restricted automatic conversion to verified programmes only.<br>4. **Referral Lifecycle Integrity:** Enforced active referral locking across `Requested`, `Reviewing`, `Accepted`, and `Submitted_To_Employer`; defined precise release conditions.<br>5. **Connection Blocking Refinement:** Removed messaging references; detailed multi-vector blocking (requests, contact fields, restricted views, workflow outreach).<br>6. **Job Application State Machine:** Specified full application lifecycle (`Draft`, `Submitted`, `Under_Review`, `Shortlisted`, `Declined`, `Withdrawn`, `Closed_Expired`), duplicate prevention, and withdrawal rules.<br>7. **Graduation Batch Correction:** Established pre-commit transactional rollback and non-destructive post-commit corrective demotion workflows preserving historical records. | Pending Stakeholder Approval |

---

## 1. RESEARCH, POSITIONING & CONTEXT

### 1.1 Project Context & University Scope
**JKLU CONNECT** is an independent, workflow-centric alumni networking, verified mentorship, and career collaboration platform designed for students, alumni, and administrators of JK Lakshmipat University (Jaipur). It unifies the university's three academic constituent institutes:
- **IET** — Institute of Engineering & Technology ([B.Tech Programme Reference](https://jklu.edu.in/programme/btech))
- **IOD** — Institute of Design ([B.Des Programme Reference](https://jklu.edu.in/programme/bdes))
- **IM** — Institute of Management ([BBA Programme Reference](https://jklu.edu.in/programme/bba) | [BBA Honours Reference](https://jklu.edu.in/programme/bba-honours))

### 1.2 Research Integrity & Evidentiary Standard
To maintain institutional and product integrity, this specification distinguishes between four levels of information:
1. **Verified Public Facts:** Publicly documented information, including official JKLU programme structures, degrees awarded, and public capabilities of the existing portal (`alumni.jklu.edu.in`).
2. **Internal Project Observations:** Empirical findings from the completed Phase 0 technical audit of the local codebase (e.g., client-side mock storage, lack of password verification, CSS contrast ratios).
3. **Product Hypotheses:** Assumptions regarding user behavior (e.g., that verified identity badges and 15-minute recovery buffers will increase mentor responsiveness).
4. **Assumptions Awaiting Institutional Validation:** Operational policies requiring confirmation from university authorities (e.g., IT policy on post-graduation institutional email deactivation schedules).

*Correction Notice:* Informal observations (such as anecdotal student feedback of low cold outreach reply rates on external networks) are treated strictly as qualitative product hypotheses, not verified institutional statistics.

### 1.3 Objective Product Positioning
The official university alumni portal (`alumni.jklu.edu.in`) serves broad institutional functions (directory, events, news, galleries). JKLU CONNECT does not claim the official portal is deficient. Rather, JKLU CONNECT is positioned as an **academic, workflow-first companion** optimized for:
- Two-tier institutional vetting and enrolment validation.
- Conflict-free, buffered calendar scheduling with interval validation.
- Formal distinction between direct applications and internal employee referrals.
- Zero-exposure contact privacy with field-level consent.
- Automated student-to-alumni lifecycle progression without account abandonment.

---

## 2. PRODUCT VISION AND POSITIONING

### 2.1 Vision Statement
> *"To cultivate an enduring, high-trust digital ecosystem that bridges academic learning and industrial leadership across JK Lakshmipat University, turning alumni goodwill into tangible student mentorship, career opportunities, and lifelong institutional solidarity."*

### 2.2 Core Promise
> **Match • Mentor • Grow**  
> *Discover the right people. Build trusted connections. Turn conversations into opportunities.*

---

## 3. PROBLEM STATEMENT & ILLUSTRATIVE USER PERSONAS

*(Note: The following personas represent illustrative behavioral archetypes derived from academic capstone scoping. They will be validated through structured stakeholder interviews during pilot evaluation.)*

### Persona 1: Priya Sharma (Current 4th Year B.Tech Student, IET)
- **Role:** Illustrative Student Persona.
- **Context:** Final-year Computer Science student preparing for academic completion and software industry placement.
- **Primary Need:** Filter verified alumni by domain, request an internal referral for an entry-level software role, book a 45-minute portfolio review, and preserve her network after graduating.

### Persona 2: Rohit Singhania (Alumnus, Class of 2022, Institute of Management)
- **Role:** Illustrative Alumnus Persona.
- **Context:** Senior Product Analyst at a fintech organization in Bengaluru.
- **Primary Need:** Offer 2 mentorship slots per month without back-to-back meeting fatigue; review structured referral pitches; maintain zero exposure of his personal phone number or personal email.

### Persona 3: Prof. Ananya Mehta / Admin Office (Alumni Relations Coordinator)
- **Role:** Illustrative Administrative Persona.
- **Context:** University administrative officer overseeing placement readiness and alumni engagement records.
- **Primary Need:** Validate student enrolment rosters; review submitted alumni JKLU ID cards against registrar archives; approve job postings; execute batch lifecycle conversions.

---

## 4. PRODUCT OBJECTIVES & THREE-TIER RELATIONSHIP MODEL

The platform facilitates three structured relationship directions:

1. **Alumni ↔ Alumni (Peer Networking):** Cohort discovery, industry filtering, mutual professional connections, and private communication upon mutual consent.
2. **Students → Alumni (Mentorship & Career Pipelines):** Enrolment-verified students discover vetted mentors, schedule buffered 1-on-1 sessions, and submit structured referral requests.
3. **Alumni → University (Institutional Governance & Opportunity Sourcing):** Alumni publish vetted jobs/internships for their alma mater, conduct mock interviews, and contribute verified outcomes tracked by the administration.

---

## 5. USER ROLES & PERMISSIONS MATRIX

| Platform Capability | Visitor | Student (Enrolled & Verified) | Alumni (Verified & Active) | Admin |
|---|:---:|:---:|:---:|:---:|
| View Landing Page, Public Objectives & Stats | ✅ | ✅ | ✅ | ✅ |
| Register Student Account (`@jklu.edu.in` required) | ✅ | ❌ | ❌ | ❌ |
| Register Alumni Account (Unrestricted email + ID Card) | ✅ | ❌ | ❌ | ❌ |
| Add & Verify Secondary Personal Email | ❌ | ✅ | ✅ | ❌ |
| Opt into Public Alumni Directory Listing | ❌ | ❌ | ✅ (Explicit Consent) | ❌ |
| Search & Filter Alumni Directory | ❌ | ✅ | ✅ | ✅ |
| Send Mutual Alumni Connection Request | ❌ | ❌ | ✅ | ❌ |
| Share Consented Contact Fields with Mutual Connections | ❌ | ❌ | ✅ | ❌ |
| Block or Report Accounts | ❌ | ✅ | ✅ | ❌ |
| Submit Mentorship Request (Max 1 pending per mentor) | ❌ | ✅ | ❌ | ❌ |
| Configure Availability Slots & 15-min Buffer | ❌ | ❌ | ✅ | ❌ |
| Schedule / Accept / Reschedule Mentorship Sessions | ❌ | ✅ (Confirming) | ✅ (Managing) | ❌ |
| Post Job / Internship Opportunities | ❌ | ❌ | ✅ | ✅ |
| Apply Directly to Open Opportunities | ❌ | ✅ | ✅ | ❌ |
| Submit Referral Request (1 active process per job) | ❌ | ✅ | ❌ | ❌ |
| Access Admin Cockpit, MFA Login & Verification Queues | ❌ | ❌ | ❌ | ✅ |
| Import Academic Completion Rosters & Trigger Transitions | ❌ | ❌ | ❌ | ✅ |
| Access Sensitive Audit Logs & Document Storage | ❌ | ❌ | ❌ | ✅ (Audited) |

---

## 6. DETAILED MVP MODULE SPECIFICATIONS

### MODULE A: AUTHENTICATION, STUDENT ENROLMENT & ACCOUNT LIFECYCLE

#### A.1 Authentication Architecture & Domain Scoping
- **Student Registration (`FR-AUTH-001`):** Strictly restricted to email addresses ending in `@jklu.edu.in`. Non-institutional emails are rejected server-side during student onboarding.
- **Alumni Registration (`FR-AUTH-002`):** Permitted to use any valid personal or corporate email address.
- **Harmonized Sign-In Engine (`FR-AUTH-006`):** The login endpoint accepts either an active institutional email (for students) OR a verified personal email (for alumni). The student domain constraint applies **only** to the Student registration gate and must never prevent converted alumni from authenticating with their personal address.

#### A.2 Separation of Student Enrolment, Identity, and Mailbox Verification
An `@jklu.edu.in` email address proves possession of a university mailbox; it **does not** prove current academic enrolment. Verification is structured into three distinct checks:
1. **Mailbox Ownership:** Confirmed via time-limited HMAC-SHA256 email verification token.
2. **Identity Verification:** Confirmed via matching of Full Name, Student Roll Number, Institute, and Programme.
3. **Current Enrolment Validation (`FR-VERIFY-004`):** Student accounts remain in `Student_Pending_Enrolment_Check` until cross-referenced against an authorized active registrar enrolment roster imported by the Admin. Accounts failing enrolment verification are restricted from mentorship booking.

#### A.3 Account Identity Preservation & Email Lifecycle
- **Single Identity Invariant:** When a student graduates, their underlying database primary key (`user_id`), profile attributes, connection graph, session history, and ratings are **preserved permanently**.
- **Historical Email Anchor:** The original `@jklu.edu.in` email is preserved in an immutable audit field (`institutional_email_archive`).
- **Personal Email Migration:** Converted alumni can designate their verified personal email as `primary_login_email`.
- **Institutional Mailbox Loss Recovery (`FR-AUTH-007`):** If a student's `@jklu.edu.in` mailbox is decommissioned before they add a personal email, they cannot use standard email recovery. They must initiate an *Admin-Verified Account Recovery* by providing their Student Roll Number and official photo ID to the Administrator, who verifies their archive record and binds an updated personal email.

---

### MODULE B: PROFILES, DIRECTORY & ZERO-EXPOSURE PRIVACY

#### B.1 Zero-Exposure Privacy Paradigm
- **Privacy by Default:** Email addresses and phone numbers are strictly private. Public profiles and directory API responses never serialize contact fields.
- **Field-Level Connection Consent (`FR-PRIV-003`):** Converted alumni and students can configure field-level sharing toggles (e.g., "Share personal email with mutual connections: ON/OFF").
- **Revocation:** Severing a mutual connection immediately revokes access to shared contact details.
- **Admin Least-Privilege Access:** Administrators cannot view user contact details during routine browsing. Viewing raw contact details requires opening an audited inspection panel which logs an immutable `audit_contact_access` event with justification.

#### B.2 Directory Search & Dynamic Batch Faceting
- **Dynamic Cohort Computation:** Graduation batch filters are computed dynamically from active database bounds:
  $$\text{Cohort Range} = [\min(\text{graduation\_year}), \max(\text{graduation\_year})]$$
- **Faceted Filters:** Institute (`IET`, `IOD`, `IM`), Degree Programme, Domain Specialization (17 JKLU domains), Employer, Designation, City.

---

### MODULE C: MENTORSHIP LIFECYCLE & BUFFERED SCHEDULING ENGINE

#### C.1 Mentorship Workflow State Machine
The lifecycle strictly implements deterministic states:
- `Pending`: Request submitted by student; awaiting mentor review.
- `Alternative_Proposed`: Mentor suggested alternative slot; awaiting student confirmation.
- `Accepted`: Time slot agreed upon.
- `Scheduled`: Slot confirmed; calendar event and meeting link bound.
- `Declined`: Mentor rejected with mandatory reason code.
- `Cancelled`: Terminated by either party prior to meeting.
- `Expired`: Pending request unacknowledged for $>7\text{ days}$.
- `Completed`: Marked completed post-meeting.
- `Feedback_Submitted`: Student rating and review recorded.

#### C.2 Quotas, Availability & Mandatory 15-Minute Buffer
- **Pairwise Quota Policy (`FR-MENT-002`):** A student is limited to **exactly 1 active pending request per student–mentor pair**. Global caps are eliminated; instead, sliding-window rate limiting prevents broadcast spam (max 5 new requests per student per rolling 24-hour window).
- **Mandatory 15-Minute Buffer Invariant (`FR-MENT-003`):** For any proposed session window $[S_{\text{new}}, E_{\text{new}}]$ for mentor $M$:
  $$\forall S_i \in \text{ActiveSessions}(M): (E_{\text{new}} + 15\text{ min} \le S_i.\text{start}) \lor (S_{\text{new}} \ge S_i.\text{end} + 15\text{ min})$$
- **Bidirectional Availability Validation (`FR-MENT-004`):** The engine simultaneously verifies that the booking does not overlap with any active session $[S_k, E_k]$ for student $U$:
  $$\forall S_k \in \text{ActiveSessions}(U): (E_{\text{new}} \le S_k.\text{start}) \lor (S_{\text{new}} \ge S_k.\text{end})$$
- **Meeting Link Ownership (`FR-MENT-008`):** Mentor provides a valid virtual meeting URL (Google Meet / Zoom / Microsoft Teams) upon confirming the slot. The mentor is recorded as the link owner.
- **Cancellation & Rescheduling Protocol (`FR-MENT-005`):** Permitted $\ge 24\text{ hours}$ in advance. Cancellations $<24\text{ hours}$ require mandatory reason entry and are flagged in mentor/student reliability metrics if recurring ($>2\text{ times/semester}$).

---

### MODULE D: ALUMNI PEER CONNECTIONS & WORKFLOW BLOCKING

#### D.1 Mutual Professional Networking (`FR-CONN`)
Verified alumni can connect laterally with fellow graduates across cohorts:
- **Connection Request (`FR-CONN-001`):** Alumnus sends connection invitation with optional note ($\le 200$ chars).
- **Decision Workflow (`FR-CONN-002`):** Recipient accepts or declines. Declined requests leave no public record.
- **Withdrawal (`FR-CONN-003`):** Senders can withdraw pending requests prior to recipient response.
- **Revocation (`FR-CONN-005`):** Either party can sever a connection at any time, immediately revoking access to shared contact details.

#### D.2 Multi-Vector Account Blocking (`FR-CONN-004`)
*(Note: Real-time chat is excluded from the MVP. Blocking applies across all supported platform interaction workflows.)*
When User A blocks User B, the system enforces complete bilateral isolation:
1. **New Connection Requests:** User B cannot send connection invitations to User A.
2. **Contact Field Access:** All consented contact fields (email, phone, social URLs) are immediately revoked and rendered as `[Private]`.
3. **Restricted Profile Visibility:** User B viewing User A's profile is served a generic `Profile Unavailable` tombstone.
4. **Workflow Outreach Prevention:** User B cannot submit mentorship requests, schedule sessions, request referrals, or apply to job postings created by User A.

---

### MODULE E: CAREERS, JOB APPLICATIONS & REFERRAL PIPELINE

#### E.1 Opportunity Publishing & Applications
- **Publishers:** Verified Alumni and Admins (subject to pre-moderation).
- **Eligible Applicants:** Verified Students and Verified Alumni.
- **Direct Job Applications (`FR-CAREER-008`):**
  - **Application State Machine:** `Draft` $\rightarrow$ `Submitted` $\rightarrow$ `Under_Review` $\rightarrow$ `Shortlisted` / `Declined` / `Withdrawn` / `Closed_Expired`.
  - **Withdrawal Rules:** Students can withdraw an application while in `Submitted` or `Under_Review` status.
  - **Duplicate Prevention:** A user cannot submit multiple applications to the same opportunity while an active non-terminal application exists.
  - **Document Privacy:** Resume PDFs ($\le 2\text{MB}$) are stored in private object storage, accessible only by the hiring alumnus and authorized Admins.

#### E.2 The 5-Stage Alumni Referral Lifecycle & Strict Locking (`FR-CAREER-009`, `FR-CAREER-010`)
The platform strictly separates alumni referral requests from general job applications:

```
[Student Requests Referral]
           │
           ▼
┌───────────────────────────┐
│ 1. Referral_Requested     │ ◄───┐
└──────────┬────────────────┘     │
           │ Alumnus reviews      │ Referral Process Active:
           ▼                      │ Student locked from submitting
┌───────────────────────────┐     │ another referral for this job.
│ 2. Referral_Reviewing     │     │
└──────────┬────────────────┘     │
           │                      │
     ┌─────┴──────────────────────┤
     ▼                            ▼
[Declined]             ┌──────────────────────────┐
(Terminal:             │ 3. Referral_Accepted     │
 releases lock)        └──────────┬───────────────┘
                                  │ Alumnus confirms internal submission
                                  ▼
                       ┌──────────────────────────────────────────┐
                       │ 4. Referral_Submitted_To_Employer        │
                       │    (With Internal Ref / Date)            │
                       └──────────┬───────────────────────────────┘
                                  │ Employer decision reached
                                  ▼
                       ┌──────────────────────────────────────────┐
                       │ 5. Referral_Completed_Successful         │ (Hired - Permanent Lock)
                       │    OR Referral_Completed_Unsuccessful    │ (Terminal - Releases Lock)
                       └──────────────────────────────────────────┘
```

- **Active Lock Rule:** A student may have only **one active referral process per job opportunity at a time**. The lock remains strictly active across:
  `Referral_Requested`, `Referral_Reviewing`, `Referral_Accepted`, and `Referral_Submitted_To_Employer`.
- **Release Conditions:** A student is permitted to submit a new referral request for the same opportunity **only after** an eligible terminal outcome:
  `Referral_Declined`, `Referral_Withdrawn`, `Referral_Closed_Expired`, or `Referral_Completed_Unsuccessful`.
- **Submission Integrity Invariant:** `Referral_Accepted` signals only that the alumnus intends to refer. The referral is **never** marked as lodged until the alumnus explicitly updates status to `Referral_Submitted_To_Employer` with confirmation details.

---

### MODULE F: CONFIGURABLE PROGRAMMES & STUDENT-TO-ALUMNI LIFECYCLE (`FR-LIFECYCLE`)

#### F.1 Academic Programme Registry & Verification Governance
To prevent hardcoded duration bugs, academic programmes are defined in a registry schema with explicit institutional verification statuses:

```json
{
  "academic_programmes": [
    {
      "programme_id": "JKLU-IET-BTECH",
      "programme_name": "Bachelor of Technology (B.Tech)",
      "institute": "Institute of Engineering & Technology",
      "official_reference": "https://jklu.edu.in/programme/btech",
      "standard_duration_years": 4,
      "approved_exit_awards": [],
      "completion_rule": "COMPLETED_YEAR_4",
      "programme_verification_status": "INSTITUTIONALLY_VERIFIED"
    },
    {
      "programme_id": "JKLU-IOD-BDES",
      "programme_name": "Bachelor of Design (B.Des)",
      "institute": "Institute of Design",
      "official_reference": "https://jklu.edu.in/programme/bdes",
      "standard_duration_years": 4,
      "approved_exit_awards": [],
      "completion_rule": "COMPLETED_YEAR_4",
      "programme_verification_status": "INSTITUTIONALLY_VERIFIED"
    },
    {
      "programme_id": "JKLU-IM-BBA-STD",
      "programme_name": "Bachelor of Business Administration (BBA)",
      "institute": "Institute of Management",
      "official_reference": "https://jklu.edu.in/programme/bba",
      "standard_duration_years": 3,
      "approved_exit_awards": [],
      "completion_rule": "COMPLETED_YEAR_3",
      "programme_verification_status": "INSTITUTIONALLY_VERIFIED"
    },
    {
      "programme_id": "JKLU-IM-BBA-FINTECH",
      "programme_name": "BBA with Specialisation in FinTech",
      "institute": "Institute of Management",
      "official_reference": "https://jklu.edu.in/programme/bba",
      "standard_duration_years": 3,
      "approved_exit_awards": [],
      "completion_rule": "COMPLETED_YEAR_3",
      "programme_verification_status": "PROVISIONAL"
    },
    {
      "programme_id": "JKLU-IM-BBA-KPMG",
      "programme_name": "BBA with KPMG Certification",
      "institute": "Institute of Management",
      "official_reference": "https://jklu.edu.in/programme/bba",
      "standard_duration_years": 3,
      "approved_exit_awards": [],
      "completion_rule": "COMPLETED_YEAR_3",
      "programme_verification_status": "PROVISIONAL"
    },
    {
      "programme_id": "JKLU-IM-BBA-HONS",
      "programme_name": "Bachelor of Business Administration (Honours)",
      "institute": "Institute of Management",
      "official_reference": "https://jklu.edu.in/programme/bba-honours",
      "standard_duration_years": 4,
      "approved_exit_awards": [
        {
          "exit_year": 3,
          "award_title": "Bachelor of Business Administration (3-Year Exit)",
          "approval_code": "APPROVED_3Y_EXIT"
        }
      ],
      "completion_rule": "COMPLETED_YEAR_4_OR_APPROVED_3Y_EXIT",
      "programme_verification_status": "PROVISIONAL"
    }
  ]
}
```

*Programme Safety Rule:* **Only programmes marked `INSTITUTIONALLY_VERIFIED` can trigger automatic student-to-alumni conversions.** Programmatic conversions referencing `PROVISIONAL` configurations are paused and flagged for manual Admin authorization.

#### F.2 Rule of Non-Inference & Completion Record Ingestion
- Graduation is **never** inferred from calendar time or semester count.
- Ingestion occurs via manual Admin confirmation or bulk CSV import with mandatory dry-run validation (`FR-LIFE-002`).

#### F.3 Separation of Account Conversion and Directory Opt-In
- **Account Conversion:** System converts role: `Student` $\rightarrow$ `Alumni`. Underlying `user_id`, profile data, mentorship logs, connections, and ratings are permanently preserved.
- **Directory Opt-In Consent (`FR-LIFE-008`):** Converted alumni are **omitted from the public directory** until providing affirmative consent via a post-conversion prompt: *"Would you like to list your profile in the public Alumni Directory?"*

---

### MODULE G: ADMINISTRATIVE GOVERNANCE, AUDITING & CORRECTION

#### G.1 Secure Provisioning & Administrative MFA
- **CLI Provisioning (`FR-ADMIN-006`):** Superadmin accounts are provisioned exclusively via command-line utility; web-based admin self-registration is blocked.
- **Mandatory TOTP MFA (`FR-ADMIN-007`):** Administrative access strictly requires RFC 6238 TOTP two-factor authentication.

#### G.2 Non-Destructive Graduation Batch Correction (`FR-ADMIN-009`)
1. **Pre-Commit Rollback:** CSV import errors trigger complete atomic rollback before any account is mutated.
2. **Post-Commit Corrective Demotion Workflow:** If an alumnus was converted due to an erroneous registrar upload, and has *already performed downstream actions* (conducted mentorship sessions, published availability, posted a job), the system **does not execute a destructive hard revert**.
   - Admin executes an audited *Corrective Demotion*:
     - Role transitions to `Student_Enrolment_Pending_Clearance`.
     - Historical mentorship records, completed sessions, reviews, and connections are preserved in read-only archive state.
     - Active availability and draft job postings are set to `Suspended_Administrative_Hold`.
     - Action is logged in `audit_lifecycle_correction_log` with registrar signoff reference.

#### G.3 Document Retention & Purging Policy (`FR-ADMIN-010`)
Uploaded JKLU Student ID cards are retained in private storage for **90 days** post-verification decision, after which files are permanently deleted, retaining only a SHA-256 cryptographic audit record.

---

## 7. USER JOURNEYS (10 VALIDATED CORE SCENARIOS)

```mermaid
sequenceDiagram
    autonumber
    actor S as Enrolled Student
    actor REG as Registrar / Admin
    participant SYS as JKLU CONNECT Engine
    actor A as Converted Alumni

    Note over S,SYS: Scenario 1 & 4: Enrolment, Personal Email & Graduation
    S->>SYS: Register with @jklu.edu.in + Roll Number
    SYS-->>S: Verify Mailbox Token (Pending Enrolment)
    REG->>SYS: Confirm Enrolment Roster
    SYS-->>S: Student Enrolment Verified
    S->>SYS: Add Personal Email (priya@gmail.com) via OTP
    REG->>SYS: Ingest Completion Roster (Year 4 B.Tech)
    SYS->>SYS: Convert Account Role: Student -> Alumni (Retain ID)
    SYS->>S: Welcome to Alumni Community Notification
    A->>SYS: Log in via Personal Email
    SYS->>A: Prompt: "Opt-in to public Alumni Directory?"
    A->>SYS: Explicit Opt-In Confirmed -> Profile Published
```

### Scenario 1: Student Registration with Institutional Email
- **Actor:** Enrolled undergraduate student.
- **Action:** Enters name, roll number, programme, and `@jklu.edu.in` email address.
- **Validation:** Server rejects any non-`@jklu.edu.in` address; verifies roll number uniqueness.
- **Outcome:** Account created in `Student_Pending_Enrolment_Check` state; email token dispatched.

### Scenario 2: Independent Alumni Registration with JKLU ID Card
- **Actor:** Unverified alumnus registering after graduation.
- **Action:** Registers using personal email (`alumnus@gmail.com`) and uploads JKLU Student ID card scan ($\le 5\text{MB}$ PDF/image).
- **Validation:** Server accepts personal email; validates ID card MIME type and size.
- **Outcome:** Account stored in `Pending_Admin_Verification`; mentorship and career publishing features locked.

### Scenario 3: Admin Verification of Alumni Identity
- **Actor:** University Administrator.
- **Action:** Inspects submitted ID card in verification queue, cross-references roll number against completion ledger, and clicks "Approve".
- **Validation:** Session MFA validated; target user state confirmed.
- **Outcome:** User elevated to `Verified_Alumni`; welcome notification dispatched.

### Scenario 4: Student Adding a Personal Email Before Graduation
- **Actor:** 4th-year student preparing for graduation.
- **Action:** Enters personal Gmail address under account settings.
- **Validation:** System sends 6-digit OTP to personal inbox; verifies code; checks for collisions.
- **Outcome:** Personal email stored as `secondary_verified_email`; ready for post-graduation transition.

### Scenario 5: BBA Student Completing Year 3 and Transitioning
- **Actor:** Registrar & System.
- **Action:** Registrar imports completion roster confirming Year 3 completion for BBA cohort ([Reference](https://jklu.edu.in/programme/bba)).
- **Validation:** Validates 3-year standard duration rule (`JKLU-IM-BBA-STD`).
- **Outcome:** Account converted to `Alumni`; user ID, past mentorship logs, and reviews preserved.

### Scenario 6: BBA (Hons.) Student Taking Approved Three-Year Exit
- **Actor:** Registrar & System.
- **Action:** Student submits 3-year exit paperwork. Registrar inputs completion record with `exit_award = 'APPROVED_3Y_EXIT'` ([Reference](https://jklu.edu.in/programme/bba-honours)).
- **Validation:** Verifies 3-year exit rule on `JKLU-IM-BBA-HONS`.
- **Outcome:** Account converted to `Alumni` with 3-year BBA award notation.

### Scenario 7: BBA (Hons.) Student Completing Year 4
- **Actor:** Registrar & System.
- **Action:** Registrar imports roster confirming 4-year completion for BBA (Hons.) cohort.
- **Validation:** Validates full 8-semester honours completion.
- **Outcome:** Converted to `Alumni` with BBA (Honours) credential.

### Scenario 8: B.Tech Student Completing Year 4
- **Actor:** Registrar & System.
- **Action:** Registrar confirms completion for IET B.Tech cohort ([Reference](https://jklu.edu.in/programme/btech)).
- **Validation:** Confirms 8-semester engineering completion.
- **Outcome:** Converted to `Alumni`; past mock interview records and portfolio reviews preserved.

### Scenario 9: Handling a Student with an Unconfirmed Completion Record
- **Actor:** Student & System.
- **Action:** Student completes Year 4, but registrar roster marks completion as `UNCONFIRMED` due to an academic backlog or administrative hold.
- **Validation:** Rule of Non-Inference: Zero conversions without confirmed records.
- **Outcome:** Account remains in `Student` role; alert logged in administrative exception ledger.

### Scenario 10: Alumni Signing in via Personal Email Post-Conversion
- **Actor:** Converted alumnus.
- **Action:** Enters verified personal email and password on login portal.
- **Validation:** System matches personal email to active alumni account; bypasses student domain restrictions.
- **Outcome:** Logged in directly to Alumni Dashboard; historical student sessions accessible in archive view.

---

## 8. FUNCTIONAL REQUIREMENTS CATALOGUE (MoSCoW PRIORITIZED)

### Module A: Authentication, Enrolment & Account Lifecycle
- **FR-AUTH-001 (Must):** Student registration strictly requires an email ending in `@jklu.edu.in`.
- **FR-AUTH-002 (Must):** Alumni registration permits personal or corporate email addresses without domain restrictions.
- **FR-AUTH-003 (Must):** Passwords hashed using `bcrypt` ($\ge 12$) or `Argon2id`; rate limiting on failed attempts (5 per 15 min).
- **FR-AUTH-004 (Must):** Session management via signed, `HttpOnly`, `Secure`, `SameSite=Strict` cookies with 60-minute inactivity timeout.
- **FR-AUTH-005 (Must):** Admin can suspend any user account; instantly revokes active tokens and hides public listings.
- **FR-AUTH-006 (Must):** Unified login endpoint allows converted alumni to sign in using their verified personal email without student domain constraints.
- **FR-AUTH-007 (Must):** Admin-assisted account recovery for students who lose access to their institutional mailbox before registering a personal email.
- **FR-VERIFY-001 (Must):** Alumni onboarding mandates uploading a JKLU Student ID card scan ($\le 5\text{MB}$ PDF/image).
- **FR-VERIFY-002 (Must):** Admin verification queue enables inspecting ID cards against university archives before elevating privileges.
- **FR-VERIFY-003 (Must):** Verification rejection enforces selection of structured reason codes and sends detailed resolution email.
- **FR-VERIFY-004 (Must):** Student active status requires cross-referencing against an authorized registrar enrolment roster.

### Module B: Profiles, Directory & Contact Privacy
- **FR-PROF-001 (Must):** Users can edit profile bio, skills, company, designation, and profile picture ($\le 2\text{MB}$).
- **FR-PRIV-001 (Must):** Zero-exposure privacy: email and phone numbers are strictly private by default and omitted from all public API serializers.
- **FR-PRIV-002 (Must):** Admin viewing of raw contact details produces an immutable `audit_contact_access` log entry with justification.
- **FR-PRIV-003 (Must):** Field-level consent controls allowing alumni to selectively share contact fields with mutual connections.
- **FR-DIR-001 (Must):** Multi-attribute faceted directory search across Institute, dynamically computed Graduation Cohorts, Domains, Employer, and City.
- **FR-DIR-002 (Must):** Directory card displays dynamic green badge indicator when mentor has `is_active == true`.

### Module C: Mentorship Engine (Buffered Interval Scheduling)
- **FR-MENT-001 (Must):** Alumni can publish recurring or specific availability slots and configure monthly session caps.
- **FR-MENT-002 (Must):** Exactly 1 pending mentorship request per student–mentor pair at any time; sliding-window anti-spam rate limits enforced.
- **FR-MENT-003 (Must):** Mandatory minimum 15-minute inter-session buffer for mentors:
  $$(E_{\text{new}} + 15\text{ min} \le S_i.\text{start}) \lor (S_{\text{new}} \ge S_i.\text{end} + 15\text{ min})$$
- **FR-MENT-004 (Must):** Bidirectional interval conflict check verifying neither mentor nor student has overlapping active session commitments.
- **FR-MENT-005 (Must):** Cancellations $<24\text{ hours}$ require mandatory documented justification and are tracked in reliability metrics.
- **FR-MENT-006 (Must):** Session feedback form unlocks post-session; calculates dynamic rolling average ratings.
- **FR-MENT-008 (Must):** Mentor manually enters and owns virtual meeting link (Meet/Zoom/Teams) upon session confirmation.

### Module D: Alumni Peer Connections & Blocking
- **FR-CONN-001 (Must):** Alumni can send lateral connection invitations with an optional message ($\le 200$ chars).
- **FR-CONN-002 (Must):** Connection recipients can accept or decline requests; declined requests produce no public record.
- **FR-CONN-003 (Must):** Senders can withdraw pending connection requests before a response is given.
- **FR-CONN-004 (Must):** Users can block accounts, enforcing multi-vector isolation across requests, profiles, contact fields, and workflows.
- **FR-CONN-005 (Must):** Either party can revoke a connection, immediately terminating shared contact visibility.

### Module E: Careers, Applications & Referrals
- **FR-CAREER-001 (Must):** Verified Alumni and Admins can publish job/internship postings; subject to Admin pre-moderation.
- **FR-CAREER-002 (Must):** Admin reviews, approves, or rejects opportunity postings before public display.
- **FR-CAREER-003 (Must):** Verified Students and Alumni can browse, search, and filter approved job opportunities.
- **FR-CAREER-007 (Should):** Users can bookmark and save opportunities for future reference.
- **FR-CAREER-008 (Must):** Direct job application submission with private CV upload ($\le 2\text{MB}$ PDF) and status tracking.
- **FR-CAREER-009 (Must):** Exactly 1 active referral process per student per job opportunity; lock maintained across active states; withdrawable.
- **FR-CAREER-010 (Must):** 5-stage referral lifecycle: `Referral_Accepted` requires explicit subsequent confirmation (`Referral_Submitted_To_Employer`) before marking referral lodged.

### Module F: Student-to-Alumni Lifecycle (`FR-LIFECYCLE`)
- **FR-LIFE-001 (Must):** Configurable academic programme registry storing programme ID, name, institute, cohort rules, and exit awards.
- **FR-LIFE-002 (Must):** Ingestion of official completion records via manual admin entry and bulk CSV import with dry-run preview.
- **FR-LIFE-003 (Must):** Rule of Non-Inference: Zero account conversions executed without confirmed academic completion records.
- **FR-LIFE-004 (Must):** Converted accounts retain identical `user_id`, profile, connection graph, session logs, and reviews.
- **FR-LIFE-005 (Must):** Pre-graduation personal email capture banner displayed 90 days prior to expected graduation.
- **FR-LIFE-006 (Must):** Converted alumni can designate verified personal email as primary login email; institutional email archived.
- **FR-LIFE-007 (Must):** Handles BBA 3-year, BBA (Hons.) 4-year, BBA (Hons.) 3-year exit, and B.Tech 4-year per official regulations.
- **FR-LIFE-008 (Must):** Directory Opt-In Consent: Converted alumni are excluded from the public directory until explicit opt-in consent is provided.

### Module G: Administrative Governance & Security
- **FR-ADMIN-001 (Must):** Admin cockpit protected by server-side role validation (HTTP 403 on non-admin tokens).
- **FR-ADMIN-002 (Must):** Search, view, activate, or suspend any Student or Alumni account.
- **FR-ADMIN-003 (Must):** Users can report abusive profiles, spam jobs, or session misconduct with category and notes.
- **FR-ADMIN-004 (Must):** Immutable append-only administrative audit log recording Admin ID, action, target entity, timestamp, and IP address.
- **FR-ADMIN-006 (Must):** Initial superadmin provisioned exclusively via secure CLI utility; web self-registration blocked.
- **FR-ADMIN-007 (Must):** Mandatory TOTP-based Multi-Factor Authentication (MFA) required for all administrative access.
- **FR-ADMIN-008 (Must):** Bulk completion roster import engine includes dry-run preview with line-by-line syntax/semantic error reporting.
- **FR-ADMIN-009 (Must):** Non-destructive post-commit corrective demotion workflow preserving historical records.
- **FR-ADMIN-010 (Must):** Retention policy for alumni ID card scans: securely purged after 90 days, retaining only SHA-256 cryptographic proofs.

---

## 9. NON-FUNCTIONAL REQUIREMENTS (NFRs)

### 9.1 Security & Access Governance
- **NFR-SEC-001 (Password Encryption):** Passwords hashed using `bcrypt` (work factor $\ge 12$) or `Argon2id`.
- **NFR-SEC-002 (Transport Security):** Strict TLS 1.3 encryption across all endpoints. HSTS enabled with `max-age=31536000`.
- **NFR-SEC-003 (Session Integrity):** Stored strictly in `HttpOnly`, `Secure`, `SameSite=Strict` cookies.
- **NFR-SEC-004 (Admin MFA):** Mandatory RFC 6238 TOTP validation on administrative sessions.
- **NFR-PRIV-001 (Zero-Exposure API Serialization):** API serializers must omit `email`, `phone`, and `roll_number` from public payloads.
- **NFR-PRIV-002 (Audited Contact Inspection):** Admin views of user contact details produce an immutable audit log entry.
- **NFR-PRIV-003 (Encrypted Document Storage):** Uploaded ID card scans stored in private object storage with signed URLs ($\text{TTL} \le 15\text{ min}$) and purged 90 days post-decision.

### 9.2 Concurrency, Data Integrity & Performance
- **NFR-DATA-001 (Concurrency Locking on Scheduling):** Booking operations must execute within ACID database transactions using row-level locking on the mentor's schedule table to eliminate race conditions.
- **NFR-DATA-002 (Exclusion Invariant Guarantee):** Strict isolation guarantees no overlapping intervals or buffer violations for any single mentor.
- **NFR-PERF-001 (Latency):** Core Web Vitals targets: LCP $\le 2.0\text{s}$, CLS $\le 0.05$ on 4G mobile connections.
- **NFR-RESP-001 (Responsive Breakpoints):** Flawless presentation across 360px, 768px, 1024px, and 1440px viewports with zero horizontal scrolling.
- **NFR-A11Y-001 (WCAG Contrast):** Satisfies WCAG 2.1 AA ($\ge 4.5:1$ for normal text, $\ge 3.0:1$ for large text/controls). Full keyboard navigation (`Tab`, `Esc`, `Enter`).

---

## 10. BUSINESS RULES & EXCEPTION POLICIES

- **BR-01 (Student Domain Enrolment):** Active student accounts require `@jklu.edu.in` validation and registrar roster confirmation.
- **BR-02 (Mentorship Buffer & Conflict):** A minimum 15-minute gap is strictly enforced between consecutive sessions for the same mentor. Bidirectional checks ensure neither party is double-booked.
- **BR-03 (Referral Locking):** Exactly 1 active referral process permitted per student per opportunity. Lock persists through `Requested`, `Reviewing`, `Accepted`, and `Submitted_To_Employer`. Released only on eligible terminal states.
- **BR-04 (Alumni Affiliation Vetting):** Uploaded JKLU Student ID cards establish institutional identity; graduation eligibility must be validated against completion archives before approval.
- **BR-05 (Rule of Non-Inference):** Account transitions occur only upon confirmed completion record ingestion. Elapsed calendar time never triggers conversion.
- **BR-06 (Directory Opt-In Autonomy):** Converted alumni are omitted from public directory listings until explicit opt-in consent is provided.

---

## 11. PRODUCT SUCCESS METRICS & PILOT METHODOLOGY

### 11.1 Key Performance Indicators
- **Enrolment Validation Velocity:** $\text{Median}(\text{Roster Ingestion Time} - \text{Student Registration Time})$.
- **Buffer Compliance Integrity:** $100\%$ mathematical adherence to the $\ge 15$-minute inter-session buffer invariant.
- **Referral Progression Rate:** $\frac{\text{Referrals Submitted to Employer}}{\text{Referral Requests Accepted by Alumni}} \times 100$.
- **Alumni Directory Opt-In Ratio:** $\frac{\text{Converted Alumni Who Opted In}}{\text{Total Converted Alumni}} \times 100$.
- **Lifecycle Conversion Success:** $\frac{\text{Eligible Accounts Automatically Elevated}}{\text{Confirmed Completion Records}} \times 100$.

---

## 12. EXISTING WORKSPACE CODEBASE MAPPING

| Local Workspace File | Phase 0 Baseline State | Phase 1 Final Architectural Decision |
|---|---|---|
| [index.html](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/index.html) | Landing page with Three.js canvas, stats, workflow. | **Preserve & Align:** Retain hero layout, Three.js globe (`0.20` opacity), and inline SVGs; update copy to emphasize verified ID check and opt-in directory. |
| [login.html](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/login.html) | Tabbed login form for student/alumni. | **Preserve UI, Connect to Multi-Email Auth:** Support `@jklu.edu.in` for students; support verified personal emails for converted alumni. |
| [signup.html](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/signup.html) | Student registration split-view form. | **Preserve UI, Enforce Domain Gate:** Add strict `@jklu.edu.in` restriction on input and server validator. |
| [alumni-signup.html](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/alumni-signup.html) | Alumni registration with campus visual. | **Preserve UI, Add Student ID Upload:** Add JKLU Student ID card upload field ($\le 5\text{MB}$ PDF/image) routed to Admin Queue. |
| [student-dashboard.html](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/student-dashboard.html) | Metrics banner, 17 domain filters, mentor cards. | **Preserve & Add Lifecycle Controls:** Add pre-graduation personal email capture banner and 1-pending referral quota display. |
| [alumni-dashboard.html](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/alumni-dashboard.html) | Availability toggle, incoming requests. | **Preserve & Integrate 15-min Buffer:** Slot picker enforces 15-minute inter-session buffer and meeting URL entry. |
| [requests.html](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/requests.html) | Student request tracking table. | **Preserve & Enhance:** Track pairwise mentorship requests and single-active referral status per job. |
| [sessions.html](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/sessions.html) | Mentorship sessions table. | **Preserve & Connect:** Display buffered 45-minute sessions with owner-provided meeting links. |
| [css/style.css](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/css/style.css) | Monolithic stylesheet with JKLU tokens. | **Preserve as Core Theme Baseline:** Keep official college color tokens (`#FF6600`, `#0099FF`, `#994073`) and responsive rules. |
| [js/theme.js](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/js/theme.js) | Light theme enforcement, dual-dot loader. | **Preserve Dual-Dot Loader:** Retain official branded animated preloader. |
| [js/three-scene.js](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/js/three-scene.js) | Three.js interactive 3D Earth wireframe globe. | **Preserve with Performance Guardrails:** Retain 3D canvas with `0.20` opacity backdrop. |
| [js/mock-data.js](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/js/mock-data.js) | Client-side mock data in `localStorage`. | **Retire in Phase 2:** Treat all 34 seeded alumni as mock demo fixtures; replace with relational database in Phase 2. |
| [js/app.js](file:///C:/Users/techs/.gemini/antigravity/scratch/Alumini/js/app.js) | Monolithic frontend script. | **Refactor into API Client Modules:** Decompose into modular service clients during backend implementation. |

---

## 13. PROPOSED SPRINT PRIORITIES

```
┌────────────────────────────────────────────────────────────────────────┐
│               SPRINT 1: FOUNDATIONS & AUTHENTICATION                   │
│  - Relational Database Schemas & Password Hashing                      │
│  - Student Registration gated by @jklu.edu.in                          │
│  - Alumni Registration with JKLU Student ID Card Upload                │
│  - Admin MFA & Secure CLI Initial Provisioning                         │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│               SPRINT 2: DIRECTORY, PROFILES & PRIVACY                  │
│  - Zero-Exposure Contact Privacy Scoping on all API endpoints          │
│  - Dynamic Cohort Faceted Directory Filtering (17 Domains)             │
│  - Alumni Peer Connection Engine (FR-CONN)                             │
│  - Pre-Graduation Personal Email Capture & Verification                │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│               SPRINT 3: BUFFERED MENTORSHIP LIFECYCLE                  │
│  - Mentorship State Machine (1 request per student-mentor pair)        │
│  - Mandatory 15-Minute Inter-Session Buffer Invariant Engine           │
│  - Bidirectional Interval Conflict Engine with Concurrency Locking     │
│  - Meeting Link Ownership & Post-Session Rating Recalculator           │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│           SPRINT 4: CAREERS, LIFECYCLE TRANSITION & ADMIN COCKPIT      │
│  - Job Board & Direct Applications with Private Document Storage       │
│  - 5-Stage Alumni Referral Lifecycle with Per-Job Limit               │
│  - Module F (FR-LIFECYCLE): Completion Ingestion, Dry-Run & Conversion │
│  - Directory Opt-In Prompt for Converted Alumni                        │
│  - Admin Governance Cockpit, Audit Logging & Acceptance Certification  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 14. COMPREHENSIVE MVP ACCEPTANCE CHECKLIST (100% MUST-HAVE COVERAGE)

Every single Must-have functional requirement is captured below with a testable pass/fail condition, responsible actor, referenced requirement, and edge case:

| Checklist ID | Requirement Reference | Responsible Actor | Testable Pass/Fail Acceptance Condition | Relevant Edge Case |
|---|---|---|---|---|
| **AC-AUTH-001** | FR-AUTH-001 | Student | System rejects registration attempts using `@gmail.com` or `@outlook.com` with HTTP 422; accepts only `@jklu.edu.in`. | Subaddressed institutional emails (e.g. `user+tag@jklu.edu.in`). |
| **AC-AUTH-002** | FR-AUTH-002 | Alumni | System permits registration with personal email without institutional domain error. | Alumnus registering with an email already bound to another account. |
| **AC-AUTH-003** | FR-AUTH-003 | System | Passwords hashed via `bcrypt` ($\ge 12$); login locks account for 15 min after 5 consecutive failures. | Concurrent brute-force attempts from distributed IPs. |
| **AC-AUTH-004** | FR-AUTH-004 | System | Session tokens issued strictly in `HttpOnly`, `Secure`, `SameSite=Strict` cookies; invalidates after 60 min inactivity. | Client clock desynchronization. |
| **AC-AUTH-005** | FR-AUTH-005 | Admin | Admin suspends user account; active JWT/session tokens instantly revoked; user blocked from authenticated routes (HTTP 401). | Suspended user has active scheduled sessions. |
| **AC-AUTH-006** | FR-AUTH-006 | Alumni | Converted alumnus signs in successfully with verified personal email without triggering student domain validation. | Alumnus attempts login before personal email verification token is redeemed. |
| **AC-AUTH-007** | FR-AUTH-007 | Admin | Admin executes manual account recovery for student who lost university mailbox, verifying photo ID and rebinding email. | Malicious attempt to impersonate a student during manual recovery. |
| **AC-VERIFY-001** | FR-VERIFY-001 | Alumni | System mandates JKLU ID card upload ($\le 5\text{MB}$ PDF/JPEG); flags account as `Pending_Admin_Verification`. | Upload of password-protected or corrupt PDF files. |
| **AC-VERIFY-002** | FR-VERIFY-002 | Admin | Admin inspects ID card preview in queue; approves account to `Verified_Alumni` or rejects with mandatory reason code. | Concurrent review by two administrative officers. |
| **AC-VERIFY-003** | FR-VERIFY-003 | Admin | Rejection requires selecting structured reason code; updates user status to `Rejected`; dispatches resolution email. | User attempts immediate re-submission without correcting documentation. |
| **AC-VERIFY-004** | FR-VERIFY-004 | Admin | Student active booking privileges remain restricted until roll number matches an authorized registrar enrolment roster. | Roster imported with minor student name spelling variations. |
| **AC-PROF-001** | FR-PROF-001 | User | Users can update bio (max 1000 chars), skills, and profile picture ($\le 2\text{MB}$ JPEG/PNG); system rejects non-image MIME types. | Upload of executable script masked with `.jpg` extension. |
| **AC-PRIV-001** | FR-PRIV-001 | System | Public directory and profile API endpoints omit `email`, `phone`, and `roll_number` from serialized JSON responses. | Direct inspect of HTTP response payload in browser network tab. |
| **AC-PRIV-002** | NFR-PRIV-002 | Admin | Admin viewing raw contact details generates an immutable `audit_contact_access` log with documented justification. | Viewing contact info for account under active disciplinary review. |
| **AC-PRIV-003** | FR-PRIV-003 | Alumni | Consented contact fields unmasked only to confirmed mutual connections; severed connections re-mask data immediately. | User toggles consent off while connection is viewing profile. |
| **AC-DIR-001** | FR-DIR-001 | User | Directory filter dynamically computes cohort range from database bounds and correctly filters by Institute and 17 domains. | Filter queries with zero matching results render clean empty state. |
| **AC-DIR-002** | FR-DIR-002 | Student | Directory cards render active green indicator badge when mentor has `is_active == true`; badge hidden when inactive. | Mentor toggles availability while student is actively viewing the card. |
| **AC-MENT-001** | FR-MENT-001 | Alumni | Mentor configures availability slots and monthly booking caps; cap reaching automatically flips badge to `Quota Reached`. | Mentor sets quota to 0 while active toggle is ON. |
| **AC-MENT-002** | FR-MENT-002 | Student | System rejects a second mentorship request to Mentor A while an earlier request to Mentor A is pending; allows request to Mentor B. | Student submits identical agenda text to multiple mentors. |
| **AC-MENT-003** | FR-MENT-003 | System | Scheduling engine rejects any booking proposal starting $<15\text{ min}$ after an active session or ending $<15\text{ min}$ before one. | Mentor finishes session at 16:45; booking attempted for 16:55 (Rejected). |
| **AC-MENT-004** | FR-MENT-004 | System | Scheduling engine validates that neither mentor nor student has an overlapping active session interval. | Student has an existing session confirmed with Mentor X during proposed slot. |
| **AC-MENT-005** | FR-MENT-005 | User | Cancellations $<24\text{ hours}$ enforce mandatory reason entry; recurring cancellations ($>2$) flag user reliability status. | Cancellation submitted 2 minutes prior to meeting start time. |
| **AC-MENT-006** | FR-MENT-006 | Student | Post-session feedback form unlocks only after session end time; validates rating (1–5 integer) and updates mentor rolling average. | Student attempts to submit feedback before session end time. |
| **AC-MENT-008** | FR-MENT-008 | Alumni | Mentor provides valid virtual meeting URL upon slot confirmation; meeting URL bound to session record. | Mentor enters malformed non-URL string in meeting link field. |
| **AC-CONN-001** | FR-CONN-001 | Alumni | Alumnus sends connection request with note ($\le 200$ chars); recipient can accept, decline, or ignore. | Repeated connection requests after rejection. |
| **AC-CONN-002** | FR-CONN-002 | Alumni | Recipient accepts connection $\rightarrow$ mutual status confirmed; recipient declines $\rightarrow$ request closed with zero public record. | Recipient clicks accept after sender has withdrawn request. |
| **AC-CONN-003** | FR-CONN-003 | Alumni | Sender can withdraw a pending connection request; restores invitation state without notifying recipient. | Sender attempts withdrawal after recipient has already accepted. |
| **AC-CONN-004** | FR-CONN-004 | User | Blocking an account blocks new connection requests, severs contact sharing, hides profile cards, and halts workflow outreach. | Blocked user attempts to submit a mentorship request to blocker. |
| **AC-CONN-005** | FR-CONN-005 | Alumni | User revoking a mutual connection immediately revokes shared contact visibility for both parties. | Network failure during revocation API call. |
| **AC-CAREER-001** | FR-CAREER-001 | Alumni | Alumni-submitted job posting placed in `Pending_Moderation`; remains invisible to students until Admin approval. | Alumnus attempts to post job with deadline in the past. |
| **AC-CAREER-002** | FR-CAREER-002 | Admin | Admin inspects pending job posting; approves it to active board or rejects with feedback to publishing alumnus. | Admin reviews job posted with broken external application URL. |
| **AC-CAREER-003** | FR-CAREER-003 | User | Students and alumni can search and filter approved job listings by keyword, opportunity type, institute, and location. | Search query containing SQL/script injection characters. |
| **AC-CAREER-008** | FR-CAREER-008 | User | Direct application submission validates resume PDF ($\le 2\text{MB}$); transitions through `Submitted` $\rightarrow$ `Under_Review` $\rightarrow$ `Shortlisted` / `Declined` / `Withdrawn`. | Student attempts duplicate application while active application exists. |
| **AC-CAREER-009** | FR-CAREER-009 | Student | System locks student from creating a second referral request while an earlier request is active; permits re-submission upon terminal release. | Student attempts concurrent submissions across two browser tabs. |
| **AC-CAREER-010** | FR-CAREER-010 | Alumni | Alumnus accepting referral sets state to `Referral_Accepted`; status changes to `Referral_Submitted_To_Employer` only upon explicit confirmation. | Alumnus forgets to submit internal referral after accepting request. |
| **AC-LIFE-001** | FR-LIFE-001 | System | Registry defines B.Tech, B.Des, BBA, BBA Fintech, BBA KPMG, BBA Hons with verification statuses (`INSTITUTIONALLY_VERIFIED` vs `PROVISIONAL`). | Automatic transition attempted on a `PROVISIONAL` programme. |
| **AC-LIFE-002** | FR-LIFE-002 | Admin | Bulk completion CSV import runs dry-run preview highlighting syntax errors, invalid roll numbers, or foreign-key mismatches. | CSV contains duplicate roll numbers in consecutive rows. |
| **AC-LIFE-003** | FR-LIFE-003 | System | System executes transitions strictly upon matching officially confirmed completion records; zero transitions occur by calendar time. | Student completes Year 4 enrollment date but has an academic backlog. |
| **AC-LIFE-004** | FR-LIFE-004 | System | Converted account retains identical `user_id`, profile data, connection graph, past session logs, and ratings without re-registration. | Converted user attempts to re-register on signup page. |
| **AC-LIFE-005** | FR-LIFE-005 | Student | System displays persistent pre-graduation personal email capture banner on student dashboard starting 90 days before expected completion. | Student dismisses banner; banner reappears on next session. |
| **AC-LIFE-006** | FR-LIFE-006 | Alumni | Converted alumnus designates verified personal email as primary login; institutional email preserved as read-only historical record. | Alumnus attempts to set unverified email as primary login. |
| **AC-LIFE-007** | FR-LIFE-007 | System | Ingestion engine accurately maps BBA 3-year, BBA (Hons.) 4-year, BBA (Hons.) 3-year exit, and B.Tech 4-year to approved exit credentials. | Student changes programme mid-degree from BBA to BBA Honours. |
| **AC-LIFE-008** | FR-LIFE-008 | Alumni | Converted alumnus excluded from public directory until providing affirmative opt-in consent via post-transition prompt. | Alumnus declines directory opt-in; verifies they remain hidden from directory. |
| **AC-ADMIN-001** | FR-ADMIN-001 | Admin | Admin endpoints return HTTP 403 Forbidden on requests lacking verified administrative claims. | Authenticated student passes forged role parameter in JSON body. |
| **AC-ADMIN-002** | FR-ADMIN-002 | Admin | Admin can search, filter, and modify account status (Active, Suspended, Enrolment_Pending) across all user records. | Admin attempts to modify another Admin's access tier. |
| **AC-ADMIN-003** | FR-ADMIN-003 | User | Users can submit abuse reports on profiles or jobs; reports queue in Admin Cockpit with reporter notes and target reference. | Coordinated false reporting against a verified alumnus. |
| **AC-ADMIN-004** | FR-ADMIN-004 | System | Administrative audit log is append-only; records Admin ID, action, target entity, timestamp, and IP; cannot be mutated or cleared. | Admin attempts direct database DELETE query on audit log table. |
| **AC-ADMIN-006** | FR-ADMIN-006 | System | Initial superadmin provisioned exclusively via secure CLI utility; web-based self-registration of Admin accounts blocked. | Unauthorized user attempts POST to `/api/admin/register`. |
| **AC-ADMIN-007** | FR-ADMIN-007 | Admin | Administrative login strictly requires valid TOTP MFA code following password validation. | Loss of admin authenticator device; manual break-glass recovery. |
| **AC-ADMIN-008** | FR-ADMIN-008 | Admin | Bulk completion CSV import validates file line-by-line; renders dry-run preview table with row error reporting. | Import file containing missing required columns. |
| **AC-ADMIN-009** | FR-ADMIN-009 | Admin | Corrective demotion workflow non-destructively reverts erroneously converted alumni, archiving past sessions and suspending active slots. | Erroneously converted user conducted a session during error window. |
| **AC-ADMIN-010** | FR-ADMIN-010 | System | Uploaded alumni ID cards are permanently shredded from private storage 90 days post-decision, retaining SHA-256 proof. | Storage purge background worker failure or cron failure. |

---

**END OF REVISED PRODUCT REQUIREMENTS DOCUMENT (VERSION 1.2.1)**  
*Document written to: `docs/phase-1-product-requirements.md`*
