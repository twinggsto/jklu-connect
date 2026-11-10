# JKLU CONNECT — Local Development Personas & Login Guide
**Document Version:** 1.0.0  
**Milestone:** M1-B3 (Local Persona Provisioning & TypeScript Type Generation)  
**Classification:** Development & Testing Reference Only  

> [!CAUTION]
> **DEVELOPMENT-ONLY SYNTHETIC IDENTITIES**  
> All credentials, emails, and student profiles documented in this guide are strictly synthetic fixtures designed solely for local Docker development and automated testing.  
> **Never commit real student data, real administrative credentials, or hosted Supabase service-role keys into source control.**

---

## 1. Quick Reference: Development Personas

| Role | Name | Synthetic Email | Development Password | Auth UUID | Account Status | MFA Level | Directory Visible |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Student** | Aarav Sharma | `student.demo@jklu.edu.in` | `StudentDemo123!` | `a0000000-0000-4000-a000-000000000001` | `ACTIVE` | AAL1 | No (`false`) |
| **Alumni / Mentor** | Vikramaditya Singhania | `alumni.demo@jklu.edu.in` | `AlumniDemo123!` | `a0000000-0000-4000-a000-000000000002` | `ACTIVE` | AAL1 | **Yes** (`true`) |
| **Administrator** | Dr. Sunita Mehta | `admin.demo@jklu.edu.in` | `AdminDemo123!` | `a0000000-0000-4000-a000-000000000003` | `ACTIVE` | **AAL2 (TOTP)** | No (`false`) |

---

## 2. Persona Specifications & Internal State

### 2.1 Student Persona — Aarav Sharma
- **Primary Login Email:** `student.demo@jklu.edu.in`
- **Password:** `StudentDemo123!`
- **User Role:** `STUDENT`
- **Academic Enrolment Linkage:**
  - Institute: Institute of Engineering and Technology (`IET`)
  - Programme: B.Tech Computer Science and Engineering (`BTECH_CSE`)
  - Cohort: `BTECH_CSE_2022` (Admission: 2022, Expected Graduation: 2026)
  - Roll Number: `2022BTECH001` (Semester 5, Status: `ENROLLED`)
  - Verification: Auto-matched and linked via `app_internal.process_user_email_confirmation()`
- **Profile Summary:**
  - Headline: `B.Tech CSE Student | Class of 2026`
  - Bio: *Third-year undergraduate student at JK Lakshmipat University interested in systems engineering, distributed systems, and web technologies.*
  - Directory Visibility: `false` (PRD Section 4.3 default; private until explicit opt-in)
- **Application Activity:**
  - Submitted job application for *Frontend Engineering Intern (Winter 2026)* at EdTech Labs.
  - Accepted mentorship request with Mentor Vikramaditya Singhania.
  - Scheduled 45-minute mentorship session for `2026-12-10 14:00:00+00`.

---

### 2.2 Alumni / Mentor Persona — Vikramaditya Singhania
- **Primary Login Email:** `alumni.demo@jklu.edu.in`
- **Password:** `AlumniDemo123!`
- **User Role:** `ALUMNI`
- **Alumni Verification:**
  - Claimed Programme: B.Tech CSE (Class of 2020)
  - Claimed Roll Number: `2016BTECH042`
  - Verification Document: `synthetic/verifications/2016BTECH042_degree.pdf`
  - Status: `APPROVED` (Approved by Admin Dr. Sunita Mehta)
- **Mentor Configuration:**
  - Accepting Mentees: `true` (Cap: 5 active mentees)
  - Topics: *Software Engineering, System Design, Cloud Architecture, Interview Prep*
  - Availabilities: Wednesdays 14:00–17:00 and Saturdays 10:00–13:00
- **Directory Visibility:**
  - `directory_visibility_consent = true`
  - Fully discoverable in `public.profile_directory_view` by active authenticated users.
- **Created Opportunities:**
  - *Software Engineer - Distributed Systems* @ CloudTech Innovations (Full-time, `APPROVED_PUBLISHED`)
  - *Frontend Engineering Intern (Winter 2026)* @ EdTech Labs (Internship, `APPROVED_PUBLISHED`)
  - *Associate Product Manager* @ Innovation Dynamics (Full-time, `PENDING_APPROVAL`)

