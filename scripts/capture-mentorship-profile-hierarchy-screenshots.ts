import { spawn, ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { createClient } from '@supabase/supabase-js';
import * as crypto from 'crypto';

const SUPABASE_URL = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUTPUT_DIR = 'C:/Users/techs/.gemini/antigravity/brain/3ed3be26-7c18-41a5-be31-37fdbbc595ed/screenshots';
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
  console.log('=== JKLU CONNECT — RESPONSIVE SCREENSHOT CAPTURE ===\n');

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // 1. Authenticate Sessions
  console.log('[Auth] Authenticating Admin, Student, and Alumni sessions...');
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

  // 2. Start Vite Preview
  console.log('[Server] Launching Vite preview server on port 4173...');
  const previewProc: ChildProcess = spawn('npx', ['vite', 'preview', '--port', '4173'], {
    shell: true,
    stdio: 'ignore',
  });
  await sleep(3000);

  // 3. Launch Headless Chrome
  const tempProfileDir = path.resolve(process.cwd(), '.chrome-hierarchy-profile');
  if (fs.existsSync(tempProfileDir)) {
    try { fs.rmSync(tempProfileDir, { recursive: true, force: true }); } catch {}
  }

  const chromeProc: ChildProcess = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--remote-debugging-port=9261',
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
    const newTabRes = await fetch('http://localhost:9261/json/new?about:blank', { method: 'PUT' });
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
        deviceScaleFactor: 2,
        mobile,
      });
      await cdp.send('Emulation.setVisibleSize', { width, height });
    };

    // -------------------------------------------------------------
    // SHOT 1: Desktop (1440px) - Admin Academic Hierarchy & Batches
    // -------------------------------------------------------------
    console.log('[Shot 1] Admin Academic Hierarchy & Batches (1440px Desktop)...');
    await injectSession(adminSessionJson);
    await setViewport(1440, 900, false);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/admin/roster` });
    await sleep(2500);
    // Switch to HIERARCHY tab
    await cdp.send('Runtime.evaluate', {
      expression: `
        const buttons = Array.from(document.querySelectorAll('button'));
        const hierarchyBtn = buttons.find(b => b.textContent.includes('Academic Hierarchy'));
        if (hierarchyBtn) hierarchyBtn.click();
      `,
    });
    await sleep(2000);
    await captureShot('hierarchy-desktop-1440.png');

    // -------------------------------------------------------------
    // SHOT 2: Tablet (1024px) - Admin Hierarchy & Roll Allocator Tool
    // -------------------------------------------------------------
    console.log('[Shot 2] Admin Roll Allocator Tool (1024px Tablet)...');
    await setViewport(1024, 768, false);
    // Open Roll Allocator modal
    await cdp.send('Runtime.evaluate', {
      expression: `
        const buttons = Array.from(document.querySelectorAll('button'));
        const allocBtn = buttons.find(b => b.textContent.includes('Roll Allocator'));
        if (allocBtn) allocBtn.click();
      `,
    });
    await sleep(1500);
    await captureShot('hierarchy-roll-allocator-tablet-1024.png');

    // Close modal
    await cdp.send('Runtime.evaluate', {
      expression: `
        const buttons = Array.from(document.querySelectorAll('button'));
        const closeBtn = buttons.find(b => b.textContent.trim() === 'Close' || b.textContent.trim() === '✕');
        if (closeBtn) closeBtn.click();
      `,
    });
    await sleep(500);

    // -------------------------------------------------------------
    // SHOT 3: Tablet (768px) - Mentorship Sessions Manager (Student Aarav)
    // -------------------------------------------------------------
    console.log('[Shot 3] Mentorship Sessions Manager (768px Tablet)...');
    await injectSession(studentSessionJson);
    await setViewport(768, 1024, true);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/mentorship` });
    await sleep(2500);
    await captureShot('mentorship-sessions-tablet-768.png');

    // -------------------------------------------------------------
    // SHOT 4: Mobile (390px) - Student Profile Editor (Aarav)
    // -------------------------------------------------------------
    console.log('[Shot 4] Student Profile Editor (390px Mobile)...');
    await setViewport(390, 844, true);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/profile/edit` });
    await sleep(2500);
    await captureShot('profile-student-editor-mobile-390.png');

    // -------------------------------------------------------------
    // SHOT 5: Mobile (375px) - Alumni Profile Editor (Advait)
    // -------------------------------------------------------------
    console.log('[Shot 5] Alumni Profile Editor (375px Mobile)...');
    await injectSession(alumniSessionJson);
    await setViewport(375, 667, true);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/profile/edit` });
    await sleep(2500);
    await captureShot('profile-alumni-editor-mobile-375.png');

    cdp.close();
    console.log('\n[Done] All 5 responsive screenshots captured successfully!');
  } finally {
    try { chromeProc.kill(); } catch {}
    try { previewProc.kill(); } catch {}
  }
}

main().catch((err) => {
  console.error('Screenshot capture failed:', err);
  process.exit(1);
});
