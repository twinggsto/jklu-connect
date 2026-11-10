import { createClient } from '@supabase/supabase-js';

const client = createClient('https://uyqjpvqsqvipjkajigvn.supabase.co', 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L', {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function test() {
  const { data, error } = await client.auth.signInWithPassword({
    email: 'advait.kulkarni@jklu.edu.in',
    password: 'Advait#2026!FrontEnd',
  });

  if (error) {
    console.error('Sign-in failed:', error);
  } else {
    console.log('SUCCESS! Authenticated user ID:', data.user.id, 'Email:', data.user.email);
    const { data: profile, error: profErr } = await client
      .from('users')
      .select('id, full_name, role, account_status')
      .eq('id', data.user.id)
      .single();
    console.log('Profile loaded:', profile);
  }
}

test();
