import { createClient } from '@supabase/supabase-js';
const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function run() {
  const { data: auth, error: authErr } = await client.auth.signInWithPassword({
    email: 'admin.demo@jklu.edu.in',
    password: 'AdminDemo123!',
  });
  console.log('Admin login:', auth.user?.id, authErr);

  // Check metrics without AAL2
  const m1 = await client.rpc('get_admin_dashboard_metrics');
  console.log('Metrics at AAL1:', m1.error?.message);

  // Check audit logs at AAL1
  const logs1 = await client.from('administrative_audit_logs').select('*').limit(5);
  console.log('Audit logs at AAL1 count:', logs1.data?.length, logs1.error?.message);
}

run();
