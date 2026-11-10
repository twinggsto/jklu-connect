import { createClient } from '@supabase/supabase-js';
import type { Database } from '../src/types/database.types';
import { PERSONAS } from './provision-local-personas';
import { ADMIN_MFA_CONFIG, generateTotpCode } from './bootstrap-admin-mfa';

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

const anonClient = () =>
  createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

const supabaseAdmin = createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function verifyAdminContactRevealAudit() {
  console.log('================================================================');
  console.log('JKLU CONNECT — Admin Audited Contact Reveal & AAL2 Verification');
  console.log('================================================================');

  const adminEmail = PERSONAS.admin.email;
  const adminPassword = PERSONAS.admin.password;
  const adminMfaSecret = ADMIN_MFA_CONFIG.secret;
  const targetUserId = 'a0000000-0000-4000-a000-000000000001'; // Student Aarav Sharma

  // 1. Authenticate Admin at AAL1 (password only)
  console.log('\n[1/4] Authenticating Admin at AAL1 (without MFA elevation)...');
  const adminClientInstance = anonClient();
  const { data: authData, error: authErr } = await adminClientInstance.auth.signInWithPassword({
    email: adminEmail,
    password: adminPassword,
  });

  if (authErr || !authData.session) {
    throw new Error(`Admin authentication failed: ${authErr?.message}`);
  }
  console.log('  [PASS] Admin signed in with password (AAL1 level confirmed)');

  const aal1Level = await adminClientInstance.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal1Level.data?.currentLevel !== 'aal1') {
    throw new Error(`Expected currentLevel aal1, got ${aal1Level.data?.currentLevel}`);
  }
  console.log('  [PASS] Authenticator Assurance Level strictly verified as AAL1');

  // 2. Attempt contact reveal at AAL1 (MUST BE REJECTED)
  console.log('\n[2/4] Testing contact reveal denial at AAL1...');
  const { data: aal1Result, error: aal1Err } = await adminClientInstance.rpc('get_user_contact_details', {
    target_user_id: targetUserId,
  });

  if (!aal1Err) {
    throw new Error(`AAL1 admin contact reveal unexpectedly succeeded: ${JSON.stringify(aal1Result)}`);
  }
  console.log(`  [PASS] AAL1 admin denied contact inspection as expected: "${aal1Err.message}"`);

  // 3. Elevate Admin to AAL2 via TOTP MFA
  console.log('\n[3/4] Elevating Admin session to AAL2 via TOTP MFA...');
  const factors = await adminClientInstance.auth.mfa.listFactors();
  const totpFactor = factors.data?.totp?.[0];
  if (!totpFactor) {
    throw new Error('Admin has no registered TOTP factor');
  }

  const totpCode = generateTotpCode(adminMfaSecret);
  const { data: verifyData, error: verifyErr } = await adminClientInstance.auth.mfa.challengeAndVerify({
    factorId: totpFactor.id,
    code: totpCode,
  });

  if (verifyErr || !verifyData.user) {
    throw new Error(`MFA challenge and verify failed: ${verifyErr?.message}`);
  }

  const aal2Level = await adminClientInstance.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal2Level.data?.currentLevel !== 'aal2') {
    throw new Error(`Expected currentLevel aal2, got ${aal2Level.data?.currentLevel}`);
  }
  console.log('  [PASS] Admin session successfully elevated to AAL2');

  // 4. Perform contact reveal at AAL2 with custom justification and verify audit record
  const customAuditReason = 'Official university accreditation compliance and alumni career audit';
  console.log(`\n[4/4] Executing contact reveal at AAL2 with custom reason: "${customAuditReason}"...`);
  const { data: aal2Result, error: aal2Err } = await adminClientInstance.rpc('get_user_contact_details', {
    target_user_id: targetUserId,
    audit_reason: customAuditReason,
  });

  if (aal2Err || !aal2Result || aal2Result.length === 0) {
    throw new Error(`AAL2 admin contact reveal failed: ${aal2Err?.message}`);
  }

  const contact = aal2Result[0];
  console.log('  [PASS] AAL2 admin contact reveal succeeded');
  console.log(`  [PASS] Access granted reason returned: "${contact.access_granted_reason}"`);
  if (contact.access_granted_reason !== 'ADMIN_AUDITED_ACCESS') {
    throw new Error(`Expected ADMIN_AUDITED_ACCESS, got ${contact.access_granted_reason}`);
  }
  console.log(`  [PASS] Revealed email: ${contact.email}, phone: ${contact.phone_number || '(unlisted)'}`);

  // Query administrative_audit_logs to confirm audit record persistence
  const { data: auditRecords, error: auditErr } = await supabaseAdmin
    .from('administrative_audit_logs')
    .select('*')
    .eq('action_type', 'INSPECT_CONTACT_DETAILS')
    .eq('target_id', targetUserId)
    .order('created_at', { ascending: false })
    .limit(1);

  if (auditErr || !auditRecords || auditRecords.length === 0) {
    throw new Error(`Failed to find audit record: ${auditErr?.message}`);
  }

  const auditRecord = auditRecords[0];
  console.log('\n--- Persisted Audit Record Verification ---');
  console.log(`  Audit Record ID:  ${auditRecord.id}`);
  console.log(`  Action Type:      ${auditRecord.action_type}`);
  console.log(`  Actor ID (Admin): ${auditRecord.actor_id}`);
  console.log(`  Target Entity:    ${auditRecord.target_entity}`);
  console.log(`  Target ID:        ${auditRecord.target_id}`);
  console.log(`  Metadata:         ${JSON.stringify(auditRecord.metadata)}`);
  console.log(`  Created At:       ${auditRecord.created_at}`);

  const metadata = auditRecord.metadata as Record<string, unknown> | null;
  if (!metadata?.reason) {
    throw new Error('Audit record metadata missing "reason" attribute');
  }
  if (metadata.reason !== customAuditReason) {
    throw new Error(`Expected audit record reason "${customAuditReason}", got "${metadata.reason}"`);
  }
  console.log(`  [PASS] Custom justification strictly persisted: "${metadata.reason}"`);

  console.log('\n================================================================');
  console.log('[ALL CHECKS PASSED] Admin Audited Contact Reveal & AAL2 100% Verified!');
  console.log('================================================================\n');
}

verifyAdminContactRevealAudit()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[FAILED]', err);
    process.exit(1);
  });
