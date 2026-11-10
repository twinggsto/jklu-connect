import { spawn, ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { createClient } from '@supabase/supabase-js';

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
  console.log('Establishing Alumni session...');
  const alumniClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: alumniAuth, error: alumniAuthErr } = await alumniClient.auth.signInWithPassword({
    email: 'alumni.demo@jklu.edu.in',
    password: 'JkluAlumni#2026!SysArch',
  });
  if (alumniAuthErr || !alumniAuth.session) {
    throw new Error(`Alumni auth failed: ${alumniAuthErr?.message}`);
  }
  const alumniSessionJson = JSON.stringify(alumniAuth.session);

  const tempProfileDir = path.resolve(process.cwd(), '.chrome-alumni-profile');
  if (fs.existsSync(tempProfileDir)) {
    try { fs.rmSync(tempProfileDir, { recursive: true, force: true }); } catch {}
  }

  const chromeProc: ChildProcess = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--remote-debugging-port=9223',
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
    const newTabRes = await fetch('http://localhost:9223/json/new?about:blank', { method: 'PUT' });
    const tabData = await newTabRes.json();
    const cdp = new CdpConnection(tabData['webSocketDebuggerUrl']);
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

    const waitForPageReady = async (maxWaitMs = 6000) => {
      const start = Date.now();
      while (Date.now() - start < maxWaitMs) {
        const isReady = (await cdp.send('Runtime.evaluate', {
          expression: `
            (() => {
              const text = document.body.innerText || '';
              if (text.includes('Validating session & permissions...')) return false;
              const main = document.querySelector('main') || document.querySelector('#root');
              return !!(main && main.innerText.length > 50);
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

    // 1. First navigate to blank page, inject session into localStorage
    await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
    await sleep(800);

    for (const k of STORAGE_KEYS) {
      await cdp.send('Runtime.evaluate', {
        expression: `localStorage.setItem('${k}', ${JSON.stringify(alumniSessionJson)});`,
      });
    }

    // 2. Desktop Alumni Dashboard (1440px)
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: `${BASE_URL}/dashboard` });
    await waitForPageReady();
    await sleep(1000);
    await captureShot('alumni-dashboard-1440.png');

    // 3. Desktop Alumni Mentorship Hub (1440px) - Showing 'My Sessions', 'Incoming Requests', 'Manage Availability' (NO 'Book a Mentor')
    await cdp.send('Page.navigate', { url: `${BASE_URL}/sessions` });
    await waitForPageReady();
    await sleep(1200);
    await captureShot('alumni-mentorship-hub-1440.png');

    // Click 'Manage Availability & Topics' tab
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const availTab = buttons.find(b => b.innerText.includes('Manage Availability'));
          if (availTab) availTab.click();
        })();
      `,
    });
    await sleep(800);
    await captureShot('alumni-availability-1440.png');

    // 4. Mobile Alumni Mentorship Hub (390px)
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await cdp.send('Page.navigate', { url: `${BASE_URL}/sessions` });
    await waitForPageReady();
    await sleep(1000);
    await captureShot('alumni-mentorship-hub-mobile-390.png');

    // 5. Mobile Alumni Dashboard (390px)
    await cdp.send('Page.navigate', { url: `${BASE_URL}/dashboard` });
    await waitForPageReady();
    await sleep(1000);
    await captureShot('alumni-dashboard-mobile-390.png');

    console.log('Alumni captures finished successfully!');
  } finally {
    try { chromeProc.kill(); } catch {}
  }
}

main().catch(err => {
  console.error('Alumni capture error:', err);
  process.exit(1);
});
