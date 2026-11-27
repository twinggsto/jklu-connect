# JKLU CONNECT — Presentation Notes, Speaker Script & Technical Viva Guide

**Project:** JKLU Connect — Alumni & Student Networking Platform  
**Target Audience:** University Leadership, Faculty Evaluation Committee, External Technical Examiners, and Software Architects  
**Presentation Deck:** `JKLU_Connect_Complete_Product_Demo.pptx` (16:9 Widescreen)  
**Total Slides:** 76 Slides  
**Estimated Presentation Duration:** 45 – 60 minutes

---

## Part 1: Presentation Delivery Strategy & Timing

| Section | Slide Range | Target Duration | Primary Speaker Focus |
| :--- | :--- | :--- | :--- |
| **Section 1: Introduction & Product Overview** | Slides 1 – 6 | 5 minutes | Institutional vision, solving alumni disconnection, multi-persona ecosystem, and system topology. |
| **Section 2: Authentication & Security** | Slides 7 – 16 | 7 minutes | Zero-trust authentication, `@jklu.edu.in` domain lock, AAL2 TOTP MFA for admins, and self-service recovery. |
| **Section 3: Student Portal Walkthrough** | Slides 17 – 32 | 12 minutes | Student journey: read-only academic cards, directory filters, networking, 45-min mentorship lifecycle, careers, and notifications. |
| **Section 4: Alumni Portal Walkthrough** | Slides 33 – 43 | 8 minutes | Alumni engagement: giving back, availability management, mentee requests, job posting, and referral reviews. |
| **Section 5: Admin Governance Portal** | Slides 44 – 56 | 10 minutes | Institutional governance: live KPIs, student verification (Methods A & B), CSV roster importer, academic hierarchy, and audit trail. |
| **Section 6: Cross-Portal Workflows** | Slides 57 – 61 | 6 minutes | End-to-end multi-role interactions: student-to-alumni connection, mentorship lifecycle, career referral, and graduation lifecycle. |
| **Section 7: Technical Architecture & Security** | Slides 62 – 69 | 7 minutes | 7-module architecture, Chen ERD, 56 RLS policies, Supabase Realtime, and zero-cost Cloudflare Pages hosting. |
| **Section 8: Edge Cases & Error Defense** | Slides 70 – 75 | 5 minutes | Defensive programming: domain enforcement, join time locks, concurrency controls, and responsive breakpoints. |
| **Summary & Viva Defense Q&A** | Slide 76 | 10+ minutes | Final metrics, technical achievements, and committee question-and-answer session. |

---

## Part 2: Slide-by-Slide Speaker Notes & Technical Talking Points

### Section 1: Introduction & Product Overview (Slides 1–6)

#### Slide 1: Cover Slide
- **Script:** "Good morning, respected members of the evaluation committee and faculty colleagues. Today, we are proud to present JKLU Connect — the comprehensive, enterprise-grade alumni networking, mentorship, and career placement platform built specifically for JK Lakshmipat University."
- **Key Talking Points:** Production-ready system deployed live at `https://jklu-connect.pages.dev`, backed by PostgreSQL 17 on Supabase, built with zero software license cost.

#### Slide 2: What is JKLU Connect?
- **Script:** "JKLU Connect bridges the critical gap between current students, esteemed alumni across the globe, and university administrators. It provides a secure, single-pane ecosystem for professional networking, 1-on-1 mentorship, campus placement referrals, and academic governance."
- **Key Talking Points:** Highlights real university emblems, brand identity, live metrics, and real-time community indicators.

#### Slide 3: The Problem
- **Script:** "Historically, university alumni data decays rapidly after graduation. Students lack structured access to senior alumni in top tech companies, mentorship happens informally without accountability, and career referrals get lost in scattered WhatsApp or LinkedIn messages."
- **Key Talking Points:** Emphasize the institutional pain points: unverified accounts, lack of scheduling structure, and zero administrative oversight.

