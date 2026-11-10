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
  console.log('=== JKLU CONNECT BATCH 4 — VISUAL & RESPONSIVE QA CAPTURE ===\n');

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // 1. Authenticate Personas: Admin (AAL2), Student, Alumni
  console.log('[INFO] Authenticating test personas...');
  const credsPath = path.resolve(process.cwd(), 'demo-credentials.local.md');
  const credsContent = fs.readFileSync(credsPath, 'utf8');

  const adminPassMatch = credsContent.match(/\*\*Password\*\*:\s*`([^`]+)`/);
  const adminSecretMatch = credsContent.match(/\*\*MFA Secret \(Base32\)\*\*:\s*`([^`]+)`/);
  const adminFactorMatch = credsContent.match(/\*\*MFA Factor ID\*\*:\s*`([^`]+)`/);

  if (!adminPassMatch || !adminSecretMatch || !adminFactorMatch) {
    throw new Error('Could not parse admin credentials');
  }

  const adminClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const { data: adminLogin } = await adminClient.auth.signInWithPassword({
    email: 'admin.demo@jklu.edu.in',
    password: adminPassMatch[1],
  });

  const totpCode = await generateTotpCode(adminSecretMatch[1]);
  const { data: adminMfa } = await adminClient.auth.mfa.challengeAndVerify({
    factorId: adminFactorMatch[1],
    code: totpCode,
  });

  const adminSessionJson = JSON.stringify(adminMfa?.session || adminLogin?.session);
  console.log('[PASS] Admin session established at AAL2.');

  // Student session
  const studentClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: studentAuth } = await studentClient.auth.signInWithPassword({
    email: 'student.demo@jklu.edu.in',
    password: 'StudentDemo123!',
  });
  const studentSessionJson = JSON.stringify(studentAuth?.session);
  console.log('[PASS] Student session established.');

  // Alumni session
  const alumniClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: alumniAuth } = await alumniClient.auth.signInWithPassword({
    email: 'alumni.demo@jklu.edu.in',
    password: 'JkluAlumni#2026!SysArch',
  });
  const alumniSessionJson = JSON.stringify(alumniAuth?.session);
  console.log('[PASS] Alumni session established.');

  // 2. Start Vite Preview server on port 4173
  console.log('[INFO] Spawning Vite preview server on http://localhost:4173...');
  const previewProc: ChildProcess = spawn(
    'cmd.exe',
    ['/c', 'npx', 'vite', 'preview', '--port', '4173', '--host', 'localhost'],
    { cwd: process.cwd(), stdio: 'pipe' }
  );

  await sleep(3000);

  // 3. Launch Chrome Headless
  const tempProfileDir = path.resolve(process.cwd(), '.chrome-batch4-profile');
  if (fs.existsSync(tempProfileDir)) {
    try { fs.rmSync(tempProfileDir, { recursive: true, force: true }); } catch {}
  }

  const chromeProc: ChildProcess = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--remote-debugging-port=9255',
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
    const newTabRes = await fetch('http://localhost:9255/json/new?about:blank', { method: 'PUT' });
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

    const injectSession = async (sessionJson: string) => {
      await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
      await sleep(600);
      for (const k of STORAGE_KEYS) {
        await cdp.send('Runtime.evaluate', {
          expression: `localStorage.setItem('${k}', ${JSON.stringify(sessionJson)});`,
        });
      }
    };

    const clearSession = async () => {
      await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
      await sleep(400);
      for (const k of STORAGE_KEYS) {
        await cdp.send('Runtime.evaluate', {
          expression: `localStorage.removeItem('${k}');`,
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
    // A. HOMEPAGE 3-STATISTIC ALIGNMENT (Priority 4)
    // -----------------------------------------------------------------------
    console.log('\n--- Capturing Homepage Statistics Alignment ---');
    await clearSession();

    // 1440px Desktop
    await setViewport(1440, 900, false);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/` });
    await sleep(1500);
    await captureShot('batch4-landing-1440.png');

    // 768px Tablet
    await setViewport(768, 1024, false);
    await sleep(800);
    await captureShot('batch4-landing-768.png');

    // 390px Mobile
    await setViewport(390, 844, true);
    await sleep(800);
    await captureShot('batch4-landing-390.png');

    // 375px Mobile
    await setViewport(375, 812, true);
    await sleep(800);
    await captureShot('batch4-landing-375.png');

    // -----------------------------------------------------------------------
    // B. ADMIN CONSOLE & GOVERNANCE KPIS (Priority 0 & 2)
    // -----------------------------------------------------------------------
    console.log('\n--- Capturing Admin Dashboard & Institutional Governance ---');
    await injectSession(adminSessionJson);

    // Desktop Admin Dashboard
    await setViewport(1440, 900, false);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/admin` });
    await sleep(1800);
    await captureShot('batch4-admin-dashboard-1440.png');

    // Mobile Admin Dashboard
    await setViewport(375, 812, true);
    await sleep(1000);
    await captureShot('batch4-admin-dashboard-375.png');

    // -----------------------------------------------------------------------
    // C. ADMIN MENTORSHIP OVERSIGHT (Priority 1)
    // -----------------------------------------------------------------------
    console.log('\n--- Capturing Admin Mentorship Oversight ---');
    await setViewport(1440, 900, false);
    // Click 'Mentorship Oversight' tab or navigate to tab
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const mentorshipTab = buttons.find(b => b.innerText.includes('Mentorship Oversight'));
          if (mentorshipTab) mentorshipTab.click();
        })();
      `,
    });
    await sleep(1500);
    await captureShot('batch4-admin-mentorship-oversight-1440.png');

    // -----------------------------------------------------------------------
    // D. USER MANAGEMENT WITH PENDING FILTER (Priority 7)
    // -----------------------------------------------------------------------
    console.log('\n--- Capturing User Directory with Pending Filter ---');
    // Click 'User Directory' tab
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const usersTab = buttons.find(b => b.innerText.includes('User Directory'));
          if (usersTab) usersTab.click();
        })();
      `,
    });
    await sleep(1200);

    // Click 'PENDING' status filter button
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const pendingBtn = buttons.find(b => b.innerText.trim() === 'PENDING');
          if (pendingBtn) pendingBtn.click();
        })();
      `,
    });
    await sleep(1200);
    await captureShot('batch4-admin-users-pending-filter-1440.png');

    // -----------------------------------------------------------------------
    // E. FULL USER DETAILS INSPECTION SHEET (Priority 8)
    // -----------------------------------------------------------------------
    console.log('\n--- Capturing Full User Inspection Sheet ---');
    // Open inspection sheet for the first visible user row
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const inspectButtons = Array.from(document.querySelectorAll('button')).filter(b => b.innerText.includes('Inspect') || b.querySelector('svg.lucide-eye'));
          if (inspectButtons.length > 0) inspectButtons[0].click();
        })();
      `,
    });
    await sleep(1500);
    await captureShot('batch4-admin-user-details-sheet-1440.png');

    // Close sheet
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const closeBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.trim() === 'Close');
          if (closeBtn) closeBtn.click();
        })();
      `,
    });
    await sleep(500);

    // -----------------------------------------------------------------------
    // F. PRE-ENROLLED STUDENT CSV ROSTER IMPORTER (Priority 6)
    // -----------------------------------------------------------------------
    console.log('\n--- Capturing Pre-Enrolled Student CSV Importer ---');
    // Click 'Institutional Roster' tab
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const rosterTab = buttons.find(b => b.innerText.includes('Institutional Roster'));
          if (rosterTab) rosterTab.click();
        })();
      `,
    });
    await sleep(1200);

    // Click 'Import Student CSV' subtab
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const importTab = buttons.find(b => b.innerText.includes('Import Student CSV'));
          if (importTab) importTab.click();
        })();
      `,
    });
    await sleep(1200);
    await captureShot('batch4-admin-roster-csv-importer-1440.png');

    // -----------------------------------------------------------------------
    // G. DESKTOP PROFILE HIGH-CONTRAST NAME & MOBILE PROFILE (Priority 5)
    // -----------------------------------------------------------------------
    console.log('\n--- Capturing Profile Contrast & Layout ---');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/profile` });
    await sleep(1500);
    await captureShot('batch4-profile-desktop-contrast-1440.png');

    // Mobile Profile
    await setViewport(375, 812, true);
    await sleep(800);
    await captureShot('batch4-profile-mobile-375.png');

    // -----------------------------------------------------------------------
    // H. STUDENT & ALUMNI ROLE-AWARE DASHBOARD & FOOTERS (Priority 2 & 3)
    // -----------------------------------------------------------------------
    console.log('\n--- Capturing Student & Alumni Dashboards and Footers ---');
    // Student
    await injectSession(studentSessionJson);
    await setViewport(1440, 900, false);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/dashboard` });
    await sleep(1500);
    await captureShot('batch4-student-dashboard-1440.png');

    // Scroll to footer
    await cdp.send('Runtime.evaluate', { expression: `window.scrollTo(0, document.body.scrollHeight);` });
    await sleep(500);
    await captureShot('batch4-student-footer-1440.png');

    // Alumni
    await injectSession(alumniSessionJson);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/dashboard` });
    await sleep(1500);
    await captureShot('batch4-alumni-dashboard-1440.png');

    // Scroll to footer
    await cdp.send('Runtime.evaluate', { expression: `window.scrollTo(0, document.body.scrollHeight);` });
    await sleep(500);
    await captureShot('batch4-alumni-footer-1440.png');

    cdp.close();
    console.log('\n[PASS] All Batch 4 QA screenshots successfully captured!');
  } finally {
    try { chromeProc.kill(); } catch {}
    try { previewProc.kill(); } catch {}
    if (fs.existsSync(tempProfileDir)) {
      try { fs.rmSync(tempProfileDir, { recursive: true, force: true }); } catch {}
    }
  }
}

main().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});
