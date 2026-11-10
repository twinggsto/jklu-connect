import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIMAwPtLM8kEvvd5EUcxMKa-V6nmvElw1W64hsISDg';

const client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function checkPublication() {
  const { data, error } = await client.rpc('get_admin_audit_logs', { p_page: 1, p_per_page: 1 });
  console.log('RPC check:', error ? error.message : 'OK');
}

checkPublication().catch(console.error);