#### Slide 4: The Solution
- **Script:** "JKLU Connect resolves these challenges through a centralized, role-governed platform. Academic credentials are authenticated against university rosters, mentorship sessions follow a structured 45-minute lifecycle with mandatory feedback, and career opportunities feature an integrated referral workflow."
- **Key Talking Points:** Integrated campus ecosystem, verified identities, and automated governance.

#### Slide 5: User Roles & Personas
- **Script:** "The platform defines three distinct, strictly partitioned user personas: Students, who explore mentors and apply for opportunities; Alumni, who share industry expertise and offer referrals; and Administrators, who govern academic verifications and platform security."
- **Key Talking Points:** Each role is guarded by strict database policies; users cannot elevate privileges or access prohibited routes.

#### Slide 6: Complete Product Architecture & System Topology
- **Script:** "Architecturally, JKLU Connect adopts a modern Jamstack topology. The frontend is built with React 18, TypeScript, and Tailwind CSS, hosted globally on Cloudflare Pages edge network. The backend is powered by Supabase with PostgreSQL 17, providing real-time websockets, storage, and row-level security."
- **Key Talking Points:** Zero-cost architecture constraint satisfied; enterprise-grade performance with sub-50ms TTFB worldwide.

---

### Section 2: Authentication, Login and Registration (Slides 7–16)

#### Slide 7: Landing Page & Public Presence
- **Script:** "The public landing page welcomes visitors with real-time university metrics — verified alumni count, active student mentees, completed mentorship hours — and an interactive 3D alumni globe showing our graduates across continents."
- **Key Talking Points:** Emphasize that all numbers are live aggregates from PostgreSQL, not hardcoded marketing figures.

#### Slide 8: Portal Entry and Login
- **Script:** "The unified login portal supports seamless credential entry with password reveal toggles, inline email syntax validation, and immediate detection of account status."
- **Key Talking Points:** Highlights accessibility, clean typography, and defensive client-side validation.

#### Slide 9: Valid Login — Student Experience
- **Script:** "When a student authenticates, the system inspects their profile role in `profiles`, determines their enrollment status, and immediately routes them to the customized Student Dashboard."
- **Key Talking Points:** Zero latency role resolution; session tokens persisted securely in client storage.

#### Slide 10: Valid Login — Alumni Experience
- **Script:** "Alumni authentication follows a similar streamlined path, routing directly to the Alumni Dashboard with mentorship availability controls and mentee requests."
- **Key Talking Points:** Alumni verification status badge displayed prominently.

#### Slide 11: Valid Login — Administrator & TOTP MFA Challenge
- **Script:** "Administrative access enforces strict Auth Level 2 (AAL2) security. Even with valid credentials, the administrator is presented with a Time-Based One-Time Password modal requiring a 6-digit authenticator app code before any administrative route can be accessed."
- **Key Talking Points:** Demonstrates compliance with ADR-001; prevents credential theft from compromising university records.

#### Slide 12: Invalid Email & Password Error Handling
- **Script:** "We treat error handling as a first-class feature. Invalid credentials trigger descriptive, friendly toast alerts without revealing whether the email or password was the specific cause of failure, preventing user enumeration attacks."
- **Key Talking Points:** Security best practices: timing attack prevention and clean visual feedback.

#### Slide 13: Password Recovery & Expired Link Handling
- **Script:** "Our self-service password recovery flow generates secure Supabase recovery tokens. If a user clicks an expired email link, the system intercepts the `#error_code=otp_expired` fragment and offers a 1-click recovery resend card."
- **Key Talking Points:** Solves a major pain point in institutional email environments where link pre-fetching or delays occur.

#### Slide 14: Student Registration & Domain Lock
- **Script:** "Student onboarding strictly mandates a valid `@jklu.edu.in` email address. Any attempt to register with a personal email domain like Gmail or Yahoo is rejected immediately by regex validation before reaching the database."
- **Key Talking Points:** Preserves institutional boundary; prevents non-university individuals from creating student accounts.

