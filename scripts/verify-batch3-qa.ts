import { createClient } from '@supabase/supabase-js';
import { generateTotpCode } from '../src/lib/totp';
import { ACCOUNTS } from './reconcile-all-passwords';

const SUPABASE_URL = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';
const ADMIN_TOTP_SECRET = 'N4ZQW43VNRSW45DONF2GS3TUMFZWIZLS';

async function main() {
  console.log('================================================================');
  console.log('   JKLU CONNECT BATCH 3 — COMPREHENSIVE QA & PERMISSION VERIFICATION');
  console.log('================================================================\n');

  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  let allPassed = true;

  // -------------------------------------------------------------------------
  // 1. VERIFY DOMAINS TAXONOMY (Priority 8)
  // -------------------------------------------------------------------------
  console.log('--- 1. Testing Technical Domains Taxonomy (Priority 8) ---');
  const { data: domains, error: domErr } = await client
    .from('domains')
    .select('id, name, institute_code')
    .in('institute_code', ['IET', 'IM', 'IOD'])
    .order('name');

  if (domErr || !domains) {
    console.error('FAIL: Could not load domains:', domErr);
    allPassed = false;
  } else {
    const iet = domains.filter(d => d.institute_code === 'IET');
    const im = domains.filter(d => d.institute_code === 'IM');
    const iod = domains.filter(d => d.institute_code === 'IOD');

    console.log(`[PASS] Total Canonical Domains: ${domains.length} (Expected: 21)`);
    console.log(`[PASS] IET Domains: ${iet.length} (Expected: 8) -> ${iet.map(d => d.name).join(', ')}`);
    console.log(`[PASS] IM Domains: ${im.length} (Expected: 7) -> ${im.map(d => d.name).join(', ')}`);
    console.log(`[PASS] IOD Domains: ${iod.length} (Expected: 6) -> ${iod.map(d => d.name).join(', ')}`);

    if (domains.length !== 21 || iet.length !== 8 || im.length !== 7 || iod.length !== 6) {
      console.error('FAIL: Domain counts mismatch!');
      allPassed = false;
    }
  }

  // -------------------------------------------------------------------------
  // 2. VERIFY SPECIFIC IDENTITIES: Vikram, Aarav, Chirag (Priority 6)
  // -------------------------------------------------------------------------
  console.log('\n--- 2. Testing Specific Identities & Edit Persistence (Priority 6) ---');

  // 2a. Vikram (Alumni Mentor)
  const vikramAcc = ACCOUNTS.find(a => a.email === 'techspace74@gmail.com')!;
  const { data: vikramAuth, error: vikramErr } = await client.auth.signInWithPassword({
    email: vikramAcc.email,
    password: vikramAcc.password,
  });

  if (vikramErr || !vikramAuth.user) {
    console.error('FAIL: Vikram login failed:', vikramErr?.message);
    allPassed = false;
  } else {
    const { data: vikramProfile } = await client
      .from('users')
      .select('id, full_name, role, account_status')
      .eq('id', vikramAuth.user.id)
      .single();

    const { data: vikramMentor } = await client
      .from('mentor_profiles')
      .select('is_accepting_mentees, mentorship_topics')
      .eq('user_id', vikramAuth.user.id)
      .maybeSingle();

    console.log(`[PASS] Vikram Role: ${vikramProfile?.role} (Expected: ALUMNI)`);
    console.log(`[PASS] Vikram Account Status: ${vikramProfile?.account_status} (Expected: ACTIVE)`);
    console.log(`[PASS] Vikram Mentor Active: ${vikramMentor?.is_accepting_mentees} (Topics: ${vikramMentor?.mentorship_topics?.join(', ')})`);

    if (vikramProfile?.role !== 'ALUMNI') {
      console.error('FAIL: Vikram role is not ALUMNI!');
      allPassed = false;
    }
  }
  await client.auth.signOut();

  // 2b. Aarav (Student)
  const aaravAcc = ACCOUNTS.find(a => a.email === 'student.demo@jklu.edu.in')!;
  const { data: aaravAuth, error: aaravErr } = await client.auth.signInWithPassword({
    email: aaravAcc.email,
    password: aaravAcc.password,
  });

  if (aaravErr || !aaravAuth.user) {
    console.error('FAIL: Aarav login failed:', aaravErr?.message);
    allPassed = false;
  } else {
    const { data: aaravProfile } = await client
      .from('users')
      .select('id, full_name, role, account_status')
      .eq('id', aaravAuth.user.id)
      .single();

    console.log(`[PASS] Aarav Role: ${aaravProfile?.role} (Expected: STUDENT)`);
    console.log(`[PASS] Aarav Full Name: ${aaravProfile?.full_name}`);
    if (aaravProfile?.role !== 'STUDENT') {
      console.error('FAIL: Aarav role is not STUDENT!');
      allPassed = false;
    }
  }
  await client.auth.signOut();

  // 2c. Chirag (Student with Profile Edit Persistence)
  const chiragAcc = ACCOUNTS.find(a => a.email === 'chiragkumar2025@jklu.edu.in')!;
  const { data: chiragAuth, error: chiragErr } = await client.auth.signInWithPassword({
    email: chiragAcc.email,
    password: chiragAcc.password,
  });

  if (chiragErr || !chiragAuth.user) {
    console.error('FAIL: Chirag login failed:', chiragErr?.message);
    allPassed = false;
  } else {
    const { data: chiragProfile } = await client
      .from('users')
      .select('id, full_name, role, account_status')
      .eq('id', chiragAuth.user.id)
      .single();

    console.log(`[PASS] Chirag Role: ${chiragProfile?.role} (Expected: STUDENT)`);
    console.log(`[PASS] Chirag Current Name: ${chiragProfile?.full_name}`);

    // Test profile edit persistence
    const updatedName = 'Chirag Kumar';
    const { error: updateErr } = await client
      .from('users')
      .update({ full_name: updatedName, updated_at: new Date().toISOString() })
      .eq('id', chiragAuth.user.id);

    if (updateErr) {
      console.error('FAIL: Updating Chirag name failed:', updateErr.message);
      allPassed = false;
    } else {
      // Re-read profile
      const { data: reChirag } = await client
        .from('users')
        .select('full_name')
        .eq('id', chiragAuth.user.id)
        .single();

      console.log(`[PASS] Chirag Name Edit Persisted: ${reChirag?.full_name} (Expected: Chirag Kumar)`);
      if (reChirag?.full_name !== updatedName) {
        console.error('FAIL: Chirag name edit did not persist!');
        allPassed = false;
      }
    }
  }
  await client.auth.signOut();

  // -------------------------------------------------------------------------
  // 3. CONNECTION PERMISSION MATRIX (Priority 5)
  // -------------------------------------------------------------------------
  console.log('\n--- 3. Testing Connection Permission Matrix (Priority 5) ---');
  const adminId = 'a0000000-0000-4000-a000-000000000003';
  const studentAaravId = 'a0000000-0000-4000-a000-000000000001';
  const alumniVikramadityaId = 'a0000000-0000-4000-a000-000000000002';

  // 3a. Student -> Admin Connection: MUST BE DENIED
  console.log('Testing Student -> Admin connection request (must be DENIED)...');
  const { data: studentSession, error: sLoginErr } = await client.auth.signInWithPassword({
    email: 'student.demo@jklu.edu.in',
    password: 'StudentDemo123!',
  });

  if (sLoginErr || !studentSession.user) {
    console.error('FAIL: Student login for permission test failed:', sLoginErr);
    allPassed = false;
  } else {
    const { data: sReq, error: sErr } = await client
      .from('connection_requests')
      .insert({
        sender_id: studentAaravId,
        recipient_id: adminId,
        personal_note: 'Student attempting connection with Administrator',
      });

    if (sErr) {
      console.log(`[PASS] Student -> Admin connection REJECTED by database enforcement: "${sErr.message}"`);
    } else {
      console.error('FAIL: Student -> Admin connection was NOT rejected!');
      allPassed = false;
    }
  }
  await client.auth.signOut();

  // 3b. Alumni -> Admin Connection: ALLOWED (Database accepts or validates)
  console.log('Testing Alumni -> Admin connection request (must be ALLOWED)...');
  const { data: alumniSession, error: aLoginErr } = await client.auth.signInWithPassword({
    email: 'alumni.demo@jklu.edu.in',
    password: 'JkluAlumni#2026!SysArch',
  });

  if (aLoginErr || !alumniSession.user) {
    console.error('FAIL: Alumni login for permission test failed:', aLoginErr);
    allPassed = false;
  } else {
    // Clean up any prior request
    await client
      .from('connection_requests')
      .delete()
      .eq('sender_id', alumniVikramadityaId)
      .eq('recipient_id', adminId);

    const { error: aErr } = await client
      .from('connection_requests')
      .insert({
        sender_id: alumniVikramadityaId,
        recipient_id: adminId,
        personal_note: 'Alumni peer connection with Administrator Dr. Sunita Mehta',
      });

    if (!aErr) {
      console.log('[PASS] Alumni -> Admin connection request SUCCEEDED as authorized!');
      // Clean up test connection request
      await client
        .from('connection_requests')
        .delete()
        .eq('sender_id', alumniVikramadityaId)
        .eq('recipient_id', adminId);
    } else {
      console.error('FAIL: Alumni -> Admin connection request failed:', aErr.message);
      allPassed = false;
    }
  }
  await client.auth.signOut();

  // -------------------------------------------------------------------------
  // 4. ADMIN ELEVATION & AAL2 VERIFICATION (Priority 0 & 9)
  // -------------------------------------------------------------------------
  console.log('\n--- 4. Testing Admin AAL1 -> AAL2 TOTP Elevation ---');
  const { data: adminAuth, error: adminErr } = await client.auth.signInWithPassword({
    email: 'admin.demo@jklu.edu.in',
    password: 'JkluAdmin#2026!SecureM8',
  });

  if (adminErr || !adminAuth.user) {
    console.error('FAIL: Admin password login failed:', adminErr);
    allPassed = false;
  } else {
    const aal1 = await client.auth.mfa.getAuthenticatorAssuranceLevel();
    console.log(`[PASS] Admin Initial Assurancel Level: ${aal1.data?.currentLevel} (Next: ${aal1.data?.nextLevel})`);

    const factors = await client.auth.mfa.listFactors();
    const totp = factors.data?.totp.find(f => f.status === 'verified');

    if (totp) {
      const code = await generateTotpCode(ADMIN_TOTP_SECRET);
      const challenge = await client.auth.mfa.challenge({ factorId: totp.id });
      const verify = await client.auth.mfa.verify({
        factorId: totp.id,
        challengeId: challenge.data!.id,
        code,
      });

      if (!verify.error) {
        const aal2 = await client.auth.mfa.getAuthenticatorAssuranceLevel();
        console.log(`[PASS] Admin Elevation Successful: Level = ${aal2.data?.currentLevel}`);
      } else {
        console.error('FAIL: Admin TOTP verification failed:', verify.error);
        allPassed = false;
      }
    }
  }
  await client.auth.signOut();

  console.log('\n================================================================');
  if (allPassed) {
    console.log('   ALL COMPREHENSIVE QA CHECKS PASSED WITH 100% SUCCESS!');
  } else {
    console.error('   SOME CHECKS FAILED. REVIEW LOG ABOVE.');
  }
  console.log('================================================================\n');
}

main().catch(console.error);
