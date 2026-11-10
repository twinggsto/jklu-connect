/**
 * JKLU CONNECT — Synthetic Local Personas Provisioning Script
 * File: scripts/provision-local-personas.ts
 * 
 * Provisions synthetic-only local development personas for:
 *   1. Admin:   Dr. Sunita Mehta (admin.demo@jklu.edu.in)
 *   2. Student: Aarav Sharma (student.demo@jklu.edu.in)
 *   3. Alumni:  Vikramaditya Singhania (alumni.demo@jklu.edu.in)
 * 
 * Invariants Enforced:
 *   - Strictly synthetic test personas; zero real student data.
 *   - Uses Supabase Auth Admin API (service-role) with email_confirm: true.
 *   - Triggers handle_new_user() and app_internal.process_user_email_confirmation().
 *   - Student automatically matches and links pre-seeded student_enrolments record.
 *   - Alumni persona is marked pre-approved and directory-visible.
 *   - Admin persona is configured with verified TOTP MFA factor (AAL2 compliance).
 *   - Repeatable and idempotent: safe to execute multiple times.
 */

import { createClient } from '@supabase/supabase-js';
import { execSync } from 'child_process';
import type { Database } from '../src/types/database.types';

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';
const DOCKER_BIN = 'C:\\Users\\techs\\AppData\\Local\\Programs\\DockerDesktop\\resources\\bin\\docker.exe';

const supabaseAdmin = createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

export const PERSONAS = {
  admin: {
    id: 'a0000000-0000-4000-a000-000000000003',
    email: 'admin.demo@jklu.edu.in',
    password: 'JkluAdmin#2026!SecOps',
    role: 'ADMIN' as const,
    fullName: 'Dr. Sunita Mehta',
    headline: 'Director of Alumni Relations & University Administrator',
    bio: 'JK Lakshmipat University administrator managing career services, alumni relations, and student mentorship initiatives.',
    appMetadata: { app_role: 'ADMIN' },
    userMetadata: { full_name: 'Dr. Sunita Mehta' },
    mfaFactorId: 'f0000000-0000-4000-f000-000000000001',
    mfaSecret: 'HXDMVJECJJWSRB3HWIZR4IFUGFTWKORX', // Rotated Base32 secret
  },
  student: {
    id: 'a0000000-0000-4000-a000-000000000001',
    email: 'student.demo@jklu.edu.in',
    password: 'JkluStudent#2026!CSE',
    role: 'STUDENT' as const,
    fullName: 'Aarav Sharma',
    headline: 'B.Tech CSE Student | Class of 2026',
    bio: 'Third-year undergraduate student at JK Lakshmipat University interested in systems engineering, distributed systems, and web technologies.',
    appMetadata: { app_role: 'STUDENT' },
    userMetadata: { full_name: 'Aarav Sharma' },
    enrolmentId: '50000000-0000-4000-a000-000000000001',
    rollNumber: '2022BTECH001',
  },
  alumni: {
    id: 'a0000000-0000-4000-a000-000000000002',
    email: 'alumni.demo@jklu.edu.in',
    password: 'JkluAlumni#2026!SysArch',
    role: 'ALUMNI' as const,
    fullName: 'Vikramaditya Singhania',
    headline: 'Senior Software Engineer @ CloudTech | JKLU B.Tech CSE Class of 2020',
    bio: 'Alumnus of JK Lakshmipat University (Class of 2020). 4+ years of industry experience in cloud architecture, distributed systems, and technical mentorship.',
    appMetadata: { app_role: 'ALUMNI', is_demo_preapproved: 'true' },
    userMetadata: { full_name: 'Vikramaditya Singhania' },
    verificationId: '80000000-0000-4000-a000-000000000002',
    mentorProfileId: 'b0000000-0000-4000-b000-000000000002',
    claimedProgrammeId: '20000000-0000-4000-a000-000000000001', // B.Tech CSE
    claimedGradYear: 2020,
    claimedRoll: '2016BTECH042',
  },
};

function executePsql(sql: string): string {
  const cmd = `& "${DOCKER_BIN}" exec -i supabase_db_Alumini psql -U postgres -d postgres -t -A`;
  return execSync(cmd, { shell: 'powershell.exe', input: sql }).toString().trim();
}

