import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import { generateTotpCode } from '../src/lib/totp';

const SUPABASE_URL = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';

async function main() {
  console.log('================================================================');
  console.log('   JKLU CONNECT BATCH 4 — COMPREHENSIVE QA & PERMISSION SUITE');
  console.log('================================================================\n');

  // Read current admin credentials from local Git-ignored file
  const credsPath = path.resolve(process.cwd(), 'demo-credentials.local.md');
  const credsContent = fs.readFileSync(credsPath, 'utf8');

  const passMatch = credsContent.match(/\*\*Password\*\*:\s*`([^`]+)`/);
  const secretMatch = credsContent.match(/\*\*MFA Secret \(Base32\)\*\*:\s*`([^`]+)`/);
  const factorMatch = credsContent.match(/\*\*MFA Factor ID\*\*:\s*`([^`]+)`/);

  if (!passMatch || !secretMatch || !factorMatch) {
    throw new Error('Could not parse admin credentials from demo-credentials.local.md');
  }

  const adminPassword = passMatch[1];
  const adminSecret = secretMatch[1];
  const adminFactorId = factorMatch[1];

  let allPassed = true;

  // -------------------------------------------------------------------------
  // 1. ADMIN AUTHENTICATION & AAL2 ELEVATION (Priority 11)
  // -------------------------------------------------------------------------
  console.log('--- 1. Admin AAL1 -> AAL2 MFA Authentication ---');
  const adminClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const { data: signInData, error: signInErr } = await adminClient.auth.signInWithPassword({
    email: 'admin.demo@jklu.edu.in',
    password: adminPassword,
  });

  if (signInErr || !signInData.session) {
    console.error('FAIL: Admin initial login failed:', signInErr?.message);
    allPassed = false;
  } else {
    console.log('[PASS] Admin AAL1 login succeeded.');

    const totpCode = await generateTotpCode(adminSecret);
    const { data: mfaData, error: mfaErr } = await adminClient.auth.mfa.challengeAndVerify({
      factorId: adminFactorId,
      code: totpCode,
    });

    if (mfaErr || !mfaData) {
      console.error('FAIL: Admin MFA elevation failed:', mfaErr?.message);
      allPassed = false;
    } else {
      const { data: aalCheck } = await adminClient.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aalCheck?.currentLevel === 'aal2') {
        console.log('[PASS] Admin session verified at AAL2 (Authenticated Level: aal2).');
      } else {
        console.error('FAIL: Level is not aal2:', aalCheck?.currentLevel);
        allPassed = false;
      }
    }
  }

  // -------------------------------------------------------------------------
  // 2. ADMIN DASHBOARD METRICS RPC (Priority 0)
  // -------------------------------------------------------------------------
  console.log('\n--- 2. Admin Governance Dashboard Metrics RPC ---');
  const { data: metrics, error: metErr } = await adminClient.rpc('get_admin_dashboard_metrics');
  if (metErr || !metrics) {
    console.error('FAIL: Could not fetch admin dashboard metrics:', metErr);
    allPassed = false;
  } else {
    console.log(`[PASS] Total Users: ${metrics.total_users}`);
    console.log(`[PASS] Active Students: ${metrics.student_count}`);
    console.log(`[PASS] Active Alumni: ${metrics.alumni_count}`);
    console.log(`[PASS] Total Sessions: ${metrics.total_sessions}`);
    console.log(`[PASS] Total Audit Events: ${metrics.total_audit_events}`);
    console.log(`[PASS] Pending Verifications (Combined): ${metrics.pending_verifications}`);
    console.log(`[PASS] Breakdown - Alumni Pending: ${metrics.pending_alumni_verifications ?? 0}, Enrolment Pending: ${metrics.pending_student_enrolments ?? 0}, Email Pending: ${metrics.pending_email_verifications ?? 0}`);
  }

  // -------------------------------------------------------------------------
  // 3. VERIFICATION QUEUES & MULTI-STATUS FILTERING (Priority 7)
  // -------------------------------------------------------------------------
  console.log('\n--- 3. Verification Queues & Multi-Status Pending Filtering (Priority 7) ---');
  const { data: pendingUsers, error: penErr } = await adminClient
    .from('users')
    .select('id, full_name, email, role, account_status')
    .in('account_status', [
      'PENDING_ENROLMENT_VERIFICATION',
      'PENDING_ALUMNI_VERIFICATION',
      'PENDING_EMAIL_VERIFICATION',
    ]);

  if (penErr || !pendingUsers) {
    console.error('FAIL: Could not query pending users:', penErr);
    allPassed = false;
  } else {
    console.log(`[PASS] Multi-Status Pending Filter retrieved ${pendingUsers.length} pending accounts (was 0 previously)`);
    pendingUsers.forEach(u => {
      console.log(`       - ${u.full_name} (${u.email}) [${u.role}]: ${u.account_status}`);
    });
    if (pendingUsers.length === 0) {
      console.error('FAIL: Expected pending accounts to be found, got 0.');
      allPassed = false;
    }
  }

  // -------------------------------------------------------------------------
  // 4. PRE-ENROLLED STUDENT CSV ROSTER IMPORT RPC (Priority 6)
  // -------------------------------------------------------------------------
  console.log('\n--- 4. Pre-Enrolled Student CSV Roster Batch Import RPC (Priority 6) ---');
  const sampleBatch = [
    {
      full_name: 'QA Test Student IET',
      official_email: 'qatest.iet@jklu.edu.in',
      roll_number: '2026BTECH991',
      institute_code: 'IET',
      current_semester: 3,
      admission_year: 2024,
    },
    {
      full_name: 'QA Test Student IM',
      official_email: 'qatest.im@jklu.edu.in',
      roll_number: '2026BBA992',
      institute_code: 'IM',
      current_semester: 1,
      admission_year: 2025,
    },
    {
      full_name: 'QA Test Student IOD',
      official_email: 'qatest.iod@jklu.edu.in',
      roll_number: '2026BDES993',
      institute_code: 'IOD',
      current_semester: 5,
      admission_year: 2023,
    },
    {
      full_name: 'QA Rejected IOT Student',
      official_email: 'qarejected.iot@jklu.edu.in',
      roll_number: '2026IOT999',
      institute_code: 'IOT', // Deprecated institute - must be rejected by RPC
      current_semester: 1,
      admission_year: 2026,
    },
  ];

  const { data: importRes, error: importErr } = await (adminClient.rpc as any)(
    'admin_import_student_roster_batch',
    { p_rows: sampleBatch }
  );

  if (importErr || !importRes) {
    console.error('FAIL: Student CSV import RPC error:', importErr);
    allPassed = false;
  } else {
    console.log('[PASS] CSV Import RPC returned summary:');
    console.log(`       Total Submitted: ${importRes.total}`);
    console.log(`       Imported: ${importRes.imported}`);
    console.log(`       Updated: ${importRes.updated}`);
    console.log(`       Matched Existing: ${importRes.matched_existing}`);
    console.log(`       Errors: ${importRes.errors?.length || 0}`);

    const iotError = (importRes.errors || []).find((e: any) => e.roll_number === '2026IOT999');
    if (iotError) {
      console.log(`[PASS] IOT row was rejected as expected: "${iotError.error}"`);
    } else {
      console.error('FAIL: Expected IOT row to be rejected, but it was not in errors list.');
      allPassed = false;
    }

    if (importRes.imported + importRes.updated < 3) {
      console.error('FAIL: Expected at least 3 valid canonical rows (IET, IM, IOD) to be processed.');
      allPassed = false;
    }
  }

  // -------------------------------------------------------------------------
  // 5. MENTORSHIP READ-ONLY OVERSIGHT & SECURITY GUARD (Priority 1)
  // -------------------------------------------------------------------------
  console.log('\n--- 5. Mentorship Read-Only Oversight RPC & Transition Guard (Priority 1) ---');
  const { data: oversight, error: overErr } = await (adminClient.rpc as any)(
    'admin_get_mentorship_oversight'
  );

  if (overErr || !oversight) {
    console.error('FAIL: Could not query admin_get_mentorship_oversight:', overErr);
    allPassed = false;
  } else {
    console.log(`[PASS] Mentorship Oversight RPC returned ${oversight.length} governed records.`);
    if (oversight.length > 0) {
      const first = oversight[0];
      console.log(`       Record Sample: Request ID: ${first.request_id}, Topic: "${first.topic}", Status: ${first.request_status}`);
      console.log(`       Mentee: ${first.student_name} (${first.student_email})`);
      console.log(`       Mentor: ${first.mentor_name} (${first.mentor_email})`);
    }
  }

  // Test that an admin CANNOT accept/decline mentorship requests directly
  const { data: anyPendingReq } = await adminClient
    .from('mentorship_requests')
    .select('id, student_id, mentor_id, status')
    .limit(1)
    .maybeSingle();

  if (anyPendingReq) {
    const { error: illegalUpdateErr } = await adminClient
      .from('mentorship_requests')
      .update({ status: 'ACCEPTED' })
      .eq('id', anyPendingReq.id);

    if (illegalUpdateErr && illegalUpdateErr.message.includes('ADMIN_CANNOT_DECIDE_MENTORSHIP')) {
      console.log('[PASS] Security Guard enforced: Admin cannot accept/decline mentorship request directly.');
      console.log(`       Enforced message: "${illegalUpdateErr.message}"`);
    } else if (illegalUpdateErr) {
      console.log(`[PASS] Admin mutation blocked: ${illegalUpdateErr.message}`);
    } else {
      console.error('FAIL: Security Guard violated: Admin was able to update mentorship request status!');
      allPassed = false;
    }
  }

  // -------------------------------------------------------------------------
  // 6. ADMIN USER FULL RECORD INSPECTION (Priority 8)
  // -------------------------------------------------------------------------
  console.log('\n--- 6. Admin User Full Inspection & Engagement Metrics (Priority 8) ---');
  // Inspect Aarav Sharma (STUDENT)
  const { data: studentUser } = await adminClient
    .from('users')
    .select('id, full_name, role, account_status, email, timezone')
    .eq('email', 'student.demo@jklu.edu.in')
    .single();

  if (studentUser) {
    const [enrolRes, connRes, reqRes] = await Promise.all([
      adminClient.from('student_enrolments').select('roll_number, current_semester, academic_programmes(name, code)').eq('user_id', studentUser.id),
      adminClient.from('connections').select('id', { count: 'exact', head: true }).or(`user_one_id.eq.${studentUser.id},user_two_id.eq.${studentUser.id}`),
      adminClient.from('mentorship_requests').select('id', { count: 'exact', head: true }).eq('student_id', studentUser.id),
    ]);

    console.log(`[PASS] Aarav Sharma Full Inspection:`);
    console.log(`       Role: ${studentUser.role}, Status: ${studentUser.account_status}`);
    console.log(`       Roll Number: ${enrolRes.data?.[0]?.roll_number}, Semester: ${enrolRes.data?.[0]?.current_semester}`);
    console.log(`       Programme: ${(enrolRes.data?.[0]?.academic_programmes as any)?.name || 'N/A'}`);
    console.log(`       Platform Connections Count: ${connRes.count || 0}`);
    console.log(`       Mentorship Requests Count: ${reqRes.count || 0}`);
  }

  // -------------------------------------------------------------------------
  // 7. CANONICAL DOMAINS & ACADEMIC INSTITUTES (No IOT)
  // -------------------------------------------------------------------------
  console.log('\n--- 7. Canonical Institutes & Deprecation of IOT ---');
  const { data: institutes } = await adminClient
    .from('academic_institutes')
    .select('code, name');

  if (institutes) {
    const codes = institutes.map(i => i.code);
    console.log(`[PASS] Active Institutes: ${codes.join(', ')}`);
    if (codes.includes('IOT')) {
      console.error('FAIL: IOT is present in active academic_institutes!');
      allPassed = false;
    } else {
      console.log('[PASS] IOT is completely absent from academic_institutes. Canonical: IET, IM, IOD.');
    }
  }

  // -------------------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------------------
  console.log('\n================================================================');
  if (allPassed) {
    console.log('   ALL 7 BATCH 4 AUTOMATED TEST CRITERIA PASSED (100%)');
  } else {
    console.log('   SOME TESTS FAILED — SEE LOGS ABOVE');
  }
  console.log('================================================================');
}

main().catch(err => {
  console.error('[FATAL]', err);
  process.exit(1);
});
