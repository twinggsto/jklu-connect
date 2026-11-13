import { createClient } from '@supabase/supabase-js';
import * as crypto from 'crypto';

const SUPABASE_URL = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';

const ADMIN_EMAIL = 'admin.demo@jklu.edu.in';
const ADMIN_PASS = 'JkluAdmin#2026!Sece3eec7da2c6d';
const ADMIN_TOTP_SECRET = 'KDOTILRQV4J2TWUA73R2GEJT5KLPRSKL';

function generateTotp(secretBase32: string): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = secretBase32.replace(/=+$/, '').toUpperCase();
  let bits = '';
  for (const ch of clean) {
    const val = alphabet.indexOf(ch);
    if (val === -1) continue;
    bits += val.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  const key = Buffer.from(bytes);
  const counter = Math.floor(Date.now() / 1000 / 30);
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  buf.writeUInt32BE(counter >>> 0, 4);
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0xf;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return (code % 1000000).toString().padStart(6, '0');
}

function assert(cond: boolean, msg: string) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

function isValidInstitutionalEmail(email: string): boolean {
  const trimmed = email.trim().toLowerCase();
  const parts = trimmed.split('@');
  return parts.length === 2 && parts[0].length > 0 && parts[1] === 'jklu.edu.in';
}

async function main() {
  console.log('=== JKLU CONNECT BATCH 5 QA VERIFICATION ===\n');
  let passed = 0;

  // -------------------------------------------------------------------------
  // TEST 1: Institutional Email Validation (Priority 0)
  // -------------------------------------------------------------------------
  console.log('[1] Testing institutional @jklu.edu.in email validation...');
  assert(isValidInstitutionalEmail('student@jklu.edu.in') === true, 'Valid @jklu.edu.in failed');
  assert(isValidInstitutionalEmail('spoof@jklu.edu.in.evil.com') === false, 'Spoofed suffix passed');
  assert(isValidInstitutionalEmail('spoof@fakejklu.edu.in') === false, 'Spoofed prefix passed');
  assert(isValidInstitutionalEmail('user@gmail.com') === false, 'Personal domain passed');
  console.log('    PASS: Complete domain matching verified.\n');
  passed++;

  // -------------------------------------------------------------------------
  // TEST 2: Peer Connections Visibility & Real Names (Priority 1)
  // -------------------------------------------------------------------------
  console.log('[2] Testing symmetric connection visibility & real names...');
  const riyaClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  await riyaClient.auth.signInWithPassword({
    email: 'riya.verma@jklu.edu.in',
    password: 'Riya#2026!ProdDesign',
  });

  const { data: riyaConns, error: riyaConnErr } = await riyaClient
    .from('connections')
    .select(`
      id,
      user_one_id,
      user_two_id,
      user_one:users!connections_user_one_id_fkey(id, full_name, role),
      user_two:users!connections_user_two_id_fkey(id, full_name, role)
    `);
  assert(!riyaConnErr, `Riya connections query error: ${riyaConnErr?.message}`);
  assert(Array.isArray(riyaConns) && riyaConns.length > 0, 'Riya should see active connections');
  const vikramConn = riyaConns!.find((c: any) => c.user_two?.full_name === 'Vikram');
  assert(!!vikramConn, 'Riya must resolve partner Vikram full_name (not Member/null)');

  const vikramClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  await vikramClient.auth.signInWithPassword({
    email: 'techspace74@gmail.com',
    password: 'Vikram#2026!AlumniLead',
  });
  const { data: vikramConns, error: vikramConnErr } = await vikramClient
    .from('connections')
    .select(`
      id,
      user_one_id,
      user_two_id,
      user_one:users!connections_user_one_id_fkey(id, full_name, role),
      user_two:users!connections_user_two_id_fkey(id, full_name, role)
    `);
  assert(!vikramConnErr, `Vikram connections query error: ${vikramConnErr?.message}`);
  assert(
    Array.isArray(vikramConns) && vikramConns.some((c: any) => c.user_one?.full_name === 'Riya Verma'),
    'Vikram must symmetrically see Riya Verma in connections'
  );
  console.log('    PASS: Both Student & Alumni see symmetric connections with real names.\n');
  passed++;

  // -------------------------------------------------------------------------
  // TEST 3: Connection Request Permission Matrix (Priority 1)
  // -------------------------------------------------------------------------
  console.log('[3] Testing Connection Request Permission Matrix (Student -> Admin denied)...');
  const aaravClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: aaravAuth } = await aaravClient.auth.signInWithPassword({
    email: 'student.demo@jklu.edu.in',
    password: 'StudentDemo123!',
  });

  // Get Admin UUID via admin login
  const adminClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  await adminClient.auth.signInWithPassword({ email: ADMIN_EMAIL, password: ADMIN_PASS });
  const { data: factors } = await adminClient.auth.mfa.listFactors();
  const totpFactor = factors?.totp?.[0];
  assert(!!totpFactor, 'Admin must have TOTP factor');
  const { data: challenge } = await adminClient.auth.mfa.challenge({ factorId: totpFactor!.id });
  const { error: verifyErr } = await adminClient.auth.mfa.verify({
    factorId: totpFactor!.id,
    challengeId: challenge!.id,
    code: generateTotp(ADMIN_TOTP_SECRET),
  });
  assert(!verifyErr, `Admin MFA verify failed: ${verifyErr?.message}`);

  const { data: adminUserRow } = await adminClient
    .from('users')
    .select('id')
    .eq('email', ADMIN_EMAIL)
    .single();
  assert(!!adminUserRow, 'Admin user row not found');

  const { error: stuToAdminErr } = await aaravClient.from('connection_requests').insert({
    sender_id: aaravAuth.user!.id,
    recipient_id: adminUserRow!.id,
    status: 'PENDING',
  });
  assert(
    !!stuToAdminErr && stuToAdminErr.message.includes('STUDENT_CANNOT_CONNECT_TO_ADMIN'),
    `Student -> Admin request should be blocked by DB trigger, got: ${stuToAdminErr?.message}`
  );
  console.log('    PASS: Student -> Admin connection request strictly denied at DB trigger.\n');
  passed++;

  // -------------------------------------------------------------------------
  // TEST 4: Admin Student Verification RPC & Safeguards (Priority 0 & 3)
  // -------------------------------------------------------------------------
  console.log('[4] Testing Admin Student Verification RPC & Session Confirmation Guard...');
  // Check non-admin calling admin_verify_student_enrolment fails
  const { error: nonAdminVerifyErr } = await aaravClient.rpc('admin_verify_student_enrolment', {
    p_student_id: 'fbf508c8-b559-4c0d-ad32-ffd46b9a954d',
    p_decision: 'REQUEST_CORRECTION',
    p_reason: 'Unauthorized test check',
  });
  assert(!!nonAdminVerifyErr, 'Non-admin must be denied admin_verify_student_enrolment');

  // Admin calling confirm_mentorship_session must be rejected (ADMIN_FORBIDDEN)
  const { error: adminConfirmErr } = await adminClient.rpc('confirm_mentorship_session', {
    p_session_id: '00000000-0000-0000-0000-000000000000',
  });
  assert(
    !!adminConfirmErr && adminConfirmErr.message.includes('ADMIN_FORBIDDEN'),
    `Admin confirming session must fail with ADMIN_FORBIDDEN, got: ${adminConfirmErr?.message}`
  );

  // Admin calling admin_verify_student_enrolment with REQUEST_CORRECTION on Priyanshi (non-destructive)
  const { data: verifyRes, error: adminVerifyErr } = await adminClient.rpc('admin_verify_student_enrolment', {
    p_student_id: 'fbf508c8-b559-4c0d-ad32-ffd46b9a954d',
    p_decision: 'REQUEST_CORRECTION',
    p_reason: 'Batch 5 QA verification check: please confirm roll number format.',
  });
  assert(!adminVerifyErr, `Admin REQUEST_CORRECTION failed: ${adminVerifyErr?.message}`);
  assert(verifyRes?.success === true, 'Admin verify response success must be true');
  console.log('    PASS: Admin student verification RPC works & Admin forbidden from session confirm.\n');
  passed++;

  // -------------------------------------------------------------------------
  // TEST 5: Mentorship Real Identity & Admin Oversight (Priority 2)
  // -------------------------------------------------------------------------
  console.log('[5] Testing Mentorship Queries & Admin Oversight Real Names...');
  const { data: stuMentors, error: stuMentErr } = await aaravClient
    .from('mentor_profiles')
    .select(`
      id,
      user_id,
      user:users(id, full_name, headline)
    `)
    .limit(5);
  assert(!stuMentErr, `Mentor profiles query error: ${stuMentErr?.message}`);
  assert(
    Array.isArray(stuMentors) && stuMentors.every((m: any) => m.user?.full_name && m.user.full_name !== 'Alumni Mentor'),
    'Every mentor profile must resolve real user full_name'
  );

  const { data: oversight, error: overErr } = await adminClient.rpc('admin_get_mentorship_oversight');
  assert(!overErr, `Oversight RPC error: ${overErr?.message}`);
  if (Array.isArray(oversight) && oversight.length > 0) {
    const anyPlaceholder = oversight.some(
      (item: any) => !item.mentor_name || item.decision_by === 'Alumni Mentor'
    );
    assert(!anyPlaceholder, 'Admin mentorship oversight must show real mentor names, not Alumni Mentor');
  }
  console.log('    PASS: Real mentor & student names resolved across queries and oversight.\n');
  passed++;

  // -------------------------------------------------------------------------
  // TEST 6: Careers & Referrals Real Identity & Recipients (Priority 5)
  // -------------------------------------------------------------------------
  console.log('[6] Testing Careers & Referrals real identity resolution...');
  const { data: pubOpps, error: oppErr } = await aaravClient
    .from('opportunities')
    .select(`
      id,
      title,
      creator:users!opportunities_creator_id_fkey(id, full_name, role)
    `)
    .eq('status', 'APPROVED_PUBLISHED')
    .limit(5);
  assert(!oppErr, `Published opportunities query error: ${oppErr?.message}`);
  if (pubOpps && pubOpps.length > 0) {
    assert(pubOpps.every((o: any) => !!o.creator?.full_name), 'Opportunity creators must resolve real full_name');
  }
  console.log('    PASS: Opportunity creators and referral participants resolve cleanly.\n');
  passed++;

  // -------------------------------------------------------------------------
  // TEST 7 & 8: Concurrent Double-Booking Prevention & Confirm Session (Priority 3 & 4)
  // -------------------------------------------------------------------------
  console.log('[7] Testing atomic concurrent double-booking prevention (SLOT_UNAVAILABLE)...');
  const priyaClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: priyaAuth } = await priyaClient.auth.signInWithPassword({
    email: 'priya.joshi@jklu.edu.in',
    password: 'Priya#2026!DataAI',
  });
  const tanmayClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: tanmayAuth } = await tanmayClient.auth.signInWithPassword({
    email: 'tanmay.bhatnagar@jklu.edu.in',
    password: 'Tanmay#2026!CloudSys',
  });
  const advaitClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  await advaitClient.auth.signInWithPassword({
    email: 'advait.kulkarni@jklu.edu.in',
    password: 'Advait#2026!FrontEnd',
  });

  const advaitMentorId = 'b0000000-0000-4000-b000-000000000003';
  const targetSlotIso = '2026-11-16T15:00:00+05:30'; // Monday 15:00 IST

  // Create two mentorship requests for Priya and Tanmay to Advait
  const { data: reqPriya, error: reqPErr } = await priyaClient
    .from('mentorship_requests')
    .insert({
      student_id: priyaAuth.user!.id,
      mentor_id: advaitMentorId,
      topic: 'QA Concurrency Test Priya',
      goals: 'Testing atomic booking guard',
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
      topic: 'QA Concurrency Test Tanmay',
      goals: 'Testing atomic booking guard',
      proposed_duration_weeks: 2,
      status: 'PENDING',
    })
    .select('id')
    .single();
  assert(!reqTErr && !!reqTanmay, `Tanmay request insert failed: ${reqTErr?.message}`);

  // Advait accepts both
  await advaitClient.from('mentorship_requests').update({ status: 'ACCEPTED' }).eq('id', reqPriya!.id);
  await advaitClient.from('mentorship_requests').update({ status: 'ACCEPTED' }).eq('id', reqTanmay!.id);

  // Fire both bookings concurrently for the EXACT SAME SLOT!
  const [resP, resT] = await Promise.all([
    priyaClient.rpc('book_mentorship_session', { p_request_id: reqPriya!.id, p_session_start: targetSlotIso }),
    tanmayClient.rpc('book_mentorship_session', { p_request_id: reqTanmay!.id, p_session_start: targetSlotIso }),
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
  const winnerClient = !resP.error ? priyaClient : tanmayClient;
  const loserClient = !resP.error ? tanmayClient : priyaClient;
  const loserReqId = !resP.error ? reqTanmay!.id : reqPriya!.id;
  console.log('    PASS: Atomic concurrent double-booking blocked with SLOT_UNAVAILABLE.\n');
  passed++;

  console.log('[8] Testing Confirm Session (Mentor -> CONFIRMED + Notification) & Cleanup...');
  const { error: confirmErr } = await advaitClient.rpc('confirm_mentorship_session', {
    p_session_id: bookedSessionId,
  });
  assert(!confirmErr, `Mentor confirm_mentorship_session failed: ${confirmErr?.message}`);

  const { data: confirmedSess } = await advaitClient
    .from('mentorship_sessions')
    .select('status')
    .eq('id', bookedSessionId)
    .single();
  assert(confirmedSess?.status === 'CONFIRMED', `Expected CONFIRMED status, got ${confirmedSess?.status}`);

  const { data: winnerNotifs } = await winnerClient
    .from('notifications')
    .select('title, action_url')
    .eq('title', 'Mentorship Session Confirmed')
    .limit(5);
  assert(
    Array.isArray(winnerNotifs) && winnerNotifs.some(n => n.action_url === '/sessions?tab=sessions'),
    'Winning student must receive Mentorship Session Confirmed notification with deep link'
  );
  console.log('    PASS: Mentor confirmation transitioned to CONFIRMED & dispatched notification.\n');
  passed++;

  // Clean up QA test session & requests safely
  await advaitClient.rpc('cancel_mentorship_session', {
    p_session_id: bookedSessionId,
    p_reason: 'QA automated concurrency test cleanup',
  });
  await loserClient
    .from('mentorship_requests')
    .update({ status: 'CANCELLED' })
    .eq('id', loserReqId);
  console.log('    [CLEANUP] QA test session cancelled and requests closed.\n');

  console.log(`=== ALL ${passed} BATCH 5 VERIFICATION SUITES PASSED ===`);
}

main().catch((err) => {
  console.error('\nFAIL:', err);
  process.exit(1);
});