async function provisionPersona(persona: typeof PERSONAS[keyof typeof PERSONAS]) {
  console.log(`\n[PROVISION] Processing ${persona.role} persona (${persona.email})...`);

  // Check if user exists in auth.users
  const { data: existingList, error: listError } = await supabaseAdmin.auth.admin.listUsers();
  if (listError) {
    throw new Error(`Failed to list users: ${listError.message}`);
  }

  const existingUser = existingList.users.find(
    (u) => u.id === persona.id || u.email?.toLowerCase() === persona.email.toLowerCase()
  );

  let userId = persona.id;

  if (existingUser) {
    console.log(`  -> User exists (ID: ${existingUser.id}). Updating password and metadata...`);
    userId = existingUser.id;
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(userId, {
      password: persona.password,
      email: persona.email,
      email_confirm: true,
      app_metadata: persona.appMetadata,
      user_metadata: persona.userMetadata,
    });
    if (updateError) {
      throw new Error(`Failed to update user ${persona.email}: ${updateError.message}`);
    }
  } else {
    console.log(`  -> Creating new auth user with fixed UUID: ${persona.id}...`);
    const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
      id: persona.id,
      email: persona.email,
      password: persona.password,
      email_confirm: true,
      app_metadata: persona.appMetadata,
      user_metadata: persona.userMetadata,
    });
    if (createError) {
      throw new Error(`Failed to create user ${persona.email}: ${createError.message}`);
    }
    userId = newUser.user.id;
  }

  // Ensure public.users record has verified role, active status, and profile details
  const updateSql = `
UPDATE public.users 
SET role = '${persona.role}',
    full_name = '${persona.fullName}',
    headline = '${persona.headline}',
    bio = '${persona.bio}',
    is_active = TRUE,
    account_status = 'ACTIVE',
    directory_visibility_consent = ${persona.role === 'ALUMNI'}
WHERE id = '${userId}';
`;
  executePsql(updateSql);

  console.log(`  -> Auth & public profile verified active with role ${persona.role} for ${persona.email}.`);
  return userId;
}

async function configureAdminMfa() {
  const admin = PERSONAS.admin;
  console.log(`\n[ADMIN MFA CONFIG] Setting up verified TOTP factor for AAL2 compliance...`);

  const mfaSql = `
INSERT INTO auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at, secret)
VALUES (
  '${admin.mfaFactorId}',
  '${admin.id}',
  'JKLU Admin Authenticator',
  'totp',
  'verified',
  NOW(),
  NOW(),
  '${admin.mfaSecret}'
)
ON CONFLICT (id) DO UPDATE SET
  status = 'verified',
  secret = EXCLUDED.secret,
  updated_at = NOW();
`;
  executePsql(mfaSql);
  console.log(`  -> Admin MFA TOTP Factor verified in auth.mfa_factors.`);
  console.log(`  -> Factor ID: ${admin.mfaFactorId}`);
  console.log(`  -> Base32 Secret: ${admin.mfaSecret}`);
}

async function configureStudentPersona() {
  const student = PERSONAS.student;
  console.log(`\n[STUDENT CONFIG] Linking student enrolment record...`);

  const linkSql = `
UPDATE public.student_enrolments 
SET user_id = '${student.id}',
    is_institutionally_verified = TRUE,
    verified_at = NOW(),
    updated_at = NOW()
WHERE id = '${student.enrolmentId}';
`;
  executePsql(linkSql);
  console.log(`  -> Verified and linked student_enrolment ${student.enrolmentId} to student user ${student.id}.`);
}

async function configureAlumniPersona() {
  const alumni = PERSONAS.alumni;
  const admin = PERSONAS.admin;
  console.log(`\n[ALUMNI CONFIG] Configuring verification & mentor profile...`);

  // 1. Alumni verification record
  const verSql = `
INSERT INTO public.alumni_verifications (
  id, user_id, claimed_programme_id, claimed_graduation_year, claimed_roll_number,
  document_storage_path, document_sha256, verification_status, admin_reviewer_id, reviewed_at
) VALUES (
  '${alumni.verificationId}',
  '${alumni.id}',
  '${alumni.claimedProgrammeId}',
  ${alumni.claimedGradYear},
  '${alumni.claimedRoll}',
  'synthetic/verifications/2016BTECH042_degree.pdf',
  'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  'APPROVED',
  '${admin.id}',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  verification_status = 'APPROVED',
  admin_reviewer_id = EXCLUDED.admin_reviewer_id,
  reviewed_at = NOW();
`;
  executePsql(verSql);
  console.log(`  -> Verified APPROVED alumni verification record (${alumni.verificationId}).`);

  // 2. Mentor profile
  const profileSql = `
INSERT INTO public.mentor_profiles (
  id, user_id, is_accepting_mentees, max_active_mentees, mentorship_topics, custom_intro
) VALUES (
  '${alumni.mentorProfileId}',
  '${alumni.id}',
  TRUE,
  5,
  ARRAY['Software Engineering', 'System Design', 'Cloud Architecture', 'Interview Prep'],
  'Happy to connect with JKLU students for career guidance, resume feedback, and technical mentorship.'
)
ON CONFLICT (id) DO UPDATE SET
  is_accepting_mentees = TRUE,
  max_active_mentees = 5,
  mentorship_topics = EXCLUDED.mentorship_topics,
  custom_intro = EXCLUDED.custom_intro;
`;
  executePsql(profileSql);
  console.log(`  -> Verified mentor profile (${alumni.mentorProfileId}).`);
}