#### Slide 15: Alumni Registration & Degree Verification Upload
- **Script:** "Alumni registration collects graduation year, institute, degree program, and provides a secure file uploader for graduation degree certificates or student ID scans, which route to an admin verification queue."
- **Key Talking Points:** Ensures only legitimate graduates receive verified alumni privileges.

#### Slide 16: Email Verification & Account Status Banners
- **Script:** "Upon registration, users receive an email verification link. Prior to verification or admin linkage, an informative account status banner guides them on pending steps without locking them out unnecessarily."
- **Key Talking Points:** Clear state communication; transparent user journey.

---

### Section 3: Student Portal: Complete Feature Walkthrough (Slides 17–32)

#### Slide 17: Student Dashboard
- **Script:** "The Student Dashboard is tailored to academic and career advancement. It highlights upcoming mentorship sessions, active connection counts, recommended alumni mentors, and pending job applications."
- **Key Talking Points:** High visual hierarchy; immediate actionable quick links.

#### Slide 18: Student Profile & Read-Only Academic Record
- **Script:** "Student profiles feature an institutional guarantee: academic details such as Roll Number, Institute (IET, IM, IOD), Programme, and Semester are read-only and locked to registrar roster records. Students cannot self-edit their academic credentials."
- **Key Talking Points:** Prevents student credential tampering; establishes verifiable institutional trust.

#### Slide 19: Scoped Student Profile Editor
- **Script:** "Students can customize their professional identity through the Profile Editor — updating their bio, technical skills, GitHub link, LinkedIn profile, portfolio URL, and avatar."
- **Key Talking Points:** Profile updates execute under strict `auth.uid() = id` RLS policies.

#### Slide 20: Directory Search & Multi-Facet Filtering
- **Script:** "The Campus Directory empowers students to discover alumni across departments, graduation years, technical domains (like AI/ML, Cloud Computing, FinTech), and specific skills, with an instant 'Mentors Only' filter."
- **Key Talking Points:** Responsive multi-filter bar; instant search without page reloads.

#### Slide 21: Student Connections & Networking Hub
- **Script:** "The Connections hub manages professional networking through three distinct tabs: Mutual Connections, Incoming Requests, and Outgoing Invitations. Students can send personalized notes when requesting connections."
- **Key Talking Points:** Connections to administrators are blocked by design; mutual connections unlock direct interaction.

#### Slide 22: Profile Privacy & Location Obfuscation
- **Script:** "JKLU Connect respects alumni and student privacy. Users can configure location visibility: exact city, region only, or hidden. The 3D globe displays coordinates with intentional jitter to prevent physical location tracking."
- **Key Talking Points:** Demonstrates privacy-by-design and adherence to student data protection principles.

#### Slide 23: Alumni Mentorship Discovery Hub
- **Script:** "The Mentorship Discovery hub lists alumni who have volunteered as active mentors, showcasing their expertise areas, current employers (e.g. Google, Microsoft, Amazon), and average mentee star ratings."
- **Key Talking Points:** Mentorship topics and ratings aggregated dynamically from completed sessions.

#### Slide 24: Mentorship Request Workflow
- **Script:** "When initiating mentorship, students provide an agenda note outlining their goals — such as resume review, mock interview, or career guidance — allowing mentors to prepare effectively."
- **Key Talking Points:** Structured request payload stored in `mentorship_requests`.

#### Slide 25: Booking & Available Time Slots
- **Script:** "Students book sessions by selecting from the mentor's pre-configured weekly availability slots. Time zone conversions are handled automatically in the browser."
- **Key Talking Points:** PostgreSQL unique constraints prevent double-booking collisions.

#### Slide 26: Mentor Session Management — Student Side
- **Script:** "The Sessions tab manages scheduled meetings. It features an active 10-second live countdown timer, an early-join lock preventing premature entry, and an awaiting-completion state after the 45-minute window expires."
- **Key Talking Points:** The complete session lifecycle: `SCHEDULED` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `AWAITING_COMPLETION` $\rightarrow$ `COMPLETED`.

