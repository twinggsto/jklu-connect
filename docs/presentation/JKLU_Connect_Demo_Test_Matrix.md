# JKLU CONNECT — Complete Product Demo QA & Test Matrix

**Project:** JKLU Connect — Alumni & Student Networking Platform  
**Environment:** Staging / Local Preview (`http://localhost:4173`) & Production (`https://jklu-connect.pages.dev`)  
**Backend:** Hosted Supabase (PostgreSQL 17.11, `uyqjpvqsqvipjkajigvn`)  
**Test Suite:** Automated Scripted End-to-End Verification & Browser CDP Validation

---

## 1. Authentication & Security Test Cases

| Test ID | Test Scenario | User / Persona | Input / Precondition | Expected System Response | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **AUTH-01** | Valid Student Login | Student (`student.demo@jklu.edu.in`) | Correct password | Session created; redirected to `/dashboard` (Student variant) | Authenticated; Student dashboard rendered with active stats | **PASS** |
| **AUTH-02** | Valid Alumni Login | Alumni (`alumni.demo@jklu.edu.in`) | Correct password | Session created; redirected to `/dashboard` (Alumni variant) | Authenticated; Alumni dashboard rendered with mentorship stats | **PASS** |
| **AUTH-03** | Valid Admin Login with MFA | Admin (`admin.demo@jklu.edu.in`) | Correct password + 6-digit TOTP | Password verified; `TotpMfaVerifyModal` opens; TOTP accepted; AAL2 verified; redirects to `/admin` | Authenticated with AAL2; Admin console loaded | **PASS** |
| **AUTH-04** | Invalid Password Attempt | Student / Alumni | Incorrect password string | Auth error; toast: "Invalid login credentials. Please try again." | Error banner shown; session rejected | **PASS** |
| **AUTH-05** | Invalid Email Format | Visitor | `invalid-email-string` | Client-side validation: "Please enter a valid email address." | Form submission blocked; field highlighted red | **PASS** |
| **AUTH-06** | Student Domain Enforcement | Visitor (Student Signup) | Non-JKLU email (`student@gmail.com`) | Validation regex triggers: "Must be a valid @jklu.edu.in institutional email" | Registration blocked; field error banner rendered | **PASS** |
| **AUTH-07** | Admin MFA Rejection | Admin | Incorrect 6-digit TOTP code | Modal displays: "Invalid authentication code. Please check your authenticator app." | AAL2 elevation denied; admin console blocked | **PASS** |
| **AUTH-08** | Admin Route AAL1 Denial | Admin / Student | Direct navigation to `/admin` without AAL2 | Route guard intercepts; redirect to login or MFA challenge | Direct access prevented; institutional data shielded | **PASS** |
| **AUTH-09** | Expired Email Link Recovery | Visitor | `#error_code=otp_expired` in URL | `AccountStatusBanner` displays expired notification; offers 1-click resend button | Banner rendered; resend email dispatched | **PASS** |
| **AUTH-10** | Suspended Account Access | User flagged `SUSPENDED` | Valid login credentials | Login allowed, but immediately routed to `/suspended`; navigation links disabled | Suspended compliance screen displayed; features locked | **PASS** |

---

## 2. Role-Based Route Protection & Permissions Matrix

| Test ID | Route Attempted | Authenticated Role | Expected Behavior | Actual Behavior | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **RBAC-01** | `/admin` | Unauthenticated | Redirect to `/login?from=/admin` | Redirected cleanly to login portal | **PASS** |
| **RBAC-02** | `/admin` | STUDENT | Access Denied; redirect to `/dashboard` with 403 alert | Blocked at route guard; student kept in student portal | **PASS** |
| **RBAC-03** | `/admin` | ALUMNI | Access Denied; redirect to `/dashboard` with 403 alert | Blocked at route guard; alumni kept in alumni portal | **PASS** |
| **RBAC-04** | `/profile` (Direct ID Edit) | STUDENT (User A) | Student A cannot modify Student B's row in `profiles` | PostgreSQL RLS policy `profiles_update_own` rejects update | **PASS** |
| **RBAC-05** | `/sessions?tab=availability`| STUDENT | Availability tab hidden or redirects; student cannot declare mentorship hours | Student sees discovery/sessions tabs only | **PASS** |
| **RBAC-06** | `/sessions?tab=discovery` | ALUMNI | Discovery tab hidden; alumni guided to their own session manager and requests | Tab filtered from alumni view | **PASS** |
| **RBAC-07** | Send Connection to Admin | STUDENT / ALUMNI | Connection to Administrator explicitly denied | "Cannot connect with administrative accounts" message | **PASS** |

---

## 3. End-to-End Functional Workflows

