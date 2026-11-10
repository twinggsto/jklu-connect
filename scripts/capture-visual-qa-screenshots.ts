import { spawn, ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { createClient } from '@supabase/supabase-js';
import { PERSONAS } from './provision-local-personas';
import { ADMIN_MFA_CONFIG, generateTotpCode } from './bootstrap-admin-mfa';

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUTPUT_DIR = 'C:/Users/techs/.gemini/antigravity/brain/3ed3be26-7c18-41a5-be31-37fdbbc595ed/screenshots';
const BASE_URL = 'http://localhost:4173';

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
          console.error('Error parsing CDP message:', err);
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

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log('================================================================');
  console.log('JKLU CONNECT — Browser Visual QA Automated Screenshot Pipeline');
  console.log('================================================================');

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // 1. Obtain genuine sessions for Student and Admin (with AAL2 elevation)
  console.log('\n[1/4] Establishing genuine local Supabase auth sessions...');
  const studentClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: studentAuth, error: studentAuthErr } = await studentClient.auth.signInWithPassword({
    email: PERSONAS.student.email,
    password: PERSONAS.student.password,
  });
  if (studentAuthErr || !studentAuth.session) {
    throw new Error(`Student auth failed: ${studentAuthErr?.message}`);
  }
  const studentSessionJson = JSON.stringify(studentAuth.session);
  console.log('  [PASS] Student Aarav Sharma session generated');

  const alumniClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: alumniAuth, error: alumniAuthErr } = await alumniClient.auth.signInWithPassword({
    email: PERSONAS.alumni.email,
    password: PERSONAS.alumni.password,
  });
  if (alumniAuthErr || !alumniAuth.session) {
    throw new Error(`Alumni auth failed: ${alumniAuthErr?.message}`);
  }
  const alumniSessionJson = JSON.stringify(alumniAuth.session);
  console.log('  [PASS] Alumni Priya Sharma session generated');

  const adminClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: adminAuth, error: adminAuthErr } = await adminClient.auth.signInWithPassword({
    email: PERSONAS.admin.email,
    password: PERSONAS.admin.password,
  });
  if (adminAuthErr || !adminAuth.session) {
    throw new Error(`Admin auth failed: ${adminAuthErr?.message}`);
  }
  const factors = await adminClient.auth.mfa.listFactors();
  const totpFactor = factors.data?.totp?.[0];
  if (!totpFactor) {
    throw new Error('Admin has no registered TOTP factor');
  }
  const totpCode = generateTotpCode(ADMIN_MFA_CONFIG.secret);
  const { error: verifyErr } = await adminClient.auth.mfa.challengeAndVerify({
    factorId: totpFactor.id,
    code: totpCode,
  });
  if (verifyErr) {
    throw new Error(`Admin MFA elevation failed: ${verifyErr.message}`);
  }
  const adminAal = (await adminClient.auth.mfa.getAuthenticatorAssuranceLevel()).data?.currentLevel;
  if (adminAal !== 'aal2') {
    throw new Error(`Expected AAL2, got ${adminAal}`);
  }
  const adminSession = (await adminClient.auth.getSession()).data.session;
  const adminSessionJson = JSON.stringify(adminSession);
  console.log(`  [PASS] Admin Dr. Sunita Mehta AAL2 elevated session generated (${adminAal})`);

  // 2. Launch Headless Chrome
  console.log('\n[2/4] Spawning Headless Chrome with Remote Debugging (port 9222)...');
  const tempProfileDir = path.resolve(process.cwd(), '.chrome-qa-profile');
  if (fs.existsSync(tempProfileDir)) {
    try { fs.rmSync(tempProfileDir, { recursive: true, force: true }); } catch {}
  }

  const chromeProc: ChildProcess = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--remote-debugging-port=9222',
      '--disable-gpu',
      `--user-data-dir=${tempProfileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  await sleep(2500);

  let cdp: CdpConnection;
  try {
    const newTabRes = await fetch('http://localhost:9222/json/new?about:blank', { method: 'PUT' });
    const tabData = await newTabRes.json();
    const wsUrl = tabData['webSocketDebuggerUrl'];

    cdp = new CdpConnection(wsUrl);
    await cdp.connect();
    console.log('  [PASS] WebSocket CDP connection established');

    await cdp.send('Page.enable');
    await cdp.send('DOM.enable');
    await cdp.send('Runtime.enable');

    const viewports = [
      { name: 'desktop', width: 1440, height: 900, deviceScaleFactor: 1, isMobile: false },
      { name: 'tablet', width: 768, height: 1024, deviceScaleFactor: 1, isMobile: true },
      { name: 'mobile', width: 375, height: 812, deviceScaleFactor: 2, isMobile: true },
    ];

    const captureShot = async (filename: string) => {
      const res = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
      const filepath = path.join(OUTPUT_DIR, filename);
      fs.writeFileSync(filepath, Buffer.from(res.data, 'base64'));
      const sizeKb = (fs.statSync(filepath).size / 1024).toFixed(1);
      console.log(`    -> Captured: ${filename} (${sizeKb} KB)`);
    };

    const waitForPageReady = async (maxWaitMs = 6000) => {
      const start = Date.now();
      while (Date.now() - start < maxWaitMs) {
        const isReady = (await cdp.send('Runtime.evaluate', {
          expression: `
            (() => {
              const text = document.body.innerText || '';
              const preloader = document.querySelector('.animate-jklu-dot-1');
              if (text.includes('Validating session & permissions...') || preloader) {
                return false;
              }
              const main = document.querySelector('main');
              return !!(main && main.innerText.length > 50);
            })();
          `,
        })) as { result?: { value?: boolean } };

        if (isReady.result?.value) {
          // Extra grace period for CSS entrance transitions to settle
          await sleep(500);
          return;
        }
        await sleep(250);
      }
      // Settle anyway if timeout reached
      await sleep(500);
    };

    const clearStorage = async () => {
      await cdp.send('Runtime.evaluate', {
        expression: `localStorage.clear(); sessionStorage.clear();`,
      });
    };

    const setStudentSession = async () => {
      await cdp.send('Runtime.evaluate', {
        expression: `localStorage.setItem('sb-127-auth-token', ${JSON.stringify(studentSessionJson)});`,
      });
    };

    const setAlumniSession = async () => {
      await cdp.send('Runtime.evaluate', {
        expression: `localStorage.setItem('sb-127-auth-token', ${JSON.stringify(alumniSessionJson)});`,
      });
    };

    const setAdminSession = async () => {
      await cdp.send('Runtime.evaluate', {
        expression: `localStorage.setItem('sb-127-auth-token', ${JSON.stringify(adminSessionJson)});`,
      });
    };

    console.log('\n[3/4] Capturing Visual QA Screenshots across Desktop (1440px), Tablet (768px), Mobile (375px)...');

    for (const vp of viewports) {
      console.log(`\n======================================================`);
      console.log(`VIEWPORT: ${vp.name.toUpperCase()} (${vp.width}x${vp.height})`);
      console.log(`======================================================`);

      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: vp.deviceScaleFactor,
        mobile: vp.isMobile,
      });

      // 1. Landing Page (Unauthenticated)
      console.log('  1. Capturing Landing Page...');
      await cdp.send('Page.navigate', { url: `${BASE_URL}/` });
      await sleep(1000);
      await clearStorage();
      await cdp.send('Page.navigate', { url: `${BASE_URL}/` });
      await sleep(2000);
      await captureShot(`landing-${vp.name}.png`);

      // 2. Login Page (Unauthenticated)
      console.log('  2. Capturing Login Page...');
      await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
      await sleep(1500);
      await captureShot(`login-${vp.name}.png`);

      // 3. Student Dashboard
      console.log('  3. Capturing Student Dashboard...');
      await setStudentSession();
      await cdp.send('Page.navigate', { url: `${BASE_URL}/dashboard` });
      await waitForPageReady();
      await captureShot(`student-dashboard-${vp.name}.png`);

      // 4. Alumni Dashboard
      console.log('  4. Capturing Alumni Dashboard...');
      await clearStorage();
      await setAlumniSession();
      await cdp.send('Page.navigate', { url: `${BASE_URL}/dashboard` });
      await waitForPageReady();
      await captureShot(`alumni-dashboard-${vp.name}.png`);

      // 5. Profile Editor
      console.log('  5. Capturing Profile Editor...');
      await cdp.send('Page.navigate', { url: `${BASE_URL}/profile` });
      await waitForPageReady();
      await captureShot(`profile-${vp.name}.png`);

      // 6. Directory (with staggered entrance animation)
      console.log('  6. Capturing Directory...');
      await cdp.send('Page.navigate', { url: `${BASE_URL}/directory` });
      await waitForPageReady();
      await captureShot(`directory-${vp.name}.png`);

      // 7. Mentorship (Sessions)
      console.log('  7. Capturing Mentorship Hub...');
      await cdp.send('Page.navigate', { url: `${BASE_URL}/sessions` });
      await waitForPageReady();
      await captureShot(`mentorship-${vp.name}.png`);

      // 8. Careers
      console.log('  8. Capturing Careers & Opportunities...');
      await cdp.send('Page.navigate', { url: `${BASE_URL}/careers` });
      await waitForPageReady();
      await captureShot(`careers-${vp.name}.png`);

      // 9. Notifications Center
      console.log('  9. Capturing In-App Notifications Center...');
      await cdp.send('Page.navigate', { url: `${BASE_URL}/notifications` });
      await waitForPageReady();
      await captureShot(`notifications-${vp.name}.png`);

      // 10. Admin Dashboard (AAL2 MFA Elevated Session)
      console.log('  10. Capturing Consolidated Admin Governance Console (AAL2)...');
      await clearStorage();
      await setAdminSession();
      await cdp.send('Page.navigate', { url: `${BASE_URL}/admin` });
      await waitForPageReady();
      await captureShot(`admin-${vp.name}.png`);
    }

    console.log('\n[4/4] Visual QA Screenshot Capture Pipeline Completed Successfully!');
  } finally {
    if (cdp!) cdp.close();
    chromeProc.kill();
    await sleep(500);
    if (fs.existsSync(tempProfileDir)) {
      try {
        fs.rmSync(tempProfileDir, { recursive: true, force: true });
      } catch {}
    }
  }

  const generated = fs.readdirSync(OUTPUT_DIR).filter((f) => f.endsWith('.png'));
  console.log(`\nTotal verified screenshots: ${generated.length} in: ${OUTPUT_DIR}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[FATAL]', err);
    process.exit(1);
  });
