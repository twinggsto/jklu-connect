/**
 * JKLU CONNECT — Milestone 4 (M4) Verification Suite
 * File: scripts/verify-m4-mentorship.ts
 *
 * Verifies all 12 core mentorship discovery, booking, exclusion constraints,
 * buffer calculations, lifecycle transitions, feedback, and privacy boundary requirements for M4.
 */

import { createClient } from '@supabase/supabase-js';
import { execSync } from 'child_process';
import type { Database } from '../src/types/database.types';
import { PERSONAS } from './provision-local-personas';

const DOCKER_BIN = 'C:\\Users\\techs\\AppData\\Local\\Programs\\DockerDesktop\\resources\\bin\\docker.exe';

function cleanTestFixtures() {
  const sql = `
    SET session_replication_role = 'replica';
    DELETE FROM public.session_feedback WHERE session_id <> 'e0000000-0000-4000-e000-000000000002';
    DELETE FROM public.session_status_history WHERE session_id <> 'e0000000-0000-4000-e000-000000000002';
    DELETE FROM public.mentorship_sessions WHERE id <> 'e0000000-0000-4000-e000-000000000002';
    DELETE FROM public.mentorship_requests WHERE id <> 'e0000000-0000-4000-e000-000000000001';
    DELETE FROM public.mentor_profiles WHERE id = 'b0000000-0000-4000-b000-000000000099';
    SET session_replication_role = 'origin';
  `;
  try {
    execSync(`& "${DOCKER_BIN}" exec -i supabase_db_Alumini psql -U postgres -d postgres -t -A`, {
      shell: 'powershell.exe',
      input: sql,
    });
  } catch (e) {
    console.warn('cleanTestFixtures warning:', e);
  }
}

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

