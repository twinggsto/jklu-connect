import { spawn, ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { createClient } from '@supabase/supabase-js';
import * as crypto from 'crypto';

const SUPABASE_URL = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUTPUT_DIR = path.resolve(process.cwd(), 'docs/presentation/JKLU_Connect_Presentation_Source/screenshots');
const BASE_URL = 'http://localhost:4173';

const STORAGE_KEYS = [
  'sb-uyqjpvqsqvipjkajigvn-auth-token',
];

const ADMIN_EMAIL = 'admin.demo@jklu.edu.in';
const ADMIN_PASS = 'JkluAdmin#2026!Sece3eec7da2c6d';
const ADMIN_TOTP_SECRET = 'KDOTILRQV4J2TWUA73R2GEJT5KLPRSKL';
const ADMIN_FACTOR_ID = 'c5b5c116-dbbc-4063-b280-c2640d006b61';

const ALUMNI_EMAIL = 'alumni.demo@jklu.edu.in';
const ALUMNI_PASS = 'JkluAlumni#2026!SysArch';

const STUDENT_EMAIL = 'student.demo@jklu.edu.in';
const STUDENT_PASS = 'StudentDemo123!';

function generateTotp(secretBase32: string): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = secretBase32.replace(/=+$/, '').toUpperCase();
  let bits = '';
  for (const ch of clean) {
    const val = alphabet.indexOf(ch);
    if (val === -1) continue;
    bits += val.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.substring(i, i + 8), 2));
  }
  const key = Buffer.from(bytes);

  const counter = Math.floor(Date.now() / 1000 / 30);
  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeBigInt64BE(BigInt(counter));

  const hmac = crypto.createHmac('sha1', key).update(counterBuffer).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return (binary % 1000000).toString().padStart(6, '0');
}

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
  console.log('=== JKLU CONNECT — ADDITIONAL GALLERY SCREENSHOT CAPTURE ===\n');

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // 1. Authenticate Sessions
  console.log('[Auth] Authenticating Supabase sessions...');
  const adminClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  await adminClient.auth.signInWithPassword({ email: ADMIN_EMAIL, password: ADMIN_PASS });
  const totpCode = generateTotp(ADMIN_TOTP_SECRET);
  await adminClient.auth.mfa.challengeAndVerify({ factorId: ADMIN_FACTOR_ID, code: totpCode });
  const { data: adminSessionData } = await adminClient.auth.getSession();
  const adminSessionJson = JSON.stringify(adminSessionData.session);

  const studentClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  await studentClient.auth.signInWithPassword({ email: STUDENT_EMAIL, password: STUDENT_PASS });
  const { data: studentSessionData } = await studentClient.auth.getSession();
  const studentSessionJson = JSON.stringify(studentSessionData.session);

  const alumniClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  await alumniClient.auth.signInWithPassword({ email: ALUMNI_EMAIL, password: ALUMNI_PASS });
  const { data: alumniSessionData } = await alumniClient.auth.getSession();
  const alumniSessionJson = JSON.stringify(alumniSessionData.session);

  // 2. Launch Headless Chrome
  const tempProfileDir = path.resolve(process.cwd(), '.chrome-gallery-profile');
  if (fs.existsSync(tempProfileDir)) {
    try { fs.rmSync(tempProfileDir, { recursive: true, force: true }); } catch {}
  }

  const chromeProc: ChildProcess = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--remote-debugging-port=9288',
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
    const newTabRes = await fetch('http://localhost:9288/json/new?about:blank', { method: 'PUT' });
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
      console.log(`  ✓ Captured: ${filename} (${sizeKb} KB)`);
    };

    const clearSession = async () => {
      await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
      await sleep(800);
      for (const k of STORAGE_KEYS) {
        await cdp.send('Runtime.evaluate', {
          expression: `localStorage.removeItem('${k}');`,
        });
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
        deviceScaleFactor: 2,
        mobile,
      });
      await cdp.send('Emulation.setVisibleSize', { width, height });
    };

    await setViewport(1440, 900, false);

    // 1. Forgot Password Page
    console.log('[Shot] Forgot Password Page...');
    await clearSession();
    await cdp.send('Page.navigate', { url: `${BASE_URL}/forgot-password` });
    await sleep(1500);
    await captureShot('forgot-password-1440.png');

    // 2. Suspended Page
    console.log('[Shot] Suspended Page...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/suspended` });
    await sleep(1500);
    await captureShot('suspended-account-1440.png');

    // 3. 404 Page Not Found
    console.log('[Shot] 404 Page Not Found...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/route-that-does-not-exist` });
    await sleep(1500);
    await captureShot('not-found-404-1440.png');

    // 4. Student signup domain validation error
    console.log('[Shot] Student Signup Non-JKLU Domain Error...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/signup` });
    await sleep(1500);
    await cdp.send('Runtime.evaluate', {
      expression: `
        const inputs = Array.from(document.querySelectorAll('input'));
        const emailInput = inputs.find(i => i.type === 'email' || i.name === 'email' || i.placeholder?.toLowerCase().includes('email'));
        if (emailInput) {
          emailInput.value = 'john.doe@gmail.com';
          emailInput.dispatchEvent(new Event('input', { bubbles: true }));
          emailInput.dispatchEvent(new Event('change', { bubbles: true }));
          emailInput.dispatchEvent(new Event('blur', { bubbles: true }));
        }
        const submitBtn = Array.from(document.querySelectorAll('button')).find(b => b.type === 'submit' || b.textContent.includes('Register') || b.textContent.includes('Sign Up'));
        if (submitBtn) submitBtn.click();
      `,
    });
    await sleep(1200);
    await captureShot('student-signup-domain-error-1440.png');

    // 5. Admin TOTP MFA Challenge Modal
    console.log('[Shot] Admin Login TOTP MFA Modal...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
    await sleep(1500);
    await cdp.send('Runtime.evaluate', {
      expression: `
        const emailInput = document.querySelector('input[type="email"], input[id="email"]');
        const passInput = document.querySelector('input[type="password"], input[id="password"]');
        if (emailInput && passInput) {
          emailInput.value = '${ADMIN_EMAIL}';
          emailInput.dispatchEvent(new Event('input', { bubbles: true }));
          emailInput.dispatchEvent(new Event('change', { bubbles: true }));
          passInput.value = '${ADMIN_PASS}';
          passInput.dispatchEvent(new Event('input', { bubbles: true }));
          passInput.dispatchEvent(new Event('change', { bubbles: true }));
        }
        const submitBtn = Array.from(document.querySelectorAll('button')).find(b => b.type === 'submit' || b.textContent.includes('Sign In'));
        if (submitBtn) submitBtn.click();
      `,
    });
    await sleep(2500);
    await captureShot('login-mfa-modal-1440.png');

    // 6. Alumni Post Job Modal
    console.log('[Shot] Alumni Post Job Opportunity Modal...');
    await injectSession(alumniSessionJson);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/careers` });
    await sleep(2500);
    await cdp.send('Runtime.evaluate', {
      expression: `
        const btns = Array.from(document.querySelectorAll('button'));
        const postBtn = btns.find(b => b.textContent.includes('Post') || b.textContent.includes('Share Opportunity'));
        if (postBtn) postBtn.click();
      `,
    });
    await sleep(1500);
    await captureShot('alumni-post-job-modal-1440.png');

    // 7. Student Apply for Job Modal
    console.log('[Shot] Student Apply For Job Modal...');
    await injectSession(studentSessionJson);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/careers` });
    await sleep(2500);
    await cdp.send('Runtime.evaluate', {
      expression: `
        const cards = Array.from(document.querySelectorAll('div, button'));
        const applyBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Apply') || b.textContent.includes('View Details'));
        if (applyBtn) applyBtn.click();
      `,
    });
    await sleep(1500);
    await captureShot('student-job-application-modal-1440.png');

    // 8. Student Booking Mentorship Slot Modal
    console.log('[Shot] Student Mentorship Booking Modal...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/sessions?tab=discovery` });
    await sleep(2500);
    await cdp.send('Runtime.evaluate', {
      expression: `
        const bookBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Book') || b.textContent.includes('Request Session'));
        if (bookBtn) bookBtn.click();
      `,
    });
    await sleep(1500);
    await captureShot('student-booking-modal-1440.png');

    // 9. Student Notifications Page
    console.log('[Shot] Student Full Notifications Page...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/notifications` });
    await sleep(2000);
    await captureShot('student-notifications-page-1440.png');

    cdp.close();
    console.log('\n[Done] Additional screenshots captured successfully!');
  } finally {
    try {
      chromeProc.kill('SIGTERM');
    } catch {}
  }
}

main().catch((err) => {
  console.error('Fatal error during capture:', err);
  process.exit(1);
});
