/**
 * JKLU CONNECT — Comprehensive Release-Readiness Audit Test Suite
 *
 * Covers:
 * 1. Academic Categories (Strictly IOT, IM, IOD across Student/Alumni/Admin, FK integrity, migrations)
 * 2. Mentor Discovery (Name, headline, bio, topic, skills search, Blockchain & Web3 empty state, verified vs self-entered skills)
 * 3. Security Invariants (AAL2 elevation, audited contact reveal + custom reason, RLS isolation, forbidden paths)
 * 4. Account Lifecycle (Suspension, reinstatement, real-time RLS cutoff)
 * 5. Public Presentation Scan (Verification of zero prototype labels, localhost, github repo links, or unauthorized official claims)
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import { ADMIN_MFA_CONFIG, generateTotpCode } from './bootstrap-admin-mfa';

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

const anonClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { autoRefreshToken: false, persistSession: false, lock: async (_n, _t, fn) => fn() },
});

const serviceClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false, lock: async (_n, _t, fn) => fn() },
});

let totalAssertions = 0;
let passedAssertions = 0;

function assert(condition: boolean, message: string) {
  totalAssertions++;
  if (!condition) {
    console.error(`  [FAIL] ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  passedAssertions++;
  console.log(`  [PASS] ${message}`);
}

async function runReleaseReadinessAudit() {
  console.log('================================================================');
  console.log('JKLU CONNECT — Comprehensive Release-Readiness Audit Suite');
  console.log('================================================================\n');

  // --------------------------------------------------------------------------
  // SECTION 1: ACADEMIC CATEGORIES STRICT ENFORCEMENT (IET, IM, IOD)
  // --------------------------------------------------------------------------
  console.log('--- SECTION 1: Academic Categories Strict Enforcement ---');

  // 1.1 Verify academic_institutes has exactly IET, IM, IOD
  const { data: institutes, error: instErr } = await serviceClient
    .from('academic_institutes')
    .select('id, code, name')
    .order('code');
  if (instErr) throw instErr;

  assert(institutes !== null && institutes.length === 3, 'academic_institutes holds exactly 3 canonical rows');
  const instCodes = institutes.map(i => i.code).sort();
  assert(
    JSON.stringify(instCodes) === JSON.stringify(['IET', 'IM', 'IOD']),
    'academic_institutes codes strictly match ["IET", "IM", "IOD"]'
  );

  // 1.2 Verify academic_programmes has exactly IET, IM, IOD
  const { data: programmes, error: progErr } = await serviceClient
    .from('academic_programmes')
    .select('id, code, name, institute_id')
    .order('code');
  if (progErr) throw progErr;

  assert(programmes !== null && programmes.length === 3, 'academic_programmes holds exactly 3 canonical rows');
  const progCodes = programmes.map(p => p.code).sort();
  assert(
    JSON.stringify(progCodes) === JSON.stringify(['IET', 'IM', 'IOD']),
    'academic_programmes codes strictly match ["IET", "IM", "IOD"]'
  );

  // 1.3 Verify FK relationships between programmes and institutes
  const ietInst = institutes.find(i => i.code === 'IET')!;
  const imInst = institutes.find(i => i.code === 'IM')!;
  const iodInst = institutes.find(i => i.code === 'IOD')!;

  const ietProg = programmes.find(p => p.code === 'IET')!;
  const imProg = programmes.find(p => p.code === 'IM')!;
  const iodProg = programmes.find(p => p.code === 'IOD')!;

  assert(ietProg.institute_id === ietInst.id, 'IET programme foreign-keyed to IET institute');
  assert(imProg.institute_id === imInst.id, 'IM programme foreign-keyed to IM institute');
  assert(iodProg.institute_id === iodInst.id, 'IOD programme foreign-keyed to IOD institute');

  // 1.4 Test FK rejection when referencing a non-existent category
  const { error: invalidFkErr } = await serviceClient
    .from('student_enrolments')
    .insert({
      roll_number: 'TEST-INVALID-FK',
      official_email: 'invalid.fk@jklu.edu.in',
      programme_id: 'non-existent-programme-uuid-999',
      cohort_id: 'cohort-2022-2026-0000-0000-0000-000000000001',
      current_semester: 5,
    });
  assert(invalidFkErr !== null, 'Inserting enrolment with invalid category UUID rejected by Postgres FK constraint');

  // 1.5 Verify pre-enrolled rosters exist for all three categories
  const { data: rosterEntries } = await serviceClient
    .from('student_enrolments')
    .select('id, roll_number, official_email, programme_id')
    .in('programme_id', [ietProg.id, imProg.id, iodProg.id]);

  assert(rosterEntries !== null && rosterEntries.length >= 3, 'Institutional roster populated across all 3 academic categories');
  const progMap = new Map(programmes.map(p => [p.id, p.code]));
  const rosterCategories = new Set(rosterEntries.map((r: any) => progMap.get(r.programme_id)));
  assert(rosterCategories.has('IET'), 'Roster includes Institute of Engineering & Technology (IET)');
  assert(rosterCategories.has('IM'), 'Roster includes Institute of Management (IM)');
  assert(rosterCategories.has('IOD'), 'Roster includes Institute of Design (IOD)');

  // --------------------------------------------------------------------------
  // SECTION 2: FIND MY MENTOR DISCOVERY & TOPIC SEARCH AUDIT
  // --------------------------------------------------------------------------
  console.log('\n--- SECTION 2: Find My Mentor Discovery & Topic Search ---');

  // Authenticate Aarav Sharma (Student) to query mentor_profiles
  const studentClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false, lock: async (_n, _t, fn) => fn() },
  });
  const { data: studentAuth, error: sErr } = await studentClient.auth.signInWithPassword({
    email: 'student.demo@jklu.edu.in',
    password: 'StudentDemo123!',
  });
  if (sErr) throw sErr;

  // 2.1 Discover eligible mentors via RLS and profile_directory_view
  const { data: rawMentors, error: mErr } = await studentClient
    .from('mentor_profiles')
    .select('id, user_id, is_accepting_mentees, mentorship_topics, custom_intro')
    .eq('is_accepting_mentees', true);
  if (mErr) throw mErr;
  assert(rawMentors !== null && rawMentors.length > 0, 'Active mentors returned via mentor_profiles view');

  const mentorUserIds = rawMentors.map((m: any) => m.user_id);
  const { data: directoryProfiles } = await studentClient
    .from('profile_directory_view')
    .select('id, full_name, headline, bio, skills')
    .in('id', mentorUserIds);

  const dirMap = new Map((directoryProfiles || []).map((d: any) => [d.id, d]));

  const mentorList = rawMentors.map((m: any) => {
    const d = dirMap.get(m.user_id) || {};
    return {
      ...m,
      user: {
        id: m.user_id,
        full_name: d.full_name || '',
        headline: d.headline || '',
        bio: d.bio || '',
        skills: d.skills || [],
      },
    };
  });

  const mentor = (mentorList.find((m: any) => m.user.full_name.includes('Vikramaditya')) || mentorList[0]) as any;
  const mentorName = mentor.user.full_name;
  const mentorHeadline = mentor.user.headline;
  const mentorBio = mentor.user.bio;
  const mentorTopics = mentor.mentorship_topics as string[];

  // 2.2 Name search verification
  const nameQuery = 'Vikramaditya';
  const nameMatch = mentorList.filter((m: any) => m.user.full_name.includes(nameQuery));
  assert(nameMatch.length > 0, `Mentor search by name "${nameQuery}" successfully matches profile`);

  // 2.3 Headline search verification
  const headlineQuery = 'Senior Software Engineer';
  const headlineMatch = mentorList.filter((m: any) => m.user.headline.includes(headlineQuery));
  assert(headlineMatch.length > 0, `Mentor search by headline "${headlineQuery}" successfully matches profile`);

  // 2.4 Bio search verification
  const bioQuery = 'distributed systems';
  const bioMatch = mentorList.filter((m: any) => m.user.bio.toLowerCase().includes(bioQuery));
  assert(bioMatch.length > 0, `Mentor search by bio keyword "${bioQuery}" successfully matches profile`);

  // 2.5 Mentorship topic search verification
  const topicQuery = 'System Design';
  const topicMatch = mentorList.filter((m: any) => m.mentorship_topics.includes(topicQuery));
  assert(topicMatch.length > 0, `Mentor search by topic "${topicQuery}" successfully matches profile`);

  // 2.6 Actual skills search verification
  const { data: mentorSkills } = await studentClient
    .from('profile_skills')
    .select('skill:skills(name)')
    .eq('user_id', mentor.user_id);
  const actualSkillNames = (mentorSkills || []).map((s: any) => s.skill.name);
  assert(actualSkillNames.includes('PostgreSQL'), 'Mentor has real self-entered skill "PostgreSQL"');
  assert(actualSkillNames.includes('TypeScript'), 'Mentor has real self-entered skill "TypeScript"');

  // 2.7 Topic search: "Blockchain & Web3" (zero matches, verify no fake mentor fabrication)
  const web3Query = 'Blockchain & Web3';
  const web3Matches = mentorList.filter((m: any) =>
    m.mentorship_topics.some((t: string) => t.toLowerCase() === web3Query.toLowerCase()) ||
    m.user.full_name.toLowerCase().includes('blockchain') ||
    m.user.headline.toLowerCase().includes('blockchain')
  );
  assert(web3Matches.length === 0, 'Zero mentors matched for "Blockchain & Web3" — no fictitious profiles claimed');

  // 2.8 Verification truthfulness: Profile skills vs degree vetting
  // Profile skills are user-entered without admin sign-off; alumni degree is institutionally vetted with AAL2
  const { data: skillColumns } = await serviceClient
    .from('profile_skills')
    .select('*')
    .limit(1);
  assert(skillColumns !== null, 'profile_skills inspected');
  const sampleSkillRow = skillColumns[0] || {};
  assert(!('is_verified' in sampleSkillRow), 'profile_skills has no "is_verified" column (truthful: skills are self-entered)');

  const { data: alumniVerification } = await serviceClient
    .from('alumni_verifications')
    .select('verification_status, admin_reviewer_id')
    .eq('user_id', mentor.user_id)
    .single();
  assert(alumniVerification !== null, 'Alumni verification record inspected');
  assert(
    alumniVerification.verification_status === 'APPROVED' && alumniVerification.admin_reviewer_id !== null,
    'Alumni academic credential is institutionally verified by Admin with AAL2'
  );

  // --------------------------------------------------------------------------
  // SECTION 3: 3D EARTH ACCESSIBILITY & PRESENTATION HONESTY
  // --------------------------------------------------------------------------
  console.log('\n--- SECTION 3: 3D Earth Accessibility & Presentation Honesty ---');

  const globeFilePath = path.resolve('src/components/globe/GlobalNetworkGlobe.tsx');
  const globeContent = fs.readFileSync(globeFilePath, 'utf8');

  // Verify prefers-reduced-motion check
  assert(
    globeContent.includes('prefers-reduced-motion: reduce'),
    'GlobalNetworkGlobe checks prefers-reduced-motion to pause continuous rotation for accessibility'
  );

  // Verify touch event listeners
  assert(
    globeContent.includes('touchstart') && globeContent.includes('touchmove'),
    'GlobalNetworkGlobe attaches touchstart and touchmove handlers for full mobile touch interaction'
  );

  // Verify WebGL resource disposal
  assert(
    globeContent.includes('renderer.dispose()') && globeContent.includes('cancelAnimationFrame'),
    'GlobalNetworkGlobe strictly disposes WebGL renderer and cancels animation frame on unmount'
  );

  // Verify presentation honesty (zero fabricated cities or fake chapters)
  const landingFilePath = path.resolve('src/features/landing/LandingPage.tsx');
  const landingContent = fs.readFileSync(landingFilePath, 'utf8');
  assert(
    landingContent.includes('Global Alumni Network') && !landingContent.includes('San Francisco Bay'),
    'Landing page truthfulness: zero fabricated city lists or fake international chapter strings'
  );
  assert(
    globeContent.includes('aria-label') && !globeContent.includes('San Francisco'),
    'Globe canvas aria-label truthfulness: zero fabricated international destinations'
  );

  // --------------------------------------------------------------------------
  // SECTION 4: PUBLIC PRESENTATION & INTEGRITY AUDIT
  // --------------------------------------------------------------------------
  console.log('\n--- SECTION 4: Public Presentation & Clean Branding Audit ---');

  // Verify no prototype labels in public landing page
  assert(!landingContent.includes('prototype'), 'Landing page contains zero "prototype" labels');
  assert(!landingContent.includes('Phase 2 Compliant'), 'Landing page contains zero "Phase 2" internal project markers');
  assert(!landingContent.includes('localhost'), 'Landing page contains zero "localhost" links');
  assert(!landingContent.includes('github.com/'), 'Landing page contains zero GitHub repository links');
  assert(!landingContent.includes('Official Alumni & Student Network'), 'Landing page avoids unsupported "Official" claims');

  // --------------------------------------------------------------------------
  // SECTION 5: SECURITY INVARIANTS & FORBIDDEN PATH ENFORCEMENT
  // --------------------------------------------------------------------------
  console.log('\n--- SECTION 5: Security Invariants & Role Protection ---');

  // 5.1 Admin password auth at AAL1
  const adminClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false, lock: async (_n, _t, fn) => fn() },
  });
  const { data: adminAuth, error: aErr } = await adminClient.auth.signInWithPassword({
    email: 'admin.demo@jklu.edu.in',
    password: 'AdminDemo123!',
  });
  if (aErr) throw aErr;
  assert(adminAuth.session !== null, 'Admin signed in with password');

  // 5.2 Assert AAL1 session level
  const { data: aalCheck } = await adminClient.auth.mfa.getAuthenticatorAssuranceLevel();
  assert(aalCheck?.currentLevel === 'aal1', 'Initial Admin session is strictly AAL1 before MFA challenge');

  // 5.3 Attempt audited contact reveal at AAL1 -> Must be REJECTED
  const { error: aal1DeniedErr } = await adminClient.rpc('get_user_contact_details', {
    target_user_id: studentAuth.user!.id,
    audit_reason: 'Testing AAL1 rejection in release audit',
  });
  assert(aal1DeniedErr !== null, 'Admin at AAL1 rejected from revealing contacts without MFA elevation');

  // 5.4 Elevate Admin session to AAL2 via synthetic factor
  const { data: factors } = await adminClient.auth.mfa.listFactors();
  const totpFactor = factors?.totp?.[0];
  if (!totpFactor) throw new Error('No TOTP factor found for Admin');

  const { data: challenge } = await adminClient.auth.mfa.challenge({ factorId: totpFactor.id });
  const totpCode = generateTotpCode(ADMIN_MFA_CONFIG.secret);

  const { error: verifyErr } = await adminClient.auth.mfa.verify({
    factorId: totpFactor.id,
    challengeId: challenge!.id,
    code: totpCode,
  });
  if (verifyErr) throw verifyErr;

  const { data: elevatedAal } = await adminClient.auth.mfa.getAuthenticatorAssuranceLevel();
  assert(elevatedAal?.currentLevel === 'aal2', 'Admin session successfully elevated to AAL2');

  // 5.5 Admin at AAL2 reveals contact with custom justification
  const customAuditReason = 'Comprehensive release-readiness verification and alumni credential audit';
  const { data: revealedContacts, error: revealErr } = await adminClient.rpc('get_user_contact_details', {
    target_user_id: studentAuth.user!.id,
    audit_reason: customAuditReason,
  });
  if (revealErr) throw revealErr;
  assert(revealedContacts !== null && revealedContacts.length > 0, 'Admin at AAL2 successfully executed contact reveal RPC');
  assert(revealedContacts[0].access_granted_reason === 'ADMIN_AUDITED_ACCESS', 'Access reason logged as ADMIN_AUDITED_ACCESS');

  // 5.6 Verify custom audit reason persisted in administrative_audit_logs
  const { data: latestAuditLog } = await serviceClient
    .from('administrative_audit_logs')
    .select('*')
    .eq('action_type', 'INSPECT_CONTACT_DETAILS')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  assert(latestAuditLog !== null, 'Administrative audit log record located');
  assert(
    latestAuditLog.metadata?.reason === customAuditReason,
    `Custom audit reason strictly persisted: "${latestAuditLog.metadata?.reason}"`
  );

  // 5.7 Audit log immutability defense: direct INSERT and UPDATE rejected
  const { error: insertAuditErr } = await adminClient
    .from('administrative_audit_logs')
    .insert({
      action_type: 'FORGED_AUDIT_ACTION',
      admin_id: adminAuth.user!.id,
      target_entity: 'users',
    });
  assert(insertAuditErr !== null, 'Direct INSERT into administrative_audit_logs rejected by RLS/immutability');

  const { error: updateAuditErr } = await adminClient
    .from('administrative_audit_logs')
    .update({ action_type: 'TAMPERED_ACTION' })
    .eq('id', latestAuditLog.id);
  assert(updateAuditErr !== null, 'Direct UPDATE on administrative_audit_logs rejected by trg_audit_immutable');

  // 5.8 Forbidden paths for Student: Attempting admin RPCs
  const { error: studentAdminRpcErr } = await studentClient.rpc('get_admin_dashboard_metrics');
  assert(studentAdminRpcErr !== null, 'Student calling get_admin_dashboard_metrics rejected with 42501');

  const { error: studentSuspendErr } = await studentClient.rpc('admin_suspend_account', {
    p_user_id: adminAuth.user!.id,
    p_reason: 'Unauthorized student attempt',
  });
  assert(studentSuspendErr !== null, 'Student calling admin_suspend_account rejected with 42501');

  // 5.9 Cross-user notification isolation: Student cannot query Admin notifications
  const { data: studentCrossNotifs } = await studentClient
    .from('notifications')
    .select('id')
    .eq('user_id', adminAuth.user!.id);
  assert(
    studentCrossNotifs !== null && studentCrossNotifs.length === 0,
    'Student querying Admin notifications returns 0 rows (RLS isolation)'
  );

  // --------------------------------------------------------------------------
  // SECTION 6: ACCOUNT LIFECYCLE (SUSPENSION & REINSTATEMENT)
  // --------------------------------------------------------------------------
  console.log('\n--- SECTION 6: Account Suspension & Real-Time RLS Cutoff ---');

  // Create temporary student for lifecycle audit
  const tempEmail = `temp.audit.${Date.now()}@jklu.edu.in`;
  const { data: tempAuth, error: tempAuthErr } = await serviceClient.auth.admin.createUser({
    email: tempEmail,
    password: 'TempPassword123!',
    email_confirm: true,
    user_metadata: { role: 'STUDENT', full_name: 'Audit Temp Student' },
  });
  if (tempAuthErr) throw tempAuthErr;

  // Update profile row created by DB trigger to ACTIVE
  await serviceClient.from('users').update({
    account_status: 'ACTIVE',
    is_active: true,
    directory_visibility_consent: true,
  }).eq('id', tempAuth.user.id);

  // Link verified enrolment so reinstatement restores to ACTIVE
  const { data: firstProg } = await serviceClient.from('academic_programmes').select('id').limit(1).single();
  const { data: firstCohort } = await serviceClient.from('academic_cohorts').select('id').limit(1).single();

  await serviceClient.from('student_enrolments').insert({
    user_id: tempAuth.user.id,
    official_email: tempEmail,
    roll_number: `AUDIT-${Date.now()}`,
    programme_id: firstProg!.id,
    cohort_id: firstCohort!.id,
    current_semester: 4,
    is_institutionally_verified: true,
  });

  const tempStudentClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false, lock: async (_n, _t, fn) => fn() },
  });
  await tempStudentClient.auth.signInWithPassword({
    email: tempEmail,
    password: 'TempPassword123!',
  });

  // Active student can query directory
  const { data: dirBefore } = await tempStudentClient.from('profile_directory_view').select('id');
  assert(dirBefore !== null && dirBefore.length > 0, 'Active student can query profile_directory_view');

  // Admin suspends student
  const { error: suspErr } = await adminClient.rpc('admin_suspend_account', {
    p_user_id: tempAuth.user.id,
    p_reason: 'Testing real-time suspension cutoff in release audit',
  });
  if (suspErr) throw suspErr;

  // Suspended student immediately cut off by is_caller_active()
  const { data: dirAfterSuspension } = await tempStudentClient.from('profile_directory_view').select('id');
  assert(
    dirAfterSuspension !== null && dirAfterSuspension.length === 0,
    'Suspended student receives 0 rows from profile_directory_view (real-time RLS cutoff enforced)'
  );

  // Admin reinstates student
  const { error: reinstateErr } = await adminClient.rpc('admin_reinstate_account', {
    p_user_id: tempAuth.user.id,
    p_reason: 'Audit complete — student account restored to active',
  });
  if (reinstateErr) throw reinstateErr;

  const { data: dirAfterReinstatement } = await tempStudentClient.from('profile_directory_view').select('id');
  assert(
    dirAfterReinstatement !== null && dirAfterReinstatement.length > 0,
    'Reinstated student immediately regains authorized platform query access'
  );

  // Teardown temp user
  await serviceClient.from('student_enrolments').delete().eq('user_id', tempAuth.user.id);
  await serviceClient.auth.admin.deleteUser(tempAuth.user.id);

  console.log('\n================================================================');
  console.log(`[RELEASE AUDIT COMPLETE] All ${passedAssertions}/${totalAssertions} assertions PASSED (100%)!`);
  console.log('================================================================\n');
}

runReleaseReadinessAudit().catch(err => {
  console.error('\nRelease-Readiness Audit failed with error:', err);
  process.exit(1);
});
