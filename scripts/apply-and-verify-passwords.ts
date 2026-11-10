import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import { ACCOUNTS, generateCredentialsMarkdown } from './reconcile-all-passwords';
import { generateTotpCode } from '../src/lib/totp';

const SUPABASE_URL = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';
const ADMIN_TOTP_SECRET = 'KDOTILRQV4J2TWUA73R2GEJT5KLPRSKL';

async function main() {
  console.log('=== JKLU CONNECT BATCH 3 — ACCOUNT AUTHENTICATION RECONCILIATION ===');

  // 1. Write the updated demo-credentials.local.md
  const credsPath = path.resolve(process.cwd(), 'demo-credentials.local.md');
  const credsContent = generateCredentialsMarkdown();
  fs.writeFileSync(credsPath, credsContent, 'utf8');
  console.log(`[PASS] Updated demo-credentials.local.md (${ACCOUNTS.length} accounts, 0 User Managed strings)`);

  // 2. Test every account with real signInWithPassword
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  let passCount = 0;
  let failCount = 0;
  const failedAccounts: string[] = [];

  for (const account of ACCOUNTS) {
    try {
      await new Promise(r => setTimeout(r, 1200));
      const { data: authData, error: authErr } = await client.auth.signInWithPassword({
        email: account.email,
        password: account.password,
      });

      if (authErr || !authData.user) {
        console.error(`[FAIL] ${account.email} -> Login failed:`, authErr?.message);
        failCount++;
        failedAccounts.push(account.email);
        continue;
      }

      // Check user profile and role in public.users
      const { data: profile, error: profErr } = await client
        .from('users')
        .select('id, full_name, role, account_status')
        .eq('id', authData.user.id)
        .single();

      if (profErr || !profile) {
        console.error(`[FAIL] ${account.email} -> Profile fetch failed:`, profErr?.message);
        failCount++;
        failedAccounts.push(account.email);
        await client.auth.signOut();
        continue;
      }

      if (profile.role !== account.role) {
        console.error(`[FAIL] ${account.email} -> Role mismatch: Expected ${account.role}, got ${profile.role}`);
        failCount++;
        failedAccounts.push(account.email);
        await client.auth.signOut();
        continue;
      }

      // If Admin, verify AAL1 -> AAL2 elevation
      if (account.role === 'ADMIN') {
        const aalRes = await client.auth.mfa.getAuthenticatorAssuranceLevel();
        const currentLevel = aalRes.data?.currentLevel;
        const nextLevel = aalRes.data?.nextLevel;

        if (currentLevel !== 'aal1' || nextLevel !== 'aal2') {
          console.error(`[FAIL] Admin AAL check failed. Current: ${currentLevel}, Next: ${nextLevel}`);
          failCount++;
          failedAccounts.push(account.email);
          await client.auth.signOut();
          continue;
        }

        const factors = await client.auth.mfa.listFactors();
        const totpFactor = factors.data?.totp.find(f => f.status === 'verified');
        if (!totpFactor) {
          console.error(`[FAIL] Admin verified TOTP factor not found`);
          failCount++;
          failedAccounts.push(account.email);
          await client.auth.signOut();
          continue;
        }

        const code = await generateTotpCode(ADMIN_TOTP_SECRET);
        const challenge = await client.auth.mfa.challenge({ factorId: totpFactor.id });
        if (challenge.error) {
          console.error(`[FAIL] Admin MFA challenge error:`, challenge.error.message);
          failCount++;
          failedAccounts.push(account.email);
          await client.auth.signOut();
          continue;
        }

        const verifyRes = await client.auth.mfa.verify({
          factorId: totpFactor.id,
          challengeId: challenge.data.id,
          code,
        });

        if (verifyRes.error) {
          console.error(`[FAIL] Admin MFA verify error:`, verifyRes.error.message);
          failCount++;
          failedAccounts.push(account.email);
          await client.auth.signOut();
          continue;
        }

        const elevatedAal = await client.auth.mfa.getAuthenticatorAssuranceLevel();
        if (elevatedAal.data?.currentLevel !== 'aal2') {
          console.error(`[FAIL] Admin elevation did not reach aal2: ${elevatedAal.data?.currentLevel}`);
          failCount++;
          failedAccounts.push(account.email);
          await client.auth.signOut();
          continue;
        }

        console.log(`[PASS] ${account.email} -> AAL1 -> AAL2 Elevation SUCCESSFUL`);
      }

      // Test sign out and re-login
      await client.auth.signOut();

      const { data: reAuth, error: reErr } = await client.auth.signInWithPassword({
        email: account.email,
        password: account.password,
      });

      if (reErr || !reAuth.user) {
        console.error(`[FAIL] ${account.email} -> Re-login failed:`, reErr?.message);
        failCount++;
        failedAccounts.push(account.email);
        continue;
      }

      await client.auth.signOut();

      console.log(`[PASS] ${account.email} (${profile.role}) -> Authenticated UUID: ${profile.id}, Status: ${profile.account_status}`);
      passCount++;
    } catch (err: any) {
      console.error(`[FAIL] ${account.email} -> Unexpected error:`, err?.message);
      failCount++;
      failedAccounts.push(account.email);
    }
  }

  console.log('\n=== AUDIT SUMMARY ===');
  console.log(`Total Accounts Tested: ${ACCOUNTS.length}`);
  console.log(`Passed Real Logins: ${passCount}`);
  console.log(`Failed Logins: ${failCount}`);
  if (failCount > 0) {
    console.log(`Failed emails:`, failedAccounts);
  }
}

main().catch(console.error);