#### Slide 27: Session Feedback & Rating System
- **Script:** "Following session completion, the student is prompted with a structured feedback modal: 1-to-5 star rating, feedback notes, and mentorship topic tags. Duplicate reviews for the same session are rejected by database unique constraints."
- **Key Talking Points:** Enforces quality and accountability across the mentorship program.

#### Slide 28: Careers & Opportunities Hub
- **Script:** "The Careers hub curates verified job openings, internships, and research opportunities posted by alumni and faculty. Students can filter by full-time, part-time, internship, or remote work."
- **Key Talking Points:** Only admin-moderated opportunities are visible in the public directory.

#### Slide 29: Job Application Submission
- **Script:** "Students apply directly within the platform by uploading their PDF resume and drafting a personalized cover note. Resumes are stored in secure Supabase Storage buckets accessible only to the applicant and the posting alumni."
- **Key Talking Points:** Data isolation prevents competing students from seeing each other's resumes.

#### Slide 30: Student Referral Requests
- **Script:** "Students can request an internal referral from alumni working at target companies, providing their resume and a customized referral pitch."
- **Key Talking Points:** Bridge between campus talent and corporate opportunities.

#### Slide 31: Student Notifications Center
- **Script:** "Real-time in-app notifications alert students when connection requests are accepted, mentorship sessions are confirmed, or referral statuses change, with deep-links directing straight to the relevant feature."
- **Key Talking Points:** Backed by Supabase Realtime websocket subscriptions and PostgreSQL triggers.

#### Slide 32: Student Settings & Responsive Experience
- **Script:** "The student portal is fully responsive, delivering an intuitive mobile experience on 390px screens with responsive bottom navigation and touch-optimized action cards."
- **Key Talking Points:** Mobile-first design ensures accessibility for on-the-go campus use.

---

### Section 4: Alumni Portal: Complete Feature Walkthrough (Slides 33–43)

#### Slide 33: Alumni Dashboard Overview
- **Script:** "The Alumni Dashboard provides a high-level command center for graduates, displaying active mentees, incoming mentorship requests, pending referral reviews, and alumni networking metrics."
- **Key Talking Points:** Streamlined interface focused on high-impact alumni contributions.

#### Slide 34: Alumni Profile & Professional Footprint
- **Script:** "Alumni profiles highlight professional achievements: current company, designation, years of experience, industry domain, graduation year, and official university verification badge."
- **Key Talking Points:** Demonstrates institutional credibility to prospective student mentees.

#### Slide 35: Edit Alumni Profile (Role-Specific Editor)
- **Script:** "Alumni can update their industry experience, job title, company name, and LinkedIn URL. Academic degree data remains locked to official registrar records."
- **Key Talking Points:** Role-partitioned editor modal displays company and mentorship fields instead of student projects.

#### Slide 36: Alumni Networking Hub
- **Script:** "Alumni can connect with fellow graduates across different graduating batches, fostering intra-alumni collaboration, business partnerships, and industry meetups."
- **Key Talking Points:** Multi-batch alumni community building.

#### Slide 37: Alumni Mentorship Availability Manager
- **Script:** "Alumni control their volunteer commitments by defining recurring weekly availability slots: selecting day of the week, start time, end time, and maximum mentees per month."
- **Key Talking Points:** Prevents alumni burnout; gives full scheduling flexibility to working professionals.

#### Slide 38: Incoming Mentorship Requests Management
- **Script:** "When students request mentorship, the alumni receives a detailed request card showing the student's department, GPA, resume, and agenda note, with 1-click Accept or Decline actions."
- **Key Talking Points:** Transparent vetting process before confirming calendar commitments.

#### Slide 39: Alumni Session Management (45-Minute Lifecycle)
- **Script:** "The Alumni Session Manager mirrors the student view with strict synchronization. Alumni can launch the meeting URL during the active window and trigger the Mark Completed action upon finishing."
- **Key Talking Points:** Idempotent completion RPC ensures that whether student or alumni clicks complete, the database transitions consistently.

