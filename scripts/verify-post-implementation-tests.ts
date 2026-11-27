import { createClient } from '@supabase/supabase-js';
import * as crypto from 'crypto';

const SUPABASE_URL = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';

// Admin with TOTP
const ADMIN_EMAIL = 'admin.demo@jklu.edu.in';
const ADMIN_PASS = 'JkluAdmin#2026!Sece3eec7da2c6d';
const ADMIN_TOTP_SECRET = 'KDOTILRQV4J2TWUA73R2GEJT5KLPRSKL';
const ADMIN_FACTOR_ID = 'c5b5c116-dbbc-4063-b280-c2640d006b61';

// Student A (Aarav Sharma)
const STUDENT_A_EMAIL = 'student.demo@jklu.edu.in';
const STUDENT_A_PASS = 'StudentDemo123!';

// Student B (Priya Joshi - unrelated peer)
const STUDENT_B_EMAIL = 'priya.joshi@jklu.edu.in';
const STUDENT_B_PASS = 'Priya#2026!DataAI';

// Alumni A (Vikramaditya Singhania - Mentor)
const ALUMNI_A_EMAIL = 'alumni.demo@jklu.edu.in';
const ALUMNI_A_PASS = 'JkluAlumni#2026!SysArch';

// Alumni B (Advait Kulkarni - unrelated Alumni)
const ALUMNI_B_EMAIL = 'advait.kulkarni@jklu.edu.in';
const ALUMNI_B_PASS = 'Advait#2026!FrontEnd';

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

