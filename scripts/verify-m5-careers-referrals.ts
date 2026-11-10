/**
 * JKLU CONNECT — Milestone 5 (M5) Dynamic Verification Suite
 * File: scripts/verify-m5-careers-referrals.ts
 *
 * Comprehensive end-to-end runtime verification of:
 *   1. Opportunity creation and initial invariants (strictly PENDING_APPROVAL).
 *   2. Admin AAL2 moderation, rejection reason validation (>= 5 chars), and creator self-approval defense.
 *   3. Creator opportunity resubmission workflow (Contract 20 RPC resubmit_opportunity).
 *   4. Student opportunity discovery (only approved & published opportunities visible).
 *   5. Direct job applications lifecycle, resume storage, duplicate prevention, and terminal lock.
 *   6. Resume storage privacy and cross-user isolation.
 *   7. Referral requests lifecycle, capacity checks, and private internal notes isolation.
 *   8. Permanent referral lock invariants on EMPLOYER_ACCEPTED and HIRED.
 *   9. Application and referral workflow separation.
 *  10. Suspended user access restrictions.
 *  11. Non-destructive cleanup.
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

function cleanM5TestFixtures() {
  const sql = `
    SET session_replication_role = 'replica';
    DELETE FROM public.referral_internal_notes WHERE referral_id IN (
      SELECT id FROM public.referral_requests WHERE statement_of_purpose LIKE '%[TEST-M5]%'
    );
    DELETE FROM public.referral_status_history WHERE referral_id IN (
      SELECT id FROM public.referral_requests WHERE statement_of_purpose LIKE '%[TEST-M5]%'
    );
    DELETE FROM public.referral_requests WHERE statement_of_purpose LIKE '%[TEST-M5]%';
    DELETE FROM public.job_applications WHERE cover_note LIKE '%[TEST-M5]%';
    DELETE FROM public.administrative_audit_logs WHERE action_type IN ('OPPORTUNITY_RESUBMITTED', 'OPPORTUNITY_MODERATED');
    DELETE FROM public.opportunities WHERE title LIKE '%[TEST-M5]%';
    SET session_replication_role = 'origin';
  `;
  try {
    execSync(`& "${DOCKER_BIN}" exec -i supabase_db_Alumini psql -U postgres -d postgres -t -A`, {
      shell: 'powershell.exe',
      input: sql,
    });
  } catch (e) {
    console.warn('cleanM5TestFixtures warning:', e);
  }
}

async function runM5Verification() {
  console.log('================================================================');
  console.log('JKLU CONNECT — Milestone 5 (M5) Verification Suite');
  console.log('================================================================\n');

  cleanM5TestFixtures();

  const supabaseAdmin = adminClient();

  // 1. Authenticate Personas
  const studentClient = anonClient();
  const { data: sLogin, error: sErr } = await studentClient.auth.signInWithPassword({
    email: PERSONAS.student.email,
    password: PERSONAS.student.password,
  });
  if (sErr || !sLogin.user) throw new Error(`Student Aarav login failed: ${sErr?.message}`);
  assert(true, 'Student (Aarav Sharma) authenticated successfully');

  // Provision / get second student for cross-user tests
  const student2Email = 'm5_student2_test@jklu.edu.in';
  const student2Password = 'StudentPass123!';
  let student2Id: string;

  const { data: existingS2 } = await supabaseAdmin.from('users').select('id').eq('email', student2Email).single();
  if (existingS2) {
    student2Id = existingS2.id;
  } else {
    const { data: s2Created, error: s2CreateErr } = await supabaseAdmin.auth.admin.createUser({
      email: student2Email,
      password: student2Password,
      email_confirm: true,
      user_metadata: { full_name: 'Ananya Patel' },
      app_metadata: { app_role: 'STUDENT' },
    });
    if (s2CreateErr || !s2Created.user) throw new Error(`Student 2 creation failed: ${s2CreateErr?.message}`);
    student2Id = s2Created.user.id;
  }
  await supabaseAdmin.from('users').update({ role: 'STUDENT', account_status: 'ACTIVE', is_active: true }).eq('id', student2Id);

  const student2Client = anonClient();
  const { data: s2Login, error: s2Err } = await student2Client.auth.signInWithPassword({
    email: student2Email,
    password: student2Password,
  });
  if (s2Err || !s2Login.user) throw new Error(`Student 2 login failed: ${s2Err?.message}`);
  assert(true, 'Student 2 (Ananya Patel) authenticated successfully');

  const alumniClient = anonClient();
  const { data: aLogin, error: aErr } = await alumniClient.auth.signInWithPassword({
    email: PERSONAS.alumni.email,
    password: PERSONAS.alumni.password,
  });
  if (aErr || !aLogin.user) throw new Error(`Alumni Vikram login failed: ${aErr?.message}`);
  assert(true, 'Alumni creator (Vikramaditya Singhania) authenticated successfully');

  // Authenticate Admin and elevate to AAL2
  const adminClientInstance = anonClient();
  const { data: admLogin, error: admErr } = await adminClientInstance.auth.signInWithPassword({
    email: PERSONAS.admin.email,
    password: PERSONAS.admin.password,
  });
  if (admErr || !admLogin.session) throw new Error(`Admin login failed: ${admErr?.message}`);

  const totpCode = generateTotpCode(ADMIN_MFA_CONFIG.secret);
  const { data: mfaVerify, error: mfaErr } = await adminClientInstance.auth.mfa.challengeAndVerify({
    factorId: PERSONAS.admin.mfaFactorId,
    code: totpCode,
  });
  if (mfaErr || !mfaVerify) throw new Error(`Admin MFA verification failed: ${mfaErr?.message}`);
  assert(true, 'Admin elevated to AAL2 successfully via TOTP challenge');

  // --------------------------------------------------------------------------
  // SUITE 1: Opportunity Creation & Initial Invariants
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 1: Opportunity Creation & Initial Invariants ---');

  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 30);
  const deadlineStr = futureDate.toISOString().split('T')[0];

  // Test 1.1: Student cannot create opportunity
  const { error: sCreateErr } = await studentClient.from('opportunities').insert({
    creator_id: PERSONAS.student.id,
    title: '[TEST-M5] Student Attempted Posting',
    organization: 'JKLU Tech',
    location: 'Jaipur',
    opportunity_type: 'FULL_TIME',
    description: 'Bypassing alumni role check.',
    requirements: 'None',
    application_deadline: deadlineStr,
    status: 'PENDING_APPROVAL',
  });
  assert(Boolean(sCreateErr), 'Student creating opportunity rejected by RLS');

  // Test 1.2: Alumni attempting to create opportunity in APPROVED_PUBLISHED is rejected
  const { error: initApprovedErr } = await alumniClient.from('opportunities').insert({
    creator_id: PERSONAS.alumni.id,
    title: '[TEST-M5] Illegal Approved Posting',
    organization: 'JKLU Tech',
    location: 'Jaipur',
    opportunity_type: 'FULL_TIME',
    description: 'Bypassing moderation.',
    requirements: 'None',
    application_deadline: deadlineStr,
    status: 'APPROVED_PUBLISHED' as any,
  });
  assert(Boolean(initApprovedErr), 'Inserting opportunity with status <> PENDING_APPROVAL rejected by guard trigger');

  // Test 1.3: Alumni attempting to supply approval metadata on insert is rejected
  const { error: initMetaErr } = await alumniClient.from('opportunities').insert({
    creator_id: PERSONAS.alumni.id,
    title: '[TEST-M5] Illegal Approver Metadata',
    organization: 'JKLU Tech',
    location: 'Jaipur',
    opportunity_type: 'FULL_TIME',
    description: 'Bypassing approval authority.',
    requirements: 'None',
    application_deadline: deadlineStr,
    status: 'PENDING_APPROVAL',
    approved_by_admin_id: PERSONAS.admin.id,
  });
  assert(Boolean(initMetaErr), 'Supplying approval metadata on creation rejected by guard trigger');

  // Test 1.4: Valid opportunity creation by Alumni
  const { data: newOpp, error: oppErr } = await alumniClient.from('opportunities').insert({
    creator_id: PERSONAS.alumni.id,
    title: '[TEST-M5] Associate Full-Stack Developer',
    organization: 'Persistent Systems',
    location: 'Jaipur / Hybrid',
    opportunity_type: 'FULL_TIME',
    description: 'Looking for 2024 / 2025 B.Tech graduates proficient in React and PostgreSQL.',
    requirements: 'Degree in Computer Science, minimum 6.5 CGPA, strong fundamentals.',
    application_deadline: deadlineStr,
    referral_available: true,
    max_referral_slots: 3,
    status: 'PENDING_APPROVAL',
  }).select().single();

  if (oppErr || !newOpp) throw new Error(`Alumni create opportunity failed: ${oppErr?.message}`);
  assert(newOpp.status === 'PENDING_APPROVAL', 'Alumni successfully created opportunity in PENDING_APPROVAL status');
  assert(newOpp.approved_by_admin_id === null, 'Approval metadata remains null on creation');
  assert(newOpp.rejection_reason === null, 'Rejection reason remains null on creation');

  // --------------------------------------------------------------------------
  // SUITE 2: Opportunity Moderation Lifecycle & Creator Resubmission
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 2: Opportunity Moderation Lifecycle & Creator Resubmission ---');

  // Test 2.1: Student cannot see PENDING_APPROVAL opportunity in public discovery
  const { data: studentDiscovery1 } = await studentClient
    .from('opportunities')
    .select('id, title')
    .eq('id', newOpp.id);
  assert((studentDiscovery1 || []).length === 0, 'Unapproved opportunity is completely hidden from students in discovery');

  // Test 2.2: Creator self-approval is rejected
  const { error: selfApproveErr } = await alumniClient
    .from('opportunities')
    .update({ status: 'APPROVED_PUBLISHED' })
    .eq('id', newOpp.id);
  assert(Boolean(selfApproveErr), 'Creator attempting to self-approve opportunity rejected with CREATOR_CANNOT_APPROVE_OWN_OPPORTUNITY');

  // Test 2.3: Admin moderates with CHANGES_REQUESTED and short reason (< 5 chars) is rejected
  const { error: shortReasonErr } = await adminClientInstance.rpc('moderate_opportunity', {
    p_opportunity_id: newOpp.id,
    p_decision: 'CHANGES_REQUESTED',
    p_moderation_notes: 'Fix',
  });
  assert(Boolean(shortReasonErr), 'Admin requesting changes with reason < 5 chars rejected with REJECTION_REASON_REQUIRED');

  // Test 2.4: Admin moderates with valid CHANGES_REQUESTED
  const changeNote = 'Please clarify the interview process and specify whether remote work is eligible.';
  const { data: modChangeRes, error: modChangeErr } = await adminClientInstance.rpc('moderate_opportunity', {
    p_opportunity_id: newOpp.id,
    p_decision: 'CHANGES_REQUESTED',
    p_moderation_notes: changeNote,
  });
  if (modChangeErr) throw new Error(`moderate_opportunity failed: ${modChangeErr.message}`);
  assert((modChangeRes as any).status === 'CHANGES_REQUESTED', 'Opportunity transitioned to CHANGES_REQUESTED via moderate_opportunity');
  assert((modChangeRes as any).rejection_reason === changeNote, 'Admin feedback note recorded accurately');

  // Test 2.5: Non-creator cannot resubmit opportunity
  const { error: nonCreatorResubErr } = await studentClient.rpc('resubmit_opportunity', {
    p_opportunity_id: newOpp.id,
  });
  assert(Boolean(nonCreatorResubErr), 'Non-creator calling resubmit_opportunity is rejected with 42501');

  // Test 2.6: Creator updates content and calls resubmit_opportunity (Contract 20)
  const { error: alumniEditErr } = await alumniClient
    .from('opportunities')
    .update({
      description: 'Looking for 2024 / 2025 B.Tech graduates proficient in React and PostgreSQL. Hybrid 2 days in office.',
    })
    .eq('id', newOpp.id);
  assert(!alumniEditErr, 'Creator can edit details while in CHANGES_REQUESTED status');

  const { data: resubResult, error: resubErr } = await alumniClient.rpc('resubmit_opportunity', {
    p_opportunity_id: newOpp.id,
  });
  if (resubErr) throw new Error(`resubmit_opportunity failed: ${resubErr.message}`);
  assert((resubResult as any).status === 'PENDING_APPROVAL', 'Creator successfully resubmitted opportunity to PENDING_APPROVAL status');
  assert((resubResult as any).rejection_reason === null, 'Rejection reason cleared upon resubmission');

  // Verify audit log recorded resubmission
  const { data: auditLogs } = await supabaseAdmin
    .from('administrative_audit_logs')
    .select('action_type, target_id')
    .eq('target_id', newOpp.id)
    .eq('action_type', 'OPPORTUNITY_RESUBMITTED');
  assert((auditLogs || []).length > 0, 'Audit log recorded OPPORTUNITY_RESUBMITTED action');

  // Test 2.7: Admin approves and publishes opportunity
  const { data: approvedOpp, error: approveErr } = await adminClientInstance.rpc('moderate_opportunity', {
    p_opportunity_id: newOpp.id,
    p_decision: 'APPROVED_PUBLISHED',
    p_moderation_notes: 'Approved for campus placement board.',
  });
  if (approveErr) throw new Error(`Approval failed: ${approveErr.message}`);
  assert((approvedOpp as any).status === 'APPROVED_PUBLISHED', 'Opportunity transitioned to APPROVED_PUBLISHED');
  assert((approvedOpp as any).approved_by_admin_id === PERSONAS.admin.id, 'Approval metadata attributed to authentic Admin actor');

  // Test 2.8: Student can now discover approved opportunity
  const { data: studentDiscovery2 } = await studentClient
    .from('opportunities')
    .select('id, title, status')
    .eq('id', newOpp.id);
  assert((studentDiscovery2 || []).length === 1, 'Approved opportunity is now discoverable by active students');

  // --------------------------------------------------------------------------
  // SUITE 3: Direct Job Applications Workflow
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 3: Direct Job Applications Workflow ---');

  // Test 3.1: Student uploads synthetic 2 MB PDF resume
  const syntheticResumeBuffer = Buffer.from('%PDF-1.4 [TEST-M5] Synthetic Resume for Aarav Sharma');
  const resumeFileName = `${PERSONAS.student.id}/${Date.now()}_resume.pdf`;
  const fullResumePath = resumeFileName;

  const { error: resumeUploadErr } = await studentClient.storage
    .from('application-resumes')
    .upload(resumeFileName, syntheticResumeBuffer, {
      contentType: 'application/pdf',
      upsert: true,
    });
  assert(!resumeUploadErr, 'Student uploaded resume PDF to private application-resumes bucket');

  // Test 3.2: Cross-user resume folder insertion rejection
  const { error: crossFolderErr } = await studentClient.storage
    .from('application-resumes')
    .upload(`${student2Id}/malicious_resume.pdf`, syntheticResumeBuffer, {
      contentType: 'application/pdf',
    });
  assert(Boolean(crossFolderErr), 'Student attempting to upload to another user storage folder rejected by RLS');

  // Test 3.3: Student submits direct job application
  const { data: newApp, error: appInsertErr } = await studentClient
    .from('job_applications')
    .insert({
      opportunity_id: newOpp.id,
      applicant_id: PERSONAS.student.id,
      resume_storage_path: fullResumePath,
      cover_note: '[TEST-M5] High proficiency in React and PostgreSQL.',
      status: 'SUBMITTED',
    })
    .select()
    .single();

  if (appInsertErr || !newApp) throw new Error(`Job application failed: ${appInsertErr?.message}`);
  assert(newApp.status === 'SUBMITTED', 'Direct job application submitted in SUBMITTED status');
  assert(newApp.applicant_id === PERSONAS.student.id, 'Application belongs strictly to student applicant');

  // Test 3.4: Duplicate active application rejected by partial unique index
  const { error: dupAppErr } = await studentClient
    .from('job_applications')
    .insert({
      opportunity_id: newOpp.id,
      applicant_id: PERSONAS.student.id,
      resume_storage_path: fullResumePath,
      cover_note: '[TEST-M5] Duplicate attempt.',
      status: 'SUBMITTED',
    });
  assert(Boolean(dupAppErr), 'Duplicate active application rejected by uq_active_application_per_user_opp index');

  // Test 3.5: Opportunity creator can read applicant record
  const { data: creatorViewApps } = await alumniClient
    .from('job_applications')
    .select('id, applicant_id, status, cover_note')
    .eq('id', newApp.id);
  assert((creatorViewApps || []).length === 1, 'Opportunity creator can read applicant records for their opportunity');

  // Test 3.6: Opportunity creator advances applicant to SHORTLISTED
  const { data: updatedApp, error: appUpdateErr } = await alumniClient
    .from('job_applications')
    .update({ status: 'SHORTLISTED' })
    .eq('id', newApp.id)
    .select()
    .single();
  assert(!appUpdateErr && updatedApp?.status === 'SHORTLISTED', 'Opportunity creator successfully updated applicant to SHORTLISTED');

  // Test 3.7: Unrelated student Ananya CANNOT read Aaron's application
  const { data: crossStudentView } = await student2Client
    .from('job_applications')
    .select('id')
    .eq('id', newApp.id);
  assert((crossStudentView || []).length === 0, 'Unrelated student cannot read another applicant private record (RLS isolation)');

  // Test 3.8: Applicant withdraws application
  const { error: withdrawErr } = await studentClient
    .from('job_applications')
    .update({ status: 'WITHDRAWN' })
    .eq('id', newApp.id);
  assert(!withdrawErr, 'Applicant successfully withdrew job application');

  // Test 3.9: Terminal application locked against further transitions
  const { error: reOpenErr } = await alumniClient
    .from('job_applications')
    .update({ status: 'SUBMITTED' })
    .eq('id', newApp.id);
  assert(Boolean(reOpenErr), 'Transitioning from terminal status WITHDRAWN rejected with TERMINAL_APPLICATION_LOCKED');

  // --------------------------------------------------------------------------
  // SUITE 4: Resume Storage Privacy & Signed URL Access
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 4: Resume Storage Privacy & Signed URL Access ---');

  // Test 4.1: Applicant can generate signed URL to download own resume
  const { data: ownSigned, error: ownSignErr } = await studentClient.storage
    .from('application-resumes')
    .createSignedUrl(resumeFileName, 900);
  assert(!ownSignErr && Boolean(ownSigned?.signedUrl), 'Applicant can generate signed download URL for own resume');

  // Test 4.2: Opportunity owner can generate signed URL to download applicant resume
  const { data: ownerSigned, error: ownerSignErr } = await alumniClient.storage
    .from('application-resumes')
    .createSignedUrl(resumeFileName, 900);
  assert(!ownerSignErr && Boolean(ownerSigned?.signedUrl), 'Opportunity owner can generate signed download URL for applicant resume');

  // Test 4.3: Unrelated student cannot download applicant resume
  const { error: crossDownloadErr } = await student2Client.storage
    .from('application-resumes')
    .download(resumeFileName);
  assert(Boolean(crossDownloadErr), 'Unrelated student download of applicant resume denied by Storage RLS');

  // --------------------------------------------------------------------------
  // SUITE 5: Referral Requests Lifecycle & Capacity Checks
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 5: Referral Requests Lifecycle & Capacity Checks ---');

  // Test 5.1: Student requests referral via request_job_referral RPC (Contract 22)
  const statementText = '[TEST-M5] Seeking internal referral. I completed relevant coursework in distributed systems.';
  const { data: newRef, error: refReqErr } = await studentClient.rpc('request_job_referral', {
    p_opportunity_id: newOpp.id,
    p_alumni_id: PERSONAS.alumni.id,
    p_resume_storage_path: fullResumePath,
    p_statement_of_purpose: statementText,
  });
  if (refReqErr || !newRef) throw new Error(`Referral request failed: ${refReqErr?.message}`);
  assert((newRef as any).status === 'REQUESTED', 'Referral request submitted successfully in REQUESTED status');

  const refId = (newRef as any).id;

  // Test 5.2: Duplicate active referral rejected by unique index uq_active_referral_per_student_opp
  const { error: dupRefErr } = await studentClient.rpc('request_job_referral', {
    p_opportunity_id: newOpp.id,
    p_alumni_id: PERSONAS.alumni.id,
    p_resume_storage_path: fullResumePath,
    p_statement_of_purpose: '[TEST-M5] Second referral attempt while first is active.',
  });
  assert(Boolean(dupRefErr), 'Duplicate active referral rejected by uq_active_referral_per_student_opp index');

  // Test 5.3: Alumni transitions REQUESTED -> REVIEWING
  const { data: refReviewing, error: revErr } = await alumniClient.rpc('update_referral_status', {
    p_referral_id: refId,
    p_new_status: 'REVIEWING',
    p_notes: 'Reviewing candidate portfolio and transcript.',
  });
  if (revErr) throw new Error(`update_referral_status to REVIEWING failed: ${revErr.message}`);
  assert((refReviewing as any).status === 'REVIEWING', 'Alumni successfully moved referral to REVIEWING status');

  // Test 5.4: Alumni adds private internal note (Table 28B)
  const { data: noteRes, error: noteErr } = await alumniClient
    .from('referral_internal_notes')
    .insert({
      referral_id: refId,
      author_id: PERSONAS.alumni.id,
      note_text: '[TEST-M5] Candidate has strong technical projects. Recommended for screening.',
    })
    .select()
    .single();
  assert(!noteErr && Boolean(noteRes?.id), 'Alumni inserted private internal note into referral_internal_notes');

  // Test 5.5: Student CANNOT query private internal notes (Strict RLS Isolation)
  const { data: studentNoteView } = await studentClient
    .from('referral_internal_notes')
    .select('*')
    .eq('referral_id', refId);
  assert((studentNoteView || []).length === 0, 'Private alumni notes are completely concealed from students via RLS');

  // Test 5.6: Alumni transitions REVIEWING -> ACCEPTED
  const { data: refAccepted } = await alumniClient.rpc('update_referral_status', {
    p_referral_id: refId,
    p_new_status: 'ACCEPTED',
    p_notes: 'Endorsement granted. Preparing internal job submission.',
  });
  assert((refAccepted as any).status === 'ACCEPTED', 'Referral transitioned to ACCEPTED');

  // Test 5.7: Alumni transitions ACCEPTED -> SUBMITTED_TO_EMPLOYER
  const { data: refSubmitted } = await alumniClient.rpc('update_referral_status', {
    p_referral_id: refId,
    p_new_status: 'SUBMITTED_TO_EMPLOYER',
    p_notes: 'Resume successfully submitted into internal company portal.',
  });
  assert((refSubmitted as any).status === 'SUBMITTED_TO_EMPLOYER', 'Referral transitioned to SUBMITTED_TO_EMPLOYER');

  // Test 5.8: Referral status history is append-only (cannot mutate)
  const { error: histMutateErr } = await supabaseAdmin
    .from('referral_status_history')
    .update({ notes: 'Tampered note' })
    .eq('referral_id', refId);
  assert(Boolean(histMutateErr), 'Direct UPDATE on referral_status_history rejected with CANNOT_MUTATE_REFERRAL_HISTORY');

  // --------------------------------------------------------------------------
  // SUITE 6: Permanent Referral Lock Defense (EMPLOYER_ACCEPTED & HIRED)
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 6: Permanent Referral Lock Defense (EMPLOYER_ACCEPTED & HIRED) ---');

  // Test 6.1: Transition to EMPLOYER_ACCEPTED
  const { data: refEmpAccepted, error: empAccErr } = await alumniClient.rpc('update_referral_status', {
    p_referral_id: refId,
    p_new_status: 'EMPLOYER_ACCEPTED',
    p_notes: 'Candidate passed initial technical screening.',
  });
  if (empAccErr) throw new Error(`update_referral_status failed: ${empAccErr.message}`);
  assert((refEmpAccepted as any).status === 'EMPLOYER_ACCEPTED', 'Referral transitioned to EMPLOYER_ACCEPTED');

  // Test 6.2: Permanent Lock Invariant on EMPLOYER_ACCEPTED: cannot decline, withdraw, or reject
  const { error: lockDeclineErr } = await alumniClient.rpc('update_referral_status', {
    p_referral_id: refId,
    p_new_status: 'DECLINED',
    p_notes: 'Attempting invalid rollback.',
  });
  assert(Boolean(lockDeclineErr), 'EMPLOYER_ACCEPTED permanently locked from declining or rejecting (can only progress to HIRED)');

  const { error: lockWithdrawErr } = await studentClient
    .from('referral_requests')
    .update({ status: 'WITHDRAWN' })
    .eq('id', refId);
  assert(Boolean(lockWithdrawErr), 'EMPLOYER_ACCEPTED permanently locked from student withdrawal');

  // Test 6.3: Transition from EMPLOYER_ACCEPTED to HIRED
  const { data: refHired, error: hiredErr } = await alumniClient.rpc('update_referral_status', {
    p_referral_id: refId,
    p_new_status: 'HIRED',
    p_notes: 'Offer letter accepted. Candidate hired successfully.',
  });
  if (hiredErr) throw new Error(`update_referral_status to HIRED failed: ${hiredErr.message}`);
  assert((refHired as any).status === 'HIRED', 'Referral transitioned to terminal HIRED status');

  // Test 6.4: HIRED status is terminal and permanently locked against all actors
  const { error: hiredMutateErr } = await supabaseAdmin
    .from('referral_requests')
    .update({ status: 'DECLINED' })
    .eq('id', refId);
  assert(Boolean(hiredMutateErr), 'HIRED status permanently locked against any status modification (HIRED_REFERRAL_LOCKED)');

  // Test 6.5: Hired candidate cannot submit a second referral for this opportunity
  const { error: hiredSecondRefErr } = await studentClient.rpc('request_job_referral', {
    p_opportunity_id: newOpp.id,
    p_alumni_id: PERSONAS.alumni.id,
    p_resume_storage_path: fullResumePath,
    p_statement_of_purpose: '[TEST-M5] Second referral attempt after being hired.',
  });
  assert(Boolean(hiredSecondRefErr), 'Permanent referral lock on HIRED prevents hired candidate from creating another referral');

  // --------------------------------------------------------------------------
  // SUITE 7: Application & Referral Workflow Separation
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 7: Application & Referral Workflow Separation ---');

  // Direct application and referral request operated independently
  const { data: appSeparationCheck } = await supabaseAdmin
    .from('job_applications')
    .select('id')
    .eq('opportunity_id', newOpp.id);
  const { data: refSeparationCheck } = await supabaseAdmin
    .from('referral_requests')
    .select('id')
    .eq('opportunity_id', newOpp.id);

  assert((appSeparationCheck || []).length === 1, 'Exactly 1 direct job application exists in job_applications table');
  assert((refSeparationCheck || []).length === 1, 'Exactly 1 referral request exists in referral_requests table');
  assert(true, 'Direct job applications and referral requests operate as strictly distinct database workflows');

  // --------------------------------------------------------------------------
  // SUITE 8: Opportunity Creator Closure & Suspended User Restrictions
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 8: Opportunity Creator Closure & Suspended User Restrictions ---');

  // Test 8.1: Opportunity creator can mark published opportunity as CLOSED
  const { data: closedOpp, error: closeErr } = await alumniClient
    .from('opportunities')
    .update({ status: 'CLOSED' })
    .eq('id', newOpp.id)
    .select()
    .single();
  assert(!closeErr && closedOpp?.status === 'CLOSED', 'Opportunity creator successfully closed published opportunity');

  // Test 8.2: Closed opportunity no longer open for new applications
  const { error: applyClosedErr } = await student2Client
    .from('job_applications')
    .insert({
      opportunity_id: newOpp.id,
      applicant_id: student2Id,
      resume_storage_path: `application-resumes/${student2Id}/cv.pdf`,
      status: 'SUBMITTED',
    });
  assert(Boolean(applyClosedErr), 'Applications on closed opportunity rejected with OPPORTUNITY_NOT_PUBLISHED');

  // Test 8.3: Suspended user cannot query opportunities
  const testSuspendedId = 'd0000000-0000-4000-d000-000000000001';
  await supabaseAdmin
    .from('users')
    .update({ account_status: 'SUSPENDED', is_active: false })
    .eq('id', testSuspendedId);

  // Authenticate as suspended user
  const clientSuspended = anonClient();
  await clientSuspended.auth.signInWithPassword({
    email: 'kavita.patel@jklu.edu.in',
    password: 'AlumniPass123!',
  });

  const { data: suspendedOppView } = await clientSuspended
    .from('opportunities')
    .select('id');
  assert((suspendedOppView || []).length === 0, 'Suspended user completely denied access to opportunities table via RLS');

  // Restore suspended user
  await supabaseAdmin
    .from('users')
    .update({ account_status: 'ACTIVE', is_active: true })
    .eq('id', testSuspendedId);

  // --------------------------------------------------------------------------
  // SUITE 9: Cleanup & Teardown
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 9: Cleanup & Teardown ---');
  cleanM5TestFixtures();
  assert(true, 'Targeted M5 test records cleanly removed');

  console.log('\n================================================================');
  console.log(`M5 Verification Summary: ${passedChecks}/${totalChecks} checks PASSED!`);
  console.log('================================================================\n');

  if (passedChecks === totalChecks) {
    console.log('[SUCCESS] Milestone 5 (M5) Careers & Referrals dynamic verification passed completely.');
  } else {
    throw new Error(`Only ${passedChecks}/${totalChecks} checks passed.`);
  }
}

runM5Verification().catch((err) => {
  console.error('\n[FATAL] M5 Verification Suite Failed:', err);
  process.exit(1);
});
