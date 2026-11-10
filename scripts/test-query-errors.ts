import { createClient } from '@supabase/supabase-js';
const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function run() {
  await client.auth.signInWithPassword({
    email: 'admin.demo@jklu.edu.in',
    password: 'AdminDemo123!',
  });

  // Query 1
  const q1 = await client
    .from('student_enrolments')
    .select('user_id, roll_number, official_email, is_institutionally_verified, current_semester, academic_programmes(name, code)');
  console.log('Query 1 error:', q1.error);

  // Query 2
  const q2 = await client
    .from('opportunities')
    .select('*, creator:users!opportunities_creator_id_fkey(id, full_name, email, role, headline, avatar_url)')
    .in('status', ['PENDING_APPROVAL', 'CHANGES_REQUESTED']);
  console.log('Query 2 error:', q2.error);

  // Query 3
  const q3 = await client
    .from('student_enrolments')
    .select('id, user_id, official_email, roll_number, current_semester, enrolment_status, is_institutionally_verified, verified_at, created_at, academic_programmes (id, name, code), academic_cohorts (id, cohort_name, admission_year)');
  console.log('Query 3 error:', q3.error);
}

run();
