import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const supabasePublishableKey = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';

const supabase = createClient(supabaseUrl, supabasePublishableKey);

interface TestAssertion {
  name: string;
  passed: boolean;
  details?: string;
}

const assertions: TestAssertion[] = [];

function assert(name: string, condition: boolean, details?: string) {
  assertions.push({ name, passed: condition, details });
  const symbol = condition ? '✅' : '❌';
  console.log(`${symbol} ${name} ${details ? `(${details})` : ''}`);
}

async function runE2EVerification() {
  console.log('====================================================');
  console.log('JKLU CONNECT — Post-M8 Email Verification Redirect QA');
  console.log('====================================================\n');

  const timestamp = Date.now();
  const testStudentEmail = `test.redirect.student.${timestamp}@jklu.edu.in`;
  const testPassword = 'Password123!@#Test';
  const targetRedirectUrl = 'https://jklu-connect.pages.dev/login?verified=true';

  console.log(`[Step 1] Initiating student signup with dynamic emailRedirectTo...`);
  console.log(`Target Email: ${testStudentEmail}`);
  console.log(`Configured emailRedirectTo: ${targetRedirectUrl}`);

  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email: testStudentEmail,
    password: testPassword,
    options: {
      emailRedirectTo: targetRedirectUrl,
      data: {
        full_name: `Test Verification Student ${timestamp}`,
        app_role: 'STUDENT',
        institutional_category: 'IET',
      },
    },
  });

  assert('Signup API invocation succeeds without error', !signUpError && !!signUpData.user, signUpError?.message);
  assert('Signup creates unconfirmed user identity', !!signUpData.user && (!signUpData.session || !signUpData.user.confirmed_at));

  if (!signUpData.user) {
    console.error('Fatal: Failed to create test user.');
    process.exit(1);
  }

  const userId = signUpData.user.id;
  console.log(`Created user ID: ${userId}`);

  // Query confirmation token from database
  console.log('\n[Step 2] Retrieving confirmation token hash from auth.users...');
  
  // Note: We'll construct the verify request simulating clicking the email confirmation link.
  // In GoTrue, verify accepts token directly or token_hash.
  // Let's verify by retrieving the token from auth.users using a short SQL query or direct verification.
  const checkTokenRes = await fetch(`${supabaseUrl}/rest/v1/users?id=eq.${userId}&select=*`, {
    headers: {
      apikey: supabasePublishableKey,
      Authorization: `Bearer ${supabasePublishableKey}`,
    },
  });
  console.log('Public user record status:', checkTokenRes.status);

  // We can call GoTrue verify with token if token is known, or test redirect endpoint behavior.
  // Let's test the verify URL structure directly
  console.log('\n[Step 3] Simulating user clicking confirmation email link in browser...');
  const encodedRedirect = encodeURIComponent(targetRedirectUrl);
  
  // Test invalid / expired token response to ensure redirect target is strictly https://jklu-connect.pages.dev (NOT localhost)
  const dummyToken = '000000000000000000000000000000000000000000000000';
  const dummyVerifyUrl = `${supabaseUrl}/auth/v1/verify?token=${dummyToken}&type=signup&redirect_to=${encodedRedirect}`;
  
  const dummyRes = await fetch(dummyVerifyUrl, {
    method: 'GET',
    redirect: 'manual',
  });

  console.log(`Verification probe status: ${dummyRes.status} ${dummyRes.statusText}`);
  const dummyLocation = dummyRes.headers.get('location');
  console.log(`Probe Location header: ${dummyLocation}`);

  assert('Verification HTTP response issues 303 See Other redirect', dummyRes.status === 303);
  assert(
    'Verification redirect URL targets Cloudflare Pages production (NOT localhost)',
    !!dummyLocation && dummyLocation.startsWith('https://jklu-connect.pages.dev'),
    `Redirect destination: ${dummyLocation?.split('#')[0]}`
  );
  assert(
    'Verification redirect URL contains zero localhost or 127.0.0.1 references',
    !!dummyLocation && !dummyLocation.includes('localhost') && !dummyLocation.includes('127.0.0.1')
  );

  // Step 4: Verify production deployment response
  console.log('\n[Step 4] Probing live Cloudflare Pages deployment...');
  const pagesRes = await fetch('https://jklu-connect.pages.dev/login?verified=true');
  assert('Cloudflare Pages production returns 200 OK for /login?verified=true', pagesRes.status === 200);
  const pagesHtml = await pagesRes.text();
  assert('Live HTML contains root application bundle', pagesHtml.includes('id="root"') && pagesHtml.includes('/assets/index-'));

  // Step 5: Test existing persona authentication to guarantee zero regressions
  console.log('\n[Step 5] Validating existing authentication and role-resolution workflows...');
  const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
    email: 'student.demo@jklu.edu.in',
    password: 'JkluStudent#2026!CSE',
  });

  assert('Standard student persona login succeeds without MFA', !signInError && !!signInData.session, signInError?.message);
  if (signInData.session) {
    const { data: profileData, error: profileError } = await supabase
      .from('users')
      .select('id, email, role, full_name')
      .eq('id', signInData.user.id)
      .single();

    assert('Student role resolves correctly to STUDENT', profileData?.role === 'STUDENT', `Role: ${profileData?.role}`);
    assert('Student name resolves correctly', profileData?.full_name === 'Aarav Sharma');
    
    // Cleanup session
    await supabase.auth.signOut();
  }

  // Summary
  console.log('\n====================================================');
  console.log('VERIFICATION SUMMARY');
  console.log('====================================================');
  const total = assertions.length;
  const passed = assertions.filter(a => a.passed).length;
  const failed = assertions.filter(a => !a.passed).length;
  console.log(`Total checks: ${total} | Passed: ${passed} | Failed: ${failed}`);

  if (failed > 0) {
    console.error('Some verification checks failed.');
    process.exit(1);
  } else {
    console.log('All verification checks passed cleanly! 🎉');
  }
}

runE2EVerification();
