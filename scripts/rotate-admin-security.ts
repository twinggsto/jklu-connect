import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { generateTotpCode } from '../src/lib/totp';

const SUPABASE_URL = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';
const ADMIN_EMAIL = 'admin.demo@jklu.edu.in';

async function main() {
  console.log('=== JKLU CONNECT BATCH 4 — PRIORITY 11: ADMIN CREDENTIAL & MFA ROTATION ===');

  // Read current credentials from demo-credentials.local.md
  const credsPath = path.resolve(process.cwd(), 'demo-credentials.local.md');
  const credsContent = fs.readFileSync(credsPath, 'utf8');

  // Match current password and secret
  const passMatch = credsContent.match(/\*\*Password\*\*:\s*`([^`]+)`/);
  const secretMatch = credsContent.match(/\*\*MFA Secret \(Base32\)\*\*:\s*`([^`]+)`/);

  if (!passMatch || !secretMatch) {
    throw new Error('Could not parse current admin credentials from demo-credentials.local.md');
  }

  const currentPassword = passMatch[1];
  const currentSecret = secretMatch[1];

  console.log('[INFO] Successfully read current admin credentials from local Git-ignored file.');

  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  // Step 1: Sign in with current credentials
  console.log('[INFO] Authenticating as Admin Dr. Sunita Mehta...');
  const { data: signInData, error: signInErr } = await client.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: currentPassword,
  });

  if (signInErr || !signInData.session) {
    throw new Error(`Failed to sign in with current credentials: ${signInErr?.message}`);
  }

  console.log('[PASS] AAL1 sign-in successful.');

  // Check current factors
  const { data: factorsData, error: factorsErr } = await client.auth.mfa.listFactors();
  if (factorsErr) {
    throw new Error(`Failed to list MFA factors: ${factorsErr.message}`);
  }

  const existingTotpFactors = factorsData.totp || [];
  console.log(`[INFO] Current registered TOTP factors count: ${existingTotpFactors.length}`);

  // Elevate session to AAL2 first (required by Supabase to update credentials when MFA is active)
  if (existingTotpFactors.length > 0) {
    console.log('[INFO] Elevating session to AAL2 using current TOTP factor before password rotation...');
    const currentFactorId = existingTotpFactors[0].id;
    const currentCode = await generateTotpCode(currentSecret);
    const { error: elevateErr } = await client.auth.mfa.challengeAndVerify({
      factorId: currentFactorId,
      code: currentCode,
    });
    if (elevateErr) {
      throw new Error(`Failed to elevate to AAL2: ${elevateErr.message}`);
    }
    console.log('[PASS] Session elevated to AAL2.');
  }

  // Step 2: Generate fresh secure password
  const randomSuffix = crypto.randomBytes(6).toString('hex');
  const freshPassword = `JkluAdmin#2026!Sec${randomSuffix}`;

  console.log('[INFO] Rotating admin password via Supabase Auth updateUser()...');
  const { error: updateErr } = await client.auth.updateUser({
    password: freshPassword,
  });

  if (updateErr) {
    throw new Error(`Failed to update admin password: ${updateErr.message}`);
  }
  console.log('[PASS] Admin password rotated successfully.');

  // Step 3: Enroll fresh TOTP factor
  console.log('[INFO] Enrolling fresh TOTP MFA factor...');
  const { data: enrollData, error: enrollErr } = await client.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: 'JKLU Admin Institutional Authenticator',
  });

  if (enrollErr || !enrollData) {
    throw new Error(`Failed to enroll fresh MFA factor: ${enrollErr?.message}`);
  }

  const newFactorId = enrollData.id;
  const newSecret = enrollData.totp.secret;
  console.log(`[PASS] Fresh TOTP factor created (Factor ID: ${newFactorId}).`);

  // Step 4: Challenge and verify fresh factor
  console.log('[INFO] Generating TOTP verification code for fresh factor...');
  const totpCode = await generateTotpCode(newSecret);

  const { error: challengeErr } = await client.auth.mfa.challengeAndVerify({
    factorId: newFactorId,
    code: totpCode,
  });

  if (challengeErr) {
    throw new Error(`Failed to challenge and verify fresh MFA factor: ${challengeErr.message}`);
  }
  console.log('[PASS] Fresh TOTP factor verified and activated.');

  // Step 5: Unenroll old factors
  for (const factor of existingTotpFactors) {
    if (factor.id !== newFactorId) {
      console.log(`[INFO] Unenrolling obsolete MFA factor ${factor.id}...`);
      const { error: unenrollErr } = await client.auth.mfa.unenroll({
        factorId: factor.id,
      });
      if (unenrollErr) {
        console.warn(`[WARN] Could not unenroll old factor ${factor.id}: ${unenrollErr.message}`);
      } else {
        console.log(`[PASS] Obsolete MFA factor ${factor.id} unenrolled.`);
      }
    }
  }

  // Step 6: Test fresh full sign-in (AAL1 -> AAL2 elevation)
  console.log('[INFO] Verifying complete sign-in lifecycle with fresh credentials...');
  const freshClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const { data: freshSignIn, error: freshSignInErr } = await freshClient.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: freshPassword,
  });

  if (freshSignInErr || !freshSignIn.session) {
    throw new Error(`Failed to sign in with rotated password: ${freshSignInErr?.message}`);
  }

  const { data: aalData } = await freshClient.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aalData?.currentLevel !== 'aal1') {
    throw new Error(`Expected initial level aal1, got ${aalData?.currentLevel}`);
  }
  console.log('[PASS] Step 1 of login: Password accepted, session at AAL1.');

  const freshTotpCode = await generateTotpCode(newSecret);
  const { data: verifyData, error: verifyErr } = await freshClient.auth.mfa.challengeAndVerify({
    factorId: newFactorId,
    code: freshTotpCode,
  });

  if (verifyErr || !verifyData) {
    throw new Error(`Failed AAL2 elevation test: ${verifyErr?.message}`);
  }

  const { data: elevatedAalData } = await freshClient.auth.mfa.getAuthenticatorAssuranceLevel();
  if (elevatedAalData?.currentLevel !== 'aal2') {
    throw new Error(`Expected elevated level aal2, got ${elevatedAalData?.currentLevel}`);
  }
  console.log('[PASS] Step 2 of login: TOTP verified, session elevated to AAL2.');

  // Step 7: Update demo-credentials.local.md
  console.log('[INFO] Updating demo-credentials.local.md with rotated credentials...');
  let updatedCreds = credsContent
    .replace(passMatch[0], `**Password**: \`${freshPassword}\``)
    .replace(secretMatch[0], `**MFA Secret (Base32)**: \`${newSecret}\``);

  const factorMatch = updatedCreds.match(/\*\*MFA Factor ID\*\*:\s*`([^`]+)`/);
  if (factorMatch) {
    updatedCreds = updatedCreds.replace(factorMatch[0], `**MFA Factor ID**: \`${newFactorId}\``);
  }

  fs.writeFileSync(credsPath, updatedCreds, 'utf8');
  console.log('[PASS] demo-credentials.local.md updated cleanly without printing secrets to output.');

  // Also update reconcile-all-passwords.ts
  const reconcilePath = path.resolve(process.cwd(), 'scripts', 'reconcile-all-passwords.ts');
  if (fs.existsSync(reconcilePath)) {
    let recContent = fs.readFileSync(reconcilePath, 'utf8');
    recContent = recContent.replace(
      new RegExp(`password:\\s*'${currentPassword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'`),
      `password: '${freshPassword}'`
    );
    fs.writeFileSync(reconcilePath, recContent, 'utf8');
    console.log('[PASS] scripts/reconcile-all-passwords.ts updated.');
  }

  console.log('\n=== PRIORITY 11 ROTATION COMPLETED SUCCESSFULLY ===');
}

main().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});
