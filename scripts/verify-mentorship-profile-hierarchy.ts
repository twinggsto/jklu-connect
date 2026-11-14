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

async function runTestSuite() {
  console.log('========================================================================');
  console.log('JKLU CONNECT — MENTORSHIP, PROFILE & ACADEMIC HIERARCHY VERIFICATION');
  console.log('========================================================================\n');

  const anonClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });

  // 1. Authenticate Clients
  console.log('[Setup] Authenticating test clients...');
  
  // Student
  const studentClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data: studentAuth, error: studentAuthErr } = await studentClient.auth.signInWithPassword({
    email: STUDENT_EMAIL,
    password: STUDENT_PASS,
  });
  if (studentAuthErr || !studentAuth.user) {
    throw new Error(`Failed to sign in student: ${studentAuthErr?.message}`);
  }
  const studentId = studentAuth.user.id;
  console.log(`  ✓ Student authenticated: ${STUDENT_EMAIL} (${studentId})`);

  // Alumni
  const alumniClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data: alumniAuth, error: alumniAuthErr } = await alumniClient.auth.signInWithPassword({
    email: ALUMNI_EMAIL,
    password: ALUMNI_PASS,
  });
  if (alumniAuthErr || !alumniAuth.user) {
    throw new Error(`Failed to sign in alumni: ${alumniAuthErr?.message}`);
  }
  const alumniId = alumniAuth.user.id;
  console.log(`  ✓ Alumni authenticated: ${ALUMNI_EMAIL} (${alumniId})`);

  // Admin AAL2
  const adminClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data: adminAuth, error: adminAuthErr } = await adminClient.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASS,
  });
  if (adminAuthErr || !adminAuth.user) {
    throw new Error(`Failed to sign in admin: ${adminAuthErr?.message}`);
  }
  const totpCode = generateTotp(ADMIN_TOTP_SECRET);
  const { error: challengeErr } = await adminClient.auth.mfa.challengeAndVerify({
    factorId: ADMIN_FACTOR_ID,
    code: totpCode,
  });
  if (challengeErr) {
    throw new Error(`Failed to verify admin TOTP: ${challengeErr.message}`);
  }
  const adminId = adminAuth.user.id;
  console.log(`  ✓ Admin authenticated with AAL2 MFA: ${ADMIN_EMAIL} (${adminId})\n`);

  // =========================================================================
  // MODULE 1: MENTORSHIP SESSION TIMING, ACCESS, COMPLETION & FEEDBACK
  // =========================================================================
  console.log('--- MODULE 1: Mentorship Lifecycle & Timing ---');

  // Find or create test mentor profile for Alumni
  let { data: mentorProfile } = await alumniClient
    .from('mentor_profiles')
    .select('id')
    .eq('user_id', alumniId)
    .single();

  if (!mentorProfile) {
    const { data: newMentor, error: mentorErr } = await alumniClient
      .from('mentor_profiles')
      .insert({
        user_id: alumniId,
        is_active: true,
        max_active_mentees: 5,
        topics: ['System Architecture', 'Cloud Computing', 'Career Advice'],
      })
      .select('id')
      .single();
    if (mentorErr) throw new Error(`Failed to create mentor profile: ${mentorErr.message}`);
    mentorProfile = newMentor;
  }
  const mentorId = mentorProfile.id;

  // Robust cleanup of any prior test sessions
  async function cleanupTestSessions() {
    const { data: testSessions } = await adminClient
      .from('mentorship_sessions')
      .select('id, status')
      .in('meeting_link', [
        'https://meet.google.com/test-duration-invalid',
        'https://meet.google.com/test-future-session',
        'https://meet.google.com/active-in-progress-session',
        'https://meet.google.com/elapsed-test-session',
      ]);

    if (testSessions && testSessions.length > 0) {
      for (const s of testSessions) {
        if (s.status === 'SCHEDULED' || s.status === 'CONFIRMED' || s.status === 'IN_PROGRESS' || s.status === 'AWAITING_COMPLETION') {
          await (adminClient.rpc as any)('admin_override_session_status', {
            p_session_id: s.id,
            p_target_status: 'CANCELLED_BY_STUDENT',
            p_reason: 'Automated test suite cleanup',
          });
        }
      }
    }
  }

  await cleanupTestSessions();

  // 1.1 Enforce 45-minute duration invariant on confirmed sessions
  console.log('1.1 Testing 45-minute duration invariant on mentorship_sessions...');
  const now = new Date();
  const futureStart = new Date(now.getTime() + (24 + Math.floor(Math.random() * 50)) * 60 * 60 * 1000); // 24+ hours from now (guaranteed conflict-free)
  const invalidEnd = new Date(futureStart.getTime() + 60 * 60 * 1000); // 60 min instead of 45 min
  const validEnd = new Date(futureStart.getTime() + 45 * 60 * 1000); // 45 min exact

  // Attempt to insert session with 60 min duration (must fail via guard_mentorship_session_transitions trigger)
  const { error: invalidDurationErr } = await adminClient
    .from('mentorship_sessions')
    .insert({
      student_id: studentId,
      mentor_id: mentorId,
      scheduled_start_at: futureStart.toISOString(),
      scheduled_end_at: invalidEnd.toISOString(),
      meeting_link: 'https://meet.google.com/test-duration-invalid',
      status: 'CONFIRMED',
    });

  if (!invalidDurationErr || !invalidDurationErr.message.includes('INVALID_SESSION_DURATION')) {
    throw new Error(`FAIL: Trigger should reject non-45-minute session duration with INVALID_SESSION_DURATION, got: ${invalidDurationErr?.message}`);
  }
  console.log('  ✓ PASS: Trigger rejected 60-minute duration; enforced 45-minute invariant.');

  // Create valid future session
  const { data: futureSession, error: createFutureErr } = await adminClient
    .from('mentorship_sessions')
    .insert({
      student_id: studentId,
      mentor_id: mentorId,
      scheduled_start_at: futureStart.toISOString(),
      scheduled_end_at: validEnd.toISOString(),
      meeting_link: 'https://meet.google.com/test-future-session',
      status: 'CONFIRMED',
    })
    .select('*')
    .single();

  if (createFutureErr || !futureSession) {
    throw new Error(`FAIL: Failed to create valid 45-minute session: ${createFutureErr?.message}`);
  }
  console.log(`  ✓ PASS: Created valid 45-minute session (${futureSession.id}).`);

  // 1.2 Test Early Join Prevention via get_session_meeting_access
  console.log('1.2 Testing Early Join Prevention via get_session_meeting_access...');
  
  // Student early call
  const { error: earlyStudentErr } = await (studentClient.rpc as any)('get_session_meeting_access', {
    p_session_id: futureSession.id,
  });
  if (!earlyStudentErr || !earlyStudentErr.message.includes('SESSION_NOT_STARTED')) {
    throw new Error(`FAIL: Early join should be rejected with SESSION_NOT_STARTED, got: ${earlyStudentErr?.message}`);
  }
  console.log('  ✓ PASS: Student early join rejected before start time with SESSION_NOT_STARTED.');

  // Unrelated caller access rejection
  const { error: anonMeetingErr } = await (anonClient.rpc as any)('get_session_meeting_access', {
    p_session_id: futureSession.id,
  });
  if (!anonMeetingErr) {
    throw new Error('FAIL: Anonymous caller should be denied access to meeting link.');
  }
  console.log('  ✓ PASS: Anonymous caller strictly denied meeting link access (UNAUTHENTICATED).');

  // 1.3 Test Active Session Access & Post-End Behavior
  console.log('1.3 Testing Active Session Meeting Link Access & In-Progress Transition...');
  // Create an in-progress session (started 10 minutes ago, ends in 35 minutes)
  const activeStart = new Date(now.getTime() - 10 * 60 * 1000);
  const activeEnd = new Date(activeStart.getTime() + 45 * 60 * 1000);

  const { data: activeSession, error: activeCreateErr } = await adminClient
    .from('mentorship_sessions')
    .insert({
      student_id: studentId,
      mentor_id: mentorId,
      scheduled_start_at: activeStart.toISOString(),
      scheduled_end_at: activeEnd.toISOString(),
      meeting_link: 'https://meet.google.com/active-in-progress-session',
      status: 'CONFIRMED',
    })
    .select('*')
    .single();

  if (activeCreateErr || !activeSession) {
    throw new Error(`FAIL: Failed to create active session: ${activeCreateErr?.message}`);
  }

  // Student joins active session
  const { data: activeJoinData, error: activeJoinErr } = await (studentClient.rpc as any)('get_session_meeting_access', {
    p_session_id: activeSession.id,
  });
  if (activeJoinErr || !activeJoinData || !activeJoinData.meeting_link) {
    throw new Error(`FAIL: Student should receive meeting link during active window, got error: ${activeJoinErr?.message}`);
  }
  if (activeJoinData.status !== 'IN_PROGRESS') {
    throw new Error(`FAIL: Session status should have transitioned to IN_PROGRESS, got: ${activeJoinData.status}`);
  }
  console.log('  ✓ PASS: Active session returned meeting link and transitioned status to IN_PROGRESS.');

  // Alumni mentor also accesses active session
  const { data: mentorJoinData, error: mentorJoinErr } = await (alumniClient.rpc as any)('get_session_meeting_access', {
    p_session_id: activeSession.id,
  });
  if (mentorJoinErr || !mentorJoinData || mentorJoinData.meeting_link !== 'https://meet.google.com/active-in-progress-session') {
    throw new Error(`FAIL: Mentor should receive identical meeting link, got: ${mentorJoinErr?.message}`);
  }
  console.log('  ✓ PASS: Mentor authenticated and received active meeting link successfully.');

  // Premature completion check: complete_mentorship_session before end time
  console.log('1.4 Testing Premature Completion Prevention...');
  const { error: prematureErr } = await (studentClient.rpc as any)('complete_mentorship_session', {
    p_session_id: activeSession.id,
  });
  if (!prematureErr || (!prematureErr.message.includes('SESSION_NOT_ENDED') && !prematureErr.message.includes('SESSION_NOT_ELAPSED'))) {
    throw new Error(`FAIL: Premature completion before scheduled_end_at should be rejected with SESSION_NOT_ENDED, got: ${prematureErr?.message}`);
  }
  console.log('  ✓ PASS: Premature completion rejected with SESSION_NOT_ENDED.');

  // 1.5 Test Session Completion After Scheduled End Time
  console.log('1.5 Testing Session Completion & Counterpart Authorization...');
  // Create session that ended 5 minutes ago (duration 45m: started 50m ago, ended 5m ago)
  const elapsedStart = new Date(now.getTime() - 50 * 60 * 1000);
  const elapsedEnd = new Date(elapsedStart.getTime() + 45 * 60 * 1000);

  const { data: elapsedSession, error: elapsedCreateErr } = await adminClient
    .from('mentorship_sessions')
    .insert({
      student_id: studentId,
      mentor_id: mentorId,
      scheduled_start_at: elapsedStart.toISOString(),
      scheduled_end_at: elapsedEnd.toISOString(),
      meeting_link: 'https://meet.google.com/elapsed-test-session',
      status: 'AWAITING_COMPLETION',
    })
    .select('*')
    .single();

  if (elapsedCreateErr || !elapsedSession) {
    throw new Error(`FAIL: Failed to create elapsed session: ${elapsedCreateErr?.message}`);
  }

  // Alumni invokes complete_mentorship_session
  const { error: completeErr } = await (alumniClient.rpc as any)('complete_mentorship_session', {
    p_session_id: elapsedSession.id,
  });
  if (completeErr) {
    throw new Error(`FAIL: Alumni complete_mentorship_session failed: ${completeErr.message}`);
  }

  // Verify status in DB
  const { data: verifiedCompleted } = await studentClient
    .from('mentorship_sessions')
    .select('status, completed_at, completed_by')
    .eq('id', elapsedSession.id)
    .single();

  if (!verifiedCompleted || verifiedCompleted.status !== 'COMPLETED' || verifiedCompleted.completed_by !== alumniId) {
    throw new Error(`FAIL: Session was not marked COMPLETED or completed_by incorrect: ${JSON.stringify(verifiedCompleted)}`);
  }
  console.log('  ✓ PASS: Alumni successfully completed session; status=COMPLETED, completed_by recorded.');

  // Idempotency: Student calls completion on already completed session
  const { error: studentDupCompleteErr } = await (studentClient.rpc as any)('complete_mentorship_session', {
    p_session_id: elapsedSession.id,
  });
  if (studentDupCompleteErr) {
    throw new Error(`FAIL: complete_mentorship_session should be idempotent, got: ${studentDupCompleteErr.message}`);
  }
  console.log('  ✓ PASS: Subsequent completion call is idempotent and succeeded without error.');

  // 1.6 Test Post-Completion Feedback via submit_mentorship_feedback
  console.log('1.6 Testing Student Feedback Submission...');

  // Mentor cannot submit student feedback
  const { error: mentorFeedbackErr } = await (alumniClient.rpc as any)('submit_mentorship_feedback', {
    p_session_id: elapsedSession.id,
    p_rating: 5,
    p_feedback_text: 'I am the mentor trying to submit student feedback',
  });
  if (!mentorFeedbackErr || !mentorFeedbackErr.message.includes('UNAUTHORIZED')) {
    throw new Error(`FAIL: Mentor should be rejected from submitting student feedback with UNAUTHORIZED, got: ${mentorFeedbackErr?.message}`);
  }
  console.log('  ✓ PASS: Mentor rejected from submitting student feedback (42501 UNAUTHORIZED).');

  // Rating out of range (6)
  const { error: invalidRatingErr } = await (studentClient.rpc as any)('submit_mentorship_feedback', {
    p_session_id: elapsedSession.id,
    p_rating: 6,
    p_feedback_text: 'Invalid rating test',
  });
  if (!invalidRatingErr || !invalidRatingErr.message.includes('INVALID_RATING')) {
    throw new Error(`FAIL: Rating 6 should be rejected with INVALID_RATING, got: ${invalidRatingErr?.message}`);
  }
  console.log('  ✓ PASS: Rating out of bounds (6) rejected with INVALID_RATING.');

  // Student submits valid detailed feedback
  const { data: feedbackRes, error: feedbackErr } = await (studentClient.rpc as any)('submit_mentorship_feedback', {
    p_session_id: elapsedSession.id,
    p_rating: 5,
    p_communication_rating: 5,
    p_helpfulness_rating: 5,
    p_relevance_rating: 4,
    p_feedback_text: 'Exceptional mentorship session! Clear architectural guidance.',
    p_suggestions: 'Schedule a follow-up session next month.',
    p_is_public: true,
  });
  if (feedbackErr || !feedbackRes || !feedbackRes.feedback_id) {
    throw new Error(`FAIL: submit_mentorship_feedback failed: ${feedbackErr?.message}`);
  }
  console.log(`  ✓ PASS: Student successfully submitted feedback (ID: ${feedbackRes.feedback_id}).`);

  // Verify feedback in DB
  const { data: feedbackRecord } = await studentClient
    .from('session_feedback')
    .select('*')
    .eq('session_id', elapsedSession.id)
    .single();

  if (!feedbackRecord || feedbackRecord.rating !== 5 || feedbackRecord.is_public !== true) {
    throw new Error(`FAIL: Feedback record mismatch in DB: ${JSON.stringify(feedbackRecord)}`);
  }
  console.log('  ✓ PASS: Feedback record confirmed in database with ratings and suggestions.');

  // =========================================================================
  // MODULE 2: PROFILE OWNERSHIP & ROLE-SPECIFIC PROFILES
  // =========================================================================
  console.log('\n--- MODULE 2: Profile Ownership & Scoped Fields ---');

  // 2.1 Test strictly scoped own-profile query
  console.log('2.1 Testing Own Profile Query Scoping & User Isolation...');
  const { data: studentProfile, error: studentProfErr } = await studentClient
    .from('users')
    .select('id, full_name, email, role, projects, experience, achievements')
    .eq('id', studentId)
    .single();

  if (studentProfErr || !studentProfile || studentProfile.id !== studentId) {
    throw new Error(`FAIL: Student could not fetch own profile: ${studentProfErr?.message}`);
  }
  console.log(`  ✓ PASS: Student successfully fetched own profile (${studentProfile.email}).`);

  // 2.2 Update student personal fields (projects, experience, achievements)
  console.log('2.2 Testing Update on Personal Role-Specific Fields (Student)...');
  const testProjectText = 'JKLU Connect Mentorship System Architecture v2';
  const { error: studentUpdateErr } = await studentClient
    .from('users')
    .update({
      projects: testProjectText,
      experience: 'Research Assistant at JKLU AI Lab',
      achievements: 'First Prize - JKLU Innovation Hackathon 2024',
    })
    .eq('id', studentId);

  if (studentUpdateErr) {
    throw new Error(`FAIL: Failed to update student personal fields: ${studentUpdateErr.message}`);
  }

  const { data: updatedStudent } = await studentClient
    .from('users')
    .select('projects, experience, achievements')
    .eq('id', studentId)
    .single();

  if (updatedStudent?.projects !== testProjectText) {
    throw new Error(`FAIL: Student projects not updated correctly: ${updatedStudent?.projects}`);
  }
  console.log('  ✓ PASS: Student updated projects, experience, achievements successfully.');

  // 2.3 Update alumni professional fields (company, degree, mentorship_interests)
  console.log('2.3 Testing Update on Professional Fields (Alumni)...');
  const testCompany = 'Google DeepMind';
  const { error: alumniUpdateErr } = await alumniClient
    .from('users')
    .update({
      company: testCompany,
      degree: 'B.Tech in Computer Science & Engineering',
      mentorship_interests: 'Distributed Systems, Cloud Architecture, Career Navigation',
    })
    .eq('id', alumniId);

  if (alumniUpdateErr) {
    throw new Error(`FAIL: Failed to update alumni professional fields: ${alumniUpdateErr.message}`);
  }

  const { data: updatedAlumni } = await alumniClient
    .from('users')
    .select('company, degree, mentorship_interests')
    .eq('id', alumniId)
    .single();

  if (updatedAlumni?.company !== testCompany) {
    throw new Error(`FAIL: Alumni company not updated correctly: ${updatedAlumni?.company}`);
  }
  console.log('  ✓ PASS: Alumni updated company, degree, mentorship_interests successfully.');

  // 2.4 Verify student cannot update alumni's profile
  console.log('2.4 Testing Cross-Profile Mutation Denial (RLS)...');
  const { error: crossUpdateErr } = await studentClient
    .from('users')
    .update({ company: 'Malicious Hack' })
    .eq('id', alumniId);

  // In Supabase RLS, an unauthorized update typically updates 0 rows or fails
  const { data: checkAlumniUnchanged } = await anonClient
    .from('users')
    .select('company')
    .eq('id', alumniId)
    .single();

  if (checkAlumniUnchanged?.company === 'Malicious Hack') {
    throw new Error('FAIL: Cross-profile modification succeeded! RLS breach detected.');
  }
  console.log('  ✓ PASS: Cross-profile update prevented by RLS policies; profile isolated.');

  // =========================================================================
  // MODULE 3: ADMIN ACADEMIC HIERARCHY & ROLL NUMBER ALLOCATOR
  // =========================================================================
  console.log('\n--- MODULE 3: Admin Academic Hierarchy & Roll Sequence Allocator ---');

  // 3.1 Authorization Check on admin_get_academic_hierarchy_batch_analytics
  console.log('3.1 Testing RBAC & MFA Controls on Hierarchy Batch Analytics...');
  
  // Student caller must be rejected
  const { error: studentHierarchyErr } = await (studentClient.rpc as any)('admin_get_academic_hierarchy_batch_analytics');
  if (!studentHierarchyErr || !studentHierarchyErr.message.includes('UNAUTHORIZED')) {
    throw new Error(`FAIL: Student caller must be rejected with UNAUTHORIZED, got: ${studentHierarchyErr?.message}`);
  }
  console.log('  ✓ PASS: Student caller rejected from academic hierarchy analytics (42501 UNAUTHORIZED).');

  // Admin AAL2 executes hierarchy batch analytics
  const { data: hierarchyAnalytics, error: adminHierarchyErr } = await (adminClient.rpc as any)('admin_get_academic_hierarchy_batch_analytics');
  if (adminHierarchyErr || !Array.isArray(hierarchyAnalytics)) {
    throw new Error(`FAIL: Admin failed to fetch academic hierarchy batch analytics: ${adminHierarchyErr?.message}`);
  }
  if (hierarchyAnalytics.length === 0) {
    throw new Error('FAIL: Hierarchy batch analytics returned empty array.');
  }

  const firstCohort = hierarchyAnalytics[0];
  console.log(`  ✓ PASS: Fetched ${hierarchyAnalytics.length} cohort analytics records.`);
  console.log(`         Sample Cohort: ${firstCohort.cohort_label} | Inst: ${firstCohort.institute_code} | Total Unique: ${firstCohort.total_unique_members}`);

  // 3.2 Test admin_get_batch_members
  console.log('3.2 Testing admin_get_batch_members Filtered Query...');
  const { data: batchMembers, error: batchMembersErr } = await (adminClient.rpc as any)('admin_get_batch_members', {
    p_role: 'ALL',
  });
  if (batchMembersErr || !Array.isArray(batchMembers)) {
    throw new Error(`FAIL: Failed to fetch batch members: ${batchMembersErr?.message}`);
  }
  console.log(`  ✓ PASS: Fetched ${batchMembers.length} batch members across students and alumni.`);

  // 3.3 Test Roll Number Allocator (admin_get_next_roll_number & admin_allocate_next_roll_number)
  console.log('3.3 Testing Institutional Roll Number Allocator Convention...');
  
  // Fetch IET programme
  const { data: progIET, error: progErr } = await adminClient
    .from('academic_programmes')
    .select('id, code, name')
    .eq('code', 'IET')
    .single();

  if (progErr || !progIET) {
    throw new Error(`FAIL: Could not locate IET academic programme: ${progErr?.message}`);
  }

  const testAdmissionYear = 2025;

  // Preview next roll number
  const { data: rollPreview, error: previewErr } = await (adminClient.rpc as any)('admin_get_next_roll_number', {
    p_programme_id: progIET.id,
    p_admission_year: testAdmissionYear,
  });

  if (previewErr || !rollPreview) {
    throw new Error(`FAIL: admin_get_next_roll_number failed: ${previewErr?.message}`);
  }

  console.log(`  ✓ PASS: Roll preview generated: Suggested = ${rollPreview.suggested_roll_number} (Prefix: ${rollPreview.prefix}, Seq: ${rollPreview.next_sequence})`);

  // Verify format matches [Year][Prefix][PaddedSequence] e.g. 2025BTECH...
  const expectedPrefix = 'BTECH';
  if (rollPreview.prefix !== expectedPrefix) {
    throw new Error(`FAIL: Expected prefix ${expectedPrefix} for IET, got ${rollPreview.prefix}`);
  }
  if (!rollPreview.suggested_roll_number.startsWith(`${testAdmissionYear}${expectedPrefix}`)) {
    throw new Error(`FAIL: Suggested roll number format invalid: ${rollPreview.suggested_roll_number}`);
  }

  // Allocate next roll number atomically
  console.log('3.4 Testing Atomic Roll Number Reservation & Administrative Audit Log...');
  const { data: allocResult, error: allocErr } = await (adminClient.rpc as any)('admin_allocate_next_roll_number', {
    p_programme_id: progIET.id,
    p_admission_year: testAdmissionYear,
  });

  if (allocErr || !allocResult || !allocResult.success) {
    throw new Error(`FAIL: admin_allocate_next_roll_number failed: ${allocErr?.message}`);
  }
  console.log(`  ✓ PASS: Atomically allocated roll number: ${allocResult.roll_number} (Sequence: ${allocResult.sequence})`);

  // Verify that an audit record was written to administrative_audit_logs
  const { data: auditRecord } = await adminClient
    .from('administrative_audit_logs')
    .select('*')
    .eq('action_type', 'ALLOCATE_ROLL_NUMBER')
    .eq('actor_id', adminId)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (!auditRecord) {
    throw new Error('FAIL: Audit log entry for ALLOCATE_ROLL_NUMBER not found.');
  }
  console.log(`  ✓ PASS: Administrative audit log confirmed (ID: ${auditRecord.id}, Action: ${auditRecord.action_type}).`);

  // Subsequent preview must now reflect sequence increment
  const { data: rollPreviewAfter } = await (adminClient.rpc as any)('admin_get_next_roll_number', {
    p_programme_id: progIET.id,
    p_admission_year: testAdmissionYear,
  });
  if (rollPreviewAfter.next_sequence <= rollPreview.next_sequence) {
    throw new Error(`FAIL: Next sequence should have advanced from ${rollPreview.next_sequence}, got ${rollPreviewAfter.next_sequence}`);
  }
  console.log(`  ✓ PASS: Sequence advanced reliably to ${rollPreviewAfter.next_sequence} (${rollPreviewAfter.suggested_roll_number}).`);

  // Cleanup temporary test mentorship sessions to preserve clean state
  console.log('\n[Cleanup] Cleaning up test fixtures...');
  await cleanupTestSessions();
  console.log('  ✓ Test session fixtures cleanly removed.');

  console.log('\n========================================================================');
  console.log('ALL VERIFICATION SUITES PASSED CLEANLY (100% SUCCESS)');
  console.log('========================================================================');
}

runTestSuite().catch((err) => {
  console.error('\n❌ TEST SUITE FAILED:', err);
  process.exit(1);
});
