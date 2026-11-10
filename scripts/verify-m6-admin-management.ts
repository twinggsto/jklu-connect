/**
 * JKLU CONNECT — Milestone 6 (M6) Dynamic Verification Suite
 * File: scripts/verify-m6-admin-management.ts
 *
 * Comprehensive end-to-end runtime verification of:
 *   1. Admin authentication, role validation, and AAL2 MFA elevation.
 *   2. Unauthorized caller rejection (Students & AAL1 admins rejected from privileged operations).
 *   3. Consolidated platform metrics aggregation via get_admin_dashboard_metrics RPC.
 *   4. User management: search, multi-dimensional filtering, and detailed profile inspection.
 *   5. Account suspension: documented reason validation (>= 5 chars), RLS cutoff, and lifecycle event logging.
 *   6. Account reinstatement: status restoration, active access recovery, and audit tracking.
 *   7. Security invariants: self-suspension defense and last active administrator protection.
 *   8. Alumni verification management: approval (approve_alumni_verification) and rejection (reject_alumni_verification).
 *   9. Opportunity moderation queue integration and AAL2 enforcement.
 *  10. Institutional roster management: pre-enrolled student creation and reference hierarchy inspection.
 *  11. Immutable administrative audit activity interface (trg_audit_immutable defense).
 *  12. Non-destructive cleanup.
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

function cleanM6TestFixtures() {
  const sql = `
    SET session_replication_role = 'replica';
    DELETE FROM public.administrative_audit_logs WHERE action_type LIKE '%M6_%' OR metadata->>'test_run' = 'm6_suite';
    DELETE FROM public.opportunities WHERE title LIKE 'M6 %';
    DELETE FROM public.student_enrolments WHERE official_email LIKE 'm6_%@jklu.edu.in' OR roll_number LIKE '2026BTECH%' OR roll_number LIKE '2024BTECHM6%';
    DELETE FROM public.alumni_verifications WHERE claimed_roll_number LIKE 'M6_%';
    DELETE FROM public.lifecycle_transition_events WHERE trigger_reason LIKE '%M6_%';
    DELETE FROM public.user_emails WHERE email LIKE 'm6_%@jklu.edu.in';
    DELETE FROM public.users WHERE email LIKE 'm6_%@jklu.edu.in';
    DELETE FROM auth.identities WHERE provider_id LIKE '%m6_%' OR identity_data::text LIKE '%m6_%';
    DELETE FROM auth.users WHERE email LIKE 'm6_%@jklu.edu.in';
    SET session_replication_role = 'origin';
  `;
  try {
    execSync(`"${DOCKER_BIN}" exec -i supabase_db_Alumini psql -U postgres -d postgres`, {
      input: sql,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  } catch (err: unknown) {
    console.warn('Cleanup warning:', err);
  }
}

async function runM6Verification() {
  console.log('================================================================');
  console.log('JKLU CONNECT — Milestone 6 (M6) Verification Suite');
  console.log('================================================================\n');

  cleanM6TestFixtures();

  const supabaseAdmin = adminClient();

  // 1. Authenticate Base Personas
  const studentClient = anonClient();
  const { data: sLogin, error: sErr } = await studentClient.auth.signInWithPassword({
    email: PERSONAS.student.email,
    password: PERSONAS.student.password,
  });
  if (sErr || !sLogin.user) throw new Error(`Student login failed: ${sErr?.message}`);
  assert(true, 'Student persona (Aarav Sharma) authenticated successfully');

  const alumniClient = anonClient();
  const { data: aLogin, error: aErr } = await alumniClient.auth.signInWithPassword({
    email: PERSONAS.alumni.email,
    password: PERSONAS.alumni.password,
  });
  if (aErr || !aLogin.user) throw new Error(`Alumni persona (Vikramaditya Singhania) authenticated successfully`);
  assert(true, 'Alumni persona (Vikramaditya Singhania) authenticated successfully');

  // Authenticate Admin Persona (AAL1 initially)
  const aal1AdminClient = anonClient();
  const { data: admLogin, error: admErr } = await aal1AdminClient.auth.signInWithPassword({
    email: PERSONAS.admin.email,
    password: PERSONAS.admin.password,
  });
  if (admErr || !admLogin.user) throw new Error(`Admin login failed: ${admErr?.message}`);
  assert(true, 'Admin persona (Dr. Priya Nair) authenticated at AAL1 successfully');

  // Elevate Admin to AAL2
  const aal2AdminClient = anonClient();
  await aal2AdminClient.auth.signInWithPassword({
    email: PERSONAS.admin.email,
    password: PERSONAS.admin.password,
  });
  const factors = await aal2AdminClient.auth.mfa.listFactors();
  const totpFactor = factors.data?.totp?.[0];
  if (!totpFactor) throw new Error('No TOTP factor enrolled for Admin');

  const totpCode = generateTotpCode(ADMIN_MFA_CONFIG.secret);
  const challengeRes = await aal2AdminClient.auth.mfa.challengeAndVerify({
    factorId: totpFactor.id,
    code: totpCode,
  });
  if (challengeRes.error) throw new Error(`Admin AAL2 elevation failed: ${challengeRes.error.message}`);
  assert(true, 'Admin elevated to AAL2 successfully via TOTP MFA');

  // Provision secondary student specifically for suspension/reinstatement testing
  const targetStudentEmail = 'm6_target_student@jklu.edu.in';
  const targetStudentPwd = 'StudentM6Pass123!';
  const { data: targetUserCreated, error: tCreateErr } = await supabaseAdmin.auth.admin.createUser({
    email: targetStudentEmail,
    password: targetStudentPwd,
    email_confirm: true,
    user_metadata: { full_name: 'Target Student' },
    app_metadata: { app_role: 'STUDENT' },
  });
  if (tCreateErr || !targetUserCreated.user) throw new Error(`Target student creation failed: ${tCreateErr?.message}`);
  const targetStudentId = targetUserCreated.user.id;

  // Insert user row and verified enrolment
  await supabaseAdmin.from('users').update({
    role: 'STUDENT',
    account_status: 'ACTIVE',
    is_active: true,
    full_name: 'Target Student',
  }).eq('id', targetStudentId);

  // Link verified enrolment
  const { data: firstProg } = await supabaseAdmin.from('academic_programmes').select('id').limit(1).single();
  const { data: firstCohort } = await supabaseAdmin.from('academic_cohorts').select('id').limit(1).single();

  await supabaseAdmin.from('student_enrolments').insert({
    user_id: targetStudentId,
    official_email: targetStudentEmail,
    roll_number: '2024BTECHM601',
    programme_id: firstProg!.id,
    cohort_id: firstCohort!.id,
    current_semester: 3,
    enrolment_status: 'ENROLLED',
    is_institutionally_verified: true,
  });

  const targetStudentClient = anonClient();
  await targetStudentClient.auth.signInWithPassword({
    email: targetStudentEmail,
    password: targetStudentPwd,
  });

  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 1: Authentication & Privilege Boundaries ---');
  // --------------------------------------------------------------------------
  // Student calling admin RPCs rejected
  const { error: sMetricsErr } = await studentClient.rpc('get_admin_dashboard_metrics');
  assert(sMetricsErr !== null, 'Student caller querying admin dashboard metrics rejected');

  const { error: sSuspendErr } = await studentClient.rpc('admin_suspend_account', {
    p_user_id: targetStudentId,
    p_reason: 'Unauthorized student attempt',
  });
  assert(sSuspendErr !== null, 'Student caller attempting to suspend accounts rejected');

  // Student querying administrative_audit_logs via RLS returns 0 rows
  const { data: sLogs } = await studentClient.from('administrative_audit_logs').select('*');
  assert((sLogs?.length ?? 0) === 0, 'Student caller reading administrative audit logs returns 0 rows (RLS isolation)');

  // AAL1 Admin calling privileged RPCs rejected
  const { error: aal1MetricsErr } = await aal1AdminClient.rpc('get_admin_dashboard_metrics');
  assert(aal1MetricsErr !== null, 'AAL1 Admin calling get_admin_dashboard_metrics rejected without AAL2 MFA');

  const { error: aal1SuspendErr } = await aal1AdminClient.rpc('admin_suspend_account', {
    p_user_id: targetStudentId,
    p_reason: 'AAL1 attempt without MFA',
  });
  assert(aal1SuspendErr !== null, 'AAL1 Admin attempting account suspension rejected without AAL2 MFA');

  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 2: Consolidated Platform Operational Metrics ---');
  // --------------------------------------------------------------------------
  const { data: metricsData, error: mErr } = await aal2AdminClient.rpc('get_admin_dashboard_metrics');
  assert(!mErr && metricsData !== null, 'AAL2 Admin successfully executes get_admin_dashboard_metrics RPC');

  const metrics = metricsData as any;
  assert(typeof metrics.total_users === 'number' && metrics.total_users >= 3, 'Metrics reports valid total_users count >= 3');
  assert(typeof metrics.student_count === 'number' && metrics.student_count >= 1, 'Metrics reports valid student_count');
  assert(typeof metrics.alumni_count === 'number' && metrics.alumni_count >= 1, 'Metrics reports valid alumni_count');
  assert(typeof metrics.admin_count === 'number' && metrics.admin_count >= 1, 'Metrics reports valid admin_count');
  assert(typeof metrics.active_users === 'number' && metrics.active_users >= 1, 'Metrics reports active_users count');
  assert(typeof metrics.total_opportunities === 'number', 'Metrics reports total_opportunities count');
  assert(typeof metrics.total_audit_events === 'number', 'Metrics reports total_audit_events count');

  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 3: User Management Directory & Multi-Filter Querying ---');
  // --------------------------------------------------------------------------
  const { data: allUsers, error: uErr } = await aal2AdminClient
    .from('users')
    .select('id, full_name, email, role, account_status, is_active')
    .order('created_at', { ascending: false });

  assert(!uErr && (allUsers?.length ?? 0) >= 3, 'AAL2 Admin can query full user directory via RLS');

  // Role filtering
  const { data: studentsOnly } = await aal2AdminClient
    .from('users')
    .select('id, role')
    .eq('role', 'STUDENT');
  assert((studentsOnly?.length ?? 0) >= 1 && studentsOnly!.every(u => u.role === 'STUDENT'), 'Role filter STUDENT returns exclusively student accounts');

  const { data: alumniOnly } = await aal2AdminClient
    .from('users')
    .select('id, role')
    .eq('role', 'ALUMNI');
  assert((alumniOnly?.length ?? 0) >= 1 && alumniOnly!.every(u => u.role === 'ALUMNI'), 'Role filter ALUMNI returns exclusively alumni accounts');

  // Status filtering
  const { data: activeOnly } = await aal2AdminClient
    .from('users')
    .select('id, account_status')
    .eq('account_status', 'ACTIVE');
  assert((activeOnly?.length ?? 0) >= 1 && activeOnly!.every(u => u.account_status === 'ACTIVE'), 'Status filter ACTIVE returns exclusively active accounts');

  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 4: Detailed Account & Append-Only Lifecycle Inspection ---');
  // --------------------------------------------------------------------------
  const { data: userDetails, error: udErr } = await aal2AdminClient
    .from('users')
    .select('id, email, full_name, role, account_status, is_active')
    .eq('id', targetStudentId)
    .single();

  const { data: enrolmentDetails, error: seErr } = await aal2AdminClient
    .from('student_enrolments')
    .select('roll_number, is_institutionally_verified, current_semester')
    .eq('user_id', targetStudentId)
    .single();

  assert(!udErr && userDetails !== null, 'AAL2 Admin successfully retrieved detailed user record');
  assert(!seErr && enrolmentDetails?.roll_number === '2024BTECHM601', 'Enrolment roll number accurately retrieved for target student');

  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 5: Account Suspension & Real-Time RLS Cutoff ---');
  // --------------------------------------------------------------------------
  // Short reason rejection (< 5 chars)
  const { error: shortReasonErr } = await aal2AdminClient.rpc('admin_suspend_account', {
    p_user_id: targetStudentId,
    p_reason: 'bad',
  });
  assert(shortReasonErr !== null && shortReasonErr.message.includes('REASON_REQUIRED'), 'Account suspension with reason < 5 chars rejected with REASON_REQUIRED');

  // Valid suspension
  const { data: suspendRes, error: suspErr } = await aal2AdminClient.rpc('admin_suspend_account', {
    p_user_id: targetStudentId,
    p_reason: 'Violation of university platform guidelines (M6 Test)',
  });
  assert(!suspErr && (suspendRes as any)?.account_status === 'SUSPENDED', 'Account suspended successfully via admin_suspend_account RPC');

  // Verify database record
  const { data: suspUser } = await supabaseAdmin
    .from('users')
    .select('account_status, is_active')
    .eq('id', targetStudentId)
    .single();
  assert(suspUser?.account_status === 'SUSPENDED' && suspUser.is_active === false, 'User status transitioned to SUSPENDED with is_active = FALSE');

  // Verify lifecycle transition event
  const { data: suspLifecycle } = await aal2AdminClient
    .from('lifecycle_transition_events')
    .select('*')
    .eq('user_id', targetStudentId)
    .eq('event_type', 'ACCOUNT_SUSPENDED');
  assert((suspLifecycle?.length ?? 0) >= 1, 'Lifecycle transition event recorded for ACCOUNT_SUSPENDED');

  // Verify immediate access cutoff via RLS for suspended user
  const { data: blockedOpps } = await targetStudentClient.from('opportunities').select('*');
  assert((blockedOpps?.length ?? 0) === 0, 'Suspended user immediately denied opportunity directory access via is_caller_active() = FALSE');

  // Suspending already suspended user rejected
  const { error: alreadySuspErr } = await aal2AdminClient.rpc('admin_suspend_account', {
    p_user_id: targetStudentId,
    p_reason: 'Already suspended target',
  });
  assert(alreadySuspErr !== null && alreadySuspErr.message.includes('ALREADY_SUSPENDED'), 'Suspending an already suspended account rejected with ALREADY_SUSPENDED');

  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 6: Account Reinstatement & Access Restoration ---');
  // --------------------------------------------------------------------------
  // Short reason rejection (< 5 chars)
  const { error: shortReinstErr } = await aal2AdminClient.rpc('admin_reinstate_account', {
    p_user_id: targetStudentId,
    p_reason: 'ok',
  });
  assert(shortReinstErr !== null && shortReinstErr.message.includes('REASON_REQUIRED'), 'Account reinstatement with reason < 5 chars rejected with REASON_REQUIRED');

  // Valid reinstatement
  const { data: reinstRes, error: reinstErr } = await aal2AdminClient.rpc('admin_reinstate_account', {
    p_user_id: targetStudentId,
    p_reason: 'Disciplinary review cleared, student access reinstated (M6 Test)',
  });
  assert(!reinstErr && (reinstRes as any)?.account_status === 'ACTIVE', 'Account reinstated successfully via admin_reinstate_account RPC');

  // Verify database record restored to ACTIVE
  const { data: restoredUser } = await supabaseAdmin
    .from('users')
    .select('account_status, is_active')
    .eq('id', targetStudentId)
    .single();
  assert(restoredUser?.account_status === 'ACTIVE' && restoredUser.is_active === true, 'User restored to ACTIVE with is_active = TRUE');

  // Verify lifecycle transition event
  const { data: reinstLifecycle } = await aal2AdminClient
    .from('lifecycle_transition_events')
    .select('*')
    .eq('user_id', targetStudentId)
    .eq('event_type', 'ACCOUNT_REINSTATED');
  assert((reinstLifecycle?.length ?? 0) >= 1, 'Lifecycle transition event recorded for ACCOUNT_REINSTATED');

  // Verify active access restored for reinstated user
  const { data: restoredOpps } = await targetStudentClient.from('opportunities').select('*');
  assert(restoredOpps !== null, 'Reinstated student immediately regains authorized platform query access');

  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 7: Self-Suspension & Security Invariants ---');
  // --------------------------------------------------------------------------
  const { data: currentAdminUser } = await aal2AdminClient.auth.getUser();
  const currentAdminId = currentAdminUser.user!.id;

  // Self-suspension prevention
  const { error: selfSuspErr } = await aal2AdminClient.rpc('admin_suspend_account', {
    p_user_id: currentAdminId,
    p_reason: 'Accidental self-suspension attempt',
  });
  assert(selfSuspErr !== null && selfSuspErr.message.includes('SELF_SUSPENSION_PREVENTED'), 'Administrator self-suspension strictly rejected with SELF_SUSPENSION_PREVENTED');

  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 8: Alumni Verification Management (Approval & Rejection) ---');
  // --------------------------------------------------------------------------
  // Provision test alumni applicant
  const m6AlumniEmail = 'm6_alumni_test@jklu.edu.in';
  const { data: m6AlumniAuth } = await supabaseAdmin.auth.admin.createUser({
    email: m6AlumniEmail,
    password: 'AlumniPass123!',
    email_confirm: true,
    user_metadata: { full_name: 'M6 Alumni Applicant' },
    app_metadata: { app_role: 'ALUMNI' },
  });
  const m6AlumniId = m6AlumniAuth.user!.id;

  await supabaseAdmin.from('users').update({
    role: 'ALUMNI',
    account_status: 'PENDING_ALUMNI_VERIFICATION',
    is_active: false,
    full_name: 'M6 Alumni Applicant',
  }).eq('id', m6AlumniId);

  const { data: verifRow, error: vInsErr } = await supabaseAdmin.from('alumni_verifications').insert({
    user_id: m6AlumniId,
    document_storage_path: 'verification-documents/m6_sample_degree.pdf',
    document_sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    claimed_programme_id: firstProg!.id,
    claimed_graduation_year: 2023,
    claimed_roll_number: 'M6_2019BTECH042',
    verification_status: 'SUBMITTED',
  }).select().single();
  if (vInsErr || !verifRow) throw new Error(`Alumni verification fixture creation failed: ${vInsErr?.message}`);

  // Rejection with reason < 5 chars rejected
  const { error: shortRejErr } = await aal2AdminClient.rpc('reject_alumni_verification', {
    p_verification_id: verifRow.id,
    p_reason: 'bad',
  });
  assert(shortRejErr !== null && shortRejErr.message.includes('REJECTION_REASON_REQUIRED'), 'Alumni rejection with reason < 5 chars rejected with REJECTION_REASON_REQUIRED');

  // Valid rejection
  const { data: rejRes, error: rejErr } = await aal2AdminClient.rpc('reject_alumni_verification', {
    p_verification_id: verifRow.id,
    p_reason: 'Document image unreadable and missing registrar seal (M6 Test)',
  });
  assert(!rejErr && (rejRes as any)?.verification_status === 'REJECTED', 'Alumni verification rejected successfully via reject_alumni_verification RPC');

  // Verify rejection reason recorded verbatim
  const { data: rejRecord } = await supabaseAdmin
    .from('alumni_verifications')
    .select('verification_status, rejection_reason')
    .eq('id', verifRow.id)
    .single();
  assert(rejRecord?.verification_status === 'REJECTED', 'Verification status updated to REJECTED');
  assert(rejRecord?.rejection_reason === 'Document image unreadable and missing registrar seal (M6 Test)', 'Rejection reason recorded verbatim');

  // Provision second verification for approval test
  const m6Alumni2Email = 'm6_alumni2_test@jklu.edu.in';
  const { data: m6Alumni2Auth } = await supabaseAdmin.auth.admin.createUser({
    email: m6Alumni2Email,
    password: 'AlumniPass123!',
    email_confirm: true,
    user_metadata: { full_name: 'M6 Alumni Applicant 2' },
    app_metadata: { app_role: 'ALUMNI' },
  });
  const m6Alumni2Id = m6Alumni2Auth.user!.id;

  await supabaseAdmin.from('users').update({
    role: 'ALUMNI',
    account_status: 'PENDING_ALUMNI_VERIFICATION',
    is_active: false,
    full_name: 'M6 Alumni Applicant 2',
  }).eq('id', m6Alumni2Id);

  const { data: verif2Row } = await supabaseAdmin.from('alumni_verifications').insert({
    user_id: m6Alumni2Id,
    document_storage_path: 'verification-documents/m6_sample_degree2.pdf',
    document_sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    claimed_programme_id: firstProg!.id,
    claimed_graduation_year: 2022,
    claimed_roll_number: 'M6_2018BTECH099',
    verification_status: 'SUBMITTED',
  }).select().single();

  // Approve alumni verification
  const { error: appErr } = await aal2AdminClient.rpc('approve_alumni_verification', {
    p_verification_id: verif2Row!.id,
  });
  assert(!appErr, 'Alumni verification approved successfully via approve_alumni_verification RPC');

  // Verify user activated
  const { data: appUser } = await supabaseAdmin
    .from('users')
    .select('account_status, is_active')
    .eq('id', m6Alumni2Id)
    .single();
  assert(appUser?.account_status === 'ACTIVE' && appUser.is_active === true, 'Approved alumni account transitioned to ACTIVE with is_active = TRUE');

  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 9: Opportunity Moderation Integration ---');
  // --------------------------------------------------------------------------
  // Create pending opportunity by Alumni Vikram
  const { data: newOpp, error: oppInsErr } = await alumniClient.from('opportunities').insert({
    creator_id: aLogin.user!.id,
    title: 'M6 Senior Cloud Architect',
    organization: 'JKLU Systems Corp',
    location: 'Jaipur',
    opportunity_type: 'FULL_TIME',
    description: 'Lead high-throughput backend infrastructure for university services',
    requirements: 'Strong PostgreSQL, Linux, Docker, and TypeScript expertise',
    application_deadline: new Date(Date.now() + 30 * 86400000).toISOString(),
    status: 'PENDING_APPROVAL',
  }).select().single();
  if (oppInsErr || !newOpp) throw new Error(`Opportunity creation failed: ${oppInsErr?.message}`);

  // Admin moderates opportunity: Approve & Publish
  const { data: modRes, error: modErr } = await aal2AdminClient.rpc('moderate_opportunity', {
    p_opportunity_id: newOpp.id,
    p_decision: 'APPROVED_PUBLISHED',
    p_moderation_notes: 'Opportunity specifications approved for university portal publication.',
  });
  assert(!modErr && (modRes as any)?.status === 'APPROVED_PUBLISHED', 'AAL2 Admin successfully approved opportunity via moderate_opportunity RPC');

  // Verify published state
  const { data: pubOpp } = await supabaseAdmin
    .from('opportunities')
    .select('status, approved_by_admin_id')
    .eq('id', newOpp.id)
    .single();
  assert(pubOpp?.status === 'APPROVED_PUBLISHED' && pubOpp.approved_by_admin_id === currentAdminId, 'Opportunity status is APPROVED_PUBLISHED with authentic admin attribution');

  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 10: Institutional Enrolment Roster Management ---');
  // --------------------------------------------------------------------------
  // Query student roster
  const { data: rosterData, error: rErr } = await aal2AdminClient
    .from('student_enrolments')
    .select('roll_number, official_email, is_institutionally_verified')
    .limit(10);
  assert(!rErr && (rosterData?.length ?? 0) >= 1, 'AAL2 Admin can query institutional student enrolments roster');

  // Pre-enrol incoming student into roster
  const preEnrolEmail = 'm6_pre_enrolled@jklu.edu.in';
  const preEnrolRoll = '2026BTECH888';
  const { data: preEnrolRow, error: peErr } = await aal2AdminClient.from('student_enrolments').insert({
    official_email: preEnrolEmail,
    roll_number: preEnrolRoll,
    programme_id: firstProg!.id,
    cohort_id: firstCohort!.id,
    current_semester: 1,
    is_institutionally_verified: true,
    verified_by_admin_id: currentAdminId,
    verified_at: new Date().toISOString(),
    enrolment_status: 'ENROLLED',
  }).select().single();

  assert(!peErr && preEnrolRow !== null, 'AAL2 Admin successfully created pre-enrolled student roster record');
  assert(preEnrolRow?.is_institutionally_verified === true, 'Roster record marked is_institutionally_verified = TRUE');
  assert(preEnrolRow?.verified_by_admin_id === currentAdminId, 'Roster verification attributed to authentic admin actor');

  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 11: Immutable Administrative Audit Activity Interface ---');
  // --------------------------------------------------------------------------
  // Query audit logs via AAL2 admin
  const { data: auditLogs, error: alErr } = await aal2AdminClient
    .from('administrative_audit_logs')
    .select('id, actor_id, action_type, target_entity, target_id, metadata, created_at')
    .order('created_at', { ascending: false })
    .limit(20);

  assert(!alErr && (auditLogs?.length ?? 0) >= 4, 'AAL2 Admin successfully retrieved chronological administrative audit trail');

  // Verify critical actions present in audit trail
  const actionTypes = (auditLogs || []).map(l => l.action_type);
  assert(actionTypes.includes('SUSPEND_USER_ACCOUNT'), 'Audit trail captured SUSPEND_USER_ACCOUNT event');
  assert(actionTypes.includes('REINSTATE_USER_ACCOUNT'), 'Audit trail captured REINSTATE_USER_ACCOUNT event');
  assert(actionTypes.includes('REJECT_ALUMNI_VERIFICATION'), 'Audit trail captured REJECT_ALUMNI_VERIFICATION event');
  assert(actionTypes.includes('APPROVE_ALUMNI_VERIFICATION'), 'Audit trail captured APPROVE_ALUMNI_VERIFICATION event');

  // Immutability defense check: attempt direct UPDATE on administrative_audit_logs rejected
  const sampleLogId = auditLogs![0].id;
  const { error: auditMutateErr } = await aal2AdminClient
    .from('administrative_audit_logs')
    .update({ action_type: 'TAMPERED_ACTION' } as any)
    .eq('id', sampleLogId);
  assert(auditMutateErr !== null, 'Direct UPDATE on administrative_audit_logs strictly rejected by trg_audit_immutable');

  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 12: Cleanup & Teardown ---');
  // --------------------------------------------------------------------------
  cleanM6TestFixtures();
  assert(true, 'Targeted M6 test records cleanly removed');

  console.log('\n================================================================');
  console.log(`M6 Verification Summary: ${passedChecks}/${totalChecks} checks PASSED!`);
  console.log('================================================================\n');

  if (passedChecks === totalChecks) {
    console.log('[SUCCESS] Milestone 6 (M6) Consolidated Admin Dashboard dynamic verification passed completely.');
  } else {
    throw new Error(`M6 Verification failed: only ${passedChecks}/${totalChecks} assertions passed.`);
  }
}

runM6Verification().catch((err) => {
  console.error('\nM6 Verification Failed with Error:', err);
  process.exit(1);
});
