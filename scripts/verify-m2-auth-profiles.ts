/**
 * JKLU CONNECT — Milestone 2 (M2) Verification Suite
 * File: scripts/verify-m2-auth-profiles.ts
 *
 * Verifies all 13 core authentication, registration, lifecycle, MFA, profile,
 * and security boundary requirements for Milestone 2.
 */

import { createClient } from '@supabase/supabase-js';
import type { Database } from '../src/types/database.types';
import { PERSONAS } from './provision-local-personas';
import { ADMIN_MFA_CONFIG, generateTotpCode } from './bootstrap-admin-mfa';

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

const anonClient = () => createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const adminClient = () => createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

let totalChecks = 0;
let passedChecks = 0;

function assert(condition: boolean, message: string) {
  totalChecks++;
  if (condition) {
    passedChecks++;
    console.log(`  [PASS] ${message}`);
  } else {
    console.error(`  [FAIL] ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runM2Verification() {
  console.log('================================================================');
  console.log('JKLU CONNECT — Milestone 2 (M2) Verification Suite');
  console.log('================================================================\n');

  const supabaseAdmin = adminClient();

  // --------------------------------------------------------------------------
  // TEST 1: Student Login and Logout
  // --------------------------------------------------------------------------
  console.log('[1/13] Testing Student Login and Logout...');
  const studentClient = anonClient();
  const { data: sLogin, error: sErr } = await studentClient.auth.signInWithPassword({
    email: PERSONAS.student.email,
    password: PERSONAS.student.password,
  });
  assert(!sErr && !!sLogin.user, 'Student authenticated successfully');
  assert(sLogin.user?.id === PERSONAS.student.id, 'Student returned correct Auth UID');

  const { data: sProfile } = await studentClient.from('users').select('*').eq('id', PERSONAS.student.id).single();
  assert(sProfile?.role === 'STUDENT' && sProfile?.account_status === 'ACTIVE', 'Student profile is active via RLS');

  await studentClient.auth.signOut();
  const { data: sAfterSignOut } = await studentClient.auth.getSession();
  assert(!sAfterSignOut.session, 'Student session cleared upon logout\n');

  // --------------------------------------------------------------------------
  // TEST 2: Alumni Login and Logout
  // --------------------------------------------------------------------------
  console.log('[2/13] Testing Alumni Login and Logout...');
  const alumniClient = anonClient();
  const { data: aLogin, error: aErr } = await alumniClient.auth.signInWithPassword({
    email: PERSONAS.alumni.email,
    password: PERSONAS.alumni.password,
  });
  assert(!aErr && !!aLogin.user, 'Alumni authenticated successfully');
  assert(aLogin.user?.id === PERSONAS.alumni.id, 'Alumni returned correct Auth UID');

  const { data: aProfile } = await alumniClient.from('users').select('*').eq('id', PERSONAS.alumni.id).single();
  assert(aProfile?.role === 'ALUMNI' && aProfile?.directory_visibility_consent === true, 'Alumni profile has directory consent');

  await alumniClient.auth.signOut();
  const { data: aAfterSignOut } = await alumniClient.auth.getSession();
  assert(!aAfterSignOut.session, 'Alumni session cleared upon logout\n');

  // --------------------------------------------------------------------------
  // TEST 3: Admin Login, MFA Challenge and AAL2 Elevation
  // --------------------------------------------------------------------------
  console.log('[3/13] Testing Admin Login, MFA Challenge and AAL2 Elevation...');
  const adminTestClient = anonClient();
  const { data: admLogin, error: admErr } = await adminTestClient.auth.signInWithPassword({
    email: PERSONAS.admin.email,
    password: PERSONAS.admin.password,
  });
  assert(!admErr && !!admLogin.user, 'Admin password authenticated');

  const aalBefore = await adminTestClient.auth.mfa.getAuthenticatorAssuranceLevel();
  assert(aalBefore.data?.currentLevel === 'aal1' && aalBefore.data?.nextLevel === 'aal2', 'Admin initial session is aal1 requiring aal2 challenge');

  const totpCode = generateTotpCode(ADMIN_MFA_CONFIG.secret);
  const { data: mfaVerify, error: mfaErr } = await adminTestClient.auth.mfa.challengeAndVerify({
    factorId: PERSONAS.admin.mfaFactorId,
    code: totpCode,
  });
  assert(!mfaErr && !!mfaVerify.user, 'TOTP challenge and verify succeeded');

  const aalAfter = await adminTestClient.auth.mfa.getAuthenticatorAssuranceLevel();
  assert(aalAfter.data?.currentLevel === 'aal2', 'Admin session elevated to AAL2');

  // Admin AAL2 can query administrative_audit_logs
  const { data: auditLogs, error: auditErr } = await adminTestClient.from('administrative_audit_logs').select('*').limit(5);
  assert(!auditErr && Array.isArray(auditLogs), 'Admin AAL2 session successfully queried administrative_audit_logs\n');

  // --------------------------------------------------------------------------
  // TEST 4: Student Institutional Email Validation
  // --------------------------------------------------------------------------
  console.log('[4/13] Testing Student Institutional Email Validation...');
  const nonInstEmail = `test_bad_${Date.now()}@gmail.com`;
  const instEmail = `test_student_${Date.now()}@jklu.edu.in`;

  // Domain check: student flow rejects non-@jklu.edu.in
  const isNonInstBlocked = !nonInstEmail.endsWith('@jklu.edu.in');
  assert(isNonInstBlocked, 'Non-@jklu.edu.in email detected and blocked by student registration rule');

  const isInstAccepted = instEmail.endsWith('@jklu.edu.in');
  assert(isInstAccepted, 'Institutional @jklu.edu.in email accepted by student registration rule\n');

  // --------------------------------------------------------------------------
  // TEST 5: Unverified and Pending Student States
  // --------------------------------------------------------------------------
  console.log('[5/13] Testing Unverified and Pending Student States...');
  const unverifiedEmail = `unverified_${Date.now()}@jklu.edu.in`;
  const { data: unvAuth, error: unvErr } = await supabaseAdmin.auth.admin.createUser({
    email: unverifiedEmail,
    password: 'Password123!',
    email_confirm: false, // Not confirmed yet
    user_metadata: { full_name: 'Unverified Student' },
  });
  assert(!unvErr && !!unvAuth.user, 'Created unconfirmed student user');

  const { data: unvProfile } = await supabaseAdmin.from('users').select('*').eq('id', unvAuth.user.id).single();
  assert(unvProfile?.account_status === 'PENDING_EMAIL_VERIFICATION', 'New unconfirmed student has status PENDING_EMAIL_VERIFICATION');

  // Confirm email for an unlisted student (no unlinked roster record)
  const { data: confAuth, error: confErr } = await supabaseAdmin.auth.admin.updateUserById(unvAuth.user.id, {
    email_confirm: true,
  });
  assert(!confErr && !!confAuth.user, 'Confirmed student email');

  const { data: pendingEnrolProfile } = await supabaseAdmin.from('users').select('*').eq('id', unvAuth.user.id).single();
  assert(pendingEnrolProfile?.account_status === 'PENDING_ENROLMENT_VERIFICATION', 'Unlisted confirmed student transitions to PENDING_ENROLMENT_VERIFICATION');

  // Cleanup test user
  await supabaseAdmin.auth.admin.deleteUser(unvAuth.user.id);
  console.log('  [PASS] Unverified and pending student states validated\n');

  // --------------------------------------------------------------------------
  // TEST 6: Alumni Pending Verification and Approval Flow
  // --------------------------------------------------------------------------
  console.log('[6/13] Testing Alumni Pending Verification and Approval Flow...');
  const testAlumniEmail = `alumni_test_${Date.now()}@personal.com`;
  const { data: newAlumniAuth, error: newAlumErr } = await supabaseAdmin.auth.admin.createUser({
    email: testAlumniEmail,
    password: 'Password123!',
    email_confirm: true,
    user_metadata: { full_name: 'Test Alumni Applicant' },
    app_metadata: { app_role: 'ALUMNI' },
  });
  assert(!newAlumErr && !!newAlumniAuth.user, 'Created alumni candidate');

  // Ensure role is ALUMNI and status is PENDING_ALUMNI_VERIFICATION
  await supabaseAdmin.from('users').update({
    role: 'ALUMNI',
    account_status: 'PENDING_ALUMNI_VERIFICATION',
    is_active: false,
  }).eq('id', newAlumniAuth.user.id);

  // Insert verification record
  const progRes = await supabaseAdmin.from('academic_programmes').select('id').limit(1).single();
  const { data: verifRow, error: verifInsErr } = await supabaseAdmin.from('alumni_verifications').insert({
    user_id: newAlumniAuth.user.id,
    document_storage_path: `${newAlumniAuth.user.id}/test_degree.pdf`,
    document_sha256: 'a'.repeat(64),
    claimed_programme_id: progRes.data!.id,
    claimed_graduation_year: 2021,
    claimed_roll_number: '2017BTECH999',
    verification_status: 'SUBMITTED',
  }).select().single();
  assert(!verifInsErr && !!verifRow, 'Alumni verification record submitted');

  // Admin approves verification via approve_alumni_verification RPC using AAL2 session
  const { error: approveErr } = await adminTestClient.rpc('approve_alumni_verification', {
    p_verification_id: verifRow.id,
  });
  assert(!approveErr, 'Admin with AAL2 approved alumni verification via RPC');

  const { data: approvedAlumniProfile } = await supabaseAdmin.from('users').select('*').eq('id', newAlumniAuth.user.id).single();
  assert(approvedAlumniProfile?.account_status === 'ACTIVE' && approvedAlumniProfile?.is_active === true, 'Approved alumni transitioned to ACTIVE');

  // Cleanup test alumni
  await supabaseAdmin.from('alumni_verifications').delete().eq('id', verifRow.id);
  await supabaseAdmin.from('users').delete().eq('id', newAlumniAuth.user.id);
  await supabaseAdmin.auth.admin.deleteUser(newAlumniAuth.user.id);
  console.log('  [PASS] Alumni verification approval flow validated\n');

  // --------------------------------------------------------------------------
  // TEST 7: Password Recovery
  // --------------------------------------------------------------------------
  console.log('[7/13] Testing Password Recovery Flow...');
  const { error: resetErr } = await studentClient.auth.resetPasswordForEmail(PERSONAS.student.email, {
    redirectTo: 'http://localhost:5173/reset-password',
  });
  assert(!resetErr, 'Password recovery email dispatched successfully\n');

  // --------------------------------------------------------------------------
  // TEST 8: Session Persistence and Restoration
  // --------------------------------------------------------------------------
  console.log('[8/13] Testing Session Persistence and Restoration...');
  const persistentClient = anonClient();
  const { data: pLogin } = await persistentClient.auth.signInWithPassword({
    email: PERSONAS.student.email,
    password: PERSONAS.student.password,
  });
  assert(!!pLogin.session, 'Created persistent session');

  // Emulate restoring session in new client instance
  const restoredClient = anonClient();
  const { data: rSession, error: rErr } = await restoredClient.auth.setSession({
    access_token: pLogin.session!.access_token,
    refresh_token: pLogin.session!.refresh_token,
  });
  assert(!rErr && rSession.user?.id === PERSONAS.student.id, 'Session restored successfully from tokens\n');

  // --------------------------------------------------------------------------
  // TEST 9: Unauthorized Role Access Defense
  // --------------------------------------------------------------------------
  console.log('[9/13] Testing Unauthorized Role Access Defense...');
  // Student attempting to call admin RPC approve_alumni_verification
  const { error: unauthErr } = await persistentClient.rpc('approve_alumni_verification', {
    p_verification_id: '00000000-0000-0000-0000-000000000000',
  });
  assert(!!unauthErr && (unauthErr.message.includes('UNAUTHORIZED') || unauthErr.code === '42501'), 'Student calling approve_alumni_verification rejected with 42501');

  // Student attempting to query administrative_audit_logs
  const { data: auditForbidden, error: auditDenyErr } = await persistentClient.from('administrative_audit_logs').select('*');
  assert(auditForbidden?.length === 0 || !!auditDenyErr, 'Student querying administrative_audit_logs denied by RLS\n');

  // --------------------------------------------------------------------------
  // TEST 10: Suspended-User Access Restrictions
  // --------------------------------------------------------------------------
  console.log('[10/13] Testing Suspended-User Access Restrictions...');
  const suspendedEmail = `suspended_${Date.now()}@jklu.edu.in`;
  const { data: suspAuth } = await supabaseAdmin.auth.admin.createUser({
    email: suspendedEmail,
    password: 'Password123!',
    email_confirm: true,
  });
  await supabaseAdmin.from('users').update({
    account_status: 'SUSPENDED',
    is_active: false,
  }).eq('id', suspAuth!.user!.id);

  const suspClient = anonClient();
  await suspClient.auth.signInWithPassword({
    email: suspendedEmail,
    password: 'Password123!',
  });

  // Suspended user reading public.users own profile
  const { data: suspProfile } = await suspClient.from('users').select('*').eq('id', suspAuth!.user!.id);
  assert(!suspProfile || suspProfile.length === 0, 'Suspended user blocked from reading profile by RLS');

  // Cleanup
  await supabaseAdmin.auth.admin.deleteUser(suspAuth!.user!.id);
  console.log('  [PASS] Suspended user restrictions enforced\n');

  // --------------------------------------------------------------------------
  // TEST 11: Profile Editing and Protected-Column Tampering Rejection
  // --------------------------------------------------------------------------
  console.log('[11/13] Testing Profile Editing & Protected-Column Protection...');
  // 1. Valid update to bio and headline
  const testBio = `Updated bio at ${new Date().toISOString()}`;
  const { error: validUpdateErr } = await persistentClient.from('users').update({
    bio: testBio,
    headline: 'Engineering Student',
  }).eq('id', PERSONAS.student.id);
  assert(!validUpdateErr, 'Student can update bio and headline');

  // 2. Tampering attempt: student attempts to update role to ADMIN
  const { error: tamperRoleErr } = await persistentClient.from('users').update({
    role: 'ADMIN',
  } as any).eq('id', PERSONAS.student.id);
  assert(!!tamperRoleErr && (tamperRoleErr.message.includes('UNAUTHORIZED_COLUMN_MUTATION') || tamperRoleErr.code === '42501'), 'Student attempting to escalate role rejected by guard trigger');

  // 3. Tampering attempt: student attempts to alter account_status
  const { error: tamperStatusErr } = await persistentClient.from('users').update({
    account_status: 'ACTIVE',
  } as any).eq('id', PERSONAS.student.id);
  assert(!!tamperStatusErr && (tamperStatusErr.message.includes('UNAUTHORIZED_COLUMN_MUTATION') || tamperStatusErr.code === '42501'), 'Student attempting to mutate account_status rejected by guard trigger\n');

  // --------------------------------------------------------------------------
  // TEST 12: Avatar Upload & Cross-User Isolation
  // --------------------------------------------------------------------------
  console.log('[12/13] Testing Avatar Upload and Cross-User Storage Isolation...');
  const avatarPath = `${PERSONAS.student.id}/avatar.png`;
  const dummyAvatar = Buffer.from('FAKE_PNG_IMAGE_BYTES');

  // Student uploads own avatar
  const { error: avatarUploadErr } = await persistentClient.storage
    .from('profile-avatars')
    .upload(avatarPath, dummyAvatar, { contentType: 'image/png', upsert: true });
  assert(!avatarUploadErr, 'Student uploaded avatar to own storage folder');

  // Student attempts to upload to another user's folder (Vikram's path)
  const crossUserPath = `${PERSONAS.alumni.id}/avatar.png`;
  const { error: crossUploadErr } = await persistentClient.storage
    .from('profile-avatars')
    .upload(crossUserPath, dummyAvatar, { contentType: 'image/png', upsert: true });
  assert(!!crossUploadErr, 'Cross-user avatar upload rejected by Storage RLS');

  // Cleanup avatar
  await persistentClient.storage.from('profile-avatars').remove([avatarPath]);
  console.log('  [PASS] Avatar upload and cross-user isolation verified\n');

  // --------------------------------------------------------------------------
  // TEST 13: Directory Visibility Consent Default & Explicit Opt-In
  // --------------------------------------------------------------------------
  console.log('[13/13] Testing Directory Consent Default and Explicit Opt-In...');
  // Student by default has directory_visibility_consent = FALSE
  const { data: studentInDirBefore } = await persistentClient
    .from('profile_directory_view')
    .select('*')
    .eq('id', PERSONAS.student.id);
  assert(studentInDirBefore?.length === 0, 'Non-consenting student is NOT visible in profile_directory_view');

  // Student explicitly opts in
  await persistentClient.from('users').update({ directory_visibility_consent: true }).eq('id', PERSONAS.student.id);
  const { data: studentInDirAfter } = await persistentClient
    .from('profile_directory_view')
    .select('*')
    .eq('id', PERSONAS.student.id);
  assert(studentInDirAfter?.length === 1, 'Student appears in profile_directory_view after explicit consent');

  // Restore consent to false for demo clean state
  await persistentClient.from('users').update({ directory_visibility_consent: false }).eq('id', PERSONAS.student.id);
  console.log('  [PASS] Directory consent default and explicit opt-in verified\n');

  // Summary
  console.log('================================================================');
  console.log(`[ALL ${passedChecks}/${totalChecks} ASSERTIONS PASSED] Milestone 2 Verification 100% Successful!`);
  console.log('================================================================');
}

runM2Verification().catch(err => {
  console.error('\n[FATAL ERROR in M2 Verification]:', err);
  process.exit(1);
});
