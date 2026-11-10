import { createClient } from '@supabase/supabase-js';
import { generateTotpCode } from './bootstrap-admin-mfa';

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { autoRefreshToken: false, persistSession: false, lock: async (_n, _t, fn) => fn() },
});

async function run() {
  const { data: auth, error: authErr } = await client.auth.signInWithPassword({
    email: 'admin.demo@jklu.edu.in',
    password: 'AdminDemo123!',
  });
  console.log('Login:', auth.user?.id, authErr);

  const aal1 = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  console.log('AAL before challenge:', aal1.data);

  const factorsRes = await client.auth.mfa.listFactors();
  const totpFactor = factorsRes.data?.totp.find(f => f.status === 'verified');
  console.log('TOTP factor:', totpFactor?.id);

  const code = generateTotpCode('JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP');
  const verifyRes = await client.auth.mfa.challengeAndVerify({
    factorId: totpFactor!.id,
    code,
  });
  console.log('challengeAndVerify error:', verifyRes.error);
  console.log('challengeAndVerify data:', verifyRes.data);

  const aal2 = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  console.log('AAL after challenge:', aal2.data);
}

run();
