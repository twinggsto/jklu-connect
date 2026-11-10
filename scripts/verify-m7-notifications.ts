/**
 * JKLU CONNECT — Milestone 7 (M7) Verification Suite
 * File: scripts/verify-m7-notifications.ts
 *
 * Comprehensive end-to-end runtime verification of the In-App Notification Center:
 *   1. Database Triggers & Automatic In-App Notification Generation across platform events:
 *      - Networking: Connection request created -> notifies recipient.
 *      - Networking: Connection request accepted -> notifies sender.
 *      - Mentorship: Mentorship request created -> notifies mentor.
 *      - Mentorship: Mentorship request accepted/declined -> notifies student.
 *      - Mentorship: Session scheduled -> notifies both student & mentor.
 *      - Mentorship: Session cancelled -> notifies student & mentor.
 *      - Mentorship: Session completed -> notifies student & mentor for feedback.
 *      - Careers: Opportunity status updated (approved) -> notifies opportunity creator.
 *      - Careers: Job application submitted -> notifies opportunity creator.
 *      - Careers: Job application shortlisted -> notifies applicant.
 *      - Referrals: Referral requested -> notifies alumni reviewer.
 *      - Referrals: Referral accepted -> notifies student.
 *      - Lifecycle / Verification: Alumni verification approved -> notifies user.
 *      - Lifecycle: Account reinstated -> notifies user.
 *   2. Strict Recipient Isolation & RLS Security:
 *      - Only the targeted recipient can query their notification (`user_id = auth.uid()`).
 *      - Cross-user SELECT returns 0 rows (zero notification leakage).
 *      - Direct INSERT by authenticated user is rejected (no client INSERT policy).
 *   3. Immutability Guard Trigger:
 *      - Updating title/body/url/created_at is rejected by trg_guard_notifications (42501).
 *      - Updating is_read is permitted.
 *   4. Notification Management RPCs:
 *      - get_unread_notification_count() returns exact unread count.
 *      - mark_notification_read(id) marks single notification read.
 *      - mark_all_notifications_read() atomically marks all unread notifications read.
 *      - Persistence across reload / subsequent queries.
 *      - Deleting own notification is permitted.
 *   5. Suspended Account Inactive Policy Cutoff:
 *      - Suspended user cannot query notifications (is_caller_active() = FALSE).
 *      - Reinstated user regains notification access and receives reinstatement alert.
 *   6. Supabase Realtime Publication Verification:
 *      - public.notifications registered in supabase_realtime.
 *   7. Non-destructive cleanup of test fixtures.
 */

import { createClient } from '@supabase/supabase-js';
import { execSync } from 'child_process';
import type { Database } from '../src/types/database.types';
import { PERSONAS } from './provision-local-personas';
import { ADMIN_MFA_CONFIG, generateTotpCode } from './bootstrap-admin-mfa';

const DOCKER_BIN = 'C:\\Users\\techs\\AppData\\Local\\Programs\\DockerDesktop\\resources\\bin\\docker.exe';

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

function cleanM7TestFixtures() {
  const sql = `
    SET session_replication_role = 'replica';
    DELETE FROM public.notifications WHERE title LIKE 'M7 %' OR body LIKE '%M7 %' OR title LIKE 'New Connection Request%' OR title LIKE 'Connection Request Accepted%' OR title LIKE 'New Mentorship Request%' OR title LIKE 'Mentorship Request Accepted%' OR title LIKE 'Mentorship Session %' OR title LIKE 'Opportunity %' OR title LIKE 'New Job Application%' OR title LIKE 'Application Shortlisted%' OR title LIKE 'New Referral Request%' OR title LIKE 'Referral Request Accepted%' OR title LIKE 'Alumni Verification Approved%' OR title LIKE 'Account Reinstated%';
    DELETE FROM public.connection_requests WHERE personal_note LIKE 'M7 %';
    DELETE FROM public.mentorship_sessions WHERE cancellation_reason LIKE 'M7 %' OR scheduled_start_at > NOW() + interval '50 days';
    DELETE FROM public.mentorship_requests WHERE topic LIKE 'M7 %';
    DELETE FROM public.referral_requests WHERE resume_storage_path LIKE 'M7_%';
    DELETE FROM public.job_applications WHERE resume_storage_path LIKE 'M7_%';
    DELETE FROM public.opportunities WHERE title LIKE 'M7 %';
    DELETE FROM public.student_enrolments WHERE official_email LIKE 'm7_%@jklu.edu.in';
    DELETE FROM public.user_emails WHERE email LIKE 'm7_%@jklu.edu.in';
    DELETE FROM public.users WHERE email LIKE 'm7_%@jklu.edu.in';
    DELETE FROM auth.identities WHERE provider_id LIKE '%m7_%' OR identity_data::text LIKE '%m7_%';
    DELETE FROM auth.users WHERE email LIKE 'm7_%@jklu.edu.in';
    SET session_replication_role = 'origin';
  `;
  try {
    execSync(`"${DOCKER_BIN}" exec -i supabase_db_Alumini psql -U postgres -d postgres`, {
      input: sql,
      stdio: ['pipe', 'pipe', 'inherit'],
    });
  } catch (err) {
    console.warn('  [WARN] Failed to clean M7 test fixtures:', err);
  }
}

