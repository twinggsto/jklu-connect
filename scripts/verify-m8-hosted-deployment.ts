/**
 * JKLU CONNECT — M8 Hosted Database & Deployment Verification Suite
 * File: scripts/verify-m8-hosted-deployment.ts
 *
 * Runs strict end-to-end verification against:
 *   1. Hosted Supabase instance (uyqjpvqsqvipjkajigvn, Mumbai ap-south-1)
 *   2. Hosted Cloudflare Pages deployment (https://jklu-connect.pages.dev)
 */

import { createClient } from '@supabase/supabase-js';
import { generateTotpCode } from '../src/lib/totp';

const SUPABASE_URL = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';
const DEPLOYMENT_URL = 'https://jklu-connect.pages.dev';

function makeClient() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      lock: async (_n, _t, fn) => fn(),
    },
  });
}

async function main() {
  console.log('================================================================');
  console.log('JKLU CONNECT — M8 Hosted Database & Deployment Verification');
  console.log('================================================================');
  console.log(`Hosted Supabase: ${SUPABASE_URL}`);
  console.log(`Live Deployment: ${DEPLOYMENT_URL}\n`);

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, desc: string) {
    if (condition) {
      console.log(`  [PASS] ${desc}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${desc}`);
      failed++;
    }
  }

  // --------------------------------------------------------------------------
  // TEST 1: Cloudflare Pages HTTP Status & Security Headers
  // --------------------------------------------------------------------------
  console.log('[1/5] Verifying Cloudflare Pages Live Endpoints...');
  try {
    const resRoot = await fetch(`${DEPLOYMENT_URL}/`);
    assert(resRoot.status === 200, 'Landing page returns HTTP 200 OK');
    assert(resRoot.headers.get('content-security-policy') !== null, 'Content-Security-Policy header enforced');
    assert(resRoot.headers.get('x-frame-options') === 'DENY', 'X-Frame-Options: DENY enforced');
    assert(resRoot.headers.get('x-content-type-options') === 'nosniff', 'X-Content-Type-Options: nosniff enforced');

    const resLogin = await fetch(`${DEPLOYMENT_URL}/login`);
    assert(resLogin.status === 200, 'Deep link /login returns HTTP 200 OK (SPA Routing)');

    const resAdmin = await fetch(`${DEPLOYMENT_URL}/admin`);
    assert(resAdmin.status === 200, 'Deep link /admin returns HTTP 200 OK (SPA Routing)');
  } catch (err: any) {
    assert(false, `Cloudflare Pages fetch failed: ${err.message}`);
  }

  // --------------------------------------------------------------------------
  // TEST 2: Student Persona Login & Institutional Enrolment
  // --------------------------------------------------------------------------
  console.log('\n[2/5] Verifying Student Persona (Aarav Sharma - IET)...');
  const studentClient = makeClient();
  const { data: studentAuth, error: studentAuthErr } = await studentClient.auth.signInWithPassword({
    email: 'student.demo@jklu.edu.in',
    password: 'JkluStudent#2026!CSE',
  });

  assert(!studentAuthErr && !!studentAuth.user, 'Student authentication succeeds');
  assert(studentAuth.user?.email === 'student.demo@jklu.edu.in', 'Student email matches demo account');

  if (studentAuth.user) {
    const { data: studentProfile, error: profileErr } = await studentClient
      .from('users')
      .select('*')
      .eq('id', studentAuth.user.id)
      .single();

    assert(!profileErr && studentProfile?.account_status === 'ACTIVE', 'Student account_status is ACTIVE');
    assert(studentProfile?.role === 'STUDENT', 'User role is STUDENT');

    const { data: enrolments, error: enrolErr } = await studentClient
      .from('student_enrolments')
      .select('*, academic_programmes(*, academic_institutes(*))')
      .eq('user_id', studentAuth.user.id);

    assert(!enrolErr && (enrolments?.length || 0) > 0, 'Student enrolment record found');
    const enrol = enrolments?.[0];
    assert(enrol?.is_institutionally_verified === true, 'Institutional enrolment is verified');
    assert(enrol?.roll_number === '2022BTECH001', 'Roll number is 2022BTECH001');
    assert(enrol?.academic_programmes?.academic_institutes?.code === 'IET', 'Institute category is strictly IET');
  }

  // --------------------------------------------------------------------------
  // TEST 3: Mentorship Discovery & Technical Domains
  // --------------------------------------------------------------------------
  console.log('\n[3/5] Verifying Mentorship Directory & 9 Technical Domains...');
  const { data: mentorProfiles, error: mentorsErr } = await studentClient
    .from('mentor_profiles')
    .select('*')
    .eq('is_accepting_mentees', true);

  assert(!mentorsErr && (mentorProfiles?.length || 0) >= 9, `Found ${mentorProfiles?.length} active mentor profiles (Expected >= 9)`);

  const userIds = (mentorProfiles || []).map((m: any) => m.user_id);
  const { data: directoryUsers } = await studentClient
    .from('profile_directory_view')
    .select('id, full_name, headline')
    .in('id', userIds);

  const foundNames = (directoryUsers || []).map((u: any) => u.full_name);
  const expectedMentors = [
    'Vikramaditya Singhania',
    'Advait Kulkarni',
    'Rohan Varma',
    'Devansh Agrawal',
    'Siddharth Mathur',
    'Kabir Mehra',
    'Ananya Sen',
    'Ishaan Bansal',
    'Mira Chawla',
  ];

  for (const name of expectedMentors) {
    assert(foundNames.includes(name), `Domain mentor present: ${name}`);
  }

  // --------------------------------------------------------------------------
  // TEST 4: Alumni Persona Login & Mentorship Session
  // --------------------------------------------------------------------------
  console.log('\n[4/5] Verifying Alumni Persona (Vikramaditya Singhania)...');
  const alumniClient = makeClient();
  const { data: alumniAuth, error: alumniAuthErr } = await alumniClient.auth.signInWithPassword({
    email: 'alumni.demo@jklu.edu.in',
    password: 'JkluAlumni#2026!SysArch',
  });

  assert(!alumniAuthErr && !!alumniAuth.user, 'Alumni authentication succeeds');
  assert(alumniAuth.user?.email === 'alumni.demo@jklu.edu.in', 'Alumni email matches demo account');

  const { data: alumniProfile } = await alumniClient
    .from('users')
    .select('*')
    .eq('id', alumniAuth.user?.id || '')
    .single();

  assert(alumniProfile?.account_status === 'ACTIVE', 'Alumni account_status is ACTIVE');

  const { data: verifications } = await alumniClient
    .from('alumni_verifications')
    .select('*')
    .eq('user_id', alumniAuth.user?.id || '');

  const ver = verifications?.[0];
  assert(ver?.verification_status === 'APPROVED', 'Alumni verification status is APPROVED');

  // Verify sessions
  const { data: sessions } = await alumniClient
    .from('mentorship_sessions')
    .select('*, mentorship_requests(topic)')
    .order('scheduled_start_at', { ascending: false });

  assert((sessions?.length || 0) >= 2, `Alumni has ${sessions?.length} mentorship sessions (Expected >= 2)`);
  assert(sessions?.some((s: any) => s.status === 'SCHEDULED'), 'Upcoming live session is SCHEDULED');
  assert(sessions?.some((s: any) => s.status === 'COMPLETED'), 'Historical session is COMPLETED');

  // --------------------------------------------------------------------------
  // TEST 5: Administrator Login & AAL2 TOTP MFA Elevation
  // --------------------------------------------------------------------------
  console.log('\n[5/5] Verifying Administrator Login & AAL2 TOTP Elevation...');
  const adminClient = makeClient();
  const { data: adminAuth, error: adminAuthErr } = await adminClient.auth.signInWithPassword({
    email: 'admin.demo@jklu.edu.in',
    password: 'JkluAdmin#2026!SecureM8',
  });

  assert(!adminAuthErr && !!adminAuth.user, 'Admin initial password sign-in succeeds');

  const { data: aalData } = await adminClient.auth.mfa.getAuthenticatorAssuranceLevel();
  assert(aalData?.currentLevel === 'aal1', 'Initial assurance level is AAL1');
  assert(aalData?.nextLevel === 'aal2', 'Next required assurance level is AAL2');

  // Challenge and verify TOTP using the rotated deterministic secret
  const { data: factors } = await adminClient.auth.mfa.listFactors();
  const totpFactor = factors?.totp?.[0];
  assert(!!totpFactor, `Found verified TOTP factor: ${totpFactor?.friendly_name}`);

  if (totpFactor) {
    const totpCode = await generateTotpCode('KREU6SKJJFDU2TSVKBJVEUK2I5HEUT2P');
    assert(totpCode.length === 6, `Generated valid 6-digit TOTP code: ${totpCode}`);

    const { data: challengeData, error: challengeErr } = await adminClient.auth.mfa.challengeAndVerify({
      factorId: totpFactor.id,
      code: totpCode,
    });

    assert(!challengeErr && !!challengeData, 'TOTP MFA challenge & verification succeeds');

    const { data: elevatedAal } = await adminClient.auth.mfa.getAuthenticatorAssuranceLevel();
    assert(elevatedAal?.currentLevel === 'aal2', 'Session elevated to AAL2 Authenticator Assurance Level');

    // Call AAL2 protected RPC
    const { data: metrics, error: metricsErr } = await adminClient.rpc('get_admin_dashboard_metrics');
    assert(!metricsErr && !!metrics, 'Admin AAL2 metrics RPC execution succeeds');
    if (metrics) {
      const m = metrics as any;
      console.log(`    -> Admin Dashboard Metrics: total_users=${m.total_users}, alumni=${m.alumni_count}, students=${m.student_count}, sessions=${m.total_sessions}`);
      assert(m.total_users >= 19, `Total users: ${m.total_users} (Expected >= 19)`);
      assert(m.alumni_count >= 9, `Total mentors: ${m.alumni_count} (Expected >= 9)`);
      assert(m.student_count >= 9, `Total students: ${m.student_count} (Expected >= 9)`);
    }

    // Verify institutional category breakdown: strictly IET, IM, IOD (3 each)
    const { data: enrolments } = await adminClient
      .from('student_enrolments')
      .select('*, academic_programmes(*, academic_institutes(*))')
      .eq('is_institutionally_verified', true);

    const counts: Record<string, number> = { IET: 0, IM: 0, IOD: 0 };
    for (const e of (enrolments || [])) {
      const code = (e as any)?.academic_programmes?.academic_institutes?.code;
      if (code && counts[code] !== undefined) {
        counts[code]++;
      }
    }

    console.log(`    -> Verified Enrolment Distribution: IET=${counts.IET}, IM=${counts.IM}, IOD=${counts.IOD}`);
    assert(counts.IET === 3, 'Exactly 3 students in Institute of Engineering & Technology (IET)');
    assert(counts.IM === 3, 'Exactly 3 students in Institute of Management (IM)');
    assert(counts.IOD === 3, 'Exactly 3 students in Institute of Design (IOD)');
  }

  console.log('\n================================================================');
  console.log(`VERIFICATION SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[FATAL ERROR]:', err);
  process.exit(1);
});