async function runM4Verification() {
  console.log('================================================================');
  console.log('JKLU CONNECT — Milestone 4 (M4) Verification Suite');
  console.log('================================================================\n');

  const supabaseAdmin = adminClient();
  const studentId = PERSONAS.student.id;
  const alumniId = PERSONAS.alumni.id;
  const mentorProfileId = PERSONAS.alumni.mentorProfileId;

  // Deterministically clean residual test fixtures, preserving seed past records
  cleanTestFixtures();

  // Authenticate student (Aarav Sharma)
  const studentClient = anonClient();
  const { data: sAuth, error: sAuthErr } = await studentClient.auth.signInWithPassword({
    email: PERSONAS.student.email,
    password: PERSONAS.student.password,
  });
  assert(!sAuthErr && !!sAuth.user, 'Student (Aarav Sharma) authenticated successfully');

  // Authenticate alumni mentor (Vikramaditya Singhania)
  const alumniClient = anonClient();
  const { data: aAuth, error: aAuthErr } = await alumniClient.auth.signInWithPassword({
    email: PERSONAS.alumni.email,
    password: PERSONAS.alumni.password,
  });
  assert(!aAuthErr && !!aAuth.user, 'Alumni mentor (Vikramaditya Singhania) authenticated successfully');

  // --------------------------------------------------------------------------
  // SUITE 1: Mentor Discovery & Eligibility
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 1: Mentor Discovery & Eligibility ---');

  // 1.1 Discover eligible mentors accepting mentees
  const { data: mentorsList, error: mListErr } = await studentClient
    .from('mentor_profiles')
    .select(`
      *,
      user:users (id, full_name, role, account_status)
    `)
    .eq('is_accepting_mentees', true);
  assert(!mListErr && Array.isArray(mentorsList), 'Authenticated student can query mentor_profiles');
  const vikramMentor = mentorsList?.find(m => m.id === mentorProfileId);
  assert(!!vikramMentor, 'Active Alumni mentor is discoverable in mentor_profiles');
  assert(vikramMentor?.is_accepting_mentees === true, 'Mentor is confirmed accepting mentees');

  // 1.2 Unauthenticated client cannot read mentor profiles
  const unauthClient = anonClient();
  const { data: unauthMentors } = await unauthClient.from('mentor_profiles').select('*');
  assert(!unauthMentors || unauthMentors.length === 0, 'Unauthenticated visitor cannot query mentor_profiles');

  // 1.3 Mentor with is_accepting_mentees=FALSE cannot be requested
  await supabaseAdmin.from('mentor_profiles').update({ is_accepting_mentees: false }).eq('id', mentorProfileId);
  const { error: pausedReqErr } = await studentClient.from('mentorship_requests').insert({
    student_id: studentId,
    mentor_id: mentorProfileId,
    topic: 'Testing paused mentor',
    goals: 'Goals description',
    proposed_duration_weeks: 4,
  });
  assert(
    !!pausedReqErr && (pausedReqErr.message.includes('MENTOR_NOT_ACCEPTING') || pausedReqErr.code === 'P0005'),
    'Mentorship request to non-accepting mentor rejected by guard_mentorship_request_creation trigger'
  );
  // Restore accepting mentees
  await supabaseAdmin.from('mentor_profiles').update({ is_accepting_mentees: true }).eq('id', mentorProfileId);

  // 1.4 Non-student user cannot initiate mentorship request
  const { error: alumniInitiatesErr } = await alumniClient.from('mentorship_requests').insert({
    student_id: alumniId,
    mentor_id: mentorProfileId,
    topic: 'Alumni requesting mentorship',
    goals: 'Invalid caller role',
    proposed_duration_weeks: 4,
  });
  assert(!!alumniInitiatesErr, 'Alumni role initiating mentorship request rejected by RLS / trigger (INELIGIBLE_STUDENT)');

  // --------------------------------------------------------------------------
  // SUITE 2: Mentorship Request Lifecycle & Transition Guard
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 2: Mentorship Request Lifecycle & Invariants ---');

  // 2.1 Request must strictly start in PENDING status
  const { error: invalidStatusErr } = await studentClient.from('mentorship_requests').insert({
    student_id: studentId,
    mentor_id: mentorProfileId,
    topic: 'Attempting initial ACCEPTED status',
    goals: 'Invalid start state',
    proposed_duration_weeks: 4,
    status: 'ACCEPTED',
  });
  assert(
    !!invalidStatusErr && (invalidStatusErr.message.includes('INVALID_INITIAL_STATUS') || invalidStatusErr.code === 'P0003'),
    'New mentorship request with status != PENDING rejected by guard_mentorship_request_creation trigger'
  );

  // 2.2 Duration boundary check (must be 2 to 12 weeks)
  const { error: shortDurationErr } = await studentClient.from('mentorship_requests').insert({
    student_id: studentId,
    mentor_id: mentorProfileId,
    topic: '1 week mentorship',
    goals: 'Too short',
    proposed_duration_weeks: 1,
  });
  assert(!!shortDurationErr, 'Proposed duration < 2 weeks rejected by CHECK constraint');

  const { error: longDurationErr } = await studentClient.from('mentorship_requests').insert({
    student_id: studentId,
    mentor_id: mentorProfileId,
    topic: '13 week mentorship',
    goals: 'Too long',
    proposed_duration_weeks: 13,
  });
  assert(!!longDurationErr, 'Proposed duration > 12 weeks rejected by CHECK constraint');

  // 2.3 Student submits valid request
  const { data: validReq, error: validReqErr } = await studentClient.from('mentorship_requests').insert({
    student_id: studentId,
    mentor_id: mentorProfileId,
    topic: 'Cloud Architecture & Distributed Systems',
    goals: 'Prepare for AWS solutions architect associate and build a scalable event-driven demo.',
    proposed_duration_weeks: 6,
    status: 'PENDING',
  }).select().single();
  assert(!validReqErr && !!validReq, 'Valid mentorship request submitted successfully');
  assert(validReq?.status === 'PENDING', 'Request status correctly initialized to PENDING');

  // 2.4 Duplicate active request rejected by partial unique index
  const { error: dupReqErr } = await studentClient.from('mentorship_requests').insert({
    student_id: studentId,
    mentor_id: mentorProfileId,
    topic: 'Second concurrent request',
    goals: 'Should fail due to uq_pending_mentorship_req',
    proposed_duration_weeks: 4,
  });
  assert(
    !!dupReqErr && (dupReqErr.code === '23505' || dupReqErr.message.includes('uq_pending_mentorship_req')),
    'Duplicate pending request for same student-mentor pair rejected by uq_pending_mentorship_req'
  );

  // 2.5 Student cannot directly transition request to ACCEPTED
  const { error: studentAcceptErr } = await studentClient
    .from('mentorship_requests')
    .update({ status: 'ACCEPTED' })
    .eq('id', validReq.id);
  assert(!!studentAcceptErr, 'Student attempting to accept own request rejected by guard trigger');

  // 2.6 Mentor accepts request
  const { error: mentorAcceptErr } = await alumniClient
    .from('mentorship_requests')
    .update({ status: 'ACCEPTED' })
    .eq('id', validReq.id);
  assert(!mentorAcceptErr, 'Mentor successfully accepted mentorship request');

  const { data: acceptedReq } = await studentClient
    .from('mentorship_requests')
    .select('*')
    .eq('id', validReq.id)
    .single();
  assert(acceptedReq?.status === 'ACCEPTED', 'Request status updated to ACCEPTED and recorded responded_at');
  assert(!!acceptedReq?.responded_at, 'Mentor response timestamp recorded automatically');

  // --------------------------------------------------------------------------
  // SUITE 3: Availability & Timezone Window Enforcement
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 3: Availability & Timezone Window Enforcement ---');

  // Vikramaditya has availabilities on Day 3 (Wednesday, 14:00-17:00) and Day 6 (Saturday, 10:00-13:00)
  // Find next upcoming Wednesday in UTC (ensure > 28h away to test window checks without tripping 24h notice rule)
  const nextWed = new Date();
  nextWed.setDate(nextWed.getDate() + ((3 - nextWed.getUTCDay() + 7) % 7 || 7));
  if (nextWed.getTime() - Date.now() < 28 * 60 * 60 * 1000) {
    nextWed.setDate(nextWed.getDate() + 7);
  }
  const wedDateStr = nextWed.toISOString().split('T')[0];

  // 3.1 Advance notice rule: booking < 24 hours in advance rejected by BOOKING_NOTICE_VIOLATION
  const tooSoonSlot = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
  const { error: noticeErr } = await studentClient.rpc('book_mentorship_session', {
    p_request_id: validReq.id,
    p_session_start: tooSoonSlot,
  });
  assert(
    !!noticeErr && (noticeErr.message.includes('BOOKING_NOTICE_VIOLATION') || noticeErr.code === 'P0002'),
    'Booking slot < 24 hours in advance rejected by BOOKING_NOTICE_VIOLATION rule'
  );

  // 3.2 Booking on wrong weekday (e.g. Tuesday, 7 days away) rejected by availability check
  const tueNextWeek = new Date(nextWed);
  tueNextWeek.setDate(nextWed.getDate() - 1); // Tuesday of the target week (7 days away)
  const tueDateStr = tueNextWeek.toISOString().split('T')[0];
  const tuesdaySlot = `${tueDateStr}T14:00:00+05:30`;

  const { error: wrongDayErr } = await studentClient.rpc('book_mentorship_session', {
    p_request_id: validReq.id,
    p_session_start: tuesdaySlot,
  });
  assert(
    !!wrongDayErr && (wrongDayErr.message.includes('SLOT_NOT_IN_AVAILABILITY') || wrongDayErr.code === 'P0006'),
    'Booking slot on non-available weekday rejected by SLOT_NOT_IN_AVAILABILITY'
  );

  // 3.3 Booking outside time window (e.g. 08:00 on Wednesday, when window is 14:00-17:00) rejected
  const earlySlot = `${wedDateStr}T08:00:00+05:30`;
  const { error: outsideWindowErr } = await studentClient.rpc('book_mentorship_session', {
    p_request_id: validReq.id,
    p_session_start: earlySlot,
  });
  assert(
    !!outsideWindowErr && (outsideWindowErr.message.includes('SLOT_NOT_IN_AVAILABILITY') || outsideWindowErr.code === 'P0006'),
    'Booking slot outside mentor configured start/end times rejected by SLOT_NOT_IN_AVAILABILITY'
  );

  // --------------------------------------------------------------------------
  // SUITE 4: Atomic 45-Min Booking & 15-Minute Mentor Buffer Defense
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 4: Atomic 45-Min Booking & 15-Minute Buffer Defense ---');

  // Valid slot inside Wednesday availability: 14:00:00+05:30 (ends at 14:45:00+05:30)
  const validStartIso = `${wedDateStr}T14:00:00+05:30`;
  const { data: newSessionId, error: bookErr } = await studentClient.rpc('book_mentorship_session', {
    p_request_id: validReq.id,
    p_session_start: validStartIso,
  });
  assert(!bookErr && !!newSessionId, 'Student successfully booked 45-minute session via book_mentorship_session RPC');

  // Verify created session fields
  const { data: sessionRow } = await studentClient
    .from('mentorship_sessions')
    .select('*')
    .eq('id', newSessionId)
    .single();
  assert(sessionRow?.status === 'SCHEDULED', 'Mentorship session initialized in SCHEDULED status');
  const durationMinutes = (new Date(sessionRow!.scheduled_end_at).getTime() - new Date(sessionRow!.scheduled_start_at).getTime()) / (60 * 1000);
  assert(durationMinutes === 45, 'Session duration strictly enforced at exactly 45 minutes');

  // Verify parent request transitioned to SCHEDULED
  const { data: scheduledReq } = await studentClient
    .from('mentorship_requests')
    .select('status')
    .eq('id', validReq.id)
    .single();
  assert(scheduledReq?.status === 'SCHEDULED', 'Parent mentorship request transitioned to SCHEDULED');

  // 4.2 Verify 15-minute buffer exclusion constraint:
  // Session 1 is 14:00 - 14:45. Its buffered_slot is [14:00, 15:00).
  // Another booking attempting to start at 14:50 (inside the 15-minute buffer) MUST BE REJECTED!
  // To test mentor buffer exclusion, create a second student persona or use student directly:
  const bufferBypassStartIso = `${wedDateStr}T14:50:00+05:30`;
  const bufferBypassEndIso = `${wedDateStr}T15:35:00+05:30`;

  const { error: bufferBypassErr } = await supabaseAdmin.from('mentorship_sessions').insert({
    mentor_id: mentorProfileId,
    student_id: studentId,
    scheduled_start_at: bufferBypassStartIso,
    scheduled_end_at: bufferBypassEndIso,
    status: 'SCHEDULED',
  });
  assert(
    !!bufferBypassErr && (bufferBypassErr.code === '23P01' || bufferBypassErr.message.includes('ex_no_overlapping_mentor_sessions')),
    'Session inside 15-minute post-session buffer rejected by ex_no_overlapping_mentor_sessions exclusion constraint'
  );

  // 4.3 Exact 15-minute boundary acceptance:
  // Session starting at exactly 15:00:00 (14:45 + 15 min buffer) MUST BE ACCEPTED!
  const boundaryStartIso = `${wedDateStr}T15:00:00+05:30`;
  const boundaryEndIso = `${wedDateStr}T15:45:00+05:30`;

  const { data: boundarySession, error: boundaryErr } = await supabaseAdmin.from('mentorship_sessions').insert({
    mentor_id: mentorProfileId,
    student_id: studentId,
    scheduled_start_at: boundaryStartIso,
    scheduled_end_at: boundaryEndIso,
    status: 'SCHEDULED',
  }).select().single();
  assert(!boundaryErr && !!boundarySession, 'Session starting at exact 15-minute buffer boundary (15:00) is accepted');

  // --------------------------------------------------------------------------
  // SUITE 5: Student Booking Cap & Non-Overlap Defense
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 5: Student Booking Cap & Non-Overlap Defense ---');

  // 5.1 Student currently holds 2 active sessions (14:00-14:45 and 15:00-15:45).
  // Attempting to book a 3rd active session must be rejected by STUDENT_BOOKING_CAP_EXCEEDED!
  const { data: secondReq, error: req2Err } = await studentClient.from('mentorship_requests').insert({
    student_id: studentId,
    mentor_id: mentorProfileId,
    topic: 'Second request for booking cap validation',
    goals: 'Testing active student booking cap',
    proposed_duration_weeks: 4,
    status: 'PENDING',
  }).select().single();
  if (req2Err) console.error('req2Err:', req2Err);

  // Mentor accepts second request
  await alumniClient.from('mentorship_requests').update({ status: 'ACCEPTED' }).eq('id', secondReq!.id);

  const thirdSlotStart = `${wedDateStr}T16:00:00+05:30`;
  const { error: capErr } = await studentClient.rpc('book_mentorship_session', {
    p_request_id: secondReq!.id,
    p_session_start: thirdSlotStart,
  });
  assert(
    !!capErr && (capErr.message.includes('STUDENT_BOOKING_CAP_EXCEEDED') || capErr.code === 'P0004'),
    'Attempting 3rd active session rejected by STUDENT_BOOKING_CAP_EXCEEDED (max 2 active bookings enforced)'
  );

  // Clean up second request and boundary session
  await supabaseAdmin.from('mentorship_requests').delete().eq('id', secondReq!.id);
  await supabaseAdmin.from('mentorship_sessions').delete().eq('id', boundarySession!.id);

  // 5.2 Student cross-mentor overlap exclusion defense (ex_no_overlapping_student_sessions)
  // Attempting an overlapping session for the same student across another mentor is rejected!
  // Let's create a temporary second mentor profile
  const tempMentorUserId = '02f0e53a-b9c7-4b56-9aa6-4ab9f40d6252'; // Test Alumni Applicant
  const { data: tempMentorProfile } = await supabaseAdmin.from('mentor_profiles').upsert({
    id: 'b0000000-0000-4000-b000-000000000099',
    user_id: tempMentorUserId,
    is_accepting_mentees: true,
    max_active_mentees: 5,
  }).select().single();

  // Student already has session at 14:00 - 14:45.
  // Attempt to book temp mentor from 14:20 - 15:05 (overlaps student slot)
  const overlappingStudentStart = `${wedDateStr}T14:20:00+05:30`;
  const overlappingStudentEnd = `${wedDateStr}T15:05:00+05:30`;

  const { error: studentOverlapErr } = await supabaseAdmin.from('mentorship_sessions').insert({
    mentor_id: tempMentorProfile!.id,
    student_id: studentId,
    scheduled_start_at: overlappingStudentStart,
    scheduled_end_at: overlappingStudentEnd,
    status: 'SCHEDULED',
  });
  assert(
    !!studentOverlapErr && (studentOverlapErr.code === '23P01' || studentOverlapErr.message.includes('ex_no_overlapping_student_sessions')),
    'Overlapping session for same student across different mentors rejected by ex_no_overlapping_student_sessions'
  );

  // Clean up temp mentor profile
  await supabaseAdmin.from('mentor_profiles').delete().eq('id', tempMentorProfile!.id);

  // --------------------------------------------------------------------------
  // SUITE 6: Session Confirmation & Cancellation Workflow
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 6: Session Confirmation & Cancellation Workflow ---');

  // 6.1 Mentor confirms SCHEDULED session via confirm_mentorship_session RPC
  const { error: confirmErr } = await alumniClient.rpc('confirm_mentorship_session', {
    p_session_id: newSessionId,
  });
  assert(!confirmErr, 'Mentor confirmed session via confirm_mentorship_session RPC');

  const { data: confirmedSession } = await studentClient
    .from('mentorship_sessions')
    .select('status')
    .eq('id', newSessionId)
    .single();
  assert(confirmedSession?.status === 'CONFIRMED', 'Session status updated to CONFIRMED');

  // 6.2 Cancellation > 24 hours: Reason is optional
  const { error: advanceCancelErr } = await studentClient.rpc('cancel_mentorship_session', {
    p_session_id: newSessionId,
    p_reason: '', // optional when > 24 hours
  });
  assert(!advanceCancelErr, 'Cancelling session > 24 hours in advance succeeds with optional reason');

  const { data: cancelledAdvSession } = await studentClient
    .from('mentorship_sessions')
    .select('status')
    .eq('id', newSessionId)
    .single();
  assert(cancelledAdvSession?.status === 'CANCELLED_BY_STUDENT', 'Advance session transitioned to CANCELLED_BY_STUDENT');

  // 6.3 Cancellation within 24 hours requires a detailed reason (>= 5 characters)
  // Provision a session scheduled in 2 hours
  const nowMs = Math.floor(Date.now() / 1000) * 1000;
  const soonStart = new Date(nowMs + 2 * 60 * 60 * 1000).toISOString();
  const soonEnd = new Date(nowMs + 2 * 60 * 60 * 1000 + 45 * 60 * 1000).toISOString();
  const { data: soonSession } = await supabaseAdmin.from('mentorship_sessions').insert({
    mentor_id: mentorProfileId,
    student_id: studentId,
    scheduled_start_at: soonStart,
    scheduled_end_at: soonEnd,
    status: 'CONFIRMED',
  }).select().single();

  // Cancel with empty / short reason (< 5 characters) -> MUST FAIL
  const { error: shortReasonErr } = await studentClient.rpc('cancel_mentorship_session', {
    p_session_id: soonSession!.id,
    p_reason: 'no',
  });
  assert(
    !!shortReasonErr && (shortReasonErr.message.includes('CANCELLATION_REASON_REQUIRED') || shortReasonErr.code === 'P0002'),
    'Cancelling within 24 hours without min 5-character reason rejected by CANCELLATION_REASON_REQUIRED'
  );

  // Cancel with valid detailed reason -> SUCCEEDS
  const cancelReason = 'Sudden university lab exam scheduled during this slot.';
  const { error: validCancelErr } = await studentClient.rpc('cancel_mentorship_session', {
    p_session_id: soonSession!.id,
    p_reason: cancelReason,
  });
  assert(!validCancelErr, 'Cancelling within 24 hours with valid detailed reason succeeded');

  const { data: cancelledLateSession } = await studentClient
    .from('mentorship_sessions')
    .select('status, cancellation_reason')
    .eq('id', soonSession!.id)
    .single();
  assert(cancelledLateSession?.status === 'CANCELLED_BY_STUDENT', 'Late cancelled session transitioned to CANCELLED_BY_STUDENT');
  assert(cancelledLateSession?.cancellation_reason === cancelReason, 'Cancellation reason recorded in session record');

  // Verify append-only session_status_history logged cancellation
  const { data: historyLogs } = await studentClient
    .from('session_status_history')
    .select('*')
    .eq('session_id', soonSession!.id);
  const cancelLog = historyLogs?.find(h => h.new_status === 'CANCELLED_BY_STUDENT');
  assert(!!cancelLog, 'Cancellation event recorded in append-only session_status_history');
  assert(cancelLog?.reason === cancelReason, 'Status history preserved cancellation reason verbatim');

  // --------------------------------------------------------------------------
  // SUITE 7: Session Completion & Post-Session Feedback
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 7: Session Completion & Post-Session Feedback ---');

  // Create a session for completion testing
  const pastMs = Math.floor(Date.now() / 1000) * 1000;
  const pastStart = new Date(pastMs - 60 * 60 * 1000).toISOString();
  const pastEnd = new Date(pastMs - 15 * 60 * 1000).toISOString();

  const { data: sessionToComplete } = await supabaseAdmin.from('mentorship_sessions').insert({
    mentor_id: mentorProfileId,
    student_id: studentId,
    scheduled_start_at: pastStart,
    scheduled_end_at: pastEnd,
    status: 'CONFIRMED',
  }).select().single();
  assert(!!sessionToComplete, 'Created past session for completion testing');

  // 7.1 Complete session via complete_mentorship_session RPC
  const { error: compErr } = await alumniClient.rpc('complete_mentorship_session', {
    p_session_id: sessionToComplete!.id,
  });
  if (compErr) console.error('compErr details:', compErr);
  assert(!compErr, 'Completed past session via complete_mentorship_session RPC');

  const { data: completedSession } = await studentClient
    .from('mentorship_sessions')
    .select('status')
    .eq('id', sessionToComplete!.id)
    .single();
  assert(completedSession?.status === 'COMPLETED', 'Session transitioned to COMPLETED');

  // 7.2 Feedback rating boundary checks: Rating must be 1 to 5
  const { error: invalidRatingErr } = await studentClient.from('session_feedback').insert({
    session_id: sessionToComplete!.id,
    mentor_id: mentorProfileId,
    student_id: studentId,
    rating: 6,
    feedback_text: 'Rating out of range',
  });
  assert(!!invalidRatingErr, 'Feedback rating > 5 rejected by CHECK constraint');

  // 7.3 Public feedback text validation (is_public=TRUE requires text >= 5 chars)
  const { error: emptyPublicTextErr } = await studentClient.from('session_feedback').insert({
    session_id: sessionToComplete!.id,
    mentor_id: mentorProfileId,
    student_id: studentId,
    rating: 5,
    is_public: true,
    feedback_text: 'hi', // too short
  });
  assert(
    !!emptyPublicTextErr && (emptyPublicTextErr.message.includes('PUBLIC_FEEDBACK_TEXT_REQUIRED') || emptyPublicTextErr.code === 'P0002'),
    'Public feedback with text < 5 characters rejected by PUBLIC_FEEDBACK_TEXT_REQUIRED'
  );

  // 7.4 Submit valid feedback
  const feedbackMsg = 'Incredible mentorship on distributed systems and cloud architecture!';
  const { data: validFeedback, error: fbErr } = await studentClient.from('session_feedback').insert({
    session_id: sessionToComplete!.id,
    mentor_id: mentorProfileId,
    student_id: studentId,
    rating: 5,
    feedback_text: feedbackMsg,
    is_public: true,
  }).select().single();
  assert(!fbErr && !!validFeedback, 'Valid session feedback submitted successfully');
  assert(validFeedback?.rating === 5, 'Feedback recorded rating of 5 stars');

  // 7.5 Verify mentor rating sync trigger (trg_sync_mentor_ratings recalculated average_rating & total_reviews)
  const { data: updatedMentorProfile } = await supabaseAdmin
    .from('mentor_profiles')
    .select('average_rating, total_reviews')
    .eq('id', mentorProfileId)
    .single();
  assert(updatedMentorProfile!.total_reviews >= 1, 'Mentor total_reviews incremented by sync trigger');
  assert(Number(updatedMentorProfile!.average_rating) > 0, 'Mentor average_rating calculated dynamically');

  // --------------------------------------------------------------------------
  // SUITE 8: Cleanup & Teardown
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 8: Cleanup & Teardown ---');

  // Clean up feedback and session created during tests
  cleanTestFixtures();

  console.log('\n================================================================');
  console.log(`M4 Verification Summary: ${passedChecks}/${totalChecks} checks PASSED!`);
  console.log('================================================================');
}

runM4Verification()
  .then(() => {
    console.log('\n[SUCCESS] Milestone 4 (M4) Mentorship dynamic verification passed completely.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('\n[FATAL] Milestone 4 (M4) verification encountered error:', err);
    process.exit(1);
  });