#### Slide 40: Alumni Session Feedback & Review
- **Script:** "Alumni can review aggregate mentee feedback and ratings on their profile, helping them refine their guidance and track their mentoring impact over time."
- **Key Talking Points:** Reinforces positive reinforcement and recognized university service.

#### Slide 41: Career Opportunities & Job Posting
- **Script:** "Alumni can post employment opportunities from their companies, providing job title, description, application deadlines, and salary brackets. Postings route to the admin moderation queue before publication."
- **Key Talking Points:** Protects students from spam or fraudulent job postings.

#### Slide 42: Alumni Referral Management
- **Script:** "The Referral Inbox allows alumni to review student referral requests, inspect applicant profiles and resumes, and update referral statuses with internal tracking notes."
- **Key Talking Points:** Direct talent pipeline from JKLU into leading corporations.

#### Slide 43: Alumni Notification Center & Drawer
- **Script:** "Alumni stay informed via the notification drawer, receiving alerts for incoming mentee requests, session reminders, and connection invites."
- **Key Talking Points:** Low-friction engagement keeps busy alumni connected.

---

### Section 5: Admin Portal: Complete Administration Demonstration (Slides 44–56)

#### Slide 44: Admin Authentication & Security (AAL2 TOTP)
- **Script:** "Administration of JKLU Connect requires highest-level governance. The admin portal is gated by Auth Level 2 TOTP authentication. Single-factor admin sessions are denied access to sensitive university endpoints."
- **Key Talking Points:** Multi-factor authentication compliance; protects institutional integrity.

#### Slide 45: Admin Dashboard & Governance KPIs
- **Script:** "The Admin Dashboard provides real-time governance intelligence: total registered users, active students, active alumni, pending verification reviews, pending job moderations, suspended accounts, and mentorship completion rates."
- **Key Talking Points:** Institutional governance KPIs replace generic user cards; live SQL aggregates provide exact counts.

#### Slide 46: User Management & Account Suspension
- **Script:** "The User Management table displays all registered accounts with comprehensive search, role filters, and status toggles. Administrators can suspend disruptive accounts with a mandatory audit reason."
- **Key Talking Points:** Root administrator account cannot be suspended, preventing accidental lockout.

#### Slide 47: Student Enrollment Verification (Methods A & B)
- **Script:** "Student verification offers two robust workflows: Method A performs automatic matching against the uploaded registrar roster; Method B provides manual verification where the admin enters Programme, Semester, and Roll Number with mandatory justification."
- **Key Talking Points:** Solves the unverified student onboarding bottleneck reliably.

#### Slide 48: Institutional Roster Management & CSV Importer
- **Script:** "Administrators can bulk-import official registrar rosters via CSV. The importer validates column schemas, detects duplicates, and upserts student records into `institutional_roster`."
- **Key Talking Points:** Bulk onboarding eliminates tedious individual data entry.

#### Slide 49: Alumni Degree Verification Queue
- **Script:** "The Alumni Verification queue displays uploaded graduation certificates and degree documents. Administrators review the credential, verify graduation year, and click Approve or Reject."
- **Key Talking Points:** Maintains the integrity of the verified alumni network.

#### Slide 50: Academic Hierarchy Explorer
- **Script:** "The Academic Hierarchy Explorer visualizes the complete university structure in an interactive tree: Institute (IET, IM, IOD) $\rightarrow$ Degree Programme $\rightarrow$ Cohort Year $\rightarrow$ Student Roster."
- **Key Talking Points:** Direct mapping of university institutional topology into database relations.

#### Slide 51: Roll Number Management & Sequence Allocator
- **Script:** "For newly admitted cohorts, the Roll Sequence Allocator auto-generates sequential, collision-free roll numbers (e.g. 2024BTECH001 through 2024BTECH120) based on institute patterns."
- **Key Talking Points:** Eliminates manual roll number assignment errors.

#### Slide 52: Student-to-Alumni Graduation Lifecycle
- **Script:** "When a graduating batch completes their final semester, administrators can execute the graduation transition RPC, upgrading students to alumni status while preserving their historical records."
- **Key Talking Points:** Seamless identity lifecycle management across the university journey.

