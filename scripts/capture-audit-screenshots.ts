// ============================================================================
// JKLU CONNECT — Full System Audit Responsive Screenshot Capture
// Script: scripts/capture-audit-screenshots.ts
// ============================================================================

import { spawn, ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { createClient } from '@supabase/supabase-js';
import { generateTotpCode } from '../src/lib/totp';

const SUPABASE_URL = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUTPUT_DIR = 'C:/Users/techs/.gemini/antigravity/brain/3ed3be26-7c18-41a5-be31-37fdbbc595ed/screenshots';
const BASE_URL = 'http://localhost:4173';

const STORAGE_KEYS = [
  'sb-uyqjpvqsqvipjkajigvn-auth-token',
];

interface CdpMessage {
  id: number;
  method?: string;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
  error?: Record<string, unknown>;
}

class CdpConnection {
  private ws: WebSocket;
  private messageId = 1;
  private pending = new Map<number, { resolve: (val: unknown) => void; reject: (err: unknown) => void }>();

  constructor(wsUrl: string) {
    this.ws = new (globalThis as unknown as { WebSocket: new (url: string) => WebSocket }).WebSocket(wsUrl);
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws.onopen = () => resolve();
      this.ws.onerror = (e) => reject(e);
      this.ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data.toString()) as CdpMessage;
          if (msg.id && this.pending.has(msg.id)) {
            const { resolve, reject } = this.pending.get(msg.id)!;
            this.pending.delete(msg.id);
            if (msg.error) reject(new Error(JSON.stringify(msg.error)));
            else resolve(msg.result);
          }
        } catch (err) {
          console.error('CDP parse error:', err);
        }
      };
    });
  }

  async send(method: string, params: Record<string, unknown> = {}): Promise<unknown> {
    const id = this.messageId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    try {
      this.ws.close();
    } catch {}
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  console.log('=== JKLU CONNECT AUDIT — RESPONSIVE CROSS-VIEWPORT CAPTURE ===\n');

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // Read admin credentials from demo-credentials.local.md
  const credsPath = path.resolve(process.cwd(), 'demo-credentials.local.md');
  const credsContent = fs.readFileSync(credsPath, 'utf8');
  const adminPassMatch = credsContent.match(/\*\*Password\*\*:\s*`([^`]+)`/);
  const adminSecretMatch = credsContent.match(/\*\*MFA Secret \(Base32\)\*\*:\s*`([^`]+)`/);
  const adminFactorMatch = credsContent.match(/\*\*MFA Factor ID\*\*:\s*`([^`]+)`/);
  if (!adminPassMatch || !adminSecretMatch || !adminFactorMatch) {
    throw new Error('Could not parse admin credentials');
  }

  // 1. Admin AAL2 Session
  const adminClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  await adminClient.auth.signInWithPassword({
    email: 'admin.demo@jklu.edu.in',
    password: adminPassMatch[1],
  });
  const totpCode = await generateTotpCode(adminSecretMatch[1]);
  await adminClient.auth.mfa.challengeAndVerify({
    factorId: adminFactorMatch[1],
    code: totpCode,
  });
  const { data: adminAal2Session } = await adminClient.auth.getSession();
  const adminSessionJson = JSON.stringify(adminAal2Session.session);

  // 2. Student Aarav Session
  const aaravClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  await aaravClient.auth.signInWithPassword({
    email: 'student.demo@jklu.edu.in',
    password: 'StudentDemo123!',
  });
  const { data: aaravSession } = await aaravClient.auth.getSession();
  const aaravSessionJson = JSON.stringify(aaravSession.session);

  // 3. Alumni Advait Session
  const advaitClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  await advaitClient.auth.signInWithPassword({
    email: 'advait.kulkarni@jklu.edu.in',
    password: 'Advait#2026!FrontEnd',
  });
  const { data: advaitSession } = await advaitClient.auth.getSession();
  const advaitSessionJson = JSON.stringify(advaitSession.session);

  // Start Vite preview server on port 4173
  console.log('Starting Vite preview server on port 4173...');
  const previewProc: ChildProcess = spawn('npx', ['vite', 'preview', '--port', '4173'], {
    shell: true,
    stdio: 'ignore',
  });

  await sleep(3000);

  // Launch Headless Chrome
  const tempProfileDir = path.resolve(process.cwd(), '.chrome-audit-profile');
  if (fs.existsSync(tempProfileDir)) {
    try { fs.rmSync(tempProfileDir, { recursive: true, force: true }); } catch {}
  }

  const chromeProc: ChildProcess = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--remote-debugging-port=9258',
      '--disable-gpu',
      `--user-data-dir=${tempProfileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  await sleep(2500);

  try {
    const newTabRes = await fetch('http://localhost:9258/json/new?about:blank', { method: 'PUT' });
    const tabData = (await newTabRes.json()) as any;
    const cdp = new CdpConnection(tabData.webSocketDebuggerUrl);
    await cdp.connect();

    await cdp.send('Page.enable');
    await cdp.send('DOM.enable');
    await cdp.send('Runtime.enable');

    const captureShot = async (filename: string) => {
      const res = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
      const filepath = path.join(OUTPUT_DIR, filename);
      fs.writeFileSync(filepath, Buffer.from(res.data, 'base64'));
      const sizeKb = (fs.statSync(filepath).size / 1024).toFixed(1);
      console.log(`  -> Captured: ${filename} (${sizeKb} KB)`);
    };

    const clearAuth = async () => {
      await cdp.send('Page.navigate', { url: `${BASE_URL}/` });
      await sleep(500);
      for (const k of STORAGE_KEYS) {
        await cdp.send('Runtime.evaluate', { expression: `localStorage.removeItem('${k}');` });
      }
    };

    const injectSession = async (sessionJson: string) => {
      await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
      await sleep(800);
      for (const k of STORAGE_KEYS) {
        await cdp.send('Runtime.evaluate', {
          expression: `localStorage.setItem('${k}', ${JSON.stringify(sessionJson)});`,
        });
      }
    };

    const setViewport = async (width: number, height: number, mobile = false) => {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile,
      });
    };

    // -----------------------------------------------------------------------
    // 1. Desktop 1440x900 — Public Landing Page
    // -----------------------------------------------------------------------
    console.log('\n--- 1. Desktop 1440x900: Public Landing Page ---');
    await setViewport(1440, 900, false);
    await clearAuth();
    await cdp.send('Page.navigate', { url: `${BASE_URL}/` });
    await sleep(3500);
    await captureShot('audit-desktop-landing-1440.png');

    // -----------------------------------------------------------------------
    // 2. Desktop 1440x900 — Student Dashboard
    // -----------------------------------------------------------------------
    console.log('\n--- 2. Desktop 1440x900: Student Dashboard ---');
    await injectSession(aaravSessionJson);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/dashboard` });
    await sleep(3000);
    await captureShot('audit-desktop-student-dashboard-1440.png');

    // -----------------------------------------------------------------------
    // 3. Desktop 1440x900 — Alumni Mentorship Sessions Hub
    // -----------------------------------------------------------------------
    console.log('\n--- 3. Desktop 1440x900: Alumni Mentorship Sessions Hub ---');
    await injectSession(advaitSessionJson);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/sessions?tab=sessions` });
    await sleep(3000);
    await captureShot('audit-desktop-alumni-sessions-1440.png');

    // -----------------------------------------------------------------------
    // 4. Desktop 1440x900 — Admin Governance Overview
    // -----------------------------------------------------------------------
    console.log('\n--- 4. Desktop 1440x900: Admin Governance Overview ---');
    await injectSession(adminSessionJson);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/admin?tab=overview` });
    await sleep(3500);
    await captureShot('audit-desktop-admin-overview-1440.png');

    // -----------------------------------------------------------------------
    // 5. Desktop 1440x900 — Admin User Management Table & Verification
    // -----------------------------------------------------------------------
    console.log('\n--- 5. Desktop 1440x900: Admin User Management Table ---');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/admin?tab=users` });
    await sleep(3000);
    await captureShot('audit-desktop-admin-users-1440.png');

    // -----------------------------------------------------------------------
    // 6. Standard Desktop 1280x800 — Careers & Referrals Hub
    // -----------------------------------------------------------------------
    console.log('\n--- 6. Standard Desktop 1280x800: Careers & Referrals Hub ---');
    await setViewport(1280, 800, false);
    await injectSession(aaravSessionJson);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/careers?tab=opportunities` });
    await sleep(3000);
    await captureShot('audit-standard-careers-1280.png');

    // -----------------------------------------------------------------------
    // 7. Tablet Landscape 1024x768 — Directory Hub
    // -----------------------------------------------------------------------
    console.log('\n--- 7. Tablet Landscape 1024x768: Directory Hub ---');
    await setViewport(1024, 768, false);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/directory` });
    await sleep(3000);
    await captureShot('audit-tablet-directory-1024.png');

    // -----------------------------------------------------------------------
    // 8. Tablet Portrait 768x1024 — Sessions Manager
    // -----------------------------------------------------------------------
    console.log('\n--- 8. Tablet Portrait 768x1024: Sessions Manager ---');
    await setViewport(768, 1024, false);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/sessions?tab=sessions` });
    await sleep(3000);
    await captureShot('audit-tablet-sessions-768.png');

    // -----------------------------------------------------------------------
    // 9. Modern Mobile iPhone 390x844 — Student Dashboard
    // -----------------------------------------------------------------------
    console.log('\n--- 9. Modern Mobile 390x844: Student Dashboard ---');
    await setViewport(390, 844, true);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/dashboard` });
    await sleep(3000);
    await captureShot('audit-mobile-student-dashboard-390.png');

    // -----------------------------------------------------------------------
    // 10. Compact Mobile 375x812 — Student Profile
    // -----------------------------------------------------------------------
    console.log('\n--- 10. Compact Mobile 375x812: Student Profile ---');
    await setViewport(375, 812, true);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/profile` });
    await sleep(3000);
    await captureShot('audit-mobile-profile-375.png');

    console.log('\n=== ALL 10 RESPONSIVE AUDIT SCREENSHOTS CAPTURED SUCCESSFULLY ===\n');
    cdp.close();
  } finally {
    try { chromeProc.kill(); } catch {}
    try { previewProc.kill(); } catch {}
    if (fs.existsSync(tempProfileDir)) {
      try { fs.rmSync(tempProfileDir, { recursive: true, force: true }); } catch {}
    }
  }
}

main().catch(err => {
  console.error('\nCAPTURE FAILED:', err);
  process.exit(1);
});
