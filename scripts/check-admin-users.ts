import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function run() {
  const { data: adminUsers } = await supabaseAdmin.from('users').select('*').eq('role', 'ADMIN');
  console.log('Admin users in DB:', adminUsers);

  const { data: authUsers } = await supabaseAdmin.auth.admin.listUsers();
  const admins = authUsers.users.filter(u => u.email?.includes('admin'));
  console.log('Auth admins:', admins.map(a => ({ id: a.id, email: a.email, factors: a.factors })));
}

run();
