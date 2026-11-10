import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function test() {
  console.log('1. Signing in as alumni.demo@jklu.edu.in...');
  const { data: authData, error: authErr } = await client.auth.signInWithPassword({
    email: 'alumni.demo@jklu.edu.in',
    password: 'AlumniDemo123!',
  });
  if (authErr) throw authErr;
  console.log('Signed in. User ID:', authData.user.id);

  console.log('2. Querying mentor_profiles for caller...');
  const mpRes = await client
    .from('mentor_profiles')
    .select('*')
    .eq('user_id', authData.user.id)
    .maybeSingle();
  console.log('mentor_profile:', mpRes.data, 'error:', mpRes.error);

  const mentorProfileId = mpRes.data?.id;

  console.log('3. Querying mentorship_requests without filter (what useMentorship does initially!)...');
  const reqResNoFilter = await client
    .from('mentorship_requests')
    .select(`
      *,
      student:users!mentorship_requests_student_id_fkey (
        id,
        full_name,
        headline,
        avatar_storage_path,
        timezone
      ),
      mentor:mentor_profiles!mentorship_requests_mentor_id_fkey (
        id,
        user_id,
        user:users (
          id,
          full_name,
          headline,
          avatar_storage_path,
          timezone
        )
      )
    `);
  console.log('reqResNoFilter count:', reqResNoFilter.data?.length, 'error:', reqResNoFilter.error);

  console.log('4. Querying mentorship_sessions without filter (what useMentorship does initially!)...');
  const sessResNoFilter = await client
    .from('mentorship_sessions')
    .select(`
      *,
      student:users!mentorship_sessions_student_id_fkey (
        id,
        full_name,
        headline,
        avatar_storage_path,
        timezone
      ),
      mentor:mentor_profiles!mentorship_sessions_mentor_id_fkey (
        id,
        user_id,
        user:users (
          id,
          full_name,
          headline,
          avatar_storage_path,
          timezone
        )
      ),
      feedback:session_feedback (*)
    `);
  console.log('sessResNoFilter count:', sessResNoFilter.data?.length, 'error:', sessResNoFilter.error);

  console.log('5. Querying mentorship_sessions WITH mentor_id = mentorProfileId...');
  const sessResWithFilter = await client
    .from('mentorship_sessions')
    .select('*')
    .eq('mentor_id', mentorProfileId);
  console.log('sessResWithFilter count:', sessResWithFilter.data?.length, 'error:', sessResWithFilter.error);

  console.log('6. Querying DashboardRouteShell session count (using user_id instead of mentor_id!)...');
  const dashboardSess = await client
    .from('mentorship_sessions')
    .select('*', { count: 'exact', head: true })
    .eq('mentor_id', authData.user.id)
    .eq('status', 'SCHEDULED');
  console.log('DashboardRouteShell session query count:', dashboardSess.count, 'error:', dashboardSess.error);
}

test().catch(console.error);
