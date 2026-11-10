import { spawn, ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { createClient } from '@supabase/supabase-js';
import { generateTotpCode } from '../src/lib/totp';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUTPUT_DIR = 'C:/Users/techs/.gemini/antigravity/brain/3ed3be26-7c18-41a5-be31-37fdbbc595ed/screenshots';
const BASE_URL = 'http://localhost:4173';

const STORAGE_KEYS = [
  'sb-uyqjpvqsqvipjkajigvn-auth-token',
  'sb-127-auth-token',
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
  console.log('JKLU CONNECT — Post-M8 Quality Pass Browser QA Pipeline');
  console.log('================================================================');

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // 1. Authenticate with hosted Supabase for authentic test personas
  console.log('\n[1/4] Establishing genuine hosted Supabase auth sessions...');
  const studentClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: studentAuth, error: studentAuthErr } = await studentClient.auth.signInWithPassword({
    email: 'student.demo@jklu.edu.in',
    password: 'JkluStudent#2026!CSE',
  });
  if (studentAuthErr || !studentAuth.session) {
    throw new Error(`Student auth failed: ${studentAuthErr?.message}`);
  }
  const studentSessionJson = JSON.stringify(studentAuth.session);
  console.log('  [PASS] Student Aarav Sharma session established');

  const alumniClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: alumniAuth, error: alumniAuthErr } = await alumniClient.auth.signInWithPassword({
    email: 'alumni.demo@jklu.edu.in',
    password: 'JkluAlumni#2026!SysArch',
  });
  if (alumniAuthErr || !alumniAuth.session) {
    throw new Error(`Alumni auth failed: ${alumniAuthErr?.message}`);
  }
  const alumniSessionJson = JSON.stringify(alumniAuth.session);
  console.log('  [PASS] Alumni Vikramaditya Singhania session established');

  const adminClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: adminAuth, error: adminAuthErr } = await adminClient.auth.signInWithPassword({
    email: 'admin.demo@jklu.edu.in',
    password: 'JkluAdmin#2026!SecOps',
  });
  if (adminAuthErr || !adminAuth.session) {
    throw new Error(`Admin auth failed: ${adminAuthErr?.message}`);
  }
  const factors = await adminClient.auth.mfa.listFactors();
  const totpFactor = factors.data?.totp?.[0];
  if (!totpFactor) {
    throw new Error('Admin has no registered TOTP factor');
  }
  const totpCode = await generateTotpCode('HXDMVJECJJWSRB3HWIZR4IFUGFTWKORX');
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
  console.log(`  [PASS] Admin Dr. Sunita Mehta AAL2 session established (${adminAal})`);

  // 2. Launch Headless Chrome
  console.log('\n[2/4] Spawning Headless Chrome with Remote Debugging (port 9222)...');
  const tempProfileDir = path.resolve(process.cwd(), '.chrome-post-m8-profile');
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

    const captureShot = async (filename: string) => {
      const res = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
      const filepath = path.join(OUTPUT_DIR, filename);
      fs.writeFileSync(filepath, Buffer.from(res.data, 'base64'));
      const sizeKb = (fs.statSync(filepath).size / 1024).toFixed(1);
      console.log(`    -> Captured: ${filename} (${sizeKb} KB)`);
    };

    const waitForPageReady = async (maxWaitMs = 5000) => {
      const start = Date.now();
      while (Date.now() - start < maxWaitMs) {
        const isReady = (await cdp.send('Runtime.evaluate', {
          expression: `
            (() => {
              const text = document.body.innerText || '';
              if (text.includes('Validating session & permissions...')) return false;
              const main = document.querySelector('main') || document.querySelector('#root');
              return !!(main && main.innerText.length > 20);
            })();
          `,
        })) as { result?: { value?: boolean } };

        if (isReady.result?.value) {
          await sleep(600);
          return;
        }
        await sleep(250);
      }
      await sleep(600);
    };

    const clearStorage = async () => {
      await cdp.send('Runtime.evaluate', {
        expression: `localStorage.clear(); sessionStorage.clear();`,
      });
    };

    const setSession = async (sessionJson: string) => {
      for (const k of STORAGE_KEYS) {
        await cdp.send('Runtime.evaluate', {
          expression: `localStorage.setItem('${k}', ${JSON.stringify(sessionJson)});`,
        });
      }
    };

    console.log('\n[3/4] Capturing Required Evidence across 1440px, 768px, 390px, 375px...');

    // Viewport definitions
    const viewports = [
      { name: '1440', width: 1440, height: 900, dsf: 1, isMobile: false },
      { name: '768', width: 768, height: 1024, dsf: 1, isMobile: true },
      { name: '390', width: 390, height: 844, dsf: 2, isMobile: true },
      { name: '375', width: 375, height: 667, dsf: 2, isMobile: true },
    ];

    // SECTION A: Public Homepage across all 4 viewports
    console.log('\n--- SECTION A: Public Homepage (Unauthenticated) ---');
    for (const vp of viewports) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: vp.dsf,
        mobile: vp.isMobile,
      });

      await cdp.send('Page.navigate', { url: `${BASE_URL}/` });
      await waitForPageReady();
      await clearStorage();
      await sleep(1000); // Allow globe WebGL to initialize and render

      await captureShot(`homepage-${vp.name}.png`);

      if (vp.name === '1440') {
        // Community preview section anchor scroll
        await cdp.send('Runtime.evaluate', {
          expression: `document.getElementById('community-preview')?.scrollIntoView({ behavior: 'instant', block: 'start' });`,
        });
        await sleep(500);
        await captureShot('community-preview-1440.png');

        // Close-up on the 3D globe
        await cdp.send('Runtime.evaluate', {
          expression: `window.scrollTo({ top: 0, behavior: 'instant' });`,
        });
        await sleep(300);
        await captureShot('globe-closeup-desktop.png');
      }

      if (vp.name === '390') {
        // Close-up on mobile globe
        await cdp.send('Runtime.evaluate', {
          expression: `window.scrollTo({ top: 220, behavior: 'instant' });`,
        });
        await sleep(400);
        await captureShot('globe-closeup-mobile.png');
      }
    }

    // SECTION B: Login Page & Validation
    console.log('\n--- SECTION B: Login Page & Validation ---');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
    await waitForPageReady();
    await clearStorage();
    await sleep(400);
    await captureShot('login-desktop-1440.png');

    // Trigger validation error on login by clicking Sign In with empty fields
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const submitBtn = document.querySelector('button[type="submit"]');
          if (submitBtn) submitBtn.click();
        })();
      `,
    });
    await sleep(500);
    await captureShot('login-validation-errors-1440.png');

    // Mobile Login
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
    await waitForPageReady();
    await sleep(400);
    await captureShot('login-mobile-390.png');

    // SECTION C: Registration Forms & Academic Category Verification
    console.log('\n--- SECTION C: Student & Alumni Registration ---');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

    // Student Registration
    await cdp.send('Page.navigate', { url: `${BASE_URL}/signup` });
    await waitForPageReady();
    await sleep(400);
    await captureShot('student-signup-1440.png');

    // Trigger student registration validation error
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const submitBtn = document.querySelector('button[type="submit"]');
          if (submitBtn) submitBtn.click();
        })();
      `,
    });
    await sleep(500);
    await captureShot('student-signup-validation-errors-1440.png');

    // Switch to Alumni Tab on Signup
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const alumniTab = buttons.find(b => b.innerText.includes('Alumni Registration') || b.innerText.includes('Alumni'));
          if (alumniTab) alumniTab.click();
        })();
      `,
    });
    await sleep(600);
    await captureShot('alumni-signup-categories-1440.png');

    // Trigger alumni registration validation error
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const submitBtn = document.querySelector('button[type="submit"]');
          if (submitBtn) submitBtn.click();
        })();
      `,
    });
    await sleep(500);
    await captureShot('alumni-signup-validation-errors-1440.png');

    // SECTION D: Authenticated Student Dashboard
    console.log('\n--- SECTION D: Student Dashboard ---');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: `${BASE_URL}/dashboard` });
    await sleep(300);
    await setSession(studentSessionJson);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/dashboard` });
    await waitForPageReady();
    await sleep(800);
    await captureShot('student-dashboard-1440.png');

    // Mobile Student Dashboard
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await cdp.send('Page.navigate', { url: `${BASE_URL}/dashboard` });
    await waitForPageReady();
    await sleep(600);
    await captureShot('student-dashboard-mobile-390.png');

    // SECTION E: Authenticated Alumni Dashboard & Mentorship Hub (No 'Book a Mentor')
    console.log('\n--- SECTION E: Alumni Dashboard & Mentorship Hub ---');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: `${BASE_URL}/sessions` });
    await sleep(300);
    await setSession(alumniSessionJson);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/sessions` });
    await waitForPageReady();
    await sleep(1000);
    await captureShot('alumni-mentorship-hub-1440.png');

    // Mobile Alumni Mentorship Hub
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await cdp.send('Page.navigate', { url: `${BASE_URL}/sessions` });
    await waitForPageReady();
    await sleep(800);
    await captureShot('alumni-mentorship-hub-mobile-390.png');

    // SECTION F: Admin Audit Trail (With Resolved Student / Target User Names)
    console.log('\n--- SECTION F: Admin Audit Trail ---');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: `${BASE_URL}/admin` });
    await sleep(300);
    await setSession(adminSessionJson);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/admin` });
    await waitForPageReady();
    await sleep(800);

    // Switch to Audit Trail tab in Admin
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const auditTab = buttons.find(b => b.innerText.includes('Audit Trail') || b.innerText.includes('Audit'));
          if (auditTab) auditTab.click();
        })();
      `,
    });
    await sleep(1200); // Allow audit query & target user resolution to complete
    await captureShot('admin-audit-trail-1440.png');

    // Mobile Admin Audit Trail
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await cdp.send('Page.navigate', { url: `${BASE_URL}/admin` });
    await waitForPageReady();
    await sleep(600);
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const auditTab = buttons.find(b => b.innerText.includes('Audit Trail') || b.innerText.includes('Audit'));
          if (auditTab) auditTab.click();
        })();
      `,
    });
    await sleep(1000);
    await captureShot('admin-audit-trail-mobile-390.png');

    console.log('\n[4/4] All QA Screenshots successfully captured and saved to artifacts!');
  } finally {
    try { chromeProc.kill(); } catch {}
  }
}

main().catch(err => {
  console.error('Fatal error during browser QA pipeline:', err);
  process.exit(1);
});