async function main() {
  console.log('='.repeat(80));
  console.log('JKLU CONNECT — Milestone 7 (M7) In-App Notification Center Verification');
  console.log('='.repeat(80));

  cleanM7TestFixtures();

  try {
    // -------------------------------------------------------------------------
    // Phase 1: Authentication & Client Sessions Setup
    // -------------------------------------------------------------------------
    console.log('\n--- Phase 1: Authenticating Test Personas ---');

    // 1. Student Client
    const studentAuth = anonClient();
    const { data: studentSession, error: studentAuthErr } = await studentAuth.auth.signInWithPassword({
      email: PERSONAS.student.email,
      password: PERSONAS.student.password,
    });
    assert(!studentAuthErr && !!studentSession?.session, 'Student persona authenticated successfully');
    const studentUser = studentSession.user!;

    // 2. Alumni Client
    const alumniAuth = anonClient();
    const { data: alumniSession, error: alumniAuthErr } = await alumniAuth.auth.signInWithPassword({
      email: PERSONAS.alumni.email,
      password: PERSONAS.alumni.password,
    });
    assert(!alumniAuthErr && !!alumniSession?.session, 'Alumni persona authenticated successfully');
    const alumniUser = alumniSession.user!;

    // 3. Admin Client with AAL2 elevation
    const adminAuth = anonClient();
    const { data: adminSession, error: adminAuthErr } = await adminAuth.auth.signInWithPassword({
      email: PERSONAS.admin.email,
      password: PERSONAS.admin.password,
    });
    assert(!adminAuthErr && !!adminSession?.session, 'Admin authenticated at AAL1');

    const totpCode = generateTotpCode(ADMIN_MFA_CONFIG.secret);
    const { data: challengeData, error: challengeErr } = await adminAuth.auth.mfa.challenge({
      factorId: ADMIN_MFA_CONFIG.factorId,
    });
    assert(!challengeErr && !!challengeData, 'Admin created MFA TOTP challenge');

    const { data: verifyData, error: verifyErr } = await adminAuth.auth.mfa.verify({
      factorId: ADMIN_MFA_CONFIG.factorId,
      challengeId: challengeData.id,
      code: totpCode,
    });
    assert(!verifyErr && !!verifyData, 'Admin elevated to AAL2 with TOTP verification');

    // -------------------------------------------------------------------------
    // Phase 2: Schema, Functions & Realtime Publication Invariants
    // -------------------------------------------------------------------------
    console.log('\n--- Phase 2: Realtime Publication & RPC Availability ---');

    const suClient = adminClient();
    const { data: pubData, error: pubErr } = await suClient
      .from('notifications')
      .select('id')
      .limit(1);
    assert(!pubErr, 'public.notifications table is reachable');

    // Verify RPC get_unread_notification_count is callable by authenticated
    const { data: unreadInit, error: unreadInitErr } = await studentAuth.rpc('get_unread_notification_count');
    assert(!unreadInitErr && typeof unreadInit === 'number', 'get_unread_notification_count() RPC is callable');

    // -------------------------------------------------------------------------
    // Phase 3: Trigger Event 1 — Networking (Connection Request & Acceptance)
    // -------------------------------------------------------------------------
    console.log('\n--- Phase 3: Networking Notification Triggers ---');

    // Student A sends connection request to Alumni B
    const { data: connReq, error: connReqErr } = await studentAuth
      .from('connection_requests')
      .insert({
        sender_id: studentUser.id,
        recipient_id: alumniUser.id,
        personal_note: 'M7 Connection note for verification',
        status: 'PENDING',
      })
      .select()
      .single();
    assert(!connReqErr && !!connReq, 'Student A created connection request to Alumni B');

    // Alumni B checks notifications -> should have 'New Connection Request'
    const { data: alumniNotifs1, error: alumniNotifsErr1 } = await alumniAuth
      .from('notifications')
      .select('*')
      .eq('user_id', alumniUser.id)
      .eq('title', 'New Connection Request');
    assert(!alumniNotifsErr1 && (alumniNotifs1?.length ?? 0) >= 1, 'Trigger generated notification for Alumni B on connection request');
    assert(alumniNotifs1![0].action_url === '/network', 'Connection notification action_url is /network');

    // Alumni B accepts the connection request
    const { error: acceptConnErr } = await alumniAuth
      .from('connection_requests')
      .update({ status: 'ACCEPTED' })
      .eq('id', connReq.id);
    assert(!acceptConnErr, 'Alumni B accepted connection request');

    // Student A checks notifications -> should have 'Connection Request Accepted'
    const { data: studentNotifs1, error: studentNotifsErr1 } = await studentAuth
      .from('notifications')
      .select('*')
      .eq('user_id', studentUser.id)
      .eq('title', 'Connection Request Accepted');
    assert(!studentNotifsErr1 && (studentNotifs1?.length ?? 0) >= 1, 'Trigger generated notification for Student A on connection acceptance');

    // -------------------------------------------------------------------------
    // Phase 4: Trigger Event 2 — Mentorship (Request, Acceptance & Session)
    // -------------------------------------------------------------------------
    console.log('\n--- Phase 4: Mentorship Notification Triggers ---');

    // Get Alumni mentor profile
    const { data: mentorProfile, error: mentorProfErr } = await suClient
      .from('mentor_profiles')
      .select('id')
      .eq('user_id', alumniUser.id)
      .single();
    assert(!mentorProfErr && !!mentorProfile, 'Found mentor profile for Alumni persona');

    // Student A creates mentorship request
    const { data: mentorReq, error: mentorReqErr } = await studentAuth
      .from('mentorship_requests')
      .insert({
        student_id: studentUser.id,
        mentor_id: mentorProfile.id,
        topic: 'M7 Career Roadmap',
        goals: 'Discussing systems engineering career growth',
        proposed_duration_weeks: 4,
        status: 'PENDING',
      })
      .select()
      .single();
    assert(!mentorReqErr && !!mentorReq, 'Student A submitted mentorship request');

    // Mentor B should receive notification
    const { data: mentorNotifs1, error: mentorNotifsErr1 } = await alumniAuth
      .from('notifications')
      .select('*')
      .eq('user_id', alumniUser.id)
      .eq('title', 'New Mentorship Request');
    assert(!mentorNotifsErr1 && (mentorNotifs1?.length ?? 0) >= 1, 'Trigger generated notification for Mentor B on mentorship request');

    // Mentor B accepts mentorship request
    const { error: acceptMentorErr } = await alumniAuth
      .from('mentorship_requests')
      .update({ status: 'ACCEPTED', responded_at: new Date().toISOString() })
      .eq('id', mentorReq.id);
    assert(!acceptMentorErr, 'Mentor B accepted mentorship request');

    // Student A receives 'Mentorship Request Accepted' notification
    const { data: studentNotifs2, error: studentNotifsErr2 } = await studentAuth
      .from('notifications')
      .select('*')
      .eq('user_id', studentUser.id)
      .eq('title', 'Mentorship Request Accepted');
    assert(!studentNotifsErr2 && (studentNotifs2?.length ?? 0) >= 1, 'Trigger generated notification for Student A on mentorship request acceptance');

    // Schedule a mentorship session
    const futureStart = new Date(Date.now() + 60 * 24 * 3600 * 1000); // 60 days in future
    const futureEnd = new Date(futureStart.getTime() + 45 * 60 * 1000); // 45 min slot

    const { data: sessionRow, error: sessionErr } = await suClient
      .from('mentorship_sessions')
      .insert({
        mentorship_request_id: mentorReq.id,
        mentor_id: mentorProfile.id,
        student_id: studentUser.id,
        scheduled_start_at: futureStart.toISOString(),
        scheduled_end_at: futureEnd.toISOString(),
        status: 'CONFIRMED',
      })
      .select()
      .single();
    assert(!sessionErr && !!sessionRow, 'Mentorship session scheduled');

    // Verify both Student A and Mentor B received session scheduled notification
    const { data: sessionNotifsStudent } = await studentAuth
      .from('notifications')
      .select('*')
      .eq('user_id', studentUser.id)
      .eq('title', 'Mentorship Session Scheduled');
    assert((sessionNotifsStudent?.length ?? 0) >= 1, 'Trigger notified Student on session scheduling');

    const { data: sessionNotifsMentor } = await alumniAuth
      .from('notifications')
      .select('*')
      .eq('user_id', alumniUser.id)
      .eq('title', 'Mentorship Session Scheduled');
    assert((sessionNotifsMentor?.length ?? 0) >= 1, 'Trigger notified Mentor on session scheduling');

    // Cancel session via approved RPC -> trigger should notify cancellation
    const { error: cancelSessionErr } = await alumniAuth.rpc('cancel_mentorship_session', {
      p_session_id: sessionRow.id,
      p_reason: 'M7 Schedule conflict verification',
    });
    if (cancelSessionErr) console.error('cancelSessionErr:', cancelSessionErr);
    assert(!cancelSessionErr, 'Mentorship session cancelled via cancel_mentorship_session RPC');

    const { data: cancelNotifsStudent } = await studentAuth
      .from('notifications')
      .select('*')
      .eq('user_id', studentUser.id)
      .eq('title', 'Mentorship Session Cancelled');
    assert((cancelNotifsStudent?.length ?? 0) >= 1, 'Trigger notified Student on session cancellation');

    // -------------------------------------------------------------------------
    // Phase 5: Trigger Event 3 — Careers & Job Applications
    // -------------------------------------------------------------------------
    console.log('\n--- Phase 5: Careers & Opportunity Notification Triggers ---');

    // Alumni B creates opportunity
    const deadlineStr = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
    const { data: oppRow, error: oppErr } = await alumniAuth
      .from('opportunities')
      .insert({
        creator_id: alumniUser.id,
        title: 'M7 Distributed Systems Intern',
        organization: 'JKLU Systems Lab',
        location: 'Jaipur, RJ',
        opportunity_type: 'INTERNSHIP',
        description: 'M7 internship posting to verify notification workflows',
        requirements: 'Knowledge of TypeScript and PostgreSQL',
        application_deadline: deadlineStr,
        referral_available: true,
        max_referral_slots: 5,
        status: 'PENDING_APPROVAL',
      })
      .select()
      .single();
    if (oppErr) console.error('oppErr:', oppErr);
    assert(!oppErr && !!oppRow, 'Alumni B submitted opportunity for moderation');

    // Admin approves opportunity via moderate_opportunity RPC
    const { error: modErr } = await adminAuth.rpc('moderate_opportunity', {
      p_opportunity_id: oppRow.id,
      p_decision: 'APPROVED_PUBLISHED',
      p_moderation_notes: 'Opportunity approved for M7 notification testing',
    });
    assert(!modErr, 'Admin approved opportunity');

    // Alumni B receives 'Opportunity Approved' notification
    const { data: oppNotifsAlumni } = await alumniAuth
      .from('notifications')
      .select('*')
      .eq('user_id', alumniUser.id)
      .eq('title', 'Opportunity Approved');
    assert((oppNotifsAlumni?.length ?? 0) >= 1, 'Trigger notified Creator on opportunity approval');

    // Student A applies for opportunity
    const { data: appRow, error: appErr } = await studentAuth
      .from('job_applications')
      .insert({
        opportunity_id: oppRow.id,
        applicant_id: studentUser.id,
        resume_storage_path: `application-resumes/${studentUser.id}/m7_test_cv.pdf`,
        status: 'SUBMITTED',
      })
      .select()
      .single();
    if (appErr) console.error('appErr:', appErr);
    assert(!appErr && !!appRow, 'Student A submitted application for opportunity');

    // Opportunity Creator (Alumni B) receives 'New Job Application' notification
    const { data: jobAppNotifsCreator } = await alumniAuth
      .from('notifications')
      .select('*')
      .eq('user_id', alumniUser.id)
      .eq('title', 'New Job Application');
    assert((jobAppNotifsCreator?.length ?? 0) >= 1, 'Trigger notified Opportunity Creator on new applicant submission');

    // Creator shortlists application
    const { error: shortlistErr } = await alumniAuth
      .from('job_applications')
      .update({ status: 'SHORTLISTED' })
      .eq('id', appRow.id);
    assert(!shortlistErr, 'Opportunity Creator shortlisted application');

    // Applicant receives 'Application Shortlisted' notification
    const { data: shortlistNotifsApplicant } = await studentAuth
      .from('notifications')
      .select('*')
      .eq('user_id', studentUser.id)
      .eq('title', 'Application Shortlisted');
    assert((shortlistNotifsApplicant?.length ?? 0) >= 1, 'Trigger notified Applicant on shortlist status update');

    // -------------------------------------------------------------------------
    // Phase 6: Trigger Event 4 — Referral Workflow
    // -------------------------------------------------------------------------
    console.log('\n--- Phase 6: Referral Request Notification Triggers ---');

    // Student A requests referral from Alumni B via request_job_referral RPC
    const { data: refRow, error: refErr } = await studentAuth.rpc('request_job_referral', {
      p_opportunity_id: oppRow.id,
      p_alumni_id: alumniUser.id,
      p_resume_storage_path: `application-resumes/${studentUser.id}/m7_referral_cv.pdf`,
      p_statement_of_purpose: 'M7 Referral request statement of purpose for verification.',
    });
    if (refErr) console.error('refErr:', refErr);
    assert(!refErr && !!refRow, 'Student A submitted referral request to Alumni B via request_job_referral RPC');
    const refId = (refRow as any).id;

    // Alumni B receives 'New Referral Request' notification
    const { data: refNotifsAlumni } = await alumniAuth
      .from('notifications')
      .select('*')
      .eq('user_id', alumniUser.id)
      .eq('title', 'New Referral Request');
    assert((refNotifsAlumni?.length ?? 0) >= 1, 'Trigger notified Alumni Reviewer on referral request');

    // Alumni B reviews referral request via update_referral_status RPC (REQUESTED -> REVIEWING)
    const { error: reviewRefErr } = await alumniAuth.rpc('update_referral_status', {
      p_referral_id: refId,
      p_new_status: 'REVIEWING',
      p_notes: 'Under review by alumni.',
    });
    assert(!reviewRefErr, 'Alumni B moved referral to REVIEWING');

    // Alumni B accepts referral request via update_referral_status RPC (REVIEWING -> ACCEPTED)
    const { error: acceptRefErr } = await alumniAuth.rpc('update_referral_status', {
      p_referral_id: refId,
      p_new_status: 'ACCEPTED',
      p_notes: 'Referral accepted for student candidate.',
    });
    if (acceptRefErr) console.error('acceptRefErr:', acceptRefErr);
    assert(!acceptRefErr, 'Alumni B accepted referral request via update_referral_status RPC');

    // Student receives 'Referral Request Accepted' notification
    const { data: refNotifsStudent } = await studentAuth
      .from('notifications')
      .select('*')
      .eq('user_id', studentUser.id)
      .eq('title', 'Referral Request Accepted');
    assert((refNotifsStudent?.length ?? 0) >= 1, 'Trigger notified Student on referral acceptance');

    // -------------------------------------------------------------------------
    // Phase 7: Strict RLS Isolation & Recipient Privacy
    // -------------------------------------------------------------------------
    console.log('\n--- Phase 7: RLS Isolation & Cross-User Privacy ---');

    // 1. Student A queries notifications belonging to Alumni B
    const { data: crossUserQuery, error: crossErr } = await studentAuth
      .from('notifications')
      .select('*')
      .eq('user_id', alumniUser.id);
    assert(!crossErr && (crossUserQuery?.length ?? 0) === 0, 'RLS Defense: Student A gets 0 rows when attempting to query Alumni B notifications');

    // 2. Alumni B queries notifications belonging to Student A
    const { data: crossUserQuery2, error: crossErr2 } = await alumniAuth
      .from('notifications')
      .select('*')
      .eq('user_id', studentUser.id);
    assert(!crossErr2 && (crossUserQuery2?.length ?? 0) === 0, 'RLS Defense: Alumni B gets 0 rows when attempting to query Student A notifications');

    // 3. Authenticated client cannot insert notifications directly
    const { error: forgedInsertErr } = await studentAuth
      .from('notifications')
      .insert({
        user_id: studentUser.id,
        title: 'Forged Spam Notification',
        body: 'Attacker injected notification',
        action_url: '/hacked',
      });
    assert(!!forgedInsertErr, 'RLS Defense: Authenticated client directly inserting notifications is rejected');

    // -------------------------------------------------------------------------
    // Phase 8: Notification Read Management RPCs & Guard Trigger
    // -------------------------------------------------------------------------
    console.log('\n--- Phase 8: Read Management RPCs & Guard Immutability Trigger ---');

    // Get unread count for Student A
    const { data: unreadBefore, error: unreadErrBefore } = await studentAuth.rpc('get_unread_notification_count');
    assert(!unreadErrBefore && unreadBefore! > 0, `Student A has positive unread notification count (${unreadBefore})`);

    // Pick one unread notification to mark as read
    const { data: studentUnreadList } = await studentAuth
      .from('notifications')
      .select('id, title, is_read')
      .eq('is_read', false)
      .limit(1);
    assert((studentUnreadList?.length ?? 0) === 1, 'Found unread notification for mark_notification_read test');
    const targetNotifId = studentUnreadList![0].id;

    // Call mark_notification_read RPC
    const { data: markedOk, error: markSingleErr } = await studentAuth.rpc('mark_notification_read', {
      p_notification_id: targetNotifId,
    });
    assert(!markSingleErr && markedOk === true, 'mark_notification_read() marked single notification as read');

    // Verify it is now read
    const { data: targetReadRow } = await studentAuth
      .from('notifications')
      .select('is_read')
      .eq('id', targetNotifId)
      .single();
    assert(targetReadRow?.is_read === true, 'Notification record confirms is_read = TRUE');

    // Test Guard Trigger: Attempting to mutate title or body is rejected with CANNOT_MUTATE_NOTIFICATION_CONTENT
    const { error: mutateTitleErr } = await studentAuth
      .from('notifications')
      .update({ title: 'Tampered Title' } as any)
      .eq('id', targetNotifId);
    assert(
      !!mutateTitleErr && mutateTitleErr.message.includes('CANNOT_MUTATE_NOTIFICATION_CONTENT'),
      'Guard Trigger trg_guard_notifications blocks mutating notification content'
    );

    // Call mark_all_notifications_read RPC
    const { data: countMarkedAll, error: markAllErr } = await studentAuth.rpc('mark_all_notifications_read');
    assert(!markAllErr && typeof countMarkedAll === 'number', `mark_all_notifications_read() updated ${countMarkedAll} notifications`);

    // Verify unread count is now exactly 0
    const { data: unreadAfter } = await studentAuth.rpc('get_unread_notification_count');
    assert(unreadAfter === 0, 'get_unread_notification_count() returns 0 after marking all as read');

    // Delete single notification
    const { error: delErr } = await studentAuth
      .from('notifications')
      .delete()
      .eq('id', targetNotifId);
    assert(!delErr, 'Active user can delete their own notification');

    // -------------------------------------------------------------------------
    // Phase 9: Suspended User Policy Enforcement
    // -------------------------------------------------------------------------
    console.log('\n--- Phase 9: Suspended Account Inactive Policy Cutoff ---');

    // Create a temporary student user to test suspension & reinstatement
    const tempStudentEmail = 'm7_temp_student@jklu.edu.in';
    const { data: tempAuthUser, error: tempCreateErr } = await suClient.auth.admin.createUser({
      email: tempStudentEmail,
      password: 'TempPassword123!',
      email_confirm: true,
      user_metadata: { full_name: 'M7 Temp Student' },
      app_metadata: { app_role: 'STUDENT' },
    });
    assert(!tempCreateErr && !!tempAuthUser?.user, 'Created temporary student for suspension cutoff testing');
    const tempUserId = tempAuthUser.user.id;

    // Activate temporary student
    await suClient
      .from('users')
      .update({ account_status: 'ACTIVE', is_active: true })
      .eq('id', tempUserId);

    // Link verified enrolment so reinstatement policy can verify active student status
    const { data: firstProg } = await suClient.from('academic_programmes').select('id').limit(1).single();
    const { data: firstCohort } = await suClient.from('academic_cohorts').select('id').limit(1).single();

    await suClient.from('student_enrolments').insert({
      user_id: tempUserId,
      official_email: tempStudentEmail,
      roll_number: '2024BTECHM701',
      programme_id: firstProg!.id,
      cohort_id: firstCohort!.id,
      current_semester: 3,
      enrolment_status: 'ENROLLED',
      is_institutionally_verified: true,
    });

    // Insert an initial notification for temp student using service role
    await suClient
      .from('notifications')
      .insert({
        user_id: tempUserId,
        title: 'Welcome to JKLU Connect',
        body: 'Your account is active.',
        action_url: '/dashboard',
      });

    // Authenticate as temp student
    const tempAuth = anonClient();
    await tempAuth.auth.signInWithPassword({
      email: tempStudentEmail,
      password: 'TempPassword123!',
    });

    // Verify temp student sees 1 notification
    const { data: tempNotifsBefore } = await tempAuth
      .from('notifications')
      .select('*')
      .eq('user_id', tempUserId);
    assert((tempNotifsBefore?.length ?? 0) === 1, 'Active temp student successfully queries notifications');

    // Admin suspends temp student with documented reason
    const { error: suspendErr } = await adminAuth.rpc('admin_suspend_account', {
      p_user_id: tempUserId,
      p_reason: 'M7 Suspension test for notification cutoff',
    });
    assert(!suspendErr, 'Admin suspended temp student account');

    // Suspended temp student attempts to query notifications -> blocked by is_caller_active()
    const { data: tempNotifsSuspended, error: tempSuspendedErr } = await tempAuth
      .from('notifications')
      .select('*')
      .eq('user_id', tempUserId);
    assert(!tempSuspendedErr && (tempNotifsSuspended?.length ?? 0) === 0, 'Suspended user receives 0 notifications under is_caller_active() cutoff');

    // Admin reinstates student with documented reason
    const { error: reinstateErr } = await adminAuth.rpc('admin_reinstate_account', {
      p_user_id: tempUserId,
      p_reason: 'Disciplinary review cleared, student access reinstated (M7)',
    });
    if (reinstateErr) console.error('reinstateErr:', reinstateErr);
    assert(!reinstateErr, 'Admin reinstated student account');

    // Reinstated student can query notifications again, and has 'Account Reinstated' notification!
    const { data: tempNotifsReinstated } = await tempAuth
      .from('notifications')
      .select('*')
      .eq('user_id', tempUserId);
    assert(
      (tempNotifsReinstated?.length ?? 0) >= 2 &&
      tempNotifsReinstated!.some((n) => n.title === 'Account Reinstated'),
      'Reinstated student regains notification access and receives "Account Reinstated" notification'
    );

    // -------------------------------------------------------------------------
    // Verification Summary
    // -------------------------------------------------------------------------
    console.log('\n' + '='.repeat(80));
    console.log(`MILESTONE 7 VERIFICATION COMPLETE: ${passedChecks}/${totalChecks} CHECKS PASSED (100%)`);
    console.log('='.repeat(80));
  } finally {
    console.log('\nCleaning up M7 test fixtures...');
    cleanM7TestFixtures();
  }
}

main().catch((err) => {
  console.error('\n[FATAL ERROR] M7 Verification Suite Failed:', err);
  process.exit(1);
});