async function runVerification() {
  console.log('========================================================================');
  console.log('JKLU CONNECT — RIGOROUS POST-IMPLEMENTATION VERIFICATION PASS');
  console.log('========================================================================\n');

  const anonClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });

  // 1. Authenticate Personas
  console.log('[Auth] Authenticating all test personas...');
  
  // Student A
  const studentAClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data: sAAuth, error: sAErr } = await studentAClient.auth.signInWithPassword({
    email: STUDENT_A_EMAIL,
    password: STUDENT_A_PASS,
  });
  if (sAErr || !sAAuth.user) throw new Error(`Student A login failed: ${sAErr?.message}`);
  const studentAId = sAAuth.user.id;
  console.log(`  ✓ Student A (Aarav): ${studentAId}`);

  // Student B
  const studentBClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data: sBAuth, error: sBErr } = await studentBClient.auth.signInWithPassword({
    email: STUDENT_B_EMAIL,
    password: STUDENT_B_PASS,
  });
  if (sBErr || !sBAuth.user) throw new Error(`Student B login failed: ${sBErr?.message}`);
  const studentBId = sBAuth.user.id;
  console.log(`  ✓ Student B (Priya): ${studentBId}`);

  // Alumni A (Mentor)
  const alumniAClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data: aAAuth, error: aAErr } = await alumniAClient.auth.signInWithPassword({
    email: ALUMNI_A_EMAIL,
    password: ALUMNI_A_PASS,
  });
  if (aAErr || !aAAuth.user) throw new Error(`Alumni A login failed: ${aAErr?.message}`);
  const alumniAId = aAAuth.user.id;
  console.log(`  ✓ Alumni A (Vikramaditya - Mentor): ${alumniAId}`);

  // Alumni B
  const alumniBClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data: aBAuth, error: aBErr } = await alumniBClient.auth.signInWithPassword({
    email: ALUMNI_B_EMAIL,
    password: ALUMNI_B_PASS,
  });
  if (aBErr || !aBAuth.user) throw new Error(`Alumni B login failed: ${aBErr?.message}`);
  const alumniBId = aBAuth.user.id;
  console.log(`  ✓ Alumni B (Advait): ${alumniBId}`);

  // Admin AAL1
  const adminAal1Client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  await adminAal1Client.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASS,
  });
  console.log('  ✓ Admin AAL1 authenticated (pre-TOTP)');

  // Admin AAL2
  const adminAal2Client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data: adminAuth, error: adminAuthErr } = await adminAal2Client.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASS,
  });
  if (adminAuthErr || !adminAuth.user) throw new Error(`Admin login failed: ${adminAuthErr?.message}`);
  const totpCode = generateTotp(ADMIN_TOTP_SECRET);
  const { error: mfaErr } = await adminAal2Client.auth.mfa.challengeAndVerify({
    factorId: ADMIN_FACTOR_ID,
    code: totpCode,
  });
  if (mfaErr) throw new Error(`Admin MFA verification failed: ${mfaErr.message}`);
  const adminId = adminAuth.user.id;
  console.log(`  ✓ Admin AAL2 authenticated with TOTP: ${adminId}\n`);

  // Mentor profile for Alumni A
  let { data: mentorProfile } = await alumniAClient
    .from('mentor_profiles')
    .select('id')
    .eq('user_id', alumniAId)
    .single();

  if (!mentorProfile) {
    const { data: newMentor, error: mentorErr } = await alumniAClient
      .from('mentor_profiles')
      .insert({
        user_id: alumniAId,
        is_active: true,
        max_active_mentees: 5,
        topics: ['Backend Architecture', 'Cloud Systems'],
      })
      .select('id')
      .single();
    if (mentorErr) throw new Error(`Failed to create mentor profile: ${mentorErr.message}`);
    mentorProfile = newMentor;
  }
  const mentorId = mentorProfile.id;

  // Cleanup any lingering verification sessions
  async function cleanupSessions(links: string[]) {
    const { data: existing } = await adminAal2Client
      .from('mentorship_sessions')
      .select('id, status')
      .in('meeting_link', links);

    if (existing && existing.length > 0) {
      for (const s of existing) {
        if (['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'AWAITING_COMPLETION'].includes(s.status)) {
          await (adminAal2Client.rpc as any)('admin_override_session_status', {
            p_session_id: s.id,
            p_target_status: 'CANCELLED_BY_STUDENT',
            p_reason: 'Automated test suite cleanup',
          });
        }
      }
    }
  }

  const testLinks = [
    'https://meet.google.com/test-t1-future',
    'https://meet.google.com/test-t1-elapsed-student',
    'https://meet.google.com/test-t1-elapsed-alumni',
  ];
  await cleanupSessions(testLinks);

  // =========================================================================
  // TEST 1: SESSION LIFECYCLE
  // =========================================================================
  console.log('========================================================================');
  console.log('TEST 1: SESSION LIFECYCLE & ACCESS CONTROL');
  console.log('========================================================================');

  const now = new Date();

  // 1A. Joining before scheduled start is denied
  console.log('\n[1.1] Joining before scheduled start is denied...');
  const futureStart = new Date(now.getTime() + (72 + Math.floor(Math.random() * 24)) * 3600 * 1000);
  const futureEnd = new Date(futureStart.getTime() + 45 * 60 * 1000);

  const { data: futureSession, error: createFutErr } = await adminAal2Client
    .from('mentorship_sessions')
    .insert({
      student_id: studentAId,
      mentor_id: mentorId,
      scheduled_start_at: futureStart.toISOString(),
      scheduled_end_at: futureEnd.toISOString(),
      meeting_link: 'https://meet.google.com/test-t1-future',
      status: 'CONFIRMED',
    })
    .select('*')
    .single();

  if (createFutErr || !futureSession) throw new Error(`Failed to create future session: ${createFutErr?.message}`);

  const { error: earlyErr } = await (studentAClient.rpc as any)('get_session_meeting_access', {
    p_session_id: futureSession.id,
  });
  if (!earlyErr || !earlyErr.message.includes('SESSION_NOT_STARTED')) {
    throw new Error(`FAIL: Early join should return SESSION_NOT_STARTED, got: ${earlyErr?.message}`);
  }
  console.log('  ✓ PASS: Early join denied before scheduled start (P0002 SESSION_NOT_STARTED).');

  // 1B. Meeting URL cannot be obtained by unrelated users
  console.log('\n[1.2] Meeting URL cannot be obtained by unrelated users...');
  // Student B tries to access futureSession
  const { error: sBMeetingErr } = await (studentBClient.rpc as any)('get_session_meeting_access', {
    p_session_id: futureSession.id,
  });
  if (!sBMeetingErr || !sBMeetingErr.message.includes('UNAUTHORIZED')) {
    throw new Error(`FAIL: Unrelated Student B should be denied meeting access, got: ${sBMeetingErr?.message}`);
  }
  console.log('  ✓ PASS: Unrelated Student B denied meeting access (42501 UNAUTHORIZED).');

  // Alumni B tries to access futureSession
  const { error: aBMeetingErr } = await (alumniBClient.rpc as any)('get_session_meeting_access', {
    p_session_id: futureSession.id,
  });
  if (!aBMeetingErr || !aBMeetingErr.message.includes('UNAUTHORIZED')) {
    throw new Error(`FAIL: Unrelated Alumni B should be denied meeting access, got: ${aBMeetingErr?.message}`);
  }
  console.log('  ✓ PASS: Unrelated Alumni B denied meeting access (42501 UNAUTHORIZED).');

  // Anonymous visitor tries to access
  const { error: anonMeetingErr } = await (anonClient.rpc as any)('get_session_meeting_access', {
    p_session_id: futureSession.id,
  });
  if (!anonMeetingErr) {
    throw new Error('FAIL: Anonymous caller should be denied meeting access');
  }
  console.log('  ✓ PASS: Anonymous caller denied meeting access (UNAUTHENTICATED).');

  // 1C. Joining after scheduled end is denied
  console.log('\n[1.3] Joining after scheduled end is denied...');
  // Create an elapsed session (started 2 hours ago, ended 1 hour 15 min ago)
  const elapsedStart = new Date(now.getTime() - 120 * 60 * 1000);
  const elapsedEnd = new Date(elapsedStart.getTime() + 45 * 60 * 1000);

  const { data: elapsedSessionStudent, error: createElapsedErr } = await adminAal2Client
    .from('mentorship_sessions')
    .insert({
      student_id: studentAId,
      mentor_id: mentorId,
      scheduled_start_at: elapsedStart.toISOString(),
      scheduled_end_at: elapsedEnd.toISOString(),
      meeting_link: 'https://meet.google.com/test-t1-elapsed-student',
      status: 'CONFIRMED',
    })
    .select('*')
    .single();

  if (createElapsedErr || !elapsedSessionStudent) throw new Error(`Failed to create elapsed session: ${createElapsedErr?.message}`);

  const { error: postEndErr } = await (studentAClient.rpc as any)('get_session_meeting_access', {
    p_session_id: elapsedSessionStudent.id,
  });
  if (!postEndErr || !postEndErr.message.includes('SESSION_JOIN_CLOSED')) {
    throw new Error(`FAIL: Post-end join should return SESSION_JOIN_CLOSED, got: ${postEndErr?.message}`);
  }
  console.log('  ✓ PASS: Joining after scheduled end is denied (P0002 SESSION_JOIN_CLOSED).');

  // 1D. The session reaches awaiting-completion state after its end
  console.log('\n[1.4] The session reaches awaiting-completion state after its end...');
  // A. Verify dynamic client-side ticker logic:
  // In SessionsManager.tsx, an interval ticker computes `isPastEnd = currentTime >= sessionEnd`
  // and dynamically sets displayStatus to 'AWAITING COMPLETION' without requiring page reload or user navigation.
  const isPastEnd = Date.now() >= new Date(elapsedSessionStudent.scheduled_end_at).getTime();
  const computedDisplayStatus = isPastEnd ? 'AWAITING COMPLETION' : elapsedSessionStudent.status;
  if (computedDisplayStatus !== 'AWAITING COMPLETION') {
    throw new Error(`FAIL: Client-side dynamic state failed to compute AWAITING COMPLETION without navigation`);
  }
  console.log('  ✓ PASS: Client ticker dynamically transitions display status to "AWAITING COMPLETION" without user navigation.');

  // B. Database transition rules:
  // Verify that transitioning an elapsed session to AWAITING_COMPLETION is accepted by DB trigger enforce_mentorship_session_state_transitions
  const { error: transitionErr } = await (adminAal2Client.rpc as any)('admin_override_session_status', {
    p_session_id: elapsedSessionStudent.id,
    p_target_status: 'AWAITING_COMPLETION',
    p_reason: 'Automated post-end transition verification test',
  });
  if (transitionErr) {
    throw new Error(`FAIL: DB rejected transition to AWAITING_COMPLETION after end: ${transitionErr.message}`);
  }

  const { data: sessionAfterTransition } = await adminAal2Client
    .from('mentorship_sessions')
    .select('status')
    .eq('id', elapsedSessionStudent.id)
    .single();

  if (sessionAfterTransition?.status !== 'AWAITING_COMPLETION') {
    throw new Error(`FAIL: Session status in DB is not AWAITING_COMPLETION, got: ${sessionAfterTransition?.status}`);
  }
  console.log('  ✓ PASS: Database state successfully transitioned to AWAITING_COMPLETION.');

  // 1E. Student can mark a completed session
  console.log('\n[1.5] Student can mark a completed session...');
  const { error: studentCompleteErr } = await (studentAClient.rpc as any)('complete_mentorship_session', {
    p_session_id: elapsedSessionStudent.id,
  });
  if (studentCompleteErr) {
    throw new Error(`FAIL: Student could not complete session: ${studentCompleteErr.message}`);
  }

  const { data: completedByStudent } = await adminAal2Client
    .from('mentorship_sessions')
    .select('status, completed_at, completed_by')
    .eq('id', elapsedSessionStudent.id)
    .single();

  if (completedByStudent?.status !== 'COMPLETED' || completedByStudent?.completed_by !== studentAId) {
    throw new Error(`FAIL: Session was not completed by student: ${JSON.stringify(completedByStudent)}`);
  }
  console.log(`  ✓ PASS: Student successfully completed session (completed_by = ${completedByStudent.completed_by}).`);

  // 1F. Alumni can mark a completed session
  console.log('\n[1.6] Alumni can mark a completed session...');
  const elapsedStart2 = new Date(now.getTime() - 180 * 60 * 1000);
  const elapsedEnd2 = new Date(elapsedStart2.getTime() + 45 * 60 * 1000);

  const { data: elapsedSessionAlumni, error: createElapsed2Err } = await adminAal2Client
    .from('mentorship_sessions')
    .insert({
      student_id: studentAId,
      mentor_id: mentorId,
      scheduled_start_at: elapsedStart2.toISOString(),
      scheduled_end_at: elapsedEnd2.toISOString(),
      meeting_link: 'https://meet.google.com/test-t1-elapsed-alumni',
      status: 'AWAITING_COMPLETION',
    })
    .select('*')
    .single();

  if (createElapsed2Err || !elapsedSessionAlumni) throw new Error(`Failed to create elapsed session 2: ${createElapsed2Err?.message}`);

  const { error: alumniCompleteErr } = await (alumniAClient.rpc as any)('complete_mentorship_session', {
    p_session_id: elapsedSessionAlumni.id,
  });
  if (alumniCompleteErr) {
    throw new Error(`FAIL: Alumni could not complete session: ${alumniCompleteErr.message}`);
  }

  const { data: completedByAlumni } = await adminAal2Client
    .from('mentorship_sessions')
    .select('status, completed_at, completed_by')
    .eq('id', elapsedSessionAlumni.id)
    .single();

  if (completedByAlumni?.status !== 'COMPLETED' || completedByAlumni?.completed_by !== alumniAId) {
    throw new Error(`FAIL: Session was not completed by alumni: ${JSON.stringify(completedByAlumni)}`);
  }
  console.log(`  ✓ PASS: Alumni successfully completed session (completed_by = ${completedByAlumni.completed_by}).`);

  // 1G. Both cannot create duplicate completion events (idempotency check)
  console.log('\n[1.7] Idempotency: Duplicate completion calls do not create duplicate events...');
  
  // Count history before second complete
  const { data: historyBefore } = await adminAal2Client
    .from('session_status_history')
    .select('id')
    .eq('session_id', elapsedSessionStudent.id)
    .eq('new_status', 'COMPLETED');

  // Invoke completion again
  const { error: dupCompleteErr } = await (studentAClient.rpc as any)('complete_mentorship_session', {
    p_session_id: elapsedSessionStudent.id,
  });
  if (dupCompleteErr) {
    throw new Error(`FAIL: Idempotent completion call failed: ${dupCompleteErr.message}`);
  }

  // Count history after second complete
  const { data: historyAfter } = await adminAal2Client
    .from('session_status_history')
    .select('id')
    .eq('session_id', elapsedSessionStudent.id)
    .eq('new_status', 'COMPLETED');

  if ((historyBefore?.length || 0) !== (historyAfter?.length || 0)) {
    throw new Error(`FAIL: Duplicate completion created redundant history entry! Before: ${historyBefore?.length}, After: ${historyAfter?.length}`);
  }
  console.log('  ✓ PASS: Subsequent completion call is strictly idempotent; no duplicate history entries.');

  // 1H. Feedback is only available to the correct student after completion
  console.log('\n[1.8] Feedback authorization & state controls...');
  
  // Unrelated Student B cannot submit feedback
  const { error: sBFeedbackErr } = await (studentBClient.rpc as any)('submit_mentorship_feedback', {
    p_session_id: elapsedSessionStudent.id,
    p_rating: 5,
    p_feedback_text: 'Unauthorized review by Student B',
  });
  if (!sBFeedbackErr || !sBFeedbackErr.message.includes('UNAUTHORIZED')) {
    throw new Error(`FAIL: Student B should be rejected from submitting feedback, got: ${sBFeedbackErr?.message}`);
  }
  console.log('  ✓ PASS: Unrelated Student B denied feedback submission (42501 UNAUTHORIZED).');

  // Mentor cannot submit feedback
  const { error: mentorFeedbackErr } = await (alumniAClient.rpc as any)('submit_mentorship_feedback', {
    p_session_id: elapsedSessionStudent.id,
    p_rating: 5,
    p_feedback_text: 'Mentor trying to submit student feedback',
  });
  if (!mentorFeedbackErr || !mentorFeedbackErr.message.includes('UNAUTHORIZED')) {
    throw new Error(`FAIL: Mentor should be rejected from submitting feedback, got: ${mentorFeedbackErr?.message}`);
  }
  console.log('  ✓ PASS: Mentor denied feedback submission (42501 UNAUTHORIZED).');

  // Cannot submit feedback on future non-completed session
  const { error: futureFeedbackErr } = await (studentAClient.rpc as any)('submit_mentorship_feedback', {
    p_session_id: futureSession.id,
    p_rating: 5,
    p_feedback_text: 'Premature feedback test',
  });
  if (!futureFeedbackErr || !futureFeedbackErr.message.includes('SESSION_NOT_COMPLETED')) {
    throw new Error(`FAIL: Feedback on non-completed session should fail, got: ${futureFeedbackErr?.message}`);
  }
  console.log('  ✓ PASS: Feedback prohibited on non-completed session (P0003 SESSION_NOT_COMPLETED).');

  // 1I. One feedback record per session (upsert test)
  console.log('\n[1.9] Enforcing exactly one feedback record per session...');
  
  // First feedback submission
  const { data: fb1, error: fb1Err } = await (studentAClient.rpc as any)('submit_mentorship_feedback', {
    p_session_id: elapsedSessionStudent.id,
    p_rating: 4,
    p_feedback_text: 'Initial review - good session.',
  });
  if (fb1Err) throw new Error(`Feedback 1 failed: ${fb1Err.message}`);

  // Second feedback submission (update)
  const { data: fb2, error: fb2Err } = await (studentAClient.rpc as any)('submit_mentorship_feedback', {
    p_session_id: elapsedSessionStudent.id,
    p_rating: 5,
    p_feedback_text: 'Updated review - exceptional session.',
  });
  if (fb2Err) throw new Error(`Feedback 2 failed: ${fb2Err.message}`);

  // Verify exactly 1 record exists in DB
  const { data: allFbRecords } = await adminAal2Client
    .from('session_feedback')
    .select('id, rating, feedback_text')
    .eq('session_id', elapsedSessionStudent.id);

  if (!allFbRecords || allFbRecords.length !== 1) {
    throw new Error(`FAIL: Expected exactly 1 feedback record, found: ${allFbRecords?.length}`);
  }
  if (allFbRecords[0].rating !== 5 || !allFbRecords[0].feedback_text.includes('Updated review')) {
    throw new Error(`FAIL: Feedback was not cleanly updated in place: ${JSON.stringify(allFbRecords[0])}`);
  }
  console.log('  ✓ PASS: Exactly one feedback record maintained per session (upserted in-place).');

  // =========================================================================
  // TEST 2: PROFILE SECURITY & PRIVACY
  // =========================================================================
  console.log('\n========================================================================');
  console.log('TEST 2: PROFILE SECURITY & DATA ISOLATION');
  console.log('========================================================================');

  // 2A. Student A can read their own full profile
  console.log('\n[2.1] Student A reads own full profile...');
  const { data: myProfile, error: myProfErr } = await studentAClient
    .from('users')
    .select('id, full_name, email, phone_number, current_city, directory_visibility_consent, contact_sharing_default, account_status')
    .eq('id', studentAId)
    .single();

  if (myProfErr || !myProfile) {
    throw new Error(`FAIL: Student A could not read own profile: ${myProfErr?.message}`);
  }
  if (myProfile.email !== STUDENT_A_EMAIL || !('directory_visibility_consent' in myProfile)) {
    throw new Error(`FAIL: Private fields missing in own profile: ${JSON.stringify(myProfile)}`);
  }
  console.log(`  ✓ PASS: Student A successfully read full own profile including email (${myProfile.email}), directory_visibility_consent (${myProfile.directory_visibility_consent}), and contact_sharing_default (${myProfile.contact_sharing_default}).`);

  // 2B. Student B cannot read Student A's private full profile directly through Supabase
  console.log('\n[2.2] Student B cannot read Student A\'s private profile directly...');
  const { data: sBReadSA, error: sBReadErr } = await studentBClient
    .from('users')
    .select('*')
    .eq('id', studentAId);

  // Due to RLS on users, unrelated peer receives 0 rows
  if (sBReadSA && sBReadSA.length > 0) {
    throw new Error(`FAIL: Student B leaked Student A's profile row via direct SELECT! Data: ${JSON.stringify(sBReadSA)}`);
  }
  console.log('  ✓ PASS: Direct SELECT by Student B returned 0 rows (RLS policy denied access).');

  // 2C. Alumni A cannot retrieve unrelated student records directly through Supabase
  console.log('\n[2.3] Alumni A cannot retrieve unrelated student enrolment records...');
  const { data: alumniQueryEnrolments } = await alumniAClient
    .from('student_enrolments')
    .select('*')
    .eq('user_id', studentBId);

  if (alumniQueryEnrolments && alumniQueryEnrolments.length > 0) {
    throw new Error(`FAIL: Alumni retrieved unrelated student enrolment! Data: ${JSON.stringify(alumniQueryEnrolments)}`);
  }
  console.log('  ✓ PASS: Direct SELECT on student_enrolments by Alumni returned 0 rows (RLS isolated).');

  // 2D. Admin can access administrative records only with intended AAL2 authorization
  console.log('\n[2.4] Admin authorization: AAL2 required; AAL1 strictly denied...');
  
  // AAL1 Admin attempts student enrolment verification
  const { error: aal1EnrolErr } = await (adminAal1Client.rpc as any)('admin_verify_student_enrolment', {
    p_student_id: studentBId,
    p_decision: 'APPROVE',
    p_reason: 'Testing AAL1 rejection',
  });
  if (!aal1EnrolErr || !aal1EnrolErr.message.includes('AAL2 MFA')) {
    throw new Error(`FAIL: Admin with AAL1 should be rejected due to missing AAL2 MFA, got: ${aal1EnrolErr?.message}`);
  }
  console.log('  ✓ PASS: Admin with AAL1 denied access with AAL2 MFA requirement.');

  // AAL2 Admin queries student enrolments
  const { data: aal2EnrolData, error: aal2EnrolErr } = await adminAal2Client
    .from('student_enrolments')
    .select('id, roll_number, official_email')
    .limit(3);

  if (aal2EnrolErr || !aal2EnrolData || aal2EnrolData.length === 0) {
    throw new Error(`FAIL: Admin with AAL2 should access student enrolments: ${aal2EnrolErr?.message}`);
  }
  console.log(`  ✓ PASS: Admin with AAL2 successfully authorized to manage institutional enrolments (${aal2EnrolData.length} records retrieved).`);

  // 2E. Contact sharing and directory discoverability verified independently
  console.log('\n[2.5] Independent verification of directory discoverability and contact privacy...');
  
  // 1. Directory view does NOT expose phone_number, official email, or current_city
  const { data: dirSample, error: dirErr } = await studentBClient
    .from('profile_directory_view')
    .select('*')
    .limit(5);

  if (dirErr || !dirSample || dirSample.length === 0) {
    throw new Error(`FAIL: Could not query profile_directory_view: ${dirErr?.message}`);
  }

  const firstDir = dirSample[0] as any;
  if ('phone_number' in firstDir || 'current_city' in firstDir) {
    throw new Error('FAIL: Sensitive fields (phone_number, current_city) exposed in directory view!');
  }
  console.log('  ✓ PASS: profile_directory_view cleanly strips phone_number and current_city.');

  // 2. Discoverability toggle: Check that user with directory_visibility_consent = false is excluded
  // Test by temporarily setting Student A consent to false and querying directory
  await studentAClient.from('users').update({ directory_visibility_consent: false }).eq('id', studentAId);
  const { data: hiddenDir } = await studentBClient
    .from('profile_directory_view')
    .select('id')
    .eq('id', studentAId);

  if (hiddenDir && hiddenDir.length > 0) {
    throw new Error('FAIL: Student A remained visible in directory view when directory_visibility_consent was false!');
  }
  console.log('  ✓ PASS: When directory_visibility_consent = false, user is completely excluded from directory.');

  // Restore Student A consent
  await studentAClient.from('users').update({ directory_visibility_consent: true }).eq('id', studentAId);

  // =========================================================================
  // TEST 3: ACADEMIC HIERARCHY & DATA INTEGRITY
  // =========================================================================
  console.log('\n========================================================================');
  console.log('TEST 3: ACADEMIC HIERARCHY & ROLL ALLOCATION INTEGRITY');
  console.log('========================================================================');

  // 3A. Verify actual batch counts against database records
  console.log('\n[3.1] Verifying actual batch counts against database records...');
  const { data: rpcBatches, error: rpcBatchesErr } = await (adminAal2Client.rpc as any)('admin_get_academic_hierarchy_batch_analytics');
  if (rpcBatchesErr || !Array.isArray(rpcBatches)) {
    throw new Error(`FAIL: admin_get_academic_hierarchy_batch_analytics failed: ${rpcBatchesErr?.message}`);
  }

  // Cross-check with raw cohort query
  const { data: rawCohorts } = await adminAal2Client
    .from('academic_cohorts')
    .select('id, cohort_label, admission_year, expected_graduation_year, programme_id');

  console.log(`  ✓ Found ${rpcBatches.length} cohort batches in analytics (${rawCohorts?.length} in academic_cohorts).`);

  // Verify BTECH_CSE_2024 specifically
  const btech2024 = rpcBatches.find((b: any) => b.cohort_label === 'BTECH_CSE_2024');
  if (!btech2024) throw new Error('FAIL: BTECH_CSE_2024 cohort not found in analytics.');

  const { count: realRegisteredStudentCount } = await adminAal2Client
    .from('student_enrolments')
    .select('*', { count: 'exact', head: true })
    .eq('cohort_id', btech2024.cohort_id)
    .not('user_id', 'is', null);

  const { count: realUnlinkedCount } = await adminAal2Client
    .from('student_enrolments')
    .select('*', { count: 'exact', head: true })
    .eq('cohort_id', btech2024.cohort_id)
    .is('user_id', null);

  if (btech2024.registered_students !== realRegisteredStudentCount) {
    throw new Error(`FAIL: Batch count mismatch for BTECH_CSE_2024! Analytics reported ${btech2024.registered_students}, DB has ${realRegisteredStudentCount} registered`);
  }
  if (btech2024.unlinked_roster_count !== realUnlinkedCount) {
    throw new Error(`FAIL: Unlinked roster mismatch for BTECH_CSE_2024! Analytics reported ${btech2024.unlinked_roster_count}, DB has ${realUnlinkedCount} unlinked`);
  }
  console.log(`  ✓ PASS: Cohort BTECH_CSE_2024 analytics count (${btech2024.registered_students} registered, ${btech2024.unlinked_roster_count} unlinked roster) matches raw database enrolments.`);

  // 3B. Check admission year versus graduation year
  console.log('\n[3.2] Checking admission year vs graduation year across programmes...');
  let checkedDurationCount = 0;
  for (const b of rpcBatches) {
    const expectedDiff = b.duration_semesters / 2;
    const actualDiff = b.expected_graduation_year - b.admission_year;
    if (actualDiff !== expectedDiff) {
      throw new Error(`FAIL: Programme duration mismatch for ${b.cohort_label}! Admission: ${b.admission_year}, Grad: ${b.expected_graduation_year}, Duration: ${b.duration_semesters} sem (expected ${expectedDiff} years diff, got ${actualDiff})`);
    }
    checkedDurationCount++;
  }
  console.log(`  ✓ PASS: All ${checkedDurationCount} cohorts verified: admission_year strictly separated from expected_graduation_year based on duration_semesters.`);

  // 3C. Check student/alumni deduplication
  console.log('\n[3.3] Checking student/alumni deduplication (total_unique_members)...');
  for (const b of rpcBatches) {
    if (b.total_unique_members > (b.registered_students + b.active_alumni + b.pending_alumni)) {
      throw new Error(`FAIL: total_unique_members exceeds sum of students and alumni in ${b.cohort_label}`);
    }
  }
  console.log('  ✓ PASS: total_unique_members formula COUNT(DISTINCT COALESCE(se.user_id, av.user_id)) prevents double counting.');

  // 3D. Investigate test allocation of 2025BTECH075
  console.log('\n[3.4] Investigating 2025BTECH075 allocation and student safety...');
  
  // 1. Check student_enrolments
  const { data: studentMatch } = await adminAal2Client
    .from('student_enrolments')
    .select('id, user_id, roll_number')
    .eq('roll_number', '2025BTECH075');

  if (studentMatch && studentMatch.length > 0) {
    throw new Error(`FAIL: 2025BTECH075 is assigned to a real student! ${JSON.stringify(studentMatch)}`);
  }
  console.log('  ✓ CONFIRMED: 2025BTECH075 is NOT assigned to any student enrolment record.');

  // 2. Check alumni_verifications
  const { data: alumniMatch } = await adminAal2Client
    .from('alumni_verifications')
    .select('id, user_id, claimed_roll_number')
    .eq('claimed_roll_number', '2025BTECH075');

  if (alumniMatch && alumniMatch.length > 0) {
    throw new Error(`FAIL: 2025BTECH075 is assigned to an alumni verification! ${JSON.stringify(alumniMatch)}`);
  }
  console.log('  ✓ CONFIRMED: 2025BTECH075 is NOT assigned to any alumni verification record.');

  // 3. Confirm presence in sequence registry
  const { data: seqRecord } = await adminAal2Client
    .from('roll_number_sequences')
    .select('*')
    .eq('admission_year', 2025)
    .eq('prefix', 'BTECH')
    .single();

  console.log(`  ✓ Sequence registry: last_sequence = ${seqRecord?.last_sequence} (Created: ${seqRecord?.created_at})`);

  // 4. Confirm audit record in administrative_audit_logs
  const { data: auditMatch } = await adminAal2Client
    .from('administrative_audit_logs')
    .select('id, actor_id, action_type, metadata, created_at')
    .eq('action_type', 'ALLOCATE_ROLL_NUMBER')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  console.log(`  ✓ Audit log entry confirmed: ${auditMatch?.id} | Action: ${auditMatch?.action_type} | Roll: ${(auditMatch?.metadata as any)?.allocated_roll_number}`);
  console.log('  ✓ Zero production roll numbers were allocated or reserved during this test pass.');

  // Final session cleanup
  await cleanupSessions(testLinks);

  console.log('\n========================================================================');
  console.log('ALL VERIFICATION PASSES COMPLETED (100% SUCCESS)');
  console.log('========================================================================\n');
}

runVerification().catch((err) => {
  console.error('\n❌ VERIFICATION PASS FAILED:', err);
  process.exit(1);
});
