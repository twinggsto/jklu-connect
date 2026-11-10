import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'http://127.0.0.1:54321';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTY5ODU3ODQwMCwiZXhwIjoyMDE0MTU0NDAwfQ.Jk9P69GsmxVceb9UtP4L_9vdSm_QvPqT_sHff_k4p7s';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJpYXQiOjE2OTg1Nzg0MDAsImV4cCI6MjAxNDE1NDQwMH0.VGhpcyBpcyBhIHBsYWNlaG9sZGVyIGFub24ga2V5';

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
const alumniClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function main() {
  const signInRes = await alumniClient.auth.signInWithPassword({
    email: 'alumni.demo@jklu.edu.in',
    password: 'Password123!',
  });
  console.log('Alumni signIn error:', signInRes.error, 'user:', signInRes.data?.user?.id);

  const { data: mp } = await supabaseAdmin
    .from('mentor_profiles')
    .select('id, user_id')
    .eq('user_id', authData.user?.id)
    .single();
  console.log('MentorProfile ID:', mp?.id, 'User ID:', mp?.user_id);

  const { data: s } = await supabaseAdmin.from('users').select('id').eq('role', 'STUDENT').limit(1).single();

  const pastStart = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const pastEnd = new Date(Date.now() - 15 * 60 * 1000).toISOString();

  const { data: session, error: insErr } = await supabaseAdmin.from('mentorship_sessions').insert({
    mentor_id: mp.id,
    student_id: s.id,
    scheduled_start_at: pastStart,
    scheduled_end_at: pastEnd,
    status: 'CONFIRMED'
  }).select().single();
  console.log('Inserted session:', session?.id, 'insErr:', insErr);

  const { data: rpcRes, error: compErr } = await alumniClient.rpc('complete_mentorship_session', {
    p_session_id: session.id
  });
  console.log('complete_mentorship_session result:', rpcRes, 'compErr:', compErr);
}

main().catch(console.error);
