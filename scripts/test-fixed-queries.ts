import { createClient } from '@supabase/supabase-js';
import { generateTotpCode } from './bootstrap-admin-mfa';

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { autoRefreshToken: false, persistSession: false, lock: async (_n, _t, fn) => fn() },
});

async function test() {
  console.log('1. Signing in as admin.demo@jklu.edu.in...');
  const { data: authData, error: authErr } = await client.auth.signInWithPassword({
    email: 'admin.demo@jklu.edu.in',
    password: 'AdminDemo123!'
  });
  if (authErr) throw authErr;

  console.log('2. Elevating to AAL2 with TOTP...');
  const factors = await client.auth.mfa.listFactors();
  const totpFactor = factors.data?.totp?.find(f => f.status === 'verified');
  if (!totpFactor) throw new Error('No verified TOTP factor found');

  const code = generateTotpCode('JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP');
  const verifyRes = await client.auth.mfa.challengeAndVerify({
    factorId: totpFactor.id,
    code,
  });
  if (verifyRes.error) throw verifyRes.error;

  const aal = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  console.log('Current AAL level:', aal.data?.currentLevel);

  console.log('3. Testing Query 1: User Management Student Enrolments (single FK relationship)...');
  const q1 = await client
    .from('student_enrolments')
    .select('user_id, roll_number, official_email, is_institutionally_verified, current_semester, academic_programmes(name, code)');
  console.log('Query 1 - error:', q1.error, 'data count:', q1.data?.length);

  console.log('4. Testing Query 2: Opportunity Moderation (avatar_storage_path)...');
  const q2 = await client
    .from('opportunities')
    .select('*, creator:users!opportunities_creator_id_fkey(id, full_name, email, role, headline, avatar_storage_path)')
    .in('status', ['PENDING_APPROVAL', 'CHANGES_REQUESTED']);
  console.log('Query 2 - error:', q2.error, 'data count:', q2.data?.length);

  console.log('5. Testing Query 3: Institutional Roster (cohort_label with disambiguated FK)...');
  const q3 = await client
    .from('student_enrolments')
    .select('id, user_id, official_email, roll_number, current_semester, enrolment_status, is_institutionally_verified, verified_at, created_at, academic_programmes(id, name, code), academic_cohorts:academic_cohorts!fk_student_enrolments_cohort(id, cohort_label, admission_year)');
  console.log('Query 3 - error:', q3.error, 'data count:', q3.data?.length, 'sample row:', JSON.stringify(q3.data?.[0]));

  if (q1.error || q2.error || q3.error) {
    console.error('FAILED: One or more queries failed!');
    process.exit(1);
  } else {
    console.log('ALL QUERIES PASSED WITH ZERO ERRORS!');
  }
}

test().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
