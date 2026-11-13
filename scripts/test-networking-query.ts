import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';

async function main() {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  // Sign in as Riya Verma (riya.verma@jklu.edu.in)
  const { data: auth, error: authErr } = await client.auth.signInWithPassword({
    email: 'riya.verma@jklu.edu.in',
    password: 'Riya#2026!ProdDesign',
  });

  if (authErr || !auth.user) {
    console.error('Auth error:', authErr);
    return;
  }

  console.log('Logged in as:', auth.user.email, auth.user.id);

  // 1. Query connection_requests
  const { data: sentReqs, error: sentErr } = await client
    .from('connection_requests')
    .select(`
      id,
      sender_id,
      recipient_id,
      status,
      recipient:users!connection_requests_recipient_id_fkey(id, full_name, role)
    `);

  console.log('\nSent Requests:');
  console.log('Error:', sentErr);
  console.log('Data:', JSON.stringify(sentReqs, null, 2));

  // 2. Query connections
  const { data: conns, error: connErr } = await client
    .from('connections')
    .select(`
      id,
      user_one_id,
      user_two_id,
      user_one:users!connections_user_one_id_fkey(id, full_name, role),
      user_two:users!connections_user_two_id_fkey(id, full_name, role)
    `);

  console.log('\nConnections:');
  console.log('Error:', connErr);
  console.log('Data:', JSON.stringify(conns, null, 2));

  // 3. Query mentorship_requests
  const { data: mentorReqs, error: mErr } = await client
    .from('mentorship_requests')
    .select(`
      id,
      mentor_id,
      student_id,
      status,
      mentor:users!mentorship_requests_mentor_id_fkey(id, full_name, role)
    `);

  console.log('\nMentorship Requests:');
  console.log('Error:', mErr);
  console.log('Data:', JSON.stringify(mentorReqs, null, 2));
}

main().catch(console.error);