#### Slide 53: Admin Mentorship Oversight Dashboard
- **Script:** "The Mentorship Oversight module monitors university-wide mentoring activity: active sessions, completed hours, average ratings, and flagged feedback."
- **Key Talking Points:** Ensures institutional mentorship standards and safeguarding.

#### Slide 54: Opportunity Moderation Queue
- **Script:** "Every job posting submitted by alumni or recruiters enters the moderation queue. Administrators inspect the company, compensation, and description before approving public visibility."
- **Key Talking Points:** Quality control prevents spam and protects student interests.

#### Slide 55: Reports, Moderation & Institutional Governance
- **Script:** "Comprehensive reporting tools allow administrators to export accreditation data, alumni placement metrics, and NAAC/NIRF reporting statistics."
- **Key Talking Points:** Delivers direct administrative value for university accreditation.

#### Slide 56: Administrative Audit Log Viewer
- **Script:** "Every administrative action — user suspension, verification, role change, roster import — is permanently logged in the immutable `audit_logs` table with actor UUID, action type, IP address, and timestamp."
- **Key Talking Points:** Complete regulatory compliance and non-repudiation.

---

### Section 6: Complete Cross-Portal Workflows (Slides 57–61)

#### Slide 57: End-to-End Student-to-Alumni Connection
- **Script:** "Let us trace the complete cross-portal networking journey: Student initiates connection with personalized note $\rightarrow$ Realtime notification received by Alumni $\rightarrow$ Alumni accepts request $\rightarrow$ Mutual connection established $\rightarrow$ Direct communication unlocked."
- **Key Talking Points:** Multi-user state synchronization verified across browser sessions.

#### Slide 58: End-to-End 45-Minute Mentorship Lifecycle
- **Script:** "The mentorship lifecycle spans five distinct phases: 1. Student books slot $\rightarrow$ 2. Early join locked $\rightarrow$ 3. 45-minute live meeting $\rightarrow$ 4. Post-end join closed $\rightarrow$ 5. Mutual completion and student 5-star feedback."
- **Key Talking Points:** Demonstrates state machine rigor and time-based access control.

#### Slide 59: End-to-End Career Referral Lifecycle
- **Script:** "The career workflow connects campus talent to industry: Alumni posts opportunity $\rightarrow$ Admin approves $\rightarrow$ Student submits application with resume $\rightarrow$ Student requests referral $\rightarrow$ Alumni reviews resume and marks Referred."
- **Key Talking Points:** Full talent placement pipeline operational on a single platform.

#### Slide 60: End-to-End Student Verification Lifecycle
- **Script:** "From registration with `@jklu.edu.in` $\rightarrow$ Pending verification state $\rightarrow$ Registrar roster matching $\rightarrow$ Admin confirmation $\rightarrow$ Fully verified student with active permissions."
- **Key Talking Points:** Complete governance loop closing student registration.

#### Slide 61: Student Graduation to Alumni Lifecycle
- **Script:** "The academic identity transition: Enrolled student completes degree requirements $\rightarrow$ Registrar confirms graduation $\rightarrow$ Admin executes batch upgrade $\rightarrow$ Account elevated to Alumni with verified badge."
- **Key Talking Points:** Long-term relationship preserved between student, alumni, and alma mater.

---

### Section 7: Technical Architecture, Database and Security (Slides 62–69)

#### Slide 62: Seven-Module Architecture Design
- **Script:** "The codebase is architected into seven cohesive, loosely coupled functional modules: M1 Foundations, M2 Auth & Profiles, M3 Networking, M4 Mentorship, M5 Careers & Referrals, M6 Admin Governance, and M7 Realtime Notifications."
- **Key Talking Points:** Modular structure enables scalable maintenance and clean feature isolation.

