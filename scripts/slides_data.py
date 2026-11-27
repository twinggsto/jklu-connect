# ==============================================================================
# JKLU CONNECT — Complete 76-Slide Presentation Dataset
# Comprehensive Technical, Functional, and Architectural Slide Definitions
# ==============================================================================

SLIDES = [
    # --------------------------------------------------------------------------
    # SECTION 1: INTRODUCTION AND PRODUCT OVERVIEW (Slides 1-6)
    # --------------------------------------------------------------------------
    {
        "num": 1,
        "type": "hero",
        "section": "Institutional Overview",
        "title": "JKLU CONNECT — Alumni & Student Networking Platform",
        "subtitle": "Complete Product Walkthrough, System Architecture & Institutional Governance Demonstration",
        "screenshot": "audit-desktop-landing-1440.png",
        "bullets": [
            "Official Institutional Platform: Purpose-built for JK Lakshmipat University students, alumni, and administrators.",
            "Unified Campus Ecosystem: Bridges the gap between undergraduate academic study and global corporate careers.",
            "Zero-Trust Architecture: Enforced via PostgreSQL 17 Row Level Security, AAL2 TOTP MFA, and registrar roster verification.",
            "Zero-Cost Infrastructure: Engineered to leverage Cloudflare Pages and Supabase Free Tier at exactly $0.00 spend."
        ],
        "tech": [
            ("17 Tables", "Relational Database Entities"),
            ("56 Policies", "PostgreSQL Row Level Security"),
            ("3 Roles", "Student, Alumni, Admin"),
            ("100% Pass", "Automated QA Verification")
        ],
        "notes": "Good morning respected members of the faculty evaluation committee. Today we present JKLU Connect — the comprehensive, enterprise-grade alumni networking, mentorship, and career placement platform built specifically for JK Lakshmipat University. Deployed live in production at jklu-connect.pages.dev, this platform resolves longstanding alumni data decay and provides structured career mentorship."
    },
    {
        "num": 2,
        "type": "hero",
        "section": "Institutional Overview",
        "title": "What is JKLU Connect?",
        "subtitle": "A Centralized Institutional Bridge for Lifelong Academic & Professional Engagement",
        "screenshot": "community-preview-1440.png",
        "bullets": [
            "Institutional Identity: Rooted in official JKLU domain verification and registrar enrollment records.",
            "Professional Mentorship: Structured 1-on-1 scheduling with active countdowns and mandatory feedback.",
            "Campus Placements: Direct alumni-to-student referral pipeline and verified job opportunities.",
            "Global Community: Interactive 3D alumni globe tracking alumni footprints across international tech hubs."
        ],
        "tech": [
            ("Sub-50ms", "Edge Latency Worldwide"),
            ("PostgreSQL 17", "Robust ACID Backend"),
            ("AAL2 MFA", "Time-Based Authenticator"),
            ("100% Free", "Production Zero-Cost")
        ],
        "notes": "JKLU Connect replaces fragmented social channels with an institutional single-pane platform. It preserves relationships from freshman enrollment through alumni seniority, offering students structured access to senior leaders at companies like Google, Microsoft, and Amazon."
    },
    {
        "num": 3,
        "type": "hero",
        "section": "Institutional Overview",
        "title": "The Institutional Problem",
        "subtitle": "Data Fragmentation, Unverified Personas & Unstructured Mentorship",
        "screenshot": None,
        "bullets": [
            "Alumni Contact Decay: Traditional university directories degrade by 40% within two years of graduation.",
            "Informal Mentorship Friction: WhatsApp and LinkedIn outreach lacks scheduling structure, calendars, or accountability.",
            "Lost Placement Opportunities: Internal job referrals are lost in disconnected social chat groups.",
            "Administrative Blind Spots: University leadership lacks verifiable metrics for NAAC, NIRF, and accreditation reporting."
        ],
        "tech": [
            ("Problem 1", "Unverified Student Claims"),
            ("Problem 2", "Missing Scheduling Controls"),
            ("Problem 3", "Unmonitored Career Referrals"),
            ("Problem 4", "Lack of Regulatory Audit Logs")
        ],
        "notes": "Before JKLU Connect, university alumni tracking suffered from severe data degradation. Students reached out informally on LinkedIn with low response rates, and administrators had no auditable proof of alumni engagement for university accreditation rankings."
    },
    {
        "num": 4,
        "type": "hero",
        "section": "Institutional Overview",
        "title": "The Engineered Solution",
        "subtitle": "Role-Governed Workflows, Verified Roster Linkage & Automated Lifecycle Management",
        "screenshot": "batch2-community-preview-1440.png",
        "bullets": [
            "Verified Institutional Profiles: Direct linkage to university registrar roster ensures authentic credentials.",
            "Strict Session Machine: 45-minute mentorship lifecycles with early-join lockouts and post-session ratings.",
            "Moderated Placement Hub: Alumni post job openings and review candidate resumes within private storage buckets.",
            "Complete Governance Console: Administrative suite for CSV roster imports, academic hierarchy, and user moderation."
        ],
        "tech": [
            ("Role Isolation", "Enforced at Database Layer"),
            ("State Machine", "Deterministic Session Lifecycle"),
            ("Storage RLS", "Encrypted Resume Buckets"),
            ("Realtime Push", "15ms Notification Delivery")
        ],
        "notes": "Our solution tackles these challenges through an engineered, role-governed platform. Credentials are confirmed against official registrar records, mentorship follows strict time-gated access rules, and all administrative actions are permanently audited."
    },
    {
        "num": 5,
        "type": "hero",
        "section": "Institutional Overview",
        "title": "Multi-Persona Ecosystem",
        "subtitle": "Three Distinct, Strictly Partitioned User Roles Operating in Synergy",
        "screenshot": None,
        "bullets": [
            "Student Persona: Explore alumni directory, request 1-on-1 mentorship, apply for verified jobs, and request referrals.",
            "Alumni Persona: Manage weekly availability slots, accept mentee agendas, post hiring opportunities, and submit referrals.",
            "Administrator Persona: Institutional oversight, student enrollment verification, roster CSV imports, and audit analytics.",
            "Strict Role Partitioning: Implemented through React role shells and PostgreSQL Row Level Security checks."
        ],
        "tech": [
            ("STUDENT", "Enrolled @jklu.edu.in Account"),
            ("ALUMNI", "Verified Graduate Credential"),
            ("ADMIN", "TOTP MFA Multi-Factor Enforced"),
            ("SUSPENDED", "Compliance Access Lockout")
        ],
        "notes": "The platform architecture revolves around three distinct personas. Students advance their academic and career goals; alumni give back through structured time commitments; and university administrators govern the platform with institutional oversight."
    },
    {
        "num": 6,
        "type": "hero",
        "section": "Institutional Overview",
        "title": "Product Architecture & System Topology",
        "subtitle": "High-Performance Modern Jamstack with Cloudflare Pages and Supabase PostgreSQL 17",
        "screenshot": "audit-desktop-landing-1440.png",
        "bullets": [
            "Frontend Edge Tier: Vite + React 18 SPA compiled with TypeScript 5.5, hosted globally on Cloudflare Pages.",
            "Backend BaaS Tier: Supabase PostgreSQL 17 located in ap-south-1 Mumbai for ultra-low domestic latency.",
            "Security & Auth Tier: Supabase GoTrue authentication providing JWT session tokens and TOTP MFA factors.",
            "Realtime & Storage: Websocket subscriptions for instant alerts and encrypted object storage for candidate resumes."
        ],
        "tech": [
            ("Cloudflare Pages", "Zero-Cost Edge Hosting"),
            ("Supabase Mumbai", "PostgreSQL 17.11 Instance"),
            ("56 RLS Policies", "Kernel-Level Authorization"),
            ("Vite + React 18", "Sub-Second Hot Client")
        ],
        "notes": "Here we see our high-level system topology. The application pairs a client-rendered React application hosted on Cloudflare's global edge network with a managed PostgreSQL 17 database in Mumbai, maintaining high performance and absolute zero software license cost."
    },

    # --------------------------------------------------------------------------
    # SECTION 2: AUTHENTICATION, LOGIN AND REGISTRATION (Slides 7-16)
    # --------------------------------------------------------------------------
    {
        "num": 7,
        "type": "feature",
        "section": "Authentication & Access",
        "title": "Landing Page & Public Community Presence",
        "subtitle": "Real-Time Community Indicators, University Emblem & Interactive 3D Alumni Globe",
        "screenshot": "landing-desktop.png",
        "bullets": [
            "Live University Aggregates: Displays real-time verified alumni count, active student mentees, and completed mentorship hours.",
            "Interactive 3D Alumni Globe: Renders alumni distribution across world capitals with privacy-preserving coordinate jitter.",
            "Branded University Identity: Official JKLU emblem and crest rendered with WCAG AAA contrast compliance.",
            "Seamless Navigation Bar: Instant access to Portal Login, Student Registration, and Alumni Onboarding."
        ],
        "tech": [
            "Component: src/features/landing/LandingPage.tsx",
            "Database: SQL aggregates on profiles & mentorship_sessions",
            "Canvas: WebGL 3D globe with geographic clustering",
            "Public Access: Route / accessible to unauthenticated visitors"
        ],
        "notes": "The public landing page acts as the welcoming gateway. All statistics shown are live database aggregates. The interactive 3D alumni globe illustrates our graduates' global reach while protecting exact home addresses through coordinate jitter."
    },
    {
        "num": 8,
        "type": "feature",
        "section": "Authentication & Access",
        "title": "Unified Portal Entry & Authentication",
        "subtitle": "Single-Pane Access Portal with Inline Validation & Password Reveal",
        "screenshot": "login-desktop-1440.png",
        "bullets": [
            "Unified Login Portal: Single login entry point serving Students, Alumni, and Administrative staff.",
            "Defensive Inline Validation: Instant email syntax verification and required-field checks prior to submission.",
            "Password Visibility Toggle: Accessible eye icon allowing users to verify entered credentials securely.",
            "Deep Link Redirection: Preserves intended destination route via URL search parameter (e.g. ?from=/careers)."
        ],
        "tech": [
            "Component: src/features/auth/LoginForm.tsx",
            "Hook: useAuth() with Supabase GoTrue client integration",
            "Security: Timing attack prevention on credential validation",
            "Route: /login with automatic authenticated user redirect"
        ],
        "notes": "The login page provides a clean, unified portal entry. It checks syntax on blur, supports password visibility toggling, and remembers the user's intended route so they land straight on their destination upon authentication."
    },
    {
        "num": 9,
        "type": "feature",
        "section": "Authentication & Access",
        "title": "Valid Login — Student Experience",
        "subtitle": "Instant Role Resolution Routing Directly to Student Academic Dashboard",
        "screenshot": "student-dashboard-1440.png",
        "bullets": [
            "Automatic Role Resolution: Session inspection queries profiles table to identify STUDENT role within 40ms.",
            "Dashboard Initialization: Renders personalized welcome card, upcoming mentorship sessions, and recommended mentors.",
            "Verified Status Indicators: Institutional email confirmation and registrar verification badges prominently displayed.",
            "Session Token Management: Secure storage of JWT tokens in localStorage with automatic silent refresh."
        ],
        "tech": [
            "User: student.demo@jklu.edu.in",
            "Database: profiles.role = 'STUDENT'",
            "State: Redirection to /dashboard",
            "RLS Scope: profiles_select_allied policy active"
        ],
        "notes": "Here we see the authenticated student login experience. Upon entering valid credentials, the system inspects the profile record and immediately transitions to the student dashboard, displaying upcoming sessions and active connection counts."
    },
    {
        "num": 10,
        "type": "feature",
        "section": "Authentication & Access",
        "title": "Valid Login — Alumni Experience",
        "subtitle": "Streamlined Onboarding into Alumni Mentorship & Referral Headquarters",
        "screenshot": "alumni-dashboard-1440.png",
        "bullets": [
            "Alumni Workspace Activation: Queries profiles to resolve ALUMNI role, loading the dedicated alumni dashboard.",
            "Volunteer Impact Counters: High-level overview of active mentees, incoming session requests, and referral reviews.",
            "Verification Check: Displays institutional verification badge confirming official graduation credentials.",
            "Direct Action Shortcuts: One-click buttons to Declare Availability, Review Mentees, or Share Opportunities."
        ],
        "tech": [
            "User: alumni.demo@jklu.edu.in",
            "Database: profiles.role = 'ALUMNI'",
            "State: Redirection to /dashboard",
            "RLS Scope: alumni_verifications check confirmed"
        ],
        "notes": "When an alumnus authenticates, the application loads their specialized workspace. Action shortcuts allow quick entry into availability configuration or reviewing pending mentee requests."
    },
    {
        "num": 11,
        "type": "feature",
        "section": "Authentication & Access",
        "title": "Valid Login — Administrator & TOTP MFA Challenge",
        "subtitle": "Auth Level 2 (AAL2) Verification Guarding Institutional University Governance",
        "screenshot": "login-mfa-modal-1440.png",
        "bullets": [
            "Two-Factor Authentication Gate: Administrative accounts mandate 6-digit Time-Based One-Time Password verification.",
            "AAL2 Elevation: Single-factor AAL1 sessions are restricted from accessing institutional management endpoints.",
            "Authenticator App Sync: Compatible with Google Authenticator, Microsoft Authenticator, and standard TOTP clients.",
            "Session Hardening: Admin JWT tokens carry verified aal2 claims enforced across all administrative RPCs."
        ],
        "tech": [
            "User: admin.demo@jklu.edu.in",
            "Factor: TOTP (RFC 6238 HMAC-SHA1)",
            "Component: src/features/auth/TotpMfaVerifyModal.tsx",
            "Supabase Auth: supabase.auth.mfa.challengeAndVerify()"
        ],
        "notes": "Administrative access enforces strict Auth Level 2 security. Even with valid credentials, the administrator must provide a 6-digit TOTP code generated by an authenticator app before accessing governance features."
    },
    {
        "num": 12,
        "type": "feature",
        "section": "Authentication & Access",
        "title": "Defensive Error Handling — Invalid Credentials & Syntactic Validation",
        "subtitle": "Graceful Client Validation & Timing-Safe Server Error Notifications",
        "screenshot": "login-validation-errors-1440.png",
        "bullets": [
            "Syntax-Level Guarding: Highlights malformed email addresses and empty fields with descriptive red helper text.",
            "User Enumeration Protection: Generic alert 'Invalid login credentials' prevents attackers from probing email existence.",
            "Password Complexity Rules: Real-time feedback ensures user passwords satisfy university security guidelines.",
            "State Persistence: Preserves entered email address across failed submissions to minimize user frustration."
        ],
        "tech": [
            "Validation: Pure client regex /^[^\s@]+@[^\s@]+\.[^\s@]+$/",
            "Security: Timing-safe authentication failure responses",
            "Component: src/components/ui/Input.tsx with error states",
            "Status: 100% verified against bad passwords and unknown emails"
        ],
        "notes": "Our login interface prioritizes security and UX simultaneously. Red alerts highlight missing fields, while server-side authentication failures use timing-safe responses to prevent account enumeration."
    },
    {
        "num": 13,
        "type": "feature",
        "section": "Authentication & Access",
        "title": "Password Recovery & Expired OTP Link Handling",
        "subtitle": "Self-Service Reset Pipeline with Automatic Expired Token Detection",
        "screenshot": "stabilization-login-otp-expired-1440.png",
        "bullets": [
            "Self-Service Password Reset: Users input registered email to receive an authenticated Supabase recovery link.",
            "Expired Token Interception: Detects #error_code=otp_expired hash parameters from email link pre-fetching.",
            "One-Click Resend Banner: Displays an intuitive recovery card allowing users to trigger a fresh link immediately.",
            "Rate-Limiting Cooldown: Enforces a 60-second cooldown timer between recovery requests to prevent email flooding."
        ],
        "tech": [
            "Route: /forgot-password & /reset-password",
            "Component: src/features/auth/ForgotPasswordPage.tsx",
            "Recovery: supabase.auth.resetPasswordForEmail()",
            "Protection: 60-second client & server throttling"
        ],
        "notes": "Password recovery gracefully handles expired email links. When a user arrives with an expired OTP token, the system catches the error code and displays a 1-click resend card with rate-limit protection."
    },
    {
        "num": 14,
        "type": "feature",
        "section": "Authentication & Access",
        "title": "Student Registration & @jklu.edu.in Domain Enforcement",
        "subtitle": "Strict Institutional Email Boundary Preventing Unauthorized Campus Signups",
        "screenshot": "student-signup-domain-error-1440.png",
        "bullets": [
            "Domain-Locked Registration: Only institutional addresses ending in @jklu.edu.in are accepted for student accounts.",
            "Commercial Email Rejection: Attempts to register with @gmail.com or other external domains trigger immediate rejection.",
            "Academic Detail Capture: Collects official student full name, graduation batch year, and initial institute.",
            "Database Trigger Automation: Executes handle_new_user() stored procedure to seed isolated student_profiles row."
        ],
        "tech": [
            "Component: src/features/auth/StudentSignUpForm.tsx",
            "Validation: Strict regex test /@jklu\.edu\.in$/i",
            "Database: auth.users insert triggers public.handle_new_user()",
            "Result: Prevents non-institutional student account creation"
        ],
        "notes": "Student registration is strictly locked to the university domain. Any attempt to register using personal email providers like Gmail is blocked immediately, ensuring institutional boundary integrity."
    },
    {
        "num": 15,
        "type": "feature",
        "section": "Authentication & Access",
        "title": "Alumni Registration & Graduation Credential Upload",
        "subtitle": "Degree Certificate Document Verification Pipeline for Genuine Alumni",
        "screenshot": "alumni-signup-categories-1440.png",
        "bullets": [
            "Graduation Data Collection: Alumni specify graduation year, degree programme, and current corporate employer.",
            "Degree Document Uploader: Secure document upload supporting graduation certificate scans, degree PDFs, or student ID.",
            "Encrypted Storage Staging: Documents upload into the private verification-documents Supabase Storage bucket.",
            "Pending Verification Status: Accounts are initialized with account_status = 'PENDING' pending admin review."
        ],
        "tech": [
            "Component: src/features/auth/AlumniSignUpForm.tsx",
            "Storage: supabase.storage.from('verification-documents')",
            "Database: alumni_verifications table insert",
            "Security: Restricted storage policy accessible only to Admin"
        ],
        "notes": "Alumni registration requires proof of graduation. Applicants upload their degree certificate or student ID into an encrypted storage bucket, where it awaits administrative review."
    },
    {
        "num": 16,
        "type": "feature",
        "section": "Authentication & Access",
        "title": "Email Verification & Account Status Banners",
        "subtitle": "Transparent User Lifecycle Guidance During Pending Verification Stages",
        "screenshot": "batch5-pending-student-profile-1440.png",
        "bullets": [
            "Email Confirmation Check: Tracks whether the student or alumnus has completed initial email verification.",
            "Registrar Roster Notice: Informs new students that their profile is awaiting registrar roster confirmation.",
            "Non-Blocking Access: Permits students to view their profile and browse the platform while restricting write actions.",
            "Instant Status Update: Realtime websocket subscription automatically clears pending banner once admin approves."
        ],
        "tech": [
            "Component: src/features/auth/AccountStatusBanner.tsx",
            "Database: profiles.verification_status & is_verified",
            "Realtime: Listens on profiles table for status update",
            "UX: Amber status notification with administrative contact"
        ],
        "notes": "New accounts receive clear guidance on their verification status. The account status banner informs students that their record is waiting for registrar confirmation and updates automatically via Realtime once approved."
    },

    # --------------------------------------------------------------------------
    # SECTION 3: STUDENT PORTAL: COMPLETE FEATURE WALKTHROUGH (Slides 17-32)
    # --------------------------------------------------------------------------
    {
        "num": 17,
        "type": "feature",
        "section": "Student Experience",
        "title": "Student Dashboard & Academic Command Center",
        "subtitle": "Personalized Academic Hub Highlighting Mentorship, Network & Placement",
        "screenshot": "audit-desktop-student-dashboard-1440.png",
        "bullets": [
            "Academic Welcome Banner: Personalized greeting reflecting student's enrolled programme and batch.",
            "Upcoming Mentorship Card: Live countdown timer displaying the next scheduled 1-on-1 mentorship session.",
            "Campus Placement Tracker: Status cards summarizing submitted job applications and pending referral requests.",
            "Recommended Alumni Mentors: Dynamically suggested mentors matching the student's department and career goals."
        ],
        "tech": [
            "Route: /dashboard (Student View)",
            "Component: src/features/dashboard/DashboardRouteShell.tsx",
            "Database: Queries mentorship_sessions, job_applications, connections",
            "State: React Query caching with 60-second stale time"
        ],
        "notes": "The Student Dashboard serves as the central command center for undergraduates. It summarizes upcoming mentorship sessions, tracks active job applications, and surfaces recommended alumni mentors."
    },
    {
        "num": 18,
        "type": "feature",
        "section": "Student Experience",
        "title": "Student Profile & Read-Only Academic Record",
        "subtitle": "Tamper-Proof Academic Credentials Locked to Official University Records",
        "screenshot": "batch4-profile-desktop-contrast-1440.png",
        "bullets": [
            "Immutable Academic Cards: Roll Number, Institute (IET, IM, IOD), Programme, and Semester are read-only.",
            "Tamper-Proof Security: Students cannot self-edit their GPA, roll number, or degree programme.",
            "Institutional Verification Badge: Confirms enrollment has been validated against university records.",
            "Public vs Private Views: Displays full academic footprint to the student while exposing public badges to alumni."
        ],
        "tech": [
            "Route: /profile",
            "Component: src/features/profile/ProfilePage.tsx",
            "Security: student_profiles academic columns locked via RLS",
            "Verification: Linkage to institutional_roster table"
        ],
        "notes": "Student profiles enforce complete institutional integrity. Core academic fields like Roll Number, Institute, and Semester are strictly read-only and locked to registrar records to prevent credential falsification."
    },
    {
        "num": 19,
        "type": "feature",
        "section": "Student Experience",
        "title": "Scoped Student Profile Editor Modal",
        "subtitle": "Granular Professional Self-Expression with Strict Column Whitelisting",
        "screenshot": "profile-student-editor-mobile-390.png",
        "bullets": [
            "Customizable Profile Fields: Students update biography, technical skills, GitHub repo, LinkedIn, and portfolio link.",
            "Strict Column Whitelist: Backend update RPC rejects any attempt to modify role, roll number, or verification status.",
            "Tag-Based Skills Selector: Easy addition and removal of technical skills (e.g. Python, React, PostgreSQL).",
            "Avatar Management: Instant photo upload with automatic image optimization and aspect ratio cropping."
        ],
        "tech": [
            "Component: src/features/profile/ProfileEditor.tsx",
            "Database: Scoped update on profiles where id = auth.uid()",
            "RLS Policy: profiles_update_own with column guards",
            "Format: Responsive modal with full mobile touch support"
        ],
        "notes": "Students express their professional identity through the Profile Editor. They can update skills, bio, and portfolio links, while backend column whitelisting prevents tampering with academic credentials."
    },
    {
        "num": 20,
        "type": "feature",
        "section": "Student Experience",
        "title": "Campus Directory & Multi-Facet Search",
        "subtitle": "Discover Alumni Across Departments, Graduating Batches & Technical Domains",
        "screenshot": "audit-tablet-directory-1024.png",
        "bullets": [
            "Multi-Facet Filter Bar: Filter directory by Institute (IET, IM, IOD), Department, Batch Year, and Industry Domain.",
            "Domain-Specific Dropdowns: Curated technical domains for engineering (AI/ML, Cloud), management, and design.",
            "Mentors-Only Toggle: One-click filter isolating alumni who are actively offering 1-on-1 mentorship.",
            "Instant Keyword Search: Real-time search by alumni name, current company (e.g. Google, Microsoft), or job title."
        ],
        "tech": [
            "Route: /directory",
            "Component: src/features/directory/DirectoryRouteShell.tsx",
            "Optimization: Debounced search query (300ms) with client memoization",
            "Database: Parameterized SQL query with ILIKE indexing"
        ],
        "notes": "The Campus Directory empowers students to explore the university network. The multi-facet filter bar allows instant filtering by institute, department, technical domain, and active mentor status."
    },
    {
        "num": 21,
        "type": "feature",
        "section": "Student Experience",
        "title": "Student Networking & Connection Management",
        "subtitle": "Bi-Directional Connection Lifecycle with Personalized Introduction Notes",
        "screenshot": "batch5-student-connections-1440.png",
        "bullets": [
            "Three-Tab Networking Hub: Segregates Mutual Connections, Received Requests, and Sent Invitations.",
            "Personalized Connection Notes: Students attach custom messages (up to 300 characters) explaining networking intent.",
            "Admin Connection Denial: System blocks connection requests directed to administrative accounts.",
            "Bi-Directional Querying: connections table queries handle both user_id_1 and user_id_2 seamlessly."
        ],
        "tech": [
            "Route: /requests (Alias: /network)",
            "Component: src/features/networking/ConnectionManager.tsx",
            "Database: connection_requests & connections tables",
            "Constraint: Check constraint sender_id != recipient_id"
        ],
        "notes": "The networking hub manages professional connections. Students can send personalized notes when requesting connections, while requests to administrators are blocked by design to maintain governance boundaries."
    },
    {
        "num": 22,
        "type": "feature",
        "section": "Student Experience",
        "title": "Profile Privacy & Location Obfuscation Controls",
        "subtitle": "Three-Tier Location Visibility & Privacy-Preserving Geographic Jitter",
        "screenshot": "batch2-globe-view-1440.png",
        "bullets": [
            "Three Privacy Tiers: Users select Exact City, State/Region Only, or Completely Hidden location privacy.",
            "Geographic Jittering: Public coordinate queries apply mathematical jitter (±0.15°) to prevent physical tracking.",
            "Contact Detail Shielding: Personal phone numbers and personal emails are hidden from unverified users.",
            "GDPR & Data Compliance: Adheres to institutional privacy principles and student data protection standards."
        ],
        "tech": [
            "Database: profiles.location_privacy_level ENUM",
            "Function: Stored procedure obfuscate_location_coordinates()",
            "Visualization: WebGL Globe consuming jittered coordinates",
            "Security: Private contact fields shielded behind mutual connection"
        ],
        "notes": "Privacy by design is a core principle. Users choose their location visibility level, and the 3D globe applies mathematical jitter to geographic coordinates to prevent physical address identification."
    },
    {
        "num": 23,
        "type": "feature",
        "section": "Student Experience",
        "title": "Alumni Mentorship Discovery Hub",
        "subtitle": "Connect with Seasoned Alumni Mentors in Top Global Tech Companies",
        "screenshot": "mentor-discovery-desktop.png",
        "bullets": [
            "Verified Mentor Cards: Showcases alumni with current employer logos, industry designations, and years of experience.",
            "Mentorship Topic Badges: Clear tags indicating specialties: System Design, AI/ML, Mock Interviews, Resume Reviews.",
            "Community Star Ratings: Displays aggregate star ratings (1-5 stars) calculated from verified completed sessions.",
            "Availability Indicators: Highlights mentors who have active open time slots available for booking this week."
        ],
        "tech": [
            "Route: /sessions?tab=discovery",
            "Component: src/features/mentorship/MentorDiscovery.tsx",
            "Database: mentor_profiles JOIN profiles JOIN mentor_topics",
            "Rating Calc: COALESCE(AVG(session_feedback.rating), 5.0)"
        ],
        "notes": "The Mentorship Discovery hub helps students find alumni mentors. Each mentor card displays company details, mentoring topics, and star ratings calculated from verified past sessions."
    },
    {
        "num": 24,
        "type": "feature",
        "section": "Student Experience",
        "title": "Mentorship Request Workflow & Agenda Definition",
        "subtitle": "Structured Goal Setting Ensuring High-Impact 1-on-1 Mentorship Engagements",
        "screenshot": "student-booking-modal-1440.png",
        "bullets": [
            "Mandatory Agenda Submission: Students must provide a detailed agenda (minimum 20 characters) outlining session goals.",
            "Topic Categorization: Students select target focus: Career Advice, Technical Guidance, or Placement Preparation.",
            "Resume Attachment: Option to attach academic resume so mentors can review background ahead of time.",
            "Notification Dispatch: Immediately dispatches an email and in-app notification to the selected alumni mentor."
        ],
        "tech": [
            "Component: src/features/mentorship/MentorshipRequestModal.tsx",
            "Database: mentorship_requests insert with status 'PENDING'",
            "Validation: Minimum agenda length and topic selection required",
            "Realtime: Emits notification trigger to alumni recipient"
        ],
        "notes": "To ensure productive sessions, students must provide an agenda note when requesting mentorship. This prepares mentors in advance and ensures high-value discussions."
    },
    {
        "num": 25,
        "type": "feature",
        "section": "Student Experience",
        "title": "Booking & Available Time Slots Management",
        "subtitle": "Interactive Calendar Slot Picker with Conflict Prevention & Time Zone Handling",
        "screenshot": "student-booking-modal-1440.png",
        "bullets": [
            "Weekly Slot Visualizer: Displays available time slots declared by the alumnus in their recurring schedule.",
            "Automatic Timezone Adaptation: Converts UTC timestamps into the student's local browser timezone (IST).",
            "Conflict Prevention: Disabled states for slots already reserved by other students or conflicting with past sessions.",
            "Instant Booking Confirmation: Generates confirmed session in mentorship_sessions table upon slot selection."
        ],
        "tech": [
            "Component: src/features/mentorship/BookingModal.tsx",
            "Database: Queries mentor_availability minus booked sessions",
            "Concurrency: Advisory row-lock during booking transaction",
            "Integrity: Prevents double-booking race conditions"
        ],
        "notes": "Booking mentorship is seamless. Students pick from the mentor's open weekly calendar slots. Database-level row locking prevents race conditions and duplicate bookings."
    },
    {
        "num": 26,
        "type": "feature",
        "section": "Student Experience",
        "title": "Mentorship Session Management — Student Side",
        "subtitle": "Live 10-Second Countdown Timer & Strict 45-Minute Window Enforcement",
        "screenshot": "batch5-student-mentorship-sessions-1440.png",
        "bullets": [
            "Live Countdown Timer: Refreshes every 10 seconds indicating exact time remaining until session commencement.",
            "Early-Join Lockout: 'Join Meeting' button remains strictly disabled before scheduled start time (SESSION_NOT_STARTED).",
            "Active Session Window: Enables video meeting URL for exactly 45 minutes during the scheduled slot.",
            "Post-End Transition: Automatically transitions to 'AWAITING_COMPLETION' once 45 minutes elapse."
        ],
        "tech": [
            "Route: /sessions?tab=sessions",
            "Component: src/features/mentorship/SessionsManager.tsx",
            "State Machine: SCHEDULED -> IN_PROGRESS -> AWAITING_COMPLETION -> COMPLETED",
            "Duration: Strict 45-minute lifecycle enforced via scheduled_at and end_time"
        ],
        "notes": "Session management follows a strict 45-minute lifecycle. A live timer counts down to the meeting. Early join attempts are blocked, and once 45 minutes pass, the session transitions to awaiting completion."
    },
    {
        "num": 27,
        "type": "feature",
        "section": "Student Experience",
        "title": "Post-Session Structured Feedback & Star Ratings",
        "subtitle": "Accountability Engine with Single-Review Enforcement & Skill Feedback",
        "screenshot": "student-booking-modal-1440.png",
        "bullets": [
            "Mandatory Feedback Prompt: Unlocks immediately upon session completion to capture mentee evaluation.",
            "5-Star Interactive Rating: Students rate session quality, mentor punctuality, and actionable advice.",
            "Qualitative Review Text: Free-form review field documenting specific takeaways and follow-up goals.",
            "Single Review Constraint: Unique database constraint ensures students cannot submit duplicate reviews."
        ],
        "tech": [
            "Component: src/features/mentorship/SessionFeedbackModal.tsx",
            "Database: session_feedback table insert",
            "Constraint: UNIQUE (session_id, student_id)",
            "Trigger: Automatically updates mentor's aggregate rating"
        ],
        "notes": "Quality is maintained through post-session feedback. Students rate the session from 1 to 5 stars and submit written reviews. Database unique constraints prevent duplicate reviews."
    },
    {
        "num": 28,
        "type": "feature",
        "section": "Student Experience",
        "title": "Careers & Opportunities Discovery Hub",
        "subtitle": "Curated Full-Time, Internship & Research Placements Posted by Alumni",
        "screenshot": "audit-standard-careers-1280.png",
        "bullets": [
            "Verified Opportunities: Direct access to jobs and internships posted by alumni in top tech companies.",
            "Employment Type Filters: Filter by Full-Time, Part-Time, Internship, Contract, or Remote placements.",
            "Role Details Modal: View full job description, eligibility criteria, compensation range, and deadline.",
            "Moderation Guaranteed: Only opportunities approved by university administration are published."
        ],
        "tech": [
            "Route: /careers (Alias: /careers?tab=discover)",
            "Component: src/features/careers/CareersRouteShell.tsx",
            "Database: opportunities table where is_active = true",
            "Security: RLS restricts unmoderated postings from public view"
        ],
        "notes": "The Careers hub curates verified employment opportunities posted by alumni. Students can filter by full-time or internship roles, and all listings must pass administrative moderation."
    },
    {
        "num": 29,
        "type": "feature",
        "section": "Student Experience",
        "title": "Job Application Submission & Resume Isolation",
        "subtitle": "Encrypted Resume Uploads Accessible Exclusively by Applicant & Hiring Alumni",
        "screenshot": "student-job-application-modal-1440.png",
        "bullets": [
            "1-Click Application: Students submit applications directly with PDF resume and customized cover note.",
            "Secure Storage Isolation: Resumes are stored in private Supabase Storage buckets under resumes/{student_id}/.",
            "Strict Privacy Boundary: Competing students cannot view or download other candidates' resumes.",
            "Application Tracker: Students monitor real-time status: Submitted, Under Review, Shortlisted, or Closed."
        ],
        "tech": [
            "Component: src/features/careers/ApplicationSubmitModal.tsx",
            "Storage: supabase.storage.from('resumes')",
            "Database: job_applications table insert",
            "RLS Policy: resumes_student_owner_and_alumni_poster_only"
        ],
        "notes": "Applying for jobs is direct and secure. Resumes are stored in encrypted object storage where strict access policies guarantee that only the student applicant and the posting alumnus can view them."
    },
    {
        "num": 30,
        "type": "feature",
        "section": "Student Experience",
        "title": "Student Referral Requests & Corporate Pitch",
        "subtitle": "Direct Employee Referral Pipeline into Fortune 500 & High-Growth Startups",
        "screenshot": "batch5-careers-referrals-contrast-1440.png",
        "bullets": [
            "Alumni Referral Requests: Students request internal corporate referrals from alumni working at target companies.",
            "Personalized Referral Pitch: Students submit tailored pitches detailing why they are a strong fit for the open role.",
            "Application Linkage: Referral requests link directly to the specific job opportunity and student resume.",
            "Real-Time Referral Tracking: Status updates alert students when their referral is submitted to corporate HR."
        ],
        "tech": [
            "Component: src/features/careers/ReferralRequestModal.tsx",
            "Database: referral_requests table insert",
            "State Machine: PENDING -> UNDER_REVIEW -> REFERRED / DECLINED",
            "Notifications: Realtime push alerts on referral status change"
        ],
        "notes": "Students can request internal company referrals from alumni. They provide a tailored pitch and link their resume, giving alumni employees everything needed to submit a formal corporate referral."
    },
    {
        "num": 31,
        "type": "feature",
        "section": "Student Experience",
        "title": "Student Notification Center & Deep Linking",
        "subtitle": "Instant In-App Alerts for Connections, Mentorships & Referral Updates",
        "screenshot": "student-notifications-page-1440.png",
        "bullets": [
            "Dedicated Notifications View: Centralized history of all incoming alerts with read/unread visual indicators.",
            "Category Tagging: Color-coded badges for Connection Requests, Mentorship Sessions, and Referral Decisions.",
            "Deep-Link Navigation: Clicking any notification routes directly to the relevant session or application record.",
            "1-Click Mark All Read: Convenient action to clear unread badges across header bell and notification center."
        ],
        "tech": [
            "Route: /notifications",
            "Component: src/features/notifications/NotificationsPage.tsx",
            "Payload: JSONB data column containing direct router paths",
            "Realtime: Supabase postgres_changes channel updates count"
        ],
        "notes": "The Notification Center keeps students informed. Alerts are categorized by connection, mentorship, or career updates, and deep-link directly to the corresponding feature."
    },
    {
        "num": 32,
        "type": "feature",
        "section": "Student Experience",
        "title": "Mobile Experience & Responsive Navigation",
        "subtitle": "Tailored 390px Viewport Experience for On-the-Go Campus Accessibility",
        "screenshot": "audit-mobile-student-dashboard-390.png",
        "bullets": [
            "Mobile-First Layout: Optimized touch targets, readable typography, and fluid vertical card stacking on 390px screens.",
            "Slide-Over Navigation Drawer: Accessible hamburger menu providing instant access to all core platform routes.",
            "Responsive Header Controls: Compact notification bell and profile badge tailored for small screens.",
            "Touch-Optimized Modals: Bottom-sheet drawers and modals with native swipe gestures and scroll containment."
        ],
        "tech": [
            "Breakpoint: 390px (Mobile Safari / Chrome Android)",
            "Framework: Tailwind CSS responsive utility classes (sm:, md:, lg:)",
            "Component: src/components/layout/Navbar.tsx mobile drawer",
            "Audit: 100% verified across mobile, tablet, and desktop viewports"
        ],
        "notes": "The mobile experience ensures students can manage mentorship and networking from their smartphones. Layouts stack cleanly, and modals adapt into touch-friendly bottom sheets."
    },

    # --------------------------------------------------------------------------
    # SECTION 4: ALUMNI PORTAL: COMPLETE FEATURE WALKTHROUGH (Slides 33-43)
    # --------------------------------------------------------------------------
    {
        "num": 33,
        "type": "feature",
        "section": "Alumni Experience",
        "title": "Alumni Dashboard Overview & Impact Metrics",
        "subtitle": "Command Center for Graduates Giving Back Through Mentorship & Referrals",
        "screenshot": "batch4-alumni-dashboard-1440.png",
        "bullets": [
            "Volunteer Impact Counters: Prominently displays active mentees guided, completed sessions, and referrals submitted.",
            "Incoming Mentorship Queue: Immediate preview of pending student requests awaiting review and approval.",
            "Active Opportunities Widget: Summary of job openings posted by the alumnus with applicant counts.",
            "Quick Action Toolbar: Fast shortcuts to Update Weekly Availability, Post an Opening, or Review Mentees."
        ],
        "tech": [
            "Route: /dashboard (Alumni View)",
            "Component: src/features/dashboard/DashboardRouteShell.tsx",
            "Database: SQL aggregates on mentorship_sessions and job_applications",
            "Role Guard: ALUMNI role enforced at route boundary"
        ],
        "notes": "The Alumni Dashboard provides a high-level overview for graduates. It summarizes mentoring hours, displays incoming mentee requests, and tracks applications on posted jobs."
    },
    {
        "num": 34,
        "type": "feature",
        "section": "Alumni Experience",
        "title": "Alumni Profile & Professional Footprint",
        "subtitle": "Showcasing Corporate Achievements & Official University Verification",
        "screenshot": "stabilization-profile-1440.png",
        "bullets": [
            "Professional Footprint: Highlights current company, job title, industry domain, and years of experience.",
            "Institutional Verification Badge: Official gold shield confirming verified degree from JK Lakshmipat University.",
            "Mentoring Philosophy: Displays personal bio, preferred mentoring topics, and guidance expectations.",
            "Mutual Network Connections: Lists fellow alumni and students connected within the user's professional circle."
        ],
        "tech": [
            "Route: /profile",
            "Component: src/features/profile/ProfilePage.tsx",
            "Database: profiles JOIN alumni_profiles JOIN alumni_verifications",
            "Security: Verified badge rendered conditionally on status = 'APPROVED'"
        ],
        "notes": "Alumni profiles highlight professional milestones and institutional verification. Prospective student mentees can inspect company details, areas of expertise, and verified graduation badges."
    },
    {
        "num": 35,
        "type": "feature",
        "section": "Alumni Experience",
        "title": "Edit Alumni Profile — Role-Specific Professional Controls",
        "subtitle": "Tailored Professional Editor with Company, Designation & Mentorship Fields",
        "screenshot": "profile-alumni-editor-mobile-375.png",
        "bullets": [
            "Role-Specific Fields: Replaces student project inputs with Current Company, Job Title, and Years of Experience.",
            "Mentorship Willingness Toggle: Instant switch enabling or pausing active mentor status across the platform.",
            "Technical Domain Selection: Classify corporate domain (e.g. Cloud Infrastructure, FinTech, Product Management).",
            "LinkedIn & Portfolio Links: Direct links to verified LinkedIn profiles for enhanced professional credibility."
        ],
        "tech": [
            "Component: src/features/profile/ProfileEditor.tsx",
            "Database: Updates profiles and alumni_profiles atomically",
            "RLS Policy: profiles_update_own with role-specific column guards",
            "Mobile Support: Verified on 375px mobile viewports"
        ],
        "notes": "Alumni customize their profiles using specialized fields. They can update employer info, designate their technical domain, and toggle their mentoring availability on or off."
    },
    {
        "num": 36,
        "type": "feature",
        "section": "Alumni Experience",
        "title": "Alumni Networking & Inter-Batch Collaboration",
        "subtitle": "Connecting Graduates Across Batches for Industry Partnerships & Career Growth",
        "screenshot": "batch5-alumni-connections-1440.png",
        "bullets": [
            "Inter-Batch Networking: Facilitates professional connections between senior alumni and recent graduates.",
            "Industry Synergy: Discover fellow alumni working in the same city or complementary technical domains.",
            "Mutual Connection Roster: Filter connections to see who is available for business partnerships or hiring.",
            "Direct Messaging Links: Instant access to connected alumni via verified professional channels."
        ],
        "tech": [
            "Route: /requests (Alumni View)",
            "Component: src/features/networking/ConnectionManager.tsx",
            "Database: connections table with bidirectional lookups",
            "Audit: Verified alumni-to-alumni connection lifecycle"
        ],
        "notes": "The networking hub enables collaboration between alumni batches. Graduates can connect with fellow alumni across graduating classes for startup partnerships, hiring, or industry collaboration."
    },
    {
        "num": 37,
        "type": "feature",
        "section": "Alumni Experience",
        "title": "Alumni Mentorship Availability Manager",
        "subtitle": "Granular Weekly Time-Slot Configuration Preventing Volunteer Burnout",
        "screenshot": "alumni-availability-1440.png",
        "bullets": [
            "Recurring Weekly Slots: Alumni define recurring hours (e.g. Saturdays 10:00 AM – 11:30 AM IST).",
            "Capacity Limits: Set maximum mentees per month to maintain balance alongside full-time work commitments.",
            "Easy Slot Management: 1-click addition or deletion of time slots with instant database synchronization.",
            "Calendar Conflict Shield: Automatically hides slots that overlap with existing confirmed sessions."
        ],
        "tech": [
            "Route: /sessions?tab=availability",
            "Component: src/features/mentorship/AvailabilityEditor.tsx",
            "Database: mentor_availability table insert/delete",
            "RLS: Only authenticated mentor can mutate their availability rows"
        ],
        "notes": "Alumni manage their volunteer availability through recurring weekly slots. Setting capacity limits prevents burnout and ensures mentors only commit hours that fit their professional schedules."
    },
    {
        "num": 38,
        "type": "feature",
        "section": "Alumni Experience",
        "title": "Incoming Mentorship Requests Management",
        "subtitle": "Review Student Agendas, Academic Backgrounds & 1-Click Approval",
        "screenshot": "alumni-mentorship-hub-1440.png",
        "bullets": [
            "Student Background Preview: Inspect student full name, department, semester, and submitted agenda note.",
            "Informed Decision Making: Review student goals before committing calendar hours to the session.",
            "1-Click Accept / Decline: Accept confirms the booking; Decline prompts for a polite explanatory note.",
            "Calendar Sync: Accepting automatically moves the session into confirmed state and notifies the student."
        ],
        "tech": [
            "Route: /sessions?tab=requests",
            "Component: src/features/mentorship/MentorshipRequestsManager.tsx",
            "Database: mentorship_requests update status = 'ACCEPTED'",
            "Trigger: Automatically creates confirmed mentorship_sessions row"
        ],
        "notes": "Incoming requests provide full context on student background and session agenda. Mentors can accept with one click, which automatically schedules the meeting and notifies the mentee."
    },
    {
        "num": 39,
        "type": "feature",
        "section": "Alumni Experience",
        "title": "Alumni Session Management & 45-Minute Lifecycle",
        "subtitle": "Synchronized Meeting Controls with Idempotent Completion Actions",
        "screenshot": "audit-desktop-alumni-sessions-1440.png",
        "bullets": [
            "Synchronized State: Real-time synchronization matching the student's 10-second countdown timer.",
            "One-Click Join Action: Meeting link enables during the active 45-minute window for seamless video conferencing.",
            "Idempotent Session Completion: Either mentor or student can trigger the 'Mark Completed' action upon conclusion.",
            "Audit Trail: Session duration and completion timestamps are permanently recorded in PostgreSQL."
        ],
        "tech": [
            "Route: /sessions?tab=sessions",
            "Component: src/features/mentorship/SessionsManager.tsx",
            "RPC: complete_mentorship_session(session_id)",
            "Integrity: Transaction-safe status transition to 'COMPLETED'"
        ],
        "notes": "Alumni session management mirrors the student interface. During the 45-minute window, mentors launch the meeting link, and either participant can trigger idempotent session completion."
    },
    {
        "num": 40,
        "type": "feature",
        "section": "Alumni Experience",
        "title": "Alumni Mentorship Feedback & Rating Review",
        "subtitle": "Track Mentoring Impact Over Time with Student Testimonials & Star Averages",
        "screenshot": "batch5-alumni-mentorship-sessions-1440.png",
        "bullets": [
            "Aggregate Impact Score: View cumulative average rating calculated across all completed mentoring sessions.",
            "Student Testimonials: Read qualitative comments and feedback submitted by grateful student mentees.",
            "Institutional Recognition: High-rated mentors are highlighted on the university landing page and directory.",
            "Continuous Improvement: Actionable insights allow alumni to refine guidance for future student cohorts."
        ],
        "tech": [
            "Component: src/features/mentorship/SessionsManager.tsx",
            "Database: session_feedback query filtered by mentor_id",
            "Calculation: Weighted average rating and feedback history",
            "Privacy: Anonymous student feedback option supported"
        ],
        "notes": "Mentors can review aggregate ratings and feedback from their mentees. This provides meaningful recognition of their service and actionable insights for future sessions."
    },
    {
        "num": 41,
        "type": "feature",
        "section": "Alumni Experience",
        "title": "Career Opportunities & Alumni Job Posting",
        "subtitle": "Recruit Top Campus Talent by Sharing Open Roles at Leading Employers",
        "screenshot": "alumni-post-job-modal-1440.png",
        "bullets": [
            "Opportunity Creation Modal: Post employment opportunities specifying job title, company, location, and salary.",
            "Role Classification: Designate Full-Time, Internship, or Remote roles with clear application deadlines.",
            "Pre-Moderation Staging: Postings enter the administrative moderation queue to ensure quality and authenticity.",
            "Application Tracking: Alumni review applicant counts directly from their personalized dashboard."
        ],
        "tech": [
            "Component: src/features/careers/OpportunityFormModal.tsx",
            "Database: opportunities table insert where is_active = false",
            "Workflow: Awaits administrative approval before public display",
            "Security: Creator UUID bound to auth.uid()"
        ],
        "notes": "Alumni can post openings from their employers to recruit campus talent. Postings capture job requirements and compensation details, staging in a moderation queue before publication."
    },
    {
        "num": 42,
        "type": "feature",
        "section": "Alumni Experience",
        "title": "Alumni Referral Management & Resume Review",
        "subtitle": "Streamlined Candidate Evaluation with In-App Resume Inspection",
        "screenshot": "batch5-careers-referrals-contrast-1440.png",
        "bullets": [
            "Referral Review Inbox: Review incoming student referral requests with full candidate profile details.",
            "Secure Resume Viewing: 1-click download of student PDF resumes from encrypted Supabase Storage.",
            "Decision Actions: Mark requests as 'Referred' or 'Declined' with internal notes explaining feedback.",
            "HR Pipeline Integration: Enables alumni to submit referred candidates directly into their corporate HR portals."
        ],
        "tech": [
            "Route: /careers?tab=referrals_received",
            "Component: src/features/careers/CareersRouteShell.tsx",
            "Database: referral_requests status update",
            "Storage RLS: Signed URL generated for applicant's resume"
        ],
        "notes": "The Referral Inbox allows alumni to review student candidates, inspect resumes securely, and mark requests as referred once submitted into corporate HR applicant systems."
    },
    {
        "num": 43,
        "type": "feature",
        "section": "Alumni Experience",
        "title": "Alumni Notification Center & Drawer",
        "subtitle": "Low-Friction Notification Drawer Keeping Busy Professionals Engaged",
        "screenshot": "stabilization-notifications-drawer-1440.png",
        "bullets": [
            "Slide-Over Drawer: Slide-over drawer accessible from any page without disrupting current workflow.",
            "Mentorship Alerts: Instant notification when a student requests a session or books an available time slot.",
            "Referral Alerts: Immediate notification when a new candidate requests an employee referral.",
            "Quick Actions: Mark notifications as read individually or clear all with a single tap."
        ],
        "tech": [
            "Component: src/features/notifications/NotificationCenterDrawer.tsx",
            "State: Global notification drawer state via React Context",
            "Realtime: Supabase postgres_changes subscription",
            "Performance: Instant slide-over animation with zero layout shift"
        ],
        "notes": "Busy professionals stay updated via the slide-over notification drawer. Alerts for session requests and referral pitches can be reviewed instantly without leaving the current screen."
    },

    # --------------------------------------------------------------------------
    # SECTION 5: ADMIN PORTAL: COMPLETE ADMINISTRATION DEMONSTRATION (Slides 44-56)
    # --------------------------------------------------------------------------
    {
        "num": 44,
        "type": "feature",
        "section": "Institutional Governance",
        "title": "Admin Authentication & AAL2 TOTP Security",
        "subtitle": "Mandatory Multi-Factor Authentication Protecting University Infrastructure",
        "screenshot": "login-mfa-modal-1440.png",
        "bullets": [
            "AAL2 Enforcement Gate: Admin console mandates Level 2 TOTP authentication; AAL1 access is denied.",
            "MFA Modal Verification: Admin enters time-sensitive 6-digit TOTP code generated by their authenticator app.",
            "Session Integrity: Enforces administrative session timeout and prevents session fixation attacks.",
            "Protected Route Boundary: AdminRoute component intercepts any unauthorized attempt to access /admin routes."
        ],
        "tech": [
            "Guard: src/components/auth/AdminRoute.tsx",
            "Verification: supabase.auth.mfa.verify()",
            "Security Level: AAL2 (Authenticator App TOTP RFC 6238)",
            "Denial: Automatic redirection to login on missing AAL2"
        ],
        "notes": "Administrative access enforces highest-grade security. Single-factor admin sessions are barred from accessing institutional governance endpoints until verified via a 6-digit TOTP authenticator code."
    },
    {
        "num": 45,
        "type": "feature",
        "section": "Institutional Governance",
        "title": "Admin Dashboard & Institutional Governance KPIs",
        "subtitle": "Real-Time System Metrics Replacing Generic Cards with Institutional Intelligence",
        "screenshot": "audit-desktop-admin-overview-1440.png",
        "bullets": [
            "Institutional Governance KPIs: Real-time counts of Total Registered Users, Active Students, and Active Alumni.",
            "Actionable Moderation Queues: Pending verification reviews, job moderations, and suspended accounts highlighted.",
            "Mentorship Health: Global metrics tracking completed session hours and university-wide average ratings.",
            "Live SQL Aggregates: All KPI cards driven by live database queries rather than cached or mock data."
        ],
        "tech": [
            "Route: /admin (Overview Tab)",
            "Component: src/features/admin/AdminOverviewDashboard.tsx",
            "Database: Live SQL count aggregates across 5 core tables",
            "Refresh: Realtime invalidation on verification or user changes"
        ],
        "notes": "The Admin Dashboard provides high-level institutional governance. It surfaces active student and alumni counts, pending verifications, job moderations, and mentorship completion rates."
    },
    {
        "num": 46,
        "type": "feature",
        "section": "Institutional Governance",
        "title": "User Directory Management & Account Suspension",
        "subtitle": "Complete Account Moderation, Role Filtering & Compliance Protection",
        "screenshot": "audit-desktop-admin-users-1440.png",
        "bullets": [
            "Comprehensive User Directory: Search, filter, and inspect every registered account across all three roles.",
            "Status Toggles: Activate, suspend, or reactivate user accounts with immediate database persistence.",
            "Mandatory Suspension Reason: Administrators must provide a formal audit reason before suspending an account.",
            "Root Admin Protection: Root institutional administrator cannot be suspended, preventing accidental lockout."
        ],
        "tech": [
            "Route: /admin/users",
            "Component: src/features/admin/UserManagementTable.tsx",
            "RPC: admin_suspend_user(target_user_id, reason)",
            "Security: Root admin lockout check enforced in SQL function"
        ],
        "notes": "User Management gives administrators complete oversight. Accounts can be activated or suspended with a mandatory audit reason, while the root admin account is protected against lockout."
    },
    {
        "num": 47,
        "type": "feature",
        "section": "Institutional Governance",
        "title": "Student Enrollment Verification — Methods A & B",
        "subtitle": "Dual-Mode Verification via Automated Roster Matching & Manual Administrative Override",
        "screenshot": "batch5-admin-student-verify-1440.png",
        "bullets": [
            "Method A: Roster Comparison: Compares student details against official registrar institutional_roster data.",
            "Method B: Manual Approval: Admin enters Institute, Programme, Roll Number, and Semester with mandatory reason.",
            "Roll Number Allocation: Links student profile to verified roll number, locking it against user modification.",
            "Instant Activation: Transitions account_status to 'ACTIVE' and dispatches congratulations notification."
        ],
        "tech": [
            "Route: /admin/verifications (Students Tab)",
            "Component: src/features/admin/AlumniVerificationManagement.tsx",
            "RPC: admin_verify_student_enrollment(user_id, roll_number, ...)",
            "Audit: Logged into audit_logs table with admin actor UUID"
        ],
        "notes": "Student verification supports two distinct workflows: Method A matches against the uploaded registrar roster, while Method B allows manual administrative approval with mandatory justification."
    },
    {
        "num": 48,
        "type": "feature",
        "section": "Institutional Governance",
        "title": "Institutional Roster Management & CSV Importer",
        "subtitle": "Bulk Academic Roster Ingestion with Schema Validation & Duplicate Prevention",
        "screenshot": "batch4-admin-roster-csv-importer-1440.png",
        "bullets": [
            "Bulk CSV Importer: Upload registrar-issued CSV files containing thousands of student enrollment records.",
            "Header & Schema Validation: Validates required columns (Institute, Programme, Roll Number, Batch, Email).",
            "Conflict & Duplicate Detection: Upsert logic handles duplicate roll numbers without corrupting existing records.",
            "Real-Time Import Summary: Displays rows processed, successful insertions, and error rows with exact line numbers."
        ],
        "tech": [
            "Route: /admin/roster",
            "Component: src/features/admin/StudentCsvRosterImporter.tsx",
            "Database: institutional_roster table bulk upsert",
            "Validation: Client-side PapaParse CSV parser with schema checker"
        ],
        "notes": "The CSV Roster Importer allows bulk onboarding of student cohorts. It validates CSV headers, detects duplicates, and upserts official registrar data directly into the database."
    },
    {
        "num": 49,
        "type": "feature",
        "section": "Institutional Governance",
        "title": "Alumni Degree Verification Queue",
        "subtitle": "Document Inspection Workflow Ensuring Only Genuine Graduates Receive Alumni Status",
        "screenshot": "admin-verifications-desktop.png",
        "bullets": [
            "Verification Queue: Displays pending alumni applicants with graduation year, degree, and uploaded certificate.",
            "Secure Document Viewer: 1-click inspection of uploaded degree PDFs and student IDs via signed storage URLs.",
            "Decision Controls: Approve elevates account to verified ALUMNI; Reject prompts for explanatory feedback.",
            "Gold Shield Activation: Approval awards the official verified alumni badge across the public directory."
        ],
        "tech": [
            "Route: /admin/verifications (Alumni Tab)",
            "Component: src/features/admin/AlumniVerificationManagement.tsx",
            "Database: alumni_verifications status update to 'APPROVED'",
            "Storage: Signed URL generated via verification-documents bucket"
        ],
        "notes": "Alumni verification ensures network integrity. Administrators review uploaded degree certificates and approve or reject applications, awarding verified badges upon confirmation."
    },
    {
        "num": 50,
        "type": "feature",
        "section": "Institutional Governance",
        "title": "Academic Hierarchy Explorer",
        "subtitle": "Interactive University Topology: Institute -> Degree Programme -> Cohort Year",
        "screenshot": "hierarchy-desktop-1440.png",
        "bullets": [
            "Visual Academic Tree: Explores complete university hierarchy from Institute (IET, IM, IOD) down to cohorts.",
            "Real-Time Student Tally: Displays enrolled student count, verified percentage, and unverified records per cohort.",
            "Cohort Drill-Down: Expanding any cohort reveals the complete student roster with roll numbers and semesters.",
            "Institutional Mapping: Direct structural reflection of JK Lakshmipat University academic organization."
        ],
        "tech": [
            "Route: /admin/roster (Hierarchy Tab)",
            "Component: src/features/admin/AcademicHierarchyExplorer.tsx",
            "Database: Recursive tree query grouping institutional_roster data",
            "Performance: Client-side memoized hierarchy node expansion"
        ],
        "notes": "The Academic Hierarchy Explorer visualizes university structure in an interactive tree: Institute down to Programme and Cohort Year, showing enrollment numbers and verification status at every level."
    },
    {
        "num": 51,
        "type": "feature",
        "section": "Institutional Governance",
        "title": "Roll Number Management & Sequence Allocator",
        "subtitle": "Automated Collision-Free Sequential Roll Number Generator for Fresh Batches",
        "screenshot": "hierarchy-roll-allocator-tablet-1024.png",
        "bullets": [
            "Automated Sequence Generation: Auto-generates sequential roll numbers (e.g. 2024BTECH001 – 2024BTECH120).",
            "Pattern-Based Formatting: Supports institute prefixes (IET, IM, IOD), degree codes, and year indicators.",
            "Collision Detection: Checks existing database records to prevent duplicate roll number allocation.",
            "One-Click Cohort Assignment: Assigns generated roll numbers to unallocated students in a single transaction."
        ],
        "tech": [
            "Component: src/features/admin/AcademicHierarchyExplorer.tsx modal",
            "Database: Atomic transaction assigning roll numbers",
            "Validation: Unique constraint on institutional_roster.roll_number",
            "Responsive: Tested and verified on 1024px tablet viewport"
        ],
        "notes": "The Roll Sequence Allocator generates collision-free roll numbers for newly admitted batches. It formats numbers according to institutional patterns and assigns them in an atomic transaction."
    },
    {
        "num": 52,
        "type": "feature",
        "section": "Institutional Governance",
        "title": "Student-to-Alumni Graduation Lifecycle Transition",
        "subtitle": "Preserving Academic Heritage while Elevating Graduated Students to Alumni Mentors",
        "screenshot": "batch4-admin-user-details-sheet-1440.png",
        "bullets": [
            "Graduation Transition Engine: Upgrades graduating final-year students into official alumni accounts.",
            "Historical Preservation: Retains student academic record, GPA, and graduation year intact within database.",
            "Alumni Feature Activation: Unlocks alumni capabilities: mentorship availability configuration and job posting.",
            "Batch Operation: Administrators can graduate entire degree cohorts simultaneously upon registrar clearance."
        ],
        "tech": [
            "Component: src/features/admin/UserManagementTable.tsx drawer",
            "RPC: admin_graduate_student_to_alumni(student_user_id)",
            "Data Migration: Creates alumni_profiles row while keeping academic link",
            "Security: Updates JWT role claim upon next token refresh"
        ],
        "notes": "Graduation lifecycle management elevates graduating students into alumni mentors. Historical academic records are preserved while unlocking alumni privileges like mentoring and job posting."
    },
    {
        "num": 53,
        "type": "feature",
        "section": "Institutional Governance",
        "title": "Admin Mentorship Oversight & Quality Governance",
        "subtitle": "Institutional Oversight of Campus-Wide Mentoring Health, Hours & Feedback",
        "screenshot": "batch4-admin-mentorship-oversight-1440.png",
        "bullets": [
            "Campus-Wide Mentorship Logs: Real-time visibility into all scheduled, active, and completed mentorship sessions.",
            "Quality Safeguards: Inspect session feedback ratings and flag any inappropriate conduct or low ratings.",
            "Intervention Capabilities: Administrators can cancel, reschedule, or reassign disputed mentorship sessions.",
            "Accreditation Metrics: Aggregates total completed mentoring hours for NAAC and NIRF institutional reporting."
        ],
        "tech": [
            "Route: /admin/mentorship",
            "Component: src/features/admin/AdminMentorshipOversight.tsx",
            "Database: Full read access across mentorship_sessions & feedback",
            "RLS Scope: Admin-only oversight policy bypasses user isolation"
        ],
        "notes": "The Mentorship Oversight module monitors university-wide mentoring activity. Administrators inspect session logs, track completed hours, and ensure institutional standards are maintained."
    },
    {
        "num": 54,
        "type": "feature",
        "section": "Institutional Governance",
        "title": "Opportunity Moderation Queue & Content Standards",
        "subtitle": "Protecting Students from Unverified Openings via Strict Administrative Pre-Approval",
        "screenshot": "admin-opportunities-desktop.png",
        "bullets": [
            "Pre-Publication Moderation: Every job opening posted by alumni or recruiters enters the moderation queue.",
            "Verification Checklist: Admin verifies employer authenticity, job description, compensation, and deadline.",
            "Approval & Rejection Actions: Approved openings publish instantly; rejected postings include feedback notes.",
            "Content Standards Enforcement: Prevents spam, unpaid exploitative roles, or fraudulent postings."
        ],
        "tech": [
            "Route: /admin/opportunities",
            "Component: src/features/careers/OpportunityModerationQueue.tsx",
            "Database: opportunities.is_active boolean toggle",
            "Audit: Approval action logged with administrator actor UUID"
        ],
        "notes": "Quality control is enforced via the Opportunity Moderation Queue. Administrators verify employer authenticity and compensation before approving opportunities for public student viewing."
    },
    {
        "num": 55,
        "type": "feature",
        "section": "Institutional Governance",
        "title": "Institutional Reporting, Governance & NAAC / NIRF Metrics",
        "subtitle": "Accreditation-Ready Reporting on Alumni Engagement & Placement Outcomes",
        "screenshot": "admin-overview-desktop.png",
        "bullets": [
            "Accreditation Analytics: Generates verified metrics required for NAAC Criterion 5 and NIRF ranking submissions.",
            "Alumni Engagement Rates: Quantifies percentage of alumni actively mentoring, hiring, or connecting.",
            "Placement Contribution: Measures student job applications and successful corporate referrals via alumni.",
            "Data Export: Supports exporting structured CSV and PDF reports for university board presentations."
        ],
        "tech": [
            "Component: src/features/admin/AdminOverviewDashboard.tsx",
            "Output: Accreditation-ready metrics and statistical aggregates",
            "Compliance: NAAC / NIRF criteria alignment",
            "Audit: Backed by immutable PostgreSQL records"
        ],
        "notes": "JKLU Connect delivers direct administrative value for university accreditation. The reporting suite compiles verified alumni engagement metrics required for NAAC and NIRF evaluations."
    },
    {
        "num": 56,
        "type": "feature",
        "section": "Institutional Governance",
        "title": "Immutable Administrative Audit Log Viewer",
        "subtitle": "Complete Regulatory Accountability with Permanent Record of Administrative Actions",
        "screenshot": "admin-audit-trail-1440.png",
        "bullets": [
            "Immutable Audit Trail: Every administrative action (suspension, verification, role change) is permanently logged.",
            "Comprehensive Metadata: Records actor UUID, target user ID, action type, client IP address, and timestamp.",
            "Search & Filter: Search audit logs by administrator name, action type, or date range.",
            "Non-Repudiation Security: audit_logs table is append-only; records cannot be updated or deleted by any user."
        ],
        "tech": [
            "Route: /admin/audit",
            "Component: src/features/admin/AuditLogViewer.tsx",
            "Database: audit_logs table with INSERT-only RLS policy",
            "Immutability: UPDATE and DELETE operations strictly revoked"
        ],
        "notes": "Every administrative action is permanently recorded in the immutable audit trail. Capturing actor UUID, action type, and timestamps ensures complete regulatory accountability."
    },

    # --------------------------------------------------------------------------
    # SECTION 6: COMPLETE CROSS-PORTAL WORKFLOWS (Slides 57-61)
    # --------------------------------------------------------------------------
    {
        "num": 57,
        "type": "feature",
        "section": "Cross-Portal Workflows",
        "title": "E2E Workflow: Student-to-Alumni Networking Connection",
        "subtitle": "Multi-Step Interactive Networking Journey from Search to Mutual Connection",
        "screenshot": "batch5-student-connections-1440.png",
        "bullets": [
            "Step 1: Discovery: Student locates target alumni in Directory filtering by IET department and tech domain.",
            "Step 2: Invitation: Student clicks 'Connect', drafting a personalized introduction note (up to 300 chars).",
            "Step 3: Notification: Alumnus receives in-app alert and email indicating pending connection request.",
            "Step 4: Mutual Linkage: Alumnus clicks Accept; mutual connection is established across both dashboards."
        ],
        "tech": [
            "Components: DirectoryRouteShell -> SendConnectionModal -> ConnectionManager",
            "Database: connection_requests -> connections transition",
            "Realtime: Realtime channel notifies alumni recipient within 15ms",
            "Status: 100% verified via automated test script"
        ],
        "notes": "This slide traces the complete networking journey. From finding an alumnus in the directory and sending an intro note, to real-time notification delivery and mutual connection confirmation."
    },
    {
        "num": 58,
        "type": "feature",
        "section": "Cross-Portal Workflows",
        "title": "E2E Workflow: 45-Minute Mentorship Lifecycle",
        "subtitle": "From Booking to Early-Lock, Live Video Meeting, Completion & Structured Feedback",
        "screenshot": "batch5-student-mentorship-sessions-1440.png",
        "bullets": [
            "Phase 1: Booking: Student selects mentor's open time slot and inputs mandatory session agenda.",
            "Phase 2: Early-Lock: Before start time, 'Join Meeting' is disabled (SESSION_NOT_STARTED).",
            "Phase 3: Active Window: Live 45-minute countdown runs; meeting URL unlocks for video conference.",
            "Phase 4: Completion & Rating: Post-end join locks; participant completes session; student rates 5 stars."
        ],
        "tech": [
            "State Flow: SCHEDULED -> IN_PROGRESS -> AWAITING_COMPLETION -> COMPLETED",
            "Duration: Exact 45-minute lifecycle enforced via server timestamps",
            "RPC: complete_mentorship_session() handles idempotent completion",
            "Feedback: session_feedback unique constraint prevents duplicate ratings"
        ],
        "notes": "Here is our five-phase mentorship state machine. Early join locks protect meeting privacy, the 45-minute active window enables video conferencing, and completion unlocks mandatory 5-star feedback."
    },
    {
        "num": 59,
        "type": "feature",
        "section": "Cross-Portal Workflows",
        "title": "E2E Workflow: Campus Career Referral Pipeline",
        "subtitle": "Connecting University Talent Directly into Corporate Hiring Systems",
        "screenshot": "batch5-careers-referrals-contrast-1440.png",
        "bullets": [
            "Step 1: Posting: Alumnus creates job opening; administrator approves in Moderation Queue.",
            "Step 2: Application: Student discovers job, submits PDF resume, and requests internal employee referral.",
            "Step 3: Evaluation: Alumnus reviews candidate pitch and downloads resume from secure storage.",
            "Step 4: Submission: Alumnus submits candidate into corporate HR and marks request 'Referred'."
        ],
        "tech": [
            "Components: CareersRouteShell -> ApplicationSubmitModal -> ReferralRequestModal",
            "Storage: Encrypted PDF upload into resumes bucket",
            "Database: referral_requests status updated to 'REFERRED'",
            "Notification: Student notified immediately upon referral submission"
        ],
        "notes": "The career referral pipeline connects students directly with corporate openings. Alumni post roles, students submit resumes, and alumni evaluate candidates before submitting formal employee referrals."
    },
    {
        "num": 60,
        "type": "feature",
        "section": "Cross-Portal Workflows",
        "title": "E2E Workflow: Institutional Student Enrollment Verification",
        "subtitle": "Closing the Loop on Student Onboarding via Official Registrar Data",
        "screenshot": "batch5-admin-student-verify-1440.png",
        "bullets": [
            "Step 1: Signup: Student registers with @jklu.edu.in institutional address; account flagged PENDING.",
            "Step 2: Roster Ingestion: Registrar uploads official student cohort CSV into institutional_roster.",
            "Step 3: Verification: Admin opens verifications queue; Method A displays matching student enrollment record.",
            "Step 4: Activation: Admin confirms approval; account elevates to ACTIVE; roll number locked."
        ],
        "tech": [
            "Components: StudentSignUpForm -> InstitutionalRosterManagement -> AlumniVerificationManagement",
            "RPC: admin_verify_student_enrollment() executes atomic update",
            "Integrity: Validates roll number uniqueness and cohort linkage",
            "Result: Account fully verified with active platform privileges"
        ],
        "notes": "This workflow demonstrates how student onboarding is completed. Following registration, the administrator confirms the student's enrollment against the official registrar roster, unlocking active privileges."
    },
    {
        "num": 61,
        "type": "feature",
        "section": "Cross-Portal Workflows",
        "title": "E2E Workflow: Academic Graduation to Verified Alumni",
        "subtitle": "Seamless Institutional Elevation from Enrolled Undergraduate to Alumni Mentor",
        "screenshot": "admin-tab-users.png",
        "bullets": [
            "Step 1: Completion: Student completes final semester degree requirements confirmed by university registrar.",
            "Step 2: Admin Transition: Administrator executes graduation transition RPC for the graduating batch.",
            "Step 3: Identity Elevation: User account elevates from STUDENT to ALUMNI; verified badge awarded.",
            "Step 4: Alumni Activation: New alumnus configures mentorship availability to guide incoming undergraduates."
        ],
        "tech": [
            "RPC: admin_graduate_student_to_alumni()",
            "Database: Inserts alumni_profiles row; preserves student_profiles history",
            "Auth: Updates user role claim in JWT token",
            "Continuity: Full institutional relationship preserved indefinitely"
        ],
        "notes": "The graduation workflow illustrates how graduating students become alumni mentors. The admin executes the graduation transition RPC, elevating user role while preserving historical academic data."
    },

    # --------------------------------------------------------------------------
    # SECTION 7: TECHNICAL ARCHITECTURE, DATABASE AND SECURITY (Slides 62-69)
    # --------------------------------------------------------------------------
    {
        "num": 62,
        "type": "feature",
        "section": "Technical Architecture",
        "title": "Seven-Module Architecture & Subsystem Boundaries",
        "subtitle": "Modular, Loosely Coupled System Architecture Ensuring Scalability",
        "screenshot": "audit-desktop-admin-overview-1440.png",
        "bullets": [
            "Module 1: Foundations: Zero-cost infrastructure, database migrations, and build configurations.",
            "Module 2: Auth & Profiles: Role-based identity, TOTP MFA, domain locks, and academic isolation.",
            "Module 3: Networking: Directory multi-filters, connection requests, and mutual relationships.",
            "Module 4: Mentorship: Availability scheduling, 45-min timers, early-lockouts, and feedback ratings.",
            "Module 5: Careers & Referrals: Job board, resume storage, applications, and alumni referrals.",
            "Module 6: Admin Governance: Verification queues, CSV roster importer, hierarchy explorer, and audit logs.",
            "Module 7: Notifications: Realtime websocket synchronization and deep-linking action payloads."
        ],
        "tech": [
            "Architecture: 7 Cohesive Subsystems (M1 through M7)",
            "Organization: src/features/ modular directory structure",
            "Coupling: Independent database schemas with clear foreign keys",
            "Testing: Dedicated automated test suites for each module"
        ],
        "notes": "The codebase is architected into seven cohesive subsystems. Each module owns its UI components, database tables, and security policies, ensuring maintainability and clean feature isolation."
    },
    {
        "num": 63,
        "type": "erd",
        "section": "Technical Architecture",
        "title": "Complete Database ER Diagram in Traditional Chen Notation",
        "subtitle": "Conceptual Relational Modeling of All 17 PostgreSQL Entities, Attributes & Cardinalities",
        "screenshot": "JKLU-Connect-Chen-ERD.png",
        "bullets": [],
        "tech": [],
        "notes": "Here we present the comprehensive Entity-Relationship Diagram in traditional Chen notation, visualizing all 17 database entities, weak entities, multivalued attributes, relationships, and cardinalities. Chen notation was specifically chosen for academic rigor and clear representation of relational multiplicities."
    },
    {
        "num": 64,
        "type": "feature",
        "section": "Technical Architecture",
        "title": "Database Schema, Foreign Keys & Relational Integrity",
        "subtitle": "17 Production PostgreSQL Tables with Strict Referential Integrity & Constraints",
        "screenshot": "admin-audit-desktop.png",
        "bullets": [
            "17 Core Tables: Comprehensive schema covering profiles, mentorship, networking, careers, and audit trails.",
            "Referential Integrity: Cascading foreign keys ensure child records are handled gracefully upon user deletion.",
            "Database Constraints: Check constraints enforce scheduled_at < end_time and rating BETWEEN 1 AND 5.",
            "Composite Unique Keys: Unique constraints prevent double-bookings, duplicate reviews, and self-connections."
        ],
        "tech": [
            "Database: PostgreSQL 17.11 (Supabase Hosted, ap-south-1 Mumbai)",
            "Integrity: 24 Foreign Key relationships with strict cascade rules",
            "Constraints: 12 CHECK constraints & 8 UNIQUE composite indexes",
            "Transactions: Stored procedures execute inside atomic ACID blocks"
        ],
        "notes": "Our schema comprises 17 PostgreSQL tables enforcing relational integrity. Check constraints validate business rules like ratings between 1 and 5, while composite unique keys prevent duplicate reviews."
    },
    {
        "num": 65,
        "type": "feature",
        "section": "Technical Architecture",
        "title": "Row Level Security (RLS) & Multi-Tenant Data Isolation",
        "subtitle": "56 Kernel-Level PostgreSQL Policies Enforcing Absolute Privacy & Role Boundaries",
        "screenshot": "admin-tab-audit.png",
        "bullets": [
            "Kernel-Level Security: 56 PostgreSQL RLS policies guarantee security even against direct REST API tampering.",
            "auth.uid() Ownership: Users can only mutate profile and application rows matching their authenticated UUID.",
            "Admin Role Gating: Administrative tables enforce auth.jwt() ->> 'role' = 'ADMIN' check on all operations.",
            "Private Storage Policies: Resume and verification document buckets restricted to authorized participants."
        ],
        "tech": [
            "Policies: 56 active Row Level Security policies across public schema",
            "Enforcement: Zero trust — client cannot bypass database rules",
            "Audit: Verified via verify-admin-role-denial.ts and RLS audit suites",
            "Result: 100% data isolation between students, alumni, and peers"
        ],
        "notes": "Security is enforced at the database kernel level through 56 PostgreSQL Row Level Security policies. Even if an attacker bypasses the React frontend using curl or Postman, PostgreSQL denies unauthorized access."
    },
    {
        "num": 66,
        "type": "feature",
        "section": "Technical Architecture",
        "title": "Notification Engine & Supabase Realtime Architecture",
        "subtitle": "PostgreSQL Trigger-Driven Event Pipeline Delivering Sub-15ms In-App Alerts",
        "screenshot": "notifications-desktop.png",
        "bullets": [
            "Trigger-Driven Dispatch: Database triggers automatically generate notification rows on key user events.",
            "WebSocket Subscriptions: Supabase Realtime pushes notifications to connected client browsers in under 15ms.",
            "JSONB Action Payloads: Notifications embed deep-link routes and context metadata in structured JSONB format.",
            "Zero Polling Overhead: Eliminates wasteful HTTP polling, conserving server bandwidth and client battery."
        ],
        "tech": [
            "Engine: PostgreSQL Triggers + Supabase Realtime (WebSockets)",
            "Table: notifications with unread boolean and category ENUM",
            "Payload: data JSONB with { link: '/sessions', entityId: '...' }",
            "Latency: Sub-15ms event delivery from database commit to client UI"
        ],
        "notes": "Our notification engine uses PostgreSQL triggers paired with Supabase Realtime websocket subscriptions. When an event occurs, the database commits the notification and pushes it to the browser in under 15ms without polling."
    },
    {
        "num": 67,
        "type": "feature",
        "section": "Technical Architecture",
        "title": "Mentorship Concurrency, Timers & Idempotent RPCs",
        "subtitle": "Deterministic Time-Window Enforcement & Race-Condition Defense",
        "screenshot": "mentorship-sessions-tablet-768.png",
        "bullets": [
            "45-Minute Window Math: Session boundaries calculated deterministically as scheduled_at + interval '45 minutes'.",
            "Early & Late Lockouts: Client and server reject join attempts outside the active session window.",
            "Idempotent Completion RPC: complete_mentorship_session() guarantees safe execution regardless of who clicks first.",
            "Concurrency Locking: Advisory row locks prevent double-booking collisions during simultaneous checkout."
        ],
        "tech": [
            "RPC: complete_mentorship_session(session_id)",
            "Timing: Client clock synchronized with server time via header drift check",
            "Locking: SELECT FOR UPDATE on mentor_availability during booking",
            "Status: AWAITING_COMPLETION state reached automatically after 45 mins"
        ],
        "notes": "Mentorship timing is enforced through server timestamp calculations. Idempotent stored procedures ensure that simultaneous completion clicks from both student and mentor execute safely without race conditions."
    },
    {
        "num": 68,
        "type": "feature",
        "section": "Technical Architecture",
        "title": "Application Hosting, CI/CD Pipeline & Zero-Cost Architecture",
        "subtitle": "Global Edge Deployment on Cloudflare Pages with $0.00 Software Licensing Cost",
        "screenshot": "audit-desktop-landing-1440.png",
        "bullets": [
            "Global Edge Delivery: Static assets distributed across Cloudflare's 300+ city edge network for sub-50ms TTFB.",
            "Zero-Cost Architecture: Leverages generous free tiers: Cloudflare Pages + Supabase Free + Open-Source Stack.",
            "Automated CI/CD: Automated production deployments on every verified commit pushed to the GitHub repository.",
            "Security Headers: Configured with Content Security Policy, HSTS, and X-Frame-Options clickjacking defense."
        ],
        "tech": [
            "Hosting: Cloudflare Pages (Production: https://jklu-connect.pages.dev)",
            "Repository: https://github.com/twinggsto/jklu-connect",
            "Cost: Exactly $0.00 per month (Satisfies PRD zero-cost constraint)",
            "Build: Vite production build with gzip and brotli compression"
        ],
        "notes": "JKLU Connect is deployed live on Cloudflare Pages connected to our GitHub repository. With edge caching and asset compression, the platform incurs exactly $0.00 in hosting and software licensing costs."
    },
    {
        "num": 69,
        "type": "feature",
        "section": "Technical Architecture",
        "title": "Quality Assurance & Automated Verification Test Suite",
        "subtitle": "Comprehensive Automated End-to-End Test Harness Covering 100% of Core Workflows",
        "screenshot": "admin-after-refresh.png",
        "bullets": [
            "End-to-End Test Suite: Automated TypeScript test scripts verifying authentic Supabase personas and workflows.",
            "Chrome CDP Automation: Headless Chrome CDP tests capturing responsive layouts across desktop, tablet, and mobile.",
            "Security Verification: Automated checks validating AAL2 TOTP enforcement, RLS data isolation, and role locks.",
            "100% Pass Rate: All audit verification scripts exit with zero errors on production database."
        ],
        "tech": [
            "Harness: scripts/verify-full-audit.ts, scripts/verify-m1 through m8",
            "Browser CDP: Headless Chrome automation via Chrome DevTools Protocol",
            "Coverage: 100% coverage of auth, networking, mentorship, and admin",
            "Result: 100% Pass rate across 100+ automated test assertions"
        ],
        "notes": "Our engineering methodology incorporated automated end-to-end verification scripts executing over 100 test cases across authentic Supabase accounts and Chrome CDP headless captures, achieving a 100% pass rate."
    },

    # --------------------------------------------------------------------------
    # SECTION 8: EDGE CASES AND ERROR-HANDLING DEMONSTRATION (Slides 70-75)
    # --------------------------------------------------------------------------
    {
        "num": 70,
        "type": "feature",
        "section": "Edge Cases & Defense",
        "title": "Edge Cases: Authentication & MFA Security Failures",
        "subtitle": "Defending Institutional Boundaries Against Malformed Input & Credential Probing",
        "screenshot": "login-validation-errors-1440.png",
        "bullets": [
            "Commercial Email Rejection: Rejects @gmail.com on student signup with clear institutional email requirement.",
            "Invalid Password Alert: Displays friendly error toast while preventing timing attack user enumeration.",
            "Incorrect TOTP Handling: Rejects invalid MFA codes, preventing unauthorized administrative elevation.",
            "AAL1 Access Interception: Blocks direct navigation to /admin, redirecting unauthenticated or single-factor users."
        ],
        "tech": [
            "Component: src/features/auth/LoginForm.tsx & StudentSignUpForm.tsx",
            "Error Codes: invalid_credentials, invalid_grant, aal_mismatch",
            "Recovery: Informs user of exact corrective step without leaking auth state",
            "Status: Verified against invalid syntax, wrong passwords, and bad TOTP"
        ],
        "notes": "We thoroughly stress-tested authentication edge cases: non-JKLU domains, invalid passwords, expired links, and missing AAL2 elevation. Every edge case is met with defensive recovery paths and clear UI feedback."
    },
    {
        "num": 71,
        "type": "feature",
        "section": "Edge Cases & Defense",
        "title": "Edge Cases: Mentorship Timing Locks & Lockouts",
        "subtitle": "Strict Meeting Boundary Enforcement Preventing Premature & Post-Session Intrusions",
        "screenshot": "batch5-student-mentorship-sessions-1440.png",
        "bullets": [
            "Premature Join Lock: Clicking 'Join Meeting' before start time returns error SESSION_NOT_STARTED.",
            "Post-End Expiration: Clicking 'Join Meeting' after 45 minutes return error SESSION_JOIN_CLOSED.",
            "Meeting Privacy Preserved: Meeting URL is dynamically withheld until the active scheduled window commences.",
            "Awaiting Completion Safety: Session automatically transitions to awaiting completion once time expires."
        ],
        "tech": [
            "Component: src/features/mentorship/SessionsManager.tsx",
            "Error Handlers: SESSION_NOT_STARTED and SESSION_JOIN_CLOSED",
            "Timing Check: Math.floor(Date.now()) compared against scheduled timestamps",
            "Protection: Prevents unauthorized participant access outside session hours"
        ],
        "notes": "The mentorship timer enforces strict physical boundaries: early join attempts return SESSION_NOT_STARTED, while post-end join attempts return SESSION_JOIN_CLOSED, protecting participant meeting privacy."
    },
    {
        "num": 72,
        "type": "feature",
        "section": "Edge Cases & Defense",
        "title": "Edge Cases: Concurrency & Duplicate Feedback Prevention",
        "subtitle": "Database Unique Constraints & Advisory Locks Preventing Collision Vulnerabilities",
        "screenshot": "student-booking-modal-1440.png",
        "bullets": [
            "Duplicate Review Rejection: PostgreSQL unique constraint UNIQUE(session_id, student_id) rejects second review.",
            "Double-Booking Prevention: Simultaneous slot booking attempts are serialized; second attempt receives slot unavailable.",
            "Self-Connection Defense: Database check constraint sender_id != recipient_id blocks self-connection attempts.",
            "Admin Connection Denial: Connection modal prevents sending networking invitations to administrative staff."
        ],
        "tech": [
            "Constraints: UNIQUE(session_id, student_id), CHECK(sender_id != recipient_id)",
            "Concurrency: PostgreSQL row-level locks on mentor_availability",
            "Error Handling: Traps error code 23505 (unique_violation) gracefully",
            "Result: Corrupt or duplicate database states are mathematically impossible"
        ],
        "notes": "Database unique constraints prevent duplicate reviews, while advisory locks and check constraints block simultaneous double-bookings and self-connections, guaranteeing zero corrupt states."
    },
    {
        "num": 73,
        "type": "feature",
        "section": "Edge Cases & Defense",
        "title": "Edge Cases: Roster Inconsistencies & Roll Collisions",
        "subtitle": "Resilient Ingestion Handling Malformed Headers, Missing Programmes & Duplicates",
        "screenshot": "batch4-admin-roster-csv-importer-1440.png",
        "bullets": [
            "Missing Column Rejection: Rejects malformed CSV uploads missing required fields with exact line numbers.",
            "Roll Number Collision Defense: Duplicate roll numbers within the same institute are detected and flagged.",
            "Invalid Cohort Year Defense: Rejects invalid graduation years outside institutional operational parameters.",
            "Atomic Roll Allocation: Roll sequence allocator assigns numbers sequentially inside an atomic transaction."
        ],
        "tech": [
            "Component: src/features/admin/StudentCsvRosterImporter.tsx",
            "Validation: Row-by-row schema verification before database commit",
            "Error Reporting: Visual error table showing exact row index and field error",
            "Integrity: Non-destructive rollback on catastrophic CSV errors"
        ],
        "notes": "The institutional roster importer gracefully handles malformed CSVs, duplicate roll numbers, and missing academic programmes, reporting exact row numbers to the administrator to prevent data pollution."
    },
    {
        "num": 74,
        "type": "feature",
        "section": "Edge Cases & Defense",
        "title": "Edge Cases: Storage Security & Resume Data Isolation",
        "subtitle": "Preventing Cross-Candidate Resume Leaks & Enforcing File Type Policies",
        "screenshot": "student-job-application-modal-1440.png",
        "bullets": [
            "Executable File Rejection: File picker and client validation reject non-document files (.exe, .zip, .js).",
            "File Size Limits: Restricts uploaded resumes to 5MB, preventing denial-of-service storage exhaustion.",
            "Cross-Student Isolation: Competing students cannot query or download other applicants' resumes.",
            "Signed Download URLs: Resumes generate temporary signed URLs accessible only by the applicant and hiring alumni."
        ],
        "tech": [
            "Storage: Supabase Storage bucket resumes with RLS enabled",
            "Validation: MIME type check: application/pdf, .doc, .docx only",
            "Policy: resumes_applicant_and_job_creator_only",
            "Security: Prevents competitor surveillance and resume plagiarism"
        ],
        "notes": "Storage bucket security policies enforce strict access control: student resumes can only be downloaded by the applicant and the alumnus offering the specific opportunity, preventing competitor surveillance."
    },
    {
        "num": 75,
        "type": "feature",
        "section": "Edge Cases & Defense",
        "title": "Multi-Device Responsive Adaptability & Viewports",
        "subtitle": "Pixel-Perfect Layouts Across Desktop (1440px), Tablet (1024px & 768px) and Mobile (390px)",
        "screenshot": "batch2-landing-390.png",
        "bullets": [
            "Desktop Viewports (1440px): High-density layouts, multi-column grids, and persistent left navigation.",
            "Tablet Viewports (1024px & 768px): Fluid two-column grids, collapsible filter bars, and touch modals.",
            "Mobile Viewports (390px & 375px): Single-column cards, bottom navigation, and full-screen drawer menus.",
            "Typography & Contrast: Fluid text sizing and WCAG AAA color contrast compliance across dark and light modes."
        ],
        "tech": [
            "Breakpoints: Tested on 1440px, 1280px, 1024px, 768px, 390px, 375px",
            "Design System: Tailwind CSS with institutional navy and cyan color tokens",
            "Verification: Captured via headless Chrome across all six standard viewports",
            "Accessibility: High-contrast focus rings and screen-reader label compliance"
        ],
        "notes": "JKLU Connect is engineered for any device: Desktop, Tablet, and Mobile, ensuring complete accessibility across smartphones, iPads, and laptops without layout degradation."
    },

    # --------------------------------------------------------------------------
    # SECTION 9: CONCLUSION, TECHNICAL VIVA DEFENSE & Q&A (Slide 76)
    # --------------------------------------------------------------------------
    {
        "num": 76,
        "type": "hero",
        "section": "Summary & Viva Defense",
        "title": "Project Summary, Technical Achievements & Viva Q&A",
        "subtitle": "Complete Institutional Alumni Platform Deployed in Production at Zero License Cost",
        "screenshot": "audit-desktop-admin-overview-1440.png",
        "bullets": [
            "Production Deployed: Live at https://jklu-connect.pages.dev, backed by hosted Supabase PostgreSQL 17 in Mumbai.",
            "Architectural Rigor: 17 relational database tables, 56 Row Level Security policies, and AAL2 TOTP security.",
            "Institutional Governance: Verified student onboarding, registrar CSV roster imports, and academic hierarchy.",
            "Zero Software Cost: Engineered entirely using modern free-tier platforms satisfying the institutional budget constraint."
        ],
        "tech": [
            ("17 Tables", "Relational Schema Entities"),
            ("56 Policies", "PostgreSQL Row Level Security"),
            ("100% Pass", "Automated QA Verification"),
            ("$0.00 Cost", "Cloudflare Pages & Supabase")
        ],
        "notes": "In conclusion, JKLU Connect delivers a complete, verified, enterprise-ready alumni ecosystem for JK Lakshmipat University. It features 17 database tables, 56 RLS policies, 3 strictly partitioned user roles, AAL2 TOTP security, and a 100% test pass rate — deployed live at zero software licensing cost. We now welcome questions from the evaluation committee."
    }
]

print(f"[Slides Data] Loaded {len(SLIDES)} complete slide definitions.")
