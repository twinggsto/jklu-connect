# JKLU CONNECT — Complete Product Feature Inventory

**Project:** JKLU Connect — Alumni & Student Networking Platform  
**Production URL:** [https://jklu-connect.pages.dev](https://jklu-connect.pages.dev)  
**Database Backend:** Supabase (PostgreSQL 17.11, ap-south-1 Mumbai)  
**Frontend Stack:** React 18, TypeScript 5.5, Tailwind CSS, Lucide Icons, Vite  
**Documentation Version:** 1.0.0 (Production Release Verification)

---

## 1. Executive Summary & Routing Topology

JKLU Connect is an enterprise-grade university networking, mentorship, and career placement platform built specifically for JK Lakshmipat University. The application implements strict multi-role governance (Student, Alumni, Administrator) enforced at both the client routing layer and the database layer through 56 PostgreSQL Row Level Security (RLS) policies and Auth Level 2 (AAL2) Time-Based One-Time Password (TOTP) Multi-Factor Authentication.

### Complete Route Map

| Route Path | Access Level | Primary Feature Component | Protected Guard | Description & Permissions |
| :--- | :--- | :--- | :--- | :--- |
| `/` | Public | `LandingPage.tsx` | None | University portal landing page with real-time community statistics and 3D interactive alumni globe. |
| `/login` | Public | `LoginForm.tsx` | Unauthenticated / Redirect | Unified authentication portal with password reveal, inline validation, error banners, and AAL2 TOTP challenge modal. |
| `/signup` | Public | `SignupRouteShell.tsx` | Unauthenticated / Redirect | Role-segmented registration tab container (`StudentSignUpForm` & `AlumniSignUpForm`). |
| `/forgot-password` | Public | `ForgotPasswordPage.tsx` | None | Self-service password recovery flow generating Supabase recovery tokens. |
| `/reset-password` | Public | `ResetPasswordPage.tsx` | Token Enforced | Secure password reset input with real-time complexity validation. |
| `/suspended` | Restricted | `SuspendedPage.tsx` | Suspended Role Guard | Institutional compliance screen displayed to accounts flagged `SUSPENDED` by administration. |
| `/dashboard` | Protected (AAL1+) | `DashboardRouteShell.tsx` | Role-Aware Protected | Dynamic role-specific landing dashboard: Student (mentorship & applications), Alumni (mentees & network), Admin (governance metrics). |
| `/profile` | Protected (AAL1+) | `ProfilePage.tsx` | Auth & Isolation Guard | Strict `auth.uid()` scoped profile view with immutable academic records and role-specific editor modal. |
| `/directory` | Protected (AAL1+) | `DirectoryRouteShell.tsx` | Student / Alumni | Campus directory with multi-facet filtering (Institute, Department, Domain, Skills, Mentors-Only) and profile detail modal. |
| `/requests` | Protected (AAL1+) | `RequestsRouteShell.tsx` | Student / Alumni | Networking hub managing mutual connections, incoming requests, outgoing invitations, and blocked users. |
| `/network` | Protected (Alias) | `RequestsRouteShell.tsx` | Student / Alumni | Alias route redirecting seamlessly to `/requests?tab=received`. |
| `/sessions` | Protected (AAL1+) | `SessionsRouteShell.tsx` | Role-Partitioned | Mentorship ecosystem: Discovery, Slot Booking, 45-minute Live Sessions, Feedback, and Alumni Availability. |
| `/mentorship` | Protected (Alias) | `SessionsRouteShell.tsx` | Role-Partitioned | Alias route redirecting to `/sessions?tab=requests`. |
| `/mentorship/sessions` | Protected (Alias) | `SessionsRouteShell.tsx` | Role-Partitioned | Alias route redirecting to `/sessions?tab=sessions`. |
| `/careers` | Protected (AAL1+) | `CareersRouteShell.tsx` | Role-Partitioned | Job portal: Discover listings, Submit applications with resume, Request alumni referrals, Post opportunities (Alumni/Admin). |
| `/careers/referrals` | Protected (Alias) | `CareersRouteShell.tsx` | Role-Partitioned | Alias route redirecting to `/careers?tab=referrals`. |
| `/notifications` | Protected (AAL1+) | `NotificationsPage.tsx` | All Authenticated | Centralized notification history with read/unread status, category filtering, and direct deep-links. |
| `/admin` | Protected (AAL2) | `AdminRouteShell.tsx` | `AdminRoute` (AAL2 Gate) | Institutional governance console: Overview, User Management, Student Verification, Alumni Verification, Roster CSV, Academic Hierarchy, Mentorship Oversight, Opportunity Moderation, and Audit Logs. |
| `*` | Public | `NotFoundPage.tsx` | Fallback | Catch-all 404 handler with university branding and safe return-to-home navigation. |

---

## 2. Feature-by-Feature Matrix

### Module 1: Authentication, Identity & Multi-Factor Access Control (M2)

| Feature | Persona | Route / Component | Database Entities & RPCs | Screenshot Reference | Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Landing Hero & Public Stats** | Public | `LandingPage.tsx` | `profiles`, `mentorship_sessions` | `landing-desktop.png`, `audit-desktop-landing-1440.png` | Verified |
| **Interactive 3D Alumni Globe** | Public | `AlumniGlobe.tsx` | Public profile coordinates | `batch2-globe-1440.png`, `globe-closeup-desktop.png` | Verified |
| **Unified Portal Login** | Public | `LoginForm.tsx` | `auth.users`, `profiles` | `login-desktop-1440.png` | Verified |
| **Password Reveal Toggle** | Public | `LoginForm.tsx` | Client State | `login-desktop-1440.png` | Verified |
| **AAL2 TOTP MFA Gate** | Admin | `TotpMfaVerifyModal.tsx` | `auth.mfa_factors`, Supabase AAL2 | `login-mfa-modal-1440.png` | Verified |
| **Student Registration (`@jklu.edu.in`)** | Visitor | `StudentSignUpForm.tsx` | `auth.signUp()`, `handle_new_user()` | `student-signup-1440.png` | Verified |
| **Student Domain Rejection** | Visitor | `StudentSignUpForm.tsx` | Domain validation regex | `student-signup-domain-error-1440.png` | Verified |
| **Alumni Registration & Document Upload** | Visitor | `AlumniSignUpForm.tsx` | Storage bucket `verification-documents` | `alumni-signup-categories-1440.png` | Verified |
| **Self-Service Password Recovery** | Visitor | `ForgotPasswordPage.tsx` | `auth.resetPasswordForEmail()` | `forgot-password-1440.png` | Verified |
| **Expired Link & Recovery Banner** | Public | `AccountStatusBanner.tsx` | Hash param parser | `stabilization-login-otp-expired-1440.png` | Verified |
| **Account Suspension Shield** | Restricted | `SuspendedPage.tsx` | `profiles.account_status = 'SUSPENDED'` | `suspended-account-1440.png` | Verified |

---

### Module 2: User Profiles & Academic Data Isolation (M2)

| Feature | Persona | Route / Component | Database Entities & RPCs | Screenshot Reference | Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Student Profile View** | Student | `ProfilePage.tsx` | `profiles`, `student_profiles` | `batch4-profile-desktop-contrast-1440.png` | Verified |
| **Read-Only Institutional Cards** | Student | `ProfilePage.tsx` | `institutional_roster` linkage | `batch5-pending-student-profile-1440.png` | Verified |
| **Scoped Profile Editor Modal** | Student | `ProfileEditor.tsx` | `profiles` (isolated update) | `profile-student-editor-mobile-390.png` | Verified |
| **Alumni Profile View** | Alumni | `ProfilePage.tsx` | `profiles`, `alumni_profiles` | `stabilization-profile-1440.png` | Verified |
| **Alumni Verification Badge** | Alumni | `ProfilePage.tsx` | `alumni_verifications.status` | `audit-desktop-alumni-sessions-1440.png` | Verified |
| **Alumni Profile Editor** | Alumni | `ProfileEditor.tsx` | Role-specific company/title fields | `profile-alumni-editor-mobile-375.png` | Verified |
| **Location Privacy Controls** | All | `ProfileEditor.tsx` | `profiles.location_privacy_level` | `stabilization-profile-1440.png` | Verified |

---

### Module 3: Networking & Connection Management (M3)

| Feature | Persona | Route / Component | Database Entities & RPCs | Screenshot Reference | Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Directory Search & Multi-Filters** | Student/Alumni | `DirectoryRouteShell.tsx` | `profiles`, `departments` | `directory-desktop.png`, `audit-tablet-directory-1024.png` | Verified |
| **Technical Domain Dropdowns** | Student/Alumni | `DirectoryFilterBar.tsx` | IET / IM / IOD classifications | `stabilization-directory-1440.png` | Verified |
| **Mentors-Only Toggle** | Student | `DirectoryFilterBar.tsx` | `mentor_profiles.is_active` | `mentor-discovery-desktop.png` | Verified |
| **Profile Detail Modal** | Student/Alumni | `ProfileDetailModal.tsx` | Public profile payload | `directory-desktop.png` | Verified |
| **Send Connection Request Modal** | Student/Alumni | `SendConnectionModal.tsx` | `connection_requests` (insert) | `batch5-student-connections-1440.png` | Verified |
| **Mutual Connections Management** | Student/Alumni | `ConnectionManager.tsx` | `connections` table, bi-directional query | `batch5-alumni-connections-1440.png` | Verified |
| **Received / Sent Request Tabs** | Student/Alumni | `ConnectionManager.tsx` | `connection_requests` table | `batch5-student-connections-1440.png` | Verified |
| **Admin Connection Denial** | Student/Alumni | `SendConnectionModal.tsx` | Target role check | `batch5-student-connections-1440.png` | Verified |

---

### Module 4: Mentorship Lifecycle & Scheduling (M4)

| Feature | Persona | Route / Component | Database Entities & RPCs | Screenshot Reference | Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Mentor Discovery Hub** | Student | `MentorDiscovery.tsx` | `mentor_profiles`, `mentor_topics` | `mentor-discovery-desktop.png` | Verified |
| **Mentor Booking Modal** | Student | `BookingModal.tsx` | `mentor_availability` lookup | `student-booking-modal-1440.png` | Verified |
| **Alumni Availability Manager** | Alumni | `AvailabilityEditor.tsx` | `mentor_availability` (insert/delete) | `alumni-availability-1440.png` | Verified |
| **Mentorship Requests Inbox** | Alumni | `MentorshipRequestsManager.tsx`| `mentorship_requests` (status transition) | `alumni-mentorship-hub-1440.png` | Verified |
| **Active 45-Minute Sessions Manager**| Student/Alumni | `SessionsManager.tsx` | `mentorship_sessions` table | `audit-desktop-alumni-sessions-1440.png` | Verified |
| **10-Second Live Countdown Timer** | Student/Alumni | `SessionsManager.tsx` | Client clock sync with scheduled time | `batch5-student-mentorship-sessions-1440.png` | Verified |
| **Early Join Prevention Lock** | Student/Alumni | `SessionsManager.tsx` | `SESSION_NOT_STARTED` lock | `batch5-student-mentorship-sessions-1440.png` | Verified |
| **Post-End Join Expiration** | Student/Alumni | `SessionsManager.tsx` | `SESSION_JOIN_CLOSED` lock | `mentorship-sessions-tablet-768.png` | Verified |
| **Session Completion Action** | Student/Alumni | `SessionsManager.tsx` | `complete_mentorship_session()` RPC | `batch5-alumni-mentorship-sessions-1440.png` | Verified |
| **Post-Session Feedback Modal** | Student | `SessionFeedbackModal.tsx` | `session_feedback` (1-5 star + review) | `student-booking-modal-1440.png` | Verified |
| **Admin Mentorship Oversight** | Admin | `AdminMentorshipOversight.tsx`| Global aggregated session metrics | `batch4-admin-mentorship-oversight-1440.png` | Verified |

---

### Module 5: Careers, Job Postings & Referral System (M5)

| Feature | Persona | Route / Component | Database Entities & RPCs | Screenshot Reference | Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Career Opportunities Discovery** | Student/Alumni | `CareersRouteShell.tsx` | `opportunities` (moderated view) | `audit-standard-careers-1280.png` | Verified |
| **Job Application Submission** | Student | `ApplicationSubmitModal.tsx` | `job_applications`, storage `resumes` | `student-job-application-modal-1440.png` | Verified |
| **Referral Request Submission** | Student | `ReferralRequestModal.tsx` | `referral_requests` table | `batch5-careers-referrals-contrast-1440.png` | Verified |
| **Post Opportunity Modal** | Alumni/Admin | `OpportunityFormModal.tsx` | `opportunities` (insert pending review) | `alumni-post-job-modal-1440.png` | Verified |
| **My Applications Tracker** | Student | `CareersRouteShell.tsx` | `job_applications` (student filtered) | `audit-standard-careers-1280.png` | Verified |
| **My Referral Requests** | Student | `CareersRouteShell.tsx` | `referral_requests` (student filtered) | `batch5-careers-referrals-contrast-1440.png` | Verified |
| **Alumni Referrals Inbox & Decision**| Alumni | `CareersRouteShell.tsx` | `referral_requests` (alumni filtered) | `batch5-careers-referrals-contrast-1440.png` | Verified |
| **Admin Opportunity Moderation** | Admin | `OpportunityModerationQueue.tsx`| `opportunities.is_active`, approval | `admin-opportunities-desktop.png` | Verified |

---

### Module 6: Institutional Administration & Academic Governance (M6)

| Feature | Persona | Route / Component | Database Entities & RPCs | Screenshot Reference | Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Admin Governance Dashboard** | Admin | `AdminOverviewDashboard.tsx` | System metrics RPC, KPI aggregates | `audit-desktop-admin-overview-1440.png` | Verified |
| **User Directory & Account Suspension** | Admin | `UserManagementTable.tsx` | `profiles.account_status`, suspend RPC | `audit-desktop-admin-users-1440.png` | Verified |
| **User Details Slide-Over Drawer** | Admin | `UserManagementTable.tsx` | Full composite user metadata | `batch4-admin-user-details-sheet-1440.png` | Verified |
| **Student Roster Comparison (Method A)**| Admin | `AlumniVerificationManagement.tsx`| `institutional_roster` match preview | `batch5-admin-student-verify-1440.png` | Verified |
| **Manual Student Approval (Method B)** | Admin | `AlumniVerificationManagement.tsx`| `admin_verify_student_enrollment()` | `batch5-admin-student-verify-1440.png` | Verified |
| **Institutional Roster CSV Importer** | Admin | `StudentCsvRosterImporter.tsx` | `institutional_roster` bulk upsert | `batch4-admin-roster-csv-importer-1440.png` | Verified |
| **Alumni Degree Document Review** | Admin | `AlumniVerificationManagement.tsx`| `alumni_verifications` status update | `admin-verifications-desktop.png` | Verified |
| **Academic Hierarchy Explorer** | Admin | `AcademicHierarchyExplorer.tsx`| Hierarchical roll structure queries | `hierarchy-desktop-1440.png` | Verified |
| **Roll Number Sequence Allocator** | Admin | `AcademicHierarchyExplorer.tsx`| Roll sequence allocation modal | `hierarchy-roll-allocator-tablet-1024.png` | Verified |
| **Immutable Administrative Audit Trail**| Admin | `AuditLogViewer.tsx` | `audit_logs` (read-only immutable) | `admin-audit-trail-1440.png` | Verified |

---

### Module 7: Notification Center & Realtime Synchronization (M7)

| Feature | Persona | Route / Component | Database Entities & RPCs | Screenshot Reference | Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Header Notification Bell & Unread Badge**| All | `NotificationBell.tsx` | `notifications` count query & Realtime | `stabilization-notifications-drawer-1440.png` | Verified |
| **Notification Slide-Over Drawer** | All | `NotificationCenterDrawer.tsx`| `notifications` table, quick mark-read | `stabilization-notifications-drawer-1440.png` | Verified |
| **Dedicated Notifications Page** | All | `NotificationsPage.tsx` | `notifications` full paginated history | `student-notifications-page-1440.png` | Verified |
| **Deep-Linking Action Payloads** | All | `NotificationItem.tsx` | JSONB `data.link` route resolution | `notifications-desktop.png` | Verified |