---

### 2.3 Administrator Persona — Dr. Sunita Mehta (AAL2 TOTP Enforced)
- **Primary Login Email:** `admin.demo@jklu.edu.in`
- **Password:** `AdminDemo123!`
- **User Role:** `ADMIN`
- **Mandatory MFA Policy:**
  - All privileged database operations (`approve_alumni_verification`, `guard_user_protected_columns`, audit log access, opportunity approval) require **BOTH** administrator role **AND** an elevated AAL2 JWT session (`auth.jwt() ->> 'aal' = 'aal2'`).
  - Security is **never weakened or bypassed** to simplify login.
- **Pre-Configured TOTP Factor:**
  - Factor ID: `f0000000-0000-4000-f000-000000000001`
  - Factor Type: `totp`
  - Friendly Name: `JKLU Admin Authenticator`
  - Secret (Base32): `JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP`
  - Authenticator URI:
    ```
    otpauth://totp/JKLU%20CONNECT:admin.demo%40jklu.edu.in?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=JKLU%20CONNECT&algorithm=SHA1&digits=6&period=30
    ```

---

## 3. How to Log In & Elevate Admin Session Locally

### 3.1 Student and Alumni Logins
1. Call Supabase Auth `signInWithPassword`:
   ```typescript
   const { data, error } = await supabase.auth.signInWithPassword({
     email: 'student.demo@jklu.edu.in', // or 'alumni.demo@jklu.edu.in'
     password: 'StudentDemo123!',       // or 'AlumniDemo123!'
   });
   ```
2. Session is immediately active at `aal1` with full role-based access.

### 3.2 Administrator Login with TOTP MFA (Two-Step Elevation)
1. **Step 1: Password Authentication (Yields AAL1 session requiring challenge)**
   ```typescript
   const { data, error } = await supabase.auth.signInWithPassword({
     email: 'admin.demo@jklu.edu.in',
     password: 'AdminDemo123!',
   });
   // AAL assurance check:
   const aal = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
   // aal.data.currentLevel === 'aal1', aal.data.nextLevel === 'aal2'
   ```

2. **Step 2: Elevate to AAL2 with 6-Digit TOTP Code**
   - Option A: Generate current code via CLI:
     ```bash
     npx tsx scripts/bootstrap-admin-mfa.ts --code
     ```
   - Option B: Add `JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP` into your authenticator app (Google Authenticator, Microsoft Authenticator, 1Password).
   - Submit the code via `mfa.challengeAndVerify`:
     ```typescript
     const { data: elevatedSession, error } = await supabase.auth.mfa.challengeAndVerify({
       factorId: 'f0000000-0000-4000-f000-000000000001',
       code: totpCode, // e.g. "123456"
     });
     // elevatedSession.session.user now contains AAL2 claims
     ```

3. **Verify Admin Elevation Programmatically:**
   ```bash
   npx tsx scripts/bootstrap-admin-mfa.ts --verify-login
   ```

4. **Factor Recovery & Reset Testing:**
   Per ADR-004 and implementation plan testing runbook, to test recovery when an administrator loses their TOTP device:
   ```bash
   npx tsx scripts/bootstrap-admin-mfa.ts --reset-admin
   ```
   To re-enroll the default test factor:
   ```bash
   npx tsx scripts/bootstrap-admin-mfa.ts --enroll-admin
   ```

---

## 4. Automated Provisioning & Seeding Pipeline

To completely provision or refresh local synthetic data:

```bash
# 1. Populate reference academic hierarchy, cohorts, skills, domains & unlinked rosters
Get-Content supabase/seed.sql -Raw | docker exec -i supabase_db_Alumini psql -U postgres -d postgres -v ON_ERROR_STOP=1

# 2. Provision synthetic Auth personas & link academic/verification records
npx tsx scripts/provision-local-personas.ts

# 3. Seed dependent application records (opportunities, applications, mentorship sessions)
npx tsx scripts/seed-dependent-data.ts

# 4. Verify genuine client logins and RLS policies across all personas
npx tsx scripts/verify-persona-logins.ts
```

All scripts are completely deterministic, repeatable, and collision-safe.
