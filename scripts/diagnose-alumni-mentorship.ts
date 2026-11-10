import { chromium } from 'playwright';

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  const consoleLogs: string[] = [];
  const networkRequests: { url: string; method: string; status: number }[] = [];
  const failedRequests: any[] = [];

  page.on('console', msg => {
    consoleLogs.push(`[${msg.type()}] ${msg.text()}`);
  });

  page.on('response', res => {
    networkRequests.push({ url: res.url(), method: res.request().method(), status: res.status() });
    if (res.status() >= 400) {
      failedRequests.push({ url: res.url(), status: res.status(), statusText: res.statusText() });
    }
  });

  console.log('1. Logging in as alumni.demo@jklu.edu.in...');
  await page.goto('http://localhost:4173/login');
  await page.fill('input[type="email"]', 'alumni.demo@jklu.edu.in');
  await page.fill('input[type="password"]', 'AlumniDemo123!');
  await page.click('button[type="submit"]');

  await page.waitForURL('**/dashboard', { timeout: 10000 });
  console.log('2. Logged in and reached /dashboard successfully.');

  // Wait 3 seconds on /dashboard and check request counts
  const reqCountAfterLogin = networkRequests.length;
  await page.waitForTimeout(3000);
  const reqCountAfterDashboardWait = networkRequests.length;
  console.log(`Requests on /dashboard: initial=${reqCountAfterLogin}, after 3s=${reqCountAfterDashboardWait}`);

  console.log('3. Navigating to /sessions...');
  await page.goto('http://localhost:4173/sessions');
  await page.waitForTimeout(1000);

  const reqCountSessionsStart = networkRequests.length;
  // Let's watch for 5 seconds on /sessions
  console.log('Observing /sessions for 5 seconds...');
  for (let i = 1; i <= 5; i++) {
    await page.waitForTimeout(1000);
    console.log(`Second ${i}: Total requests = ${networkRequests.length}`);
  }
  const reqCountSessionsEnd = networkRequests.length;
  console.log(`Requests during 5s on /sessions: ${reqCountSessionsEnd - reqCountSessionsStart}`);

  console.log('\n--- Failed Requests (HTTP >= 400) ---');
  console.log(JSON.stringify(failedRequests, null, 2));

  console.log('\n--- Console Logs (Errors & Warnings) ---');
  const errorLogs = consoleLogs.filter(l => l.includes('[error]') || l.includes('Failed') || l.includes('400') || l.includes('401') || l.includes('403') || l.includes('500'));
  console.log(JSON.stringify(errorLogs, null, 2));

  console.log('\n--- Recent 20 Network Requests on /sessions ---');
  console.log(JSON.stringify(networkRequests.slice(-20), null, 2));

  // Check if "Synchronizing" is still visible on the page
  const syncSessionsText = await page.locator('text=Synchronizing mentorship sessions...').isVisible();
  console.log(`Is 'Synchronizing mentorship sessions...' visible? ${syncSessionsText}`);

  await browser.close();
}

main().catch(err => {
  console.error('Diagnostic error:', err);
  process.exit(1);
});