| Test ID | Workflow Name | Steps Taken | Expected Outcome | Verification Evidence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **E2E-01** | Student-to-Alumni Connection | 1. Student opens Directory.<br>2. Filters by IET Department.<br>3. Clicks "Connect" on Alumni profile.<br>4. Adds personalized note.<br>5. Submits request.<br>6. Alumni receives real-time notification.<br>7. Alumni accepts request. | Connection record created in `connections` table. Mutual connection visible on both dashboards. | Verified via `verify-m3-networking.ts` and UI screenshots. | **PASS** |
| **E2E-02** | 45-Minute Mentorship Lifecycle | 1. Student books available alumni slot.<br>2. Session scheduled.<br>3. Student attempts early join $\rightarrow$ **Blocked**.<br>4. Clock reaches session start $\rightarrow$ Join button unlocks.<br>5. 45-min timer runs.<br>6. Clock passes end time $\rightarrow$ Join locks; session transitions to `AWAITING_COMPLETION`.<br>7. Participant marks complete.<br>8. Student submits 5-star rating & review. | Full lifecycle transitions smoothly. Status reaches `COMPLETED`. Feedback recorded in `session_feedback`. | Verified via `verify-mentorship-profile-hierarchy.ts`. | **PASS** |
| **E2E-03** | Career Application & Referral | 1. Alumni posts job posting.<br>2. Admin approves in Moderation Queue.<br>3. Student views job in Careers hub.<br>4. Student applies with PDF resume.<br>5. Student requests alumni referral with note.<br>6. Alumni reviews candidate details in Referral Inbox.<br>7. Alumni marks referral "Referred". | Resume securely stored in Supabase Storage. Referral status updated in database. Student receives notification. | Verified via `verify-m5-careers-referrals.ts`. | **PASS** |
| **E2E-04** | Institutional Student Verification | 1. Student registers with `@jklu.edu.in`.<br>2. Profile marked pending verification.<br>3. Admin navigates to `/admin/verifications`.<br>4. Method A displays matching institutional roster entry.<br>5. Admin clicks "Confirm Approval" with reason.<br>6. RPC `admin_verify_student_enrollment()` executes. | Student status updated to `ACTIVE`. Read-only roll number and academic cards populated. Student notified. | Verified via `verify-student-verification-repair.ts`. | **PASS** |
| **E2E-05** | Academic Hierarchy & Roll Allocator | 1. Admin opens `/admin/roster` Hierarchy tab.<br>2. Tree displays IET $\rightarrow$ B.Tech $\rightarrow$ 2024.<br>3. Admin selects unallocated cohort.<br>4. Clicks "Roll Allocator".<br>5. Inputs starting sequence (e.g. 2024BTECH001).<br>6. System assigns sequential roll numbers. | Roll numbers allocated without collisions. Academic tree updates counts in real-time. | Verified via `verify-mentorship-profile-hierarchy.ts`. | **PASS** |

---

## 4. Edge Cases, Race Conditions & Error Handling

| Test ID | Edge Case Scenario | Test Mechanism | System Defensive Behavior | Outcome | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **EDGE-01** | Early Mentorship Join Attempt | User clicks "Join Meeting" before `scheduled_at` timestamp | Client prevents link opening; error code `SESSION_NOT_STARTED` displayed. | User blocked from joining prematurely; meeting privacy preserved. | **PASS** |
| **EDGE-02** | Late Mentorship Join Attempt | User clicks "Join Meeting" after `scheduled_at + 45 minutes` | Client prevents link opening; error code `SESSION_JOIN_CLOSED` displayed. | Meeting URL withheld; session transitions to completion phase. | **PASS** |
| **EDGE-03** | Duplicate Session Feedback | Student submits second feedback submission for same session | Database unique constraint on `(session_id, student_id)` rejects insert. | UI detects existing review; feedback form disabled. | **PASS** |
| **EDGE-04** | Double Booking of Mentor Slot | Two students simultaneously attempt to book same time slot | PostgreSQL row lock & unique index on `(mentor_id, start_time)` prevents collision. | First student succeeds; second student alerted with "Slot no longer available". | **PASS** |
| **EDGE-05** | Self-Connection Attempt | User crafts API request to connect with their own `auth.uid()` | Database check constraint `sender_id != recipient_id` rejects insert. | HTTP 400 error; connection prevented. | **PASS** |
| **EDGE-06** | Invalid Roster CSV File | Admin uploads malformed CSV missing required headers | Importer parses headers; displays exact error: "Missing required column: Institute/Roll Number". | Upload aborted; database unchanged. | **PASS** |
| **EDGE-07** | Invalid File Format for Resume | Student attempts to upload `.exe` or `.zip` as resume | File picker restricts to `.pdf`, `.doc`, `.docx`; client file validation rejects file. | Upload denied; error: "Only PDF, DOC, and DOCX files under 5MB are accepted". | **PASS** |
| **EDGE-08** | Admin Account Suspension Protection | Attempt to suspend root institutional administrator | Admin RPC check prevents root administrator self-suspension or lockout. | Action denied; error: "Root administrator cannot be suspended". | **PASS** |
