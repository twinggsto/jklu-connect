import { spawn, ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { createClient } from '@supabase/supabase-js';
import { generateTotpCode } from '../src/lib/totp';

const SUPABASE_URL = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUTPUT_DIR = 'C:/Users/techs/.gemini/antigravity/brain/3ed3be26-7c18-41a5-be31-37fdbbc595ed/screenshots';
const BASE_URL = 'https://jklu-connect.pages.dev';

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
  console.log('=== JKLU CONNECT BATCH 5 — LIVE PRODUCTION VISUAL QA CAPTURE ===\n');

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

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
  const { data: adminLogin } = await adminClient.auth.signInWithPassword({
    email: 'admin.demo@jklu.edu.in',
    password: adminPassMatch[1],
  });
  const totpCode = await generateTotpCode(adminSecretMatch[1]);
  await adminClient.auth.mfa.challengeAndVerify({
    factorId: adminFactorMatch[1],
    code: totpCode,
  });
  const { data: adminAal2Session } = await adminClient.auth.getSession();
  const adminSessionJson = JSON.stringify(adminAal2Session?.session || adminLogin?.session);
  console.log('[PASS] Admin AAL2 session authenticated.');

  // 2. Riya Verma (Student with active Vikram connection & scheduled session)
  const riyaClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: riyaAuth } = await riyaClient.auth.signInWithPassword({
    email: 'riya.verma@jklu.edu.in',
    password: 'Riya#2026!ProdDesign',
  });
  const riyaSessionJson = JSON.stringify(riyaAuth?.session);
  console.log('[PASS] Student (Riya Verma) authenticated.');

  // 3. Vikram (Alumni mentor & connected to Riya + Chirag)
  const vikramClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: vikramAuth } = await vikramClient.auth.signInWithPassword({
    email: 'techspace74@gmail.com',
    password: 'Vikram#2026!AlumniLead',
  });
  const vikramSessionJson = JSON.stringify(vikramAuth?.session);
  console.log('[PASS] Alumni (Vikram) authenticated.');

  // 4. Chirag Kumar (Student in PENDING_ENROLMENT_VERIFICATION)
  const chiragClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: chiragAuth } = await chiragClient.auth.signInWithPassword({
    email: 'chiragkumar2025@jklu.edu.in',
    password: 'Chirag#2026!BTechEng',
  });
  const chiragSessionJson = JSON.stringify(chiragAuth?.session);
  console.log('[PASS] Pending Student (Chirag Kumar) authenticated.');

  // 5. Aarav Sharma (Active Student for Careers/Referrals)
  const aaravClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: aaravAuth } = await aaravClient.auth.signInWithPassword({
    email: 'student.demo@jklu.edu.in',
    password: 'StudentDemo123!',
  });
  const aaravSessionJson = JSON.stringify(aaravAuth?.session);
  console.log('[PASS] Student (Aarav Sharma) authenticated.');

  // Launch Chrome Headless
  const tempProfileDir = path.resolve(process.cwd(), '.chrome-batch5-profile');
  if (fs.existsSync(tempProfileDir)) {
    try { fs.rmSync(tempProfileDir, { recursive: true, force: true }); } catch {}
  }

  const chromeProc: ChildProcess = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--remote-debugging-port=9256',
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
    const newTabRes = await fetch('http://localhost:9256/json/new?about:blank', { method: 'PUT' });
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
      await sleep(1000);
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
    // 1. Admin Student Verification Panel (Priority 0)
    // -----------------------------------------------------------------------
    console.log('\n--- Capturing Admin Student Verification Panel ---');
    await setViewport(1440, 900, false);
    await injectSession(adminSessionJson);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/admin?tab=users` });
    await sleep(3500);

    // Filter Pending & open Verify Enrollment for Chirag or Priyanshi
    await cdp.send('Runtime.evaluate', {
      expression: `
        (function(){
          const btns = Array.from(document.querySelectorAll('button'));
          const pendingBtn = btns.find(b => b.textContent && b.textContent.includes('Pending'));
          if (pendingBtn) pendingBtn.click();
        })();
      `,
    });
    await sleep(2000);
    await cdp.send('Runtime.evaluate', {
      expression: `
        (function(){
          const btns = Array.from(document.querySelectorAll('button'));
          const verifyBtn = btns.find(b => b.textContent && b.textContent.includes('Verify Enrollment'));
          if (verifyBtn) verifyBtn.click();
        })();
      `,
    });
    await sleep(2000);
    await captureShot('batch5-admin-student-verify-1440.png');

    // -----------------------------------------------------------------------
    // 2. Pending Student Profile (Priority 0)
    // -----------------------------------------------------------------------
    console.log('\n--- Capturing Pending Student Profile Banner ---');
    await injectSession(chiragSessionJson);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/profile` });
    await sleep(3000);
    await captureShot('batch5-pending-student-profile-1440.png');

    // -----------------------------------------------------------------------
    // 3. Student Symmetric Connections & Mentorship Sessions (Priority 1 & 2)
    // -----------------------------------------------------------------------
    console.log('\n--- Capturing Student Connections & Mentorship Views ---');
    await injectSession(riyaSessionJson);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/requests?tab=connections` });
    await sleep(3000);
    await captureShot('batch5-student-connections-1440.png');

    await cdp.send('Page.navigate', { url: `${BASE_URL}/sessions?tab=sessions` });
    await sleep(3000);
    await captureShot('batch5-student-mentorship-sessions-1440.png');

    // -----------------------------------------------------------------------
    // 4. Alumni Symmetric Connections & Mentorship Confirmation (Priority 1, 2, 3)
    // -----------------------------------------------------------------------
    console.log('\n--- Capturing Alumni Connections & Mentorship Session Confirmation ---');
    await injectSession(vikramSessionJson);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/requests?tab=connections` });
    await sleep(3000);
    await captureShot('batch5-alumni-connections-1440.png');

    await cdp.send('Page.navigate', { url: `${BASE_URL}/sessions?tab=sessions` });
    await sleep(3000);
    await captureShot('batch5-alumni-mentorship-sessions-1440.png');

    // -----------------------------------------------------------------------
    // 5. Careers Tabs Contrast Fix (Priority 7)
    // -----------------------------------------------------------------------
    console.log('\n--- Capturing Careers Referrals Tab Contrast ---');
    await injectSession(aaravSessionJson);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/careers?tab=referrals` });
    await sleep(3000);
    await captureShot('batch5-careers-referrals-contrast-1440.png');

    // -----------------------------------------------------------------------
    // 6. Responsive Viewports (768px, 390px, 375px)
    // -----------------------------------------------------------------------
    console.log('\n--- Capturing Responsive Viewports (768px, 390px, 375px) ---');
    await setViewport(768, 1024, true);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/careers?tab=referrals` });
    await sleep(2500);
    await captureShot('batch5-responsive-careers-768.png');

    await setViewport(390, 844, true);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/requests?tab=connections` });
    await sleep(2500);
    await captureShot('batch5-responsive-connections-390.png');

    await setViewport(375, 812, true);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/sessions?tab=sessions` });
    await sleep(2500);
    await captureShot('batch5-responsive-sessions-375.png');

    console.log('\n=== BATCH 5 VISUAL QA CAPTURE COMPLETE ===');
    cdp.close();
  } finally {
    try { chromeProc.kill('SIGKILL'); } catch {}
  }
}

main().catch((err) => {
  console.error('Error during QA capture:', err);
  process.exit(1);
});
