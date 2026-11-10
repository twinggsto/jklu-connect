/**
 * JKLU CONNECT — Dynamic Persona Login Verification
 * File: scripts/verify-persona-logins.ts
 * 
 * Verifies that all 3 synthetic personas can authenticate through the genuine
 * GoTrue client API and obtain appropriate tokens and assurance levels:
 *   - Student: aarav.sharma / student.demo@jklu.edu.in -> AAL1 active session
 *   - Alumni:  vikramaditya / alumni.demo@jklu.edu.in  -> AAL1 active session
 *   - Admin:   dr.sunita.mehta / admin.demo@jklu.edu.in -> AAL1 requires MFA -> AAL2 elevated
 */

import { createClient } from '@supabase/supabase-js';
import type { Database } from '../src/types/database.types';
import { PERSONAS } from './provision-local-personas';
import { generateTotpCode } from './bootstrap-admin-mfa';

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

async function verifyStudentLogin() {
  console.log('\n[1/3] Verifying Student Login...');
  const client = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await client.auth.signInWithPassword({
    email: PERSONAS.student.email,
    password: PERSONAS.student.password,
  });

  if (error || !data.session) {
    throw new Error(`Student login failed: ${error?.message}`);
  }

  console.log(`  -> Student authenticated. User ID: ${data.user.id}`);

  // Query own profile via RLS
  const { data: profile, error: profileError } = await client
    .from('users')
    .select('role, account_status, is_active, full_name')
    .eq('id', data.user.id)
    .single();

  if (profileError || !profile) {
    throw new Error(`Failed to query student profile via RLS: ${profileError?.message}`);
  }

  console.log(`  -> Profile fetched via RLS: ${profile.full_name} | Role: ${profile.role} | Status: ${profile.account_status}`);
  if (profile.role !== 'STUDENT' || profile.account_status !== 'ACTIVE' || !profile.is_active) {
    throw new Error('Student profile assertion failed!');
  }
  console.log('  [PASS] Student authenticated session is valid and active.');
}

async function verifyAlumniLogin() {
  console.log('\n[2/3] Verifying Alumni Login...');
  const client = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await client.auth.signInWithPassword({
    email: PERSONAS.alumni.email,
    password: PERSONAS.alumni.password,
  });

  if (error || !data.session) {
    throw new Error(`Alumni login failed: ${error?.message}`);
  }

  console.log(`  -> Alumni authenticated. User ID: ${data.user.id}`);

  // Query own profile via RLS
  const { data: profile, error: profileError } = await client
    .from('users')
    .select('role, account_status, is_active, full_name, directory_visibility_consent')
    .eq('id', data.user.id)
    .single();

  if (profileError || !profile) {
    throw new Error(`Failed to query alumni profile via RLS: ${profileError?.message}`);
  }

  console.log(`  -> Profile fetched via RLS: ${profile.full_name} | Role: ${profile.role} | Status: ${profile.account_status} | Directory: ${profile.directory_visibility_consent}`);
  if (profile.role !== 'ALUMNI' || profile.account_status !== 'ACTIVE' || !profile.is_active) {
    throw new Error('Alumni profile assertion failed!');
  }
  console.log('  [PASS] Alumni authenticated session is valid and active.');
}

async function verifyAdminLoginAndMfa() {
  console.log('\n[3/3] Verifying Admin Login & AAL2 Elevation...');
  const client = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await client.auth.signInWithPassword({
    email: PERSONAS.admin.email,
    password: PERSONAS.admin.password,
  });

  if (error || !data.session) {
    throw new Error(`Admin login failed: ${error?.message}`);
  }

  console.log(`  -> Admin password authenticated. User ID: ${data.user.id}`);

  // Check AAL
  const aal = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  console.log(`  -> Pre-MFA Assurance: current=${aal.data?.currentLevel}, next=${aal.data?.nextLevel}`);

  // Elevate to AAL2
  const totpCode = generateTotpCode(PERSONAS.admin.mfaSecret);
  const { data: mfaRes, error: mfaError } = await client.auth.mfa.challengeAndVerify({
    factorId: PERSONAS.admin.mfaFactorId,
    code: totpCode,
  });

  if (mfaError) {
    throw new Error(`Admin MFA verification failed: ${mfaError.message}`);
  }

  const upgradedAal = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  console.log(`  -> Post-MFA Assurance: current=${upgradedAal.data?.currentLevel}`);

  if (upgradedAal.data?.currentLevel !== 'aal2') {
    throw new Error(`Expected upgraded AAL2 level, got ${upgradedAal.data?.currentLevel}`);
  }

  // Query audit logs or admin protected view
  const { data: audit, error: auditError } = await client
    .from('administrative_audit_logs')
    .select('id, action_type, created_at')
    .limit(3);

  if (auditError) {
    throw new Error(`Admin AAL2 query failed: ${auditError.message}`);
  }

  console.log(`  -> Successfully queried administrative_audit_logs via AAL2 session (${audit.length} records returned).`);
  console.log('  [PASS] Admin AAL2 session verified with privileged database access.');
}

async function main() {
  console.log('================================================================');
  console.log('JKLU CONNECT — All Personas Client Login & RLS Verification');
  console.log('================================================================');

  try {
    await verifyStudentLogin();
    await verifyAlumniLogin();
    await verifyAdminLoginAndMfa();

    console.log('\n================================================================');
    console.log('[ALL TESTS PASS] All 3 personas authenticate and operate correctly.');
    console.log('================================================================');
    process.exit(0);
  } catch (err) {
    console.error('\n[TEST FAILURE]', err);
    process.exit(1);
  }
}

main();
