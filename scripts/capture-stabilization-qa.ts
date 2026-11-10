import { spawn, ChildProcess } from 'child_process';
import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://localhost:4173';
const OUTPUT_DIR = 'C:/Users/techs/.gemini/antigravity/brain/3ed3be26-7c18-41a5-be31-37fdbbc595ed/screenshots';

class CdpConnection {
  private ws: any;
  private messageId = 1;
  private pending = new Map<number, { resolve: (val: any) => void; reject: (err: any) => void }>();

  constructor(wsUrl: string) {
    this.ws = new (globalThis as any).WebSocket(wsUrl);
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws.onopen = () => resolve();
      this.ws.onerror = (err: any) => reject(err);
      this.ws.onmessage = (event: any) => {
        try {
          const msg = JSON.parse(event.data.toString());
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

  async send(method: string, params: Record<string, any> = {}): Promise<any> {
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

async function getWsUrl(port: number): Promise<string> {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${port}/json`, res => {
      let data = '';
      res.on('data', chunk => (data += chunk));
      res.on('end', () => {
        try {
          const targets = JSON.parse(data);
          const pageTarget = targets.find((t: any) => t.type === 'page');
          if (pageTarget && pageTarget.webSocketDebuggerUrl) {
            resolve(pageTarget.webSocketDebuggerUrl);
          } else if (targets[0] && targets[0].webSocketDebuggerUrl) {
            resolve(targets[0].webSocketDebuggerUrl);
          } else {
            reject(new Error('No valid WebSocket debug URL found'));
          }
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function captureViewport(
  cdp: CdpConnection,
  url: string,
  width: number,
  height: number,
  outputFilename: string,
  waitMs = 1200,
  afterNav?: () => Promise<void>
) {
  console.log(`[Capture] ${outputFilename} (${width}x${height}) -> ${url}`);

  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 768,
  });

  await cdp.send('Page.navigate', { url });
  await sleep(waitMs);

  if (afterNav) {
    await afterNav();
    await sleep(400);
  }

  const { data } = await cdp.send('Page.captureScreenshot', {
    format: 'png',
  });

  const filePath = path.join(OUTPUT_DIR, outputFilename);
  fs.writeFileSync(filePath, Buffer.from(data, 'base64'));
  console.log(`  -> Saved: ${outputFilename}`);
}

async function main() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const port = 9333;
  const userDataDir = path.join(process.env.TEMP || 'C:\\TEMP', 'cdp_stabilization_profile');

  const chromeProc: ChildProcess = spawn(
    CHROME_PATH,
    [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let cdp: CdpConnection | null = null;
  try {
    let wsUrl = '';
    for (let i = 0; i < 20; i++) {
      try {
        wsUrl = await getWsUrl(port);
        break;
      } catch {
        await sleep(300);
      }
    }

    if (!wsUrl) throw new Error('Chrome remote debug port unreachable');

    cdp = new CdpConnection(wsUrl);
    await cdp.connect();
    await cdp.send('Page.enable');

    // 1. Landing Page (1440, 768, 390, 375)
    await captureViewport(cdp, `${BASE_URL}/`, 1440, 900, 'stabilization-landing-1440.png', 1800);
    await captureViewport(cdp, `${BASE_URL}/`, 768, 1024, 'stabilization-landing-768.png', 1800);
    await captureViewport(cdp, `${BASE_URL}/`, 390, 844, 'stabilization-landing-390.png', 1800);
    await captureViewport(cdp, `${BASE_URL}/`, 375, 812, 'stabilization-landing-375.png', 1800);

    // 2. Login Page (Standard)
    await captureViewport(cdp, `${BASE_URL}/login`, 1440, 900, 'stabilization-login-1440.png', 1200);
    await captureViewport(cdp, `${BASE_URL}/login`, 375, 812, 'stabilization-login-375.png', 1200);

    // 3. Login Page (Expired OTP Link Recovery Card)
    const expiredOtpUrl = `${BASE_URL}/login#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired`;
    await captureViewport(cdp, expiredOtpUrl, 1440, 900, 'stabilization-login-otp-expired-1440.png', 1200);
    await captureViewport(cdp, expiredOtpUrl, 375, 812, 'stabilization-login-otp-expired-375.png', 1200);

    // 4. Student & Alumni Signup
    await captureViewport(cdp, `${BASE_URL}/signup?role=student`, 1440, 900, 'stabilization-signup-student-1440.png', 1200);
    await captureViewport(cdp, `${BASE_URL}/signup?role=alumni`, 1440, 900, 'stabilization-signup-alumni-1440.png', 1200);
    await captureViewport(cdp, `${BASE_URL}/signup?role=student`, 375, 812, 'stabilization-signup-student-375.png', 1200);

    // 5. Directory (with populated Domain Filter Dropdown)
    await captureViewport(
      cdp,
      `${BASE_URL}/directory`,
      1440,
      900,
      'stabilization-directory-1440.png',
      1500,
      async () => {
        try {
          await cdp!.send('Runtime.evaluate', {
            expression: `
              const select = document.querySelector('select');
              if (select) select.focus();
            `
          });
        } catch {}
      }
    );

    // 6. Sign in as Aarav (Student) and capture Redesigned Profile Header
    await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
    await sleep(1500);

    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const emailInput = document.querySelector('input[type="email"]');
          const passInput = document.querySelector('input[type="password"]');
          if (emailInput && passInput) {
            emailInput.value = 'student.demo@jklu.edu.in';
            emailInput.dispatchEvent(new Event('input', { bubbles: true }));
            passInput.value = 'StudentDemo123!';
            passInput.dispatchEvent(new Event('input', { bubbles: true }));
            const btn = document.querySelector('button[type="submit"]');
            if (btn) btn.click();
          }
        })();
      `
    });
    await sleep(2500);

    // Navigate to /profile
    await captureViewport(cdp, `${BASE_URL}/profile`, 1440, 900, 'stabilization-profile-1440.png', 1500);
    await captureViewport(cdp, `${BASE_URL}/profile`, 375, 812, 'stabilization-profile-375.png', 1500);

    console.log('\n[Success] All stabilization QA screenshots captured cleanly!');
  } finally {
    if (cdp) cdp.close();
    chromeProc.kill();
  }
}

main().catch(err => {
  console.error('[Error]:', err);
  process.exit(1);
});
