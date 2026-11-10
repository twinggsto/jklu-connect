/**
 * JKLU CONNECT — Milestone 3 (M3) Verification Suite
 * File: scripts/verify-m3-networking.ts
 *
 * Verifies all 6 core networking, directory discovery, connection lifecycle,
 * bilateral contact sharing consent, and privacy boundary requirements for Milestone 3.
 */

import { createClient } from '@supabase/supabase-js';
import type { Database } from '../src/types/database.types';
import { PERSONAS } from './provision-local-personas';
import { ADMIN_MFA_CONFIG, generateTotpCode } from './bootstrap-admin-mfa';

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

async function runM3Verification() {
  console.log('================================================================');
  console.log('JKLU CONNECT — Milestone 3 (M3) Verification Suite');
  console.log('================================================================\n');

  const supabaseAdmin = adminClient();

  // Clean any preexisting networking data between test personas to ensure deterministic baseline
  const studentId = PERSONAS.student.id;
  const alumniId = PERSONAS.alumni.id;
  const adminId = PERSONAS.admin.id;

  await supabaseAdmin.from('contact_sharing_consents').delete().or(`grantor_user_id.eq.${studentId},grantor_user_id.eq.${alumniId}`);
  await supabaseAdmin.from('user_blocks').delete().or(`blocker_id.eq.${studentId},blocker_id.eq.${alumniId}`);
  await supabaseAdmin.from('connections').delete().or(`user_one_id.eq.${studentId},user_two_id.eq.${studentId},user_one_id.eq.${alumniId},user_two_id.eq.${alumniId}`);
  await supabaseAdmin.from('connection_requests').delete().or(`sender_id.eq.${studentId},sender_id.eq.${alumniId},recipient_id.eq.${studentId},recipient_id.eq.${alumniId}`);

  // Authenticate student (Aarav Sharma)
  const studentClient = anonClient();
  const { data: sAuth, error: sAuthErr } = await studentClient.auth.signInWithPassword({
    email: PERSONAS.student.email,
    password: PERSONAS.student.password,
  });
  assert(!sAuthErr && !!sAuth.user, 'Student (Aarav Sharma) signed in successfully');

  // Authenticate alumni (Vikramaditya Singhania)
  const alumniClient = anonClient();
  const { data: aAuth, error: aAuthErr } = await alumniClient.auth.signInWithPassword({
    email: PERSONAS.alumni.email,
    password: PERSONAS.alumni.password,
  });
  assert(!aAuthErr && !!aAuth.user, 'Alumni (Vikramaditya Singhania) signed in successfully');

  // --------------------------------------------------------------------------
  // SUITE 1: Directory Discovery & Privacy Invariants
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 1: Directory Discovery & Privacy Invariants ---');

  // 1.1 Unauthenticated client cannot read profile_directory_view
  const unauthClient = anonClient();
  const { data: unauthDir } = await unauthClient.from('profile_directory_view').select('*');
  assert(
    !unauthDir || unauthDir.length === 0,
    'Unauthenticated client receives 0 rows from profile_directory_view (app_internal.is_caller_active check)'
  );

  // 1.2 Active authenticated student queries directory
  const { data: studentDir, error: dirErr } = await studentClient.from('profile_directory_view').select('*');
  assert(!dirErr && Array.isArray(studentDir), 'Authenticated student can query profile_directory_view');

  // 1.3 Vikramaditya (who granted directory_visibility_consent) is discoverable
  const vikramFound = studentDir?.find(p => p.id === alumniId);
  assert(!!vikramFound, 'Alumni with directory_visibility_consent=true is discoverable in directory');
  assert(vikramFound?.full_name === 'Vikramaditya Singhania', 'Discoverable alumni profile has correct full_name');
  assert(vikramFound?.role === 'ALUMNI', 'Discoverable alumni profile has role ALUMNI');

  // 1.4 Aarav Sharma (who has directory_visibility_consent=false by default) is NOT visible to others
  const { data: alumniDir } = await alumniClient.from('profile_directory_view').select('*');
  const aaravFoundInAlumniDir = alumniDir?.find(p => p.id === studentId);
  assert(!aaravFoundInAlumniDir, 'User with directory_visibility_consent=false is hidden from other members in directory');

  // 1.5 Suspended user is never discoverable
  const suspendedInDir = studentDir?.find(p => p.full_name?.toLowerCase().includes('suspended'));
  assert(!suspendedInDir, 'Suspended users are completely masked from profile_directory_view');

  // 1.6 Unverified student is never discoverable
  const unverifiedInDir = studentDir?.find(p => p.full_name?.toLowerCase().includes('unverified'));
  assert(!unverifiedInDir, 'Unverified users are completely masked from profile_directory_view');

  // --------------------------------------------------------------------------
  // SUITE 2: Directory Search and Filtering
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 2: Directory Search & Skill Filtering ---');

  // 2.1 Keyword search by name
  const { data: nameSearch } = await studentClient
    .from('profile_directory_view')
    .select('*')
    .ilike('full_name', '%Vikram%');
  assert(nameSearch?.length === 1 && nameSearch[0].id === alumniId, 'Keyword search by full_name returns matching profile');

  // 2.2 Keyword search with non-existent term
  const { data: emptySearch } = await studentClient
    .from('profile_directory_view')
    .select('*')
    .ilike('full_name', '%NonExistentNameXYZ%');
  assert(emptySearch?.length === 0, 'Keyword search with non-matching term returns 0 results');

  // 2.3 Role filter: ALUMNI
  const { data: alumniRoleFilter } = await studentClient
    .from('profile_directory_view')
    .select('*')
    .eq('role', 'ALUMNI');
  assert(
    (alumniRoleFilter?.length ?? 0) >= 1 && alumniRoleFilter!.every(p => p.role === 'ALUMNI'),
    'Role filter ALUMNI returns only alumni members'
  );

  // 2.4 Role filter: STUDENT (with Aarav hidden, should be 0 unless another active student consented)
  const { data: studentRoleFilter } = await studentClient
    .from('profile_directory_view')
    .select('*')
    .eq('role', 'STUDENT');
  assert(
    studentRoleFilter?.every(p => p.role === 'STUDENT'),
    'Role filter STUDENT returns only student members'
  );

  // --------------------------------------------------------------------------
  // SUITE 3: Connection Request Lifecycle
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 3: Connection Request Lifecycle ---');

  // 3.1 Self-connection request rejected by check constraint
  const { error: selfReqErr } = await studentClient.from('connection_requests').insert({
    sender_id: studentId,
    recipient_id: studentId,
    personal_note: 'Connecting with myself',
  });
  assert(!!selfReqErr, 'Self-connection request rejected by chk_diff_users constraint');

  // 3.2 Oversized note rejected (> 300 characters)
  const longNote = 'A'.repeat(301);
  const { error: longNoteErr } = await studentClient.from('connection_requests').insert({
    sender_id: studentId,
    recipient_id: alumniId,
    personal_note: longNote,
  });
  assert(!!longNoteErr, 'Connection request with personal_note > 300 characters rejected by schema length constraint');

  // 3.3 Valid connection request from Student to Alumni
  const note = 'Hello Vikramaditya, I am keen to learn about FinTech systems architecture.';
  const { data: sentReq, error: sendErr } = await studentClient.from('connection_requests').insert({
    sender_id: studentId,
    recipient_id: alumniId,
    personal_note: note,
  }).select().single();
  assert(!sendErr && !!sentReq, 'Student sent connection request to Alumni with personal note');
  assert(sentReq?.status === 'PENDING', 'New connection request initialized with status PENDING');
  assert(sentReq?.personal_note === note, 'Connection request preserved personal note verbatim');

  // 3.4 Duplicate pending request rejected by partial unique index
  const { error: dupErr } = await studentClient.from('connection_requests').insert({
    sender_id: studentId,
    recipient_id: alumniId,
    personal_note: 'Another request attempt',
  });
  assert(!!dupErr, 'Duplicate pending request rejected by uq_pending_connection_request unique index');

  // 3.5 Recipient (Alumni) can view received request
  const { data: receivedList, error: recListErr } = await alumniClient
    .from('connection_requests')
    .select('*')
    .eq('recipient_id', alumniId)
    .eq('status', 'PENDING');
  assert(!recListErr && receivedList?.length === 1, 'Recipient can read incoming pending connection request');
  assert(receivedList?.[0]?.sender_id === studentId, 'Incoming request correctly identifies Student sender');

  // 3.6 Sender cancels own pending request
  const { error: cancelErr } = await studentClient
    .from('connection_requests')
    .update({ status: 'CANCELLED' })
    .eq('id', sentReq.id);
  assert(!cancelErr, 'Sender can transition own pending request to CANCELLED');

  // 3.7 Verify request is CANCELLED and no longer pending
  const { data: cancelledReq } = await studentClient
    .from('connection_requests')
    .select('*')
    .eq('id', sentReq.id)
    .single();
  assert(cancelledReq?.status === 'CANCELLED', 'Request status updated to CANCELLED');

  // 3.8 Send fresh request to test DECLINE transition
  const { data: reqToDecline } = await studentClient.from('connection_requests').insert({
    sender_id: studentId,
    recipient_id: alumniId,
    personal_note: 'Request to test decline',
  }).select().single();
  assert(!!reqToDecline, 'New connection request sent after previous was cancelled');

  const { error: declineErr } = await alumniClient
    .from('connection_requests')
    .update({ status: 'DECLINED' })
    .eq('id', reqToDecline!.id);
  assert(!declineErr, 'Recipient can transition pending request to DECLINED');

  const { data: declinedReq } = await alumniClient
    .from('connection_requests')
    .select('*')
    .eq('id', reqToDecline!.id)
    .single();
  assert(declinedReq?.status === 'DECLINED', 'Request status recorded as DECLINED');
  assert(!!declinedReq?.responded_at, 'Recipient response timestamp automatically recorded by trigger');

  // 3.9 Send fresh request to test ACCEPT transition & trigger-based connection insertion
  const { data: reqToAccept } = await studentClient.from('connection_requests').insert({
    sender_id: studentId,
    recipient_id: alumniId,
    personal_note: 'Request to test accept & bidirectional connection establishment',
  }).select().single();
  assert(!!reqToAccept, 'New connection request sent to test acceptance');

  const { error: acceptErr } = await alumniClient
    .from('connection_requests')
    .update({ status: 'ACCEPTED' })
    .eq('id', reqToAccept!.id);
  assert(!acceptErr, 'Recipient can transition pending request to ACCEPTED');

  // 3.10 Verify trigger automatically created row in public.connections
  const { data: studentConns } = await studentClient.from('connections').select('*');
  const { data: alumniConns } = await alumniClient.from('connections').select('*');
  assert(studentConns?.length === 1, 'Student sees 1 active connection in public.connections via trigger');
  assert(alumniConns?.length === 1, 'Alumni sees 1 active connection in public.connections via trigger');
  assert(
    studentConns?.[0]?.id === alumniConns?.[0]?.id,
    'Both peers share the canonical bidirectional connection record'
  );

  // 3.11 Verify canonical sorting: user_one_id < user_two_id
  const connRow = studentConns![0];
  const expectedOne = studentId < alumniId ? studentId : alumniId;
  const expectedTwo = studentId < alumniId ? alumniId : studentId;
  assert(
    connRow.user_one_id === expectedOne && connRow.user_two_id === expectedTwo,
    'Connection row satisfies chk_canonical_connection_order (user_one_id < user_two_id)'
  );

  // 3.12 Attempt direct connection fabrication rejected by RLS (no direct insert policy for users)
  const { error: directConnErr } = await studentClient.from('connections').insert({
    user_one_id: expectedOne,
    user_two_id: expectedTwo,
  });
  assert(!!directConnErr, 'Direct INSERT into public.connections by authenticated user rejected by RLS');

  // --------------------------------------------------------------------------
  // SUITE 4: Bilateral Contact Sharing & RPC Audit Protection
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 4: Bilateral Contact Sharing & RPC Protection ---');

  // 4.1 Connected peers cannot see contact info without explicit consent
  const { error: noConsentErr } = await studentClient.rpc('get_user_contact_details', {
    target_user_id: alumniId,
  });
  assert(
    !!noConsentErr && (noConsentErr.message.includes('CONTACT_ACCESS_DENIED') || noConsentErr.code === 'P0004'),
    'RPC get_user_contact_details rejects request when neither party has granted contact sharing consent'
  );

  // 4.2 Student grants consent to Alumni. Alumni STILL cannot access because consent is unilateral
  const { error: sConsentErr } = await studentClient.from('contact_sharing_consents').insert({
    grantor_user_id: studentId,
    grantee_user_id: alumniId,
    share_email: true,
    share_phone: true,
  });
  assert(!sConsentErr, 'Student inserted contact sharing consent record for Alumni');

  // RPC checks grantor = target_user_id AND grantee = caller_id.
  // When student calls with target = alumni, grantor is alumni. Alumni hasn't consented, so student still denied!
  const { error: studentDeniedErr } = await studentClient.rpc('get_user_contact_details', {
    target_user_id: alumniId,
  });
  assert(
    !!studentDeniedErr && (studentDeniedErr.message.includes('CONTACT_ACCESS_DENIED') || studentDeniedErr.code === 'P0004'),
    'Student cannot view Alumni contacts when Alumni has not granted consent'
  );

  // When Alumni calls with target = student, student HAS granted consent, so Alumni can read student contacts!
  const { data: alumniReadsStudent, error: aReadErr } = await alumniClient.rpc('get_user_contact_details', {
    target_user_id: studentId,
  });
  assert(!aReadErr && !!alumniReadsStudent && alumniReadsStudent.length === 1, 'Alumni successfully retrieves Student contact details via RPC');
  assert(alumniReadsStudent![0].email === PERSONAS.student.email, 'Retrieved contact email matches Student email');
  assert(alumniReadsStudent![0].access_granted_reason === 'MUTUAL_CONSENT_GRANTED', 'Access reason correctly tagged MUTUAL_CONSENT_GRANTED');

  // 4.3 Alumni grants consent to Student
  const { error: aConsentErr } = await alumniClient.from('contact_sharing_consents').insert({
    grantor_user_id: alumniId,
    grantee_user_id: studentId,
    share_email: true,
    share_phone: true,
  });
  assert(!aConsentErr, 'Alumni inserted contact sharing consent record for Student');

  // Now Student can read Alumni contacts!
  const { data: studentReadsAlumni, error: sReadErr } = await studentClient.rpc('get_user_contact_details', {
    target_user_id: alumniId,
  });
  assert(!sReadErr && !!studentReadsAlumni && studentReadsAlumni.length === 1, 'Student successfully retrieves Alumni contact details via RPC');
  assert(studentReadsAlumni![0].email === PERSONAS.alumni.email, 'Retrieved contact email matches Alumni email');

  // 4.4 Admin elevated access with AAL2 JWT
  console.log('Testing Admin AAL2 privileged contact inspection...');
  const adminAuthClient = anonClient();
  const { data: admAuth } = await adminAuthClient.auth.signInWithPassword({
    email: PERSONAS.admin.email,
    password: PERSONAS.admin.password,
  });
  assert(!!admAuth?.user, 'Admin signed in with password');

  // MFA TOTP elevation
  const totpCode = generateTotpCode(ADMIN_MFA_CONFIG.secret);
  const { data: mfaVerify, error: mfaErr } = await adminAuthClient.auth.mfa.challengeAndVerify({
    factorId: PERSONAS.admin.mfaFactorId,
    code: totpCode,
  });
  assert(!mfaErr && !!mfaVerify.user, 'TOTP challenge and verify succeeded');

  const aalAfter = await adminAuthClient.auth.mfa.getAuthenticatorAssuranceLevel();
  assert(aalAfter.data?.currentLevel === 'aal2', 'Admin session elevated to AAL2');

  const { data: adminInspectsAlumni, error: admInspectErr } = await adminAuthClient.rpc('get_user_contact_details', {
    target_user_id: alumniId,
  });
  assert(!admInspectErr && !!adminInspectsAlumni && adminInspectsAlumni.length === 1, 'Admin with AAL2 can inspect user contacts via RPC');
  assert(adminInspectsAlumni![0].access_granted_reason === 'ADMIN_AUDITED_ACCESS', 'Admin access reason tagged ADMIN_AUDITED_ACCESS for audit logging');

  // --------------------------------------------------------------------------
  // SUITE 5: Unilateral Blocking & Bidirectional Concealment
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 5: Unilateral Blocking & Bidirectional Concealment ---');

  // 5.1 Student blocks Alumni
  const { error: blockErr } = await studentClient.from('user_blocks').insert({
    blocker_id: studentId,
    blocked_id: alumniId,
  });
  assert(!blockErr, 'Student successfully placed unilateral block on Alumni');

  // 5.2 Aarav (blocker) cannot see Vikram in directory
  const { data: studentDirAfterBlock } = await studentClient.from('profile_directory_view').select('*');
  const vikramVisibleToAarav = studentDirAfterBlock?.find(p => p.id === alumniId);
  assert(!vikramVisibleToAarav, 'Blocked alumni immediately hidden from Blocker (Student) in profile_directory_view');

  // 5.3 Vikram (blocked) cannot see Aarav even if Aarav turns on directory_visibility_consent
  await supabaseAdmin.from('users').update({ directory_visibility_consent: true }).eq('id', studentId);
  const { data: alumniDirAfterBlock } = await alumniClient.from('profile_directory_view').select('*');
  const aaravVisibleToVikram = alumniDirAfterBlock?.find(p => p.id === studentId);
  assert(!aaravVisibleToVikram, 'Concealment is strictly BIDIRECTIONAL: Blocked user cannot see Blocker even if consenting');
  await supabaseAdmin.from('users').update({ directory_visibility_consent: false }).eq('id', studentId);

  // 5.4 While blocked, RPC get_user_contact_details is blocked
  const { error: blockedRpcErr } = await studentClient.rpc('get_user_contact_details', {
    target_user_id: alumniId,
  });
  assert(!!blockedRpcErr, 'RPC get_user_contact_details denied while users are in blocked state');

  // 5.5 Student unblocks Alumni
  const { error: unblockErr } = await studentClient.from('user_blocks').delete().eq('blocked_id', alumniId);
  assert(!unblockErr, 'Student successfully unblocked Alumni');

  // 5.6 Vikram is discoverable again in directory
  const { data: studentDirAfterUnblock } = await studentClient.from('profile_directory_view').select('*');
  const vikramVisibleAgain = studentDirAfterUnblock?.find(p => p.id === alumniId);
  assert(!!vikramVisibleAgain, 'Unblocking immediately restores directory discoverability');

  // --------------------------------------------------------------------------
  // SUITE 6: Connection Disconnection & Cleanup
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 6: Connection Disconnection & Cleanup ---');

  // 6.1 Either user can remove/terminate active connection
  const { error: delConnErr } = await studentClient.from('connections').delete().eq('id', connRow.id);
  assert(!delConnErr, 'Student can delete active connection');

  const { data: studentConnsAfterDel } = await studentClient.from('connections').select('*');
  assert(studentConnsAfterDel?.length === 0, 'Connection record cleanly removed for both participants');

  // Clean up contact sharing consents
  await studentClient.from('contact_sharing_consents').delete().eq('grantee_user_id', alumniId);
  await alumniClient.from('contact_sharing_consents').delete().eq('grantee_user_id', studentId);

  // Clean up connection requests created during testing
  await supabaseAdmin.from('connection_requests').delete().or(`sender_id.eq.${studentId},sender_id.eq.${alumniId}`);

  console.log('\n================================================================');
  console.log(`M3 Verification Summary: ${passedChecks}/${totalChecks} checks PASSED!`);
  console.log('================================================================');
}

runM3Verification()
  .then(() => {
    console.log('\n[SUCCESS] Milestone 3 (M3) Networking dynamic verification passed completely.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('\n[FATAL] Milestone 3 (M3) verification encountered error:', err);
    process.exit(1);
  });
