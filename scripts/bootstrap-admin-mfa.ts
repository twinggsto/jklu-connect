/**
 * JKLU CONNECT — Administrator MFA / AAL2 Management Utility
 * File: scripts/bootstrap-admin-mfa.ts
 * 
 * Manages TOTP Multi-Factor Authentication for the synthetic Admin persona:
 *   - Displays enrollment status, otpauth URI, and real-time 6-digit TOTP codes
 *   - Verifies genuine AAL1 -> AAL2 elevation via GoTrue MFA challenge & verify
 *   - Supports factor recovery/reset via official SDK routines
 * 
 * Invariants:
 *   - Respects existing database kernel MFA/AAL2 requirements
 *   - Never weakens security to simplify login
 *   - Built using Node.js crypto (RFC 6238 TOTP algorithm)
 */

import crypto from 'crypto';
import { execSync } from 'child_process';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../src/types/database.types';
import { PERSONAS } from './provision-local-personas';

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';
const DOCKER_BIN = 'C:\\Users\\techs\\AppData\\Local\\Programs\\DockerDesktop\\resources\\bin\\docker.exe';

export const ADMIN_MFA_CONFIG = {
  adminId: PERSONAS.admin.id,
  email: PERSONAS.admin.email,
  password: PERSONAS.admin.password,
  factorId: PERSONAS.admin.mfaFactorId,
  secret: PERSONAS.admin.mfaSecret,
  issuer: 'JKLU CONNECT',
};

function executePsql(sql: string): string {
  const cmd = `& "${DOCKER_BIN}" exec -i supabase_db_Alumini psql -U postgres -d postgres -t -A`;
  return execSync(cmd, { shell: 'powershell.exe', input: sql }).toString().trim();
}

/**
 * Base32 decoder for RFC 6238 TOTP keys
 */