#### Slide 63: Complete Database ER Diagram in Traditional Chen Notation
- **Script:** "Here we present the comprehensive Entity-Relationship Diagram in traditional Chen notation, visualizing all 17 database entities, weak entities, multivalued attributes, relationships, cardinalities (1:1, 1:N, M:N), and participation constraints."
- **Key Talking Points:** Highlight exact Chen symbols: rectangles for strong entities, double rectangles for weak entities, diamonds for relationships, ellipses for attributes, and double ellipses for multivalued attributes.

#### Slide 64: Database Schema & Relational Integrity
- **Script:** "The schema comprises 17 PostgreSQL tables enforcing strict primary keys, foreign key cascades, check constraints (such as `scheduled_at < end_time` and `rating BETWEEN 1 AND 5`), and unique composite indices."
- **Key Talking Points:** Relational integrity guarantees that orphan records and invalid states are impossible at the database level.

#### Slide 65: Row Level Security (RLS) & Multi-Tenant Data Isolation
- **Script:** "Security is not left to frontend guards alone. We have authored and verified 56 PostgreSQL Row Level Security policies. Users can only query and mutate records permitted by their authenticated `auth.uid()` and verified role."
- **Key Talking Points:** Even if a malicious user bypasses the React frontend using curl or Postman, the database returns empty sets or permission denied.

#### Slide 66: Notifications & Realtime Synchronization Architecture
- **Script:** "Our notification engine leverages PostgreSQL triggers that emit events into the `notifications` table on critical actions, paired with Supabase Realtime websocket subscriptions that push alerts directly to the client within 15 milliseconds."
- **Key Talking Points:** Eliminates polling; delivers instant, responsive user experience.

#### Slide 67: Mentorship Concurrency, Timers & Idempotent RPCs
- **Script:** "To prevent race conditions during simultaneous booking or completion, mentorship actions execute inside atomic database transactions and idempotent stored procedures (`complete_mentorship_session()`)."
- **Key Talking Points:** Eliminates duplicate completion events or double-booking collisions.

#### Slide 68: Application Deployment, Hosting & Zero-Cost CI/CD
- **Script:** "JKLU Connect is deployed in production on Cloudflare Pages connected to our GitHub repository. With global CDN caching, asset compression, and edge routing, the platform incurs exactly $0.00 in hosting and software licensing costs."
- **Key Talking Points:** Satisfies institutional zero-cost constraint while providing enterprise availability.

#### Slide 69: Quality Assurance & Automated Test Suite
- **Script:** "Our engineering process included comprehensive end-to-end automated verification scripts executing over 100 test cases across authentic Supabase accounts, Chrome CDP headless captures, and multi-viewport regression checks."
- **Key Talking Points:** 100% test pass rate across all audit milestones.

---

### Section 8: Edge Cases and Error Defense (Slides 70–75)

#### Slide 70: Edge Cases: Authentication & MFA Failures
- **Script:** "We rigorously tested authentication edge cases: invalid email formatting, non-JKLU domains, incorrect passwords, expired magic links, missing AAL2 elevation, and unauthorized role switches."
- **Key Talking Points:** Every edge case is met with defensive recovery paths and clear UI feedback.

#### Slide 71: Edge Cases: Mentorship Timing Locks & Lockouts
- **Script:** "The mentorship timer enforces strict physical boundaries: early join attempts return `SESSION_NOT_STARTED`, while post-end join attempts return `SESSION_JOIN_CLOSED`, preventing unauthorized meeting access."
- **Key Talking Points:** Privacy protection for both mentors and mentees.

#### Slide 72: Edge Cases: Concurrency & Duplicate Feedback Prevention
- **Script:** "Database unique constraints prevent duplicate reviews, while advisory locks and check constraints block simultaneous double-bookings and self-connections."
- **Key Talking Points:** Database-level enforcement guarantees zero corrupt states.

#### Slide 73: Edge Cases: Roster Inconsistencies & Roll Collisions
- **Script:** "The institutional roster importer gracefully handles malformed CSVs, duplicate roll numbers, and missing academic programmes, reporting exact row numbers to the administrator."
- **Key Talking Points:** Resilient data ingestion prevents database pollution.

