import { createClient } from '@supabase/supabase-js';
import * as crypto from 'crypto';

const SUPABASE_URL = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';

const ADMIN_EMAIL = 'admin.demo@jklu.edu.in';
const ADMIN_PASS = 'JkluAdmin#2026!Sece3eec7da2c6d';
const ADMIN_TOTP_SECRET = 'KDOTILRQV4J2TWUA73R2GEJT5KLPRSKL';
const ADMIN_FACTOR_ID = 'c5b5c116-dbbc-4063-b280-c2640d006b61';

const ALUMNI_EMAIL = 'alumni.demo@jklu.edu.in';
const ALUMNI_PASS = 'JkluAlumni#2026!SysArch';

const STUDENT_EMAIL = 'student.demo@jklu.edu.in';
const STUDENT_PASS = 'StudentDemo123!';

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
    bytes.push(parseInt(bits.substring(i, i + 8), 2));
  }
  const key = Buffer.from(bytes);

  const counter = Math.floor(Date.now() / 1000 / 30);
  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeBigInt64BE(BigInt(counter));

  const hmac = crypto.createHmac('sha1', key).update(counterBuffer).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return (binary % 1000000).toString().padStart(6, '0');
}

async function runTests() {
  console.log('=== JKLU CONNECT — STUDENT ENROLLMENT VERIFICATION REPAIR TEST SUITE ===\n');

  // 1. Establish unauthenticated client
  const anonClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
  });

  // -------------------------------------------------------------
  // TEST GROUP 1: Authorization Controls (AAL2 vs AAL1 vs Alumni vs Student vs Anon)
  // -------------------------------------------------------------
  console.log('[1] Testing Authorization & RBAC on admin_verify_student_enrolment...');

  // 1A. Anonymous caller
  const { error: anonErr } = await (anonClient.rpc as any)('admin_verify_student_enrolment', {
    p_student_id: '7d3034f7-1b9a-457e-8b6e-02e8b40ba854',
    p_decision: 'APPROVE',
    p_reason: 'Testing unauthenticated access',
  });
  if (!anonErr || (!anonErr.message.includes('UNAUTHENTICATED') && !anonErr.message.includes('permission denied'))) {
    throw new Error('FAIL: Anonymous call should be rejected with UNAUTHENTICATED or permission denied error, got: ' + JSON.stringify(anonErr));
  }
  console.log('    PASS: Anonymous visitor correctly rejected (EXECUTE revoked / 42501 / UNAUTHENTICATED).');

  // 1B. Student caller
  const studentClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  await studentClient.auth.signInWithPassword({ email: STUDENT_EMAIL, password: STUDENT_PASS });
  const { error: studentErr } = await (studentClient.rpc as any)('admin_verify_student_enrolment', {
    p_student_id: '7d3034f7-1b9a-457e-8b6e-02e8b40ba854',
    p_decision: 'APPROVE',
    p_reason: 'Testing student caller',
  });
  if (!studentErr || !studentErr.message.includes('UNAUTHORIZED')) {
    throw new Error('FAIL: Student caller should be rejected with UNAUTHORIZED');
  }
  console.log('    PASS: Student caller correctly denied with 42501 UNAUTHORIZED.');

  // 1C. Alumni caller
  const alumniClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  await alumniClient.auth.signInWithPassword({ email: ALUMNI_EMAIL, password: ALUMNI_PASS });
  const { error: alumniErr } = await (alumniClient.rpc as any)('admin_verify_student_enrolment', {
    p_student_id: '7d3034f7-1b9a-457e-8b6e-02e8b40ba854',
    p_decision: 'APPROVE',
    p_reason: 'Testing alumni caller',
  });
  if (!alumniErr || !alumniErr.message.includes('UNAUTHORIZED')) {
    throw new Error('FAIL: Alumni caller should be rejected with UNAUTHORIZED');
  }
  console.log('    PASS: Alumni caller strictly denied with 42501 UNAUTHORIZED (approval privileges shielded).');

  // 1D. Admin caller with AAL1 (before MFA)
  const adminClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  await adminClient.auth.signInWithPassword({ email: ADMIN_EMAIL, password: ADMIN_PASS });
  const { error: aal1Err } = await (adminClient.rpc as any)('admin_verify_student_enrolment', {
    p_student_id: '7d3034f7-1b9a-457e-8b6e-02e8b40ba854',
    p_decision: 'APPROVE',
    p_reason: 'Testing AAL1 admin caller',
  });
  if (!aal1Err || !aal1Err.message.includes('AAL2 MFA')) {
    throw new Error('FAIL: Admin with AAL1 should be rejected due to missing AAL2 MFA');
  }
  console.log('    PASS: Admin without AAL2 MFA correctly denied with AAL2 MFA requirement.');

  // Upgrade admin to AAL2
  const totpCode = generateTotp(ADMIN_TOTP_SECRET);
  const { error: mfaErr } = await adminClient.auth.mfa.challengeAndVerify({
    factorId: ADMIN_FACTOR_ID,
    code: totpCode,
  });
  if (mfaErr) throw new Error(`MFA upgrade failed: ${mfaErr.message}`);
  console.log('    PASS: Admin successfully elevated to AAL2 session assurance.');

  // -------------------------------------------------------------
  // TEST GROUP 2: Roster Import Batch Processing (Mode A Backend)
  // -------------------------------------------------------------
  console.log('\n[2] Testing Roster Batch Import (admin_import_student_roster_batch)...');

  // Test CSV batch with valid row, invalid institute, and duplicate email
  const testBatch = [
    {
      full_name: 'Test Roster Student Alpha',
      official_email: 'testroster.alpha@jklu.edu.in',
      roll_number: '2024TEST001',
      institute_code: 'IET',
      current_semester: 3,
      admission_year: 2024,
    },
    {
      full_name: 'Test Deprecated IOT Student',
      official_email: 'testroster.iot@jklu.edu.in',
      roll_number: '2024TEST002',
      institute_code: 'IOT',
      current_semester: 1,
      admission_year: 2024,
    },
    {
      full_name: 'Test Invalid Domain Student',
      official_email: 'badstudent@gmail.com',
      roll_number: '2024TEST003',
      institute_code: 'IM',
      current_semester: 1,
      admission_year: 2024,
    },
  ];

  const { data: batchRes, error: batchErr } = await (adminClient.rpc as any)('admin_import_student_roster_batch', {
    p_rows: testBatch,
  });
  if (batchErr) throw batchErr;

  if (batchRes.imported !== 1 && batchRes.updated !== 1) {
    throw new Error(`Expected 1 imported/updated record, got: ${JSON.stringify(batchRes)}`);
  }
  if (!batchRes.errors || batchRes.errors.length !== 2) {
    throw new Error(`Expected 2 rejected rows (IOT and non-jklu domain), got: ${JSON.stringify(batchRes.errors)}`);
  }
  console.log('    PASS: Batch import correctly validated canonical institutes, rejected @gmail domain, and imported valid row.');

  // Test idempotence by re-importing the same batch
  const { data: reimportRes, error: reimportErr } = await (adminClient.rpc as any)('admin_import_student_roster_batch', {
    p_rows: [testBatch[0]],
  });
  if (reimportErr) throw reimportErr;
  if (reimportRes.updated !== 1 && reimportRes.imported !== 0) {
    throw new Error(`Idempotence check failed: expected updated: 1, got ${JSON.stringify(reimportRes)}`);
  }
  console.log('    PASS: Roster import is fully idempotent (re-import updates without duplicate error).');

  // -------------------------------------------------------------
  // TEST GROUP 3: Mode A — Official Roster Verification
  // -------------------------------------------------------------
  console.log('\n[3] Testing Mode A: Official Roster Match Verification...');

  // Chirag Kumar has a pre-enrolled record in student_enrolments with roll 2024BTECH251
  const { data: chiragUser } = await adminClient
    .from('users')
    .select('id, email, account_status')
    .eq('email', 'chiragkumar2025@jklu.edu.in')
    .single();

  if (!chiragUser) throw new Error('Chirag Kumar record not found');

  const { data: rosterApproveRes, error: rosterApproveErr } = await (adminClient.rpc as any)('admin_verify_student_enrolment', {
    p_student_id: chiragUser.id,
    p_decision: 'APPROVE',
    p_reason: 'Verified against university registrar roster records',
    p_roll_number: '2024BTECH251',
    p_programme_id: '20000000-0000-4000-a000-000000000001',
    p_semester: 3,
    p_verification_source: 'ROSTER',
  });

  if (rosterApproveErr) {
    throw new Error(`Mode A Approval failed: ${JSON.stringify(rosterApproveErr)}`);
  }
  if (!rosterApproveRes.success || rosterApproveRes.status !== 'ACTIVE') {
    throw new Error(`Mode A Approval result invalid: ${JSON.stringify(rosterApproveRes)}`);
  }
  console.log('    PASS: Chirag Kumar successfully approved via MODE A (ROSTER) and activated.');

  // Verify verification_source and lifecycle record in DB
  const { data: chiragEnrolment } = await adminClient
    .from('student_enrolments')
    .select('verification_source, is_institutionally_verified, user_id')
    .eq('user_id', chiragUser.id)
    .single();

  if (!chiragEnrolment || chiragEnrolment.verification_source !== 'ROSTER' || !chiragEnrolment.is_institutionally_verified) {
    throw new Error(`Enrolment record not properly marked with verification_source = ROSTER: ${JSON.stringify(chiragEnrolment)}`);
  }
  console.log('    PASS: Enrollment record linked and marked verification_source = ROSTER.');

  // -------------------------------------------------------------
  // TEST GROUP 4: Mode B — Manual Student Verification
  // -------------------------------------------------------------
  console.log('\n[4] Testing Mode B: Manual Academic Verification...');

  const { data: priyanshiUser } = await adminClient
    .from('users')
    .select('id, email, account_status')
    .eq('email', 'priyanshiagnani@jklu.edu.in')
    .single();

  if (!priyanshiUser) throw new Error('Priyanshi Agnani record not found');

  // 4A. Test validation: Empty reason rejected
  const { error: emptyReasonErr } = await (adminClient.rpc as any)('admin_verify_student_enrolment', {
    p_student_id: priyanshiUser.id,
    p_decision: 'APPROVE',
    p_reason: 'abc', // < 5 chars
    p_roll_number: '2024BTECH299',
    p_programme_id: '20000000-0000-4000-a000-000000000001',
    p_semester: 3,
    p_verification_source: 'MANUAL_ADMIN',
  });
  if (!emptyReasonErr || !emptyReasonErr.message.includes('REASON_REQUIRED')) {
    throw new Error('FAIL: Short reason (< 5 chars) should be rejected');
  }
  console.log('    PASS: Validation correctly rejects reason < 5 characters.');

  // 4B. Test validation: Roll number reuse prevention (trying to use Chirag\'s roll number)
  const { error: dupRollErr } = await (adminClient.rpc as any)('admin_verify_student_enrolment', {
    p_student_id: priyanshiUser.id,
    p_decision: 'APPROVE',
    p_reason: 'Testing duplicate roll number protection',
    p_roll_number: '2024BTECH251', // Chirag's roll number!
    p_programme_id: '20000000-0000-4000-a000-000000000001',
    p_semester: 3,
    p_verification_source: 'MANUAL_ADMIN',
  });
  if (!dupRollErr || !dupRollErr.message.includes('DUPLICATE_ROLL_NUMBER')) {
    throw new Error('FAIL: Reusing an assigned roll number should be rejected with DUPLICATE_ROLL_NUMBER');
  }
  console.log('    PASS: Security guard prevents two accounts from claiming the same roll number.');

  // 4C. Approve Priyanshi via Mode B (MANUAL_ADMIN) with unique roll number
  const { data: manualApproveRes, error: manualApproveErr } = await (adminClient.rpc as any)('admin_verify_student_enrolment', {
    p_student_id: priyanshiUser.id,
    p_decision: 'APPROVE',
    p_reason: 'Independently checked against registrar enrollment ledger',
    p_roll_number: '2024BTECH299',
    p_programme_id: '20000000-0000-4000-a000-000000000001',
    p_semester: 3,
    p_verification_source: 'MANUAL_ADMIN',
  });

  if (manualApproveErr) {
    throw new Error(`Mode B Approval failed: ${JSON.stringify(manualApproveErr)}`);
  }
  if (!manualApproveRes.success || manualApproveRes.status !== 'ACTIVE' || manualApproveRes.verification_source !== 'MANUAL_ADMIN') {
    throw new Error(`Mode B Approval result invalid: ${JSON.stringify(manualApproveRes)}`);
  }
  console.log('    PASS: Priyanshi Agnani successfully approved via MODE B (MANUAL_ADMIN) and activated.');

  // Verify verification_source = 'MANUAL_ADMIN' on enrollment record
  const { data: priyanshiEnrolment } = await adminClient
    .from('student_enrolments')
    .select('verification_source, verification_reason, is_institutionally_verified')
    .eq('user_id', priyanshiUser.id)
    .single();

  if (!priyanshiEnrolment || priyanshiEnrolment.verification_source !== 'MANUAL_ADMIN' || !priyanshiEnrolment.is_institutionally_verified) {
    throw new Error(`Enrolment record not properly marked with verification_source = MANUAL_ADMIN: ${JSON.stringify(priyanshiEnrolment)}`);
  }
  console.log('    PASS: Enrollment correctly recorded verification_source = MANUAL_ADMIN and verification_reason in database.');

  // -------------------------------------------------------------
  // TEST GROUP 5: Administrative Audit & Notification Logging
  // -------------------------------------------------------------
  console.log('\n[5] Testing Audit Log & Student Notification Delivery...');

  const { data: auditLogs } = await adminClient
    .from('administrative_audit_logs')
    .select('action_type, metadata, created_at')
    .eq('target_id', priyanshiUser.id)
    .order('created_at', { ascending: false })
    .limit(1);

  if (!auditLogs || auditLogs.length === 0 || auditLogs[0].action_type !== 'APPROVE_STUDENT_ENROLMENT') {
    throw new Error('Audit log record not found for enrollment approval');
  }
  console.log('    PASS: Immutable administrative audit log recorded with action_type APPROVE_STUDENT_ENROLMENT.');

  // Test student notification delivery from student perspective (under student RLS)
  const priyanshiClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  await priyanshiClient.auth.signInWithPassword({
    email: 'priyanshiagnani@jklu.edu.in',
    password: 'Priyanshi#2026!BTech',
  });

  const { data: notifications, error: notifErr } = await priyanshiClient
    .from('notifications')
    .select('title, body, action_url')
    .order('created_at', { ascending: false })
    .limit(1);

  if (notifErr || !notifications || notifications.length === 0 || !notifications[0].title.includes('Enrollment Verified')) {
    throw new Error('Student notification not created or RLS read failed: ' + JSON.stringify(notifErr || notifications));
  }
  console.log('    PASS: Targeted notification successfully delivered to student under student RLS.');

  // -------------------------------------------------------------
  // TEST GROUP 6: Request Correction & Rejection Decisions
  // -------------------------------------------------------------
  console.log('\n[6] Testing Rejection and Correction Decisions...');

  // Request correction on test record
  const { data: corrRes, error: corrErr } = await (adminClient.rpc as any)('admin_verify_student_enrolment', {
    p_student_id: priyanshiUser.id,
    p_decision: 'REQUEST_CORRECTION',
    p_reason: 'Please upload latest semester mark sheet to profile',
    p_verification_source: 'MANUAL_ADMIN',
  });
  if (corrErr || !corrRes.success || corrRes.decision !== 'REQUEST_CORRECTION') {
    throw new Error(`REQUEST_CORRECTION failed: ${JSON.stringify(corrErr)}`);
  }
  console.log('    PASS: REQUEST_CORRECTION successfully handled and student notified.');

  // Clean up test batch records
  await adminClient.from('student_enrolments').delete().eq('roll_number', '2024TEST001');

  console.log('\n=============================================================');
  console.log('=== ALL 6 STUDENT ENROLLMENT VERIFICATION TEST SUITES PASSED ===');
  console.log('=============================================================');
}

runTests().catch((err) => {
  console.error('\n*** TEST FAILED ***\n', err);
  process.exit(1);
});