async function verifyAllPersonas() {
  console.log(`\n=== VERIFYING PERSONA PROVISIONING IN DATABASE ===`);

  const { data: users, error: usersError } = await supabaseAdmin
    .from('users')
    .select('id, email, role, account_status, is_active, directory_visibility_consent')
    .in('id', [PERSONAS.admin.id, PERSONAS.student.id, PERSONAS.alumni.id]);

  if (usersError) {
    throw new Error(`Failed to query public.users: ${usersError.message}`);
  }

  console.log(`\nFound ${users.length} provisioned personas in public.users:`);
  for (const u of users) {
    console.log(`  - [${u.role}] ${u.email} | Status: ${u.account_status} | Active: ${u.is_active} | Directory Consent: ${u.directory_visibility_consent}`);
    if (u.account_status !== 'ACTIVE' || !u.is_active) {
      throw new Error(`Persona ${u.email} is not active!`);
    }
  }

  // Assert expected roles
  const adminUser = users.find((u) => u.id === PERSONAS.admin.id);
  const studentUser = users.find((u) => u.id === PERSONAS.student.id);
  const alumniUser = users.find((u) => u.id === PERSONAS.alumni.id);

  if (adminUser?.role !== 'ADMIN') throw new Error(`Admin role mismatch: expected ADMIN, got ${adminUser?.role}`);
  if (studentUser?.role !== 'STUDENT') throw new Error(`Student role mismatch: expected STUDENT, got ${studentUser?.role}`);
  if (alumniUser?.role !== 'ALUMNI') throw new Error(`Alumni role mismatch: expected ALUMNI, got ${alumniUser?.role}`);

  // Check student enrolment linkage
  const enrolCheck = executePsql(`SELECT user_id, is_institutionally_verified FROM public.student_enrolments WHERE id = '${PERSONAS.student.enrolmentId}';`);
  console.log(`Student Enrolment Linkage: ${enrolCheck}`);
  if (!enrolCheck.includes(PERSONAS.student.id) || !enrolCheck.includes('t')) {
    throw new Error('Student enrolment not properly linked!');
  }

  // Check alumni verification
  const verCheck = executePsql(`SELECT verification_status, admin_reviewer_id FROM public.alumni_verifications WHERE id = '${PERSONAS.alumni.verificationId}';`);
  console.log(`Alumni Verification: ${verCheck}`);
  if (!verCheck.includes('APPROVED')) {
    throw new Error('Alumni verification not APPROVED!');
  }

  // Check admin MFA
  const mfaCheck = executePsql(`SELECT factor_type, status FROM auth.mfa_factors WHERE id = '${PERSONAS.admin.mfaFactorId}';`);
  console.log(`Admin MFA Factor: ${mfaCheck}`);
  if (!mfaCheck.includes('totp|verified')) {
    throw new Error('Admin MFA factor not verified!');
  }

  // Check mentor directory view when queried as active student Aarav
  const dirCheckSql = `
BEGIN;
SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claims" = '{"sub": "${PERSONAS.student.id}", "role": "authenticated"}';
SELECT id, full_name, role, headline FROM public.profile_directory_view WHERE id = '${PERSONAS.alumni.id}';
ROLLBACK;
`;
  const dirCheck = executePsql(dirCheckSql);
  console.log(`Alumni in profile_directory_view (as authenticated student):\n${dirCheck}`);
  if (!dirCheck.includes('Vikramaditya Singhania')) {
    throw new Error('Alumni persona not visible in profile_directory_view!');
  }
}

async function main() {
  console.log('================================================================');
  console.log('JKLU CONNECT — Synthetic Persona Provisioning Engine');
  console.log('================================================================');

  try {
    // 1. Provision Admin first (so subsequent verifications can reference admin.id)
    await provisionPersona(PERSONAS.admin);
    await configureAdminMfa();

    // 2. Provision Student
    await provisionPersona(PERSONAS.student);
    await configureStudentPersona();

    // 3. Provision Alumni
    await provisionPersona(PERSONAS.alumni);
    await configureAlumniPersona();

    // 4. Verify all personas
    await verifyAllPersonas();

    console.log('\n[SUCCESS] All 3 synthetic personas provisioned and verified successfully.');
    process.exit(0);
  } catch (err) {
    console.error('\n[ERROR] Provisioning failed:', err);
    process.exit(1);
  }
}

import { fileURLToPath } from 'url';

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main();
}