#### Slide 74: Edge Cases: Privacy Violations & Resume Security
- **Script:** "Storage bucket security policies enforce strict access control: student resumes can only be downloaded by the applicant and the alumnus offering the specific opportunity."
- **Key Talking Points:** Full compliance with student data privacy standards.

#### Slide 75: Responsive Multi-Device Adaptability
- **Script:** "JKLU Connect is engineered for any device: Desktop (1440px), Tablet (1024px & 768px), and Mobile (390px & 375px), ensuring complete accessibility across smartphones, iPads, and laptops."
- **Key Talking Points:** Fully adaptive layout verified across Chrome headless viewports.

---

### Section 9: Conclusion, Viva Defense & Q&A (Slide 76)

#### Slide 76: Project Summary, Technical Achievements & Viva Q&A
- **Script:** "In conclusion, JKLU Connect delivers a complete, verified, enterprise-ready alumni ecosystem for JK Lakshmipat University. It features 17 database tables, 56 RLS policies, 3 strictly partitioned user roles, AAL2 TOTP security, and a 100% test pass rate — deployed live at zero software licensing cost. We now welcome questions from the evaluation committee."
- **Key Talking Points:** Project summary table, production deployment link, and open floor for viva defense.

---

## Part 3: Faculty Evaluation & Viva Defense Q&A Preparation

### Question 1: How do you prevent unauthorized students from joining administrative routes?
- **Answer:** "We enforce security at two distinct layers. In the React client, `AdminRoute` checks `profile.role === 'ADMIN'` and requires `aal === 'aal2'`. If unauthenticated or possessing AAL1 only, the user is redirected immediately. More critically, at the database layer, all administrative tables and stored procedures (such as `institutional_roster` and `admin_verify_student_enrollment`) enforce PostgreSQL Row Level Security policies checking `auth.jwt() ->> 'role' = 'ADMIN'`. Even if an attacker makes direct REST calls using curl, PostgreSQL denies access with a 403 Forbidden."

### Question 2: Why did you choose traditional Chen notation for the database ER diagram?
- **Answer:** "Traditional Chen notation is the gold standard in conceptual database design and academic computer science. It explicitly distinguishes between entities (rectangles), weak entities (double rectangles), relationships (diamonds), single-valued attributes (ellipses), multivalued attributes (double ellipses), and primary keys (underlined). This visual clarity makes complex relational cardinalities (1:1, 1:N, M:N) and total participation constraints immediately apparent, whereas Crow's Foot diagrams often obscure relationship semantics."

### Question 3: How is the 45-minute mentorship duration strictly enforced?
- **Answer:** "Each session record in `mentorship_sessions` stores `scheduled_at` and `end_time` (calculated as `scheduled_at + interval '45 minutes'`). On the frontend, a live timer synchronizes with the server timestamp. The 'Join Meeting' button is disabled before `scheduled_at` (throwing `SESSION_NOT_STARTED`) and disabled after `end_time` (throwing `SESSION_JOIN_CLOSED`). Once the end time passes, the session automatically transitions to `AWAITING_COMPLETION`, unlocking the idempotent `complete_mentorship_session()` RPC."

### Question 4: How does the platform achieve zero software licensing and hosting cost?
- **Answer:** "We maximized free-tier enterprise developer platforms: Cloudflare Pages provides unlimited bandwidth and static edge hosting with zero cost. Supabase's generous free tier provides a dedicated PostgreSQL database, Auth, Storage, and Realtime websockets. The entire frontend uses open-source libraries (React, Tailwind CSS, Lucide Icons, Vite). There are no paid API dependencies or third-party subscription costs."

### Question 5: What prevents a student from submitting multiple positive or negative reviews for a single mentor session?
- **Answer:** "The `session_feedback` table features a unique composite constraint on `(session_id, student_id)`. If a student or script attempts to insert a second review for the same session, PostgreSQL aborts the transaction with error code `23505` (unique_violation). The frontend also checks for existing feedback and disables the feedback button once submitted."
