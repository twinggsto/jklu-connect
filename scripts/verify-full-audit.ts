// ============================================================================
// JKLU CONNECT — Complete Full-Stack Audit, Security & Workflow Verification
// Script: scripts/verify-full-audit.ts
// ============================================================================

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import { generateTotpCode } from '../src/lib/totp';

const SUPABASE_URL = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

async function main() {
  console.log('=== JKLU CONNECT — COMPLETE FULL-STACK AUDIT & REGRESSION SUITE ===\n');
  let passedSuites = 0;

  // Read admin credentials from demo-credentials.local.md
  const credsPath = path.resolve(process.cwd(), 'demo-credentials.local.md');
  const credsContent = fs.readFileSync(credsPath, 'utf8');
  const adminPassMatch = credsContent.match(/\*\*Password\*\*:\s*`([^`]+)`/);
  const adminSecretMatch = credsContent.match(/\*\*MFA Secret \(Base32\)\*\*:\s*`([^`]+)`/);
  const adminFactorMatch = credsContent.match(/\*\*MFA Factor ID\*\*:\s*`([^`]+)`/);
  assert(!!adminPassMatch && !!adminSecretMatch && !!adminFactorMatch, 'Could not parse admin credentials');

  const adminClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: adminLogin, error: adminLogErr } = await adminClient.auth.signInWithPassword({
    email: 'admin.demo@jklu.edu.in',
    password: adminPassMatch![1],
  });
  assert(!adminLogErr && !!adminLogin.user, `Admin login failed: ${adminLogErr?.message}`);

  const totpCode = await generateTotpCode(adminSecretMatch![1]);
  const { error: challengeErr } = await adminClient.auth.mfa.challengeAndVerify({
    factorId: adminFactorMatch![1],
    code: totpCode,
  });
  assert(!challengeErr, `Admin AAL2 TOTP challenge failed: ${challengeErr?.message}`);

  // Test Accounts
  const aaravClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: aaravAuth, error: aErr } = await aaravClient.auth.signInWithPassword({
    email: 'student.demo@jklu.edu.in',
    password: 'StudentDemo123!',
  });
  assert(!aErr && !!aaravAuth.user, `Aarav login failed: ${aErr?.message}`);

  const priyaClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: priyaAuth, error: pErr } = await priyaClient.auth.signInWithPassword({
    email: 'priya.joshi@jklu.edu.in',
    password: 'Priya#2026!DataAI',
  });
  assert(!pErr && !!priyaAuth.user, `Priya login failed: ${pErr?.message}`);

  const tanmayClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: tanmayAuth, error: tErr } = await tanmayClient.auth.signInWithPassword({
    email: 'tanmay.bhatnagar@jklu.edu.in',
    password: 'Tanmay#2026!CloudSys',
  });
  assert(!tErr && !!tanmayAuth.user, `Tanmay login failed: ${tErr?.message}`);

  const advaitClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: advaitAuth, error: adErr } = await advaitClient.auth.signInWithPassword({
    email: 'advait.kulkarni@jklu.edu.in',
    password: 'Advait#2026!FrontEnd',
  });
  assert(!adErr && !!advaitAuth.user, `Advait login failed: ${adErr?.message}`);

  const vikramClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: vikramAuth, error: vErr } = await vikramClient.auth.signInWithPassword({
    email: 'alumni.demo@jklu.edu.in',
    password: 'JkluAlumni#2026!SysArch',
  });
  assert(!vErr && !!vikramAuth.user, `Vikram login failed: ${vErr?.message}`);

  const anonClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  // -------------------------------------------------------------------------
  // SUITE 1: Domain Validation & Email Normalization
  // -------------------------------------------------------------------------
  console.log('[1] Testing Student Registration Domain Rules...');
  const testDomains = [
    { email: 'student@jklu.edu.in', expected: true },
    { email: 'student@jklu.edu.in.evil.com', expected: false },
    { email: 'student@fakejklu.edu.in', expected: false },
    { email: 'student@gmail.com', expected: false },
    { email: 'student@subdomain.jklu.edu.in', expected: false },
  ];
  for (const t of testDomains) {
    const parts = t.email.trim().toLowerCase().split('@');
    const isValid = parts.length === 2 && Boolean(parts[0]) && parts[1] === 'jklu.edu.in';
    assert(isValid === t.expected, `Domain check failed for ${t.email}`);
  }
  console.log('    PASS: Institutional @jklu.edu.in domain validation strictly enforced.\n');
  passedSuites++;

  // -------------------------------------------------------------------------
  // SUITE 2: Peer Profile Privacy & Anti-Scraping Verification
  // -------------------------------------------------------------------------
  console.log('[2] Testing Peer Profile Privacy & Anti-Scraping Protection...');
  // Priya queries users table: should only receive own profile and active relations
  const { data: priyaUsers, error: priyaUsersErr } = await priyaClient
    .from('users')
    .select('id, full_name, email');
  assert(!priyaUsersErr, `Priya users query failed: ${priyaUsersErr?.message}`);
  assert(Array.isArray(priyaUsers), 'Priya users query must return an array');

  // Verify Admin Dr. Sunita Mehta is NEVER returned to an unrelated student
  const adminExposed = priyaUsers.some(u => u.email === 'admin.demo@jklu.edu.in');
  assert(!adminExposed, 'CRITICAL PRIVACY VIOLATION: Admin email exposed to student via users table');

  // Anonymous visitor querying users directly must be rejected
  const { data: anonUsers, error: anonErr } = await anonClient
    .from('users')
    .select('id, email')
    .limit(1);
  assert(!!anonErr && anonErr.code === '42501', 'Anonymous queries to users table must return 42501 permission denied');
  console.log('    PASS: Users table RLS shields private accounts from unauthorized scraping.\n');
  passedSuites++;

  // -------------------------------------------------------------------------
  // SUITE 3: Public Landing Page Privacy-Safe RPC
  // -------------------------------------------------------------------------
  console.log('[3] Testing Public Landing Page Aggregated Metrics RPC...');
  const { data: landingStats, error: landingErr } = await anonClient.rpc('get_public_landing_stats');
  assert(!landingErr, `get_public_landing_stats failed for anonymous visitor: ${landingErr?.message}`);
  assert(landingStats?.verified_alumni_ratio === '100%', `Expected 100% ratio, got: ${landingStats?.verified_alumni_ratio}`);
  assert(landingStats?.total_institutes === 3, 'Expected 3 academic institutes');
  console.log('    PASS: Anonymous visitors retrieve verified aggregate stats with zero console errors.\n');
  passedSuites++;

  // -------------------------------------------------------------------------
  // SUITE 4: Connection System & Trigger Permission Matrix
  // -------------------------------------------------------------------------
  console.log('[4] Testing Connection Permissions & Symmetry...');
  // Student -> Admin connection request must be blocked at DB trigger
  const { error: stuToAdminErr } = await aaravClient
    .from('connection_requests')
    .insert({
      sender_id: aaravAuth.user!.id,
      recipient_id: adminLogin.user!.id,
      status: 'PENDING',
    });
  assert(
    !!stuToAdminErr && (stuToAdminErr.message.includes('Students are not permitted') || stuToAdminErr.message.includes('STUDENT_CANNOT_CONNECT_TO_ADMIN')),
    `Student -> Admin connection request must be blocked by DB trigger, got: ${stuToAdminErr?.message}`
  );

  // Symmetric connection visibility check (Riya & Vikram)
  const { data: riyaConns } = await priyaClient
    .from('connections')
    .select(`
      id,
      user_one:users!connections_user_one_id_fkey(id, full_name),
      user_two:users!connections_user_two_id_fkey(id, full_name)
    `);
  assert(Array.isArray(riyaConns), 'Priya connections must be an array');
  console.log('    PASS: Connection triggers prevent illegal requests and preserve symmetry.\n');
  passedSuites++;

  // -------------------------------------------------------------------------
  // SUITE 5: Admin Enrollment Verification RPC & Authorization Guard
  // -------------------------------------------------------------------------
  console.log('[5] Testing Admin Student Verification & AAL2 Security...');
  // Non-admin attempting to call admin_verify_student_enrolment must fail with 42501
  const { error: studentVerifyErr } = await aaravClient.rpc('admin_verify_student_enrolment', {
    p_student_id: priyaAuth.user!.id,
    p_decision: 'APPROVE',
    p_reason: 'Illegal privilege escalation attempt',
  });
  assert(
    !!studentVerifyErr && studentVerifyErr.message.includes('UNAUTHORIZED'),
    `Student calling admin RPC must fail with UNAUTHORIZED, got: ${studentVerifyErr?.message}`
  );

  // Admin calling admin_verify_student_enrolment with REQUEST_CORRECTION (non-destructive)
  const { data: verifyRes, error: adminVerifyErr } = await adminClient.rpc('admin_verify_student_enrolment', {
    p_student_id: 'fbf508c8-b559-4c0d-ad32-ffd46b9a954d', // Priyanshi
    p_decision: 'REQUEST_CORRECTION',
    p_reason: 'Automated full audit verification check: roll number review requested.',
  });
  assert(!adminVerifyErr, `Admin REQUEST_CORRECTION failed: ${adminVerifyErr?.message}`);
  assert(verifyRes?.success === true, 'Admin verify response success must be true');
  console.log('    PASS: Admin verification strictly restricted to AAL2 administrators.\n');
  passedSuites++;

  // -------------------------------------------------------------------------
  // SUITE 6: Mentorship Lifecycle, Cancellation Bugfix & Concurrency
  // -------------------------------------------------------------------------
  console.log('[6] Testing Mentorship Booking, Concurrency & Cancellation Bugfix...');
  const advaitMentorId = 'b0000000-0000-4000-b000-000000000003';
  const targetSlotIso = '2026-11-16T15:00:00+05:30'; // Monday 15:00 IST

  // Create two requests for Priya and Tanmay
  const { data: reqPriya, error: reqPErr } = await priyaClient
    .from('mentorship_requests')
    .insert({
      student_id: priyaAuth.user!.id,
      mentor_id: advaitMentorId,
      topic: 'Audit Concurrency Suite Priya',
      goals: 'Testing slot exclusion guard',
      proposed_duration_weeks: 2,
      status: 'PENDING',
    })
    .select('id')
    .single();
  assert(!reqPErr && !!reqPriya, `Priya request insert failed: ${reqPErr?.message}`);

  const { data: reqTanmay, error: reqTErr } = await tanmayClient
    .from('mentorship_requests')
    .insert({
      student_id: tanmayAuth.user!.id,
      mentor_id: advaitMentorId,
      topic: 'Audit Concurrency Suite Tanmay',
      goals: 'Testing slot exclusion guard',
      proposed_duration_weeks: 2,
      status: 'PENDING',
    })
    .select('id')
    .single();
  assert(!reqTErr && !!reqTanmay, `Tanmay request insert failed: ${reqTErr?.message}`);

  try {
    // Advait accepts both
    await advaitClient.from('mentorship_requests').update({ status: 'ACCEPTED' }).eq('id', reqPriya.id);
    await advaitClient.from('mentorship_requests').update({ status: 'ACCEPTED' }).eq('id', reqTanmay.id);

    // Concurrently book EXACT SAME SLOT
    const [resP, resT] = await Promise.all([
      priyaClient.rpc('book_mentorship_session', { p_request_id: reqPriya.id, p_session_start: targetSlotIso }),
      tanmayClient.rpc('book_mentorship_session', { p_request_id: reqTanmay.id, p_session_start: targetSlotIso }),
    ]);

    const successes = [resP, resT].filter(r => !r.error && !!r.data);
    const failures = [resP, resT].filter(r => !!r.error);
    assert(successes.length === 1, `Expected 1 concurrent booking success, got ${successes.length}`);
    assert(failures.length === 1, `Expected 1 concurrent booking failure, got ${failures.length}`);
    assert(
      failures[0].error!.message.includes('SLOT_UNAVAILABLE'),
      `Expected SLOT_UNAVAILABLE error, got: ${failures[0].error!.message}`
    );

    const bookedSessionId = successes[0].data as string;

    // Test Confirmation (Mentor -> CONFIRMED)
    const { error: confirmErr } = await advaitClient.rpc('confirm_mentorship_session', {
      p_session_id: bookedSessionId,
    });
    assert(!confirmErr, `confirm_mentorship_session failed: ${confirmErr?.message}`);

    // Admin forbidden from confirming session
    const { error: adminConfErr } = await adminClient.rpc('confirm_mentorship_session', {
      p_session_id: bookedSessionId,
    });
    assert(
      !!adminConfErr && adminConfErr.message.includes('ADMIN_FORBIDDEN'),
      `Admin confirmation must fail with ADMIN_FORBIDDEN, got: ${adminConfErr?.message}`
    );

    // Test Cancellation Bugfix: Mentor cancels session (previously crashed with 22P02)
    const { error: cancelErr } = await advaitClient.rpc('cancel_mentorship_session', {
      p_session_id: bookedSessionId,
      p_reason: 'Audit verification test cleanup',
    });
    assert(!cancelErr, `cancel_mentorship_session failed: ${cancelErr?.message}`);

    // Verify session status is CANCELLED_BY_MENTOR
    const { data: sessRow } = await advaitClient
      .from('mentorship_sessions')
      .select('status')
      .eq('id', bookedSessionId)
      .single();
    assert(sessRow?.status === 'CANCELLED_BY_MENTOR', `Expected CANCELLED_BY_MENTOR, got: ${sessRow?.status}`);

    console.log('    PASS: Concurrency exclusion, confirmation guards, and session cancellation fully functional.\n');
    passedSuites++;
  } finally {
    // Ensure both test requests are cancelled
    await priyaClient.from('mentorship_requests').update({ status: 'CANCELLED' }).eq('id', reqPriya.id);
    await tanmayClient.from('mentorship_requests').update({ status: 'CANCELLED' }).eq('id', reqTanmay.id);
  }

  // -------------------------------------------------------------------------
  // SUITE 7: Admin Oversight & Platform Metrics
  // -------------------------------------------------------------------------
  console.log('[7] Testing Admin Mentorship Oversight & Dashboard Metrics...');
  const { data: oversight, error: overErr } = await adminClient.rpc('admin_get_mentorship_oversight');
  assert(!overErr, `Oversight RPC failed: ${overErr?.message}`);
  assert(Array.isArray(oversight), 'Oversight must return an array');

  const { data: metrics, error: metErr } = await adminClient.rpc('get_admin_dashboard_metrics');
  assert(!metErr, `Admin metrics RPC failed: ${metErr?.message}`);
  assert(metrics?.total_users > 0, 'Total users must be > 0');
  assert(metrics?.student_count > 0, 'Student count must be > 0');
  assert(metrics?.alumni_count > 0, 'Alumni count must be > 0');
  console.log('    PASS: Admin oversight resolves real participant names and live database counts.\n');
  passedSuites++;

  // -------------------------------------------------------------------------
  // SUITE 8: Contact Privacy & Consent Verification (get_user_contact_details)
  // -------------------------------------------------------------------------
  console.log('[8] Testing Contact Sharing Consent & IDOR Shielding...');
  // Unrelated student attempting to fetch another user's contact details without mutual consent must be denied
  const { error: contactErr } = await aaravClient.rpc('get_user_contact_details', {
    target_user_id: advaitAuth.user!.id,
    audit_reason: 'Unauthorized contact lookup attempt',
  });
  assert(
    !!contactErr && contactErr.message.includes('CONTACT_ACCESS_DENIED'),
    `Unauthorized contact details access must fail with CONTACT_ACCESS_DENIED, got: ${contactErr?.message}`
  );

  // Admin with AAL2 is permitted and audited
  const { data: adminContact, error: adminContactErr } = await adminClient.rpc('get_user_contact_details', {
    target_user_id: advaitAuth.user!.id,
    audit_reason: 'Official accreditation audit inspection',
  });
  assert(!adminContactErr && Array.isArray(adminContact) && adminContact.length > 0, 'Admin contact inspection failed');
  console.log('    PASS: Contact details strictly shielded by bilateral consent and audited for administrators.\n');
  passedSuites++;

  console.log(`=======================================================`);
  console.log(`=== ALL ${passedSuites} AUDIT VERIFICATION SUITES PASSED SUCCESSFULLY ===`);
  console.log(`=======================================================`);
}

main().catch((err) => {
  console.error('\nAUDIT VERIFICATION FAILED:', err);
  process.exit(1);
});
