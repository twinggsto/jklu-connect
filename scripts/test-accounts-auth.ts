import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';

const candidatePasswords = [
  'Password123!',
  'StudentDemo123!',
  'AlumniDemo123!',
  'JkluStudent#2026!CSE',
  'JkluAlumni#2026!SysArch',
  'JkluAdmin#2026!SecureM8',
  'AdminDemo123!',
  'Chirag@2025!',
  'JkluStudent#2026!Test',
];

const emailsToTest = [
  'admin.demo@jklu.edu.in',
  'alumni.demo@jklu.edu.in',
  'advait.kulkarni@jklu.edu.in',
  'rohan.varma@jklu.edu.in',
  'devansh.agrawal@jklu.edu.in',
  'siddharth.mathur@jklu.edu.in',
  'kabir.mehra@jklu.edu.in',
  'ananya.sen@jklu.edu.in',
  'ishaan.bansal@jklu.edu.in',
  'mira.chawla@jklu.edu.in',
  'student.demo@jklu.edu.in',
  'priya.joshi@jklu.edu.in',
  'tanmay.bhatnagar@jklu.edu.in',
  'ananya.patel@jklu.edu.in',
  'raghav.saxena@jklu.edu.in',
  'simran.kaur@jklu.edu.in',
  'riya.verma@jklu.edu.in',
  'dhruv.kapoor@jklu.edu.in',
  'nandini.roy@jklu.edu.in',
  'chiragkumar2025@jklu.edu.in',
  'techspace74@gmail.com',
];

async function main() {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  console.log('Testing authentication across', emailsToTest.length, 'accounts...\n');

  for (const email of emailsToTest) {
    let matchedPass: string | null = null;
    for (const pass of candidatePasswords) {
      const { data, error } = await client.auth.signInWithPassword({ email, password: pass });
      if (!error && data.user) {
        matchedPass = pass;
        await client.auth.signOut();
        break;
      }
    }
    if (matchedPass) {
      console.log(`[PASS] ${email} -> password: ${matchedPass}`);
    } else {
      console.log(`[FAIL] ${email} -> no candidate password matched`);
    }
  }
}

main().catch(console.error);