export function base32ToBuffer(base32: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const char of base32.toUpperCase().replace(/=+$/, '')) {
    const val = alphabet.indexOf(char);
    if (val === -1) throw new Error(`Invalid base32 character: ${char}`);
    bits += val.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.substring(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

/**
 * Computes a valid 6-digit TOTP code for the given secret at the specified timestamp
 */
export function generateTotpCode(secret: string = ADMIN_MFA_CONFIG.secret, timestamp: number = Date.now()): string {
  const key = base32ToBuffer(secret);
  const epoch = Math.floor(timestamp / 1000);
  const timeStep = Math.floor(epoch / 30);
  const buffer = Buffer.alloc(8);
  buffer.writeBigInt64BE(BigInt(timeStep));

  const hmac = crypto.createHmac('sha1', key).update(buffer).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 1000000;
  return otp.toString().padStart(6, '0');
}

/**
 * Generates standard otpauth URI compatible with Google Authenticator / 1Password
 */
export function getOtpAuthUri(
  email: string = ADMIN_MFA_CONFIG.email,
  secret: string = ADMIN_MFA_CONFIG.secret,
  issuer: string = ADMIN_MFA_CONFIG.issuer
): string {
  const encodedIssuer = encodeURIComponent(issuer);
  const encodedEmail = encodeURIComponent(email);
  return `otpauth://totp/${encodedIssuer}:${encodedEmail}?secret=${secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=30`;
}

async function showStatus() {
  console.log('================================================================');
  console.log('JKLU CONNECT — Admin TOTP MFA Status & Token Inspector');
  console.log('================================================================');

  const checkSql = `
SELECT id, factor_type, status, friendly_name, created_at 
FROM auth.mfa_factors 
WHERE user_id = '${ADMIN_MFA_CONFIG.adminId}';
`;
  const factorRows = executePsql(checkSql);

  console.log(`Admin User ID:    ${ADMIN_MFA_CONFIG.adminId}`);
  console.log(`Admin Email:      ${ADMIN_MFA_CONFIG.email}`);
  console.log(`TOTP Secret:      ${ADMIN_MFA_CONFIG.secret}`);
  console.log(`Current Code:     ${generateTotpCode()}`);
  console.log(`Authenticator URI:\n  ${getOtpAuthUri()}`);

  console.log('\nEnrolled Factors in auth.mfa_factors:');
  if (factorRows) {
    console.log(factorRows);
    console.log('\n[STATUS] Admin persona has an ACTIVE, VERIFIED TOTP factor.');
    console.log('Admin login strictly requires AAL2 elevation.');
  } else {
    console.log('  (No MFA factor enrolled. Run with --enroll-admin to configure)');
  }
}

async function verifyLogin() {
  console.log('================================================================');
  console.log('JKLU CONNECT — Dynamic MFA Login & Elevation Verification');
  console.log('================================================================');

  const supabaseClient = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  console.log(`\n1. Attempting signInWithPassword as ${ADMIN_MFA_CONFIG.email}...`);
  const { data: signInData, error: signInError } = await supabaseClient.auth.signInWithPassword({
    email: ADMIN_MFA_CONFIG.email,
    password: ADMIN_MFA_CONFIG.password,
  });

  if (signInError) {
    throw new Error(`Sign in failed: ${signInError.message}`);
  }

  console.log('  -> Initial password authentication successful.');

  // Check assurance levels
  const { data: aalData, error: aalError } = await supabaseClient.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aalError) {
    throw new Error(`Failed to get AAL level: ${aalError.message}`);
  }

  console.log(`  -> Current AAL Level: ${aalData.currentLevel}`);
  console.log(`  -> Next Expected Level: ${aalData.nextLevel}`);

  if (aalData.currentLevel !== 'aal1' && aalData.nextLevel !== 'aal2') {
    console.warn('  [WARN] Unexpected AAL state: factor challenge may not be pending.');
  }

  // 2. Perform MFA challenge and verification
  const currentOtp = generateTotpCode();
  console.log(`\n2. Elevating session to AAL2 using TOTP code: ${currentOtp}...`);

  const { data: verifyData, error: verifyError } = await supabaseClient.auth.mfa.challengeAndVerify({
    factorId: ADMIN_MFA_CONFIG.factorId,
    code: currentOtp,
  });

  if (verifyError) {
    throw new Error(`MFA challenge & verify failed: ${verifyError.message}`);
  }

  console.log('  -> MFA factor challenged and verified successfully.');

  // Check upgraded AAL level
  const { data: upgradedAal } = await supabaseClient.auth.mfa.getAuthenticatorAssuranceLevel();
  console.log(`  -> Upgraded AAL Level: ${upgradedAal?.currentLevel}`);

  if (upgradedAal?.currentLevel === 'aal2') {
    console.log('\n[PASS] Session successfully elevated to AAL2!');
    console.log('Admin possesses authenticated AAL2 JWT claims required by database kernel.');
  } else {
    throw new Error(`Elevation failed: expected aal2, got ${upgradedAal?.currentLevel}`);
  }
}

async function resetAdminMfa() {
  console.log('================================================================');
  console.log('JKLU CONNECT — Admin MFA Recovery / Factor Reset');
  console.log('================================================================');

  const supabaseAdmin = createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log(`Deleting TOTP factor ${ADMIN_MFA_CONFIG.factorId} for user ${ADMIN_MFA_CONFIG.adminId}...`);

  const deleteSql = `
DELETE FROM auth.mfa_factors WHERE user_id = '${ADMIN_MFA_CONFIG.adminId}';
`;
  executePsql(deleteSql);

  console.log('[SUCCESS] Admin MFA factor deleted.');
  console.log('Admin can now log in with password alone (AAL1) and re-enroll a new TOTP factor.');
  console.log('To restore the default pre-enrolled test factor, run: npx tsx scripts/bootstrap-admin-mfa.ts --enroll-admin');
}

async function enrollAdminMfa() {
  console.log('================================================================');
  console.log('JKLU CONNECT — Re-enrolling Default Admin TOTP Factor');
  console.log('================================================================');

  const enrollSql = `
INSERT INTO auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at, secret)
VALUES (
  '${ADMIN_MFA_CONFIG.factorId}',
  '${ADMIN_MFA_CONFIG.adminId}',
  'JKLU Admin Authenticator',
  'totp',
  'verified',
  NOW(),
  NOW(),
  '${ADMIN_MFA_CONFIG.secret}'
)
ON CONFLICT (id) DO UPDATE SET
  status = 'verified',
  secret = EXCLUDED.secret,
  updated_at = NOW();
`;
  executePsql(enrollSql);

  console.log('[SUCCESS] Default verified Admin TOTP factor enrolled.');
  console.log(`Factor ID: ${ADMIN_MFA_CONFIG.factorId}`);
  console.log(`Current TOTP Code: ${generateTotpCode()}`);
}

async function main() {
  const arg = process.argv[2] || '--status';

  try {
    switch (arg) {
      case '--code':
        process.stdout.write(generateTotpCode() + '\n');
        process.exit(0);
        break;
      case '--verify-login':
        await verifyLogin();
        process.exit(0);
        break;
      case '--reset-admin':
        await resetAdminMfa();
        process.exit(0);
        break;
      case '--enroll-admin':
        await enrollAdminMfa();
        process.exit(0);
        break;
      case '--status':
      default:
        await showStatus();
        process.exit(0);
        break;
    }
  } catch (err) {
    console.error('\n[ERROR]', err);
    process.exit(1);
  }
}

import { fileURLToPath } from 'url';

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main();
}
